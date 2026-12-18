// look-campus.js - golden-hour light and life for the walking campus (scene-campus.js). Looks only: no rules change.
//   on the map:   long afternoon shadows, sunset in the windows, door / stall / stage glows, water glints on the pool,
//                 rustling tree tops, blowing leaves, butterflies, pollen, birds, drifting cloud shadows
//   on the view:  a warm sun from the top left, soft light shafts, a gentle colour grade and a vignette
// The "view" things are drawn by the map camera and follow it every frame, so they also fill wide phones and zoom.
//
// Depths: ground 0 | long shadows 0.5 | buildings 1 | window light 1.2 | labels 2 | people and trees = their y
//         | cloud shadows 3600 | birds 3700 | pollen 3900 | sun, grade, shafts, vignette 3940-3970 | (names 4000)
// The light over the view stays under the name tags, the "!" bubble, the quest arrow and every menu.

(function () {
  if (typeof CampusScene === "undefined" || typeof CAMPUS === "undefined" || typeof FX === "undefined") return;

  var SHADOW = { dx: 54, dy: 34 };                     // the sun is low in the top left
  var LEAVES = [0x8fd462, 0x4fae5a, 0xd9e060, 0xf2c24a];
  var WINGS = [0xfff27a, 0xffffff, 0xff9fc6, 0x9fdcff, 0xffb347];

  var rand = function (a, b) { return a + Math.random() * (b - a); };
  var wrap = function (v, n) { return ((v % n) + n) % n; };

  /* ---------------- little textures ---------------- */
  function textures(s) {
    FX.tex(s);
    var add = function (key, w, h, smooth, draw) {
      if (s.textures.exists(key)) return;
      var cv = document.createElement("canvas"); cv.width = w; cv.height = h;
      draw(cv.getContext("2d"), w, h);
      s.textures.addCanvas(key, cv);
      // the game is pixel art (hard edges); the soft lights look better smoothed
      var made = smooth && s.textures.get(key);
      if (made && made.setFilter && Phaser.Textures && Phaser.Textures.FilterMode) made.setFilter(Phaser.Textures.FilterMode.LINEAR);
    };
    var blob = function (c, x, y, r, rgb, a) {
      var g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, "rgba(" + rgb + "," + a + ")"); g.addColorStop(0.6, "rgba(" + rgb + "," + a * 0.55 + ")");
      g.addColorStop(1, "rgba(" + rgb + ",0)");
      c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
    };
    add("lc_cloud", 256, 160, true, function (c) {
      [[88, 84, 70], [140, 70, 66], [178, 92, 62], [120, 100, 58], [64, 96, 46], [206, 82, 44]].forEach(function (p) {
        blob(c, p[0], p[1], p[2], "18,28,72", 0.5);
      });
    });
    add("lc_sun", 256, 256, true, function (c) { blob(c, 128, 128, 128, "255,255,255", 0.85); });
    add("lc_shadow", 128, 48, true, function (c) {
      c.save(); c.scale(1, 48 / 128); blob(c, 64, 64, 64, "26,20,60", 0.42); c.restore();
    });
    add("lc_shaft", 96, 256, true, function (c) {
      for (var x = 0; x < 96; x += 2) {                         // soft across, fading out towards the ground
        var a = Math.pow(Math.sin(Math.PI * (x + 1) / 96), 2);
        var g = c.createLinearGradient(0, 0, 0, 256);
        g.addColorStop(0, "rgba(255,255,255," + (a * 0.9).toFixed(3) + ")");
        g.addColorStop(0.55, "rgba(255,255,255," + (a * 0.55).toFixed(3) + ")");
        g.addColorStop(1, "rgba(255,255,255,0)");
        c.fillStyle = g; c.fillRect(x, 0, 2, 256);
      }
    });
    add("lc_grade", 256, 144, true, function (c, w, h) {
      c.fillStyle = "rgba(255,170,90,0.025)"; c.fillRect(0, 0, w, h);
      var g = c.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, "rgba(255,176,80,0.09)"); g.addColorStop(0.45, "rgba(255,176,110,0)");
      g.addColorStop(0.62, "rgba(70,50,140,0)"); g.addColorStop(1, "rgba(70,40,130,0.1)");
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    });
    // the colour grade and the vignette in ONE full-screen layer (two layers cost twice the fill on a slow graphics card)
    if (!s.textures.exists("lc_finish")) {
      var fin = document.createElement("canvas"); fin.width = 256; fin.height = 144;
      var fc = fin.getContext("2d");
      fc.drawImage(s.textures.get("lc_grade").getSourceImage(), 0, 0, 256, 144);
      fc.globalAlpha = 0.6;
      fc.drawImage(s.textures.get("vw_vig").getSourceImage(), 0, 0, 256, 144);
      s.textures.addCanvas("lc_finish", fin);
      var fm = s.textures.get("lc_finish");
      if (fm.setFilter && Phaser.Textures && Phaser.Textures.FilterMode) fm.setFilter(Phaser.Textures.FilterMode.LINEAR);
    }
    add("lc_wave", 64, 8, true, function (c) {
      c.save(); c.scale(1, 8 / 64); blob(c, 32, 32, 32, "255,255,255", 1); c.restore();
    });
    add("lc_glint", 9, 9, false, function (c) {
      c.fillStyle = "rgba(255,255,255,0.55)"; c.fillRect(4, 0, 1, 9); c.fillRect(0, 4, 9, 1);
      c.fillStyle = "#ffffff"; c.fillRect(3, 3, 3, 3); c.fillRect(4, 2, 1, 5); c.fillRect(2, 4, 5, 1);
    });
    add("lc_canopy", 40, 28, false, function (c) {              // sunlit leaves for the top of a tree
      var seed = 5, r = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      for (var i = 0; i < 34; i++) {
        var u = r() * r(), v = r();
        var x = 3 + Math.floor(u * 30 + v * 6), y = 2 + Math.floor(r() * (22 - u * 12));
        c.fillStyle = i % 4 === 0 ? "#fff0a0" : (i % 2 ? "#b6ea72" : "#94da66");
        c.fillRect(x, y, 3, 1); c.fillRect(x + 1, y + 1, 3, 1);
      }
    });
    var bird = function (key, rows) {
      add(key, 9, 5, false, function (c) {
        c.fillStyle = "#2a2440";
        rows.forEach(function (row, y) { for (var x = 0; x < row.length; x++) if (row[x] === "x") c.fillRect(x, y, 1, 1); });
      });
    };
    bird("lc_bird0", ["x.......x", ".x.....x.", "..xx.xx..", "....x....", "........."]);
    bird("lc_bird1", [".........", ".........", "...xxx...", ".xx.x.xx.", "x.......x"]);
    add("lc_bfly", 10, 8, false, function (c) {
      c.fillStyle = "#ffffff";
      c.fillRect(0, 0, 4, 4); c.fillRect(6, 0, 4, 4); c.fillRect(1, 4, 3, 3); c.fillRect(6, 4, 3, 3);
      c.fillStyle = "#c8c8c8"; c.fillRect(1, 1, 2, 2); c.fillRect(7, 1, 2, 2);
      c.fillStyle = "#20182a"; c.fillRect(4, 1, 2, 6); c.fillRect(3, 0, 1, 1); c.fillRect(6, 0, 1, 1);
    });
  }

  /* ---------------- build everything once, when the screen opens ---------------- */
  function build(s) {
    textures(s);
    var low = FX.low, T = s.T, S = T.fx, ADD = Phaser.BlendModes.ADD;
    var world = CAMPUS.worldSize();
    var st = s.__look = {
      world: world, t: 0, v: { x1: 0, y1: 0, x2: 0, y2: 0, w: 0, h: 0, mx: 0, my: 0 }, rect: new Phaser.Geom.Rectangle(),
      cull: [], glows: [], waves: [], glints: [], canopy: [], trees: [], stalls: [], pool: null,
      clouds: [], birds: [], flies: [], pollen: [], shafts: [], seeded: false,
      leafT: 0, gustT: 4000, steamT: 0, rippleT: 0, birdT: 1200
    };
    s.events.once("shutdown", function () { s.__look = null; });          // Phaser destroys the pictures itself

    // something that stands still on the map: hidden while the camera is elsewhere
    var keep = function (o, x, y, w, h) { st.cull.push({ o: o, x: x, y: y, w: w, h: h }); return o; };
    var stub = { visible: false };                                       // LOW and POTATO: no window, door and stall lights
    var light = function (x, y, tint, wide, high, a, depth) {
      if (!GFX.p.glows) return stub;
      var im = s.add.image(x, y, "vw_glow").setBlendMode(ADD).setTint(tint).setDisplaySize(wide, high).setAlpha(a).setDepth(depth);
      return keep(im, x - wide / 2, y - high / 2, wide, high);
    };
    var pulse = function (o, a, amp, sp) { st.glows.push({ o: o, a: a, amp: amp, sp: sp, ph: rand(0, 6) }); };

    CAMPUS.TREES.forEach(function (p, i) {
      var x = T.X(p[0]), y = T.Y(p[1]) + 20, r = 28 + (i % 3) * 5;       // the same numbers as CAMPUS.drawTrees
      if (GFX.p.shadows) {                                              // POTATO: no tree shadows
        var sh = s.add.image(x - 6, y - 2, "lc_shadow").setOrigin(0.12, 0.5).setDisplaySize(r * 4.6, r * 1.3).setAlpha(0.75).setDepth(0.6);
        sh.rotation = 0.42;
        keep(sh, x - 40, y - 40, r * 5 + 40, r * 3 + 40);
      }
      var lit = s.add.image(x - r * 0.08, y - 62, "lc_canopy").setScale(r / 20).setAlpha(0.8).setDepth(y + 0.1);
      keep(lit, x - 60, y - 110, 120, 120);
      st.canopy.push({ o: lit, x: lit.x, y: lit.y, ph: i * 1.7 });
      st.trees.push({ x: x, y: y });
    });

    var seed = 3, pick = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    D.campus.buildings.forEach(function (b) {
      var x = T.X(b.x), y = T.Y(b.y), w = b.w * S, h = b.h * S;
      var dx = T.X(b.door[0]), dy = T.Y(b.door[1]);

      if (!b.open && GFX.p.shadows) {                                   // the long shadow of the low sun
        var sg = s.add.graphics().setDepth(0.5);
        sg.fillStyle(0x1a1248, 0.17);
        var round = b.id === "pool" ? 60 : (b.kind === "blue" ? Math.min(w, h) * 0.3 : 0);     // as in drawPool / drawDome
        sg.fillPoints(shadowShape(x, y, w, h, round), true);
        keep(sg, x, y, w + SHADOW.dx, h + SHADOW.dy);
      }

      if (b.home || b.lab || b.history || b.shop || b.toilet || b.shoes || b.hall) {         // a warm welcome at the doors you can use
        var tint = b.shop ? 0xff9fd0 : (b.toilet ? 0x9fc8ff : 0xffc870);
        pulse(light(dx, dy, tint, 150, 90, 0.08, 1.3), 0.08, 0.02, 2.2);
      }

      if (b.id === "pool") buildPool(s, st, light, keep, x, y, w, h);
      else if (b.open && b.id === "dome") buildDome(s, st, keep, light, pulse, x, y, w);
      else if (b.open) buildCanteen(st, light, pulse, x, y, w);
      else if (b.shop) {
        var front = CAMPUS.doorSide(b) === "B";
        pulse(light(front ? x + 53 : x + 26, front ? y + h - 29 : y + h - 48, 0xffc070, 110, 80, 0.09, 1.25), 0.09, 0.02, 1.7);
        light(x + w / 2, y + 60, 0xff8fc0, w * 1.2, 90, 0.06, 1.25);
      } else if (b.kind === "blue") {
        for (var k = 0; k < Math.max(0, Math.round(GFX.p.water / 3)); k++) glint(s, st, keep, { x: x + 40, y: y + 40, w: w - 80, h: h * 0.4 }, 1.6, 0.8);
      } else if (!b.toilet && b.id !== "hall") {                        // the hall has its own front, not the window grid
        windows(s, keep, light, b, x, y, w, h, dx, dy, pick);
      }
    });

    buildLife(s, st, low);
    buildView(s, st, low);
  }

  // a box with corners of radius r, stretched away from the sun: its lit side, then the far side moved by SHADOW
  function shadowShape(x, y, w, h, r) {
    var pts = [], turn = Math.atan2(SHADOW.dy, SHADOW.dx) * 180 / Math.PI;
    var side = function (from, ox, oy) {
      for (var i = 0; i <= 20; i++) {
        var a = (from + i * 9) * Math.PI / 180, c = Math.cos(a), n = Math.sin(a);
        var px = (c >= 0 ? x + w - r : x + r) + c * r + ox, py = (n >= 0 ? y + h - r : y + r) + n * r + oy;
        var last = pts[pts.length - 1];
        if (!last || Math.abs(last.x - px) > 0.5 || Math.abs(last.y - py) > 0.5) pts.push({ x: px, y: py });
      }
    };
    side(turn + 90, 0, 0);
    side(turn - 90, SHADOW.dx, SHADOW.dy);
    return pts;
  }

  // the low sun in the windows: the same window grid as CAMPUS.drawBlock
  function windows(s, keep, light, b, x, y, w, h, dx, dy, pick) {
    var wall = Math.min(150, Math.round(h * 0.44)), wy = y + h - wall;
    var floors = Math.max(1, Math.floor((wall - 12) / 34));
    var cols = Math.max(1, Math.floor((w - 24) / 58));
    var gap = (w - cols * 34) / (cols + 1);
    var side = CAMPUS.doorSide(b);
    var door = side === "L" ? [x - 4, dy - 36, 22, 72] : side === "R" ? [x + w - 18, dy - 36, 22, 72]
             : side === "T" ? [dx - 34, y - 4, 68, 26] : [dx - 30, y + h - 56, 60, 58];
    var g = s.add.graphics().setDepth(1.2);
    for (var j = 0; j < floors; j++) {
      var fy = wy + 12 + j * 34;
      for (var i = 0; i < cols; i++) {
        var fx = x + gap + i * (34 + gap), roll = pick();
        if (roll > 0.62) continue;
        if (fx < door[0] + door[2] && fx + 34 > door[0] && fy < door[1] + door[3] && fy + 24 > door[1]) continue;
        g.fillStyle(roll < 0.18 ? 0xffd874 : 0xffab58, roll < 0.18 ? 0.85 : 0.55);
        g.fillRect(fx + 3, fy + 3, 28, 18);
        g.fillStyle(0xffffff, 0.55); g.fillRect(fx + 6, fy + 5, 7, 10);
      }
    }
    keep(g, x, wy, w, wall);
    light(x + w / 2, wy + wall / 2, 0xffa850, w * 1.15, wall * 1.5, 0.06, 1.22);
  }

  // a sparkle that lights up, fades, and comes back somewhere else in its area
  function glint(s, st, keep, area, scale, alpha) {
    var im = s.add.image(area.x + rand(0, area.w), area.y + rand(0, area.h), "lc_glint")
      .setBlendMode(Phaser.BlendModes.ADD).setScale(scale).setAlpha(0).setDepth(1.6);
    keep(im, area.x, area.y, area.w, area.h);
    st.glints.push({ o: im, area: area, a: alpha, t: rand(0, 1), sp: rand(0.35, 0.8) });
  }

  function buildPool(s, st, light, keep, x, y, w, h) {
    var water = { x: x + 70, y: y + 70, w: w - 140, h: h - 140 };         // as in CAMPUS.drawPool
    st.pool = { x: water.x, y: water.y, w: water.w, h: water.h };
    light(water.x + water.w * 0.3, water.y + water.h * 0.2, 0xffd890, water.w * 0.85, water.h * 0.36, 0.08, 1.4);
    var i;
    var rows = GFX.p.water;
    for (i = 0; i < rows; i++) {
      var wx = water.x + rand(90, water.w - 90), wy = water.y + (i + 0.5) * water.h / rows;
      var im = s.add.image(wx, wy, "lc_wave").setBlendMode(Phaser.BlendModes.ADD).setDisplaySize(rand(70, 110), 9).setAlpha(0.1).setDepth(1.5);
      keep(im, water.x, water.y, water.w, water.h);
      st.waves.push({ o: im, x: wx, ph: rand(0, 6), sp: rand(0.5, 1.1) });
    }
    for (i = 0; i < Math.round(GFX.p.water * 1.6); i++) glint(s, st, keep, water, rand(1.4, 2.6), 0.9);
  }

  function buildCanteen(st, light, pulse, x, y, w) {
    var sw = (w - 16) / 6;                                                   // the six food stalls
    for (var n = 0; n < 6; n++) {
      var cx = x + 8 + n * sw + sw / 2;
      pulse(light(cx, y + 80, 0xffb050, sw * 1.1, 80, 0.08, 1.5), 0.08, 0.02, 3 + n * 0.4);
      st.stalls.push({ x: cx, y: y + 72 });
    }
  }

  function buildDome(s, st, keep, light, pulse, x, y, w) {
    [0.36, 0.64].forEach(function (k) {                                      // stage spotlights
      pulse(light(x + w * k, y + 122, 0xfff0c0, 230, 180, 0.085, y + 222.5), 0.085, 0.015, 1.3);
    });
    [0.24, 0.5, 0.76].forEach(function (k, i) {                              // sun falling through the high roof
      var im = s.add.image(x + w * k, y + 150, "lc_shaft").setOrigin(0.5, 0).setBlendMode(Phaser.BlendModes.ADD)
        .setTint(0xffe0a8).setDisplaySize(120, 620).setAlpha(0.05).setDepth(2.5);
      im.rotation = -0.32;
      keep(im, x + w * k - 80, y + 140, 380, 620);
      st.glows.push({ o: im, a: 0.05, amp: 0.018, sp: 0.5, ph: i * 2.1 });
    });
  }

  /* ---------------- things that move around the map ---------------- */
  function buildLife(s, st, low) {
    var i, w = st.world.w, h = st.world.h, ADD = Phaser.BlendModes.ADD;
    var clouds = GFX.p.clouds;
    for (i = 0; i < clouds; i++) {
      var sc = rand(3.2, 4.4);
      var c = s.add.image(wrap(700 + i * w * 0.618, w), wrap(500 + i * h * 0.382, h), "lc_cloud")
        .setScale(sc).setAlpha(0.24).setDepth(3600).setFlipX(i % 2 === 1);
      st.clouds.push({ o: c, hw: 128 * sc, hh: 80 * sc, sp: rand(18, 30) });
    }
    for (i = 0; i < GFX.p.birds; i++) {
      var sh = s.add.image(0, 0, "lc_shadow").setDisplaySize(34, 13).setAlpha(0.55).setDepth(3599).setVisible(false);
      var bd = s.add.image(0, 0, "lc_bird0").setScale(3).setDepth(3700).setVisible(false);
      st.birds.push({ o: bd, sh: sh, on: false, x: 0, y: 0, vx: 0, vy: 0, age: 0, life: 0, ph: i * 1.3 });
    }
    for (i = 0; i < GFX.p.flies; i++) {
      var f = s.add.image(0, 0, "lc_bfly").setScale(2).setTint(WINGS[i % WINGS.length]);
      st.flies.push({ o: f, ax: -9999, ay: -9999, a: 0, ph: rand(0, 6), ph2: rand(0, 6) });
    }
    for (i = 0; i < GFX.p.pollen; i++) {
      var d = s.add.image(0, 0, "vw_glow").setBlendMode(ADD).setTint(0xffd890).setScale(rand(0.045, 0.1)).setDepth(3900);
      st.pollen.push({ o: d, x: rand(0, 3000), y: rand(0, 3000), vx: rand(7, 20), vy: rand(-9, -2), ph: rand(0, 6) });
    }
  }

  /* ---------------- the light that stays with the view ---------------- */
  function buildView(s, st, low) {
    var ADD = Phaser.BlendModes.ADD, P = GFX.p;
    st.sun = P.sun ? s.add.image(0, 0, "lc_sun").setBlendMode(ADD).setTint(0xffa848).setAlpha(0.065).setDepth(3945) : null;
    var ws = [150, 80, 190, 100, 130, 110];
    for (var i = 0; i < P.shafts; i++) {                                  // LOW and POTATO go without the shafts
      var im = s.add.image(0, 0, "lc_shaft").setOrigin(0.5, 0).setBlendMode(ADD).setTint(0xffcc80).setDepth(3950);
      im.rotation = -0.62;
      st.shafts.push({ o: im, u: i / P.shafts + rand(0, 0.08), w: ws[i % ws.length], ph: i * 1.9 });
    }
    st.vig = P.finish ? s.add.image(0, 0, "lc_finish").setDepth(3970) : null;     // grade + vignette, one layer
  }

  /* ---------------- every frame ---------------- */
  // What the camera is about to show. It follows PK, and moves after this runs, so work it out the same way.
  function view(s, st) {
    var cam = s.cameras.main, v = st.v, z = cam.zoom || 1, p = s.player;
    var vw = cam.width / z, vh = cam.height / z;
    var mx = p.x - (cam.followOffset ? cam.followOffset.x : 0);
    var my = p.y - (cam.followOffset ? cam.followOffset.y : 0);
    if (cam.useBounds && cam.getBounds) {
      var b = cam.getBounds(st.rect);
      mx = Math.max(b.x + vw / 2, Math.min(mx, b.x + b.width - vw / 2));
      my = Math.max(b.y + vh / 2, Math.min(my, b.y + b.height - vh / 2));
    }
    v.mx = mx; v.my = my; v.w = vw; v.h = vh;
    v.x1 = mx - vw / 2; v.x2 = mx + vw / 2; v.y1 = my - vh / 2; v.y2 = my + vh / 2;
    return v;
  }

  // is this box of the map on screen (or nearly)?
  function seen(v, x, y, w, h) { return x < v.x2 + 80 && x + w > v.x1 - 80 && y < v.y2 + 80 && y + h > v.y1 - 80; }

  function step(s, st, delta) {
    var dms = Math.min(delta, 50), dt = dms / 1000, t = (st.t += dt), v = view(s, st), i;

    for (i = 0; i < st.cull.length; i++) { var c = st.cull[i]; c.o.visible = seen(v, c.x, c.y, c.w, c.h); }

    // the light that stays with the view (a hair bigger than it, so no edge ever shows)
    if (st.vig) st.vig.setPosition(v.mx, v.my).setDisplaySize(v.w * 1.03, v.h * 1.03);
    if (st.sun) st.sun.setPosition(v.x1 + v.w * 0.05, v.y1 + v.h * 0.08).setDisplaySize(v.w * 1.1, v.h * 1.25).setAlpha(0.065 + 0.012 * Math.sin(t * 0.6));
    var k = v.w / s.cameras.main.width;                                  // 1 at normal size
    for (i = 0; i < st.shafts.length; i++) {
      var sf = st.shafts[i];
      var u = wrap(sf.u - v.mx * 0.0001 + t * 0.004, 1);                 // they slide a little as you walk
      var edge = Math.min(1, u * 5, (1 - u) * 5);
      sf.o.setPosition(v.x1 + u * v.w * 1.2 - v.w * 0.2, v.y1 - 30 * k).setDisplaySize(sf.w * k, v.h * 1.25)
        .setAlpha(Math.max(0, edge) * (0.038 + 0.012 * Math.sin(t * 0.45 + sf.ph)));
    }

    for (i = 0; i < st.glows.length; i++) {
      var g = st.glows[i];
      if (g.o.visible) g.o.setAlpha(g.a + g.amp * Math.sin(t * g.sp + g.ph));
    }
    for (i = 0; i < st.waves.length; i++) {
      var wv = st.waves[i];
      if (!wv.o.visible) continue;
      wv.o.x = wv.x + Math.sin(t * wv.sp + wv.ph) * 34;
      wv.o.setAlpha(0.08 + 0.1 * Math.sin(t * wv.sp * 1.7 + wv.ph));
    }
    for (i = 0; i < st.glints.length; i++) {
      var gl = st.glints[i];
      gl.t += gl.sp * dt;
      if (gl.t >= 1) { gl.t -= 1; gl.o.setPosition(gl.area.x + rand(0, gl.area.w), gl.area.y + rand(0, gl.area.h)); }
      var q = Math.max(0, Math.sin(gl.t * Math.PI));
      gl.o.setAlpha(gl.a * q * q * q * q);
    }
    for (i = 0; i < st.canopy.length; i++) {
      var cn = st.canopy[i];
      if (!cn.o.visible) continue;
      var gust = 1 + Math.max(0, Math.sin(t * 0.7 - cn.x * 0.003)) * 1.6;      // the wind crosses the campus
      cn.o.setPosition(cn.x + Math.round(Math.sin(t * 2.1 + cn.ph) * 1.4 * gust), cn.y + Math.round(Math.sin(t * 3.3 + cn.ph) * 0.8 * gust));
    }

    ambient(s, st, dms, v);
    moveClouds(st, dt, v);
    moveBirds(st, dms, dt, v);
    moveFlies(st, t, dt, v);
    movePollen(st, t, dt, v);
  }

  // leaves off the trees, steam off the food stalls, rings on the water (short-lived bits from fx-core.js)
  function ambient(s, st, dms, v) {
    st.leafT += dms; st.gustT -= dms;
    var gust = st.gustT <= 0;
    if (GFX.p.leaves && (gust || st.leafT > 320 / GFX.p.leaves)) {
      st.leafT = 0;
      var near = [];
      for (var i = 0; i < st.trees.length; i++) if (seen(v, st.trees[i].x - 40, st.trees[i].y - 100, 80, 100)) near.push(st.trees[i]);
      if (near.length) {
        var tr = near[(Math.random() * near.length) | 0];
        FX.emit(s, tr.x, tr.y - 56, {
          n: gust ? 9 : 1, tex: "fx_leaf", tint: LEAVES, add: false, spread: [28, 18],
          angle: gust ? [-5, 35] : [15, 70], speed: gust ? [80, 160] : [22, 55], gravity: gust ? 30 : 12, drag: gust ? 0.5 : 0,
          life: [2000, 3400], scale: [1.6, 1.2], alpha: [1, 0], spin: 240, fadeIn: 0.08, depth: tr.y + 40
        });
      }
      if (gust) st.gustT = rand(6000, 11000);
    }
    if (FX.low) return;
    st.steamT += dms;
    if (st.steamT > 420 && st.stalls.length) {
      st.steamT = 0;
      var sl = st.stalls[(Math.random() * st.stalls.length) | 0];
      if (seen(v, sl.x - 20, sl.y - 60, 40, 80)) {
        FX.emit(s, sl.x, sl.y, { n: 1, add: false, tint: 0xffffff, spread: [22, 3], angle: [-100, -80], speed: [16, 28],
          scale: [0.9, 2.4], alpha: [0.45, 0], life: [900, 1500], fadeIn: 0.2, depth: 2.6 });
      }
    }
    st.rippleT += dms;
    var p = st.pool;
    if (p && st.rippleT > 1300) {
      st.rippleT = 0;
      if (seen(v, p.x, p.y, p.w, p.h)) {
        FX.ring(s, p.x + rand(30, p.w - 30), p.y + rand(30, p.h - 30), { tint: 0xdff6ff, from: 0.04, to: rand(0.22, 0.36), ms: 1300, a: 0.4, depth: 1.5 });
      }
    }
  }

  function moveClouds(st, dt, v) {
    for (var i = 0; i < st.clouds.length; i++) {
      var c = st.clouds[i], o = c.o;
      o.x += c.sp * dt; o.y += c.sp * 0.22 * dt;
      if (o.x - c.hw > st.world.w) o.x = -c.hw;
      if (o.y - c.hh > st.world.h) o.y = -c.hh;
      o.visible = seen(v, o.x - c.hw, o.y - c.hh, c.hw * 2, c.hh * 2);
    }
  }

  // now and then a few birds cross the sky, their shadows running over the ground below
  function moveBirds(st, dms, dt, v) {
    var i, flying = false;
    for (i = 0; i < st.birds.length; i++) {
      var b = st.birds[i];
      if (!b.on) continue;
      b.age += dt; b.x += b.vx * dt; b.y += b.vy * dt;
      b.life = Math.max(b.life, 14, (v.w + 400) / Math.abs(b.vx) + 2);      // zoomed out, crossing takes longer
      if (b.age > b.life || (b.vx > 0 ? b.x > v.x2 + 200 : b.x < v.x1 - 200)) {
        b.on = false; b.o.setVisible(false); b.sh.setVisible(false);
        continue;
      }
      flying = true;
      var y = b.y + Math.sin(b.age * 2.2 + b.ph) * 7;
      b.o.setPosition(b.x, y).setTexture(Math.sin(b.age * 13 + b.ph) > 0 ? "lc_bird0" : "lc_bird1").setVisible(true);
      b.sh.setPosition(b.x + 40, y + 170).setVisible(true);
    }
    if (flying) return;
    st.birdT -= dms;
    if (st.birdT > 0) return;
    st.birdT = rand(5000, 11000);
    var dir = Math.random() < 0.5 ? 1 : -1, x0 = dir > 0 ? v.x1 - 30 : v.x2 + 30, y0 = v.y1 + v.h * rand(0.14, 0.5);
    var vx = dir * rand(160, 210), vy = rand(-18, 14);
    for (i = 0; i < st.birds.length; i++) {
      var n = st.birds[i];
      n.on = true; n.age = 0; n.life = 0; n.vx = vx; n.vy = vy;
      n.x = x0 - dir * i * 36; n.y = y0 + (i ? (i % 2 ? 22 : -20) : 0);
    }
  }

  function moveFlies(st, t, dt, v) {
    for (var i = 0; i < st.flies.length; i++) {
      var f = st.flies[i];
      if (f.ax < v.x1 - 200 || f.ax > v.x2 + 200 || f.ay < v.y1 - 200 || f.ay > v.y2 + 200) {
        // a new home near a tree in view, or anywhere in view
        var near = st.trees.filter(function (tr) { return tr.x > v.x1 && tr.x < v.x2 && tr.y > v.y1 && tr.y < v.y2 + 40; });
        var home = near.length && i % 2 === 0 ? near[(Math.random() * near.length) | 0] : null;
        f.ax = home ? home.x + rand(-60, 60) : rand(v.x1 + 60, v.x2 - 60);
        f.ay = home ? home.y + rand(-50, 10) : rand(v.y1 + 90, v.y2 - 60);
        f.a = 0;
      }
      f.a = Math.min(1, f.a + dt * 0.8);
      var x = f.ax + Math.sin(t * 0.7 + f.ph) * 64 + Math.sin(t * 1.9 + f.ph2) * 20;
      var y = f.ay + Math.sin(t * 1.1 + f.ph2) * 34 + Math.sin(t * 4.3 + f.ph) * 6;
      f.o.setPosition(x, y).setDepth(y + 40).setAlpha(f.a);
      f.o.scaleX = 2 * (0.25 + 0.75 * Math.abs(Math.sin(t * 13 + f.ph)));
    }
  }

  // golden specks in the air: they live in map space and come back in on the other side of the view
  function movePollen(st, t, dt, v) {
    for (var i = 0; i < st.pollen.length; i++) {
      var p = st.pollen[i];
      p.x = v.x1 + wrap(p.x + (p.vx + Math.sin(t * 0.9 + p.ph) * 8) * dt - v.x1, v.w);
      p.y = v.y1 + wrap(p.y + p.vy * dt - v.y1, v.h);
      p.o.setPosition(p.x, p.y).setAlpha(0.28 + 0.3 * Math.sin(t * 1.5 + p.ph));
    }
  }

  /* ---------------- hook into the campus ---------------- */
  var create = CampusScene.prototype.create;
  CampusScene.prototype.create = function () {
    var r = create.apply(this, arguments);
    if (!GFX.p.looks) return r;        // POTATO: the plain map, no lights, shadows or life
    build(this);
    step(this, this.__look, 0);        // already in place while the screen fades in
    return r;
  };

  var update = CampusScene.prototype.update;
  CampusScene.prototype.update = function (time, delta) {
    var r = update.apply(this, arguments);
    if (this.__look && this.player) step(this, this.__look, delta);
    return r;
  };
})();
