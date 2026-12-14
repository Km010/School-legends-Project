// look-title.js - the title screen as a film opening: a dawn sky behind the school, slow light rays,
// stars, drifting motes, a breathing logo glow and a soft entrance. Decoration only: everything sits
// behind the menus, and the game's own title code (scene-title.js) is left as it is.
//
// Layers:  -10 the game's own background   -9 sky   -8.6 stars   -8.4 shooting star   -8 rays
//          -7 school skyline   -5 the game's chalk doodles   -4 motes   -1.5 vignette   -1 floor light
//          0 cast and menu   8 - 9.5 logo glow   10 logo   11 sparkles   20+ menu panels

(function () {
  var HZ = 340;                    // the horizon: just under the cast's feet
  var LOGO = 8.5;                  // logo glow depth

  function filterSmooth(s, key) {  // soft gradients must not turn into blocks in pixel-art mode
    var t = s.textures.get(key);
    if (t && t.setFilter && Phaser.Textures.FilterMode) t.setFilter(Phaser.Textures.FilterMode.LINEAR);
  }

  function bake(s, key, w, h, smooth, draw) {
    if (s.textures.exists(key)) return;
    var cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    draw(cv.getContext("2d"), w, h);
    s.textures.addCanvas(key, cv);
    if (smooth) filterSmooth(s, key);
  }

  // fade to nothing at the left and right edge, so wide phones (wide.js paints the sides) show no seam
  function fadeSides(c, w, h) {
    var g = c.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(0.15, "rgba(0,0,0,1)");
    g.addColorStop(0.85, "rgba(0,0,0,1)"); g.addColorStop(1, "rgba(0,0,0,0)");
    c.globalCompositeOperation = "destination-in";
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = "source-over";
  }

  // half size, shown at x2: top gets deeper, warm light on the horizon, darker ground under it
  function drawSky(c, w, h) {
    var hz = HZ / 2, g;
    g = c.createLinearGradient(0, 0, 0, 120);
    g.addColorStop(0, "rgba(6,5,28,0.45)"); g.addColorStop(1, "rgba(6,5,28,0)");
    c.fillStyle = g; c.fillRect(0, 0, w, 120);

    c.save();
    c.translate(w / 2, hz - 4); c.scale(1, 0.36);
    g = c.createRadialGradient(0, 0, 0, 0, 0, 240);
    g.addColorStop(0, "rgba(255,178,118,0.40)"); g.addColorStop(0.45, "rgba(214,112,150,0.18)");
    g.addColorStop(1, "rgba(120,80,190,0)");
    c.fillStyle = g; c.fillRect(-w / 2, -260, w, 520);
    c.restore();

    g = c.createLinearGradient(0, hz, 0, h);
    g.addColorStop(0, "rgba(6,9,30,0.12)"); g.addColorStop(1, "rgba(6,9,30,0.42)");
    c.fillStyle = g; c.fillRect(0, hz, w, h - hz);
    c.fillStyle = "rgba(255,196,150,0.16)"; c.fillRect(0, hz, w, 1);
    fadeSides(c, w, h);
  }

  // the school at dawn, pixel art: half size, shown at x2, the bottom row is the ground
  function drawSchool(c, w, h) {
    var seed = 29;
    var R = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    var box = function (col, x, y, bw, bh) { c.fillStyle = col; c.fillRect(x, y, bw, bh); };
    var block = function (x, bw, bh) {
      box("#17244c", x, h - bh, bw, bh);
      box("#27376a", x - 2, h - bh - 3, bw + 4, 3);
      for (var wy = h - bh + 6; wy < h - 8; wy += 10) {
        for (var wx = x + 5; wx < x + bw - 6; wx += 9) {
          box(R() < 0.17 ? "#b9925a" : "#213264", wx, wy, 4, 5);
        }
      }
    };
    var tree = function (x, r) {
      box("#111a3a", x - 1, h - r, 3, r);
      c.fillStyle = "#132044"; c.beginPath(); c.arc(x, h - r - 4, r, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#1a2a56"; c.beginPath(); c.arc(x - 2, h - r - 6, r * 0.55, 0, Math.PI * 2); c.fill();
    };

    block(52, 62, 40); block(118, 78, 30);
    block(338, 78, 30); block(420, 62, 40);
    block(204, 126, 40);
    // the middle hall: gable, clock and doors
    c.fillStyle = "#1d2b58"; c.beginPath();
    c.moveTo(230, h - 43); c.lineTo(267, h - 55); c.lineTo(304, h - 43); c.closePath(); c.fill();
    c.fillStyle = "#ffe2a0"; c.beginPath(); c.arc(267, h - 45, 3, 0, Math.PI * 2); c.fill();
    box("#17244c", 267, h - 47, 1, 3); box("#17244c", 267, h - 45, 2, 1);
    box("#8d6f4a", 259, h - 14, 16, 14); box("#17244c", 266, h - 14, 2, 14);
    // flagpole (kept below the subtitle)
    box("#8795c4", 196, h - 58, 1, 58); box("#8a4452", 197, h - 57, 13, 3);
    box("#aab4d8", 197, h - 54, 13, 3); box("#34498c", 197, h - 51, 13, 3);

    [[18, 10], [38, 15], [120, 9], [199, 8], [334, 9], [418, 10], [496, 16], [516, 11]].forEach(function (t) { tree(t[0], t[1]); });
    box("#101938", 0, h - 2, w, 2);
    fadeSides(c, w, h);
  }

  // one beam: narrow at the bottom, wider and fading towards the top, soft at its sides
  function drawRay(c, w, h) {
    var g = c.createLinearGradient(0, h, 0, 0);
    g.addColorStop(0, "rgba(255,255,255,0.3)"); g.addColorStop(0.55, "rgba(255,255,255,0.14)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g;
    for (var i = 0; i < 5; i++) {
      var k = 1 - i * 0.18, top = w / 2 * k, bot = 5 * k;
      c.beginPath();
      c.moveTo(w / 2 - bot, h); c.lineTo(w / 2 - top, 0); c.lineTo(w / 2 + top, 0); c.lineTo(w / 2 + bot, h);
      c.closePath(); c.fill();
    }
  }

  function drawStar(c) {
    c.fillStyle = "rgba(255,255,255,0.45)"; c.fillRect(3, 1, 3, 7); c.fillRect(1, 3, 7, 3);
    c.fillStyle = "#ffffff"; c.fillRect(4, 0, 1, 9); c.fillRect(0, 4, 9, 1); c.fillRect(3, 3, 3, 3);
  }

  function textures(s) {
    FX.tex(s);
    bake(s, "lt_sky", W / 2, H / 2, true, drawSky);
    bake(s, "lt_school", W / 2, 110, false, drawSchool);
    bake(s, "lt_ray", 96, 256, true, drawRay);
    bake(s, "lt_star", 9, 9, false, drawStar);
  }

  /* ---------------- build ---------------- */
  function build(s) {
    var i, ADD = Phaser.BlendModes.ADD;
    textures(s);
    var st = { t: 0, px: 0, boost: 0, mote: 0, shoot: 2500, rays: [], stars: [], halos: [], pools: [], menuFx: false };

    s.add.image(400, 0, "lt_sky").setOrigin(0.5, 0).setScale(2).setDepth(-9);
    st.glow = FX.glow(s, 400, HZ - 6, { tint: 0xff9a6a, sx: 5.2, sy: 1.1, a: 0.07, depth: -8.8 });

    // stars in the upper sky, a few of them with four points
    var nStars = FX.low ? 18 : 42;
    for (i = 0; i < nStars; i++) {
      var big = i % 7 === 0;
      var star = s.add.image(Phaser.Math.Between(50 - DX, 750 + DX), Phaser.Math.Between(28, 236), big ? "lt_star" : "fx_px")
        .setScale(big ? 1 : 0.5).setTint(i % 3 ? 0xdbe7ff : 0xffe8b0).setDepth(-8.6).setAlpha(0.3);
      st.stars.push({ o: star, x: star.x, p: Math.random() * 6.28, v: 0.001 + Math.random() * 0.0022, a: big ? 0.6 : 0.45 });
    }

    // light rising from behind the school
    var angles = FX.low ? [-52, -18, 20, 54] : [-60, -38, -15, 13, 36, 59];
    angles.forEach(function (a, k) {
      var ray = s.add.image(400, HZ, "lt_ray").setOrigin(0.5, 1).setScale(k % 2 ? 0.8 : 1.15, 1.8)
        .setAngle(a).setTint(0xffdcae).setBlendMode(ADD).setAlpha(0).setDepth(-8);
      st.rays.push({ o: ray, a: a, p: k * 1.7, k: k });
    });

    st.school = s.add.image(400, HZ, "lt_school").setOrigin(0.5, 1).setScale(2).setDepth(-7);

    // a soft light on the floor under every friend
    s.cast.forEach(function (c) {
      st.pools.push(FX.glow(s, c.x, 336, { tint: 0xffd29a, sx: 0.85, sy: 0.18, a: 0.09, depth: -1 }));
    });

    // darker corners (left out on extra wide screens, where it would stop short of the edges)
    st.vig = s.add.image(400, H / 2, "vw_vig").setDisplaySize(W, H).setDepth(-1.5).setAlpha(0.8);

    // the logo breathes: one glow behind each word and behind the two bolts
    [[400, 86, 0xffc84a, 4.6, 1.15, 0.12], [400, 158, 0xff7a45, 5.2, 1.15, 0.12],
     [110, 118, 0xffe36a, 0.9, 0.9, 0.14], [690, 118, 0xffe36a, 0.9, 0.9, 0.14]].forEach(function (d, k) {
      st.halos.push({ o: FX.glow(s, d[0], d[1], { tint: d[2], sx: d[3], sy: d[4], a: 0, depth: LOGO }), a: d[5], p: k * 1.3 });
    });

    // motes that are already in the air when the screen opens
    FX.emit(s, 400, 390, { n: 22, spread: [480, 180], angle: [-105, -75], speed: [6, 18], life: [2000, 6000],
      scale: [0.35, 0.1], alpha: [0.45, 0], fadeIn: 0.2, tint: [0xffd890, 0xfff2cc, 0x9ec5ff], depth: -4 });

    return st;
  }

  function mote(s) {
    FX.emit(s, Phaser.Math.Between(60 - DX, 740 + DX), Phaser.Math.Between(250, 580), {
      n: 1, angle: [-105, -75], speed: [10, 28], life: [3500, 6500], scale: [0.38, 0.08], alpha: [0.5, 0],
      fadeIn: 0.25, tint: [0xffd890, 0xfff2cc, 0x9ec5ff], depth: -4 });
  }

  function shootingStar(s) {
    var x = Phaser.Math.Between(60 - DX, 520), y = Phaser.Math.Between(26, 120);
    var im = s.add.image(x, y, "fx_spark").setScale(2.6, 0.8).setAngle(22).setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0).setDepth(-8.4);
    s.tweens.add({ targets: im, x: x + 270, y: y + 109, duration: 750, ease: "Quad.easeIn",
      onComplete: function () { im.destroy(); } });
    s.tweens.add({ targets: im, alpha: 0.75, duration: 360, yoyo: true });   // over before the star is destroyed
  }

  /* ---------------- every frame ---------------- */
  function tick(s, st, dt) {
    var i, o, t = st.t += dt;

    // gentle parallax: the far things lean away from the pointer
    var p = s.input.activePointer, want = 0;
    if (!FX.low && p && (p.x || p.y)) {
      var vw = typeof WIDE !== "undefined" ? WIDE.vw : W;
      want = Math.max(-1, Math.min(1, p.x / vw * 2 - 1));
    }
    st.px += (want - st.px) * Math.min(1, dt / 420);
    st.school.x = 400 - st.px * 7;
    st.vig.visible = !(typeof WIDE !== "undefined" && WIDE.ox > 0);

    var rise = Math.min(1, t / 1600);
    for (i = 0; i < st.rays.length; i++) {
      o = st.rays[i];
      o.o.x = 400 - st.px * 4;
      o.o.angle = o.a + Math.sin(t * 0.00022 + o.p) * 4;
      o.o.setAlpha(rise * (0.043 + 0.017 * Math.sin(t * 0.0007 + o.p * 2)));
    }
    st.glow.setAlpha(0.07 + 0.025 * Math.sin(t * 0.00085));

    for (i = 0; i < st.stars.length; i++) {
      o = st.stars[i];
      o.o.x = o.x - st.px * 2;
      o.o.setAlpha(o.a * (0.6 + 0.4 * Math.sin(t * o.v + o.p)));
    }

    st.boost = Math.max(0, st.boost - dt / 380);
    var lit = Math.max(0, Math.min(1, (t - 500) / 1600));      // the glow comes up as the letters land
    for (i = 0; i < st.halos.length; i++) {
      o = st.halos[i];
      o.o.setAlpha(lit * (o.a + 0.04 * Math.sin(t * 0.0019 + o.p) + 0.09 * st.boost));
    }

    st.mote += dt;
    var every = FX.low ? 600 : 240;
    if (st.mote >= every) { st.mote -= every; mote(s); }

    if (!FX.low) {
      st.shoot -= dt;
      if (st.shoot <= 0) { st.shoot = Phaser.Math.Between(5000, 9000); shootingStar(s); }
    }
  }

  /* ---------------- the entrance ---------------- */
  function entrance(s) {
    // film bars that open (not on extra wide screens: they would stop short of the edges; and not when
    // there is a warning at the bottom of the screen, such as "saving is blocked": the bar would hide it)
    if (!(typeof WIDE !== "undefined" && WIDE.ox > 0) && !(s.notice && s.notice.text)) {
      [[0, 0, -44], [H, 1, H + 44]].forEach(function (d) {
        var bar = s.add.rectangle(400, d[0], W, 44, 0x05070f, 1).setOrigin(0.5, d[1]).setDepth(60);
        s.tweens.add({ targets: bar, y: d[2], duration: 750, delay: 350, ease: "Cubic.easeInOut",
          onComplete: function () { bar.destroy(); } });
      });
    }

    // the friends and their shadows appear one after another (alpha only: their own tweens keep running)
    var shadows = s.children.list.filter(function (o) { return o.type === "Ellipse" && o.y === 336; });
    s.cast.forEach(function (img, i) {
      var group = [img];
      if (shadows[i]) group.push(shadows[i]);
      group.forEach(function (o) { o.setAlpha(0.01); });
      s.tweens.add({ targets: group, alpha: 1, duration: 420, delay: 550 + i * 120, ease: "Sine.easeOut" });
      s.time.delayedCall(600 + i * 120, function () {
        if (s.state === "main") FX.flash(s, img.x, 300, { tint: 0xffe2b0, from: 0.4, to: 1.1, ms: 480, a: 0.3, depth: -1 });
      });
    });

    // the subtitle, with a thin golden line on each side
    var sub = s.children.list.filter(function (o) { return o.type === "Text" && o.x === 400 && o.y === 212; })[0];
    if (sub) {
      var half = sub.width / 2 + 10;
      var lines = [-1, 1].map(function (side) {
        return s.add.image(400 + side * half, 212, "fx_spark").setOrigin(side < 0 ? 1 : 0, 0.5).setFlipX(side > 0)
          .setScale(3, 0.75).setTint(0xffd866).setAlpha(0).setDepth(LOGO);
      });
      sub.setAlpha(0.01);
      s.tweens.add({ targets: sub, alpha: 1, duration: 600, delay: 1500 });
      s.tweens.add({ targets: lines, alpha: 0.8, duration: 700, delay: 1700 });
    }

    // the logo has landed: a flare, a lens streak and a few sparkles
    s.time.delayedCall(2150, function () {
      if (!s.__lt) return;
      s.__lt.boost = 1;
      var streak = FX.glow(s, 400, 122, { tint: 0xfff0c0, sx: 0.6, sy: 0.09, a: 0.75, depth: 9.5 });
      s.tweens.add({ targets: streak, scaleX: 8, alpha: 0, duration: 750, ease: "Cubic.easeOut",
        onComplete: function () { streak.destroy(); } });
      FX.flash(s, 400, 120, { tint: 0xffd27a, from: 1, to: 4.5, ms: 650, a: 0.22, depth: LOGO });
      FX.emit(s, 400, 120, { n: 18, tex: "lt_star", spread: [220, 66], speed: [8, 40], life: [500, 1100],
        scale: [1.6, 0.3], alpha: [1, 0], spin: 90, tint: [0xffffff, 0xffe9a0], depth: 11 });
      SND.sfx("sparkle");
    });
  }

  // the menu that is about to be thrown away must not keep a tween on its words
  function stopMenuFx(s) {
    var st = s.__lt;
    if (!st || !st.menuFx) return;
    st.menuFx = false;
    if (s.menu) s.tweens.killTweensOf(s.menu.texts);
  }

  /* ---------------- hook into the title screen ---------------- */
  var proto = TitleScene.prototype;

  var oldCreate = proto.create;
  proto.create = function () {
    var s = this;
    s.__lt = null;
    var r = oldCreate.apply(s, arguments);
    if (!GFX.p.looks) return r;           // POTATO: the plain title screen
    var st = s.__lt = build(s);
    s.events.once("shutdown", function () { s.__lt = null; });
    FX.live(s, function (time, delta) { if (s.__lt === st) tick(s, st, delta); });
    entrance(s);
    // the menu fades in row by row (0.01, not 0: an invisible row could not be tapped)
    if (s.menu) {
      st.menuFx = true;
      s.menu.texts.forEach(function (t, i) {
        t.setAlpha(0.01);
        s.tweens.add({ targets: t, alpha: 1, duration: 340, delay: 500 + i * 110, ease: "Sine.easeOut" });
      });
    }
    return r;
  };

  var oldClear = proto.clearScreen;
  proto.clearScreen = function (state) {
    stopMenuFx(this);
    var r = oldClear.apply(this, arguments);
    if (this.__lt) this.__lt.pools.forEach(function (o) { o.visible = state === "main"; });
    return r;
  };

  var oldShine = proto.shine;
  proto.shine = function () {
    var s = this;
    var r = oldShine.apply(s, arguments);
    if (!s.__lt) return r;
    var n = s.letters.length, picks = FX.low ? 2 : 4;
    for (var k = 0; k < picks; k++) {
      (function (i) {
        s.time.delayedCall(i * 75 + 60, function () {       // as the white flash reaches that letter
          var t = s.letters[i];
          if (!s.__lt || !t || !t.active) return;
          FX.emit(s, t.x + Phaser.Math.Between(-24, 24), t.y + Phaser.Math.Between(4, 40), {
            n: 1, tex: "lt_star", speed: [0, 8], life: [420, 700], scale: [2.2, 0.3], alpha: [1, 0], spin: 60, depth: 11 });
        });
      })(Math.floor((k + Math.random()) * n / picks));
    }
    return r;
  };

  var oldZap = proto.zap;
  proto.zap = function () {
    var r = oldZap.apply(this, arguments);
    if (this.__lt) this.__lt.boost = 1;       // the lightning lights up the logo's glow
    return r;
  };
})();
