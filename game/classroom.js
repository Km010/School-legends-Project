// classroom.js - draws the MEP classrooms (rooms 231, 232, 233) in the style of the real rooms:
// light blue walls, a row of windows, a wooden-framed whiteboard, grey lockers, pink school desks,
// white ceiling fans, air conditioners and a projector.
//
//   CLASSROOM.draw(scene, { number: "233", decorated: false })
//   CLASSROOM.desks(scene, [[x, y], ...])
//
// decorated: true  -> posters on the wall (Meiosis, Radiowave, Group 5, the cell-division cork board)
// decorated: false -> bare walls.
// Only room 233 (your classroom) is decorated. Rooms 231 and 232 are bare.

const CLASSROOM = {};

CLASSROOM.draw = function (scene, opt) {
  opt = opt || {};
  var g = scene.add.graphics().setDepth(0);
  var T = function (x, y, str, size, color, extra) {
    return UI.text(scene, x, y, str, size, color, extra).setOrigin(0.5).setDepth(1);
  };

  // ---- back wall ----
  // The room is wall to wall: 40 .. W - 40. Things on the left stay put, the middle ones move by DX,
  // the right-hand ones by DW, and an extra window fills each of the two new stretches of wall.
  var room = W - 80;
  g.fillStyle(0x9fcbe6, 1); g.fillRect(40, 56, room, 100);         // light blue paint
  g.fillStyle(0x86b7d6, 1); g.fillRect(40, 132, room, 24);         // darker lower band
  g.fillStyle(0x8c4a3a, 1); g.fillRect(40, 150, room, 6);          // skirting
  // white ceiling strip with lights, air conditioners and the projector
  g.fillStyle(0xf4f6f8, 1); g.fillRect(40, 56, room, 22);
  g.fillStyle(0xd7dce2, 1); g.fillRect(40, 74, room, 4);
  g.fillStyle(0xfffbe0, 1);
  [100, 330 + DX, 470 + DX, 700 + DW].forEach(function (x) { g.fillRect(x, 60, 26, 5); });
  [[120, 150], [560 + DW, 150]].forEach(function (u) {                  // wall air conditioners
    g.fillStyle(0xe9edf1, 1); g.fillRect(u[0], 58, u[1], 14);
    g.fillStyle(0xb9c1ca, 1);
    for (var s = 0; s < u[1] - 10; s += 10) g.fillRect(u[0] + 6 + s, 64, 6, 2);
  });
  g.fillStyle(0xdfe4ea, 1); g.fillRect(396 + DX, 56, 8, 10);         // projector arm
  g.fillStyle(0xf8fafc, 1); g.fillRect(380 + DX, 64, 40, 10);        // projector
  g.fillStyle(0x6a7380, 1); g.fillRect(388 + DX, 67, 10, 5);
  // ceiling fans
  [250 + DX / 2, 530 + DX * 1.5].forEach(function (x) {
    g.fillStyle(0xdfe4ea, 1); g.fillRect(x - 2, 56, 4, 12);
    g.fillStyle(0xffffff, 1); g.fillEllipse(x, 74, 38, 10);
    g.fillStyle(0xb9c1ca, 1); g.fillEllipse(x, 74, 14, 6);
  });

  // upper window strip
  g.fillStyle(0xf2f4f6, 1); g.fillRect(40, 80, room, 14);
  g.fillStyle(0xbfe3f5, 1);
  for (var w = 44; w < W - 44; w += 60) g.fillRect(w, 82, Math.min(54, W - 44 - w), 10);

  // ---- whiteboard in a wooden frame, cork strip on the left ----
  g.fillStyle(0xa8541b, 1); g.fillRect(252 + DX, 98, 298, 52);
  g.fillStyle(0xc99a5f, 1); g.fillRect(257 + DX, 103, 44, 42);     // cork strip
  g.fillStyle(0xf6f8fb, 1); g.fillRect(305 + DX, 103, 240, 42);    // whiteboard
  g.fillStyle(0xb0b5bf, 1); g.fillRect(305 + DX, 145, 240, 3);     // marker tray
  // speakers
  g.fillStyle(0x23252b, 1); g.fillRect(232 + DX, 100, 16, 24); g.fillRect(556 + DX, 100, 16, 24);
  g.fillStyle(0x3a3d46, 1); g.fillRect(236 + DX, 106, 8, 8); g.fillRect(560 + DX, 106, 8, 8);

  // ---- grey lockers on the left ----
  g.fillStyle(0x2c2f36, 1); g.fillRect(46, 98, 92, 56);
  for (var r = 0; r < 2; r++) {
    for (var c = 0; c < 3; c++) {
      g.fillStyle(0xeceff2, 1); g.fillRect(49 + c * 30, 101 + r * 27, 27, 24);
      g.fillStyle(0x23252b, 1); g.fillRect(70 + c * 30, 108 + r * 27, 3, 8);
    }
  }

  // ---- windows: the pair on the right, plus one more on each side of the whiteboard ----
  [[578 + DW, 4], [248, 3], [585 + DX, 3]].forEach(function (win) {
    g.fillStyle(0xf2f4f6, 1); g.fillRect(win[0], 98, win[1] * 42 + 4, 52);
    for (var k = 0; k < win[1]; k++) CLASSROOM.pane(g, win[0] + 4 + k * 42, 102, 38, 44, k + win[0]);   // the outside (below)
  });

  // ---- floor: big pale tiles ----
  var tile = 40;
  for (var ty = 0; ty < 10; ty++) {
    for (var tx = 0; 40 + tx * tile < W - 40; tx++) {
      g.fillStyle((tx + ty) % 2 ? 0xe6e0d2 : 0xddd6c6, 1);
      g.fillRect(40 + tx * tile, 156 + ty * tile, Math.min(tile, W - 40 - (40 + tx * tile)), tile);
    }
  }
  g.fillStyle(0xffffff, 0.12);
  for (var gx = 40; gx <= W - 40; gx += tile) g.fillRect(gx - 1, 156, 2, 400);
  g.lineStyle(4, 0x2a2118, 1);
  g.strokeRect(40, 56, room, 500);

  // ---- door to the corridor on the left wall (aluminium frame, glass) ----
  g.fillStyle(0x6f7782, 1); g.fillRect(28, 296, 30, 116);
  g.fillStyle(0xdfe6ee, 1); g.fillRect(32, 300, 22, 108);
  g.fillStyle(0xbfe3f5, 1); g.fillRect(36, 306, 14, 40); g.fillRect(36, 352, 14, 44);
  g.fillStyle(0x8a929c, 1); g.fillRect(48, 346, 4, 12);
  T(44, 284, opt.number || "233", 9, "#ffd866");
  var glow = scene.add.rectangle(44, 354, 18, 96, 0xfff2b0, 0.22).setDepth(1);
  scene.tweens.add({ targets: glow, alpha: 0.05, duration: 900, yoyo: true, repeat: -1 });

  // ---- decoration: only the decorated rooms (231, 232) ----
  if (opt.decorated) {
    // cork board covered in pastel science posters (cell division)
    g.fillStyle(0xc99a5f, 1); g.fillRect(146, 98, 92, 52);
    var sheets = [[150, 102, 40, 22, 0xfdf0f4], [194, 102, 40, 22, 0xe7f6e4], [150, 126, 28, 22, 0xfff6d6], [182, 126, 52, 22, 0xe6eefc]];
    sheets.forEach(function (s) {
      g.fillStyle(s[4], 1); g.fillRect(s[0], s[1], s[2], s[3]);
      g.fillStyle(0xd9534f, 0.8); g.fillRect(s[0] + 3, s[1] + 3, 10, 3);
      g.fillStyle(0x4a8f6a, 0.8); g.fillRect(s[0] + 3, s[1] + 9, s[2] - 10, 2);
      g.fillStyle(0x7a66c8, 0.8); g.fillCircle(s[0] + s[2] - 9, s[1] + s[3] - 8, 4);
    });
    // "Group 5" meiosis chart on the wall
    g.fillStyle(0xffffff, 1); g.fillRect(500 + DX, 98, 46, 48);
    g.fillStyle(0xb9c1ca, 1); g.fillRect(503 + DX, 112, 40, 1); g.fillRect(503 + DX, 124, 40, 1); g.fillRect(503 + DX, 136, 40, 1);
    g.fillStyle(0x3a3a4a, 1);
    for (var d = 0; d < 6; d++) g.fillCircle(509 + DX + d * 6, 118, 2);
    var group = T(523 + DX, 104, "GROUP 5", 5, "#2a2a44");
    if (LANG.th) group.setScale(Math.min(1, 42 / group.width));   // the bigger Thai-mode font must still fit the chart
    // hand-painted "RADIOWAVE" poster: blue sky, white clouds, green hill, a red lattice tower with a red sign
    var px = 600 + DW, py = 99, pw = 76, ph = 50;
    g.fillStyle(0xf4f1e8, 1); g.fillRect(px - 2, py - 2, pw + 4, ph + 4);            // paper edge
    g.fillStyle(0x7cc4ee, 1); g.fillRect(px, py, pw, ph);                             // sky
    g.fillStyle(0xa6dcf6, 1); g.fillRect(px, py + 24, pw, 26);                        // lighter sky near the hill
    g.fillStyle(0xffffff, 1);
    g.fillRect(px + 4, py + 20, 14, 4); g.fillRect(px + 8, py + 17, 9, 4);             // cloud
    g.fillRect(px + 56, py + 26, 16, 4); g.fillRect(px + 60, py + 23, 10, 4);          // cloud
    for (var hx = 0; hx < pw; hx++) {                                                 // rounded green hill
      var hh = Math.round(5 + 7 * Math.sin(Math.PI * hx / pw));
      g.fillStyle(0x5eb85e, 1); g.fillRect(px + hx, py + ph - hh, 1, hh);
      g.fillStyle(0x4aa04e, 1); g.fillRect(px + hx, py + ph - 2, 1, 2);
    }
    var cx = px + 38, top = py + 16, base = py + ph - 8;                               // the tower
    g.lineStyle(2, 0xd9342f, 1);
    g.beginPath(); g.moveTo(cx - 10, base); g.lineTo(cx - 1, top); g.moveTo(cx + 10, base); g.lineTo(cx + 1, top); g.strokePath();
    g.lineStyle(1, 0xd9342f, 1);
    g.beginPath();
    [0.25, 0.5, 0.75].forEach(function (f) {                                          // cross braces
      var yy = base - (base - top) * f, half = 10 - 9 * f;
      g.moveTo(cx - half, yy); g.lineTo(cx + half, yy);
    });
    g.moveTo(cx - 10, base); g.lineTo(cx + 5, base - (base - top) * 0.5);            // diagonals
    g.moveTo(cx + 10, base); g.lineTo(cx - 5, base - (base - top) * 0.5);
    g.moveTo(cx - 5, base - (base - top) * 0.5); g.lineTo(cx + 1, top);
    g.moveTo(cx + 5, base - (base - top) * 0.5); g.lineTo(cx - 1, top);
    g.strokePath();
    g.fillStyle(0xd9342f, 1); g.fillRect(cx - 1, top - 5, 2, 6); g.fillCircle(cx, top - 6, 2);   // antenna
    g.fillStyle(0xd9342f, 1); g.fillRect(cx - 28, py + 4, 56, 9);                     // sign
    g.fillStyle(0xffffff, 1); g.fillRect(cx - 28, py + 4, 56, 1); g.fillRect(cx - 28, py + 12, 56, 1);
    var wave = T(cx, py + 8.5, "RADIOWAVE", 6, "#ffffff");
    if (LANG.th) wave.setScale(Math.min(1, 54 / wave.width));     // ...and the red sign
  }
  CLASSROOM.light(scene);          // sunbeams, lamps, fans, dust, vignette (below)
};

// Things on the wall you can read (stand near them and press SPACE). notes = { cork, group5, radio, board }.
CLASSROOM.noteSpots = function (scene, notes) {
  [
    { key: "cork",   x: 192, name: "LOOK AT THE CORK BOARD" },
    { key: "group5", x: 523 + DX, name: "LOOK AT THE GROUP 5 CHART" },
    { key: "radio",  x: 635 + DW, name: "LOOK AT THE RADIOWAVE POSTER" },
    { key: "board",  x: 400 + DX, name: "LOOK AT THE WHITEBOARD" }
  ].forEach(function (s) {
    if (!notes || !notes[s.key]) return;
    scene.interactables.push({ x: s.x, y: 190, name: s.name, top: 150, act: function () { scene.openDialog(notes[s.key]); } });
  });
};

// Desks with a chair pulled out in front of each, and a bag on every third chair.
CLASSROOM.desks = function (scene, spots) {
  spots.forEach(function (p, i) {
    scene.add.ellipse(p[0], p[1] + 4, 74, 12, 0x000000, 0.16).setDepth(p[1] - 1);
    scene.add.image(p[0], p[1], "desk").setOrigin(0.5, 1).setScale(4).setDepth(p[1]);
    scene.add.image(p[0] + 4, p[1] + 26, "chair").setOrigin(0.5, 1).setScale(3).setDepth(p[1] + 26);
    if (i % 3 === 1) scene.add.image(p[0] + 4, p[1] + 14, "bag").setOrigin(0.5, 1).setScale(3).setDepth(p[1] + 27);
    scene.solids.push({ x: p[0] - 36, y: p[1] - 32, w: 72, h: 32 });
  });
};

/* ================================================================== cinematic light for the classrooms */
// A bright morning: the sky and trees outside the windows, sunbeams across the floor, glowing lamps,
// spinning fans, a glint on the whiteboard, floating dust, soft shadows and a vignette.
// (Colours come from CVIEW.pal[2] in scene-view.js, the same golden morning as the corridor.)

CLASSROOM.windows = function () { return [[578 + DW, 4], [248, 3], [585 + DX, 3]]; };

// one window pane showing the outside: sky, far hills, a tree or two, a bit of lawn
CLASSROOM.pane = function (g, x, y, w, h, seed) {
  var P = CVIEW.pal[2], M = CVIEW.mix, n = 6, i;
  for (i = 0; i < n; i++) { g.fillStyle(CVIEW.ramp(P.sky, 0.25 + 0.75 * i / (n - 1)), 1); g.fillRect(x, y + Math.round(i * h * 0.8 / n), w, Math.ceil(h * 0.8 / n) + 1); }
  g.fillStyle(M(P.hill[0], P.haze, 0.3), 1);
  g.fillPoints([{ x: x, y: y + h * 0.7 }, { x: x + w * 0.3, y: y + h * 0.56 }, { x: x + w * 0.6, y: y + h * 0.66 }, { x: x + w, y: y + h * 0.58 }, { x: x + w, y: y + h * 0.8 }, { x: x, y: y + h * 0.8 }], true);
  g.fillStyle(M(P.ground[0], P.haze, 0.2), 1); g.fillRect(x, y + h * 0.8, w, h * 0.2);
  var tx = x + 8 + (seed * 13) % (w - 16), r = 7 + (seed * 5) % 4;
  g.fillStyle(P.leaf[0], 1); g.fillCircle(tx, y + h * 0.8 - r * 0.4, r);
  g.fillStyle(P.leaf[2], 1); g.fillCircle(tx + 2, y + h * 0.8 - r * 0.8, r * 0.55);
  if (seed % 2) { g.fillStyle(0xffffff, 0.9); g.fillRect(x + 4, y + 8, 14, 4); g.fillRect(x + 8, y + 5, 8, 4); }
  g.fillStyle(0xffffff, 0.35); g.fillRect(x + 2, y + 2, 5, h - 4);          // glare on the glass
};

CLASSROOM.light = function (scene) {
  var P = CVIEW.pal[2], ADD = Phaser.BlendModes.ADD, R = CVIEW.rng(233), i, k;
  CVIEW.tex(scene);
  var cr = { shafts: [], motes: [], fanX: [250 + DX / 2, 530 + DX * 1.5], fanG: null, glintG: null, lamps: [], dust: null };
  var room = W - 80;

  // soft shadows: under the ceiling, along the foot of the wall, in the corners
  var ao = scene.add.graphics().setDepth(1.2);
  [0.22, 0.14, 0.08, 0.04].forEach(function (a, j) { ao.fillStyle(0x140a1e, a); ao.fillRect(40, 78 + j * 5, room, 5); });
  [0.22, 0.15, 0.09, 0.05, 0.02].forEach(function (a, j) { ao.fillStyle(0x140a1e, a); ao.fillRect(40, 156 + j * 6, room, 6); });
  [0.18, 0.1, 0.05, 0.02].forEach(function (a, j) {
    ao.fillStyle(0x140a1e, a); ao.fillRect(40 + j * 7, 156, 7, 400); ao.fillRect(W - 40 - (j + 1) * 7, 156, 7, 400);
  });
  [0.02, 0.05, 0.1, 0.16].forEach(function (a, j) { ao.fillStyle(0x140a1e, a); ao.fillRect(40, 536 + j * 5, room, 5); });

  // sunbeams through every pane, falling to the left across the floor, and a warm pool where they land
  CLASSROOM.windows().forEach(function (win, wi) {
    for (var p = 0; p < win[1]; p++) {
      var x = win[0] + 4 + p * 42, w = 38, drop = 330, lean = 190;
      var b = scene.add.graphics().setDepth(1.3).setBlendMode(ADD);
      b.fillStyle(P.light, 0.045);
      b.fillPoints([{ x: x, y: 150 }, { x: x + w, y: 150 }, { x: x + w - lean, y: 150 + drop }, { x: x - lean, y: 150 + drop }], true);
      b.fillStyle(P.light, 0.03);
      b.fillPoints([{ x: x + 6, y: 150 }, { x: x + w - 6, y: 150 }, { x: x + w - 6 - lean, y: 150 + drop }, { x: x + 6 - lean, y: 150 + drop }], true);
      cr.shafts.push({ g: b, ph: R() * 6 });
      scene.add.image(x + w / 2 - lean, 150 + drop, "vw_glow").setBlendMode(ADD).setTint(P.light).setScale(1.5, 0.55).setAlpha(0.1).setDepth(1.3);
    }
  });
  // the lamps
  [100, 330 + DX, 470 + DX, 700 + DW].forEach(function (x, li) {
    var cone = scene.add.graphics().setDepth(1.2).setBlendMode(ADD);
    cone.fillStyle(0xfff2d0, 0.045);
    cone.fillPoints([{ x: x, y: 66 }, { x: x + 26, y: 66 }, { x: x + 64, y: 156 }, { x: x - 38, y: 156 }], true);
    var gl = scene.add.image(x + 13, 68, "vw_glow").setBlendMode(ADD).setTint(0xfff2d0).setScale(1.2, 0.5).setAlpha(0.42).setDepth(1.3);
    cr.lamps.push({ cone: cone, glow: gl, tired: li === 2, ph: R() * 6 });
  });
  cr.fanG = scene.add.graphics().setDepth(1.4);
  cr.glintG = scene.add.graphics().setDepth(1.4).setBlendMode(ADD);
  cr.dust = scene.add.graphics().setDepth(1.35);
  cr.dust.fillStyle(0x0a2a14, 0.06);
  for (i = 0; i < 20; i++) cr.dust.fillEllipse(80 + R() * (W - 160), 190 + R() * 330, 16 + R() * 28, 8 + R() * 14);   // leaf shadows on the floor

  // floating dust
  for (i = 0; i < 24; i++) {
    var d = scene.add.image(60 + R() * (W - 120), 110 + R() * 430, "vw_glow").setBlendMode(ADD).setTint(P.light).setScale(0.04 + R() * 0.06).setAlpha(0.5).setDepth(4100);
    cr.motes.push({ o: d, x: d.x, y: d.y, sp: 2 + R() * 4, ph: R() * 6 });
  }
  // warm colour grade, and darker corners (above the room, below the dialogue and the HUD)
  scene.add.rectangle(W / 2, 300, W, 600, P.grade, P.gradeA).setBlendMode(ADD).setScrollFactor(0).setDepth(4290);
  if (GFX.p.finish) scene.add.image(W / 2, 300, "vw_vig").setDisplaySize(W, 600).setScrollFactor(0).setDepth(4300);

  var bx = 305 + DX;
  var tick = function (time, delta) {
    var s = time / 1000, j;
    for (j = 0; j < cr.shafts.length; j++) cr.shafts[j].g.setAlpha(0.8 + 0.2 * Math.sin(s * 0.7 + cr.shafts[j].ph));
    cr.dust.x = Math.sin(s * 0.8) * 5; cr.dust.setAlpha(0.8 + 0.2 * Math.sin(s * 1.6));
    for (j = 0; j < cr.lamps.length; j++) {
      var l = cr.lamps[j], f = 1;
      if (l.tired) f = (Math.sin(s * 0.45) > 0.93 && Math.sin(s * 23 + l.ph) * Math.sin(s * 7.3) > 0) ? 0.35 : 1;
      l.glow.setAlpha(0.42 * f); l.cone.setAlpha(f);
    }
    var fg = cr.fanG; fg.clear();
    for (j = 0; j < cr.fanX.length; j++) {
      fg.fillStyle(0xffffff, 0.12); fg.fillEllipse(cr.fanX[j], 75, 46, 12);
      for (var b = 0; b < 3; b++) {
        var a = s * 9 + b * 2.094 + j;
        fg.fillStyle(0xffffff, 0.5 + 0.3 * Math.cos(a)); fg.fillEllipse(cr.fanX[j] + Math.sin(a) * 15, 75 + Math.cos(a) * 1.5, 14 + Math.abs(Math.cos(a)) * 6, 5);
      }
    }
    // a glint sliding over the whiteboard every so often
    var gg = cr.glintG; gg.clear();
    var u = ((s * 0.12) % 2.2) - 0.6;
    if (u > -0.1 && u < 1.1) {
      var x0 = bx + u * 240, x1 = x0 + 22, cl = function (v) { return Math.max(bx, Math.min(bx + 240, v)); };
      if (cl(x0) < cl(x1) - 1) { gg.fillStyle(0xffffff, 0.22); gg.fillPoints([{ x: cl(x0 + 12), y: 103 }, { x: cl(x1 + 12), y: 103 }, { x: cl(x1), y: 145 }, { x: cl(x0), y: 145 }], true); }
    }
    for (j = 0; j < cr.motes.length; j++) {
      var m = cr.motes[j], dt = Math.min(delta, 60) / 1000;
      m.y -= m.sp * dt; m.x += Math.sin(s * 0.8 + m.ph) * 4 * dt;
      if (m.y < 100) { m.y = 545; m.x = 60 + Math.random() * (W - 120); }
      m.o.setPosition(m.x, m.y).setAlpha(0.55 * (0.5 + 0.5 * Math.sin(s * 1.6 + m.ph)));
    }
  };
  scene.events.on("update", tick);
  scene.events.once("shutdown", function () { scene.events.off("update", tick); });
};
