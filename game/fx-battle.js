// fx-battle.js - the battle effects: hits, heals, lightning, explosions, thrown things, wind, DRAGO, a flourish
// for every skill, the enemies' attacks, the victory party and the defeat mood.
// Every method is only WRAPPED: the old one runs as before and the effect goes on top, so no rule, number
// or timing changes. Nothing here moves a character. Times go through scene.dur() (the FAST button).
// Layers: floor marks use depth 4-5 (under the blue and red squares and the fighters), whole-board light and
// shade 89 (under the text panels), everything in the air 300-308. All of these zoom with the board and stay
// under the banners, the victory bill and the hints.

(function () {
  if (typeof BattleScene === "undefined" || typeof FX === "undefined") return;

  var P = BattleScene.prototype;
  var ADD = Phaser.BlendModes.ADD;
  var MARK = 4.2, FLOOR = 4.5, VEIL = 89, STREAK = 301, BEAM = 302, AIR = 306;

  /* ================================================================ small tools */
  // an effect must never stop a fight: if one breaks, the game goes on without it
  function safe(fn) {
    try { fn(); } catch (err) { if (window.console) console.warn("fx-battle", err); }
  }

  function wrap(name, make) {
    var old = P[name];
    if (typeof old === "function") P[name] = make(old);
  }
  // run the old method, then the effect
  function after(name, fx) {
    wrap(name, function (old) {
      return function () {
        var r = old.apply(this, arguments);
        var s = this, args = arguments;
        safe(function () { fx.apply(s, args); });
        return r;
      };
    });
  }

  // what this fight remembers (cleared when the screen closes)
  function mem(s) {
    if (s.__fxb) return s.__fxb;
    var m = s.__fxb = { snd: {}, boomAt: -1, boomN: 0, from: null, streak: null, projHit: null, pcx: null, tint: null };
    s.events.once("shutdown", function () { s.__fxb = null; });
    return m;
  }

  // the same sound only once in a moment
  function sfx(s, name) {
    var m = mem(s), now = s.time.now;
    if (m.snd[name] !== undefined && now - m.snd[name] >= 0 && now - m.snd[name] < 130) return;
    m.snd[name] = now;
    SND.sfx(name);
  }

  function later(s, ms, fn) { s.time.delayedCall(s.dur(ms), function () { safe(fn); }); }

  // still on the board and on their feet? (asked again when a delayed effect is about to appear)
  function standing(x) { return !!x && x.alive !== false && x.hp > 0 && !!x.unit && !x.unit.gone; }

  // little white shapes, coloured with tint
  function shapes(s) {
    if (s.textures.exists("fxb_twinkle")) return;
    var add = function (key, w, h, draw) {
      if (s.textures.exists(key)) return;
      var cv = document.createElement("canvas"); cv.width = w; cv.height = h;
      draw(cv.getContext("2d"));
      s.textures.addCanvas(key, cv);
    };
    var box = function (c, col, list) { c.fillStyle = col; list.forEach(function (r) { c.fillRect(r[0], r[1], r[2], r[3]); }); };
    add("fxb_twinkle", 13, 13, function (c) { box(c, "#ffffff", [[6, 0, 1, 13], [0, 6, 13, 1], [5, 3, 3, 7], [3, 5, 7, 3], [4, 4, 5, 5]]); });
    add("fxb_plus", 9, 9, function (c) { box(c, "#ffffff", [[3, 0, 3, 9], [0, 3, 9, 3]]); });
    add("fxb_paper", 8, 10, function (c) {
      box(c, "#ffffff", [[0, 0, 8, 10]]);
      box(c, "#8a90a8", [[1, 2, 6, 1], [1, 4, 6, 1], [1, 6, 4, 1]]);
    });
    add("fxb_heart", 9, 8, function (c) { box(c, "#ffffff", [[1, 0, 3, 1], [5, 0, 3, 1], [0, 1, 9, 3], [1, 4, 7, 1], [2, 5, 5, 1], [3, 6, 3, 1], [4, 7, 1, 1]]); });
    add("fxb_bubble", 10, 10, function (c) { box(c, "#ffffff", [[3, 0, 4, 1], [3, 9, 4, 1], [0, 3, 1, 4], [9, 3, 1, 4], [1, 1, 2, 2], [7, 1, 2, 2], [1, 7, 2, 2], [7, 7, 2, 2], [3, 3, 2, 1]]); });
    add("fxb_drop", 6, 8, function (c) { box(c, "#ffffff", [[2, 0, 2, 2], [1, 2, 4, 2], [0, 4, 6, 3], [1, 7, 4, 1]]); });
  }

  // FX.emit, with the times and speeds squeezed when the fight runs FAST
  function burst(s, x, y, o) {
    shapes(s);
    var k = s.speed || 1;
    var c = Object.assign({ depth: AIR }, o);
    var life = o.life || [350, 650], v = o.speed || [30, 90];
    c.life = [life[0] / k, life[1] / k];
    c.speed = [v[0] * k, v[1] * k];
    if (o.gravity) c.gravity = o.gravity * k * k;
    if (o.drag) c.drag = o.drag * k;
    if (o.spin) c.spin = o.spin * k;
    FX.emit(s, x, y, c);
  }

  function ring(s, x, y, o) {
    var c = Object.assign({ depth: AIR }, o);
    c.ms = s.dur(o.ms || 420);
    FX.ring(s, x, y, c);
  }

  function flash(s, x, y, o) {
    // two hits in the same instant on the same spot would add up to a white blot: one flash is enough
    var m = mem(s), now = s.time.now;
    m.lit = (m.lit || []).filter(function (f) { return now - f.t >= 0 && now - f.t < 60; });
    if (m.lit.some(function (f) { return f.tint === o.tint && Math.abs(f.x - x) < 8 && Math.abs(f.y - y) < 8; })) return;
    m.lit.push({ t: now, x: x, y: y, tint: o.tint });
    var c = Object.assign({ depth: AIR }, o);
    c.ms = s.dur(o.ms || 300);
    FX.flash(s, x, y, c);
  }

  // a ring lying on the floor (flat)
  function floorRing(s, x, y, tint, to, ms, a, from) {
    FX.tex(s);
    var f = from === undefined ? 0.15 : from;
    var im = s.add.image(x, y, "fx_ring").setBlendMode(ADD).setTint(tint).setScale(f, f * 0.42).setAlpha(Math.min(0.55, a === undefined ? 0.55 : a)).setDepth(FLOOR);
    s.tweens.add({ targets: im, scaleX: to, scaleY: to * 0.42, alpha: 0, duration: s.dur(ms || 420), ease: "Cubic.easeOut",
      onComplete: function () { im.destroy(); } });
  }

  // a ring standing around somebody's body; from > to makes it close in
  function halo(s, x, y, tint, from, to, ms, a) {
    FX.tex(s);
    var im = s.add.image(x, y, "fx_ring").setBlendMode(ADD).setTint(tint).setScale(from).setAlpha(a === undefined ? 0.75 : a).setDepth(AIR);
    s.tweens.add({ targets: im, scale: to, alpha: 0, duration: s.dur(ms || 420), ease: from > to ? "Quad.easeIn" : "Cubic.easeOut",
      onComplete: function () { im.destroy(); } });
  }

  // a soft beam of light rising from the feet
  function column(s, x, y, tint, a, ms, tall) {
    var h = tall || 1;
    var im = FX.glow(s, x, y - 46 * h, { tint: tint, sx: 0.62, sy: 1.25 * h, a: 0, depth: BEAM });
    s.tweens.add({ targets: im, alpha: Math.min(0.24, a), scaleX: 0.3, duration: s.dur((ms || 600) / 2), yoyo: true, ease: "Sine.easeOut",
      onComplete: function () { im.destroy(); } });
  }

  // a stretched light between two points (lightning glow, sharp words, a bodyguard stepping in)
  function streak(s, x1, y1, x2, y2, tint, a, thick, ms) {
    var len = Math.sqrt((x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1));
    var im = FX.glow(s, (x1 + x2) / 2, (y1 + y2) / 2, { tint: tint, sx: Math.max(0.2, len / 112), sy: thick, a: a, depth: STREAK });
    im.rotation = Math.atan2(y2 - y1, x2 - x1);
    s.tweens.add({ targets: im, alpha: 0, scaleY: thick * 0.25, duration: s.dur(ms || 260), onComplete: function () { im.destroy(); } });
  }

  // the swish of a swing
  function slash(s, x, y, tint, angle, size) {
    var g = s.add.graphics().setDepth(AIR).setBlendMode(ADD).setPosition(x, y);
    var r = size || 30;
    g.lineStyle(10, tint, 0.4); g.beginPath(); g.arc(0, 0, r, -1.25, 1.25, false); g.strokePath();
    g.lineStyle(3, 0xffffff, 0.95); g.beginPath(); g.arc(0, 0, r, -0.95, 0.95, false); g.strokePath();
    g.rotation = angle || 0;
    g.setScale(0.55);
    s.tweens.add({ targets: g, scaleX: 1.35, scaleY: 1.35, alpha: 0, duration: s.dur(280), ease: "Cubic.easeOut",
      onComplete: function () { g.destroy(); } });
  }

  // a short coloured wash over the board (only for moments the game does not already flash the camera)
  function wash(s, color, alpha, ms) {
    var m = mem(s);
    if (m.tint && m.tint.active) { s.tweens.killTweensOf(m.tint); m.tint.destroy(); }
    var r = m.tint = s.add.rectangle(W / 2, 300, W, 600, color, 1).setBlendMode(ADD).setDepth(VEIL).setAlpha(0);
    s.tweens.add({ targets: r, alpha: alpha, duration: s.dur((ms || 400) / 2), yoyo: true, onComplete: function () { r.destroy(); } });
  }

  // the same effect repeated while test() is true (trails behind things that fly)
  function trail(s, every, test, fn) {
    var acc = every;
    var stop = FX.live(s, function (time, dt) {
      var on = false;
      try {
        on = !!test();
        if (on && (acc += dt) >= s.dur(every) * (FX.low ? 2 : 1)) { acc = 0; fn(); }
      } catch (err) {
        on = false;
        if (window.console) console.warn("fx-battle", err);
      }
      if (!on) stop();
    });
    return stop;
  }

  // lights pulled inwards: something is being charged up
  function gather(s, x, y, tint, n, radius, ms) {
    var k = FX.low ? Math.ceil(n / 2) : n;
    for (var i = 0; i < k; i++) {
      var a = (i / k) * 360 + Math.random() * 20, rad = a * Math.PI / 180, d = radius * (0.8 + Math.random() * 0.4);
      shapes(s);
      FX.emit(s, x + Math.cos(rad) * d, y + Math.sin(rad) * d, { n: 1, angle: [a + 180, a + 180], tint: tint, depth: AIR,
        speed: [d / s.dur(ms) * 1000, d / s.dur(ms) * 1000], life: [s.dur(ms), s.dur(ms)], scale: [0.3, 0.75], alpha: [1, 0.3] });
    }
  }

  function twinkles(s, x, y, tint, n, spread, extra) {
    burst(s, x, y, Object.assign({ n: n, tex: "fxb_twinkle", tint: tint, spread: spread || [20, 26], angle: [-120, -60], speed: [10, 55],
      life: [400, 850], scale: [1.3, 0.2], alpha: [1, 0] }, extra || {}));
  }

  function dust(s, x, y, n) {
    burst(s, x, y - 4, { n: n || 8, add: false, tint: [0xb8ac98, 0x948a7c, 0xd6ccb8], angle: [170, 370], speed: [30, 95], drag: 4,
      spread: [14, 4], life: [320, 620], scale: [0.7, 1.7], alpha: [0.5, 0], depth: FLOOR });
  }

  function chips(s, x, y, tint, n) {
    burst(s, x, y, { n: n || 8, tex: "fx_px", add: false, tint: tint, angle: [-165, -15], speed: [80, 220], gravity: 620,
      life: [350, 650], scale: [1.8, 1], alpha: [1, 0.4], spin: 500 });
  }

  function smoke(s, x, y, tint, n, a) {
    burst(s, x, y, { n: n, add: false, tint: tint, spread: [14, 8], angle: [-140, -40], speed: [10, 40], gravity: -18,
      life: [650, 1200], scale: [1.2, 2.8], alpha: [a || 0.4, 0], fadeIn: 0.2 });
  }

  function paper(s, x, y, n) {
    burst(s, x, y - 96, { n: n || 5, tex: "fxb_paper", add: false, tint: [0xffffff, 0xf4e9c8], spread: [24, 14], angle: [65, 115],
      speed: [50, 100], gravity: 180, spin: 260, life: [500, 750], scale: [1.5, 1.2], alpha: [1, 0.2] });
  }

  function water(s, x, y, n, foot) {
    burst(s, x, y, { n: n || 14, tex: "fxb_drop", add: false, tint: [0x7fc4f0, 0xbfe6ff, 0x5aa0e0], angle: [-170, -10], speed: [60, 210],
      gravity: 620, spread: [8, 6], life: [360, 640], scale: [1.4, 0.8], alpha: [0.95, 0.3] });
    floorRing(s, x, foot, 0x9ed8ff, 0.9, 520, 0.7);
  }

  function stink(s, x, y) {
    burst(s, x, y, { n: 14, add: false, tint: [0x9ac24a, 0x7a9a30, 0xc4d870], spread: [22, 16], angle: [-130, -50], speed: [8, 36],
      life: [800, 1500], scale: [1, 2.4], alpha: [0.45, 0], fadeIn: 0.2 });
  }

  // talking: rings that travel from the talker to the listener
  function waves(s, from, to, tint) {
    var x1 = from.x, y1 = from.y - from.h * 0.7, x2 = to.x, y2 = to.y - to.h * 0.7;
    [0, 1, 2].forEach(function (i) {
      later(s, i * 90, function () {
        FX.tex(s);
        var im = s.add.image(x1, y1, "fx_ring").setTint(tint).setScale(0.1).setAlpha(0.85).setDepth(AIR);
        s.tweens.add({ targets: im, x: x2, y: y2, scale: 0.34, alpha: 0.15, duration: s.dur(340), onComplete: function () { im.destroy(); } });
      });
    });
  }

  // a shield that pops up in front of somebody
  function hex(s, x, y, tint) {
    var g = s.add.graphics().setDepth(AIR).setPosition(x, y);
    var pts = [];
    for (var i = 0; i < 6; i++) {
      var a = (i / 6) * Math.PI * 2 - Math.PI / 2;
      pts.push({ x: Math.cos(a) * 30, y: Math.sin(a) * 34 });
    }
    g.fillStyle(tint, 0.18); g.fillPoints(pts, true);
    g.lineStyle(3, tint, 0.95); g.strokePoints(pts, true);
    g.lineStyle(1, 0xffffff, 0.8); g.strokeCircle(0, 0, 16);
    g.setScale(0.6);
    s.tweens.add({ targets: g, scaleX: 1.15, scaleY: 1.15, duration: s.dur(380), ease: "Back.easeOut" });
    s.tweens.add({ targets: g, alpha: 0, delay: s.dur(230), duration: s.dur(200), onComplete: function () { g.destroy(); } });
  }

  function mid(u) { return u.y - u.h / 2; }

  /* ================================================================ hits and knock-outs */
  function knockOut(s, u) {
    if (u.state.id === "lek") { dust(s, u.x, u.y, 8); return; }      // LEK just runs home for dinner
    var big = u.state === s.boss;
    later(s, 80, function () { sfx(s, "ko"); });
    floorRing(s, u.x, u.y - 4, 0xffffff, big ? 2.4 : 1.2, big ? 800 : 520, 0.85);
    dust(s, u.x, u.y, big ? 18 : 10);
    burst(s, u.x, mid(u), { n: big ? 20 : 9, tint: [0xdfeaff, 0x9ec5ff, 0xffffff], spread: [u.h * 0.25, u.h * 0.3], angle: [-105, -75],
      speed: [20, 75], life: [700, 1300], scale: [0.8, 0.1], alpha: [0.85, 0] });
    if (!big) return;
    flash(s, u.x, mid(u), { tint: 0xfff0c0, from: 0.5, to: 2.4, a: 0.45, ms: 520 });
    [150, 320].forEach(function (d) {
      later(s, d, function () {
        ring(s, u.x, mid(u), { tint: 0xffd866, from: 0.2, to: 1.9, ms: 520 });
        burst(s, u.x, mid(u), { n: 14, tex: "fx_spark", point: true, tint: [0xffd866, 0xffffff], speed: [160, 340], drag: 3,
          life: [300, 560], scale: [1.3, 0.3] });
      });
    });
  }

  function impact(s, u, n, opt) {
    var m = mem(s), crit = !!opt.crit, heavy = n >= 20;
    var x = u.x, y = mid(u);
    var down = !!u.state && (u.state.hp <= 0 || u.state.alive === false);
    var who = s.actor || s.arrowFor;
    var src = m.from || (who && who.unit && who.unit !== u ? { x: who.unit.x, y: mid(who.unit) } : null);
    if (n > 0) {
      var dir = src ? Math.atan2(y - src.y, x - src.x) * 180 / Math.PI : -90;
      var fan = src ? 38 : 100;
      var tints = crit ? [0xffd866, 0xffffff, 0xffa030] : [0xffffff, 0xffd0a0, 0xff9a70];
      burst(s, x, y, { n: crit ? 18 : (heavy ? 14 : 8), tex: "fx_spark", point: true, tint: tints, angle: [dir - fan, dir + fan],
        speed: [110, crit || heavy ? 380 : 260], drag: 4, life: [180, 380], scale: [crit || heavy ? 1.4 : 1, 0.3] });
      flash(s, x, y, { tint: crit ? 0xffd866 : 0xffc0a0, from: 0.15, to: crit ? 1.05 : (heavy ? 0.85 : 0.55), a: 0.5, ms: 220 });
      if (crit || heavy) ring(s, x, y, { tint: crit ? 0xffd866 : 0xffb090, from: 0.15, to: crit ? 1.15 : 0.9, ms: 340 });
      if (heavy) { dust(s, x, u.y, 9); floorRing(s, x, u.y - 4, 0xffd0b0, 1.2, 420, 0.6); }
      if (crit) {
        [-0.6, 0.6].forEach(function (rot) {
          var im = FX.glow(s, x, y, { tint: 0xfff2b0, sx: 0.4, sy: 0.07, a: 0.9, depth: AIR });
          im.rotation = rot;
          s.tweens.add({ targets: im, scaleX: 1.5, scaleY: 0.02, alpha: 0, duration: s.dur(280), onComplete: function () { im.destroy(); } });
        });
      }
    }
    if (down) knockOut(s, u);
  }

  after("fxHit", function (u, n, opt) { impact(this, u, n, opt || {}); });

  /* ================================================================ heal */
  after("fxHeal", function (u) {
    var s = this;
    column(s, u.x, u.y, 0x80ffa0, 0.34, 700);
    floorRing(s, u.x, u.y - 3, 0x8cffb0, 0.85, 560, 0.75);
    burst(s, u.x, u.y - 14, { n: 9, tint: [0x7be08a, 0xd8ffd0, 0xffffff], spread: [18, 14], angle: [-98, -82], speed: [30, 80],
      life: [520, 950], scale: [0.65, 0.1], alpha: [0.95, 0] });
    burst(s, u.x, mid(u), { n: 4, tex: "fxb_plus", tint: [0xb0ffc0, 0xffffff], spread: [22, 18], angle: [-92, -88], speed: [22, 50],
      life: [500, 800], scale: [1.2, 0.5], alpha: [1, 0] });
  });

  /* ================================================================ lightning */
  after("fxBolt", function (x1, y1, x2, y2) {
    var s = this;
    streak(s, x1, y1, x2, y2, 0xfff27a, 0.42, 0.26, 300);
    flash(s, x2, y2, { tint: 0xfff6a0, from: 0.2, to: 0.75, a: 0.6, ms: 260 });
    burst(s, x2, y2, { n: 7, tex: "fx_spark", point: true, tint: [0xfff27a, 0xffffff, 0x9ec5ff], speed: [90, 240], drag: 3,
      gravity: 200, life: [200, 420], scale: [0.9, 0.2] });
  });

  /* ================================================================ explosion */
  after("fxBoom", function (x, y) {
    var s = this, m = mem(s);
    // many explosions at once (the exam, Rage Quit): the later ones are smaller
    if (m.boomAt !== s.time.now) { m.boomAt = s.time.now; m.boomN = 0; }
    var light = ++m.boomN > (FX.low ? 1 : 3);
    flash(s, x, y, { tint: 0xffb040, from: 0.3, to: light ? 1 : 1.6, a: light ? 0.3 : 0.5, ms: 380 });
    burst(s, x, y, { n: light ? 5 : 16, tint: [0xfff27a, 0xff8a3c, 0xff4a2a, 0xffffff], speed: [40, 170], drag: 4,
      life: [260, 540], scale: [1.6, 0.2], alpha: [0.95, 0] });
    smoke(s, x, y - 6, [0x55505a, 0x746e7a], light ? 2 : 6, 0.42);
    chips(s, x, y, [0x8a5a3a, 0x50505c, 0xc0a070], light ? 2 : 8);
    if (!light) ring(s, x, y, { tint: 0xffc070, from: 0.2, to: 1.35, ms: 420 });
    // a scorch mark, only when the blast is on a floor square (not up in the air)
    var row = (y - GRID.oy - 28) / GRID.tile;
    if (Math.abs(row - Math.round(row)) < 0.01 && row >= 0 && row < GRID.rows) {
      var mark = s.add.ellipse(x, y + 24, 50, 20, 0x32201a, 0.34).setDepth(MARK);
      s.tweens.add({ targets: mark, alpha: 0, delay: s.dur(800), duration: s.dur(900), onComplete: function () { mark.destroy(); } });
    }
  });

  /* ================================================================ thrown things */
  var PROJ = {
    desk:     { tint: [0xe0b888, 0xffffff], hit: "wood" },
    plug:     { tint: [0xfff27a, 0x9ec5ff], hit: "zap" },
    cake:     { tint: [0xff9bd5, 0xfff0f4], hit: "sweet" },
    makeup:   { tint: [0xd67fb5, 0x8e6ad8], hit: "powder" },
    pen:      { tint: [0xffd866, 0xffffff], hit: "gold" },
    coin:     { tint: [0xffd866, 0xfff2a0], hit: "gold" },
    star:     { tint: [0x9ec5ff, 0x7fdbff], hit: "slime" },
    auto:     { tint: [0xffffff, 0xffc9a0], hit: "wood" },
    histbook: { tint: [0xf4e9c8, 0xffd890], hit: "paper" },
    bag:      { tint: [0xd0d8e0, 0xffffff], hit: "tray" }
  };

  var LANDING = {
    wood: function (s, x, y, foot) { chips(s, x, y, [0xb98250, 0x8a5a3a, 0xe0b888], 12); dust(s, x, foot, 9); floorRing(s, x, foot - 3, 0xffe0c0, 1.1, 420, 0.65); },
    zap: function (s, x, y) {
      ring(s, x, y, { tint: 0xfff27a, from: 0.1, to: 0.8, ms: 300 });
      burst(s, x, y, { n: 9, tex: "fx_spark", point: true, tint: [0xfff27a, 0xffffff], speed: [110, 270], drag: 4, life: [180, 380], scale: [1, 0.2] });
    },
    sweet: function (s, x, y) {
      sfx(s, "sparkle");
      twinkles(s, x, y, [0xff9bd5, 0xffffff, 0xffd866], 9, [20, 20]);
      burst(s, x, y, { n: 6, tex: "fxb_heart", add: false, tint: [0xff6fa8, 0xff9bd5], angle: [-135, -45], speed: [30, 90], gravity: 90,
        life: [500, 800], scale: [1.5, 0.8], alpha: [1, 0] });
    },
    powder: function (s, x, y) { smoke(s, x, y, [0xd67fb5, 0x8e6ad8, 0x9ec5ff], 10, 0.55); twinkles(s, x, y, [0xffc0ea, 0xd6a2ff], 6); },
    gold: function (s, x, y) {
      twinkles(s, x, y, [0xffd866, 0xffffff], 7, [12, 12], { angle: [0, 360], speed: [40, 110], life: [260, 520] });
      flash(s, x, y, { tint: 0xffd866, from: 0.1, to: 0.6, a: 0.55, ms: 220 });
    },
    slime: function (s, x, y, foot) {
      burst(s, x, y, { n: 12, add: false, tint: [0x6fb3ff, 0x9ed8ff, 0x3f7fd0], angle: [-175, -5], speed: [50, 170], gravity: 520,
        life: [360, 620], scale: [1, 0.5], alpha: [0.95, 0.35] });
      floorRing(s, x, foot - 3, 0x8cc8ff, 0.95, 620, 0.8);
    },
    paper: function (s, x, y, foot) {
      burst(s, x, y, { n: 10, tex: "fxb_paper", add: false, tint: [0xffffff, 0xf4e9c8], angle: [-170, -10], speed: [50, 150], gravity: 260,
        drag: 1.5, spin: 300, life: [550, 900], scale: [1.5, 1], alpha: [1, 0.2] });
      dust(s, x, foot, 7);
    },
    tray: function (s, x, y, foot) {
      chips(s, x, y, [0xd0d8e0, 0x9aa4ae, 0xffffff], 12);
      ring(s, x, y, { tint: 0xe8f0ff, from: 0.15, to: 0.95, ms: 320 });
      dust(s, x, foot, 5);
    },
    water: function (s, x, y, foot) { water(s, x, y, 16, foot); }
  };

  wrap("fxProj", function (old) {
    return function (from, to, key) {
      var s = this, n0 = s.children.list.length;
      var r = old.apply(this, arguments);
      safe(function () {
        var info = PROJ[key] || { tint: [0xffffff], hit: "zap" };
        var kind = mem(s).projHit || info.hit;
        var list = s.children.list, im = null;
        for (var i = n0; i < list.length && !im; i++) if (list[i].texture && list[i].texture.key === key) im = list[i];
        if (im) {
          var dx = to.x - from.x, dy = mid(to) - mid(from), d = Math.sqrt(dx * dx + dy * dy) || 1;
          var bx = dx / d * 16, by = dy / d * 16;
          trail(s, 24, function () { return im.active; }, function () {
            burst(s, im.x - bx, im.y - by, { n: 1, tint: info.tint, spread: [4, 4], speed: [0, 22], life: [190, 320], scale: [0.95, 0.1], alpha: [0.65, 0], depth: BEAM });
          });
        }
        var x = to.x, y = mid(to), foot = to.y;
        later(s, 320, function () { LANDING[kind](s, x, y, foot); });
      });
      return r;
    };
  });

  /* ================================================================ wind */
  after("fxWind", function (from, to) {
    var s = this;
    var x1 = from.x, y1 = from.y - from.h * 0.6, x2 = to.x, y2 = mid(to), foot = to.y;
    var total = s.dur(460), t = 0, ang = 0, odd = false;
    var stop = FX.live(s, function (time, dt) {
      t += dt;
      ang += dt * 0.022 * (s.speed || 1);
      var k = Math.min(1, t / total);
      odd = !odd;
      if (!(FX.low && odd)) safe(function () {
        [0, Math.PI].forEach(function (off) {
          burst(s, x1 + (x2 - x1) * k + Math.cos(ang + off) * 17, y1 + (y2 - y1) * k + Math.sin(ang + off) * 24,
            { n: 1, tint: [0xffffff, 0xbff4ff, 0x9fe8d0], speed: [4, 20], life: [180, 330], scale: [0.75, 0.1], alpha: [0.8, 0] });
        });
      });
      if (k >= 1) {
        stop();
        safe(function () {
          burst(s, x2, y2, { n: 9, tex: "fx_leaf", add: false, tint: [0x9ddc72, 0x55b858, 0xffffff], spread: [12, 18], speed: [50, 150],
            drag: 3, spin: 420, life: [420, 750], scale: [1.4, 0.7], alpha: [1, 0] });
          dust(s, x2, foot, 6);
        });
      }
    });
  });

  /* ================================================================ DRAGO */
  wrap("fxDrago", function (old) {
    return function (from, to, others) {
      var s = this, n0 = s.children.list.length;
      var r = old.apply(this, arguments);
      safe(function () {
        var list = s.children.list, bird = null;
        for (var i = n0; i < list.length && !bird; i++) if (list[i].texture && list[i].texture.key === "drago") bird = list[i];
        gather(s, from.x, from.y - from.h, 0xfff27a, 12, 46, 260);
        sfx(s, "charge");
        if (bird) {
          trail(s, 22, function () { return bird.active; }, function () {
            burst(s, bird.x, bird.y, { n: 2, tint: [0xfff27a, 0xffd866, 0xffffff], spread: [9, 7], speed: [6, 35], life: [280, 520],
              scale: [0.9, 0.1], alpha: [0.75 * bird.alpha, 0], depth: BEAM });
          });
        }
        var bx = to.x, by = Math.max(30, to.y - to.h - 18), foot = to.y, targets = [to].concat(others || []);
        later(s, 420, function () {
          ring(s, bx, by, { tint: 0xfff27a, from: 0.2, to: 2.2, ms: 560 });
          burst(s, bx, by, { n: 22, tex: "fx_spark", point: true, tint: [0xfff27a, 0xffffff], speed: [160, 420], drag: 3, life: [300, 600], scale: [1.5, 0.3] });
          burst(s, bx, by, { n: 12, tex: "fx_leaf", add: false, tint: [0xffd866, 0xfff2b0, 0xe0a030], spread: [20, 10], speed: [30, 120],
            drag: 2.5, gravity: 90, spin: 300, life: [900, 1500], scale: [1.8, 1.2], alpha: [1, 0] });
          floorRing(s, bx, foot - 4, 0xfff27a, 1.8, 640, 0.8);
          targets.forEach(function (o) { column(s, o.x, o.y, 0xfff6a0, 0.38, 520, 1.3); });
        });
      });
      return r;
    };
  });

  /* ================================================================ PK's meltdown */
  // (fxRageStart already flashes and shakes the screen; it is startRage that knows where PK stands)
  after("startRage", function (pk) {
    var s = this, u = pk && pk.unit;
    if (!u) return;
    column(s, u.x, u.y, 0xff5030, 0.4, 800, 1.15);
    floorRing(s, u.x, u.y - 4, 0xff4030, 1.6, 620, 0.9);
    later(s, 140, function () { floorRing(s, u.x, u.y - 4, 0xff9040, 1.2, 520, 0.8); });
    burst(s, u.x, u.y - 8, { n: 18, tint: [0xff3a2a, 0xff8a3c, 0xffd866], spread: [24, 10], angle: [-110, -70], speed: [50, 150],
      life: [500, 950], scale: [0.8, 0.1] });
    later(s, 220, function () { sfx(s, "powerup"); });
  });

  /* ================================================================ a flourish for every skill */
  var SWING = { pk: [0xffd0a0, 30], duke: [0xffb060, 44], meily: [0xff9bd5, 32], first: [0xffa040, 34], manggon: [0xdfe6ee, 36] };

  // what each flourish needs to know from before the skill moves anybody
  function notes(s, h, sk, t) {
    var e = t && t.who && !s.isHero(t.who) ? t.who : null;
    var p = { e: e, ex: 0, ey: 0, ec: e ? e.c : 0, er: e ? e.r : 0 };
    if (e && e.unit) { p.ex = e.unit.x; p.ey = e.unit.y; }
    if (sk.id === "girlcombo") p.partner = s.girlPartner(h);
    if (sk.id === "recharge") p.spent = s.spentFriends(h);
    if (sk.id === "purify") p.sick = s.sickFriends();
    return p;
  }

  var SKILL = {
    attack: function (s, h, t, p) {
      if (!p.e) return;
      var u = h.unit, eu = p.e.unit, look = SWING[h.id] || [0xffffff, 30];
      slash(s, eu.x, mid(eu), look[0], Math.atan2(mid(eu) - mid(u), eu.x - u.x), look[1]);
      if (h.id === "meily") twinkles(s, eu.x, mid(eu), [0xff9bd5, 0xffffff], 6);
      else if (h.id === "first") burst(s, eu.x, mid(eu), { n: 7, tex: "fxb_twinkle", add: false, tint: [0xffa040, 0x7be08a, 0x6fb3ff, 0xff9bd5],
        angle: [-170, -10], speed: [70, 180], gravity: 480, spin: 360, life: [400, 700], scale: [1.4, 0.8], alpha: [1, 0.3] });
      else if (h.id === "manggon") { floorRing(s, eu.x, eu.y - 4, 0xdfe6ee, 1.2, 420, 0.7); dust(s, eu.x, eu.y, 9); }
    },
    chatterbox: function (s, h, t, p) { if (p.e) waves(s, h.unit, p.e.unit, 0xffffff); },
    throw: function (s, h) { dust(s, h.unit.x, h.unit.y, 9); },
    cheapshot: function (s, h, t, p) {
      if (!p.e) return;
      var eu = p.e.unit;
      slash(s, eu.x + 8, mid(eu), 0x9a6aff, 2.4, 30);
      later(s, 90, function () { slash(s, eu.x - 6, mid(eu) + 6, 0x7fffd4, 0.5, 26); });
    },
    trashtalk: function (s, h, t, p) {
      if (!p.e) return;
      var eu = p.e.unit;
      waves(s, h.unit, eu, 0xff8a60);
      later(s, 260, function () {
        if (!standing(p.e)) return;
        sfx(s, "debuff");
        burst(s, eu.x, eu.y - eu.h, { n: 9, tex: "fx_spark", point: true, tint: [0xff5030, 0xffb040], angle: [-150, -30], speed: [60, 150],
          gravity: 240, spread: [14, 4], life: [300, 520], scale: [0.9, 0.3] });
      });
    },
    tesla: function (s, h, t) {
      var x = GRID.x(t.c), y = GRID.y(t.r);
      sfx(s, "charge");
      gather(s, x, y - 30, 0xfff27a, 14, 54, 320);
      later(s, 300, function () {
        floorRing(s, x, y - 6, 0xfff27a, 2.2, 620, 0.85);
        column(s, x, y, 0xfff27a, 0.34, 560);
        burst(s, x, y - 34, { n: 10, tex: "fx_spark", point: true, tint: [0xfff27a, 0xffffff], speed: [80, 210], drag: 3, life: [220, 440], scale: [0.9, 0.2] });
      });
    },
    tea: function (s, h) {
      var u = h.unit;
      sfx(s, "sparkle");
      smoke(s, u.x + 10, u.y - u.h * 0.7, [0xffffff, 0xdff5e8], 7, 0.35);
      twinkles(s, u.x, mid(u), [0x9ddc72, 0xffffff, 0xffd866], 7);
    },
    nosleep: function (s, h, t, p) {
      var u = h.unit, ey = u.y - u.h * 0.72;
      [-7, 7].forEach(function (dx) { flash(s, u.x + dx, ey, { tint: 0xc060ff, from: 0.32, to: 0.08, a: 0.9, ms: 620 }); });
      if (!p.e) return;
      var eu = p.e.unit;
      waves(s, u, eu, 0xc080ff);
      later(s, 300, function () {
        if (!standing(p.e)) return;
        sfx(s, "debuff");
        halo(s, eu.x, mid(eu), 0xb060ff, 1.1, 0.25, 480);
        burst(s, eu.x, eu.y - 6, { n: 10, tint: [0xb060ff, 0xd6a2ff], spread: [22, 6], angle: [-96, -84], speed: [30, 80], life: [500, 850], scale: [0.6, 0.1] });
      });
    },
    blowback: function (s, h) {
      var u = h.unit;
      sfx(s, "powerup");
      halo(s, u.x, mid(u), 0x7fffd4, 0.2, 0.95, 520, 0.9);
      later(s, 130, function () { halo(s, u.x, mid(u), 0x7fffd4, 1.3, 0.55, 420, 0.7); });
      floorRing(s, u.x, u.y - 4, 0x7fffd4, 1.2, 520);
    },
    plug: function (s, h, t, p) {
      if (!p.e) return;
      var eu = p.e.unit;
      later(s, 180, function () {
        burst(s, eu.x, mid(eu), { n: 8, tex: "fx_spark", point: true, tint: [0x9ec5ff, 0xfff27a], spread: [18, 24], speed: [40, 130], life: [140, 300], scale: [0.8, 0.3] });
      });
    },
    gust: function (s, h, t, p) {
      if (!p.e) return;
      var eu = p.e.unit;
      if (p.e.c !== p.ec || p.e.r !== p.er) {
        streak(s, p.ex, p.ey - 14, eu.x, eu.y - 14, 0xdff8ff, 0.4, 0.2, 360);
        dust(s, eu.x, eu.y, 9);
      } else {
        later(s, 200, function () { floorRing(s, eu.x, eu.y - 4, 0xffffff, 1.3, 420); chips(s, eu.x, mid(eu), [0xd8d2c0, 0x9a9488], 8); });
      }
    },
    spring: function (s, h) {
      var u = h.unit;
      dust(s, u.x, u.y, 4);
      later(s, 340, function () {
        floorRing(s, u.x, u.y - 4, 0xfff0d0, 1.7, 480, 0.85);
        dust(s, u.x, u.y, 14);
      });
    },
    ragequit: function (s, h) {
      var u = h.unit;
      burst(s, u.x, mid(u), { n: 24, tex: "fx_spark", point: true, tint: [0xff3a2a, 0xffd866, 0xffffff], speed: [200, 480], drag: 3, life: [320, 620], scale: [1.6, 0.3] });
      floorRing(s, u.x, u.y - 4, 0xff6040, 3.2, 640, 0.85);
    },
    loud: function (s, h) {
      var u = h.unit, x = u.x, y = u.y - u.h * 0.65;
      sfx(s, "debuff");
      [0, 1, 2].forEach(function (i) {
        later(s, i * 100, function () {
          ring(s, x, y, { tint: i === 1 ? 0xffffff : 0xff9bd5, from: 0.2, to: 3.2, ms: 520, a: 0.65 });
        });
      });
      burst(s, x, y, { n: 14, tex: "fx_spark", point: true, tint: [0xff9bd5, 0xffffff], speed: [190, 360], drag: 2.5, life: [260, 480], scale: [1.4, 0.4] });
    },
    fixit: function (s, h, t) {
      var u = t.who && t.who.unit;
      if (!u) return;
      sfx(s, "sparkle");
      chips(s, u.x, mid(u), [0xffd866, 0xd7dce2, 0x9aa4ae], 8);
      twinkles(s, u.x, mid(u), [0xffd866, 0xffffff], 8);
    },
    cheesecake: function (s, h, t) {
      if (t.who === h) LANDING.sweet(s, h.unit.x, mid(h.unit));       // a slice for herself is not thrown
    },
    girlcombo: function (s, h, t, p) {
      if (!p.e || !p.partner) return;
      var a = h.unit, b = p.partner.unit, eu = p.e.unit;
      sfx(s, "sparkle");
      streak(s, a.x, mid(a), b.x, mid(b), 0xff9bd5, 0.45, 0.2, 520);
      [a, b].forEach(function (u) { column(s, u.x, u.y, 0xff9bd5, 0.32, 600); twinkles(s, u.x, mid(u), [0xff9bd5, 0xd6a2ff, 0xffffff], 6); });
      later(s, 150, function () {
        slash(s, eu.x, mid(eu), 0xff6fa8, 0.7, 36);
        slash(s, eu.x, mid(eu), 0xb060ff, 2.45, 36);
        ring(s, eu.x, mid(eu), { tint: 0xff9bd5, from: 0.2, to: 1.5, ms: 460 });
        burst(s, eu.x, mid(eu), { n: 10, tex: "fxb_heart", add: false, tint: [0xff6fa8, 0xd6a2ff], speed: [70, 180], drag: 2.5, life: [450, 750], scale: [1.7, 0.6], alpha: [1, 0] });
      });
    },
    handtrain: function (s, h) {
      var u = h.unit;
      sfx(s, "powerup");
      column(s, u.x, u.y, 0xffa040, 0.38, 640);
      burst(s, u.x, u.y - 10, { n: 14, tex: "fx_spark", point: true, tint: [0xffa040, 0xffd866], spread: [26, 12], angle: [-92, -88], speed: [90, 210], life: [300, 560], scale: [1.1, 0.3] });
      floorRing(s, u.x, u.y - 4, 0xffa040, 1.2, 480);
    },
    reio: function (s, h, t, p) {
      if (p.e) later(s, 320, function () { sfx(s, "debuff"); });
      column(s, h.unit.x, h.unit.y, 0x8cc8ff, 0.3, 600);
    },
    eargrab: function (s, h, t, p) {
      if (!p.e) return;
      var eu = p.e.unit;
      later(s, 160, function () { slash(s, eu.x, mid(eu), 0xffc9a0, Math.atan2(mid(eu) - mid(h.unit), eu.x - h.unit.x), 48); dust(s, eu.x, eu.y, 8); });
    },
    shoe: function (s, h, t, p) {
      if (!p.e) return;
      var eu = p.e.unit;
      sfx(s, "debuff");
      chips(s, eu.x, mid(eu), [0x8a6a3a, 0x5a4a30], 7);
      stink(s, eu.x, mid(eu));
    },
    calllek: function (s) {
      var u = s.summon && s.summon.unit;
      if (!u) return;
      later(s, 340, function () {
        if (u.gone) return;
        dust(s, u.x, u.y, 12);
        floorRing(s, u.x, u.y - 4, 0xffcf7a, 1.3, 480);
        twinkles(s, u.x, mid(u), [0xffcf7a, 0xffffff], 6);
      });
    },
    oobamp: function (s, h, t, p) {
      var u = h.unit, x = u.x, y = u.y - u.h * 0.65;
      gather(s, x, y, 0xffd866, 18, 70, 300);
      sfx(s, "powerup");
      if (!p.e) return;
      var eu = p.e.unit, ex = eu.x, ey = mid(eu), foot = eu.y;
      streak(s, x, y, ex, ey, 0xffd866, 0.32, 0.6, 420);
      [0, 1, 2].forEach(function (i) {
        later(s, i * 110, function () { ring(s, ex, ey, { tint: i === 1 ? 0xffffff : 0xffd866, from: 0.2, to: 2.3, ms: 520, a: 0.75 }); });
      });
      column(s, ex, foot, 0xffd866, 0.45, 700, 1.7);
    },
    penstab: function (s, h, t, p) {
      if (!p.e) return;
      var eu = p.e.unit;
      later(s, 100, function () {
        slash(s, eu.x, mid(eu), 0xffd866, Math.atan2(mid(eu) - mid(h.unit), eu.x - h.unit.x), 28);
        twinkles(s, eu.x, mid(eu), [0xffd866, 0xffffff], 6);
      });
    },
    penthrow: function (s, h) { twinkles(s, h.unit.x, mid(h.unit), [0xffd866, 0xffffff], 6); },
    forge: function (s, h) {
      var kind = h.shield > 0 && h.shield >= (h.sword || 0) && h.shield >= (h.axe || 0) ? "shield" : (h.axe > (h.sword || 0) ? "axe" : "sword");
      var col = kind === "sword" ? 0xffd866 : (kind === "axe" ? 0xff8a50 : 0x6fb3ff);
      var u = h.unit;
      var strike = function () {
        burst(s, u.x + 12, u.y - 14, { n: 12, tex: "fx_spark", point: true, tint: [0xffd866, 0xff8a3c, 0xffffff], angle: [-160, -20], speed: [110, 280],
          gravity: 500, life: [260, 520], scale: [0.9, 0.2] });
        flash(s, u.x + 12, u.y - 14, { tint: 0xffb040, from: 0.15, to: 0.7, a: 0.5, ms: 200 });
      };
      strike();
      later(s, 200, strike);
      later(s, 320, function () {
        sfx(s, kind === "shield" ? "shield" : "powerup");
        s.livingHeroes().forEach(function (x) {
          column(s, x.unit.x, x.unit.y, col, 0.34, 640);
          floorRing(s, x.unit.x, x.unit.y - 4, col, 0.9, 520);
          if (kind === "shield") hex(s, x.unit.x, mid(x.unit), col);
        });
      });
    },
    recharge: function (s, h, t, p) {
      sfx(s, "powerup");
      (p.spent || []).forEach(function (x, i) {
        later(s, i * 80, function () {
          if (!standing(x)) return;
          column(s, x.unit.x, x.unit.y, 0x7fffd4, 0.34, 640);
          twinkles(s, x.unit.x, mid(x.unit), [0x7fffd4, 0xffffff], 7);
        });
      });
    },
    makeup: function (s) { later(s, 340, function () { sfx(s, "debuff"); }); },
    revive: function (s, h, t) {
      var u = t.who && t.who.unit;
      if (!u || !t.who.alive) return;
      sfx(s, "sparkle");
      column(s, u.x, u.y, 0xe8d0ff, 0.5, 1100, 2);
      floorRing(s, u.x, u.y - 4, 0xd6a2ff, 1.6, 800, 0.9);
      later(s, 260, function () { halo(s, u.x, mid(u), 0xffffff, 0.2, 1.1, 600, 0.7); });
      twinkles(s, u.x, mid(u), [0xd6a2ff, 0xffffff], 14, [24, 30], { life: [700, 1300] });
    },
    purify: function (s, h, t, p) {
      (p.sick || []).forEach(function (x) {
        if (s.badEffects(x).length) return;       // only the one who was washed clean
        var u = x.unit;
        sfx(s, "sparkle");
        halo(s, u.x, mid(u), 0xffffff, 1.2, 0.3, 520);
        twinkles(s, u.x, mid(u), [0xffffff, 0xbff4ff, 0xd6a2ff], 14, [26, 30]);
      });
    },
    ragebait: function (s, h) {
      var u = h.unit;
      sfx(s, "charge");
      [0, 1, 2].forEach(function (i) { later(s, i * 110, function () { halo(s, u.x, mid(u), i === 1 ? 0xffd866 : 0xff6030, 2, 0.35, 420, 0.7); }); });
      floorRing(s, u.x, u.y - 4, 0xff8040, 1.5, 560);
    },
    golden: function (s, h) {
      var u = h.unit;
      sfx(s, "powerup");
      floorRing(s, u.x, u.y - 4, 0xffd866, 2.3, 640, 0.9);
      chips(s, u.x, u.y - 8, [0xffd866, 0xfff2b0, 0xc89a30], 12);
      twinkles(s, u.x, mid(u), [0xffd866, 0xfff6c0], 12, [30, 34]);
    },
    push: function (s, h, t, p) {
      if (!p.e) return;
      var eu = p.e.unit;
      if (p.e.c !== p.ec || p.e.r !== p.er) {
        streak(s, p.ex, p.ey - 10, eu.x, eu.y - 10, 0xffe0c0, 0.45, 0.24, 360);
        dust(s, p.ex, p.ey, 7);
        dust(s, eu.x, eu.y, 7);
      } else {
        floorRing(s, eu.x, eu.y - 4, 0xffffff, 1.4, 440);
        chips(s, eu.x, mid(eu), [0xd8d2c0, 0x9a9488], 9);
      }
    }
  };

  wrap("useSkill", function (old) {
    return function (h, sk, t) {
      var s = this, p = null;
      if (sk && !sk.item && SKILL[sk.id]) safe(function () { p = notes(s, h, sk, t); });
      var r = old.apply(this, arguments);
      if (p) safe(function () { SKILL[sk.id](s, h, t, p); });
      return r;
    };
  });

  /* ---------- things from the bag ---------- */
  after("useItem", function (h, sk, t) {
    var s = this, u = t && t.who && t.who.unit;
    sfx(s, "sparkle");
    if (sk.item === "yadom" && u) {
      smoke(s, u.x, u.y - u.h * 0.7, [0x9fe8d0, 0xffffff], 7, 0.45);
      twinkles(s, u.x, mid(u), [0x7fffd4, 0xffffff], 9);
    } else if (u) {
      twinkles(s, u.x, mid(u), [0xffd866, 0xffffff], 6);
    }
  });

  /* ================================================================ guarding, blocking, dodging */
  wrap("hurt", function (old) {
    return function (h, dmg, lines, ownSide) {
      var s = this, p = null;
      safe(function () {
        if (!h || !h.alive || !(dmg > 0)) return;
        if (typeof TEST !== "undefined" && TEST.on && TEST.god && s.isHero(h)) return;
        p = { love: h.inLove > 0, dodge: !!h.dodge, guard: null };
        if (!p.love && !p.dodge && !ownSide) p.guard = s.bodyguardFor(h);
      });
      var r = old.apply(this, arguments);
      if (p) safe(function () {
        var u = h.unit, m = mem(s), x = u.x, y = mid(u);
        if (m.streak && m.streak.from && !p.guard) {      // words and second helpings fly across the room
          var f = m.streak.from;
          streak(s, f.x, mid(f), x, y, m.streak.tint, 0.55, 0.16, 300);
        }
        if (p.love) {
          sfx(s, "shield");
          halo(s, x, y, 0xff6fa8, 0.45, 0.8, 480, 0.9);
          burst(s, x, y, { n: 6, tex: "fxb_heart", add: false, tint: [0xff6fa8, 0xff9bd5], spread: [24, 20], angle: [-120, -60], speed: [20, 60], life: [500, 800], scale: [1.4, 0.7], alpha: [1, 0] });
          return;
        }
        if (p.dodge) {
          if (!h.dodge) { dust(s, x, u.y, 8); halo(s, x, y, 0x7fdbff, 0.3, 0.75, 320, 0.7); }
          return;
        }
        if (p.guard) {      // the hit goes to Manggon (his own hurt() draws the rest)
          var g = p.guard.unit;
          sfx(s, "shield");
          streak(s, g.x, mid(g), x, y, 0xcfe0ff, 0.5, 0.22, 400);
          hex(s, x, y, 0xcfe0ff);
          return;
        }
        if (!h.alive) return;      // that hit knocked them out: no shields or sparks on them
        if (h.shield > 0) { sfx(s, "shield"); hex(s, x, y, 0x6fb3ff); }
        if (h.gold > 0) {
          sfx(s, "shield");
          burst(s, x, y, { n: 9, tex: "fx_spark", point: true, tint: [0xffd866, 0xffffff], speed: [120, 260], drag: 3, life: [200, 420], scale: [1, 0.2] });
          halo(s, x, y, 0xffd866, 0.35, 0.85, 300, 0.8);
        }
        if (h.guard && !ownSide && s.turnIdx >= s.heroes.length) { sfx(s, "shield"); hex(s, x, y, 0x7fffd4); }     // Blow Back
      });
      return r;
    };
  });

  /* ---------- the dog shocker and the CHEMICAL ---------- */
  wrap("shockTick", function (old) {
    return function (lines) {
      var s = this, t = this.tower;
      if (t) safe(function () { mem(s).from = { x: t.img.x, y: t.img.y - 40 }; });
      var n0 = lines ? lines.length : 0;
      var r = old.apply(this, arguments);
      safe(function () {
        mem(s).from = null;
        if (t && lines && lines.length > n0 && t.img.active) {
          floorRing(s, t.img.x, t.img.y - 6, 0xfff27a, 2.4, 560, 0.85);
          flash(s, t.img.x, t.img.y - 40, { tint: 0xfff6a0, from: 0.3, to: 1.3, a: 0.6, ms: 320 });
        }
      });
      return r;
    };
  });

  wrap("chemTick", function (old) {
    return function (e) {
      var s = this, on = e && e.chem > 0;
      var r = old.apply(this, arguments);
      if (on && standing(e)) safe(function () {
        var u = e.unit;
        burst(s, u.x, u.y - 8, { n: 9, tex: "fxb_bubble", tint: [0xd6a2ff, 0xff9bd5], spread: [20, 8], angle: [-100, -80], speed: [30, 75], life: [500, 850], scale: [0.8, 1.6], alpha: [0.95, 0] });
      });
      return r;
    };
  });

  /* ---------- somebody is talked into a lecture ---------- */
  wrap("startTalk", function (old) {
    return function (e) {
      var s = this, was = e ? e.lecture : 0;
      var r = old.apply(this, arguments);
      safe(function () {
        if (!e || !e.alive || !(e.lecture > was)) return;
        var u = e.unit;
        later(s, 260, function () {
          if (!standing(e)) return;
          sfx(s, "debuff");
          [-12, 0, 12].forEach(function (dx, i) {
            later(s, i * 90, function () {
              burst(s, u.x + dx, u.y - u.h - 4, { n: 2, tint: [0xffffff, 0xffd866], angle: [-92, -88], speed: [14, 24], life: [500, 700], scale: [0.8, 0.5] });
            });
          });
        });
      });
      return r;
    };
  });

  /* ================================================================ scooter, ping pong, pen */
  wrap("pcxAttack", function (old) {
    return function (h, e) {
      var s = this;
      safe(function () { mem(s).pcx = e; });
      return old.apply(this, arguments);
    };
  });

  wrap("rideUnit", function (old) {
    return function (who, path, bike, cb) {
      var s = this, stop = null, target = null;
      safe(function () {
        target = mem(s).pcx;
        mem(s).pcx = null;
        stop = trail(s, 34, function () { return bike.active; }, function () {
          var back = bike.flipX ? 22 : -22;
          smoke(s, bike.x + back, bike.y - 10, [0x8a8a96, 0xbcbcc6], 2, 0.4);
          burst(s, bike.x + back, bike.y - 8, { n: 1, tex: "fx_spark", point: true, tint: [0xffd866, 0xff8a3c], angle: bike.flipX ? [-20, 20] : [160, 200], speed: [60, 130], life: [130, 240], scale: [1, 0.3] });
          var mark = s.add.ellipse(bike.x, bike.y - 3, 26, 5, 0x34343e, 0.34).setDepth(MARK);
          s.tweens.add({ targets: mark, alpha: 0, delay: s.dur(900), duration: s.dur(900), onComplete: function () { mark.destroy(); } });
        });
      });
      var done = function () {
        safe(function () {
          if (stop) stop();
          var u = target && target.unit;
          if (!u) return;
          ring(s, u.x, mid(u), { tint: 0xffd866, from: 0.2, to: 1.5, ms: 400 });
          chips(s, u.x, mid(u), [0xd7dce2, 0x50505c, 0xffd866], 12);
          dust(s, u.x, u.y, 12);
        });
        return cb.apply(this, arguments);
      };
      return old.call(this, who, path, bike, done);
    };
  });

  wrap("aimUpdate", function (old) {
    return function (dt) {
      var s = this;
      var r = old.apply(this, arguments);
      safe(function () {
        var a = s.aim;
        if (!a) return;
        if (a.phase !== "charge" || !(a.pow > 0)) { a.fxOn = false; return; }
        var o = s.pingOrigin(a.h);
        if (!a.fxOn) { a.fxOn = true; a.fxAt = 0; sfx(s, "charge"); }
        if (s.time.now - a.fxAt > (FX.low ? 190 : 100)) {
          a.fxAt = s.time.now;
          gather(s, o.x, o.y + 8, a.pow < 0.5 ? 0x7dff7d : (a.pow < 0.8 ? 0xffe14d : 0xff5a4d), 4, 30 + a.pow * 16, 220);
        }
      });
      return r;
    };
  });

  after("pingPong", function () {
    var s = this, b = this.ball, bounces = 0;
    if (!b) return;
    flash(s, b.x, b.y + 8, { tint: 0xffffff, from: 0.2, to: 0.9, a: 0.5, ms: 240 });
    ring(s, b.x, b.y + 8, { tint: 0xffffff, from: 0.15, to: 0.8, ms: 300 });
    trail(s, 22, function () { return !b.done && b.img.active; }, function () {
      var fast = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
      burst(s, b.img.x, b.img.y, { n: 1, tint: fast > 500 ? [0xffd866, 0xff8a60] : [0xffffff, 0xbff4ff], speed: [0, 14], life: [200, 320],
        scale: [1.3, 0.2], alpha: [0.6, 0], depth: BEAM });
      if (b.bounces > bounces) {
        bounces = b.bounces;
        ring(s, b.x, b.y + 8, { tint: 0xffffff, from: 0.1, to: 0.6, ms: 260, a: 0.8 });
        burst(s, b.x, b.y + 8, { n: 5, tex: "fx_spark", point: true, speed: [70, 170], drag: 3, life: [150, 300], scale: [0.8, 0.2] });
      }
    });
  });

  wrap("pingHit", function (old) {
    return function (b, c) {
      var s = this, was = b ? b.hits : 0;
      var r = old.apply(this, arguments);
      safe(function () {
        if (!b || !(b.hits > was)) return;
        ring(s, b.x, b.y + 8, { tint: c.kind === "foe" ? 0xffd866 : 0xff7070, from: 0.15, to: 1, ms: 340 });
      });
      return r;
    };
  });

  wrap("pickUpPen", function (old) {
    return function (h) {
      var s = this;
      var got = old.apply(this, arguments);
      if (got) safe(function () {
        sfx(s, "sparkle");
        twinkles(s, h.unit.x, mid(h.unit), [0xffd866, 0xffffff], 10, [22, 26]);
      });
      return got;
    };
  });

  /* ================================================================ love mode and the last stand */
  after("loveMode", function (h) {
    var s = this, u = h.unit;
    sfx(s, "sparkle");
    wash(s, 0xff6fa8, 0.06, 800);
    floorRing(s, u.x, u.y - 4, 0xff9bd5, 2.6, 900, 0.8);
    [0xff6a6a, 0xffd866, 0x7be08a, 0x6fb3ff, 0xc080ff].forEach(function (col, i) {
      later(s, i * 80, function () { halo(s, u.x, mid(u), col, 0.2, 1.3, 620, 0.6); });
    });
    burst(s, u.x, mid(u), { n: 14, tex: "fxb_heart", add: false, tint: [0xff6fa8, 0xff9bd5, 0xffffff], spread: [30, 20], angle: [-140, -40],
      speed: [30, 90], life: [800, 1400], scale: [1.6, 0.7], alpha: [1, 0] });
  });

  after("lastStand", function (h) {
    var s = this, u = h.unit;
    sfx(s, "powerup");
    floorRing(s, u.x, u.y - 4, 0xffd866, 4, 900, 0.9);
    this.livingHeroes().forEach(function (x) { column(s, x.unit.x, x.unit.y, 0xffd866, 0.42, 900, 1.5); });
  });

  /* ================================================================ the enemies' attacks */
  // a big book falls on somebody's head
  function fallingBook(s, u) {
    if (!s.textures.exists("histbook")) return;
    var x = u.x, y = u.y - u.h + 10, foot = u.y;
    var im = s.add.image(x, y - 150, "histbook").setScale(3.6).setDepth(AIR);
    streak(s, x, y - 150, x, y, 0x9ec5ff, 0.3, 0.3, 320);
    s.tweens.add({ targets: im, y: y, duration: s.dur(200), ease: "Quad.easeIn",
      onComplete: function () {
        safe(function () {
          dust(s, x, foot, 12);
          floorRing(s, x, foot - 4, 0x9ed8ff, 1.5, 460, 0.8);
          chips(s, x, y, [0xf4e9c8, 0xffffff], 8);
        });
        s.tweens.add({ targets: im, y: y - 22, angle: 70, alpha: 0, duration: s.dur(340), onComplete: function () { im.destroy(); } });
      } });
  }

  // a frog hops from her pocket onto somebody
  function frog(s, from, to) {
    var x0 = from.x, y0 = mid(from), x1 = to.x, y1 = to.y - to.h + 8;
    var g = s.add.graphics().setDepth(AIR).setPosition(x0, y0);
    g.fillStyle(0x1a1a24, 1); g.fillEllipse(0, 1, 26, 18); g.fillCircle(-7, -8, 6); g.fillCircle(7, -8, 6);
    g.fillStyle(0x55b858, 1); g.fillEllipse(0, 1, 22, 14); g.fillCircle(-7, -8, 4); g.fillCircle(7, -8, 4);
    g.fillStyle(0xd8ffb0, 1); g.fillEllipse(0, 5, 12, 5);
    g.fillStyle(0x1a1a24, 1); g.fillRect(-8, -9, 2, 3); g.fillRect(6, -9, 2, 3);
    var t = { v: 0 };
    s.tweens.add({ targets: t, v: 1, duration: s.dur(380),
      onUpdate: function () { g.setPosition(x0 + (x1 - x0) * t.v, y0 + (y1 - y0) * t.v - Math.sin(t.v * Math.PI) * 90); },
      onComplete: function () {
        safe(function () {
          sfx(s, "debuff");
          burst(s, x1, y1 + 6, { n: 10, add: false, tint: [0x55b858, 0x9ddc72], angle: [-170, -10], speed: [50, 140], gravity: 420, life: [320, 560], scale: [0.9, 0.4], alpha: [0.9, 0.3] });
        });
        s.tweens.add({ targets: g, y: y1 - 26, alpha: 0, duration: s.dur(360), onComplete: function () { g.destroy(); } });
      } });
  }

  // run an attack with a streak of light on every hit it lands
  function streaking(s, from, tint, call) {
    var keep = null;
    safe(function () { keep = mem(s).streak; mem(s).streak = { from: from, tint: tint }; });
    var r = call();
    safe(function () { mem(s).streak = keep; });
    return r;
  }

  wrap("netteAttack", function (old) {
    return function (plan) {
      var s = this, args = arguments, t = plan.target, heroes = [];
      safe(function () { heroes = s.livingHeroes(); });
      var bu = this.boss.unit, r;
      var call = function () { return old.apply(s, args); };
      if (plan.move === "remark") r = streaking(s, bu, 0xff8a60, call);
      else r = call();
      safe(function () {
        var tu = t && t.unit;
        if (plan.move === "physics" && tu) fallingBook(s, tu);
        else if (plan.move === "chem" && t) {
          sfx(s, "debuff");
          GRID.within(t, 0, 1).forEach(function (sq) {
            burst(s, GRID.x(sq.c), GRID.y(sq.r) - 10, { n: 4, tex: "fxb_bubble", tint: [0x7be08a, 0xc8ff90], spread: [20, 8], angle: [-100, -80], speed: [20, 60], life: [600, 1000], scale: [0.7, 1.8], alpha: [0.95, 0] });
            floorRing(s, GRID.x(sq.c), GRID.y(sq.r) - 14, 0x7be08a, 0.55, 700, 0.6);
          });
        } else if (plan.move === "bio" && tu) frog(s, bu, tu);
        else if (plan.move === "quiz" && tu) {
          column(s, tu.x, tu.y, 0xffd866, 0.4, 700, 1.8);
          halo(s, tu.x, mid(tu), 0xffd866, 1.6, 0.4, 460);
          twinkles(s, tu.x, tu.y - tu.h, [0xffd866, 0xffffff], 8);
        } else if (plan.move === "homework") {
          sfx(s, "debuff");
          heroes.forEach(function (x) { paper(s, x.unit.x, x.unit.y - 10, 4); });
        }
      });
      return r;
    };
  });

  wrap("supinijAttack", function (old) {
    return function (plan) {
      var s = this, t = plan.target, heroes = [];
      safe(function () { heroes = s.livingHeroes(); });
      var r = old.apply(this, arguments);
      safe(function () {
        var tu = t && t.unit, bu = s.boss.unit;
        if (plan.move === "quiz" && tu) {      // the clock is ticking: a ring of lights closes on the answer
          var cy = mid(tu);
          halo(s, tu.x, cy, 0xffd866, 1.5, 0.35, 520);
          gather(s, tu.x, cy, 0xffd890, 12, 52, 360);
          streak(s, bu.x, mid(bu), tu.x, cy, 0xffd890, 0.45, 0.14, 300);
        } else if (plan.move === "book" && tu) {
          dust(s, bu.x, bu.y, 6);
        } else if (plan.move === "essay") {
          sfx(s, "debuff");
          heroes.forEach(function (x) { paper(s, x.unit.x, x.unit.y - 10, 4); });
        } else if (plan.move === "reading" && tu) {
          sfx(s, "debuff");
          waves(s, bu, tu, 0xc3cad4);
          later(s, 300, function () {
            burst(s, tu.x, tu.y - tu.h + 6, { n: 12, tex: "fxb_paper", add: false, tint: [0xc3cad4, 0xe8ecf4], spread: [24, 10], angle: [-110, -70], speed: [8, 30], spin: 90, life: [900, 1500], scale: [0.8, 0.5], alpha: [0.8, 0] });
          });
        }
      });
      return r;
    };
  });

  // Supinij's timeline: sparks of history fly off it as it unrolls
  after("fxTimeline", function (row) {
    var s = this, T = GRID.tile, w = GRID.cols * T;
    var y = GRID.oy + row * T + T / 2, x = GRID.ox + w;
    var total = s.dur(350), t = 0;
    var stop = FX.live(s, function (time, dt) {
      t += dt;
      var k = Math.min(1, t / total);
      safe(function () {
        burst(s, x - w * k, y, { n: 3, tint: [0xffd890, 0xfff2c0, 0xff9a50], spread: [16, 10], speed: [30, 110], life: [260, 520], scale: [0.9, 0.1] });
      });
      if (k >= 1) stop();
    });
  });

  wrap("thanetAttack", function (old) {
    return function (plan) {
      var s = this, t = plan.target, heroes = [];
      safe(function () { heroes = s.livingHeroes(); });
      var r = old.apply(this, arguments);
      safe(function () {
        var tu = t && t.unit, bu = s.boss.unit;
        if (plan.move === "mop" && tu) {
          slash(s, tu.x, mid(tu), 0x7fdbff, Math.atan2(mid(tu) - mid(bu), tu.x - bu.x), 46);
          water(s, tu.x, mid(tu), 14, tu.y - 3);
        } else if (plan.move === "meeting") {
          sfx(s, "debuff");
          [0, 1, 2].forEach(function (i) { later(s, i * 120, function () { ring(s, bu.x, mid(bu), { tint: 0xe0b36a, from: 0.3, to: 3.4, ms: 620, a: 0.55 }); }); });
          heroes.forEach(function (x) { paper(s, x.unit.x, x.unit.y - 10, 3); });
        } else if (plan.move === "pitch" && tu) {
          sfx(s, "debuff");
          var card = s.add.rectangle(bu.x, mid(bu), 22, 14, 0xffd866, 1).setStrokeStyle(2, 0x1a1a24).setDepth(AIR);
          s.tweens.add({ targets: card, x: tu.x, y: tu.y - tu.h * 0.7, angle: 720, duration: s.dur(420),
            onComplete: function () {
              safe(function () { twinkles(s, card.x, card.y, [0xffd866, 0xffffff], 8, [14, 14]); });
              card.destroy();
            } });
        }
      });
      return r;
    };
  });

  // New and Jo
  wrap("mateAct", function (old) {
    return function (who, plan) {
      var s = this;
      safe(function () { if (plan.move === "bucket" || plan.move === "reio") mem(s).projHit = "water"; });
      var r = old.apply(this, arguments);
      safe(function () {
        mem(s).projHit = null;
        var u = who.unit, tu = plan.target && plan.target.unit;
        if (!tu) return;
        var ang = Math.atan2(mid(tu) - mid(u), tu.x - u.x);
        if (plan.move === "broom") {
          slash(s, tu.x, mid(tu), 0xe0b36a, ang, 40);
          dust(s, tu.x, tu.y, 12);
        } else if (plan.move === "mop") {
          slash(s, tu.x, mid(tu), 0x7fdbff, ang, 40);
          water(s, tu.x, mid(tu), 10, tu.y - 3);
        } else if (plan.move === "chatterbox") {
          sfx(s, "debuff");
          waves(s, u, tu, 0xffd866);
        }
      });
      return r;
    };
  });

  // PK, Duke and Auto when they are on the teacher's side
  wrap("rivalAct", function (old) {
    return function (who, plan) {
      var s = this;
      var r = old.apply(this, arguments);
      safe(function () {
        if (who.id === "new" || who.id === "jo") return;
        var u = who.unit, tu = plan.target && plan.target.unit;
        if (!tu) return;
        if (plan.move === "attack") {
          slash(s, tu.x, mid(tu), who.id === "duke" ? 0xff8040 : 0xff5050, Math.atan2(mid(tu) - mid(u), tu.x - u.x), who.id === "duke" ? 44 : 32);
        } else if (plan.move === "throw") {
          dust(s, u.x, u.y, 9);
        } else if (plan.move === "chatterbox") {
          sfx(s, "debuff");
          waves(s, u, tu, 0xffffff);
        } else if (plan.move === "shoe") {
          sfx(s, "debuff");
          stink(s, tu.x, mid(tu));
        } else if (plan.move === "spring") {
          later(s, 340, function () { floorRing(s, u.x, u.y - 4, 0xff9a80, 1.7, 480, 0.85); dust(s, u.x, u.y, 14); });
        }
      });
      return r;
    };
  });

  // Cha-em
  wrap("petAct", function (old) {
    return function (plan) {
      var s = this, args = arguments, pu = this.pet && this.pet.unit, r;
      var call = function () { return old.apply(s, args); };
      if (plan.move === "actually" && pu) r = streaking(s, pu, 0x9ec5ff, call);
      else r = call();
      safe(function () {
        var tu = plan.target && plan.target.unit;
        if (plan.move === "answer") {
          var b = s.boss.unit;
          sfx(s, "sparkle");
          if (pu) streak(s, pu.x, mid(pu), b.x, mid(b), 0xffd866, 0.4, 0.2, 420);
          twinkles(s, b.x, mid(b), [0xffd866, 0xffffff], 9);
        } else if (plan.move === "homework" && tu) {
          sfx(s, "debuff");
          paper(s, tu.x, tu.y - 10, 7);
        } else if (plan.move === "talk" && tu && pu) {
          sfx(s, "debuff");
          waves(s, pu, tu, 0xc3cad4);
        }
      });
      return r;
    };
  });

  // one more attack from the boss
  wrap("secondAttack", function (old) {
    return function () {
      var s = this, args = arguments;
      return streaking(s, this.boss.unit, 0xffb38a, function () { return old.apply(s, args); });
    };
  });

  // the teeth that go for LEK
  after("attackDog", function () {
    var u = this.summon && this.summon.unit;
    if (!u) return;
    slash(this, u.x, mid(u), 0xff5050, -1.57, 22);
    slash(this, u.x, mid(u), 0xff5050, 1.57, 22);
  });

  // PK storming about on the gang's side
  wrap("rageHit", function (old) {
    return function (h, x) {
      var s = this, close = false;
      safe(function () { close = GRID.dist(h, x) === 1; });
      var r = old.apply(this, arguments);
      safe(function () {
        var u = h.unit, tu = x.unit;
        if (!close) { dust(s, u.x, u.y, 8); floorRing(s, u.x, u.y - 4, 0xff4030, 1.1, 420); return; }
        var a = Math.atan2(mid(tu) - mid(u), tu.x - u.x);
        slash(s, tu.x, mid(tu), 0xff3020, a, 40);
        later(s, 100, function () { slash(s, tu.x, mid(tu), 0xff8a30, a + 2.3, 34); });
        floorRing(s, tu.x, tu.y - 4, 0xff4030, 1.3, 460);
      });
      return r;
    };
  });

  /* ---------- the big exam (and the lunch rush) ---------- */
  after("startExam", function () {
    var s = this, u = this.boss.unit;
    halo(s, u.x, mid(u), 0xff4040, 2.2, 0.4, 560, 0.8);
    gather(s, u.x, mid(u), 0xff6050, 14, 70, 420);
    later(s, 160, function () { sfx(s, "charge"); });
    (this.exam || []).forEach(function (sq, i) {
      if (i % (FX.low ? 4 : 2)) return;
      burst(s, GRID.x(sq.c), GRID.y(sq.r), { n: 2, tint: [0xff5040, 0xffa060], spread: [22, 4], angle: [-95, -85], speed: [25, 60], life: [500, 850], scale: [0.55, 0.1] });
    });
  });

  wrap("releaseExam", function (old) {
    return function () {
      var s = this, zone = (this.exam || []).slice();
      var r = old.apply(this, arguments);
      safe(function () {
        wash(s, 0xff3030, 0.07, 520);
        zone.forEach(function (sq, i) {
          var x = GRID.x(sq.c), y = GRID.y(sq.r);
          if (FX.low && i % 2) return;
          if (s.stageId === "thanet") {      // the whole canteen rushes through
            burst(s, x, y - 26, { n: 2, tex: "fx_spark", point: true, tint: [0xffffff, 0xffd0a0], spread: [28, 24], angle: [178, 182], speed: [320, 520], life: [220, 380], scale: [1.8, 0.8] });
            burst(s, x, y - 4, { n: 2, add: false, tint: [0xb8ac98, 0xd6ccb8], spread: [20, 4], angle: [160, 200], speed: [40, 110], life: [400, 700], scale: [0.9, 2], alpha: [0.45, 0], depth: FLOOR });
          } else {
            burst(s, x, y - 90, { n: 2, tex: "fxb_paper", add: false, tint: [0xffffff, 0xf4e9c8], spread: [24, 14], angle: [70, 110], speed: [70, 130], gravity: 220, spin: 280, life: [480, 720], scale: [1.5, 1.2], alpha: [1, 0.2] });
          }
          if (i % 3 === 1) floorRing(s, x, y - 8, 0xff5040, 0.8, 460, 0.7);
        });
      });
      return r;
    };
  });

  /* ---------- the enemy gets serious ---------- */
  function fury(s, u) {
    sfx(s, "powerup");
    wash(s, 0xff2a20, 0.08, 700);
    column(s, u.x, u.y, 0xff4030, 0.42, 900, 1.5);
    [0, 1, 2].forEach(function (i) { later(s, i * 130, function () { floorRing(s, u.x, u.y - 4, 0xff5040, 2.6, 640, 0.85); }); });
    burst(s, u.x, u.y - 10, { n: 22, tint: [0xff3a2a, 0xff8a3c, 0xffd866], spread: [30, 12], angle: [-110, -70], speed: [60, 190], life: [500, 1000], scale: [0.9, 0.1] });
  }

  wrap("bossTurn", function (old) {
    return function () {
      var s = this, b = this.boss, was = !!(b && b.phase2);
      var r = old.apply(this, arguments);
      safe(function () { if (!was && b.phase2) fury(s, b.unit); });
      return r;
    };
  });

  wrap("rivalTurn", function (old) {
    return function (who) {
      var s = this, was = !!(who && who.angry);
      var r = old.apply(this, arguments);
      safe(function () { if (!was && who.angry && who.alive) fury(s, who.unit); });
      return r;
    };
  });

  /* ================================================================ the end of the fight */
  var PARTY = [0xff6b6b, 0xffd866, 0x7be08a, 0x6fb3ff, 0xd67fb5, 0xffffff];

  // golden rays (behind the panels) and confetti. Everything stays under the banner (400) and the repair bill (500).
  function celebrate(s) {
    var cx = W / 2, cy = 130;
    later(s, 450, function () { sfx(s, "cheer"); });
    var halo0 = FX.glow(s, cx, cy, { tint: 0xffd060, sx: 5, sy: 2.2, a: 0, depth: VEIL });
    s.tweens.add({ targets: halo0, alpha: 0.14, delay: s.dur(400), duration: s.dur(700) });
    if (!FX.low) {
      var rays = s.add.graphics().setDepth(VEIL).setBlendMode(ADD).setPosition(cx, cy).setAlpha(0);
      for (var i = 0; i < 12; i++) {
        var a = (i / 12) * Math.PI * 2;
        rays.fillStyle(0xffd866, 0.05);
        rays.fillTriangle(0, 0, Math.cos(a - 0.09) * 520, Math.sin(a - 0.09) * 520, Math.cos(a + 0.09) * 520, Math.sin(a + 0.09) * 520);
      }
      s.tweens.add({ targets: rays, alpha: 1, delay: s.dur(400), duration: s.dur(800) });
      s.tweens.add({ targets: rays, angle: 360, duration: 42000, repeat: -1 });      // (a slow turn, not an effect length)
    }
    var piece = { add: false, tint: PARTY, depth: AIR, scale: [2.2, 1.8], alpha: [1, 0.6], spin: 420 };
    var cannon = function () {
      [[70, -70], [W - 70, -110]].forEach(function (c) {
        ["fx_px", "fx_leaf"].forEach(function (tex) {
          shapes(s);
          burst(s, c[0], 440, Object.assign({}, piece, { n: 14, tex: tex, angle: [c[1] - 16, c[1] + 16], speed: [320, 620], gravity: 430, drag: 0.9, life: [1700, 2700] }));
        });
      });
    };
    later(s, 500, cannon);
    later(s, 1500, cannon);
    var t = 0, acc = 0;
    var stop = FX.live(s, function (time, dt) {
      t += dt; acc += dt;
      if (FX.low && t > 10000) { stop(); return; }      // phones: the party winds down
      if (t < s.dur(500) || acc < (t < 7000 ? 110 : 420)) return;
      acc = 0;
      safe(function () {
        FX.emit(s, W / 2, 16, Object.assign({}, piece, { n: 2, tex: Math.random() < 0.5 ? "fx_px" : "fx_leaf", spread: [W / 2, 18],
          angle: [70, 110], speed: [50, 110], gravity: 40, life: [2600, 3800] }));
        if (Math.random() < 0.6) {
          shapes(s);
          FX.emit(s, W / 2, cy, { n: 1, tex: "fxb_twinkle", tint: [0xffd866, 0xffffff], spread: [300, 60], speed: [4, 14], life: [500, 900],
            scale: [1.8, 0.3], alpha: [1, 0], fadeIn: 0.25, depth: AIR });
        }
      });
    });
  }

  // slow ash and a cool, dim light
  function mourn(s) {
    var shade = s.add.rectangle(W / 2, 300, W, 600, 0x1c2a52, 1).setDepth(VEIL).setAlpha(0);
    s.tweens.add({ targets: shade, alpha: 0.34, duration: s.dur(1500) });
    var acc = 0;
    FX.live(s, function (time, dt) {
      acc += dt;
      if (acc < (FX.low ? 240 : 110)) return;
      acc = 0;
      safe(function () {
        FX.emit(s, W / 2, 190, { n: 2, tex: "fx_px", add: false, tint: [0xb4bace, 0x7a8098, 0xd8dce8], spread: [W / 2, 210], angle: [70, 110],
          speed: [14, 40], gravity: 5, spin: 90, life: [3200, 5200], scale: [1.4, 0.8], alpha: [0.75, 0], fadeIn: 0.2, depth: 308 });
      });
    });
  }

  after("victory", function () { if (!this.testFight) celebrate(this); });
  after("defeat", function () { if (!this.testFight) mourn(this); });
  after("testEnd", function (text, color) { if (color === "#ffd866") celebrate(this); else mourn(this); });
})();
