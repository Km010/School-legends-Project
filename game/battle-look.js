// battle-look.js - the cinematic look of every fight (Nette, Thanet, Supinij and the training room).
// It is added on top of the old backdrop, so nothing about the rules or the squares changes:
//   * lamps with light cones and warm/cold pools of light on the floor, soft shadows, darker corners
//   * floating dust, a colour grade, and a glowing aura under the boss
//   * each room has its own life: bubbling flasks and sparks (lab), mist and ripples (toilet),
//     golden sunbeams from tall windows (history room), sweeping spotlights (training room)
//   * a boss name card swoops across the screen when the fight starts
// To change a room's colours, edit BATTLEFX.themes below.

const BATTLEFX = {
  themes: {
    nette:   { light: 0xfff0d8, tint: 0x66e0c8, aura: 0x55f0c0, grade: 0x40d0c0, gradeA: 0.035, mote: 0xaaf0e0, motes: 26 },
    thanet:  { light: 0xdff8f0, tint: 0x7ad8d0, aura: 0xffa040, grade: 0x30b0b0, gradeA: 0.05, mote: 0xc8f4f0, motes: 18 },
    supinij: { light: 0xffd08a, tint: 0xffb860, aura: 0xffc850, grade: 0xff8a30, gradeA: 0.06, mote: 0xffe0a0, motes: 40 },
    kongpandin: { light: 0xe8f0ff, tint: 0x6aa8ff, aura: 0xff5a40, grade: 0x4080ff, gradeA: 0.035, mote: 0xdfe8ff, motes: 20 },
    dummy:   { light: 0xcfe0ff, tint: 0x6aa8ff, aura: 0x6aa8ff, grade: 0x4070ff, gradeA: 0.04, mote: 0xaac8ff, motes: 18 }
  },

  build: function (s) {
    var th = BATTLEFX.themes[s.stageId] || BATTLEFX.themes.nette;
    CVIEW.tex(s);
    var ADD = Phaser.BlendModes.ADD, R = CVIEW.rng(s.stageId.length * 131 + 7), i, k;
    var ox = GRID.ox, oy = GRID.oy, T = GRID.tile, gw = GRID.cols * T, gh = GRID.rows * T;
    var fx = s.fx = { th: th, lamps: [], pools: [], motes: [], flasks: [], bubbles: [], ripples: [], fog: [], shafts: [], aura: null, extra: null, spark: null, nextSpark: 3, nextBubble: 0, nextRipple: 1 };
    var glow = function (x, y, tint, sx, sy, a, d) {
      return s.add.image(x, y, "vw_glow").setBlendMode(ADD).setTint(tint).setScale(sx, sy).setAlpha(a).setDepth(d);
    };

    // ---- soft shadows: under the back wall, down both sides, along the bottom
    var ao = s.add.graphics().setDepth(1.2);
    [0.32, 0.22, 0.14, 0.08, 0.04].forEach(function (a, j) { ao.fillStyle(0x08061a, a); ao.fillRect(ox, oy + j * 8, gw, 8); });
    [0.24, 0.15, 0.08, 0.04].forEach(function (a, j) {
      ao.fillStyle(0x08061a, a); ao.fillRect(ox + j * 8, oy, 8, gh); ao.fillRect(ox + gw - (j + 1) * 8, oy, 8, gh);
    });
    [0.04, 0.09, 0.16].forEach(function (a, j) { ao.fillStyle(0x08061a, a); ao.fillRect(ox, oy + gh - 24 + j * 8, gw, 8); });

    // ---- four lamps on the back wall: light cones and a pool of light on the floor
    for (i = 0; i < 4; i++) {
      var lx = ox + gw * (i + 0.5) / 4;
      var cone = s.add.graphics().setDepth(1.3).setBlendMode(ADD);
      cone.fillStyle(th.light, 0.022);
      cone.fillPoints([{ x: lx - 14, y: 56 }, { x: lx + 14, y: 56 }, { x: lx + 130, y: oy + gh - 30 }, { x: lx - 130, y: oy + gh - 30 }], true);
      var fix = s.add.graphics().setDepth(1.4);
      fix.fillStyle(0x2a2e3c, 1); fix.fillRect(lx - 16, 52, 32, 6);
      fix.fillStyle(0xfff6dc, 1); fix.fillRect(lx - 12, 56, 24, 3);
      var lg = glow(lx, 60, th.light, 1.5, 0.6, 0.45, 1.4);
      fx.lamps.push({ cone: cone, glow: lg, tired: s.stageId === "thanet" ? i === 1 : i === 2, ph: R() * 6 });
      fx.pools.push({ o: glow(lx, oy + gh * 0.55, th.light, 2.6, 1.7, 0.04, 1.3), ph: R() * 6 });
    }
    // light on the two side walls (shelves, doors)
    glow(40, oy + gh / 2, th.tint, 1.4, 4.4, 0.06, 1.3);
    glow(ox + gw + 56 + DX * 0, oy + gh / 2, th.tint, 1.4, 4.4, 0.06, 1.3);

    // ---- the room's own life
    if (s.stageId === "nette") BATTLEFX.lab(s, fx, glow, R);
    else if (s.stageId === "thanet") BATTLEFX.toilet(s, fx, glow, R);
    else if (s.stageId === "supinij") BATTLEFX.library(s, fx, glow, R);
    else BATTLEFX.dojo(s, fx, glow, R);

    // ---- an aura under the boss (it follows him or her)
    fx.aura = glow(0, 0, th.aura, 1.9, 0.75, 0.0, 19);

    // ---- dust in the light, colour grade, darker corners (above the fighters, below the panels)
    for (i = 0; i < th.motes; i++) {
      var m = glow(ox + R() * gw, oy + R() * gh, th.mote, 0.04 + R() * 0.06, 0.04 + R() * 0.06, 0.5, 88);
      fx.motes.push({ o: m, x: m.x, y: m.y, sp: 2 + R() * 4, ph: R() * 6 });
    }
    s.add.rectangle(W / 2, 300, W, 600, th.grade, th.gradeA).setBlendMode(ADD).setDepth(87);
    if (GFX.p.finish) s.add.image(W / 2, 300, "vw_vig").setDisplaySize(W, 600).setDepth(88);

    s.events.on("update", BATTLEFX.tick, s);
    s.events.once("shutdown", function () { s.events.off("update", BATTLEFX.tick, s); });
  },

  // put this layer on, or take it off, to match the graphics level (also in the middle of a fight)
  match: function (s) {
    if (!!GFX.p.looks === !!s.fxObjs) return;
    if (s.fxObjs) {
      s.events.off("update", BATTLEFX.tick, s);
      s.fxObjs.forEach(function (o) { o.destroy(); });
      s.fxObjs = null; s.fx = null;
      return;
    }
    var before = s.children.list.slice();
    BATTLEFX.build(s);
    s.fxObjs = s.children.list.filter(function (o) { return before.indexOf(o) < 0; });
  },

  /* ---------------------------------------------------------------- the lab: glowing flasks, bubbles, sparks */
  lab: function (s, fx, glow, R) {
    var cols = [0xff6b9a, 0x7be08a, 0x6fb3ff, 0xffd866];
    [8, 728 + DW].forEach(function (x, side) {
      for (var sh = 0; sh < 3; sh++) for (var f = 0; f < 2; f++) {
        var c = cols[(sh + f + side) % 4], fxp = x + 12 + f * 26 + 8, fyp = 92 + sh * 118 + 41;
        fx.flasks.push({ o: glow(fxp, fyp, c, 0.55, 0.55, 0.4, 1.5), ph: R() * 6 });
        fx.flasks[fx.flasks.length - 1].x = fxp; fx.flasks[fx.flasks.length - 1].y = fyp - 14; fx.flasks[fx.flasks.length - 1].c = c;
      }
    });
    (s.tableList || []).forEach(function (t) {
      var c = cols[(t[0] + t[1]) % 4];
      fx.flasks.push({ o: glow(GRID.x(t[0]), GRID.y(t[1]) - 24, c, 0.5, 0.4, 0.3, 21 + t[1] * 10 + 0.4), ph: R() * 6, x: 0, y: 0, c: c, noBubbles: true });
    });
    fx.bub = s.add.graphics().setDepth(1.6);
    fx.spark = glow(0, 0, 0xbff4ff, 1, 1, 0, 98);
  },

  /* ---------------------------------------------------------------- the toilet: mist, ripples, shiny floor */
  toilet: function (s, fx, glow, R) {
    var ox = GRID.ox, oy = GRID.oy, T = GRID.tile, gw = GRID.cols * T, i;
    for (i = 0; i < 5; i++) {
      var f = glow(ox + R() * gw, oy + (2.6 + i * 0.7) * T, 0xc4f0ea, 5, 0.9, 0.08, 4);
      fx.fog.push({ o: f, sp: (i % 2 ? 1 : -1) * (5 + R() * 6), x: f.x });
    }
    var g = s.add.graphics().setDepth(1.3).setBlendMode(Phaser.BlendModes.ADD);          // gloss on the tiles
    for (i = 0; i < 7; i++) {
      g.fillStyle(0xffffff, 0.035 + (i % 3) * 0.012);
      var x = ox + i * 150 - 40;
      g.fillPoints([{ x: x, y: oy + GRID.rows * T }, { x: x + 40, y: oy + GRID.rows * T }, { x: x + 40 + 160, y: oy }, { x: x + 160, y: oy }], true);
    }
    fx.pud = { x: ox + 6 * T + 10, y: oy + 5 * T - 24 };
    fx.rip = s.add.graphics().setDepth(1.6);
  },

  /* ---------------------------------------------------------------- the history room: gold beams, warm shelves */
  library: function (s, fx, glow, R) {
    var ox = GRID.ox, oy = GRID.oy, T = GRID.tile, gw = GRID.cols * T, gh = GRID.rows * T;
    var wall = s.add.graphics().setDepth(1.1);
    var self = fx;
    [ox + 90, ox + 220, ox + gw - 270, ox + gw - 140].forEach(function (x, i) {
      wall.fillStyle(0x3a2018, 1); wall.fillRect(x - 20, 6, 40, 46);
      wall.fillStyle(0xffd890, 1); wall.fillRect(x - 17, 9, 34, 40);
      wall.fillStyle(0x6a3a22, 1); wall.fillRect(x - 1, 9, 2, 40); wall.fillRect(x - 17, 28, 34, 2);
      glow(x, 30, 0xffd890, 0.9, 0.7, 0.5, 1.2);
      var b = s.add.graphics().setDepth(1.3).setBlendMode(Phaser.BlendModes.ADD);
      var lean = (i < 2 ? 1 : -1) * 180;
      b.fillStyle(0xffd890, 0.065);
      b.fillPoints([{ x: x - 17, y: 52 }, { x: x + 17, y: 52 }, { x: x + 17 + lean, y: oy + gh - 20 }, { x: x - 17 + lean, y: oy + gh - 20 }], true);
      b.fillStyle(0xffd890, 0.04);
      b.fillPoints([{ x: x - 6, y: 52 }, { x: x + 6, y: 52 }, { x: x + 6 + lean, y: oy + gh - 20 }, { x: x - 6 + lean, y: oy + gh - 20 }], true);
      self.shafts.push({ g: b, ph: R() * 6 });
    });
    for (var sh = 0; sh < 3; sh++) glow(40, 92 + sh * 118 + 38, 0xffb060, 1.1, 0.8, 0.24, 1.5);       // lamps on the shelves
  },

  /* ---------------------------------------------------------------- the training room: sweeping spotlights */
  dojo: function (s, fx, glow) {
    var ox = GRID.ox, oy = GRID.oy, T = GRID.tile, gw = GRID.cols * T;
    fx.spot = s.add.graphics().setDepth(1.3).setBlendMode(Phaser.BlendModes.ADD);
    fx.spotPool = [glow(ox + gw * 0.25, oy + 3 * T, 0x6aa8ff, 2.2, 1.6, 0.12, 1.3), glow(ox + gw * 0.75, oy + 3 * T, 0xff7a7a, 2.2, 1.6, 0.12, 1.3)];
    fx.ring = s.add.graphics().setDepth(1.3).setBlendMode(Phaser.BlendModes.ADD);
  },

  /* ---------------------------------------------------------------- things that move */
  tick: function (time, delta) {
    var s = this, fx = s.fx;
    if (!fx) return;
    var t = time / 1000, dt = Math.min(delta, 60) / 1000, i, ox = GRID.ox, oy = GRID.oy, T = GRID.tile, gw = GRID.cols * T, gh = GRID.rows * T;
    for (i = 0; i < fx.lamps.length; i++) {
      var l = fx.lamps[i], f = 1;
      if (l.tired) f = (Math.sin(t * 0.45 + l.ph) > 0.9 && Math.sin(t * 23 + l.ph) * Math.sin(t * 7.3) > 0) ? 0.3 : 1;
      l.glow.setAlpha(0.45 * f); l.cone.setAlpha(f);
    }
    for (i = 0; i < fx.pools.length; i++) fx.pools[i].o.setAlpha(0.04 * (0.8 + 0.2 * Math.sin(t * 0.8 + fx.pools[i].ph)));
    for (i = 0; i < fx.shafts.length; i++) fx.shafts[i].g.setAlpha(0.75 + 0.25 * Math.sin(t * 0.7 + fx.shafts[i].ph));
    for (i = 0; i < fx.motes.length; i++) {
      var m = fx.motes[i]; m.y -= m.sp * dt; m.x += Math.sin(t * 0.8 + m.ph) * 4 * dt;
      if (m.y < oy) { m.y = oy + gh; m.x = ox + Math.random() * gw; }
      m.o.setPosition(m.x, m.y).setAlpha(0.55 * (0.5 + 0.5 * Math.sin(t * 1.6 + m.ph)));
    }
    // the aura under the boss
    var bu = s.bossUnit, a = fx.aura;
    if (a) {
      if (bu && s.boss && s.boss.alive) a.setPosition(bu.x, bu.y - 4).setDepth(bu.shadow.depth - 0.1).setAlpha(0.2 + 0.08 * Math.sin(t * 2));
      else a.setAlpha(Math.max(0, a.alpha - dt));
    }
    // lab
    for (i = 0; i < fx.flasks.length; i++) { var fl = fx.flasks[i]; fl.o.setAlpha(0.3 + 0.15 * Math.sin(t * 1.6 + fl.ph)); }
    if (fx.bub) {
      fx.nextBubble -= dt;
      if (fx.nextBubble <= 0) {
        fx.nextBubble = 0.25 + Math.random() * 0.4;
        var src = fx.flasks[Math.floor(Math.random() * Math.min(12, fx.flasks.length))];
        if (src && !src.noBubbles) fx.bubbles.push({ x: src.x + (Math.random() - 0.5) * 8, y: src.y, vy: 14 + Math.random() * 10, life: 1, c: src.c });
      }
      var bg = fx.bub; bg.clear();
      for (i = fx.bubbles.length - 1; i >= 0; i--) {
        var b = fx.bubbles[i]; b.y -= b.vy * dt; b.life -= dt * 0.8;
        if (b.life <= 0) { fx.bubbles.splice(i, 1); continue; }
        bg.lineStyle(1, b.c, b.life); bg.strokeCircle(b.x + Math.sin(t * 5 + i) * 2, b.y, 2 + (1 - b.life) * 2);
      }
      fx.nextSpark -= dt;
      if (fx.nextSpark <= 0 && fx.spark && (s.tableList || []).length) {
        fx.nextSpark = 5 + Math.random() * 5;
        var tb = s.tableList[Math.floor(Math.random() * s.tableList.length)];
        fx.spark.setPosition(GRID.x(tb[0]), GRID.y(tb[1]) - 26).setAlpha(0.9).setScale(0.9);
        s.tweens.add({ targets: fx.spark, alpha: 0, scale: 0.3, duration: 320 });
      }
    }
    // toilet
    for (i = 0; i < fx.fog.length; i++) {
      var fo = fx.fog[i]; fo.x += fo.sp * dt; if (fo.x > ox + gw + 200) fo.x = ox - 200; if (fo.x < ox - 200) fo.x = ox + gw + 200;
      fo.o.setX(fo.x).setAlpha(0.07 + 0.03 * Math.sin(t * 0.6 + i));
    }
    if (fx.rip) {
      fx.nextRipple -= dt;
      if (fx.nextRipple <= 0) { fx.nextRipple = 1.8 + Math.random() * 1.4; fx.ripples.push({ age: 0 }); }
      var rg = fx.rip; rg.clear();
      for (i = fx.ripples.length - 1; i >= 0; i--) {
        var r = fx.ripples[i]; r.age += dt * 0.7;
        if (r.age >= 1) { fx.ripples.splice(i, 1); continue; }
        rg.lineStyle(1.5, 0xe8fbff, 0.7 * (1 - r.age)); rg.strokeEllipse(fx.pud.x, fx.pud.y, 14 + r.age * 70, 5 + r.age * 22);
      }
    }
    // training room
    if (fx.spot) {
      var sg = fx.spot; sg.clear();
      [[ox + gw * 0.25, 0x6aa8ff, 0], [ox + gw * 0.75, 0xff7a7a, 2.4]].forEach(function (p, j) {
        var ang = Math.sin(t * 0.5 + p[2]) * 0.42, ex = p[0] + Math.sin(ang) * 380, ey = oy + gh * 0.7;
        sg.fillStyle(p[1], 0.07);
        sg.fillPoints([{ x: p[0] - 10, y: 56 }, { x: p[0] + 10, y: 56 }, { x: ex + 90, y: ey }, { x: ex - 90, y: ey }], true);
        fx.spotPool[j].setPosition(ex, ey);
      });
      var rr = fx.ring; rr.clear(); rr.lineStyle(4, 0xffffff, 0.12 + 0.08 * Math.sin(t * 1.5)); rr.strokeCircle(ox + 7 * T, oy + 3 * T, 70);
    }
  },

  /* ---------------------------------------------------------------- the boss name card */
  card: function (s) {
    if (s.dummy || s.testFight || !s.boss) return;
    var name = String(s.boss.name).toUpperCase(), sub = s.st.mood || "";
    SND.sfx("whoosh");
    var band = s.add.rectangle(W / 2, 236, W, 92, 0x0b0f24, 0.78).setDepth(400).setScale(1, 0);
    var l1 = s.add.rectangle(W / 2, 192, W, 3, 0xe7c35a, 1).setDepth(401).setScale(0, 1);
    var l2 = s.add.rectangle(W / 2, 280, W, 3, 0xe7c35a, 1).setDepth(401).setScale(0, 1);
    var tx = UI.text(s, W + 360, 232, name, 24, "#ffffff", { stroke: "#1a1a24", strokeThickness: 6 }).setOrigin(0.5).setDepth(402);
    var ts = UI.text(s, -300, 266, sub, 9, "#ffd866", { stroke: "#1a1a24", strokeThickness: 4 }).setOrigin(0.5).setDepth(402);
    var all = [band, l1, l2, tx, ts];
    s.tweens.add({ targets: band, scaleY: 1, duration: 160 });
    s.tweens.add({ targets: [l1, l2], scaleX: 1, duration: 260 });
    s.tweens.add({ targets: tx, x: W / 2, duration: 420, ease: "Back.easeOut" });
    s.tweens.add({ targets: ts, x: W / 2, duration: 520, ease: "Cubic.easeOut" });
    s.time.delayedCall(1700, function () {
      s.tweens.add({ targets: all, alpha: 0, duration: 300, onComplete: function () { all.forEach(function (o) { o.destroy(); }); } });
    });
  }
};

// every fight draws its old backdrop first, then this goes on top
(function () {
  var drawOld = BattleScene.prototype.drawBackdrop;
  BattleScene.prototype.drawBackdrop = function () {
    drawOld.call(this);
    this.fxObjs = null;                              // the scene is used again for every fight
    BATTLEFX.match(this);
    if (this.fxObjs) BATTLEFX.card(this);            // the boss name card, only when the fight starts
  };
  BattleScene.prototype.gfxRefresh = function () { BATTLEFX.match(this); };
})();
