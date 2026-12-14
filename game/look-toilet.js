// look-toilet.js - the cinematic light of the school toilet (scene-toilet.js).
// Cool, quiet and a bit comic: ceiling tubes (one is tired), light pools, a shaft from the high window,
// wet glints, a slow drip with ripples, low mist, soft shaded corners, and a calm glow under stall 1.
// Nothing here changes the game. Every object belongs to the scene, so it goes away when you leave.
//
// Depths: actors use depth = y (244 and more), so everything on the walls and the floor sits at 2.5 - 3
// and people walk over it.

(function () {
  if (typeof ToiletScene === "undefined" || typeof FX === "undefined") return;

  var NAVY = 0x101e42, BASE = 0.2, EDGE = 0.34;              // how dim the room is, in the middle and at the far sides
  var TOP = 56, BOTTOM = 556;
  var TUBES = [140, 320, 500, 680, 860], TIRED = 3;          // middles of the ceiling lights scene-toilet.js draws
  var SHAFT = { y0: 102, y1: 470, a0: 430, b0: 540, a1: 250, b1: 410 };     // the beam from the high window
  var DRIP = { x: 596, top: 74, y: 372 };                    // ceiling drip, onto a puddle by the wet floor sign

  function navy(a) { return "rgba(16,30,66," + a + ")"; }
  function shade(a) { return "rgba(10,8,30," + a + ")"; }

  function canvasTex(s, key, w, h, draw) {
    if (s.textures.exists(key)) return;
    var cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    draw(cv.getContext("2d"), w, h);
    s.textures.addCanvas(key, cv);
  }

  // The whole dim room is one picture, baked once: navy, with holes where the light falls.
  function bakeRoom(c, w, h) {
    c.setTransform(w / W, 0, 0, h / 600, 0, 0);              // draw in game pixels
    var fill = function (x, y, rw, rh, x0, y0, x1, y1, from, to) {
      var g = c.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, from); g.addColorStop(1, to);
      c.fillStyle = g; c.fillRect(x, y, rw, rh);
    };
    c.fillStyle = navy(BASE); c.fillRect(0, TOP, W, 600 - TOP);
    var more = 1 - (1 - EDGE) / (1 - BASE);                  // brings the far sides up to EDGE
    fill(0, TOP, 170, 600 - TOP, 0, 0, 170, 0, navy(more), navy(0));
    fill(W - 170, TOP, 170, 600 - TOP, W, 0, W - 170, 0, navy(more), navy(0));
    fill(0, TOP, W, 74, 0, TOP, 0, TOP + 74, navy(0.14), navy(0));
    fill(0, BOTTOM - 66, W, 66, 0, BOTTOM - 66, 0, BOTTOM, navy(0), navy(0.16));

    // ---- where the light falls, the dim is rubbed away
    c.globalCompositeOperation = "destination-out";
    var hole = function (x, y, rx, ry, a) {
      c.save(); c.translate(x, y); c.scale(rx, ry);
      var g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, "rgba(0,0,0," + a + ")"); g.addColorStop(0.55, "rgba(0,0,0," + (a * 0.6) + ")"); g.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = g; c.fillRect(-1, -1, 2, 2);
      c.restore();
    };
    TUBES.forEach(function (x) {
      hole(x, 66, 62, 40, 0.9);                              // round the tube itself
      hole(x, 280, 100, 170, 0.6);                           // the pool under it
    });
    hole(410, 90, 390, 34, 0.75);                            // the glass blocks
    hole(330, 465, 150, 70, 0.7);                            // where the shaft lands
    hole(650 + DW, 170, 190, 120, 0.45);                     // mirror and sinks
    hole(600 + DW, 405, 220, 120, 0.55);                     // the gang's corner
    hole(128, 215, 100, 110, 0.4);                           // stall 1
    hole(130, 455, 130, 90, 0.35);                           // by the door
    hole(62, 455, 58, 90, 0.7);                              // the door itself: the way out stays easy to find
    var S = SHAFT;
    for (var k = 0; k < 4; k++) {                            // the shaft, with a soft edge
      var in0 = k * 9;
      c.fillStyle = "rgba(0,0,0,0.14)";
      c.beginPath();
      c.moveTo(S.a0 + in0, S.y0); c.lineTo(S.b0 - in0, S.y0); c.lineTo(S.b1 - in0 * 1.5, S.y1); c.lineTo(S.a1 + in0 * 1.5, S.y1);
      c.closePath(); c.fill();
    }

    // ---- soft shadows: under the ceiling, at the foot of the wall, in the corners, along the bottom
    c.globalCompositeOperation = "source-over";
    fill(40, 72, W - 80, 28, 0, 72, 0, 100, shade(0.22), shade(0));
    fill(40, TOILET.FLOOR, W - 80, 26, 0, TOILET.FLOOR, 0, TOILET.FLOOR + 26, shade(0.18), shade(0));
    fill(40, TOP, 36, BOTTOM - TOP, 40, 0, 76, 0, shade(0.2), shade(0));
    fill(W - 76, TOP, 36, BOTTOM - TOP, W - 40, 0, W - 76, 0, shade(0.2), shade(0));
    fill(40, BOTTOM - 24, W - 80, 24, 0, BOTTOM - 24, 0, BOTTOM, shade(0), shade(0.14));
  }

  function textures(s) {
    FX.tex(s);
    canvasTex(s, "lt_room", Math.ceil(W / 2), 300, bakeRoom);
    canvasTex(s, "lt_twinkle", 9, 9, function (c) {
      c.fillStyle = "rgba(255,255,255,0.75)"; c.fillRect(4, 0, 1, 9); c.fillRect(0, 4, 9, 1);
      c.fillStyle = "#ffffff"; c.fillRect(3, 3, 3, 3);
    });
    canvasTex(s, "lt_streak", 40, 56, function (c) {
      var bar = function (x, wd, a) {
        c.fillStyle = "rgba(255,255,255," + a + ")";
        c.beginPath(); c.moveTo(x + 16, 0); c.lineTo(x + 16 + wd, 0); c.lineTo(x + wd, 56); c.lineTo(x, 56); c.closePath(); c.fill();
      };
      bar(0, 11, 0.85); bar(17, 5, 0.5);
    });
    canvasTex(s, "lt_drop", 6, 10, function (c) {
      c.fillStyle = "#4a8cc4"; c.fillRect(2, 0, 2, 3); c.fillRect(1, 3, 4, 5); c.fillRect(2, 8, 2, 2);
      c.fillStyle = "#eaf8ff"; c.fillRect(2, 4, 1, 3);
    });
    canvasTex(s, "lt_ripple", 64, 64, function (c) {
      c.strokeStyle = "#ffffff"; c.lineWidth = 5; c.beginPath(); c.arc(32, 32, 28, 0, Math.PI * 2); c.stroke();
    });
  }

  function build(s) {
    textures(s);
    var ADD = Phaser.BlendModes.ADD, R = CVIEW.rng(57), low = FX.low, i;
    var img = function (x, y, key, depth) { return s.add.image(x, y, key).setDepth(depth); };
    var glow = function (x, y, tint, sx, sy, a, depth) {
      return img(x, y, "vw_glow", depth).setBlendMode(ADD).setTint(tint).setScale(sx, sy).setAlpha(a);
    };
    var L = s.__toiletLook = { t: 0, lamps: [], twinkles: [], ripples: [], mist: [], motes: [] };

    // ---- the dim room
    img(0, 0, "lt_room", 2.5).setOrigin(0, 0).setDisplaySize(W, 600);

    // ---- ceiling tubes: a cone, a glow, a faint pool, and a shadow that falls when the tube goes out
    TUBES.forEach(function (x) {
      var patch = img(x, 230, "vw_glow", 2.55).setTint(NAVY).setScale(1.8, 3.2).setAlpha(0);
      var cone = s.add.graphics().setDepth(2.6).setBlendMode(ADD);
      [250, 295, 340].forEach(function (y) {                     // three lengths, so the lower end fades out
        var half = 22 + (y - 65) * 0.26;
        cone.fillStyle(0xdcf4ff, 0.011);
        cone.fillPoints([{ x: x - 22, y: 65 }, { x: x + 22, y: 65 }, { x: x + half, y: y }, { x: x - half, y: y }], true);
      });
      var fix = s.add.graphics().setDepth(2.6);                  // the tube itself, bright again above the dim
      fix.fillStyle(0xf4fcff, 1); fix.fillRect(x - 20, 60, 40, 5);
      L.lamps.push({
        patch: patch, cone: cone, fix: fix,
        glow: glow(x, 63, 0xdcf4ff, 1.1, 0.4, 0.45, 2.6),
        pool: glow(x, 312, 0xcfe8ff, 1.5, 0.75, 0.05, 2.6)
      });
    });

    // ---- the high window and its shaft of light
    glow(410, 90, 0xbfe4ff, 6, 0.45, 0.2, 2.6);
    var S = SHAFT, shaft = s.add.graphics().setDepth(2.6).setBlendMode(ADD);
    var beam = function (a0, b0, a1, b1, y1, a) {                // drawn in three lengths for a soft end
      [-46, 0, 34].forEach(function (more) {
        var y = y1 + more, k = (y - S.y0) / (y1 - S.y0);
        shaft.fillStyle(0xcfe8ff, a / 2.6);
        shaft.fillPoints([{ x: a0, y: S.y0 }, { x: b0, y: S.y0 }, { x: b0 + (b1 - b0) * k, y: y }, { x: a0 + (a1 - a0) * k, y: y }], true);
      });
    };
    beam(S.a0, S.b0, S.a1, S.b1, S.y1, 0.03);
    beam(S.a0 + 26, S.b0 - 30, S.a1 + 40, S.b1 - 46, S.y1, 0.022);
    beam(596, 640, 452, 520, 430, 0.022);                        // a thinner one beside it
    L.shaft = shaft;
    L.land = glow(330, 465, 0xbfe4ff, 2.1, 0.8, 0.05, 2.6);

    // ---- wet floor: a few puddles, with glints that come and go
    var wet = s.add.graphics().setDepth(2.65);
    var puddle = function (x, y, w, h) {
      wet.fillStyle(0x4f7496, 0.2); wet.fillEllipse(x, y, w, h);
      wet.fillStyle(0x4f7496, 0.14); wet.fillEllipse(x + w * 0.3, y + h * 0.22, w * 0.55, h * 0.7);
      wet.fillStyle(0xeefaff, 0.4); wet.fillEllipse(x - w * 0.18, y - h * 0.18, w * 0.36, h * 0.2);
    };
    var P1 = 404 + DX - 62;
    puddle(DRIP.x, DRIP.y, 72, 20);
    puddle(P1, 430, 48, 13);
    puddle(648 + DW, 251, 86, 13);
    puddle(174, 352, 44, 11);
    var spots = [[DRIP.x - 16, DRIP.y - 3], [648 + DW - 24, 248], [P1 - 8, 427], [410, 88],
                 [DRIP.x + 22, DRIP.y + 3], [704 + DW + 8, 172], [182, 350], [640, 90]];
    spots.slice(0, low ? 4 : spots.length).forEach(function (p) {
      L.twinkles.push({ o: img(p[0], p[1], "lt_twinkle", 2.7).setAlpha(0), ph: R() * 6.28, sp: 0.9 + R() * 0.7 });
    });

    // ---- the mirror catches the light now and then
    L.glint = img(561 + DW, 97, "lt_streak", 2.6).setOrigin(0, 0).setAlpha(0);

    // ---- the ceiling drip: a bead grows, falls, and makes rings
    L.drop = img(DRIP.x, DRIP.top, "lt_drop", DRIP.y).setOrigin(0.5, 0).setAlpha(0);
    L.drip = { t: 0, wait: 500, landed: false };
    for (i = 0; i < 3; i++) {
      L.ripples.push({ o: img(DRIP.x, DRIP.y, "lt_ripple", 2.7).setTint(i === 1 ? 0xf2fbff : 0x3f78a8).setAlpha(0), age: 1 });
    }
    // and a tap that was never quite shut
    L.tap = img(592 + DW + 9, 158, "lt_drop", 2.7).setOrigin(0.5, 0).setScale(0.8).setAlpha(0);

    // ---- low mist creeping over the tiles
    if (!low) {
      [[236, 0.11], [318, 0.07], [478, 0.09], [522, 0.12], [546, 0.1]].forEach(function (m, k) {
        var o = img(W / 2, m[0], "vw_glow", 3).setTint(0xe2f1ff).setScale(3.2, 0.5).setAlpha(m[1]);
        L.mist.push({ o: o, a: m[1], ph: k * 1.9 + R(), sp: 0.05 + R() * 0.05 });
      });
    }

    // ---- dust turning slowly in the shaft
    for (i = 0; i < (low ? 5 : 11); i++) {
      var d = img(0, 0, "fx_dot", 4100).setBlendMode(ADD).setTint(0xdff0ff).setScale(0.16 + R() * 0.2).setAlpha(0);
      L.motes.push({ o: d, u: R(), v: 0.08 + R() * 0.84, sp: 0.012 + R() * 0.02, ph: R() * 6.28 });
    }

    // ---- stall 1: whoever sits in there is very, very calm
    L.calm = glow(TOILET.STALLS[0] + 54, 210, 0xffd890, 1.1, 0.45, 0, 2.6);
    L.wasIn = !!s.stall1In;

    sides(s, L);
    FX.live(s, function (time, delta) { tick(s, L, delta); });
    s.events.once("shutdown", function () {
      if (L.side && L.side.scene) L.side.destroy();
      L.side = null;
      s.__toiletLook = null;
    });
  }

  // On a very wide screen wide.js paints more wall at both sides: dim it the same, so no seam shows.
  function sides(s, L) {
    var back = s.scene.get("Sides");
    if (!back || !back.add || typeof WIDE === "undefined") return;
    L.side = back.add.graphics();
    L.sideOx = -1;
    paintSides(L);
  }

  function paintSides(L) {
    if (!L.side || WIDE.ox === L.sideOx) return;
    var g = L.side, ox = L.sideOx = WIDE.ox;
    g.clear();
    if (!ox) return;
    [-ox, W].forEach(function (x) {
      var k;
      g.fillStyle(NAVY, EDGE); g.fillRect(x, TOP, ox, 600 - TOP);
      for (k = 0; k < 6; k++) {
        g.fillStyle(NAVY, 0.14 * (1 - (k + 0.5) / 6)); g.fillRect(x, TOP + k * 74 / 6, ox, 74 / 6);
        g.fillStyle(NAVY, 0.16 * (k + 0.5) / 6); g.fillRect(x, BOTTOM - 66 + k * 11, ox, 11);
      }
    });
  }

  // how bright tube i is right now (0..1): they blink on as you walk in, and the tired one stutters
  function power(L, i, sec) {
    var since = L.t - (140 + i * 90);
    if (since < 0) return 0;
    if (since > 60 && since < 130) return 0.25;
    // (kept slow, under three flashes a second: fast blinking can hurt some eyes)
    if (i === TIRED && Math.sin(sec * 0.45 + 0.6) > 0.86 && Math.sin(sec * 6) * Math.sin(sec * 2.3) > 0) return 0.3;
    return 1;
  }

  function tick(s, L, dt) {
    L.t += dt;
    var sec = L.t / 1000, i, f;
    paintSides(L);

    for (i = 0; i < L.lamps.length; i++) {
      var l = L.lamps[i];
      f = power(L, i, sec);
      l.glow.setAlpha(0.45 * f); l.pool.setAlpha(0.05 * f); l.cone.setAlpha(f);
      l.fix.setAlpha(0.25 + 0.75 * f);
      l.patch.setAlpha((1 - f) * (i === TIRED && L.t > 800 ? 0.12 : 0.4));   // dark at the start, gentle for a stutter
      // a little "tzzt" of sparks when the tired one gives up for a moment
      if (i === TIRED) {
        if (f < 0.5 && L.lastF === 1 && !FX.low && L.t > (L.nextSpark || 800)) {
          L.nextSpark = L.t + 1400;
          FX.emit(s, TUBES[i] + 16, 66, { n: 4, tint: [0xfff2a0, 0xbfe4ff], speed: [30, 90], angle: [20, 160], gravity: 260, life: [220, 420], scale: [0.35, 0.15], depth: 2.8 });
        }
        L.lastF = f;
      }
    }

    L.shaft.setAlpha(0.82 + 0.18 * Math.sin(sec * 0.6));
    L.land.setAlpha(0.045 + 0.012 * Math.sin(sec * 0.6));

    for (i = 0; i < L.twinkles.length; i++) {
      var w = L.twinkles[i], k = Math.max(0, Math.sin(sec * w.sp + w.ph));
      k = k * k; k = k * k; k = k * k; k = k * k;                  // mostly off, then a quick flash
      w.o.setAlpha(k).setScale(0.8 + k * 0.9);
    }

    var g = (sec % 6.5) / 1.1;                                     // a sweep every few seconds
    if (g < 1) L.glint.setX(561 + DW + g * (174 - 40)).setAlpha(0.55 * Math.sin(Math.PI * g));
    else L.glint.setAlpha(0);

    drip(s, L, dt);

    var tp = (L.t % 2300) / 2300;                                  // the tap: hangs, then drops into the basin
    if (tp < 0.55) L.tap.setY(158).setAlpha(tp / 0.55);
    else if (tp < 0.66) { var u = (tp - 0.55) / 0.11; L.tap.setY(158 + 14 * u * u).setAlpha(1); }
    else L.tap.setAlpha(0);

    var reach = (W - 500) / 2;                                     // the mist stays inside the walls
    for (i = 0; i < L.mist.length; i++) {
      var m = L.mist[i];
      m.o.setX(W / 2 + reach * Math.sin(sec * m.sp + m.ph)).setAlpha(m.a * (0.75 + 0.25 * Math.sin(sec * 0.5 + m.ph)));
    }

    var S = SHAFT;
    for (i = 0; i < L.motes.length; i++) {
      var d = L.motes[i];
      d.u = (d.u + d.sp * dt / 1000) % 1;
      var xa = S.a0 + (S.a1 - S.a0) * d.u, xb = S.b0 + (S.b1 - S.b0) * d.u;
      d.o.setPosition(xa + (xb - xa) * d.v + Math.sin(sec * 0.7 + d.ph) * 7, S.y0 + (S.y1 - S.y0) * d.u)
        .setAlpha(0.75 * Math.sin(Math.PI * d.u) * (0.6 + 0.4 * Math.sin(sec * 1.5 + d.ph)));
    }

    var inside = !!s.stall1In;
    if (L.wasIn && !inside) {                                      // he has come out: a proud little sparkle
      FX.emit(s, TOILET.STALLS[0] + 54, 160, { n: 16, tex: "lt_twinkle", tint: [0xffffff, 0xffe08a], speed: [30, 110], drag: 1.6, life: [500, 900], scale: [1.6, 0.4], spread: [30, 26], depth: 300 });
    }
    L.wasIn = inside;
    L.calm.setAlpha(inside ? 0.13 + 0.06 * Math.sin(sec * 1.4) : 0);
  }

  function drip(s, L, dt) {
    var D0 = L.drip, i;
    D0.t += dt;
    var t = D0.t - D0.wait, SWELL = 1300, FALL = 520;
    if (t < 0) L.drop.setAlpha(0);
    else if (t < SWELL) {
      L.drop.setY(DRIP.top).setScale(0.5 + 0.8 * t / SWELL).setAlpha(Math.min(1, t / 250));
    } else if (t < SWELL + FALL) {
      var u = (t - SWELL) / FALL;
      L.drop.setY(DRIP.top + (DRIP.y - 12 - DRIP.top) * u * u).setScale(1.3, 1.3 + u * 0.7).setAlpha(1);
    } else {
      L.drop.setAlpha(0);
      for (i = 0; i < L.ripples.length; i++) L.ripples[i].age = -i * 0.22;
      FX.emit(s, DRIP.x, DRIP.y - 2, { n: 6, tint: [0x6aa8d8, 0xdff4ff], add: false, speed: [35, 80], angle: [-150, -30], gravity: 340, life: [220, 360], scale: [0.4, 0.2], alpha: [0.95, 0], depth: DRIP.y });
      D0.t = 0;
      D0.wait = 500 + Math.random() * 1100;
    }
    for (i = 0; i < L.ripples.length; i++) {
      var r = L.ripples[i];
      if (r.age >= 1) continue;
      r.age += dt / 900;
      if (r.age < 0 || r.age >= 1) { r.o.setAlpha(0); continue; }
      var sx = 0.15 + 1.05 * r.age;
      r.o.setScale(sx, sx * 0.32).setAlpha(0.75 * (1 - r.age));
    }
  }

  var create = ToiletScene.prototype.create;
  ToiletScene.prototype.create = function () {
    var r = create.apply(this, arguments);
    if (GFX.p.looks) build(this);       // POTATO: the plain room
    return r;
  };
})();
