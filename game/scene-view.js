// scene-view.js - the cinematic look of every building corridor (Building 2, 6 and 9, every floor).
//   * the view beyond the railing: sky, sun, clouds, hills, a golden chedi, school buildings, trees, lawn, path,
//     a flagpole, tiny students walking, birds. Higher floors look down on it more.
//   * the light inside: sun on the floor, leaf shadows, glowing lamps, soft shadows, floating dust, a vignette.
// Each building has its own time of day: Building 2 = golden morning, 9 = bright noon, 6 = sunset.
// To change colours or the time of day, edit CVIEW.pal below.

const CVIEW = {
  HZ: 494,                                    // the horizon line (screen y)
  pal: {
    2: {   // golden morning
      sky: [0x4d86d6, 0x86b8ec, 0xf5d8b0, 0xffb98a], sun: { x: 0.73, h: 38, r: 18, c: 0xfff4d0, glow: 0xffa850 },
      haze: 0xf6c8a0, hill: [0x8a97c8, 0x6c86b0], ground: [0xa6d878, 0x62b04c], path: 0xe9d3a8,
      leaf: [0x24663a, 0x2f8a46, 0x55b858, 0x9ddc72], wall: 0xf4aaa0, wallShade: 0xc87880, roof: 0xb04050, glass: 0xbfdcf4,
      lit: 0.2, cloud: 0xfff2e2, cloudLow: 0xffc79a, light: 0xffd49a, lightA: 0.10, grade: 0xff9a50, gradeA: 0.05
    },
    9: {   // bright noon
      sky: [0x2f7fe0, 0x5fa6ee, 0xa9d4f8, 0xdcefff], sun: { x: 0.3, h: 62, r: 11, c: 0xffffff, glow: 0xcfe8ff },
      haze: 0xe3f1ff, hill: [0x9bb8d8, 0x7da5c9], ground: [0xb4e07e, 0x6cc04e], path: 0xf0e6cc,
      leaf: [0x1f6e3a, 0x2f9a48, 0x62c85a, 0xb6ee80], wall: 0xf2ada8, wallShade: 0xc98a94, roof: 0xc04e4e, glass: 0xcfe9ff,
      lit: 0.1, cloud: 0xffffff, cloudLow: 0xc4d8ee, light: 0xfff4d6, lightA: 0.09, soft: 0.45, grade: 0xffffff, gradeA: 0.0
    },
    6: {   // sunset
      sky: [0x3a3f8a, 0x8a5aa6, 0xf0846a, 0xffc060], sun: { x: 0.62, h: 4, r: 27, c: 0xffe2a0, glow: 0xff7a3a },
      haze: 0xf59a78, hill: [0x6a4a8a, 0x4f3a72], ground: [0x7fa85a, 0x3f7a40], path: 0xd9b48c,
      leaf: [0x153a30, 0x1f5a3c, 0x3a8a48, 0xe0a050], wall: 0xe08a8a, wallShade: 0x8a4a6a, roof: 0x8a2f4a, glass: 0xffc890,
      lit: 0.55, cloud: 0xffd0a8, cloudLow: 0xd8607a, light: 0xffa860, lightA: 0.13, grade: 0xff7a40, gradeA: 0.08
    }
  },

  mix: function (a, b, t) {
    var ar = a >> 16 & 255, ag = a >> 8 & 255, ab = a & 255, br = b >> 16 & 255, bg = b >> 8 & 255, bb = b & 255;
    return (Math.round(ar + (br - ar) * t) << 16) | (Math.round(ag + (bg - ag) * t) << 8) | Math.round(ab + (bb - ab) * t);
  },
  ramp: function (arr, k) {
    var n = arr.length - 1, f = Math.min(n - 0.0001, Math.max(0, k) * n), i = Math.floor(f);
    return CVIEW.mix(arr[i], arr[i + 1], f - i);
  },
  rng: function (seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0; var t = s;
      t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  },
  // 0 on the lowest floor ... 1 on the top floor
  lvl: function (s) { var n = s.info.data.floors; return n > 1 ? (s.floor - 1) / (n - 1) : 0; },

  init: function (s) {
    s.cv = { P: CVIEW.pal[s.info.no] || CVIEW.pal[2], t: CVIEW.lvl(s), clouds: [], trees: [], birds: [], motes: [], beams: [],
             walkers: [], rays: null, flag: null, flagX: 0, flagY: 0, dapple: null, lamps: [] };
    CVIEW.tex(s);
    return s.cv;
  },

  tex: function (s) {
    var add = function (key, w, h, draw) {
      if (s.textures.exists(key)) return;
      var cv = document.createElement("canvas"); cv.width = w; cv.height = h;
      draw(cv.getContext("2d"), w, h);
      s.textures.addCanvas(key, cv);
    };
    add("vw_glow", 128, 128, function (c, w, h) {
      var g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.25, "rgba(255,255,255,0.55)");
      g.addColorStop(0.6, "rgba(255,255,255,0.12)"); g.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    });
    add("vw_vig", 533, 300, function (c, w, h) {
      var g = c.createRadialGradient(w / 2, h / 2, h * 0.42, w / 2, h / 2, w * 0.62);
      g.addColorStop(0, "rgba(10,6,30,0)"); g.addColorStop(1, "rgba(10,6,30,0.55)");
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    });
  },

  // colours for the extra width on wide phones (wide.js paints it); matches the picture in the middle
  sideKit: function (s) {
    var P = CVIEW.pal[s.info ? s.info.no : 2] || CVIEW.pal[2], hz = CVIEW.HZ, M = CVIEW.mix, sky = [], ground = [], i;
    var n = 16, bh = (hz - 404) / n;
    for (i = 0; i < n; i++) sky.push([Math.round(404 + i * bh), Math.round(404 + (i + 1) * bh) + 1, CVIEW.ramp(P.sky, i / (n - 1))]);
    var gn = 16, gh = (600 - hz) / gn;
    for (i = 0; i < gn; i++) {
      var k = i / (gn - 1);
      ground.push([Math.round(hz + i * gh), Math.round(hz + (i + 1) * gh) + 1, M(M(P.ground[0], P.haze, 0.5 * (1 - k)), M(P.ground[1], 0x000000, 0.15 * k), k)]);
    }
    return { sky: sky, ground: ground, hill: M(P.hill[1], P.haze, 0.2), hz: hz, wall: P.wall, roof: P.roof, glass: P.glass, leaf: P.leaf };
  },

  // a small window onto the outside, for Building 9's open ground floor
  window: function (s, g, x, y, w, h) {
    var P = CVIEW.pal[9], M = CVIEW.mix, i, n = 8;
    for (i = 0; i < n; i++) { g.fillStyle(CVIEW.ramp(P.sky, i / (n - 1)), 1); g.fillRect(x, y + Math.round(i * h / n), w, Math.ceil(h / n) + 1); }
    var base = y + h - 10;
    g.fillStyle(M(P.hill[0], P.haze, 0.3), 1);
    var pts = [{ x: x, y: base }];
    for (i = 0; i <= w; i += 10) pts.push({ x: x + i, y: base - 14 - 9 * Math.sin(i * 0.02) - 5 * Math.sin(i * 0.055) });
    pts.push({ x: x + w, y: base });
    g.fillPoints(pts, true);
    g.fillStyle(M(P.hill[1], P.haze, 0.2), 1);
    pts = [{ x: x, y: base }];
    for (i = 0; i <= w; i += 10) pts.push({ x: x + i, y: base - 6 - 6 * Math.sin(i * 0.03 + 2) });
    pts.push({ x: x + w, y: base });
    g.fillPoints(pts, true);
    g.fillStyle(0xfff8e0, 0.9); g.fillCircle(x + w * 0.3, y + 16, 7);
    var bx = x + 430 + DX, bw = 170;
    g.fillStyle(P.wall, 1); g.fillRect(bx, base - 44, bw, 44);
    g.fillStyle(P.wallShade, 1); g.fillRect(bx, base - 44, 10, 44);
    g.fillStyle(P.roof, 1); g.fillRect(bx - 3, base - 50, bw + 6, 7);
    g.fillStyle(P.glass, 1);
    for (i = 0; i < 6; i++) { g.fillRect(bx + 16 + i * 26, base - 34, 14, 16); }
    g.fillStyle(0xffffff, 0.7);
    for (i = 0; i < 6; i++) { g.fillRect(bx + 17 + i * 26, base - 33, 4, 4); }
    [[x + 64, 24], [x + 174, 18], [x + w - 120, 26], [x + w - 56, 17], [x + w - 8, 22]].forEach(function (t) {
      g.fillStyle(P.leaf[0], 1); g.fillCircle(t[0], base - 2, t[1]);
      g.fillStyle(P.leaf[1], 1); g.fillCircle(t[0] - 3, base - 6, t[1] * 0.75);
      g.fillStyle(P.leaf[2], 1); g.fillCircle(t[0] - 6, base - 9, t[1] * 0.45);
    });
    g.fillStyle(M(P.ground[0], P.haze, 0.2), 1); g.fillRect(x, base - 2, w, 12);
  }
};

/* ================================================================== the view beyond the railing */
CorridorScene.prototype.drawView = function () {
  var self = this, cv = CVIEW.init(this), P = cv.P, t = cv.t, M = CVIEW.mix, hz = CVIEW.HZ, top = 404;
  var R = CVIEW.rng(this.info.no * 31 + this.floor * 7 + 3);
  var dir = P.sun.x > 0.5 ? 1 : -1, sx = W * P.sun.x, sy = hz - P.sun.h;
  var ADD = Phaser.BlendModes.ADD;
  var i, j;

  // ---- sky, sun, rays and clouds
  var sk = this.add.graphics().setDepth(0);
  var n = 16, bh = (hz - top) / n;
  for (i = 0; i < n; i++) { sk.fillStyle(CVIEW.ramp(P.sky, i / (n - 1)), 1); sk.fillRect(0, Math.round(top + i * bh), W, Math.ceil(bh) + 1); }
  sk.fillStyle(P.sun.c, 1); sk.fillCircle(sx, sy, P.sun.r);
  this.add.image(sx, sy, "vw_glow").setBlendMode(ADD).setTint(P.sun.glow).setScale(2.6).setAlpha(0.9).setDepth(0);
  this.add.image(sx, sy, "vw_glow").setBlendMode(ADD).setTint(P.sun.glow).setScale(7).setAlpha(0.32).setDepth(0);
  var rays = this.add.graphics().setDepth(0).setBlendMode(ADD); cv.rays = rays;
  for (i = 0; i < 9; i++) {
    var a = -Math.PI * 0.97 + i * (Math.PI * 0.94 / 8), wd = 0.03 + (i % 3) * 0.015;
    rays.fillStyle(P.sun.glow, 0.05 + (i % 3) * 0.02);
    rays.fillTriangle(sx, sy, sx + Math.cos(a - wd) * 900, sy + Math.sin(a - wd) * 900, sx + Math.cos(a + wd) * 900, sy + Math.sin(a + wd) * 900);
  }
  function cloud(x, y, w, h, sp) {
    var c = self.add.graphics().setDepth(0).setPosition(x, y);
    c.fillStyle(P.cloudLow, 1); c.fillEllipse(0, h * 0.22, w, h * 0.5);
    c.fillStyle(P.cloud, 1);
    for (var k = 0; k < 4; k++) c.fillEllipse(-w * 0.3 + k * w * 0.2, -h * 0.1 - (k % 2 ? h * 0.2 : 0), w * 0.36, h * (0.62 - (k % 2) * 0.1));
    c.fillStyle(P.cloudLow, 0.45); c.fillEllipse(0, h * 0.3, w * 0.8, h * 0.2);
    cv.clouds.push({ g: c, sp: sp, w: w });
  }
  cloud(120, 440, 150, 26, 4); cloud(470, 450, 110, 20, 7); cloud(830, 436, 170, 28, 3); cloud(1010, 456, 90, 16, 6);

  // ---- land: hills, a golden chedi, far buildings, lawn, path
  var g = this.add.graphics().setDepth(0);
  function ridge(base, amp, col, ph, f1, f2) {
    var pts = [{ x: 0, y: hz + 2 }];
    for (var x = 0; x <= W + 14; x += 14) pts.push({ x: x, y: base - amp * (0.55 + 0.3 * Math.sin(x * f1 + ph) + 0.15 * Math.sin(x * f2 + ph * 2)) });
    pts.push({ x: W + 14, y: hz + 2 });
    g.fillStyle(col, 1); g.fillPoints(pts, true);
  }
  ridge(hz - 4, 40 * (1 - 0.4 * t), M(P.hill[0], P.haze, 0.35), 0.8, 0.011, 0.027);
  ridge(hz - 1, 24 * (1 - 0.4 * t), M(P.hill[1], P.haze, 0.18), 3.1, 0.017, 0.043);
  // a golden chedi on the skyline
  var cx = W * (P.sun.x > 0.5 ? 0.2 : 0.78), cb = hz - 2, gold = M(0xf0c860, P.haze, 0.25), goldD = M(0xc89a3c, P.haze, 0.3);
  g.fillStyle(goldD, 1); g.fillRect(cx - 9, cb - 6, 18, 6); g.fillRect(cx - 7, cb - 11, 14, 5);
  g.fillStyle(gold, 1); g.fillTriangle(cx - 6, cb - 11, cx + 6, cb - 11, cx, cb - 34); g.fillRect(cx - 5, cb - 16, 10, 5);
  g.fillStyle(0xffffff, 0.55); g.fillRect(cx + dir * 2 - 1, cb - 26, 1, 12);
  // far buildings in the haze
  var fx = 0;
  while (fx < W) {
    var fw = 22 + Math.floor(R() * 26), fh = 6 + Math.floor(R() * 12);
    g.fillStyle(M(P.hill[1], P.haze, 0.45), 1); g.fillRect(fx, hz - fh + 1, fw, fh);
    g.fillStyle(M(P.glass, P.haze, 0.3), 0.7);
    for (j = 0; j < fw - 6; j += 7) g.fillRect(fx + 3 + j, hz - fh + 3, 3, 2);
    fx += fw + 4 + Math.floor(R() * 14);
  }
  // the lawn, fading into haze far away
  var gn = 22, gh = (600 - hz) / gn;
  for (i = 0; i < gn; i++) {
    var k = i / (gn - 1);
    g.fillStyle(M(M(P.ground[0], P.haze, 0.5 * (1 - k)), M(P.ground[1], 0x000000, 0.15 * k), k), 1);
    g.fillRect(0, Math.round(hz + i * gh), W, Math.ceil(gh) + 1);
  }
  var vx = W * 0.58;
  for (j = -16; j <= 16; j++) {                                       // mowing stripes, in perspective
    if (j % 2) continue;
    g.fillStyle(0x0a3014, 0.07);
    g.fillPoints([{ x: vx + j * 3, y: hz }, { x: vx + j * 3 + 2, y: hz }, { x: vx + j * 78 + 60, y: 600 }, { x: vx + j * 78, y: 600 }], true);
  }
  // a path of paving from far away to the front
  var pfx = W * 0.66, pnx = W * 0.3;
  g.fillStyle(P.path, 1);
  g.fillPoints([{ x: pfx - 3, y: hz }, { x: pfx + 3, y: hz }, { x: pnx + 100, y: 600 }, { x: pnx - 100, y: 600 }], true);
  g.fillStyle(0xffffff, 0.25);
  g.fillPoints([{ x: pfx - 3, y: hz }, { x: pfx, y: hz }, { x: pnx + 4, y: 600 }, { x: pnx - 100, y: 600 }], true);
  g.lineStyle(2, M(P.path, 0x6a5a3a, 0.35), 1);
  g.lineBetween(pfx - 3, hz, pnx - 100, 600); g.lineBetween(pfx + 3, hz, pnx + 100, 600);
  function pathAt(u, off) { return { x: pfx + (pnx - pfx) * u + off * (3 + 97 * u) / 100 * 1, y: hz + (600 - hz) * u }; }
  cv.pathAt = pathAt;

  // school buildings: lit from the side the sun is on, seen from higher up on higher floors
  var bBase = hz + 14 + 26 * t, roofH = 5 + 11 * t;
  function bldg(x, w, h, base, hk) {
    var wall = M(P.wall, P.haze, hk), shade = M(P.wallShade, P.haze, hk), roof = M(P.roof, P.haze, hk);
    g.fillStyle(0x0a2a14, 0.22); g.fillEllipse(x + w / 2 - dir * w * 0.3, base + 3, w * 1.2, 9);
    g.fillStyle(wall, 1); g.fillRect(x, base - h, w, h);
    g.fillStyle(shade, 1); g.fillRect(dir > 0 ? x : x + w - 9, base - h, 9, h);
    g.fillStyle(M(wall, 0xffffff, 0.45), 1); g.fillRect(dir > 0 ? x + w - 2 : x, base - h, 2, h);
    g.fillStyle(M(shade, 0x000000, 0.3), 1); g.fillRect(x, base - 5, w, 5);
    g.fillStyle(M(roof, 0xffffff, 0.3), 1);
    g.fillPoints([{ x: x - 4, y: base - h }, { x: x + w + 4, y: base - h }, { x: x + w, y: base - h - roofH }, { x: x, y: base - h - roofH }], true);
    g.fillStyle(roof, 1); g.fillRect(x - 4, base - h, w + 8, 5);
    var cols = Math.floor((w - 10) / 19), rows = Math.max(1, Math.floor((h - 14) / 17));
    for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
      var wx = x + 8 + c * 19, wy = base - h + 10 + r * 17, on = R() < P.lit;
      g.fillStyle(M(0x2a2a40, wall, 0.4), 1); g.fillRect(wx - 1, wy - 1, 13, 12);
      g.fillStyle(on ? M(0xffe9a0, P.haze, hk * 0.5) : M(P.glass, P.haze, hk * 0.6), 1); g.fillRect(wx, wy, 11, 10);
      g.fillStyle(0xffffff, on ? 0.2 : 0.55); g.fillRect(wx + (dir > 0 ? 1 : 6), wy + 1, 4, 3);
    }
  }
  bldg(300 + DX, 118, 54 - 8 * t, bBase - 8, 0.28);
  bldg(560, 134, 56 - 10 * t, bBase - 4, 0.24);
  bldg(40, 142, 62 - 10 * t, bBase, 0.1);
  bldg(560 + DW + 40, 176, 66 - 12 * t, bBase + 2, 0.06);

  // a flagpole with the national flag
  var fpx = 330, fpb = hz + 34 + 30 * t, fph = 74 * (1 - 0.3 * t);
  g.fillStyle(0x0a2a14, 0.25); g.fillEllipse(fpx - dir * 8, fpb + 2, 26, 6);
  g.fillStyle(0xd9dde4, 1); g.fillRect(fpx - 1, fpb - fph, 2, fph);
  g.fillStyle(0xf0c860, 1); g.fillCircle(fpx, fpb - fph - 1, 2.5);
  g.fillStyle(0x8a8f99, 1); g.fillRect(fpx - 5, fpb - 3, 10, 3);
  cv.flag = this.add.graphics().setDepth(0); cv.flagX = fpx + 1; cv.flagY = fpb - fph + 2;

  // lamp posts along the path
  [0.3, 0.52, 0.8].forEach(function (u) {
    var p = pathAt(u, -125), hh = 12 + 30 * u;
    g.fillStyle(0x3a3a48, 1); g.fillRect(p.x - 1, p.y - hh, 2, hh);
    g.fillStyle(0xfff0c0, 1); g.fillRect(p.x - 3, p.y - hh - 3, 6, 4);
    self.add.image(p.x, p.y - hh - 1, "vw_glow").setBlendMode(ADD).setTint(0xffe6a0).setScale(0.35 + 0.35 * u).setAlpha(0.45).setDepth(0);
  });

  // ---- trees (they sway a little)
  function tree(x, base, r, hk) {
    g.fillStyle(0x0a2a14, 0.3); g.fillEllipse(x - dir * r * 0.9, base + 3, r * 2.1, r * 0.5);
    var c = self.add.graphics().setDepth(0).setPosition(x, base);
    var trunkH = Math.max(3, r * 0.7 * (1 - t)), cy = -trunkH - r * 0.8;
    c.fillStyle(M(0x4b3a3a, P.haze, hk), 1); c.fillRect(-r * 0.09, -trunkH, r * 0.18, trunkH);
    c.fillStyle(M(P.leaf[0], P.haze, hk), 1); c.fillCircle(0, cy, r);
    c.fillStyle(M(P.leaf[1], P.haze, hk), 1); c.fillCircle(dir * r * 0.14, cy - r * 0.1, r * 0.82);
    c.fillStyle(M(P.leaf[2], P.haze, hk), 1); c.fillCircle(dir * r * 0.3, cy - r * 0.26, r * 0.52);
    c.fillStyle(M(P.leaf[3], P.haze, hk), 1);
    for (var q = 0; q < 7; q++) c.fillRect(dir * r * 0.3 + (R() - 0.5) * r * 0.7, cy - r * 0.26 + (R() - 0.5) * r * 0.6, 3, 3);
    cv.trees.push({ g: c, ph: R() * 6.28, amp: 0.008 + 0.012 * (r / 40) });
  }
  var tb = hz + 16 + 36 * t;
  tree(222, tb - 4, 22, 0.2); tree(640, tb - 10, 16, 0.3); tree(470 + DX, tb + 2, 20, 0.14);
  tree(760 + DW, tb, 24, 0.1); tree(W - 140, tb + 8, 20, 0.08); tree(176, tb + 12, 20, 0.08);
  tree(18, tb + 40 + 14 * t, 40, 0); tree(W - 20, tb + 44 + 14 * t, 44, 0);

  // ---- tiny students walking on the path
  var skin = [0xe8b890, 0xc88a60, 0xf0c8a0];
  for (i = 0; i < 4; i++) cv.walkers.push({ u: 0.12 + i * 0.22, sp: (i % 2 ? -1 : 1) * (0.012 + R() * 0.01), off: (R() - 0.5) * 120, skin: skin[i % 3], ph: R() * 6 });
  cv.walk = this.add.graphics().setDepth(0);
  // the nearest hedge and flowers along the bottom
  var fg = this.add.graphics().setDepth(0);
  fg.fillStyle(M(P.leaf[0], 0x000000, 0.15), 1);
  for (var hx = 0; hx < W + 20; hx += 18) fg.fillCircle(hx, 598, 12 + (hx / 18 % 3) * 2);
  fg.fillStyle(P.leaf[1], 1);
  for (var hx2 = 6; hx2 < W; hx2 += 18) fg.fillCircle(hx2, 600, 9);
  for (i = 0; i < 40; i++) {
    fg.fillStyle([0xffffff, 0xffe066, 0xff8aa8, 0xffa04a][i % 4], 1);
    fg.fillRect(Math.floor(R() * W), 584 + Math.floor(R() * 14), 3, 3);
  }
  // soft light bleeding over the horizon, and the shadow the building throws down on the view
  this.add.image(sx, sy, "vw_glow").setBlendMode(ADD).setTint(P.sun.glow).setScale(4, 1.4).setAlpha(0.28).setDepth(0);
  var sh = this.add.graphics().setDepth(0);
  [0.42, 0.3, 0.2, 0.12, 0.06].forEach(function (a, k) { sh.fillStyle(0x1a1030, a); sh.fillRect(0, 422 + k * 5, W, 5); });
  sh.fillStyle(0x1a1030, 0.28); sh.fillRect(0, 560, W, 40);       // darker at the bottom, so the hints stay easy to read
  sh.fillStyle(0x1a1030, 0.12); sh.fillRect(0, 540, W, 20);
  // birds
  cv.birdG = this.add.graphics().setDepth(0);
  for (i = 0; i < 5; i++) cv.birds.push({ x: R() * W, y: 432 + R() * 40, sp: 16 + R() * 20, ph: R() * 6, sc: 0.8 + R() * 0.5 });
  // pollen drifting in the sun
  for (i = 0; i < 14; i++) {
    var m = this.add.image(R() * W, 430 + R() * 160, "vw_glow").setBlendMode(ADD).setTint(P.sun.glow).setScale(0.05 + R() * 0.07).setAlpha(0.5).setDepth(0);
    cv.motes.push({ o: m, x: m.x, y: m.y, sp: 3 + R() * 6, ph: R() * 6, y0: 430, y1: 598, a: 0.5 });
  }
  // the sky, the land, the hedge and the shade never change: paint each once instead of on every frame
  // (each picture is only as big as what it holds: a see-through full screen picture costs more than it saves)
  GFX.bake(this, sk, { x: 0, y: top - 2, w: W + 20, h: hz - top + 6 + P.sun.r });
  GFX.bake(this, g, { x: 0, y: hz - 130, w: W + 20, h: 600 - hz + 130 });
  GFX.bake(this, fg, { x: -20, y: 570, w: W + 60, h: 30 });
};

/* ================================================================== the light inside the corridor */
// o: { y0, y1 } the floor area; lamps: draw the tube lights; the picture is made by drawView() / CVIEW.init()
CorridorScene.prototype.drawLight = function (o) {
  o = o || {};
  var self = this, cv = this.cv || CVIEW.init(this), P = cv.P, R = CVIEW.rng(this.info.no * 17 + this.floor * 5 + 1);
  var y0 = o.y0 || 158, y1 = o.y1 || 396, ADD = Phaser.BlendModes.ADD, i, k0 = P.soft || 1;   // soft: white floors need less light

  // soft shadows: under the beam, where the wall meets the floor, along the railing
  var ao = this.add.graphics().setDepth(1.2);
  [0.2, 0.13, 0.08, 0.04].forEach(function (a, k) { ao.fillStyle(0x140a1e, a); ao.fillRect(40, 78 + k * 5, W - 80, 5); });
  [0.2, 0.14, 0.09, 0.05, 0.02].forEach(function (a, k) { ao.fillStyle(0x140a1e, a); ao.fillRect(40, y0 - 2 + k * 5, W - 80, 5); });
  [0.02, 0.05, 0.09, 0.14, 0.2].forEach(function (a, k) { ao.fillStyle(0x140a1e, a); ao.fillRect(40, y1 - 26 + k * 5, W - 80, 5); });

  // sunlight lying on the floor in long slanting stripes, and leaf shadows moving in it
  var span = y1 - y0, lean = 0.55 * span * (P.sun.x > 0.5 ? 1 : -1);
  for (i = 0; i < 7; i++) {
    var bx = 40 + i * (W - 60) / 6.4, bw = 54 + (i % 3) * 18, b = this.add.graphics().setDepth(1.3).setBlendMode(ADD);
    b.fillStyle(P.light, P.lightA * k0);
    b.fillPoints([{ x: bx, y: y1 }, { x: bx + bw, y: y1 }, { x: bx + bw - lean, y: y0 }, { x: bx - lean, y: y0 }], true);
    b.fillStyle(P.light, P.lightA * 0.6 * k0);
    b.fillPoints([{ x: bx + 10, y: y1 }, { x: bx + bw - 10, y: y1 }, { x: bx + bw - 10 - lean, y: y0 }, { x: bx + 10 - lean, y: y0 }], true);
    cv.beams.push({ g: b, ph: R() * 6, a: 1 });
  }
  var dp = this.add.graphics().setDepth(1.35); cv.dapple = dp;
  dp.fillStyle(0x0a2a14, 0.07);
  for (i = 0; i < 42; i++) dp.fillEllipse(60 + R() * (W - 120), y0 + 10 + R() * (span - 20), 14 + R() * 26, 8 + R() * 14);
  this.add.image(W / 2, y1 - 2, "vw_glow").setBlendMode(ADD).setTint(P.light).setScale(14, 0.8).setAlpha(0.2 * k0).setDepth(1.3);
  // a bright edge on the ledge where the sun hits it
  var rim = this.add.graphics().setDepth(1.4).setBlendMode(ADD);
  rim.fillStyle(P.light, 0.5 * k0); rim.fillRect(34, 390, W - 68, 2);

  // the tube lights glow, and one of them is a little tired
  if (o.lamps !== false) {
    for (i = 0; i < 5; i++) {
      var lx = this.doorX(i) + this.doorGap / 2;
      var cone = this.add.graphics().setDepth(1.2).setBlendMode(ADD);
      cone.fillStyle(0xfff2d0, 0.05);
      cone.fillPoints([{ x: lx - 28, y: 66 }, { x: lx + 28, y: 66 }, { x: lx + 66, y: 152 }, { x: lx - 66, y: 152 }], true);
      var gl = this.add.image(lx, 68, "vw_glow").setBlendMode(ADD).setTint(0xfff2d0).setScale(1.3, 0.55).setAlpha(0.42).setDepth(1.3);
      cv.lamps.push({ cone: cone, glow: gl, tired: i === 3, ph: R() * 6 });
    }
  }

  // dust floating in the light (above the characters, very faint)
  for (i = 0; i < 18; i++) {
    var d = this.add.image(60 + R() * (W - 120), y0 + R() * span, "vw_glow").setBlendMode(ADD).setTint(P.light).setScale(0.04 + R() * 0.06).setAlpha(0.5).setDepth(4100);
    cv.motes.push({ o: d, x: d.x, y: d.y, sp: 2 + R() * 4, ph: R() * 6, y0: y0, y1: y1, a: 0.55 });
  }
  // warm colour on everything, and darker corners (above the world, below the dialogue and the HUD)
  if (GFX.p.finish && P.gradeA > 0) this.add.rectangle(W / 2, 300, W, 600, P.grade, P.gradeA).setBlendMode(ADD).setScrollFactor(0).setDepth(4290);
  if (GFX.p.finish) this.add.image(W / 2, 300, "vw_vig").setDisplaySize(W, 600).setScrollFactor(0).setDepth(4300);
};

/* ================================================================== things that move */
CorridorScene.prototype.update = function (time, delta) {
  MapScene.prototype.update.call(this, time, delta);
  var cv = this.cv;
  if (!cv) return;
  var s = time / 1000, dt = Math.min(delta, 60) / 1000, i, P = cv.P, hz = CVIEW.HZ;
  for (i = 0; i < cv.clouds.length; i++) {
    var c = cv.clouds[i]; c.g.x += c.sp * dt;
    if (c.g.x - c.w / 2 > W + 20) c.g.x = -c.w / 2 - 20;
  }
  for (i = 0; i < cv.trees.length; i++) { var tr = cv.trees[i]; tr.g.rotation = Math.sin(s * 1.3 + tr.ph) * tr.amp; }
  if (cv.rays) cv.rays.setAlpha(0.75 + 0.25 * Math.sin(s * 0.6));
  for (i = 0; i < cv.beams.length; i++) { var b = cv.beams[i]; b.g.setAlpha(0.78 + 0.22 * Math.sin(s * 0.7 + b.ph)); }
  if (cv.dapple) { cv.dapple.x = Math.sin(s * 0.9) * 5; cv.dapple.setAlpha(0.8 + 0.2 * Math.sin(s * 1.7)); }
  for (i = 0; i < cv.lamps.length; i++) {
    var l = cv.lamps[i], f = 1;
    if (l.tired) { var k = Math.sin(s * 23 + l.ph) * Math.sin(s * 7.3); f = (Math.sin(s * 0.45) > 0.93 && k > 0) ? 0.35 : 1; }
    l.glow.setAlpha(0.42 * f); l.cone.setAlpha(f);
  }
  for (i = 0; i < cv.motes.length; i++) {
    var m = cv.motes[i];
    m.y -= m.sp * dt; m.x += Math.sin(s * 0.8 + m.ph) * 4 * dt;
    if (m.y < m.y0) { m.y = m.y1; m.x = 60 + Math.random() * (W - 120); }
    m.o.setPosition(m.x, m.y).setAlpha(m.a * (0.5 + 0.5 * Math.sin(s * 1.6 + m.ph)));
  }
  // the flag
  var fg = cv.flag; if (fg) fg.clear();
  var cols = [0xa51931, 0xf4f5f8, 0x2d2a4a, 0xf4f5f8, 0xa51931], wgt = [2, 1, 3, 1, 2];
  for (var x = 0; fg && x < 9; x++) {
    var yy = Math.sin(s * 5 + x * 0.7) * (0.4 + x * 0.12), yb = 0;
    for (var r = 0; r < 5; r++) {
      fg.fillStyle(CVIEW.mix(cols[r], P.haze, 0.1), 1);
      fg.fillRect(cv.flagX + x * 3, cv.flagY + yy + yb, 3, wgt[r] * 1.5 + 0.5);
      yb += wgt[r] * 1.5;
    }
  }
  // tiny students
  var wg = cv.walk; if (wg) wg.clear();
  for (i = 0; wg && i < cv.walkers.length; i++) {
    var w = cv.walkers[i];
    w.u += w.sp * dt;
    if (w.u > 1.08) w.u = 0.04; if (w.u < 0.04) w.u = 1.08;
    var p = cv.pathAt(w.u, w.off), sc = 0.35 + 0.95 * w.u, bob = Math.abs(Math.sin(s * 6 + w.ph)) * sc * 0.8, leg = Math.sin(s * 6 + w.ph) * sc * 1.2;
    wg.fillStyle(0x0a2a14, 0.25); wg.fillEllipse(p.x, p.y, 6 * sc, 2 * sc);
    wg.fillStyle(0x2a3a6a, 1); wg.fillRect(p.x - 2 * sc + leg * 0.4, p.y - 3 * sc, 1.6 * sc, 3 * sc); wg.fillRect(p.x + 0.4 * sc - leg * 0.4, p.y - 3 * sc, 1.6 * sc, 3 * sc);
    wg.fillStyle(0xf4f5f8, 1); wg.fillRect(p.x - 2.2 * sc, p.y - 7 * sc - bob, 4.4 * sc, 4.4 * sc);
    wg.fillStyle(w.skin, 1); wg.fillRect(p.x - 1.5 * sc, p.y - 10 * sc - bob, 3 * sc, 3 * sc);
    wg.fillStyle(0x2a1a14, 1); wg.fillRect(p.x - 1.6 * sc, p.y - 10.6 * sc - bob, 3.2 * sc, 1.3 * sc);
  }
  // birds
  var bg = cv.birdG; if (bg) { bg.clear(); bg.lineStyle(1.5, CVIEW.mix(0x2a2440, P.haze, 0.2), 0.85); }
  for (i = 0; bg && i < cv.birds.length; i++) {
    var bd = cv.birds[i]; bd.x -= bd.sp * dt;
    if (bd.x < -20) { bd.x = W + 20 + Math.random() * 200; bd.y = 432 + Math.random() * 40; }
    var by = bd.y + Math.sin(s * 0.8 + bd.ph) * 6, wing = Math.sin(s * 9 + bd.ph) * 4 * bd.sc;
    bg.lineBetween(bd.x - 7 * bd.sc, by + wing, bd.x, by); bg.lineBetween(bd.x, by, bd.x + 7 * bd.sc, by + wing);
  }
};
