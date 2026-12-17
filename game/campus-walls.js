// campus-walls.js - two things added to the walking campus (scene-campus.js):
//   CAMPUS.addFence   the school fence: cream wall, green iron bars, pillars with a red cap, two gates on the road side,
//                     the black stone name sign with gold letters and the flags at the main gate
//   CAMPUS.addRoof    the red metal roof over an open hall (canteen, Multi Dome), as on the satellite photo. It fades away when you come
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

  // Seen from above, like the satellite photo of the school: plain sheet-metal roofs, the far side in shade, the near side in
  // the sun. One huge roof with its ridge across the middle.
  function roofPicture(scene, key, w, h) {
    return paint(scene, key, w, h, function (r) {
      var seed = w * 31 + h;
      var rand = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      // one slope: bands of colour from top to bottom (the edge between two bands is broken up), ribs running down it
      var slope = function (x, y, ww, hh, bands, rib) {
        var n = bands.length, i, j;
        for (i = 0; i < n; i++) {
          var y0 = Math.round(hh * i / n), y1 = Math.round(hh * (i + 1) / n);
          r(bands[i], x, y + y0, ww, y1 - y0);
          if (i) for (j = 0; j < ww; j += 2) r(bands[i], x + j, y + y0 - 1 - (j % 4 ? 0 : 1), 1, 1);
        }
        for (i = 5; i < ww - 1; i += 6) r(rib, x + i, y, 1, hh);
        for (i = 0; i < ww / 14; i++) r(rib, x + 1 + rand() * (ww - 4), y + rand() * hh * 0.5, 2, hh * (0.2 + rand() * 0.3));      // rain marks
      };
      var FAR = ["#85504f", "#8e5553", "#975a57", "#9f5e5b"], NEAR = ["#a85d5c", "#b16361", "#ba6966", "#c3706b"];
      // a roof with two slopes; ridge = how far down the ridge line is (0..1)
      var gable = function (x, y, ww, hh, ridge) {
        var m = Math.round(hh * ridge);
        r(OUT, x, y, ww, hh);
        slope(x + 1, y + 1, ww - 2, m - 1, FAR, "rgba(40,16,24,0.16)");
        slope(x + 1, y + m, ww - 2, hh - m - 3, NEAR, "rgba(70,20,24,0.14)");
        r("#5a3236", x + 1, y + m - 1, ww - 2, 1); r("#d08680", x + 1, y + m, ww - 2, 1);           // the ridge
        r("#d88e86", x + 1, y + hh - 3, ww - 2, 1); r("#7a3f42", x + 1, y + hh - 2, ww - 2, 1);     // the near edge
        r("#8f5254", x + 1, y + 1, 1, hh - 3);
      };
      r("rgba(20,10,30,0.30)", 0, 6, 4, h - 6); r("rgba(20,10,30,0.28)", 2, h - 3, w - 4, 3);
      gable(3, 0, w - 4, h - 3, 0.54);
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
