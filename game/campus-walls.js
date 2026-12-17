// campus-walls.js - two things added to the walking campus (scene-campus.js):
//   CAMPUS.addFence   the school fence: cream wall, green iron bars, pillars with a red cap, two gates on the road side,
//                     the black stone name sign with gold letters and the flags at the main gate
//   CAMPUS.addRoof    the red tile roof with white edges over an open hall (canteen, Multi Dome). It fades away when you come
//                     close and comes back when you leave (CampusScene.update)
// The look follows photos of the real school. Everything is painted once into small pixel pictures and shown bigger.

(function () {
  // where the fence runs, in map pixels (see D.campus); gates = the openings in the south side [from, to]
  CAMPUS.FENCE = { x1: 17, x2: 871, y1: 69.6, y2: 570, gates: [[250, 310], [754, 796]] };
  CAMPUS.ROOF_NEAR = 130;        // closer than this to the hall: the roof goes
  CAMPUS.ROOF_FAR = 200;         // further than this: the roof is back

  var PX = 3;                    // fence: one painted pixel = 3 world pixels, like the people
  var SEG = 60;                  // one piece of fence is 60 painted pixels long
  var HIGH = 26;

  function paint(scene, key, w, h, draw) {
    if (scene.textures.exists(key)) return key;
    var cv = document.createElement("canvas");
    cv.width = w; cv.height = h;
    var c = cv.getContext("2d");
    draw(function (color, x, y, ww, hh) { c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), Math.round(ww), Math.round(hh)); }, c);
    scene.textures.addCanvas(key, cv);
    return key;
  }

  var OUT = "#2a2430", CREAM = "#f3ead2", SHADE = "#d6c8a6", LIGHT = "#fffaf0";
  var CAP = "#b5483f", CAPL = "#d8736a", IRON = "#2f7a3a", IRONL = "#57a862", GOLD = "#ffd866";

  function pillar(r, x, y, w, h) {                       // x, y = top left; h = down to the ground
    r(OUT, x, y, w, h);
    r(CREAM, x + 1, y + 1, w - 2, h - 2);
    r(LIGHT, x + 1, y + 4, 1, h - 6);
    r(SHADE, x + w - 3, y + 4, 2, h - 5);
    r(CAP, x, y + 1, w, 3); r(CAPL, x, y + 1, w, 1);
    r(OUT, x - 1, y, w + 2, 1); r(OUT, x - 1, y + 4, w + 2, 1);
    r(SHADE, x + 1, y + h - 4, w - 2, 1);
  }

  function textures(scene) {
    // a run of fence seen from the front
    paint(scene, "cw_run", SEG, HIGH, function (r) {
      r("rgba(0,0,0,0.18)", 0, HIGH - 2, SEG, 2);
      for (var x = 2; x < SEG; x += 4) {                 // the bars, with gold points
        r(IRON, x, 5, 2, 13); r(IRONL, x, 5, 1, 13);
        r(GOLD, x, 3, 2, 2);
      }
      r(IRON, 0, 8, SEG, 1); r(IRON, 0, 15, SEG, 1);
      r(OUT, 0, 17, SEG, 8);
      r(CREAM, 0, 18, SEG, 6); r(LIGHT, 0, 18, SEG, 1); r(SHADE, 0, 22, SEG, 2);
      for (x = 14; x < SEG; x += 15) r(SHADE, x, 19, 1, 3);
      pillar(r, 1, 1, 8, HIGH - 2);
    });
    // the same fence running away from you (the east and west sides)
    paint(scene, "cw_side", 12, SEG + HIGH - 6, function (r) {
      var h = SEG + HIGH - 6, y;
      r("rgba(0,0,0,0.16)", 9, 14, 3, h - 14);
      r(OUT, 2, 6, 7, h - 7);
      r(CREAM, 3, 6, 5, h - 8); r(LIGHT, 3, 6, 1, h - 8); r(SHADE, 7, 6, 1, h - 8);
      r(IRON, 5, 4, 1, h - 12);
      for (y = 6; y < h - 10; y += 4) { r(IRON, 4, y, 3, 2); r(GOLD, 5, y - 1, 1, 1); }
      pillar(r, 2, h - HIGH + 1, 8, HIGH - 2);
    });
    // a tall gate post with a lamp
    paint(scene, "cw_post", 16, 42, function (r) {
      r("rgba(0,0,0,0.2)", 1, 40, 15, 2);
      pillar(r, 2, 9, 12, 32);
      r(CAP, 4, 20, 8, 12); r(CAPL, 4, 20, 8, 1); r(GOLD, 7, 24, 2, 4);
      r(OUT, 5, 1, 6, 8); r("#fff3b0", 6, 2, 4, 6); r("#ffffff", 7, 3, 1, 3);
    });
    // the iron gate, pushed open along the inside of the fence
    paint(scene, "cw_gate", 46, 24, function (r) {
      r("rgba(0,0,0,0.18)", 0, 22, 46, 2);
      r(IRON, 0, 2, 46, 2); r(IRON, 0, 19, 46, 2); r(IRON, 0, 10, 46, 1); r(IRONL, 0, 2, 46, 1);
      for (var x = 0; x < 46; x += 4) { r(IRON, x, 0, 2, 21); r(GOLD, x, 0, 2, 1); }
      r(GOLD, 20, 8, 5, 5); r(CAP, 21, 9, 3, 3);
      r(OUT, 4, 21, 3, 3); r(OUT, 39, 21, 3, 3);
    });
    // the name sign: black polished stone on a cream step, with a flower bed
    paint(scene, "cw_sign", 80, 36, function (r) {
      r("rgba(0,0,0,0.2)", 2, 34, 78, 2);
      r("#15171c", 8, 2, 64, 3); r("#15171c", 4, 5, 72, 20);
      r("#23262e", 9, 3, 62, 2); r("#23262e", 5, 5, 70, 19);
      r("#343944", 5, 5, 70, 1); r("#2d313b", 12, 8, 14, 1); r("#2d313b", 50, 20, 18, 1);
      r(GOLD, 8, 7, 64, 1); r(GOLD, 8, 22, 64, 1); r(GOLD, 8, 7, 1, 16); r(GOLD, 71, 7, 1, 16);
      r(SHADE, 1, 25, 78, 1); r(LIGHT, 0, 26, 80, 2); r(CREAM, 0, 28, 80, 3); r(SHADE, 0, 30, 80, 1);
      r("#2f7a3a", 1, 31, 78, 4);
      for (var x = 2; x < 78; x += 3) {
        r("#57a862", x, 30 + (x % 2), 2, 2);
        if (x % 4 === 0) r(x % 8 ? "#ff7bb0" : GOLD, x, 31, 2, 2);
      }
    });
    paint(scene, "cw_flag_th", 16, 12, function (r) {
      r("#e03a3e", 0, 0, 16, 2); r("#ffffff", 0, 2, 16, 2); r("#2d3a8c", 0, 4, 16, 4); r("#ffffff", 0, 8, 16, 2); r("#e03a3e", 0, 10, 16, 2);
    });
    paint(scene, "cw_flag_s", 16, 12, function (r) { r("#2f8f45", 0, 0, 16, 6); r("#f4c81c", 0, 6, 16, 6); r("#ffe98a", 0, 6, 16, 1); });
    paint(scene, "cw_pole", 3, 46, function (r) { r(GOLD, 0, 0, 3, 3); r("#8a929c", 0, 3, 3, 43); r("#e4e8ec", 0, 3, 1, 43); });
  }

  // Draws the fence and returns what blocks the way. pieces = the list CampusScene.cull() works through.
  CAMPUS.addFence = function (scene, T, pieces) {
    textures(scene);
    var F = CAMPUS.FENCE, solids = [];
    var x1 = T.X(F.x1), x2 = T.X(F.x2), y1 = T.Y(F.y1), y2 = T.Y(F.y2);
    var len = SEG * PX, high = HIGH * PX;
    var put = function (key, x, y, depth) {             // x = left, y = the ground
      var im = scene.add.image(x, y, key).setOrigin(0, 1).setScale(PX).setDepth(depth === undefined ? y : depth);
      pieces.push({ g: im, x: x, y: y - im.displayHeight, w: im.displayWidth, h: im.displayHeight });
      return im;
    };
    // a row from a to b; the last piece is cut to fit
    var row = function (a, b, y) {
      for (var x = a; x < b - 1; x += len) {
        var im = put("cw_run", x, y), w = Math.min(len, b - x);
        if (w < len) im.setCrop(0, 0, Math.ceil(w / PX), HIGH);
      }
      solids.push({ x: a, y: y - 14, w: b - a, h: 14 });
    };
    var column = function (x) {
      for (var y = y1 + len; y < y2 + len - 1; y += len) put("cw_side", x - 18, Math.min(y, y2));
      solids.push({ x: x - 12, y: y1 - 14, w: 24, h: y2 - y1 + 14 });
    };

    row(x1, x2, y1);
    column(x1); column(x2);
    var from = x1;
    F.gates.forEach(function (g) {
      var a = T.X(g[0]), b = T.X(g[1]);
      row(from, a, y2);
      [a - 24, b - 24].forEach(function (px) {
        put("cw_post", px, y2 + 4);
        solids.push({ x: px + 3, y: y2 - 16, w: 42, h: 20 });
      });
      put("cw_gate", b + 22, y2 - 12, y2 - 12);         // pushed open behind the fence
      from = b;
    });
    row(from, x2, y2);

    // the name sign and the flags, left of the main gate, facing the road
    var sx = T.X(F.gates[0][0]) - 290, sy = y2 + 22;
    put("cw_sign", sx, sy);
    solids.push({ x: sx, y: sy - 24, w: 240, h: 24 });
    UI.text(scene, sx + 120, sy - 63, "SCHOOL LEGENDS", 13, UI.GOLD, { raw: true }).setOrigin(0.5).setDepth(sy + 0.2);
    [["cw_flag_s", -16], ["cw_flag_th", 112], ["cw_flag_s", 240]].forEach(function (f, i) {
      put("cw_pole", sx + f[1], sy - 6, sy - 6);
      var flag = put(f[0], sx + f[1] + 9, sy - 96, sy - 5);
      scene.tweens.add({ targets: flag, scaleX: PX * 0.82, scaleY: PX * 1.05, duration: 700 + i * 130, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    });
    return solids;
  };

  // the fence on the small maps
  CAMPUS.mapFence = function (g, T, mini) {
    var F = CAMPUS.FENCE;
    g.lineStyle(mini ? 1 : 3, 0x2f7a3a, 1);
    g.beginPath();
    g.moveTo(T.X(F.gates[0][0]), T.Y(F.y2)); g.lineTo(T.X(F.x1), T.Y(F.y2)); g.lineTo(T.X(F.x1), T.Y(F.y1) + (mini ? 1 : 2));
    g.lineTo(T.X(F.x2), T.Y(F.y1) + (mini ? 1 : 2)); g.lineTo(T.X(F.x2), T.Y(F.y2)); g.lineTo(T.X(F.gates[1][1]), T.Y(F.y2));
    g.strokePath();
    g.lineBetween(T.X(F.gates[0][1]), T.Y(F.y2), T.X(F.gates[1][0]), T.Y(F.y2));
  };

  /* ---------------- roofs ---------------- */
  var RP = 4;                    // one painted pixel of a roof = 4 world pixels

  function roofPicture(scene, key, w, h) {
    return paint(scene, key, w, h, function (r, c) {
      var seed = w * 31 + h;
      var rand = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      // rows of clay tiles; every second row is moved half a tile
      var tiles = function (x, y, ww, hh, base, light, dark) {
        r(base, x, y, ww, hh);
        for (var j = 0; j < hh; j += 5) {
          r(light, x, y + j, ww, 1);
          if (j + 4 < hh) r(dark, x, y + j + 4, ww, 1);
          for (var i = (j / 5) % 2 ? 2 : 0; i < ww; i += 5) {
            r(dark, x + i, y + j + 1, 1, Math.min(3, hh - j - 1));
            var k = rand();
            if (k < 0.1) r(light, x + i + 1, y + j + 1, Math.min(4, ww - i - 1), Math.min(3, hh - j - 1));
            else if (k > 0.93) r(dark, x + i + 1, y + j + 1, Math.min(4, ww - i - 1), Math.min(3, hh - j - 1));
          }
        }
      };
      // one roof: the far side, the ridge, the near side, and white boards at both ends
      var roof = function (x, y, ww, hh) {
        var ridge = Math.round(hh * 0.36);
        r(OUT, x, y, ww, hh);
        tiles(x + 1, y + 1, ww - 2, ridge - 1, "#93352f", "#a8433b", "#782823");
        tiles(x + 1, y + ridge, ww - 2, hh - ridge - 1, "#b9473d", "#d4675a", "#943730");
        r("#4a1a1a", x + 1, y + ridge + 2, ww - 2, 1);
        r(CREAM, x, y + ridge - 2, ww, 3); r(LIGHT, x, y + ridge - 2, ww, 1); r(SHADE, x, y + ridge, ww, 1);
        [x, x + ww - 4].forEach(function (ex) {
          r(OUT, ex - 1, y, 6, hh); r(CREAM, ex, y, 4, hh); r(LIGHT, ex, y, 1, hh); r(SHADE, ex + 3, y, 1, hh);
        });
        r(CREAM, x, y + hh - 4, ww, 3); r(LIGHT, x, y + hh - 4, ww, 1); r(OUT, x, y + hh - 1, ww, 1);      // gutter
        [x - 1, x + ww - 4].forEach(function (ex, n) {                                                       // the curled points
          r(OUT, ex, y + ridge - 8, 5, 8); r(GOLD, ex + 1, y + ridge - 7, 3, 7);
          r(OUT, n ? ex + 3 : ex - 1, y + ridge - 10, 3, 3); r(GOLD, n ? ex + 4 : ex, y + ridge - 9, 1, 2);
        });
      };
      r("rgba(20,10,30,0.28)", 4, h - 3, w - 4, 3);
      roof(2, 12, w - 4, h - 14);
      var ix = Math.round(w * 0.15), ih = Math.round((h - 14) * 0.62);
      r("rgba(40,8,12,0.4)", ix - 1, 2 + ih, w - ix * 2 + 4, 4);                                             // shadow of the upper roof
      roof(ix, 2, w - ix * 2, ih);
      // the pointed Thai gable over the front door
      var gh = Math.round(h * 0.34), mid = Math.round(w / 2), gy = h - 6 - gh, half = Math.round(gh * 0.95);
      for (var j = 0; j <= gh; j++) {
        var hw = Math.round(half * j / gh);
        r(OUT, mid - hw - 2, gy + j, hw * 2 + 4, 1);
        r(CREAM, mid - hw - 1, gy + j, hw * 2 + 2, 1);
        if (hw > 3) { r("#8f2f2b", mid - hw + 2, gy + j, hw * 2 - 4, 1); r("#a83c36", mid - hw + 2, gy + j, 2, 1); }
      }
      r(OUT, mid - 2, gy - 6, 4, 7); r(GOLD, mid - 1, gy - 5, 2, 6);
      r(LIGHT, mid - half - 1, h - 8, half * 2 + 2, 2);
      // a gold sun in the gable
      var sy = gy + Math.round(gh * 0.52);
      c.fillStyle = GOLD;
      for (var a = 0; a < 9; a++) {
        var t = Math.PI * (1 + a / 8);
        c.fillRect(Math.round(mid + Math.cos(t) * 6) - 1, Math.round(sy + Math.sin(t) * 6), 2, 2);
      }
      r(GOLD, mid - 3, sy - 2, 6, 3); r(GOLD, mid - 2, sy - 3, 4, 1); r(GOLD, mid - 7, sy + 2, 14, 1);
    });
  }

  // the roof of one open hall: { parts: what fades, area, open: is it gone now? }
  CAMPUS.addRoof = function (scene, hall, name, pieces) {
    var a = hall.area, side = 28, up = a.w > 900 ? 92 : 76;
    var w = Math.round((a.w + side * 2) / RP), h = Math.round((a.h + up + 20) / RP);
    var key = roofPicture(scene, "cw_roof_" + w + "x" + h, w, h);
    var im = scene.add.image(a.x - side, a.y - up, key).setOrigin(0).setScale(RP).setDepth(3510);
    pieces.push({ g: im, x: im.x, y: im.y, w: im.displayWidth, h: im.displayHeight });
    var label = UI.text(scene, a.x + a.w / 2, a.y + a.h * 0.42, name, 22, "#ffffff", { stroke: "#5a1a1a", strokeThickness: 6 }).setOrigin(0.5).setDepth(3511);
    return { parts: [im, label], area: a, open: false, alpha: 1 };
  };

  // every frame: fade each roof towards open or closed. Friends who stand under a closed roof hide their name tags.
  CAMPUS.moveRoofs = function (scene, delta) {
    var p = scene.player;
    scene.roofs.forEach(function (f) {
      var a = f.area;
      var dx = Math.max(a.x - p.x, 0, p.x - a.x - a.w), dy = Math.max(a.y - p.y, 0, p.y - a.y - a.h);
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d < CAMPUS.ROOF_NEAR) f.open = true; else if (d > CAMPUS.ROOF_FAR) f.open = false;
      var want = f.open ? 0 : 1;
      if (!f.ready) { f.alpha = want; f.ready = true; }                         // the map just opened: no fade
      var step = delta / 350;
      f.alpha = want > f.alpha ? Math.min(want, f.alpha + step) : Math.max(want, f.alpha - step);
      f.parts.forEach(function (o) { o.setAlpha(f.alpha); });
      Object.keys(scene.homes).forEach(function (id) {
        var h = scene.homes[id];
        if (h.actor && h.x > a.x && h.x < a.x + a.w && h.y > a.y && h.y < a.y + a.h) h.actor.tag.setAlpha(1 - f.alpha);
      });
    });
  };
})();
