// skill-fx.js - a signature for every skill of every friend: its OWN sound, and a flourish of light in the friend's colour
// (a spinning rune on the floor, rising rings, hearts, sparks, a ghost trail) on top of what fx-battle.js already shows.
// How much is drawn follows GFX: POTATO only the sound, LOW a ring and a few sparks, MEDIUM more sparks, HIGH the rune,
// ghosts and trails, DSR everything at once, plus a pulse over the whole board. Looks and sounds only: no rule changes.
//
//   SKILLFX.sound(id, heroId)    plays the sound of a skill (also used by the test page)
//   SKILLFX.KIND[id]             what sort of skill it is (melee, shot, buff, debuff, heal, summon, combo, move, shout)

const SKILLFX = {
  // how each skill reads: melee hit, a thing flying, a boost for the user, a curse on the target, a heal, a call for help,
  // two friends together, moving about, or loud talking
  KIND: {
    attack: "melee", chatterbox: "shout", throw: "shot", pcx: "move", rage: "buff",
    cheapshot: "melee", trashtalk: "shout", tesla: "summon", tea: "heal", nosleep: "debuff", blowback: "buff",
    plug: "shot", gust: "shot", spring: "move", ragequit: "melee",
    loud: "shout", fixit: "heal", cheesecake: "heal", girlcombo: "combo",
    handtrain: "melee", pingpong: "shot", reio: "shot", eargrab: "melee", shoe: "shot",
    calllek: "summon", calldrago: "summon", oobamp: "summon",
    penstab: "melee", penthrow: "shot", forge: "buff", recharge: "heal",
    makeup: "buff", revive: "heal", purify: "heal",
    ragebait: "debuff", push: "melee", golden: "buff"
  },
  // each friend's colours: [main, light]
  HUE: {
    pk: [0xff5a4a, 0xffd0a0], peach: [0x4fe0b0, 0xc8ffe8], auto: [0xb08cff, 0xe6d8ff], meily: [0xff7ac0, 0xffd6ec],
    duke: [0xffa040, 0xffe0a8], first: [0xff8a30, 0xffe28a], keano: [0xffc040, 0xfff0b0], khaohom: [0xff9ad0, 0xfff0f8], manggon: [0xcfd8e4, 0xffffff]
  }
};

(function () {
  if (typeof BattleScene === "undefined" || typeof SND === "undefined") return;

  var P = BattleScene.prototype;
  var ADD = Phaser.BlendModes.ADD;
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var pick = function (l) { return l[(Math.random() * l.length) | 0]; };
  function safe(fn) { try { fn(); } catch (e) { if (window.console) console.warn("skill-fx", e); } }

  /* ================================================================ sounds */
  // Each one is made of tones (T) and noise (N); the higher the graphics level, the more layers it gets (L: 0 plain ... 4 full).
  var SOUND = {
    attack: function (T, N, L, hero) {
      if (hero === "meily") { N(0, 0.07, 0.3, "bandpass", 3000, 1500); T("triangle", 1200, 1800, 0, 0.1, 0.12); }
      else if (hero === "duke") { N(0, 0.14, 0.3, "bandpass", 500, 3000); T("square", 200, 70, 0.1, 0.12, 0.16); }
      else if (hero === "first") { T("sawtooth", 600, 200, 0, 0.1, 0.12); N(0.02, 0.1, 0.2, "highpass", 3000); }
      else if (hero === "manggon") { T("sine", 140, 50, 0, 0.22, 0.3); N(0, 0.14, 0.3, "lowpass", 900, 200); }
      else { T("square", 170, 60, 0, 0.16, 0.2); N(0, 0.1, 0.3, "lowpass", 1800, 300); }
      if (L >= 3) T("triangle", 90, 40, 0.02, 0.25, 0.15);
    },
    chatterbox: function (T, N, L) { for (var i = 0; i < (L >= 2 ? 8 : 4); i++) T("square", rnd(260, 520), 0, i * 0.06, 0.04, 0.07); },
    throw: function (T, N, L) { N(0, 0.3, 0.25, "bandpass", 300, 2400); T("sawtooth", 120, 50, 0.3, 0.3, 0.2); N(0.3, 0.25, 0.4, "lowpass", 1500, 200); if (L >= 3) N(0.45, 0.3, 0.15, "highpass", 4000); },
    pcx: function (T, N, L) { T("sawtooth", 70, 260, 0, 0.55, 0.14); if (L >= 2) T("square", 140, 520, 0, 0.55, 0.05); N(0, 0.55, 0.15, "bandpass", 300, 1500); },
    rage: function (T, N, L) { T("sawtooth", 70, 200, 0, 0.5, 0.2); T("square", 100, 60, 0.1, 0.5, 0.1); N(0, 0.6, 0.2, "lowpass", 400, 2000); if (L >= 3) T("sawtooth", 55, 110, 0.2, 0.6, 0.15); },
    cheapshot: function (T, N, L) { T("triangle", 1800, 3200, 0, 0.1, 0.12); N(0, 0.08, 0.25, "highpass", 5000); if (L >= 2) T("triangle", 2400, 4000, 0.07, 0.08, 0.1); },
    trashtalk: function (T, N, L) { T("sawtooth", 520, 360, 0, 0.14, 0.12); T("sawtooth", 440, 260, 0.16, 0.2, 0.12); if (L >= 2) T("square", 880, 700, 0.3, 0.08, 0.06); },
    tesla: function (T, N, L) { T("sine", 200, 1200, 0, 0.4, 0.16); T("sawtooth", 1400, 90, 0.4, 0.2, 0.16); N(0.4, 0.2, 0.3, "highpass", 3500); if (L >= 3) T("square", 900, 60, 0.46, 0.2, 0.1); },
    tea: function (T, N, L) { N(0, 0.35, 0.12, "bandpass", 1500, 2500); T("sine", 700, 400, 0.38, 0.1, 0.12); T("triangle", 1319, 1760, 0.5, 0.25, 0.1); },
    nosleep: function (T, N, L) { for (var i = 0; i < 3; i++) { T("square", 1100, 0, i * 0.16, 0.08, 0.1); T("square", 880, 0, i * 0.16 + 0.08, 0.06, 0.1); } },
    blowback: function (T, N, L) { N(0, 0.3, 0.2, "bandpass", 3000, 300); T("sine", 150, 500, 0.3, 0.12, 0.2); T("sine", 500, 220, 0.42, 0.14, 0.15); },
    plug: function (T, N, L) { T("sawtooth", 120, 130, 0, 0.3, 0.12); T("square", 2000, 800, 0, 0.2, 0.06); N(0, 0.3, 0.2, "bandpass", 3500, 1800); if (L >= 3) T("sawtooth", 60, 70, 0, 0.35, 0.1); },
    gust: function (T, N, L) { N(0, 0.6, 0.3, "bandpass", 300, 2800); if (L >= 2) N(0.15, 0.5, 0.2, "bandpass", 700, 3600); },
    spring: function (T, N, L) { T("sine", 180, 700, 0, 0.12, 0.2); T("sine", 700, 160, 0.12, 0.14, 0.2); T("sine", 160, 520, 0.28, 0.1, 0.15); if (L >= 2) T("sine", 520, 180, 0.38, 0.12, 0.12); },
    ragequit: function (T, N, L) { T("sawtooth", 500, 70, 0, 0.45, 0.18); N(0.45, 0.3, 0.5, "lowpass", 1800, 120); T("sine", 90, 35, 0.45, 0.4, 0.3); if (L >= 3) N(0.5, 0.5, 0.2, "highpass", 4000, 1500); },
    loud: function (T, N, L) { T("square", 1100, 1180, 0, 0.5, 0.1); T("square", 1650, 1700, 0, 0.5, 0.05); N(0, 0.5, 0.12, "bandpass", 2500, 2800); if (L >= 3) T("sawtooth", 550, 560, 0, 0.5, 0.08); },
    fixit: function (T, N, L) { for (var i = 0; i < 5; i++) { T("square", 1900, 0, i * 0.07, 0.02, 0.1); N(i * 0.07, 0.03, 0.15, "highpass", 5000); } T("triangle", 1319, 0, 0.4, 0.2, 0.1); },
    cheesecake: function (T, N, L) { T("sine", 1568, 0, 0, 0.5, 0.12); T("sine", 2093, 0, 0.1, 0.5, 0.1); if (L >= 2) T("sine", 2637, 0, 0.2, 0.5, 0.08); },
    girlcombo: function (T, N, L) { var n = [523, 659, 784, 1047, 1319, 1568]; n.forEach(function (f, i) { T("triangle", f, 0, i * 0.07, 0.25, 0.12); }); if (L >= 3) T("sine", 2093, 0, 0.5, 0.6, 0.1); },
    handtrain: function (T, N, L) { for (var i = 0; i < 6; i++) N(i * 0.1, 0.07, 0.25, "bandpass", 500, 300); T("square", 880, 880, 0.4, 0.4, 0.05); T("square", 660, 660, 0.4, 0.4, 0.05); },
    pingpong: function (T, N, L) { T("sine", 1400, 1300, 0, 0.05, 0.18); T("sine", 1000, 900, 0.12, 0.06, 0.18); if (L >= 2) { T("sine", 1400, 1300, 0.24, 0.05, 0.15); T("sine", 1000, 900, 0.36, 0.06, 0.15); } },
    reio: function (T, N, L) { T("sawtooth", 110, 220, 0, 0.5, 0.12); T("sawtooth", 113, 226, 0, 0.5, 0.12); T("sine", 880, 1760, 0.1, 0.4, 0.08); if (L >= 3) T("sine", 1320, 2640, 0.2, 0.3, 0.06); },
    eargrab: function (T, N, L) { T("triangle", 300, 470, 0, 0.12, 0.2); T("sawtooth", 600, 330, 0.14, 0.18, 0.12); },
    shoe: function (T, N, L) { N(0, 0.2, 0.2, "bandpass", 400, 2000); N(0.2, 0.08, 0.5, "lowpass", 1500, 300); T("square", 160, 70, 0.2, 0.1, 0.18); },
    calllek: function (T, N, L) { for (var i = 0; i < 2; i++) { T("square", 1000, 0, i * 0.35, 0.12, 0.08); T("square", 1250, 0, i * 0.35 + 0.12, 0.12, 0.08); T("square", 1000, 0, i * 0.35 + 0.24, 0.06, 0.08); } },
    calldrago: function (T, N, L) { T("sawtooth", 420, 200, 0, 0.1, 0.2); T("sawtooth", 470, 220, 0.16, 0.12, 0.2); if (L >= 2) T("sawtooth", 80, 60, 0.3, 0.4, 0.14); },
    oobamp: function (T, N, L) { T("sine", 130, 80, 0, 0.5, 0.3); T("triangle", 260, 160, 0, 0.4, 0.12); if (L >= 3) N(0, 0.4, 0.1, "lowpass", 400, 150); },
    penstab: function (T, N, L) { T("square", 2200, 0, 0, 0.02, 0.12); T("triangle", 600, 300, 0.03, 0.1, 0.14); N(0.03, 0.05, 0.2, "highpass", 4000); },
    penthrow: function (T, N, L) { N(0, 0.2, 0.2, "bandpass", 700, 3200); T("triangle", 700, 500, 0.2, 0.05, 0.14); T("sine", 180, 90, 0.2, 0.1, 0.2); },
    forge: function (T, N, L) { T("triangle", 2637, 2600, 0, 0.7, 0.14); T("triangle", 3951, 3900, 0, 0.5, 0.08); N(0, 0.06, 0.4, "highpass", 3000); if (L >= 2) T("sine", 330, 300, 0, 0.5, 0.2); },
    recharge: function (T, N, L) { var n = [262, 330, 392, 523, 659, 784, 1047]; n.forEach(function (f, i) { T("sawtooth", f, f * 1.01, i * 0.05, 0.14, 0.08); }); if (L >= 2) T("sine", 1568, 0, 0.4, 0.4, 0.1); },
    makeup: function (T, N, L) { N(0, 0.15, 0.1, "bandpass", 3000, 4000); N(0.18, 0.15, 0.1, "bandpass", 3500, 4500); T("triangle", 1760, 0, 0.35, 0.3, 0.1); T("triangle", 2349, 0, 0.45, 0.4, 0.1); },
    revive: function (T, N, L) { var n = [392, 494, 587, 784, 988]; n.forEach(function (f, i) { T("sine", f, 0, i * 0.12, 0.9, 0.1); }); if (L >= 2) T("sine", 1568, 0, 0.6, 1, 0.1); },
    purify: function (T, N, L) { T("triangle", 1319, 0, 0, 0.8, 0.12); T("triangle", 1976, 0, 0.05, 0.7, 0.08); N(0.1, 0.6, 0.1, "bandpass", 1200, 4000); if (L >= 3) T("sine", 2637, 0, 0.3, 0.6, 0.06); },
    ragebait: function (T, N, L) { for (var i = 0; i < 4; i++) T("square", i % 2 ? 330 : 440, 0, i * 0.12, 0.09, 0.1); T("sawtooth", 200, 120, 0.5, 0.3, 0.1); },
    push: function (T, N, L) { N(0, 0.25, 0.4, "lowpass", 1200, 150); T("sine", 120, 55, 0, 0.3, 0.28); },
    golden: function (T, N, L) { [784, 988, 1175, 1568].forEach(function (f, i) { T("triangle", f, 0, i * 0.09, 0.6, 0.12); }); T("sine", 392, 0, 0, 0.9, 0.14); if (L >= 3) T("sine", 3136, 0, 0.35, 0.8, 0.06); }
  };

  SKILLFX.sound = function (id, hero) {
    if (!SND.ctx || !SETTINGS.data.sfx || SND.ctx.state !== "running" || !SOUND[id]) return;
    var t = SND.ctx.currentTime + 0.01, b = SND.sfxBus;
    var T = function (type, f0, f1, delay, len, vol) { SND.tone(b, type, f0, f1, t + delay, len, vol); };
    var N = function (delay, len, vol, filter, f0, f1) { SND.noise(b, t + delay, len, vol, filter, f0, f1); };
    safe(function () { SOUND[id](T, N, GFX.q, hero); });
  };

  /* ================================================================ little pictures */
  function textures(s) {
    var add = function (key, w, h, draw) {
      if (s.textures.exists(key)) return;
      var cv = document.createElement("canvas"); cv.width = w; cv.height = h;
      draw(cv.getContext("2d"), w, h);
      s.textures.addCanvas(key, cv);
    };
    FX.tex(s);
    add("sk_plus", 7, 7, function (c) { c.fillStyle = "#fff"; c.fillRect(2, 0, 3, 7); c.fillRect(0, 2, 7, 3); });
    add("sk_heart", 7, 6, function (c) { c.fillStyle = "#fff"; c.fillRect(0, 0, 3, 2); c.fillRect(4, 0, 3, 2); c.fillRect(0, 2, 7, 2); c.fillRect(1, 4, 5, 1); c.fillRect(2, 5, 3, 1); });
    add("sk_star", 9, 9, function (c) { c.fillStyle = "#fff"; c.fillRect(4, 0, 1, 9); c.fillRect(0, 4, 9, 1); c.fillRect(3, 3, 3, 3); c.fillRect(2, 2, 1, 1); c.fillRect(6, 2, 1, 1); c.fillRect(2, 6, 1, 1); c.fillRect(6, 6, 1, 1); });
    add("sk_rune", 96, 96, function (c) {                    // a magic circle: two rings, a star and tick marks
      c.strokeStyle = "#fff"; c.fillStyle = "#fff";
      c.lineWidth = 3; c.beginPath(); c.arc(48, 48, 44, 0, 7); c.stroke();
      c.lineWidth = 2; c.beginPath(); c.arc(48, 48, 34, 0, 7); c.stroke();
      c.lineWidth = 2; c.beginPath();
      for (var i = 0; i < 5; i++) { var a = -Math.PI / 2 + i * Math.PI * 4 / 5; c.lineTo(48 + Math.cos(a) * 34, 48 + Math.sin(a) * 34); }
      c.closePath(); c.stroke();
      for (var j = 0; j < 12; j++) { var b = j * Math.PI / 6; c.fillRect(48 + Math.cos(b) * 39 - 1, 48 + Math.sin(b) * 39 - 1, 3, 3); }
    });
  }

  /* ================================================================ the flourish */
  var Z = 305;                                                // in the air, over the board, under the banners
  var mid = function (u) { return u.y - u.h / 2; };

  function emit(s, x, y, o) { o.depth = o.depth === undefined ? Z : o.depth; FX.emit(s, x, y, o); }

  // a spinning magic circle on the floor in the friend's colour
  function rune(s, u, hue, big, ms) {
    var im = s.add.image(u.x, u.y - 4, "sk_rune").setBlendMode(ADD).setTint(hue[0]).setAlpha(0).setDepth(4.8).setScale(big, big * 0.42);
    s.tweens.add({ targets: im, angle: 180, alpha: { from: 0.75, to: 0 }, scaleX: big * 1.4, scaleY: big * 0.59, duration: s.dur(ms), ease: "Cubic.easeOut", onComplete: function () { im.destroy(); } });
  }
  // a faint copy of the friend left behind, fading
  function ghost(s, u, hue, n, gap) {
    for (var i = 0; i < n; i++) {
      (function (k) {
        s.time.delayedCall(s.dur(k * gap), function () {
          if (!u.img || !u.img.active) return;
          var g = s.add.image(u.img.x, u.img.y, u.img.texture.key).setOrigin(0.5, 1).setScale(u.img.scaleX, u.img.scaleY).setFlipX(u.img.flipX)
            .setTint(hue[0]).setAlpha(0.55).setDepth(u.img.depth - 0.2).setBlendMode(ADD);
          s.tweens.add({ targets: g, alpha: 0, duration: s.dur(320), onComplete: function () { g.destroy(); } });
        });
      })(i);
    }
  }
  function rings(s, x, y, hue, n, up) {
    for (var i = 0; i < n; i++) {
      (function (k) {
        s.time.delayedCall(s.dur(k * 130), function () {
          var r = FX.ring(s, x, y - (up ? k * 6 : 0), { tint: hue[k % 2], from: 0.1, to: 0.62, ms: s.dur(520), a: 0.65, depth: 4.9 });
          if (r) r.setScale(r.scaleX, r.scaleX * 0.42);
          s.tweens.add({ targets: r, scaleY: 0.26, duration: s.dur(520) });
        });
      })(i);
    }
  }
  function pulse(s, hue) {
    var w = s.add.rectangle(s.scale.width / 2, s.scale.height / 2, s.scale.width, s.scale.height, hue[0], 0.0).setBlendMode(ADD).setDepth(90);
    s.tweens.add({ targets: w, fillAlpha: { from: 0.16, to: 0 }, duration: s.dur(420), onComplete: function () { w.destroy(); } });
  }

  var ART = {
    melee: function (s, u, e, hue, L) {
      if (!e) return;
      var ex = e.x, ey = mid(e);
      emit(s, ex, ey, { n: 5 + L * 2, tex: "sk_star", tint: hue, speed: [60, 190], life: [220, 440], scale: [1.1, 0.2], alpha: [1, 0], drag: 2 });
      if (L >= 2) FX.ring(s, ex, ey, { tint: hue[1], from: 0.08, to: 0.5, ms: s.dur(300), a: 0.8, depth: Z });
      if (L >= 3) ghost(s, u, hue, 3, 55);
    },
    shot: function (s, u, e, hue, L, t) {
      var x0 = u.x, y0 = mid(u), x1 = e ? e.x : GRID.x(t.c), y1 = e ? mid(e) : GRID.y(t.r);
      var n = 4 + L * 2;
      for (var i = 0; i < n; i++) {
        (function (k) {
          s.time.delayedCall(s.dur(k * 26), function () {
            var f = k / n;
            emit(s, x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, { n: 1, tint: hue, speed: [10, 40], life: [220, 420], scale: [0.9, 0.1], alpha: [0.9, 0] });
          });
        })(i);
      }
      s.time.delayedCall(s.dur(n * 26), function () { emit(s, x1, y1, { n: 6 + L * 2, tex: "sk_star", tint: hue, speed: [50, 160], life: [250, 450], scale: [1, 0.2], alpha: [1, 0] }); });
    },
    buff: function (s, u, e, hue, L) {
      rings(s, u.x, u.y - 4, hue, 1 + (L >= 3 ? 2 : (L >= 2 ? 1 : 0)), true);
      emit(s, u.x, u.y - 6, { n: 6 + L * 3, tint: hue, spread: [16, 4], angle: [-96, -84], speed: [40, 110], life: [500, 900], scale: [0.9, 0.1], alpha: [0.9, 0] });
      if (L >= 3) rune(s, u, hue, 0.8, 800);
    },
    debuff: function (s, u, e, hue, L) {
      if (!e) return;
      emit(s, e.x, e.y - e.h, { n: 5 + L * 2, tint: [0x6a3a9a, 0xb060ff], spread: [18, 4], angle: [80, 100], speed: [30, 90], life: [500, 900], scale: [0.9, 0.2], alpha: [0.9, 0], gravity: 80 });
      if (L >= 3) rune(s, e, [0xb060ff, 0xffffff], 0.7, 700);
    },
    heal: function (s, u, e, hue, L, t) {
      var who = e || u;
      emit(s, who.x, who.y - 4, { n: 3 + L * 2, tex: "sk_plus", tint: [0x7be08a, 0xffffff, hue[0]], spread: [18, 4], angle: [-100, -80], speed: [30, 80], life: [600, 1100], scale: [1.4, 0.8], alpha: [1, 0] });
      if (L >= 2) emit(s, who.x, who.y - 4, { n: 3 + L, tex: "sk_heart", tint: [hue[0], hue[1]], spread: [20, 4], angle: [-100, -80], speed: [24, 60], life: [700, 1200], scale: [1.4, 0.8], alpha: [1, 0] });
      if (L >= 3) rune(s, who, [0x7be08a, 0xffffff], 0.8, 800);
    },
    summon: function (s, u, e, hue, L, t) {
      var x = t && typeof t.c === "number" ? GRID.x(t.c) : u.x, y = t && typeof t.c === "number" ? GRID.y(t.r) : u.y;
      emit(s, x, y - 6, { n: 6 + L * 3, tint: hue, spread: [20, 3], angle: [-95, -85], speed: [80, 220], life: [400, 800], scale: [1, 0.1], alpha: [1, 0] });
      FX.ring(s, x, y - 6, { tint: hue[1], from: 0.06, to: 0.7, ms: s.dur(520), a: 0.8, depth: 4.9 });
      if (L >= 3) rune(s, { x: x, y: y }, hue, 1.0, 900);
    },
    combo: function (s, u, e, hue, L, t, h) {
      emit(s, u.x, mid(u) - 10, { n: 3 + L * 2, tex: "sk_heart", tint: hue, spread: [24, 6], angle: [-110, -70], speed: [30, 80], life: [600, 1000], scale: [1.4, 0.6], alpha: [1, 0] });
      rings(s, u.x, u.y - 4, hue, 2, true);
    },
    move: function (s, u, e, hue, L) { ghost(s, u, hue, 2 + L, 60); emit(s, u.x, u.y - 3, { n: 4 + L * 2, tint: hue, speed: [30, 90], life: [250, 450], scale: [0.8, 0.1], alpha: [0.8, 0] }); },
    shout: function (s, u, e, hue, L) {
      var x = u.x + (e && e.x < u.x ? -22 : 22), y = mid(u) - 6;
      for (var i = 0; i < 2 + (L >= 2 ? 1 : 0) + (L >= 3 ? 1 : 0); i++) {
        (function (k) {
          s.time.delayedCall(s.dur(k * 110), function () {
            var r = FX.ring(s, x, y, { tint: hue[1], from: 0.05, to: 0.4, ms: s.dur(420), a: 0.7, depth: Z });
          });
        })(i);
      }
    }
  };

  function flourish(s, h, sk, t) {
    var u = h.unit;
    if (!u || GFX.q < 1) return;                              // POTATO: the sound is all
    textures(s);
    var kind = SKILLFX.KIND[sk.id] || "melee";
    var hue = SKILLFX.HUE[h.id] || [0xffffff, 0xffe0a0];
    var e = t && t.who && t.who.unit ? t.who.unit : null;
    if (GFX.q >= 4) pulse(s, hue);
    ART[kind](s, u, e, hue, GFX.q, t || {}, h);
  }

  var oldUse = P.useSkill;
  P.useSkill = function (h, sk, t) {
    var s = this;
    var r = oldUse.apply(this, arguments);
    if (sk && !sk.item && h && h.unit && s.isHero(h)) {
      safe(function () { SKILLFX.sound(sk.id, h.id); });
      safe(function () { flourish(s, h, sk, t); });
    }
    return r;
  };
})();
