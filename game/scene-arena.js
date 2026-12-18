// scene-arena.js - the REAL-TIME boss fight of co-op mode (see arena-data.js for the numbers).
//
// Everybody walks freely on the lab floor, uses their friend's skills (each one has a cooldown) and Teacher Nette walks
// and uses her skills too. The HOST runs the fight (her moves, every hit, health, cooldowns). A guest moves its own friend and
// asks for skills; the host sends back a picture of the fight about 12 times a second plus events (a circle is coming, a hit...).
//   guest -> host   ap  = my position            as = I press skill number i
//   host  -> all    asn = the picture (players, boss, events)        astart = the fight begins
// The turn-based fight (scene-battle.js) is still what the single player game uses.

class ArenaScene extends Phaser.Scene {
  constructor() { super("Arena"); }

  /* ================================================================ setup */
  create(data) {
    var self = this;
    this.cfg = data || {};
    this.host = !COOP.on || COOP.role === "host";
    this.me = COOP.on ? COOP.me : 0;
    this.diffKey = SETTINGS.data.difficulty || "normal";
    this.diff = D.difficulty[this.diffKey] || D.difficulty.normal;
    var B = D.battle;
    GRID.setup(Object.assign({}, B, { tables: B.tables }));
    this.X0 = GRID.ox + 16; this.X1 = GRID.ox + GRID.cols * GRID.tile - 16;
    this.Y0 = GRID.oy + 34; this.Y1 = GRID.oy + GRID.rows * GRID.tile - 6;
    this.tableRects = B.tables.map(function (t) { return { x0: GRID.ox + t[0] * 64 - 8, x1: GRID.ox + t[0] * 64 + 72, y0: GRID.oy + t[1] * 64 + 10, y1: GRID.oy + t[1] * 64 + 62 }; });
    UI.initKeys(this);
    document.body.classList.add("fight");
    this.events.once("shutdown", function () { document.body.classList.remove("fight"); self.cleanup(); });
    this.cameras.main.setBackgroundColor("#1b1b2f");
    this.cameras.main.fadeIn(300, 0, 0, 0);
    SND.music("battle"); SND.sfx("bell");

    // who fights: [{ slot, hero, away }]
    this.list = (this.cfg.players || (this.cfg.party || ["pk"]).map(function (h, i) { return { slot: i, hero: h }; })).filter(function (p) { return p.hero; });
    this.n = Math.max(1, this.list.filter(function (p) { return !p.away; }).length);
    this.view = {}; this.projV = {}; this.teleV = []; this.cd = {}; this.t0 = this.time.now;
    this.over = false; this.lastSnap = this.time.now; this.sendAt = 0; this.snapAt = 0; this.ended = false;
    this.me_ = this.list.filter(function (p) { return p.slot === self.me; })[0] || this.list[0];
    this.skills = ARENA.skills[this.me_ ? this.me_.hero : "pk"] || ARENA.skills.pk;

    this.drawFloor();
    this.makeViews();
    this.makeHud();
    if (this.host) this.initSim();
    if (COOP.on) COOP.arena = this;

    // controls: arrows / WASD or the phone stick (it sends arrow keys); 1-6 or SPACE for skills; tap the buttons
    this.cur = this.input.keyboard.createCursorKeys();
    this.wasd = this.input.keyboard.addKeys("W,A,S,D");
    ["ONE", "TWO", "THREE", "FOUR", "FIVE", "SIX"].forEach(function (name, i) {
      self.input.keyboard.on("keydown-" + name, function (ev) { if (!(ev && ev.repeat)) self.press(i); });
    });
    UI.pushKeys(this, function (k) {
      if (self.ended) { if (self.endReady && (k === "ENTER" || k === "SPACE")) self.leave(); return; }
      if (k === "SPACE") self.press(0);
    });
    this.input.on("pointerdown", function () { if (self.ended && self.endReady) self.leave(); });
    this.say("MEP LAB 921. TEACHER NETTE WANTS TO TALK. MOVE WITH ARROWS OR WASD. SKILLS: 1-" + this.skills.length + " OR TAP THEM.", 4200);
    VOICE.say("nette", "hello");
  }

  cleanup() {
    var reg = this.registry;
    if (COOP.on && COOP.saved) { reg.set("recruited", COOP.saved.recruited); reg.set("equip", COOP.saved.equip); reg.set("drink", COOP.saved.drink); COOP.saved = null; }
    if (COOP.arena === this) COOP.arena = null;
    COOP.inBattle = false; COOP.rng = null; COOP.turn = null; COOP.waitHero = null; COOP.inq = [];
    if (COOP.on) COOP.emit("turn");
  }

  drawFloor() {
    var g = this.add.graphics().setDepth(0);
    BattleScene.prototype.paintLab.call(this, g);
    D.battle.tables.forEach(function (t) {
      this.add.image(GRID.x(t[0]), GRID.y(t[1]) + 4, "labtable").setOrigin(0.5, 1).setScale(3.4).setDepth(21 + t[1] * 10);
    }, this);
    this.teleG = this.add.graphics().setDepth(8);
    this.hudG = this.add.graphics().setDepth(900);
    this.tweens.add({ targets: this.teleG, alpha: 0.7, duration: 280, yoyo: true, repeat: -1 });
  }

  say(text, ms) {
    if (this.sayT) this.sayT.destroy();
    this.sayT = UI.text(this, W / 2, 468, text, 10, "#f4e9c8", { stroke: "#1a1a24", strokeThickness: 5 }).setOrigin(0.5).setDepth(950);
    var t = this.sayT;
    this.time.delayedCall(ms || 2400, function () { if (t === this.sayT && t.active) { this.tweens.add({ targets: t, alpha: 0, duration: 300, onComplete: function () { t.destroy(); } }); } }, [], this);
  }

  /* ================================================================ the pictures */
  makeViews() {
    var self = this, B = D.battle;
    this.list.forEach(function (p, i) {
      var h = D.heroes[p.hero], x = GRID.ox + 150 + (i % 2) * 70, y = GRID.oy + 110 + i * 46;
      var v = { slot: p.slot, hero: p.hero, name: p.name || h.name, x: x, y: y, tx: x, ty: y, hp: h.hp, maxHp: h.hp, alive: true, away: !!p.away, flags: 0, flip: false, base: HERO_SCALE };
      v.shadow = self.add.ellipse(x, y - 1, 36, 10, 0x000000, 0.35);
      v.img = self.add.image(x, y, p.hero).setOrigin(0.5, 1).setScale(HERO_SCALE);
      v.tag = UI.text(self, x, y, h.name.toUpperCase(), 7, p.slot === self.me ? "#ffd866" : "#ffffff", { stroke: "#1a1a24", strokeThickness: 4, raw: true }).setOrigin(0.5, 1);
      v.bar = self.add.graphics();
      if (p.away) { v.img.setVisible(false); v.shadow.setVisible(false); v.tag.setVisible(false); v.alive = false; }
      self.view[p.slot] = v;
    });
    var bx = GRID.ox + 700, by = GRID.oy + 190;
    this.bv = { x: bx, y: by, tx: bx, ty: by, hp: 1, maxHp: 1, flip: true, flags: 0 };
    this.bv.shadow = this.add.ellipse(bx, by - 1, 60, 14, 0x000000, 0.35);
    this.bv.img = this.add.image(bx, by, "nette").setOrigin(0.5, 1).setScale(BOSS_SCALE).setFlipX(true);
    this.bv.tag = UI.text(this, bx, by, "NETTE", 8, "#ff8a80", { stroke: "#1a1a24", strokeThickness: 4 }).setOrigin(0.5, 1);
    this.bv.bar = this.add.graphics();
    this.tweens.add({ targets: this.bv.img, scaleY: BOSS_SCALE * 1.05, duration: 220, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
  }

  makeHud() {
    this.nameT = UI.text(this, W / 2, 22, "TEACHER NETTE", 9, "#ffd866", { stroke: "#1a1a24", strokeThickness: 5 }).setOrigin(0.5).setDepth(950);
    this.hpT = UI.text(this, W / 2, 49, "", 8, "#ffffff", { raw: true, stroke: "#1a1a24", strokeThickness: 4 }).setOrigin(0.5).setDepth(950);
    this.warnT = UI.text(this, W / 2, 130, "", 9, "#ff8a80", { stroke: "#1a1a24", strokeThickness: 5 }).setOrigin(0.5).setDepth(950);
    this.buttons = [];
    var n = this.skills.length, bw = 112, gap = 8, x0 = W / 2 - (n * bw + (n - 1) * gap) / 2, y = 530, self = this;
    this.skills.forEach(function (s, i) {
      var r = self.add.rectangle(x0 + i * (bw + gap) + bw / 2, y, bw, 56, 0x14142b, 0.92).setStrokeStyle(2, 0xf4e9c8).setDepth(940).setInteractive();
      r.on("pointerdown", function () { self.press(i); });
      var key = UI.text(self, r.x - bw / 2 + 6, y - 24, i === 0 ? "1/SPC" : String(i + 1), 7, "#ffd866", { raw: true }).setDepth(942);
      var nm = UI.text(self, r.x, y + 2, s.n.toUpperCase(), 7, "#ffffff", { wordWrap: { width: bw - 8 }, align: "center" }).setOrigin(0.5).setDepth(942);
      var cv = self.add.rectangle(r.x, y, bw - 4, 52, 0x000000, 0.6).setDepth(944).setVisible(false);
      var cdT = UI.text(self, r.x, y, "", 12, "#ffffff", { raw: true, stroke: "#1a1a24", strokeThickness: 4 }).setOrigin(0.5).setDepth(945);
      self.buttons.push({ r: r, nm: nm, cv: cv, cdT: cdT, key: key, w: bw });
    });
  }

  /* ================================================================ my own friend: walking and pressing */
  blocked(x, y) {
    if (x < this.X0 || x > this.X1 || y < this.Y0 || y > this.Y1) return true;
    for (var i = 0; i < this.tableRects.length; i++) { var r = this.tableRects[i]; if (x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1) return true; }
    return false;
  }

  walk(o, vx, vy, sp, dt) {
    var nx = o.x + vx * sp * dt / 1000, ny = o.y + vy * sp * dt / 1000;
    if (!this.blocked(nx, o.y)) o.x = nx;
    if (!this.blocked(o.x, ny)) o.y = ny;
  }

  press(i) {
    if (this.ended || i >= this.skills.length) return;
    var v = this.view[this.me];
    if (!v || !v.alive || (v.flags & 2)) { SND.sfx("error"); return; }
    var now = this.time.now;
    if ((this.cd[i] || 0) > now) { SND.sfx("error"); return; }
    this.cd[i] = now + this.skills[i].cd * 1000;                         // I think it works; the host says if it did not
    if (this.host) this.useSkill(this.me, i); else if (COOP.link) COOP.link.send({ k: "as", i: i });
  }

  /* ================================================================ every frame */
  update(time, delta) {
    var dt = Math.min(100, delta);
    this.moveMe(dt);
    if (this.host) this.simStep(dt, time);
    else if (COOP.link && time - this.sendAt > 70) {
      this.sendAt = time;
      var v = this.view[this.me];
      if (v) COOP.link.send({ k: "ap", x: Math.round(v.x), y: Math.round(v.y), f: v.flip ? 1 : 0 });
    }
    this.draw(dt, time);
    if (!this.host && !this.ended && time - this.lastSnap > 1600) this.warnT.setText("WAITING FOR THE HOST..."); else if (this.warnT.text) this.warnT.setText("");
  }

  moveMe(dt) {
    var v = this.view[this.me];
    if (!v || !v.alive || this.ended || (v.flags & 2)) return;
    var vx = (this.cur.right.isDown || this.wasd.D.isDown ? 1 : 0) - (this.cur.left.isDown || this.wasd.A.isDown ? 1 : 0);
    var vy = (this.cur.down.isDown || this.wasd.S.isDown ? 1 : 0) - (this.cur.up.isDown || this.wasd.W.isDown ? 1 : 0);
    if (!vx && !vy) return;
    var len = Math.hypot(vx, vy), sp = (ARENA.speed[v.hero] || 150) * ((v.flags & 32) ? 0.5 : 1) * ((v.flags & 64) ? 1.3 : 1);
    this.walk(v, vx / len, vy / len, sp, dt);
    v.tx = v.x; v.ty = v.y;
    if (vx) v.flip = vx < 0;
    var h = this.sim && this.sim.players[this.me];
    if (h) { h.x = v.x; h.y = v.y; h.flip = v.flip; }
  }

  /* ---- drawing ---- */
  draw(dt, time) {
    var self = this, k = Math.min(1, dt / 70);
    Object.keys(this.view).forEach(function (s) {
      var v = self.view[s];
      if (v.away) return;
      if (+s !== self.me) { v.x += (v.tx - v.x) * k; v.y += (v.ty - v.y) * k; }
      var dead = !v.alive;
      v.img.setPosition(v.x, v.y).setDepth(20 + v.y * 0.1).setAngle(dead ? 90 : 0).setAlpha(dead ? 0.55 : ((v.flags & 4) ? 0.5 : 1)).setFlipX(v.flip);
      v.img.setTint((v.flags & 8) ? 0xff9a6a : ((v.flags & 2) ? 0x9a9aff : 0xffffff));
      v.shadow.setPosition(v.x, v.y - 1).setDepth(19 + v.y * 0.1);
      v.tag.setPosition(v.x, v.y - v.img.displayHeight - 12).setDepth(30 + v.y * 0.1);
      var bw = 40, bx = v.x - bw / 2, by = v.y + 3, r = Math.max(0, v.hp) / v.maxHp;
      v.bar.clear().setDepth(30 + v.y * 0.1);
      v.bar.fillStyle(0x1a1a24, 1).fillRect(bx - 2, by - 2, bw + 4, 8);
      v.bar.fillStyle(r > 0.5 ? 0x4cd964 : (r > 0.25 ? 0xf5c542 : 0xe5484d), 1).fillRect(bx, by, Math.round(bw * r), 4);
    });
    var b = this.bv;
    b.x += (b.tx - b.x) * k; b.y += (b.ty - b.y) * k;
    var gone = b.hp <= 0;
    b.img.setPosition(b.x, b.y).setDepth(20 + b.y * 0.1).setFlipX(b.flip).setAlpha(gone ? 0.4 : 1).setAngle(gone ? 20 : 0);
    b.img.setTint((b.flags & 2) ? 0x9a9aff : ((b.flags & 16) ? 0xffd866 : 0xffffff));
    b.shadow.setPosition(b.x, b.y - 1).setDepth(19 + b.y * 0.1);
    b.tag.setPosition(b.x, b.y - b.img.displayHeight - 10).setDepth(30 + b.y * 0.1).setText((b.flags & 16) ? "LECTURE! +50%" : "NETTE");
    b.bar.clear();

    // the telegraphs
    var g = this.teleG; g.clear();
    this.teleV = this.teleV.filter(function (e) { return time - e.t0 < e.ms + 60; });
    this.teleV.forEach(function (e) {
      var p = Math.min(1, (time - e.t0) / e.ms);
      g.fillStyle(0xe5262c, 0.10 + 0.32 * p).lineStyle(2, 0xff6a5c, 0.9);
      if (e.shape === "circle") { g.fillCircle(e.x, e.y, e.r); g.strokeCircle(e.x, e.y, e.r); g.fillStyle(0xe5262c, 0.35).fillCircle(e.x, e.y, e.r * p); }
      else {
        var dx = e.x2 - e.x, dy = e.y2 - e.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L * e.w / 2, ny = dx / L * e.w / 2;
        g.beginPath(); g.moveTo(e.x + nx, e.y + ny); g.lineTo(e.x2 + nx, e.y2 + ny); g.lineTo(e.x2 - nx, e.y2 - ny); g.lineTo(e.x - nx, e.y - ny); g.closePath(); g.fillPath(); g.strokePath();
        var qx = e.x + dx * p, qy = e.y + dy * p; g.fillStyle(0xff6a5c, 0.5).fillCircle(qx, qy, e.w / 2);
      }
    });
    // the shots in the air
    Object.keys(this.projV).forEach(function (id) {
      var q = self.projV[id];
      q.x += q.vx * dt / 1000; q.y += q.vy * dt / 1000; q.life -= dt;
      q.o.setPosition(q.x, q.y - 24).setDepth(60 + q.y * 0.1);
      if (q.life <= 0) { q.o.destroy(); delete self.projV[id]; }
    });
    this.drawHud(time);
  }

  drawHud(time) {
    var g = this.hudG, b = this.bv, bw = 520, bx = W / 2 - bw / 2, r = Math.max(0, b.hp) / b.maxHp;
    g.clear();
    g.fillStyle(0x1a1a24, 1).fillRect(bx - 3, 33, bw + 6, 18);
    g.fillStyle(0x4a4a5e, 1).fillRect(bx, 36, bw, 12);
    g.fillStyle(r > 0.5 ? 0xe5484d : 0xff8a3d, 1).fillRect(bx, 36, Math.round(bw * r), 12);
    g.fillStyle(0xffffff, 0.15).fillRect(bx + bw / 2 - 1, 36, 2, 12);
    this.hpT.setText(Math.max(0, Math.round(b.hp)) + " / " + Math.round(b.maxHp));
    // the team, top right
    var y = 62, self = this;
    this.list.forEach(function (p) {
      var v = self.view[p.slot]; if (!v) return;
      var x = W - 214;
      g.fillStyle(0x14142b, 0.8).fillRect(x, y, 200, 24);
      var q = Math.max(0, v.hp) / v.maxHp;
      g.fillStyle(0x4a4a5e, 1).fillRect(x + 64, y + 8, 128, 8);
      g.fillStyle(v.away ? 0x777777 : (!v.alive ? 0x555555 : (q > 0.5 ? 0x4cd964 : (q > 0.25 ? 0xf5c542 : 0xe5484d))), 1).fillRect(x + 64, y + 8, Math.round(128 * (v.away ? 0 : q)), 8);
      if (!v.nameT) v.nameT = UI.text(self, x + 6, y + 12, v.name, 7, p.slot === self.me ? "#ffd866" : "#ffffff", { raw: true }).setOrigin(0, 0.5).setDepth(960);
      v.nameT.setPosition(x + 6, y + 12);
      y += 27;
    });
    // my skill buttons
    var now = this.time.now;
    this.buttons.forEach(function (bt, i) {
      var left = Math.max(0, (self.cd[i] || 0) - now);
      bt.cv.setVisible(left > 0); bt.cdT.setText(left > 0 ? (left / 1000).toFixed(left > 9500 ? 0 : 1) : "");
      bt.r.setStrokeStyle(2, left > 0 ? 0x5a5a7a : 0xf4e9c8);
    });
  }

  /* ================================================================ events that every screen shows */
  ev(e) {                                           // the host: show it here and tell the others (with the next picture)
    if (this.host && this.sim) this.sim.out.push(e);
    this.play(e);
  }

  play(e) {
    var self = this, now = this.time.now;
    if (e.e === "tele") {
      e.t0 = now; this.teleV.push(e);
      if (e.say) { this.shoutBoss(e.say, "#ffd866"); }
      if (e.name) { try { VOICE.say("nette", e.name); } catch (x) { } }
      if (e.note) this.say(e.note, 2200);
      SND.sfx("alarm");
    } else if (e.e === "boom") {
      SND.sfx("boom"); this.cameras.main.shake(120, 0.003);
      var c = this.add.circle(e.x, e.y, e.r, e.col || 0xff6a5c, 0.5).setDepth(70);
      this.tweens.add({ targets: c, alpha: 0, scale: 1.25, duration: 350, onComplete: function () { c.destroy(); } });
    } else if (e.e === "num") {
      UI.float(this, e.x, e.y - 40, String(e.v), e.c || "#ffffff", e.big ? 20 : 14);
    } else if (e.e === "proj") {
      var o = this.projArt(e);
      var L = Math.hypot(e.tx - e.x, e.ty - e.y) || 1, vx = (e.tx - e.x) / L * e.sp, vy = (e.ty - e.y) / L * e.sp;
      this.projV[e.id] = { o: o, x: e.x, y: e.y, vx: vx, vy: vy, life: e.life };
      SND.sfx(e.mine ? "swing" : "whoosh");
    } else if (e.e === "pend") {
      var q = this.projV[e.id]; if (q) { q.o.destroy(); delete this.projV[e.id]; }
    } else if (e.e === "hit") {
      SND.sfx("hit");
      var v = e.who === "b" ? this.bv : this.view[e.who];
      if (v && v.img) { this.tweens.add({ targets: v.img, alpha: 0.3, duration: 70, yoyo: true }); }
    } else if (e.e === "heal") {
      SND.sfx("heal"); var hv = this.view[e.who]; if (hv) UI.float(this, hv.x, hv.y - 50, "+" + e.v, "#7be08a", 14);
    } else if (e.e === "shout") {
      this.shoutBoss(e.text, e.col || "#ffd866");
      if (e.say) this.say(e.say, 3200);
    } else if (e.e === "tp") {
      var tv = this.view[e.slot]; if (tv) { tv.x = tv.tx = e.x; tv.y = tv.ty = e.y; }
    } else if (e.e === "txt") {
      var xv = this.view[e.slot]; if (xv) UI.float(this, xv.x, xv.y - 70, e.text, e.col || "#ffffff", 11);
    } else if (e.e === "deny") {
      if (e.slot === this.me) { UI.float(this, this.view[this.me].x, this.view[this.me].y - 70, e.why, "#ff8a80", 10); SND.sfx("error"); delete this.cd[e.i]; }
    } else if (e.e === "reset") {
      if (e.slot == null || e.slot === this.me) this.cd = {};
    } else if (e.e === "end") {
      this.finish(e);
    }
  }

  shoutBoss(text, col) {
    var t = UI.text(this, this.bv.x, this.bv.y - this.bv.img.displayHeight - 30, text, 14, col, { stroke: "#1a1a24", strokeThickness: 6 }).setOrigin(0.5).setDepth(980);
    this.tweens.add({ targets: t, y: t.y - 30, alpha: 0, duration: 1500, delay: 400, onComplete: function () { t.destroy(); } });
  }

  projArt(e) {
    var col = { book: 0xd9534f, zap: 0xffe066, desk: 0x9c6b3f, ball: 0xffffff, shoe: 0x7a5230, beam: 0x6fe8ff, pen: 0x2b2b3a, makeup: 0xff8fc7, bb: 0xc7ccd4, frog: 0x7be08a, talk: 0xb98cff }[e.art] || 0xffffff;
    var s = { ball: 26, beam: 36, desk: 24, shoe: 20, book: 20, bb: 6, zap: 10, pen: 8, makeup: 14, frog: 18, talk: 12 }[e.art] || 12;
    var o = e.art === "beam" || e.art === "book" || e.art === "desk" ? this.add.rectangle(0, 0, s, s * (e.art === "beam" ? 0.5 : 0.7), col) : this.add.circle(0, 0, s / 2, col);
    o.setStrokeStyle(2, 0x1a1a24);
    return o;
  }

  /* ================================================================ the picture from the host */
  guestMsg(m) {
    var self = this;
    if (m.k !== "asn") return;
    this.lastSnap = this.time.now;
    (m.pl || []).forEach(function (a) {
      var v = self.view[a[0]]; if (!v) return;
      var me = a[0] === self.me;
      if (!me) { v.tx = a[1]; v.ty = a[2]; v.flip = !!(a[4] & 128); }
      v.hp = a[3]; v.maxHp = a[6] || v.maxHp; v.flags = a[4]; v.alive = !!(a[4] & 1); v.away = !!(a[4] & 256);
      if (v.away) { v.img.setVisible(false); v.shadow.setVisible(false); v.tag.setVisible(false); }
      if (me && a[5]) a[5].forEach(function (left, i) { if (left > 0) self.cd[i] = self.time.now + left; else if ((self.cd[i] || 0) > self.time.now + 250) delete self.cd[i]; });
    });
    if (m.b) { var b = this.bv; b.tx = m.b[0]; b.ty = m.b[1]; b.hp = m.b[2]; b.maxHp = m.b[3]; b.flags = m.b[4]; b.flip = !!m.b[5]; }
    (m.ev || []).forEach(function (e) { self.play(e); });
  }

  hostMsg(m) {
    var p = this.sim && this.sim.players[m.s];
    if (!p || this.sim.over) return;
    if (m.k === "ap") {
      if (!p.alive || p.stunUntil > this.sim.t) return;
      var x = +m.x, y = +m.y;
      if (isFinite(x) && isFinite(y)) { p.x = Math.max(this.X0, Math.min(this.X1, x)); p.y = Math.max(this.Y0, Math.min(this.Y1, y)); p.flip = !!m.f; }
    } else if (m.k === "as") this.useSkill(m.s, m.i | 0);
  }

  /* ================================================================ the end */
  finish(e) {
    if (this.ended) return;
    this.ended = true;
    this.win = !!e.win; this.rows = e.rows || [];
    SND.music(this.win ? "victory" : "defeat");
    var t = UI.text(this, W / 2, 200, this.win ? "VICTORY!" : "DEFEATED...", 52, this.win ? "#ffd866" : "#ff6b6b", { stroke: "#1a1a24", strokeThickness: 12 }).setOrigin(0.5).setDepth(990).setScale(0);
    this.tweens.add({ targets: t, scale: 1, duration: 600, ease: "Back.easeOut" });
    if (this.win) { this.registry.set("won", true); this.bv.img.setAlpha(0.4); this.cameras.main.flash(300, 255, 255, 255); }
    if (COOP.on) COOP.emit("result", { win: this.win, rows: this.rows, mvp: e.mvp == null ? -1 : e.mvp });
    var self = this;
    this.time.delayedCall(1800, function () {
      self.endReady = true;
      var hint = UI.text(self, W / 2, 262, "ENTER: BACK", 12, UI.GOLD, { stroke: "#1a1a24", strokeThickness: 6 }).setOrigin(0.5).setDepth(990);
      self.tweens.add({ targets: hint, alpha: 0.3, duration: 500, yoyo: true, repeat: -1 });
    });
  }

  leave() {
    if (this.left) return;
    this.left = true;
    UI.go(this, "Bldg9", { floor: 2, spawn: "room", room: 1, result: this.win ? "won" : "lost", boss: "nette", paid: 0, saved: false });
  }
}
