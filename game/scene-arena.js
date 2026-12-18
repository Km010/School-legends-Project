// scene-arena.js - the REAL-TIME boss fights of co-op mode (see arena-data.js for the numbers and the bosses).
//
// Everybody walks, dodges and uses their friend's skills; the bosses walk and attack too. The HOST runs the fight
// (arena-sim.js). A guest moves its own friend and asks for skills; the host sends back a picture of the fight about
// 15 times a second plus events. The pictures (walking, attacking, casting, getting hit, falling) are the ones the
// friends and teachers use outside (frames.js).
//   guest -> host   ap = my position     as = I press skill number i (-1 = dodge)
//   host  -> all    asn = the picture (players, bosses, events)     astart = the fight begins
// The turn-based fight (scene-battle.js) is still what the single player game uses.

class ArenaScene extends Phaser.Scene {
  constructor() { super("Arena"); }

  /* ================================================================ setup */
  create(data) {
    var self = this;
    this.cfg = data || {};
    this.host = !COOP.on || COOP.role === "host";
    this.me = COOP.on ? COOP.me : 0;
    this.stageId = ARENA.bosses[this.cfg.boss] && BATTLE_STAGES[this.cfg.boss] ? this.cfg.boss : "nette";
    this.st = BATTLE_STAGES[this.stageId];
    this.diffKey = SETTINGS.data.difficulty || "normal";
    this.diff = D.difficulty[this.diffKey] || D.difficulty.normal;
    var B = D.battle;
    this.tableList = this.st.noTables ? [] : B.tables;
    GRID.setup(Object.assign({}, B, { tables: this.tableList }));
    this.X0 = GRID.ox + 16; this.X1 = GRID.ox + GRID.cols * GRID.tile - 16;
    this.Y0 = GRID.oy + 34; this.Y1 = GRID.oy + GRID.rows * GRID.tile - 6;
    this.tableRects = this.tableList.map(function (t) { return { x0: GRID.ox + t[0] * 64 - 6, x1: GRID.ox + t[0] * 64 + 70, y0: GRID.oy + t[1] * 64 + 14, y1: GRID.oy + t[1] * 64 + 60 }; });
    UI.initKeys(this);
    document.body.classList.add("fight", "arena");
    this.events.once("shutdown", function () { document.body.classList.remove("fight", "arena"); self.cleanup(); });
    this.cameras.main.setBackgroundColor("#1b1b2f");
    this.cameras.main.fadeIn(300, 0, 0, 0);
    SND.music(this.stageId === "nette" ? "battle" : "boss"); SND.sfx("bell");

    if (COOP.on && this.cfg.players) this.cfg.players = this.cfg.players.map(function (p) {   // somebody may have changed friend while this screen was loading
      var q = COOP.players.filter(function (x) { return x.slot === p.slot; })[0];
      return q && q.hero ? Object.assign({}, p, { hero: q.hero }) : p;
    });
    this.list = (this.cfg.players || (this.cfg.party || ["pk"]).map(function (h, i) { return { slot: i, hero: h }; })).filter(function (p) { return p.hero; });
    this.n = Math.max(1, this.list.filter(function (p) { return !p.away; }).length);
    var picked = this.list.map(function (p) { return p.hero; });
    var rivals = (this.cfg.rivals || (this.stageId === "supinij" ? pickRivals(picked, this.diff) : [])).filter(function (id) { return picked.indexOf(id) < 0; });
    this.foeList = ARENA.foes(this.stageId, rivals, this.diffKey, this.n);

    this.view = {}; this.fv = {}; this.projV = {}; this.teleV = []; this.cd = {}; this.dodgeUntil = 0; this.queued = null;
    this.lastSnap = this.time.now; this.sendAt = 0; this.ended = false; this.endReady = false; this.left = false; this.sim = null; this.sayT = null;
    this.freezeUntil = 0; this.hits = 0; this.hitsAt = 0; this.dashT = null; this.mashV = null; this.warned = "";
    var mine = this.list.filter(function (p) { return p.slot === self.me; })[0] || this.list[0];
    this.myHero = mine ? mine.hero : "pk";
    this.skills = ARENA.skills[this.myHero] || ARENA.skills.pk;

    this.drawFloor();
    this.makeViews();
    this.makeHud();
    if (this.host) { this.initSim(); this.applySnap(this.snapshot()); }
    if (COOP.on) COOP.arena = this;

    // controls: arrows / WASD or the phone stick; 1-6 or SPACE skills; SHIFT or K dodge; everything can be tapped too
    this.cur = this.input.keyboard.createCursorKeys();
    this.wasd = this.input.keyboard.addKeys("W,A,S,D");
    ["ONE", "TWO", "THREE", "FOUR", "FIVE", "SIX"].forEach(function (name, i) {
      self.input.keyboard.on("keydown-" + name, function (ev) { if (!(ev && ev.repeat)) self.press(i); });
    });
    this.input.keyboard.on("keydown-SHIFT", function (ev) { if (!(ev && ev.repeat)) self.dodge(); });
    UI.pushKeys(this, function (k) {
      if (self.ended) { if (self.endReady && (k === "ENTER" || k === "SPACE")) self.leave(); return; }
      if (k === "SPACE") self.press(0);
      else if (k === "K") self.dodge();
    });
    this.input.on("pointerdown", function () { if (self.ended && self.endReady) self.leave(); });
    this.say("MOVE: ARROWS / WASD. DODGE: SHIFT OR K. SKILLS: 1-" + this.skills.length + " OR TAP.", 4200);
    VOICE.say(this.stageId, "hello");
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
    BattleScene.prototype[this.st.paint].call(this, g);
    this.tableList.forEach(function (t) {
      this.add.image(GRID.x(t[0]), GRID.y(t[1]) + 4, this.st.wall.key).setOrigin(0.5, 1).setScale(3.4).setDepth(20 + (GRID.y(t[1]) + 4) * 0.1);
    }, this);
    this.teleG = this.add.graphics().setDepth(8);
    this.hudG = this.add.graphics().setDepth(900);
  }

  say(text, ms) {
    if (this.sayT) this.sayT.destroy();
    var t = this.sayT = UI.text(this, W / 2, 470, text, 10, "#f4e9c8", { stroke: "#1a1a24", strokeThickness: 5 }).setOrigin(0.5).setDepth(950);
    this.time.delayedCall(ms || 2400, function () { if (t.active) t.destroy(); });
  }

  /* ================================================================ the pictures */
  actor(key, x, y, scale, label, labelCol) {
    if (GFX.p.frames) FRAMES.ensure(this, key);
    var a = { key: key, x: x, y: y, tx: x, ty: y, px: x, py: y, scale: scale, flags: 1, alive: true, hp: 1, maxHp: 1, anim: null, fd: { d: "d", flip: false }, walk: 0, moving: 0 };
    a.shadow = this.add.ellipse(x, y - 1, scale * 12, 10, 0x000000, 0.35);
    a.img = this.add.image(x, y, key).setOrigin(0.5, 1).setScale(scale);
    a.h = a.img.displayHeight;
    a.tag = UI.text(this, x, y, label, 7, labelCol, { stroke: "#1a1a24", strokeThickness: 4, raw: true }).setOrigin(0.5, 1);
    a.bar = this.add.graphics();
    return a;
  }

  makeViews() {
    var self = this;
    this.fv = {};
    this.list.forEach(function (p, i) {
      var h = D.heroes[p.hero], x = GRID.ox + 130 + (i % 2) * 70, y = GRID.oy + 100 + i * 56;
      var v = self.actor(p.hero, x, y, HERO_SCALE, h.name.toUpperCase(), p.slot === self.me ? "#ffd866" : "#ffffff");
      v.slot = p.slot; v.name = p.name || h.name; v.away = !!p.away; v.hp = v.maxHp = Math.round(h.hp * ARENA.heroHp); v.alive = !p.away; v.rev = 0;
      v.fd = { d: "l", flip: true };
      self.view[p.slot] = v;
    });
    this.foeList.forEach(function (d) {
      var spot = [[700, 190], [790, 90], [790, 310], [650, 300]][d.uid] || [700, 190];
      var def = D[{ nette: "boss", supinij: "historyBoss", kongpandin: "gymBoss", thanet: "partimer", chaem: "pet" }[d.id]] || D.mates[d.id] || D.heroes[d.id] || {};
      var f = self.actor(d.id, GRID.ox + spot[0], GRID.oy + spot[1], d.main ? BOSS_SCALE : HERO_SCALE, (def.short || def.name || d.id).toUpperCase(), "#ff8a80");
      f.uid = d.uid; f.main = d.main; f.hp = f.maxHp = d.hp; f.brk = 0; f.flags = 1; f.fd = { d: "l", flip: false };
      self.fv[d.uid] = f;
    });
    this.boss = this.fv[0];
  }

  makeHud() {
    var self = this;
    this.nameT = UI.text(this, W / 2, 20, this.boss.tag.text, 9, "#ffd866", { stroke: "#1a1a24", strokeThickness: 5, raw: true }).setOrigin(0.5).setDepth(950);
    this.hpT = UI.text(this, W / 2, 47, "", 8, "#ffffff", { raw: true, stroke: "#1a1a24", strokeThickness: 4 }).setOrigin(0.5).setDepth(950);
    this.warnT = UI.text(this, W / 2, 112, "", 10, "#ff8a80", { stroke: "#1a1a24", strokeThickness: 5 }).setOrigin(0.5).setDepth(950);
    this.comboT = UI.text(this, 96, 470, "", 14, "#ffd866", { stroke: "#1a1a24", strokeThickness: 6 }).setOrigin(0.5).setDepth(950);
    this.mashT = UI.text(this, W / 2, 180, "", 16, "#ffffff", { stroke: "#1a1a24", strokeThickness: 7 }).setOrigin(0.5).setDepth(980);
    this.makeButtons();
  }

  makeButtons() {
    var self = this;
    this.buttons = [];
    var n = this.skills.length + 1, bw = n > 6 ? 100 : 112, gap = 8, x0 = W / 2 - (n * bw + (n - 1) * gap) / 2, y = 530;
    var make = function (i, label, keyName, fn) {
      var r = self.add.rectangle(x0 + i * (bw + gap) + bw / 2, y, bw, 58, 0x14142b, 0.92).setStrokeStyle(2, 0xf4e9c8).setDepth(940).setInteractive();
      r.on("pointerdown", fn);
      var keyT = UI.text(self, r.x - bw / 2 + 6, y - 25, keyName, 7, "#ffd866", { raw: true }).setDepth(942);
      var labelT = UI.text(self, r.x, y + 3, label, 7, "#ffffff", { wordWrap: { width: bw - 8 }, align: "center" }).setOrigin(0.5).setDepth(942);
      var cv = self.add.rectangle(r.x, y, bw - 4, 54, 0x000000, 0.6).setDepth(944).setVisible(false);
      var cdT = UI.text(self, r.x, y, "", 12, "#ffffff", { raw: true, stroke: "#1a1a24", strokeThickness: 4 }).setOrigin(0.5).setDepth(945);
      return { r: r, cv: cv, cdT: cdT, all: [r, keyT, labelT, cv, cdT] };
    };
    this.skills.forEach(function (s, i) { self.buttons.push(make(i, s.n.toUpperCase(), i === 0 ? "1/SPC" : String(i + 1), function () { self.press(i); })); });
    this.dodgeB = make(n - 1, "DODGE", "SHIFT/K", function () { self.dodge(); });
    this.dodgeB.r.setFillStyle(0x1d3b5c, 0.95);
  }

  /* ================================================================ another friend, or another difficulty, mid-fight */
  onBossSide(hero) { return this.foeList.some(function (d) { return d.id === hero; }); }

  swapHero(slot, hero) {
    var v = this.view[slot];
    if (this.ended || !v || v.key === hero) return;
    var h = D.heroes[hero], max = Math.round(h.hp * ARENA.heroHp);
    var a = this.actor(hero, v.x, v.y, HERO_SCALE, h.name.toUpperCase(), slot === this.me ? "#ffd866" : "#ffffff");
    ["slot", "name", "away", "alive", "rev", "flags", "fd", "tx", "ty"].forEach(function (k) { a[k] = v[k]; });
    a.maxHp = max; a.hp = v.alive ? Math.max(1, Math.round(v.hp / v.maxHp * max)) : 0;
    [v.img, v.shadow, v.tag, v.bar].forEach(function (o) { o.destroy(); });
    a.nameT = v.nameT;
    this.view[slot] = a;
    this.list = this.list.map(function (p) { return p.slot === slot ? Object.assign({}, p, { hero: hero }) : p; });
    var p = this.sim && this.sim.players[slot];
    if (p) {                                               // the host: the same share of health; each friend keeps their own cooldowns
      p.cdBy = p.cdBy || {};
      p.cdBy[p.hero] = p.cd;
      var old = p.cdBy[hero] || {};
      p.hero = hero; p.maxHp = max; p.hp = a.hp; p.atk = h.atk;
      var t = this.sim.t;
      p.cd = {}; (ARENA.skills[hero] || []).forEach(function (s, i) { if (i) p.cd[i] = Math.max(old[i] || 0, t + 3000); });
      p.combo = 0; p.critNext = false;
      p.dmgUntil = p.takeUntil = p.reflectUntil = p.tauntUntil = p.madUntil = p.trainUntil = p.forgeUntil = 0;
    }
    if (slot === this.me) {
      this.myHero = hero; this.skills = ARENA.skills[hero] || ARENA.skills.pk;
      this.cd = {}; this.queued = null; this.dashT = null;
      this.buttons.concat([this.dodgeB]).forEach(function (b) { b.all.forEach(function (o) { o.destroy(); }); });
      this.makeButtons();
    }
    this.burst(a.x, a.y - 30, 0x7fdbff, 16, 50);
    this.shoutAt(a, h.name.toUpperCase() + "!", "#7fdbff");
    SND.sfx("ok");
  }

  setDiff(diff) {
    if (this.ended) return;
    this.diffKey = diff;
    this.diff = D.difficulty[diff] || D.difficulty.normal;
    var rivals = this.foeList.filter(function (d) { return !d.main; }).map(function (d) { return d.id; });
    var next = ARENA.foes(this.stageId, rivals, diff, this.n), self = this;
    next.forEach(function (d) {                              // the same share of health, of the new total
      var v = self.fv[d.uid], f = self.sim && self.sim.foes[d.uid];
      if (v) { var r = v.hp / v.maxHp; v.maxHp = d.hp; v.hp = Math.round(d.hp * r); }
      if (f) { var q = f.hp / f.maxHp; f.maxHp = d.hp; f.hp = f.hp > 0 ? Math.max(1, Math.round(d.hp * q)) : 0; }
    });
    this.foeList = next;
    if (this.sim) {
      this.sim.pow = (ARENA.hit[diff] || 1) * ARENA.dmg(this.n);
      this.sim.ease = ARENA.ease[diff] || ARENA.ease.normal;
    }
  }

  /* ================================================================ my own friend: walking, dodging, pressing */
  blocked(x, y) {
    if (x < this.X0 || x > this.X1 || y < this.Y0 || y > this.Y1) return true;
    for (var i = 0; i < this.tableRects.length; i++) { var r = this.tableRects[i]; if (x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1) return true; }
    return false;
  }

  walkBy(o, dx, dy) {
    if (!this.blocked(o.x + dx, o.y)) o.x += dx;
    if (!this.blocked(o.x, o.y + dy)) o.y += dy;
  }

  keys() {
    var x = (this.cur.right.isDown || this.wasd.D.isDown ? 1 : 0) - (this.cur.left.isDown || this.wasd.A.isDown ? 1 : 0);
    var y = (this.cur.down.isDown || this.wasd.S.isDown ? 1 : 0) - (this.cur.up.isDown || this.wasd.W.isDown ? 1 : 0);
    var len = Math.hypot(x, y) || 1;
    return { x: x / len, y: y / len, any: !!(x || y) };
  }

  send(i) { if (this.host) this.useSkill(this.me, i); else if (COOP.link) COOP.link.send({ k: "as", i: i }); }

  press(i) {
    if (this.ended || i >= this.skills.length) return;
    var v = this.view[this.me], now = this.time.now;
    if (!v || !v.alive) return;
    if (v.flags & 512) { this.send(0); SND.sfx("tick"); return; }            // mashing out of a DEADLIFT
    if (v.flags & 2) return;
    var left = (this.cd[i] || 0) - now;
    if (left > 0) { if (left < 220) this.queued = { i: i, until: now + 300 }; return; }     // pressed a bit early: remember it
    this.cd[i] = now + (i === 0 ? ARENA.basicCd : this.skills[i].cd * ARENA.cdMult) * 1000;
    this.send(i);
  }

  dodge() {
    var v = this.view[this.me], now = this.time.now;
    if (this.ended || !v || !v.alive || (v.flags & (2 | 512)) || this.dodgeUntil > now) return;
    this.dodgeUntil = now + ARENA.dodge.cd * 1000;
    var k = this.keys(), dx = k.x, dy = k.y;
    if (!k.any) { dx = v.x < this.boss.x ? -1 : 1; dy = 0; }               // not walking: hop away from the boss
    this.dashT = { x: dx, y: dy, left: ARENA.dodge.ms };
    this.queued = null;
    if (!this.host && COOP.link) COOP.link.send({ k: "ap", x: Math.round(v.x), y: Math.round(v.y), f: v.fd.flip ? 1 : 0 });
    this.send(-1);
  }

  moveMe(dt) {
    var v = this.view[this.me];
    if (!v || !v.alive || this.ended || (v.flags & (2 | 512))) { this.dashT = null; return; }
    if (this.dashT) {
      var step = Math.min(dt, this.dashT.left), sp = ARENA.dodge.dist / ARENA.dodge.ms;
      this.walkBy(v, this.dashT.x * sp * step, this.dashT.y * sp * step);
      this.dashT.left -= step; if (this.dashT.left <= 0) this.dashT = null;
      this.ghost(v);
    } else {
      var k = this.keys();
      if (k.any) {
        var s = (ARENA.speed[v.key] || 180) * ((v.flags & 32) ? 0.5 : 1) * dt / 1000;
        this.walkBy(v, k.x * s, k.y * s);
      }
    }
    v.tx = v.x; v.ty = v.y;
    var h = this.sim && this.sim.players[this.me];
    if (h) { h.x = v.x; h.y = v.y; h.flip = v.fd.flip; }
  }

  ghost(v) {
    var now = this.time.now; if (now - (v.ghostAt || 0) < 40) return; v.ghostAt = now;
    var g = this.add.image(v.x, v.y, v.img.texture.key).setOrigin(0.5, 1).setScale(v.scale).setFlipX(v.img.flipX).setAlpha(0.45).setTint(0x7fdbff).setDepth(v.img.depth - 1);
    this.tweens.add({ targets: g, alpha: 0, duration: 220, onComplete: function () { g.destroy(); } });
  }

  /* ================================================================ every frame */
  update(time, delta) {
    var dt = Math.min(100, delta);
    this.moveMe(dt);
    if (this.queued && !this.ended) { var q = this.queued; if (time > q.until) this.queued = null; else if ((this.cd[q.i] || 0) <= time) { this.queued = null; this.press(q.i); } }
    if (this.host) { this.simStep(dt, time); if (!this.sim.over) this.applySnap(this.snapshot()); }
    else if (COOP.link && time - this.sendAt > 60) {
      this.sendAt = time;
      var v = this.view[this.me];
      if (v) COOP.link.send({ k: "ap", x: Math.round(v.x), y: Math.round(v.y), f: v.fd.flip ? 1 : 0 });
    }
    this.draw(dt, time);
  }

  // play an action on somebody: the pictures for it, and turned to who it is aimed at
  anim(a, name, ms, at) {
    if (!a) return;
    a.anim = { a: name, t0: this.time.now, ms: ms || 300 };
    if (at) this.face(a, at.x - a.x, at.y - a.y);
  }
  face(a, dx, dy) { if (GFX.p.frames && (dx || dy)) a.fd = FRAMES.dir8(dx, dy); else if (dx) a.fd = { d: "d", flip: dx < 0 }; }

  picture(a, time, dt) {
    var mx = a.x - a.px, my = a.y - a.py, sp = Math.hypot(mx, my) / Math.max(1, dt) * 1000;
    a.px = a.x; a.py = a.y;
    if (sp > 14) { a.moving = time + 110; if (!a.anim) this.face(a, mx, my); a.walk += Math.min(60, Math.hypot(mx, my)); }
    var act, n;
    if (!a.alive) { act = "ko"; n = 1; }
    else if (this.ended && this.win === (a.slot !== undefined)) { act = "victory"; n = Math.floor(time / 220) % 3; }
    else if (a.anim && time - a.anim.t0 < a.anim.ms) { act = a.anim.a; n = act === "run" ? Math.floor(time / 70) % 4 : Math.min(FRAMES.COUNT[act] - 1, Math.floor((time - a.anim.t0) / a.anim.ms * FRAMES.COUNT[act])); }
    else {
      a.anim = null;
      if (a.moving > time) { act = sp > 150 ? "run" : "walk"; n = Math.floor(a.walk / 18) % 4; }
      else if (a.flags & (a.uid !== undefined ? 64 : 512)) { act = "cast"; n = Math.floor(time / 160) % 3; }
      else { act = "idle"; n = (time % 3400) > 3250 ? 2 : (Math.floor(time / 420) % 2); }
    }
    var name = GFX.p.frames ? FRAMES.name(this, a.key, a.fd.d, act, n) : "";
    a.img.setFlipX(a.fd.flip);
    if (name) { if (a.img.texture.key !== name) a.img.setTexture(name); a.img.setAngle(0); }
    else a.img.setAngle(a.alive ? 0 : 90);
  }

  draw(dt, time) {
    var self = this, k = Math.min(1, dt / 70), frozen = time < this.freezeUntil;
    var put = function (a) {
      a.img.setPosition(a.x, a.y).setDepth(20 + a.y * 0.1);
      a.shadow.setPosition(a.x, a.y - 1).setDepth(19 + a.y * 0.1);
      a.tag.setPosition(a.x, a.y - a.h - 8).setDepth(30 + a.y * 0.1);
    };
    var bar = function (a, w, r, col, y) {
      a.bar.clear().setDepth(30 + a.y * 0.1);
      a.bar.fillStyle(0x1a1a24, 1).fillRect(a.x - w / 2 - 2, y - 2, w + 4, 8);
      a.bar.fillStyle(col, 1).fillRect(a.x - w / 2, y, Math.round(w * r), 4);
    };
    Object.keys(this.view).forEach(function (s) {
      var v = self.view[s];
      if (v.away) { v.img.setVisible(false); v.shadow.setVisible(false); v.tag.setVisible(false); v.bar.clear(); return; }
      if (+s !== self.me && !frozen) { v.x += (v.tx - v.x) * k; v.y += (v.ty - v.y) * k; }
      if (!frozen) self.picture(v, time, dt);
      put(v);
      v.img.setAlpha(!v.alive ? 0.65 : ((v.flags & 4) && Math.floor(time / 70) % 2 ? 0.35 : 1));
      if (time < (v.flash || 0)) v.img.setTint(0xff5050);
      else v.img.setTint((v.flags & 8) ? 0xff9a6a : ((v.flags & 2) ? 0x9a9aff : ((v.flags & 64) ? 0xffe27a : 0xffffff)));
      var r = Math.max(0, v.hp) / v.maxHp;
      if (v.alive) bar(v, 40, r, r > 0.5 ? 0x4cd964 : (r > 0.25 ? 0xf5c542 : 0xe5484d), v.y + 3);
      else bar(v, 40, (v.rev || 0) / 100, 0x7fdbff, v.y + 3);
    });
    Object.keys(this.fv).forEach(function (u) {
      var f = self.fv[u];
      if (!frozen) { f.x += (f.tx - f.x) * k; f.y += (f.ty - f.y) * k; self.picture(f, time, dt); }
      put(f);
      var gone = f.hp <= 0;
      f.img.setAlpha(gone ? 0.35 : (time < (f.flash || 0) ? 0.55 : 1)); f.tag.setVisible(!gone);
      f.img.setTint((f.flags & 2) ? 0x9a9aff : ((f.flags & 16) ? 0xffd866 : ((f.flags & 64) && Math.floor(time / 90) % 2 ? 0xffb0a0 : 0xffffff)));
      if (!f.main && !gone) bar(f, 46, f.hp / f.maxHp, 0xe5484d, f.y + 3); else f.bar.clear();
    });

    this.drawTele(time);
    Object.keys(this.projV).forEach(function (id) {
      var q = self.projV[id];
      if (!frozen) { q.x += q.vx * dt / 1000; q.y += q.vy * dt / 1000; q.life -= dt; q.o.rotation += dt / 80; }
      q.o.setPosition(q.x, q.y - 24).setDepth(60 + q.y * 0.1);
      if (q.life <= 0) { q.o.destroy(); delete self.projV[id]; }
    });
    this.drawHud(time);
  }

  drawTele(time) {
    var g = this.teleG, self = this; g.clear();
    this.teleV = this.teleV.filter(function (e) { return time - e.t0 < e.ms + 50; });
    this.teleV.forEach(function (e) {
      var p = Math.min(1, (time - e.t0) / e.ms), pulse = 0.75 + 0.25 * Math.sin(time / 60);
      var fill = 0.08 + 0.3 * p;
      if (p > 0.72) pulse = 1;                                   // the last moment: solid, get out NOW
      g.lineStyle(p > 0.72 ? 4 : 2, p > 0.72 ? 0xffd866 : 0xff6a5c, 0.95 * pulse);
      if (e.shape === "circle") {
        g.fillStyle(0xe5262c, fill).fillCircle(e.x, e.y, e.r); g.strokeCircle(e.x, e.y, e.r);
        g.fillStyle(0xe5262c, 0.35).fillCircle(e.x, e.y, e.r * p);
      } else if (e.shape === "line") {
        var dx = e.x2 - e.x, dy = e.y2 - e.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L * e.w / 2, ny = dx / L * e.w / 2;
        g.fillStyle(0xe5262c, fill);
        g.beginPath(); g.moveTo(e.x + nx, e.y + ny); g.lineTo(e.x2 + nx, e.y2 + ny); g.lineTo(e.x2 - nx, e.y2 - ny); g.lineTo(e.x - nx, e.y - ny); g.closePath(); g.fillPath(); g.strokePath();
        g.fillStyle(0xff6a5c, 0.6).fillCircle(e.x + dx * p, e.y + dy * p, Math.min(20, e.w / 2));
      } else if (e.shape === "lane") {
        g.fillStyle(0xe5262c, fill).fillRect(e.x, e.y - e.h / 2, e.x2 - e.x, e.h); g.strokeRect(e.x, e.y - e.h / 2, e.x2 - e.x, e.h);
        g.fillStyle(0xe5262c, 0.35).fillRect(e.x, e.y - e.h * p / 2, e.x2 - e.x, e.h * p);
      } else if (e.shape === "safe") {
        var x0 = self.X0 - 16, x1 = self.X1 + 16, y0 = GRID.oy, y1 = GRID.oy + GRID.rows * GRID.tile, A = 0.1 + 0.32 * p;
        g.fillStyle(0xe5262c, A);
        for (var yy = y0; yy < y1; yy += 8) {                    // red everywhere, except the circle
          var h = Math.min(8, y1 - yy), mid = yy + h / 2, half = Math.abs(mid - e.y) < e.r ? Math.sqrt(e.r * e.r - (mid - e.y) * (mid - e.y)) : 0;
          if (!half) g.fillRect(x0, yy, x1 - x0, h); else { g.fillRect(x0, yy, Math.max(0, e.x - half - x0), h); g.fillRect(e.x + half, yy, Math.max(0, x1 - e.x - half), h); }
        }
        g.lineStyle(4, 0x7be08a, pulse).strokeCircle(e.x, e.y, e.r); g.fillStyle(0x7be08a, 0.2).fillCircle(e.x, e.y, e.r);
      } else if (e.shape === "heal") {
        g.lineStyle(4, 0x7be08a, pulse).strokeCircle(e.x, e.y - 30, e.r * (1.6 - p));
      } else if (e.shape === "timing") {
        var v = self.view[e.slot] || e, hot = p > 1 - ARENA.dodge.perfect / e.ms;
        g.lineStyle(5, hot ? 0x7be08a : 0xffffff, 1).strokeCircle(v.x, v.y - 24, 26 + 74 * (1 - p));
        g.lineStyle(3, 0xffd866, 0.9).strokeCircle(v.x, v.y - 24, 26);
      }
    });
  }

  drawHud(time) {
    var g = this.hudG, b = this.boss, bw = 520, bx = W / 2 - bw / 2, r = Math.max(0, b.hp) / b.maxHp;
    g.clear();
    g.fillStyle(0x1a1a24, 1).fillRect(bx - 3, 31, bw + 6, 27);
    g.fillStyle(0x4a4a5e, 1).fillRect(bx, 34, bw, 14);
    g.fillStyle(r > 0.55 ? 0xe5484d : (r > 0.25 ? 0xff8a3d : 0xc04cff), 1).fillRect(bx, 34, Math.round(bw * r), 14);
    g.fillStyle(0xffffff, 0.35).fillRect(bx + bw * 0.55, 34, 2, 14).fillRect(bx + bw * 0.25, 34, 2, 14);
    g.fillStyle(0x4a4a5e, 1).fillRect(bx, 51, bw, 4);
    g.fillStyle((b.flags & 2) ? 0xffffff : 0xffd866, 1).fillRect(bx, 51, Math.round(bw * ((b.flags & 2) ? 1 : b.brk / 100)), 4);
    this.hpT.setText(Math.max(0, Math.round(b.hp)) + " / " + Math.round(b.maxHp));
    var y = COOP.on ? 136 : 62, self = this;
    this.list.forEach(function (p) {
      var v = self.view[p.slot]; if (!v) return;
      var x = W - 214, q = Math.max(0, v.hp) / v.maxHp;
      g.fillStyle(0x14142b, 0.75).fillRect(x, y, 200, 22);
      g.fillStyle(0x4a4a5e, 1).fillRect(x + 64, y + 7, 128, 8);
      g.fillStyle(v.away ? 0x777777 : (q > 0.5 ? 0x4cd964 : (q > 0.25 ? 0xf5c542 : 0xe5484d)), 1).fillRect(x + 64, y + 7, Math.round(128 * (v.away ? 0 : q)), 8);
      if (!v.nameT) v.nameT = UI.text(self, x + 6, y + 11, v.name, 7, p.slot === self.me ? "#ffd866" : "#ffffff", { raw: true }).setOrigin(0, 0.5).setDepth(960);
      y += 25;
    });
    var now = this.time.now;
    var cool = function (bt, until) {
      var left = Math.max(0, until - now);
      bt.cv.setVisible(left > 60); bt.cdT.setText(left > 600 ? (left / 1000).toFixed(left > 9500 ? 0 : 1) : "");
      bt.r.setStrokeStyle(2, left > 60 ? 0x5a5a7a : 0xf4e9c8);
    };
    this.buttons.forEach(function (bt, i) { cool(bt, self.cd[i] || 0); });
    cool(this.dodgeB, this.dodgeUntil);
    if (this.hits && time - this.hitsAt > 2200) this.hits = 0;
    this.comboT.setText(this.hits > 1 ? this.hits + " HITS" : "");
    var me = this.view[this.me], mashing = me && (me.flags & 512) && this.mashV;
    this.mashT.setText(mashing ? "MASH! " + this.mashV.count + "/" + this.mashV.need : "").setScale(mashing ? 1 + 0.08 * Math.sin(time / 50) : 1);
    var warn = (!this.host && !this.ended && time - this.lastSnap > 1600) ? "WAITING FOR THE HOST..." : (me && !me.alive && !this.ended ? "KNOCKED OUT! A FRIEND CAN STAND BY YOU TO GET YOU UP." : "");
    if (warn !== this.warned) { this.warned = warn; this.warnT.setText(warn); }
  }

  /* ================================================================ events that every screen shows */
  ev(e) {                                           // the host: show it here and tell the others (with the next picture)
    if (this.host && this.sim) this.sim.out.push(e);
    this.play(e);
  }

  burst(x, y, col, n, spread) {
    for (var i = 0; i < n; i++) {
      var r = this.add.rectangle(x, y, 5, 5, col).setDepth(975), a = Math.random() * Math.PI * 2, d = spread * (0.4 + Math.random() * 0.6);
      this.tweens.add({ targets: r, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, alpha: 0, scale: 0.3, duration: 260, onComplete: function (tw, t) { t[0].destroy(); } });
    }
  }

  play(e) {
    var self = this, now = this.time.now, v, f;
    if (e.e === "tele") {
      var c = Object.assign({ t0: now }, e); this.teleV.push(c);
      if (e.note && (e.slot === undefined || e.slot === this.me)) this.say(e.note, 2200);
      f = this.fv[e.uid]; if (f && (!f.anim || f.anim.a !== "cast")) this.anim(f, "cast", e.ms, e.shape === "safe" || e.shape === "lane" ? null : (e.x2 !== undefined ? { x: e.x2, y: e.y2 } : e));
      SND.sfx("tick");
    } else if (e.e === "tcancel") {
      this.teleV = this.teleV.filter(function (x) { return x.uid !== e.uid; });
      f = this.fv[e.uid]; if (f) f.anim = null;
    } else if (e.e === "boom") {
      SND.sfx("boom"); this.burst(e.x, e.y, e.col || 0xff6a5c, 10, e.r);
      var c2 = this.add.circle(e.x, e.y, e.r, e.col || 0xff6a5c, 0.5).setDepth(70);
      this.tweens.add({ targets: c2, alpha: 0, scale: 1.2, duration: 280, onComplete: function () { c2.destroy(); } });
    } else if (e.e === "sweep") {
      var s = this.add.rectangle(this.X0 - 16, e.y, 40, e.h, 0xfff1c4, 0.9).setOrigin(0, 0.5).setDepth(72);
      this.tweens.add({ targets: s, width: this.X1 - this.X0 + 32, alpha: 0, duration: 320, onComplete: function () { s.destroy(); } });
      SND.sfx("whoosh");
    } else if (e.e === "shake") {
      this.cameras.main.shake(180, 0.007);
    } else if (e.e === "flash") {
      this.cameras.main.flash(160, 255, 90, 70);
    } else if (e.e === "proj") {
      var o = this.projArt(e);
      var L = Math.hypot(e.tx - e.x, e.ty - e.y) || 1;
      this.projV[e.id] = { o: o, x: e.x, y: e.y, vx: (e.tx - e.x) / L * e.sp, vy: (e.ty - e.y) / L * e.sp, life: e.life };
      SND.sfx(e.mine ? "swing" : "whoosh");
    } else if (e.e === "pend") {
      var q = this.projV[e.id]; if (q) { q.o.destroy(); delete this.projV[e.id]; }
    } else if (e.e === "anim") {
      if (e.foe !== undefined) this.anim(this.fv[e.foe], e.a, e.ms || 320);
      else this.anim(this.view[e.who], e.a, 260, this.fv[e.uid]);
    } else if (e.e === "dodge") {
      v = this.view[e.slot]; if (v) { SND.sfx("whoosh"); if (e.slot !== this.me) { v.anim = { a: "run", t0: now, ms: 200 }; this.ghost(v); } }
    } else if (e.e === "dmg") {                     // hit feel: flash, sparks, the number, a tiny stop on big hits
      f = this.fv[e.uid]; if (!f) return;
      UI.float(this, f.x + (Math.random() * 36 - 18), f.y - f.h + 6, String(e.v), e.crit ? "#ffd866" : "#ffffff", e.crit || e.big ? 22 : 13);
      if (e.quiet) return;
      f.flash = now + 70; if (!f.anim) this.anim(f, "hit", 180);
      this.burst(f.x + (Math.random() * 24 - 12), f.y - f.h * 0.45, e.crit ? 0xffd866 : 0xffffff, e.big || e.crit ? 12 : 4, e.big || e.crit ? 56 : 30);
      SND.sfx(e.crit ? "crit" : "hit");
      if (e.big || e.crit) { this.freezeUntil = now + 80; this.cameras.main.shake(90, 0.004); }
      if (e.by === this.me) { this.hits++; this.hitsAt = now; }
    } else if (e.e === "hurt") {
      v = this.view[e.slot]; if (!v) return;
      UI.float(this, v.x, v.y - 56, "-" + e.v, "#ff6b6b", e.tick ? 11 : 17);
      if (!e.tick) {
        v.flash = now + 90; this.anim(v, "hit", 240); this.burst(v.x, v.y - 26, 0xff6b6b, 8, 40); SND.sfx("hit");
        if (e.slot === this.me) { this.hits = 0; this.freezeUntil = now + 60; this.cameras.main.shake(140, 0.008); }
      }
    } else if (e.e === "heal") {
      SND.sfx("heal"); v = this.view[e.who]; if (v) UI.float(this, v.x, v.y - 50, "+" + e.v, "#7be08a", 14);
    } else if (e.e === "shout") {
      f = this.fv[e.uid] || this.boss;
      if (e.text) this.shoutAt(f, e.text, e.col || "#ffd866");
      if (e.say) this.say(e.say, 3000);
      if (e.voice && f.main) VOICE.say(this.stageId, e.voice);
      if (e.text === "BREAK!") { this.freezeUntil = now + 140; this.cameras.main.shake(220, 0.009); this.burst(f.x, f.y - f.h / 2, 0xffd866, 26, 90); SND.sfx("crash"); }
      if (e.text === "PHASE 2!" || e.text === "RAGE!") { this.cameras.main.flash(220, 255, 120, 80); SND.sfx("rage"); }
    } else if (e.e === "down") {
      f = this.fv[e.uid]; if (f) { f.alive = false; this.burst(f.x, f.y - f.h / 2, 0xffffff, 24, 80); this.cameras.main.shake(200, 0.007); VOICE.say(f.key, "down"); }
    } else if (e.e === "mash") {
      if (e.slot === this.me) this.mashV = { count: e.count, need: e.need };
    } else if (e.e === "tp") {
      v = this.view[e.slot]; if (v) { this.ghost(v); v.x = v.tx = e.x; v.y = v.ty = e.y; }
    } else if (e.e === "txt") {
      v = this.view[e.slot]; if (v) UI.float(this, v.x, v.y - 70, e.text, e.col || "#ffffff", 11);
    } else if (e.e === "deny") {
      if (e.slot === this.me) { v = this.view[this.me]; UI.float(this, v.x, v.y - 70, e.why, "#ff8a80", 10); delete this.cd[e.i]; }
    } else if (e.e === "end") {
      this.finish(e);
    }
  }

  shoutAt(f, text, col) {
    var t = UI.text(this, f.x, f.y - f.h - 26, text, f.main ? 14 : 10, col, { stroke: "#1a1a24", strokeThickness: 6 }).setOrigin(0.5).setDepth(980).setScale(1.5);
    this.tweens.add({ targets: t, scale: 1, duration: 140 });
    this.tweens.add({ targets: t, y: t.y - 24, alpha: 0, duration: 700, delay: 500, onComplete: function () { t.destroy(); } });
  }

  projArt(e) {
    var col = { book: 0xd9534f, zap: 0xffe066, desk: 0x9c6b3f, ball: 0xffffff, shoe: 0x7a5230, beam: 0x6fe8ff, pen: 0x2b2b3a, makeup: 0xff8fc7, bb: 0xc7ccd4, talk: 0xb98cff }[e.art] || 0xffffff;
    var s = { ball: 26, beam: 36, desk: 24, shoe: 20, book: 20, bb: 8, zap: 14, pen: 12, makeup: 14, talk: 14 }[e.art] || 12;
    var o = e.art === "beam" || e.art === "book" || e.art === "desk" || e.art === "pen" ? this.add.rectangle(0, 0, s, s * (e.art === "beam" || e.art === "pen" ? 0.45 : 0.7), col) : this.add.circle(0, 0, s / 2, col);
    o.setStrokeStyle(2, e.mine ? 0x1a1a24 : 0xff3b30);
    return o;
  }

  /* ================================================================ the picture from the host */
  applySnap(m) {
    var self = this, now = this.time.now;
    (m.pl || []).forEach(function (a) {
      var v = self.view[a[0]]; if (!v) return;
      var me = a[0] === self.me;
      if (!me) { v.tx = a[1]; v.ty = a[2]; }
      v.hp = a[3]; v.maxHp = a[6] || v.maxHp; v.flags = a[4]; v.alive = !!(a[4] & 1); v.away = !!(a[4] & 256); v.rev = a[8];
      if (me) {
        (a[5] || []).forEach(function (left, i) { if (left > 0) self.cd[i] = now + left; else if ((self.cd[i] || 0) > now + 250) delete self.cd[i]; });
        if (a[7] > 0) self.dodgeUntil = now + a[7];
      }
    });
    (m.f || []).forEach(function (a) {
      var f = self.fv[a[0]]; if (!f) return;
      f.tx = a[1]; f.ty = a[2]; f.hp = a[3]; f.flags = a[4]; f.alive = !!(a[4] & 1); f.brk = a[5];
      if (!f.anim && f.alive && !(f.moving > now) && !(a[4] & 64)) f.fd = { d: "l", flip: !(a[4] & 128) };     // standing: look at the friends
    });
  }

  guestMsg(m) {
    var self = this;
    if (m.k !== "asn") return;
    this.lastSnap = this.time.now;
    this.applySnap(m);
    (m.ev || []).forEach(function (e) { self.play(e); });
  }

  hostMsg(m) {
    var p = this.sim && this.sim.players[m.s];
    if (!p || this.sim.over) return;
    if (m.k === "ap") {
      if (!p.alive || p.stunUntil > this.sim.t) return;
      var x = +m.x, y = +m.y;
      if (isFinite(x) && isFinite(y)) { p.x = this.clampX(x); p.y = this.clampY(y); p.flip = !!m.f; }
    } else if (m.k === "as") this.useSkill(m.s, m.i | 0);
  }

  /* ================================================================ the end */
  finish(e) {
    if (this.ended) return;
    this.ended = true;
    this.win = !!e.win; this.rows = e.rows || [];
    this.teleV = []; this.queued = null; this.mashV = null;
    Object.keys(this.view).forEach(function (s) { this.view[s].anim = null; }, this);
    Object.keys(this.fv).forEach(function (u) { this.fv[u].anim = null; }, this);
    SND.music(this.win ? "victory" : "defeat");
    this.cameras.main.flash(300, 255, 255, 255);
    var t = UI.text(this, W / 2, 200, this.win ? "VICTORY!" : "DEFEATED...", 52, this.win ? "#ffd866" : "#ff6b6b", { stroke: "#1a1a24", strokeThickness: 12 }).setOrigin(0.5).setDepth(990).setScale(0);
    this.tweens.add({ targets: t, scale: 1, duration: 600, ease: "Back.easeOut" });
    if (this.win) {                                    // the same reward as winning the turn-based fight
      var reg = this.registry, loot = LOOT.drop(reg, this.stageId, this.diff, !!reg.get(this.st.wonKey));
      reg.set("gold", (reg.get("gold") || 0) + loot.gold);
      reg.set(this.st.wonKey, true);
      UI.text(this, W / 2, 300, "+" + loot.gold + " GOLD", 14, "#ffd866", { stroke: "#1a1a24", strokeThickness: 6 }).setOrigin(0.5).setDepth(990);
    }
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
    UI.go(this, this.st.back[0], Object.assign({}, this.st.back[1], { result: this.win ? "won" : "lost", boss: this.stageId, paid: 0, saved: false }));
  }
}
