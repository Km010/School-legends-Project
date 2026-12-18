// scene-campus.js - the school campus, copied from the school's traffic-plan map.
// CAMPUS.draw() paints the small map in the MAP app of the phone.
// CAMPUS.drawWorld() paints the big walking version of the same plan; the camera follows PK.

const CAMPUS = {
  // Colours per building kind: [body, light top edge, dark outline]
  KIND: {
    pink:   [0xf2a7a7, 0xf9cccc, 0xb84b4b],
    blue:   [0xb3c3f2, 0xd2dcf9, 0x4a63c0],
    cyan:   [0xa3e2ee, 0xcdf1f7, 0x2f9db5],
    orange: [0xf6c28b, 0xfadcb8, 0xc9822c],
    green:  [0xd7f0a2, 0xe9f8c8, 0x7aa63a],
    momocha: [0xff6fae, 0xffb3d2, 0xb82d6a],
    toilet: [0xf6ecd0, 0xe58f86, 0xc7625b]
  },

  // Map image pixels -> screen. ox, oy = where image (0, 70) lands; fx, fy = scale.
  tf: function (ox, oy, fx, fy) {
    return {
      ox: ox, oy: oy, fx: fx, fy: fy,
      X: function (x) { return ox + x * fx; },
      Y: function (y) { return oy + (y - 70) * fy; }
    };
  },

  // The walking map is the plan made SCALE times bigger, so buildings feel full size next to people
  // and every walkway grows by the same ratio.
  SCALE: 5,
  worldTf: function () { return CAMPUS.tf(60, 120, CAMPUS.SCALE, CAMPUS.SCALE); },
  worldSize: function () {
    var T = CAMPUS.worldTf();
    return { w: T.X(893) + 60, h: T.Y(650) + 80 };
  },

  // paved lanes, in map pixels: [x, y, w, h]
  LANES: [[240, 158, 80, 440], [320, 314, 560, 60], [598, 127, 200, 37], [752, 134, 46, 430], [243, 314, 77, 250],
          [380, 559, 420, 40]],
  ARROWS: [[600, 146, "L"], [737, 146, "L"], [597, 270, "D"], [773, 284, "U"], [771, 400, "D"], [771, 530, "D"],
           [281, 270, "U"], [280, 400, "U"], [280, 530, "U"], [332, 340, "R"], [185, 585, "R"], [850, 583, "R"]],

  // Draws the campus. Returns every game object it made so the caller can destroy them.
  // opts: { depth, labels (bool), fontSize, mini (tiny corner map: no road arrows or parking marks) }
  draw: function (scene, T, opts) {
    var out = [];
    var depth = opts.depth || 0;
    var C = D.campus;
    var mini = !!opts.mini;
    var round = mini ? 3 : 16, edge = mini ? 1 : 2;
    var g = scene.add.graphics().setDepth(depth);
    out.push(g);

    // ground
    g.fillStyle(0xbfdca5, 1);
    g.fillRect(T.X(0), T.Y(70), T.X(893) - T.X(0), T.Y(650) - T.Y(70));
    // lanes
    g.fillStyle(0xd6d2c4, 1);
    CAMPUS.LANES.forEach(function (r) {
      g.fillRect(T.X(r[0]), T.Y(r[1]), r[2] * T.fx, r[3] * T.fy);
    });

    // football field (walkable)
    var f = C.field;
    g.fillStyle(0x8bb04a, 1);
    g.fillRoundedRect(T.X(f.x - 4), T.Y(f.y - 4), (f.w + 8) * T.fx, (f.h + 8) * T.fy, mini ? 3 : 12);
    g.fillStyle(0xcdeb8c, 1);
    g.fillRoundedRect(T.X(f.x), T.Y(f.y), f.w * T.fx, f.h * T.fy, mini ? 3 : 10);
    g.lineStyle(edge, 0xf4ffe0, 0.9);
    g.strokeRect(T.X(f.x + 12), T.Y(f.y + 12), (f.w - 24) * T.fx, (f.h - 24) * T.fy);
    g.lineBetween(T.X(f.x + f.w / 2), T.Y(f.y + 12), T.X(f.x + f.w / 2), T.Y(f.y + f.h - 12));
    g.strokeEllipse(T.X(f.x + f.w / 2), T.Y(f.y + f.h / 2), 56 * T.fx, 56 * T.fy);
    if (opts.labels) {
      out.push(UI.text(scene, T.X(f.x + f.w / 2), T.Y(f.y + f.h * 0.22), "FOOTBALL FIELD", 8, "#4a7a2a").setOrigin(0.5).setDepth(depth + 1));
    }

    // buildings
    C.buildings.forEach(function (b) {
      var c = CAMPUS.KIND[b.kind];
      var x = T.X(b.x), y = T.Y(b.y), w = b.w * T.fx, h = b.h * T.fy;
      g.fillStyle(0x000000, 0.22);
      var off = mini ? 1 : 3;
      if (b.round) g.fillRoundedRect(x + off, y + off, w, h, round); else g.fillRect(x + off, y + off, w, h);
      g.fillStyle(c[0], 1);
      if (b.round) g.fillRoundedRect(x, y, w, h, round); else g.fillRect(x, y, w, h);
      g.fillStyle(c[1], 1);
      if (!b.round && !mini) g.fillRect(x, y, w, Math.max(3, 5 * T.fy));
      g.lineStyle(edge, c[2], 1);
      if (b.round) g.strokeRoundedRect(x, y, w, h, round); else g.strokeRect(x, y, w, h);
      if (b.home && !mini) {
        g.lineStyle(3, 0xffd866, 1);
        g.strokeRect(x - 2, y - 2, w + 4, h + 4);
      }
      var fs = opts.fontSize || 7;
      var name = b.lab && b.short.length * fs >= w - 2 ? "B9" : b.short;
      if ((opts.labels || opts.shortLabels) && name && name.length * fs < w - 2) {
        var label = UI.text(scene, x + w / 2, y + h / 2, name, fs, "#2a2a44", { raw: true }).setOrigin(0.5).setDepth(depth + 1);
        if (LANG.th && label.width > w - 2) label.setScale((w - 2) / label.width);   // the Thai-mode font is wider
        out.push(label);
      }
    });

    CAMPUS.mapFence(g, T, mini);
    if (mini) return out;

    // road line (yellow dashes) and flow arrows (red)
    g.fillStyle(0xe0b83a, 1);
    for (var rx = 210; rx < 740; rx += 30) g.fillRect(T.X(rx), T.Y(583), 18 * T.fx, Math.max(2, 4 * T.fy));
    for (var ry = 595; ry < 640; ry += 22) g.fillRect(T.X(475), T.Y(ry), Math.max(2, 4 * T.fx), 12 * T.fy);
    var arrow = function (x, y, dir) {
      g.fillStyle(0xb04a4a, 1);
      var s = 7 * T.fx + 3;
      var px = T.X(x), py = T.Y(y);
      if (dir === "L") { g.fillRect(px, py - 1, s * 2.2, 3); g.fillTriangle(px - s, py, px + 2, py - s * 0.7, px + 2, py + s * 0.7); }
      if (dir === "R") { g.fillRect(px - s * 2.2, py - 1, s * 2.2, 3); g.fillTriangle(px + s, py, px - 2, py - s * 0.7, px - 2, py + s * 0.7); }
      if (dir === "U") { g.fillRect(px - 1, py, 3, s * 2.2); g.fillTriangle(px, py - s, px - s * 0.7, py + 2, px + s * 0.7, py + 2); }
      if (dir === "D") { g.fillRect(px - 1, py - s * 2.2, 3, s * 2.2); g.fillTriangle(px, py + s, px - s * 0.7, py - 2, px + s * 0.7, py - 2); }
    };
    CAMPUS.ARROWS.forEach(function (a) {
      arrow(a[0], a[1], a[2]);
    });

    // parking markers: stars, bus, vans, teachers
    [[302, 281], [417, 331], [348, 358]].forEach(function (p) {
      g.fillStyle(0xf2c230, 1);
      var cx = T.X(p[0]), cy = T.Y(p[1]), r = 7;
      var pts = [];
      for (var i = 0; i < 10; i++) {
        var rad = i % 2 ? r * 0.45 : r;
        var a = -Math.PI / 2 + i * Math.PI / 5;
        pts.push({ x: cx + Math.cos(a) * rad, y: cy + Math.sin(a) * rad });
      }
      g.fillPoints(pts, true);
    });
    var dot = function (x, y, color) {
      g.fillStyle(color, 1); g.fillCircle(T.X(x), T.Y(y), 4);
      g.lineStyle(1, 0x000000, 0.35); g.strokeCircle(T.X(x), T.Y(y), 4);
    };
    [[684, 145], [279, 206], [597, 204]].forEach(function (p) { dot(p[0], p[1], 0xf6c28b); });
    [[774, 207], [773, 456]].forEach(function (p) { dot(p[0], p[1], 0x2a9db0); });
    [[678, 331], [716, 457]].forEach(function (p) { dot(p[0], p[1], 0xb3c3f2); });

    // road names
    if (opts.labels) {
      C.labels.forEach(function (l) {
        out.push(UI.text(scene, T.X(l.x), T.Y(l.y), l.t, 6, "#2f4a74").setOrigin(0.5).setDepth(depth + 1));
      });
    }
    return out;
  },

  // Which wall of building b its door point is in front of.
  doorSide: function (b) {
    var dx = b.door[0], dy = b.door[1];
    return dx < b.x ? "L" : (dx > b.x + b.w ? "R" : (dy < b.y ? "T" : "B"));
  },

  // Returns the painted pieces with their areas, so only what is on screen gets drawn.
  drawWorld: function (scene, T) {
    var C = D.campus, S = T.fx, size = CAMPUS.worldSize();
    var pieces = [];
    pieces.halls = [];                                    // the open places you walk into
    var piece = function (x, y, w, h, depth) {
      var gr = scene.add.graphics().setDepth(depth);
      pieces.push({ g: gr, x: x, y: y, w: w, h: h });
      return gr;
    };
    var TILE = 640, tiles = {};
    var box = function (x, y, w, h, color) {             // ground rectangle in world pixels, cut into tiles
      for (var i = Math.floor(x / TILE); i * TILE < x + w; i++) {
        for (var j = Math.floor(y / TILE); j * TILE < y + h; j++) {
          var k = i + "," + j;
          var gr = tiles[k] || (tiles[k] = piece(i * TILE, j * TILE, TILE, TILE, 0));
          var x1 = Math.max(x, i * TILE), y1 = Math.max(y, j * TILE);
          gr.fillStyle(color, 1);
          gr.fillRect(x1, y1, Math.min(x + w, (i + 1) * TILE) - x1, Math.min(y + h, (j + 1) * TILE) - y1);
        }
      }
    };
    var seed = 7;
    var rand = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    var label = function (x, y, str, fs, color, stroke) {
      return UI.text(scene, x, y, str, fs, color, { stroke: stroke || "#ffffff", strokeThickness: 4, align: "center" })
        .setOrigin(0.5).setDepth(2);
    };

    // grass with tufts
    box(0, 0, size.w, size.h, 0xa9cf8e);
    for (var i = 0; i < 600; i++) {
      var tx = Math.floor(rand() * size.w), ty = Math.floor(rand() * size.h);
      box(tx, ty, 10, 4, 0x93bd77); box(tx + 4, ty - 5, 4, 5, 0x93bd77);
    }

    // walkways: the lanes, plus a wide paved walk all around every building
    var paved = CAMPUS.LANES.concat(C.buildings.map(function (b) { return [b.x - 8, b.y - 8, b.w + 16, b.h + 16]; }));
    paved.forEach(function (r) { box(T.X(r[0]) - 3, T.Y(r[1]) - 3, r[2] * S + 6, r[3] * S + 6, 0xb9b19c); });
    paved.forEach(function (r) { box(T.X(r[0]), T.Y(r[1]), r[2] * S, r[3] * S, 0xdad4c4); });
    paved.forEach(function (r) {           // paving stones, lined up across all the pieces
      var x, y;
      for (x = Math.ceil(r[0] / 12) * 12; x < r[0] + r[2]; x += 12) box(T.X(x), T.Y(r[1]), 2, r[3] * S, 0xcac3b0);
      for (y = Math.ceil(r[1] / 12) * 12; y < r[1] + r[3]; y += 12) box(T.X(r[0]), T.Y(y), r[2] * S, 2, 0xcac3b0);
    });

    // the road outside the gate
    box(0, T.Y(574), size.w, 24 * S, 0x6f7078);
    box(T.X(462), T.Y(598), 28 * S, size.h - T.Y(598), 0x6f7078);
    for (var rx = 40; rx < size.w; rx += 150) box(rx, T.Y(585), 90, 8, 0xf0c94a);
    for (var ry = T.Y(604); ry < size.h; ry += 90) box(T.X(476) - 4, ry, 8, 50, 0xf0c94a);

    // painted direction arrows
    CAMPUS.ARROWS.forEach(function (a) {
      var px = T.X(a[0]), py = T.Y(a[1]), s = 22, dir = a[2];
      var g = piece(px - 60, py - 60, 120, 120, 1);
      g.fillStyle(0xffffff, 0.85);
      if (dir === "L") { g.fillRect(px, py - 5, 46, 10); g.fillTriangle(px - s, py, px + 2, py - s, px + 2, py + s); }
      if (dir === "R") { g.fillRect(px - 46, py - 5, 46, 10); g.fillTriangle(px + s, py, px - 2, py - s, px - 2, py + s); }
      if (dir === "U") { g.fillRect(px - 5, py, 10, 46); g.fillTriangle(px, py - s, px - s, py + 2, px + s, py + 2); }
      if (dir === "D") { g.fillRect(px - 5, py - 46, 10, 46); g.fillTriangle(px, py + s, px - s, py - 2, px + s, py - 2); }
    });

    var f = C.field;
    CAMPUS.drawField(piece(T.X(f.x) - 30, T.Y(f.y) - 30, f.w * S + 60, f.h * S + 60, 1), T);
    label(T.X(C.field.x + C.field.w / 2), T.Y(C.field.y + C.field.h * 0.22), "FOOTBALL FIELD", 20, "#2f6a1e", "#e9ffd0");

    C.buildings.forEach(function (b) {
      var x = T.X(b.x), y = T.Y(b.y), w = b.w * S, h = b.h * S;
      if (b.open) {                                               // canteen and Multi Dome: no walls, no door
        var draw = b.id === "dome" ? CAMPUS.drawMultiDome : CAMPUS.drawCanteen;
        var hall = draw(scene, piece, x, y, w, h);
        hall.name = b.short;
        pieces.halls.push(hall);
        label(x + w / 2, y + 6, b.short, 22, "#2a2a44");
        return;
      }
      var g = piece(x - 100, y - 100, w + 200, h + 200, 1);       // 100 spare for the door mat and shadow
      if (b.id === "pool") CAMPUS.drawPool(g, x, y, w, h);
      else if (b.kind === "blue") CAMPUS.drawDome(g, x, y, w, h);
      else if (b.shop) CAMPUS.drawMomocha(g, x, y, w, h, CAMPUS.doorSide(b));
      else if (b.toilet) CAMPUS.drawToilet(g, x, y, w, h);
      else if (b.id === "hall") CAMPUS.drawHall(g, x, y, w, h);
      else CAMPUS.drawBlock(g, b, x, y, w, h);
      CAMPUS.drawDoor(g, T, b);

      if (!b.short) return;
      var fs = Math.min(22, Math.floor((w - 24) / b.short.length));
      var ly = y + h * (b.kind === "blue" || b.id === "pool" ? 0.5 : 0.32);
      if (b.shop) {
        label(x + w / 2, y + 74, "MOMOCHA", 18, "#b82d6a");
        label(x + w / 2, y + 98, "BOBA MILK TEA", 8, "#5a3a1e");
      } else {
        label(x + w / 2, ly, b.short, fs, "#2a2a44");
      }
    });

    C.labels.forEach(function (l) { label(T.X(l.x), T.Y(l.y), l.t, 14, "#2f4a74"); });

    CAMPUS.drawTrees(T, piece);
    return pieces;
  },

  drawField: function (g, T) {
    var f = D.campus.field, S = T.fx;
    var x = T.X(f.x), y = T.Y(f.y), w = f.w * S, h = f.h * S;
    g.fillStyle(0xc9785a, 1); g.fillRoundedRect(x - 22, y - 22, w + 44, h + 44, 60);     // running track
    for (var i = 0; i * 100 < w; i++) {
      g.fillStyle(i % 2 ? 0x8fcc5e : 0x9bd668, 1);
      g.fillRect(x + i * 100, y, Math.min(100, w - i * 100), h);
    }
    g.lineStyle(6, 0xf4ffe0, 0.95);
    g.strokeRect(x + 30, y + 30, w - 60, h - 60);
    g.lineBetween(x + w / 2, y + 30, x + w / 2, y + h - 30);
    g.strokeCircle(x + w / 2, y + h / 2, 110);
    g.strokeRect(x + 30, y + h / 2 - 170, 170, 340);
    g.strokeRect(x + w - 200, y + h / 2 - 170, 170, 340);
    g.fillStyle(0xffffff, 1);
    g.fillRect(x + 8, y + h / 2 - 80, 22, 160);                  // goals
    g.fillRect(x + w - 30, y + h / 2 - 80, 22, 160);
    g.fillStyle(0xc4ccd4, 1);
    for (var n = -70; n < 80; n += 20) { g.fillRect(x + 8, y + h / 2 + n, 22, 3); g.fillRect(x + w - 30, y + h / 2 + n, 22, 3); }
  },

  // A school building: tiled roof, a front wall with rows of windows, and windows on the door side.
  drawBlock: function (g, b, x, y, w, h) {
    var c = CAMPUS.KIND[b.kind];
    var side = CAMPUS.doorSide(b);
    var wall = Math.min(150, Math.round(h * 0.44));
    var roof = h - wall;
    var i, j;
    g.fillStyle(0x000000, 0.2); g.fillRect(x + 16, y + 16, w, h);
    // roof
    g.fillStyle(c[0], 1); g.fillRect(x, y, w, roof);
    g.fillStyle(c[1], 1); g.fillRect(x + 10, y + 10, w - 20, Math.max(6, roof - 20));
    g.fillStyle(c[0], 1);
    if (w >= h) {
      for (i = x + 40; i < x + w - 20; i += 40) g.fillRect(i, y + 10, 4, Math.max(6, roof - 20));
      g.fillStyle(c[2], 0.6); g.fillRect(x + 10, y + roof / 2 - 3, w - 20, 6);
    } else {
      for (j = y + 40; j < y + roof - 20; j += 40) g.fillRect(x + 10, j, w - 20, 4);
      g.fillStyle(c[2], 0.6); g.fillRect(x + w / 2 - 3, y + 10, 6, Math.max(6, roof - 20));
      for (j = y + 160; j < y + roof - 90; j += 230) {            // air-con boxes on long roofs
        g.fillStyle(0x000000, 0.2); g.fillRect(x + w / 2 + 38, j + 6, 52, 40);
        g.fillStyle(0xdfe4e8, 1); g.fillRect(x + w / 2 + 32, j, 52, 40);
        g.fillStyle(0x9aa4ac, 1); g.fillRect(x + w / 2 + 42, j + 8, 32, 24);
      }
    }
    // front wall: cream with a maroon beam per floor, like the real school
    var wy = y + roof;
    g.fillStyle(0xf3ede0, 1); g.fillRect(x, wy, w, wall);
    g.fillStyle(c[2], 1); g.fillRect(x, wy, w, 7);
    var floors = Math.max(1, Math.floor((wall - 12) / 34));
    var cols = Math.max(1, Math.floor((w - 24) / 58));
    var gap = (w - cols * 34) / (cols + 1);
    for (j = 0; j < floors; j++) {
      var fy = wy + 12 + j * 34;
      for (i = 0; i < cols; i++) {
        var fx = x + gap + i * (34 + gap);
        g.fillStyle(0x6f7782, 1); g.fillRect(fx, fy, 34, 24);
        g.fillStyle(0x9fd0ee, 1); g.fillRect(fx + 3, fy + 3, 28, 18);
        g.fillStyle(0xffffff, 0.6); g.fillRect(fx + 6, fy + 5, 7, 10);
      }
      g.fillStyle(0x8a3a42, 0.75); g.fillRect(x, fy + 27, w, 4);
    }
    // the side with the door: a strip of wall with windows
    if (side === "L" || side === "R") {
      var sx = side === "L" ? x : x + w - 30;
      g.fillStyle(0xe9e1d0, 1); g.fillRect(sx, y, 30, roof);
      g.fillStyle(0x9fd0ee, 1);
      for (j = y + 16; j < y + roof - 30; j += 46) g.fillRect(sx + 7, j, 16, 28);
    }
    g.lineStyle(4, c[2], 1); g.strokeRect(x, y, w, h);
    if (b.home) { g.lineStyle(8, 0xffd866, 1); g.strokeRect(x - 6, y - 6, w + 12, h + 12); }
  },

  // The Auditorium, painted from a photo of its front: a wide dark-red gable with a small porch gable,
  // an arcade upstairs, two white staircases and flower beds. The roof behind it is seen from above.
  // The numbers in r() and col() are places on that photo (105..990 across, the ground is at 540).
  drawHall: function (g, x, y, w, h) {
    var k = w / 885, base = y + h;
    var X = function (px) { return Math.round(x + (px - 105) * k); };
    var Y = function (py) { return Math.round(base - (540 - py) * k); };
    var r = function (color, x1, y1, x2, y2) { g.fillStyle(color, 1); g.fillRect(X(x1), Y(y1), X(x2) - X(x1), Y(y2) - Y(y1)); };
    // a slope, drawn in small upright steps: top(px) and bottom(px) give its two edges
    var col = function (x1, x2, top, bottom, color) {
      for (var px = x1; px < x2; px += 8) {
        var mid = Math.min(px + 4, x2), t = top(mid), b = bottom(mid);
        if (b > t) r(color, px, t, Math.min(px + 8, x2), b);
      }
    };
    var RED = 0x9e2b40, LIT = 0xc24b5c, DARK = 0x74202f, CREAM = 0xe4dfd0, WHITE = 0xf4f0e6, GLASS = 0x414a55, SHADE = 0x2c2e36;
    var i, j;

    g.fillStyle(0x000000, 0.2); g.fillRect(x + 16, y + 16, w, h);

    // ---- the roof from above: the ridge runs back from the peak, the sun is on the left ----
    var roofEnd = Y(200);
    g.fillStyle(0x93293d, 1); g.fillRect(x, y, w / 2, roofEnd - y);
    g.fillStyle(0x7d2234, 1); g.fillRect(x + w / 2, y, w / 2, roofEnd - y);
    g.fillStyle(0x5f1826, 0.55);
    for (j = y + 30; j < roofEnd; j += 30) g.fillRect(x, j, w, 4);
    g.fillStyle(LIT, 1); g.fillRect(x + w / 2 - 7, y, 14, roofEnd - y);
    g.fillStyle(DARK, 1); g.fillRect(x + w / 2 + 3, y, 4, roofEnd - y);
    g.fillStyle(DARK, 1); g.fillRect(x, y, w, 10); g.fillRect(x, y, 8, roofEnd - y); g.fillRect(x + w - 8, y, 8, roofEnd - y);

    // ---- the walls ----
    var outer = function (px) { return 44 + Math.abs(px - 545) * 0.314; };                  // top edge of the big gable
    var inner = function (px) { return outer(px) + 56 - Math.abs(px - 545) * 0.04; };       // and its underside
    r(CREAM, 105, 215, 990, 540);
    col(105, 990, inner, function () { return 275; }, GLASS);
    col(396, 692, inner, function () { return 275; }, CREAM);
    for (i = 204; i < 396; i += 22) col(i, i + 4, inner, function () { return 275; }, 0x59636f);       // window bars
    for (i = 706; i < 892; i += 22) col(i, i + 4, inner, function () { return 275; }, 0x59636f);
    [105, 186, 322, 752, 892, 972].forEach(function (px) { col(px, px + 16, inner, function () { return 275; }, RED); });

    // ---- the big gable, with its raised point and upturned ends ----
    col(105, 990, outer, inner, RED);
    col(105, 990, outer, function (px) { return outer(px) + 9; }, LIT);
    col(105, 990, inner, function (px) { return inner(px) + 7; }, DARK);
    r(RED, 105, 182, 205, 216); r(RED, 890, 182, 990, 216);                                  // the eaves turn level
    r(LIT, 105, 182, 205, 190); r(LIT, 890, 182, 990, 190);
    r(RED, 98, 168, 118, 190); r(LIT, 92, 158, 106, 176);                                    // tips, left and right
    r(RED, 977, 168, 997, 190); r(LIT, 989, 158, 1003, 176);
    r(RED, 527, 30, 563, 52); r(LIT, 537, 14, 553, 34);                                      // the point on top
    r(DARK, 538, 100, 552, 132);                                                             // the drop under the peak

    // ---- upstairs: a red beam, then round-topped arches ----
    r(RED, 105, 272, 990, 300); r(LIT, 105, 272, 990, 280);
    r(RED, 105, 296, 475, 395); r(RED, 618, 296, 990, 395);
    var arch = function (x1, x2) {
      var mid = (x1 + x2) / 2, half = (x2 - x1) / 2;
      var top = function (px) { var u = Math.min(1, Math.abs(px - mid) / half); return 304 + (1 - Math.sqrt(1 - u * u)) * half; };
      col(x1, x2, top, function () { return 395; }, SHADE);
      col(x1 + 8, x2 - 8, function (px) { return top(px) + 18; }, function () { return 395; }, 0x3f434d);
    };
    [[112, 180, 252, 325, 395, 468], [622, 690, 760, 832, 905, 978]].forEach(function (posts) {
      for (i = 0; i + 1 < posts.length; i++) arch(posts[i] + 14, posts[i + 1] - 8);
      posts.forEach(function (px) { r(RED, px - 6, 300, px + 12, 420); r(LIT, px - 6, 300, px, 395); r(LIT, px - 9, 334, px + 15, 344); });
    });

    // ---- the porch in the middle: cream wall, two doors, the small gable ----
    r(CREAM, 475, 300, 618, 395);
    r(DARK, 484, 318, 512, 395); r(DARK, 581, 318, 609, 395);
    r(0xcfc7b2, 512, 312, 581, 395);
    var pOut = function (px) { return 176 + Math.abs(px - 545) * 0.82; };
    var pIn = function (px) { return pOut(px) + 30; };
    col(455, 636, pIn, function () { return 285; }, SHADE);
    col(430, 661, pOut, function (px) { return Math.min(pIn(px), 278); }, RED);
    col(430, 661, pOut, function (px) { return Math.min(pOut(px) + 8, 278); }, LIT);
    r(RED, 534, 160, 556, 182);
    r(0xc9a94e, 470, 276, 621, 312); r(0x3b4148, 475, 281, 616, 307);                         // the board (left blank)
    r(RED, 462, 270, 480, 420); r(RED, 612, 270, 630, 420);

    // ---- the balcony rail and its floor ----
    r(WHITE, 105, 362, 990, 372);
    r(WHITE, 105, 372, 990, 396);
    for (i = 112; i < 984; i += 14) r(RED, i, 372, i + 6, 392);
    r(WHITE, 105, 394, 990, 420); r(0xb9b3a4, 105, 416, 990, 422);

    // ---- downstairs: shade, red columns and the glass doors ----
    r(0x453740, 105, 422, 990, 540);
    [112, 180, 325, 760, 905, 972].forEach(function (px) { r(RED, px - 6, 422, px + 12, 540); });
    for (i = 215; i < 960; i += 46) if (i < 420 || i > 640) r(0x5b6470, i, 440, i + 28, 482);
    r(0x1d232b, 490, 434, 600, 540);
    [490, 526, 562, 596].forEach(function (px) { r(0x93a3ae, px, 434, px + 4, 540); });
    r(0x93a3ae, 490, 434, 600, 440);

    // ---- the two staircases, from the balcony down and out to each side ----
    var stair = function (from, dir) {
      for (var n = 0; n < 12; n++) {
        var sx = from + dir * n * 19, sy = 374 + n * 12;
        var x1 = Math.min(sx, sx + dir * 27), x2 = Math.max(sx, sx + dir * 27);
        r(DARK, x1, sy + 30, x2, Math.min(sy + 56, 540));
        r(RED, x1, sy + 22, x2, Math.min(sy + 34, 540));
        r(WHITE, x1, sy, x2, sy + 22);
        r(0xc9c2b2, x1, sy + 17, x2, sy + 22);
      }
    };
    stair(470, -1);
    stair(620, 1);

    // ---- the flower beds: a low red wall, shrubs, bougainvillea and small palms ----
    var bush = function (px, py, size, color) { g.fillStyle(color, 1); g.fillCircle(X(px), Y(py), Math.round(size * k)); };
    r(RED, 105, 516, 462, 540); r(RED, 628, 516, 990, 540);
    r(LIT, 105, 516, 462, 522); r(LIT, 628, 516, 990, 522);
    for (i = 128; i < 980; i += 38) {
      if (i > 445 && i < 645) continue;
      bush(i, 510, 22, 0x3f7f45); bush(i + 6, 502, 14, 0x5da257);
    }
    [[456, 452], [622, 440]].forEach(function (p) {                                           // hanging flowers
      bush(p[0], p[1], 34, 0x3f7a45); bush(p[0] - 8, p[1] + 38, 26, 0x4f9150); bush(p[0] + 6, p[1] + 66, 20, 0x3f7a45);
      [[-20, -8], [8, -20], [22, 6], [-6, 16], [-16, 40], [6, 52], [-4, -30], [16, 30]].forEach(function (d, n) {
        r(n % 3 ? 0xd35fa6 : 0x9d63c4, p[0] + d[0], p[1] + d[1], p[0] + d[0] + 12, p[1] + d[1] + 12);
      });
    });
    [[150, 430], [308, 448], [936, 436]].forEach(function (p) {                               // palms
      r(0x8a7a60, p[0] - 4, p[1], p[0] + 6, 540);
      [[-44, 10], [-30, -22], [0, -34], [30, -22], [44, 10]].forEach(function (d) {
        g.fillStyle(0x4c9a4e, 1);
        g.fillTriangle(X(p[0]), Y(p[1] - 8), X(p[0] + d[0]), Y(p[1] + d[1]), X(p[0] + d[0] * 0.5), Y(p[1] + d[1] * 0.5 + 16));
      });
      bush(p[0], p[1] - 4, 10, 0x74c96c);
    });
  },

  drawDome: function (g, x, y, w, h) {
    var r = Math.min(w, h) * 0.3;
    g.fillStyle(0x000000, 0.2); g.fillRoundedRect(x + 16, y + 16, w, h, r);
    g.fillStyle(0x8ea3e0, 1); g.fillRoundedRect(x, y, w, h, r);
    g.fillStyle(0xb3c3f2, 1); g.fillRoundedRect(x + 18, y + 18, w - 36, h - 36, r - 12);
    g.fillStyle(0xd2dcf9, 1); g.fillRoundedRect(x + 44, y + 44, w - 88, h - 88, Math.max(8, r - 34));
    g.lineStyle(4, 0x7890d4, 1);
    var long = h > w;
    for (var i = 1; i < 6; i++) {
      if (long) g.lineBetween(x + 18, y + i * h / 6, x + w - 18, y + i * h / 6);
      else g.lineBetween(x + i * w / 6, y + 18, x + i * w / 6, y + h - 18);
    }
    g.fillStyle(0xffffff, 0.55); g.fillRect(x + w * 0.2, y + h * 0.18, w * 0.18, 14);
    g.lineStyle(4, 0x4a63c0, 1); g.strokeRoundedRect(x, y, w, h, r);
  },

  drawPool: function (g, x, y, w, h) {
    g.fillStyle(0xe9e5da, 1); g.fillRoundedRect(x, y, w, h, 60);
    g.lineStyle(5, 0x2f9db5, 1); g.strokeRoundedRect(x, y, w, h, 60);
    var px = x + 70, py = y + 70, pw = w - 140, ph = h - 140;
    g.fillStyle(0xffffff, 1); g.fillRect(px - 12, py - 12, pw + 24, ph + 24);
    g.fillStyle(0x55c4e0, 1); g.fillRect(px, py, pw, ph);
    g.fillStyle(0x8fdcef, 1);
    for (var wy = py + 24; wy < py + ph - 10; wy += 44) {
      for (var wx = px + 16 + (wy % 3) * 12; wx < px + pw - 40; wx += 90) g.fillRect(wx, wy, 30, 5);
    }
    for (var i = 1; i < 6; i++) {                                     // lane ropes
      var lx = px + i * pw / 6;
      for (var ly = py; ly < py + ph - 8; ly += 24) { g.fillStyle((ly - py) % 48 ? 0xffffff : 0xe5484d, 1); g.fillRect(lx - 4, ly, 8, 16); }
    }
  },

  // The canteen: an open hall under an arched steel roof, with food stalls at the back,
  // long green-framed tables with benches, and students having lunch.
  // Returns what blocks the way, the roof beams (they fade when PK is inside) and the hall's area.
  drawCanteen: function (scene, piece, x, y, w, h) {
    var solids = [];
    var i, j;
    var seed = 11;
    var rand = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    var kid = function (kx, ky, key) { return CAMPUS.kid(scene, kx, ky, key, rand); };
    var arc = function (baseY, rise, n, drop) { return CAMPUS.arc(x, w, baseY, rise, n, drop); };

    // white tiled floor
    var g = piece(x - 20, y - 70, w + 40, h + 90, 1);
    g.fillStyle(0xeceeea, 1); g.fillRect(x, y, w, h);
    g.fillStyle(0xd1d5cf, 1);
    for (i = x + 30; i < x + w; i += 30) g.fillRect(i, y, 2, h);
    for (j = y + 30; j < y + h; j += 30) g.fillRect(x, j, w, 2);

    // the curved metal roof over the back
    var top = arc(y + 8, 52, 20);
    g.fillStyle(0x929aa1, 1); g.fillPoints([{ x: x, y: y + 46 }].concat(top, [{ x: x + w, y: y + 46 }]), true);
    g.fillStyle(0x7a828a, 1);
    for (i = 1; i < 30; i++) {
      var ry = y + 8 - Math.sin(Math.PI * i / 30) * 52;
      g.fillRect(x + i * w / 30 - 2, ry, 4, y + 46 - ry);
    }
    g.lineStyle(6, 0x7a3b33, 1); g.strokePoints(top, false);

    // numbered food stalls
    var food = [0xe5762c, 0x7cbb3a, 0xd9534f, 0xf4d03f, 0xc98b4a];
    var sw = (w - 16) / 6;
    for (var n = 0; n < 6; n++) {
      var sx = x + 8 + n * sw;
      g.fillStyle(0x4f463f, 1); g.fillRect(sx + 3, y + 46, sw - 6, 40);
      g.fillStyle(0x3f8f4a, 1); g.fillRect(sx + 3, y + 46, sw - 6, 16);
      g.fillStyle(0xbfe3f5, 1); g.fillRect(sx + 10, y + 70, sw - 20, 14);
      g.fillStyle(0xe4e8ec, 1); g.fillRect(sx + 3, y + 84, sw - 6, 22);
      for (i = 0; i < 5; i++) { g.fillStyle(food[(n + i) % 5], 1); g.fillCircle(sx + 20 + i * (sw - 40) / 4, y + 79, 5); }
      g.lineStyle(2, 0x8a929c, 1); g.strokeRect(sx + 3, y + 46, sw - 6, 60);
      UI.text(scene, sx + sw / 2, y + 54, String(8 + n), 8, "#ffffff").setOrigin(0.5).setDepth(2);
    }
    solids.push({ x: x + 8, y: y + 46, w: w - 16, h: 60 });

    // the red ice-cream freezer
    var c = piece(x + 20, y + 100, 60, 60, y + 144);
    c.fillStyle(0xc9302c, 1); c.fillRect(x + 24, y + 112, 46, 30);
    c.fillStyle(0xeef1f5, 1); c.fillRect(x + 24, y + 112, 46, 7); c.fillCircle(x + 47, y + 131, 7);
    c.fillStyle(0xc9302c, 1); c.fillCircle(x + 47, y + 131, 3);
    solids.push({ x: x + 24, y: y + 112, w: 46, h: 32 });

    // beverages station, painted with fruit
    var d = piece(x, y + 140, 100, 160, y + 170);
    var dx = x + 8, dy = y + 150;
    d.fillStyle(0xf29a3a, 1); d.fillRect(dx, dy, 70, 140);
    d.fillStyle(0xf4d03f, 1); d.fillRect(dx, dy, 70, 34);
    [[24, 62, 18, 0xf06a7a], [50, 92, 16, 0xf4e04f], [24, 116, 18, 0x7cbb3a], [54, 52, 11, 0xffb347], [52, 124, 12, 0xf06a7a]].forEach(function (f) {
      d.fillStyle(0xfff6e0, 1); d.fillCircle(dx + f[0], dy + f[1], f[2]);
      d.fillStyle(f[3], 1); d.fillCircle(dx + f[0], dy + f[1], f[2] - 3);
    });
    d.lineStyle(3, 0x6b3a1e, 1); d.strokeRect(dx, dy, 70, 140);
    UI.text(scene, dx + 35, dy + 17, "DRINKS\n2", 8, "#1f4f8a", { align: "center", lineSpacing: 3 }).setOrigin(0.5).setDepth(y + 171);
    solids.push({ x: dx, y: dy, w: 70, h: 140 });

    // two rows of long tables, with students on the benches
    [150, 285].forEach(function (rowY) {
      for (var k = 0; k < 4; k++) {
        var ux = x + 140 + k * 146, uy = y + rowY, len = 90;
        var t = piece(ux - 10, uy - 10, 120, len + 30, uy + 12);
        t.fillStyle(0x000000, 0.12); t.fillRect(ux + 6, uy + 8, 92, len);
        [0, 74].forEach(function (bx) {                     // benches
          t.fillStyle(0x2f8f55, 1); t.fillRect(ux + bx, uy + 2, 18, 7); t.fillRect(ux + bx, uy + len - 9, 18, 7);
          t.fillStyle(0x8a5a35, 1); t.fillRect(ux + bx + 2, uy + 4, 14, len - 8);
          t.fillStyle(0xa8734a, 1); t.fillRect(ux + bx + 4, uy + 6, 4, len - 12);
        });
        t.fillStyle(0x2f8f55, 1); t.fillRect(ux + 22, uy, 48, len);                 // green frame
        t.fillStyle(0x93623e, 1); t.fillRect(ux + 26, uy + 4, 40, len - 8);         // wooden top
        t.fillStyle(0x76492c, 1); t.fillRect(ux + 39, uy + 4, 2, len - 8); t.fillRect(ux + 52, uy + 4, 2, len - 8);
        [16, 56].forEach(function (ty) {                    // lunch trays
          if (rand() < 0.3) return;
          t.fillStyle(0xe9edf0, 1); t.fillRect(ux + 34, uy + ty, 24, 18);
          t.fillStyle(food[Math.floor(rand() * 5)], 1); t.fillCircle(ux + 46, uy + ty + 9, 5);
        });
        solids.push({ x: ux, y: uy, w: 92, h: len });
        [[9, 40], [83, 40], [9, 84], [83, 84]].forEach(function (seat) {
          if (rand() < 0.35) return;                        // a few empty seats
          var img = kid(ux + seat[0], uy + seat[1], "student" + (1 + Math.floor(rand() * 4)) + "_face");
          if (seat[0] > 40) img.setFlipX(true);
        });
      }
    });

    // students queueing at the stalls
    [[200, "student2"], [232, "student1"], [452, "student3"], [520, "student4"]].forEach(function (q) {
      kid(x + q[0], y + 122, q[1]);
      solids.push({ x: x + q[0] - 13, y: y + 110, w: 26, h: 12 });
    });

    // white steel posts down both open sides
    [110, 203, 296, 389].forEach(function (py) {
      [x + 4, x + w - 4].forEach(function (px) {
        var post = piece(px - 10, y + py - 70, 20, 80, y + py);
        post.fillStyle(0xffffff, 1); post.fillRect(px - 4, y + py - 62, 8, 62);
        post.fillStyle(0xc3cad4, 1); post.fillRect(px + 1, y + py - 62, 3, 62);
        post.fillStyle(0x8a929c, 1); post.fillRect(px - 6, y + py - 5, 12, 5);
        solids.push({ x: px - 5, y: y + py - 8, w: 10, h: 8 });
      });
    });

    // arched roof beams overhead
    var roof = scene.add.graphics().setDepth(3500).setAlpha(0.5);
    [140, 260, 385].forEach(function (by) {
      var a = arc(y + by - 12, 48, 16), b = arc(y + by - 12, 48, 16, 12);
      roof.lineStyle(4, 0x7a3b33, 1); roof.strokePoints(a, false); roof.strokePoints(b, false);
      roof.lineStyle(2, 0x7a3b33, 1);
      for (var k = 0; k < 16; k++) roof.lineBetween(a[k].x, a[k].y, b[k + 1].x, b[k + 1].y);
    });

    return { solids: solids, roof: [roof], area: { x: x, y: y, w: w, h: h } };
  },

  // points along an arched roof beam spanning x..x+w
  arc: function (x, w, baseY, rise, n, drop) {
    var pts = [];
    for (var k = 0; k <= n; k++) pts.push({ x: x + k * w / n, y: baseY - Math.sin(Math.PI * k / n) * rise + (drop || 0) });
    return pts;
  },

  // a background student, breathing gently
  kid: function (scene, x, y, key, rand) {
    var img = scene.add.image(x, y, key).setOrigin(0.5, 1).setScale(3).setDepth(y);
    scene.tweens.add({ targets: img, scaleY: 3.12, duration: 600 + rand() * 500, delay: rand() * 600, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    return img;
  },

  // The Multi Dome: a huge arched roof over a polished court, with the stage and the school's
  // yellow signs along the back, two hoops, a railing on the walkway side and an assembly on the floor.
  drawMultiDome: function (scene, piece, x, y, w, h) {
    var solids = [];
    var i;
    var seed = 29;
    var rand = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    var mid = x + w / 2, cy = y + 480;

    // polished green floor with its shine
    var g = piece(x - 20, y - 90, w + 40, h + 110, 1);
    g.fillStyle(0x2f9c5c, 1); g.fillRect(x, y, w, h);
    g.fillStyle(0xffffff, 0.07);
    [110, 255, 430, 640, 800, 950].forEach(function (sx, n) { g.fillRect(x + sx, y + 225 + (n % 3) * 40, 14 + (n % 2) * 18, 400); });

    // basketball court
    g.fillStyle(0xb4524a, 1); g.fillRect(x + 60, cy - 75, 170, 150); g.fillRect(x + w - 230, cy - 75, 170, 150);
    g.lineStyle(4, 0xf2f6f2, 1);
    g.strokeRect(x + 60, y + 245, w - 120, 470);
    g.strokeRect(x + 60, cy - 75, 170, 150); g.strokeRect(x + w - 230, cy - 75, 170, 150);
    g.lineBetween(mid, y + 245, mid, y + 715);
    g.strokeCircle(mid, cy, 70);
    [[x + 230, 60, -0.5], [x + w - 230, 60, 0.5], [x + 90, 215, -0.5], [x + w - 90, 215, 0.5]].forEach(function (c) {
      g.beginPath(); g.arc(c[0], cy, c[1], Math.PI * c[2], Math.PI * (c[2] + 1), false); g.strokePath();
    });

    // the roof over the back, and the building wall under it
    var top = CAMPUS.arc(x, w, y + 10, 74, 24);
    g.fillStyle(0x8b939a, 1); g.fillPoints([{ x: x, y: y + 60 }].concat(top, [{ x: x + w, y: y + 60 }]), true);
    g.fillStyle(0x737b83, 1);
    for (i = 1; i < 44; i++) {
      var ry = y + 10 - Math.sin(Math.PI * i / 44) * 74;
      g.fillRect(x + i * w / 44 - 2, ry, 4, y + 60 - ry);
    }
    g.lineStyle(6, 0x5f666e, 1); g.strokePoints(top, false);
    g.fillStyle(0xeae7de, 1); g.fillRect(x, y + 60, w, 90);
    g.fillStyle(0x56626e, 1);
    for (i = 14; i < w - 40; i += 48) g.fillRect(x + i, y + 118, 34, 18);
    g.fillStyle(0xa8505e, 1); g.fillRect(x, y + 140, w, 10);
    solids.push({ x: x, y: y, w: w, h: 150 });

    // yellow signs
    [[16, "UNIQUE VALUE", "MORAL SCHOOL"], [156, "IDENTITY", "WELL-DRESSED\nWELL-MANNERED"],
     [w - 292, "PHILOSOPHY", "KNOWLEDGE IS\nHAPPINESS"], [w - 152, "MOTTO", "DON'T BE\nUSELESS"]].forEach(function (s) {
      var tall = LANG.th ? 24 : 0;   // Thai letters are taller, so the board grows
      g.fillStyle(0xf4c81c, 1); g.fillRect(x + s[0], y + 66, 136, 46 + tall);
      g.lineStyle(2, 0x2f7a3a, 1); g.strokeRect(x + s[0] + 3, y + 69, 130, 40 + tall);
      UI.text(scene, x + s[0] + 68, y + 77 + tall / 8, s[1], 8, "#1f6b32").setOrigin(0.5).setDepth(2);
      UI.text(scene, x + s[0] + 68, y + 97 + tall / 2, s[2], 8, "#7a2418", { align: "center", lineSpacing: 2 }).setOrigin(0.5).setDepth(2);
    });

    // the stage: backdrop, flags, green carpet and white swags
    var st = piece(x + 290, y + 20, w - 580, 220, y + 222);
    st.fillStyle(0xeee5c8, 1); st.fillRect(x + 388, y + 38, 46, 140); st.fillRect(x + w - 434, y + 38, 46, 140);
    st.fillStyle(0xf8eef0, 1); st.fillRect(x + 434, y + 44, w - 868, 132);
    st.lineStyle(3, 0xc99a3a, 1); st.strokeRect(x + 388, y + 38, w - 776, 140);
    [[446, 118, 0x6fa8dc], [488, 130, 0xe5a04c], [546, 116, 0x9c7bc4], [592, 128, 0x74b96c]].forEach(function (f) {
      st.fillStyle(0xffffff, 1); st.fillRect(x + f[0], y + f[1], 36, 36);
      st.fillStyle(f[2], 1); st.fillRect(x + f[0] + 4, y + f[1] + 4, 28, 22);
    });
    [312, 340, 368].forEach(function (fx, n) {
      [x + fx, x + w - fx].forEach(function (px) {
        st.fillStyle(0xd8dde3, 1); st.fillRect(px - 1, y + 96, 3, 82);
        st.fillStyle(n % 2 ? 0xf4c81c : 0x2f8f45, 1); st.fillTriangle(px + 2, y + 96, px + 18, y + 128, px + 2, y + 140);
        st.fillStyle(n % 2 ? 0x2f8f45 : 0xf4c81c, 1); st.fillTriangle(px + 2, y + 112, px + 11, y + 128, px + 2, y + 134);
      });
    });
    st.fillStyle(0x3f7d3a, 1); st.fillRect(x + 300, y + 176, w - 600, 22);
    st.fillStyle(0x23232b, 1); st.fillRect(x + 300, y + 198, w - 600, 24);
    st.fillStyle(0xf5f5f5, 1);
    var seg = (w - 600) / 9;
    for (i = 0; i < 9; i++) st.fillTriangle(x + 300 + i * seg, y + 198, x + 300 + (i + 1) * seg, y + 198, x + 300 + (i + 0.5) * seg, y + 214);
    UI.text(scene, mid, y + 78, "SCHOOL\nLEGENDS", 16, "#2a2a44", { align: "center", lineSpacing: 6, raw: true }).setOrigin(0.5).setDepth(y + 223);
    // a student with the microphone
    scene.add.image(mid, y + 194, "student1").setOrigin(0.5, 1).setScale(3).setDepth(y + 224);
    var mic = piece(mid, y + 140, 30, 30, y + 225);
    mic.fillStyle(0x23232b, 1); mic.fillRect(mid + 12, y + 168, 4, 12); mic.fillCircle(mid + 14, y + 166, 5);
    solids.push({ x: x + 296, y: y + 150, w: w - 592, h: 74 });

    // the assembly sits in two blocks with an aisle down the middle
    [300, 346, 392].forEach(function (ry2) {
      [330, 378, 426, 474].forEach(function (sx) {
        [x + sx, x + w - sx].forEach(function (px) {
          if (rand() < 0.12) return;
          var pick = rand();
          CAMPUS.kid(scene, px, y + ry2, "sitter" + (pick < 0.3 ? 1 : pick < 0.58 ? 2 : pick < 0.86 ? 3 : 4), rand);
        });
      });
    });
    solids.push({ x: x + 308, y: y + 276, w: 188, h: 116 });
    solids.push({ x: x + w - 496, y: y + 276, w: 188, h: 116 });
    // green school bags beside them
    [[282, 322], [292, 380], [w - 282, 306], [w - 288, 372], [356, 412], [w - 420, 414]].forEach(function (p) {
      var bx = x + p[0], by = y + p[1];
      g.fillStyle(0x000000, 0.18); g.fillEllipse(bx, by + 12, 30, 8);
      g.fillStyle(0x23232b, 1); g.fillRoundedRect(bx - 13, by - 9, 26, 20, 6);
      g.fillStyle(0x4a7f4a, 1); g.fillRoundedRect(bx - 9, by - 6, 18, 9, 3);
    });

    // someone shooting hoops at the far end
    var shooter = CAMPUS.kid(scene, x + w - 150, y + 600, "student3", rand);
    shooter.setFlipX(true);
    var ball = scene.add.circle(x + w - 128, y + 570, 8, 0xe5762c).setStrokeStyle(2, 0x6b3a1e).setDepth(y + 601);
    scene.tweens.add({ targets: ball, y: y + 596, duration: 330, yoyo: true, repeat: -1, ease: "Quad.easeIn" });
    solids.push({ x: x + w - 164, y: y + 588, w: 46, h: 12 });

    // two hoops
    [[x + 62, 1], [x + w - 62, -1]].forEach(function (hoop) {
      var hx = hoop[0], dir = hoop[1], base = y + 488, bx = hx + dir * 34;
      var p = piece(hx - 75, base - 160, 150, 175, base);
      p.fillStyle(0x000000, 0.2); p.fillEllipse(hx, base, 38, 10);
      p.fillStyle(0x26262c, 1); p.fillRect(hx - 6, base - 112, 12, 112); p.fillRect(Math.min(hx, bx), base - 108, 34, 8);
      p.fillStyle(0xdbeaf2, 0.92); p.fillRect(bx - 28, base - 142, 56, 40);
      p.lineStyle(3, 0xffffff, 1); p.strokeRect(bx - 28, base - 142, 56, 40);
      p.lineStyle(2, 0xd9534f, 1); p.strokeRect(bx - 11, base - 124, 22, 16);
      p.lineStyle(2, 0xffffff, 0.9);
      for (var n = -12; n <= 12; n += 8) p.lineBetween(bx + n, base - 100, bx + n * 0.5, base - 80);
      p.lineBetween(bx - 9, base - 90, bx + 9, base - 90);
      p.fillStyle(0xe5762c, 1); p.fillRect(bx - 15, base - 103, 30, 4);
      solids.push({ x: hx - 8, y: base - 12, w: 16, h: 12 });
    });

    // railing along the walkway side, open in the middle for the gate
    var fx2 = x + w - 34;
    for (var fy = 150; fy + 48 <= h - 4; fy += 48) {
      if (fy + 48 > 305 && fy < 425) continue;
      var f = piece(fx2 - 14, y + fy - 10, 28, 70, y + fy + 48);
      f.fillStyle(0x000000, 0.18); f.fillRect(fx2 + 8, y + fy, 8, 48);
      f.fillStyle(0xd5dbe1, 1);
      for (i = 2; i < 48; i += 8) f.fillRect(fx2 - 8, y + fy + i, 16, 3);       // the bars
      f.fillStyle(0x59616a, 1); f.fillRect(fx2 - 10, y + fy, 4, 48); f.fillRect(fx2 + 6, y + fy, 4, 48);
      solids.push({ x: fx2 - 10, y: y + fy, w: 20, h: 48 });
    }

    // steel lattice towers holding up the roof
    [[12, 250], [12, 400], [12, 560], [12, 728], [w - 12, 190], [w - 12, 294], [w - 12, 440], [w - 12, 590], [w - 12, 728]].forEach(function (p) {
      var px = x + p[0], py = y + p[1];
      var t = piece(px - 16, py - 100, 32, 112, py);
      t.fillStyle(0x000000, 0.2); t.fillEllipse(px, py, 30, 9);
      t.fillStyle(0xdfe7e4, 1); t.fillRect(px - 9, py - 90, 4, 90); t.fillRect(px + 5, py - 90, 4, 90);
      t.lineStyle(2, 0x6fa08c, 1);
      for (var n = 0; n < 90; n += 18) { t.lineBetween(px - 6, py - n, px + 6, py - n - 18); t.lineBetween(px - 8, py - n - 18, px + 8, py - n - 18); }
      solids.push({ x: px - 9, y: py - 8, w: 18, h: 8 });
    });

    // overhead: arched trusses, the red ridge and two big fans
    var roof = scene.add.graphics().setDepth(3500).setAlpha(0.5);
    roof.lineStyle(10, 0xa8564a, 1); roof.lineBetween(mid, y + 170, mid, y + 560);
    [270, 410, 550, 660].forEach(function (by) {
      var a = CAMPUS.arc(x, w, y + by, 100, 24), b = CAMPUS.arc(x, w, y + by, 100, 24, 16);
      roof.lineStyle(4, 0x6d737a, 1); roof.strokePoints(a, false); roof.strokePoints(b, false);
      roof.lineStyle(2, 0x6d737a, 1);
      for (var k = 0; k < 24; k++) roof.lineBetween(a[k].x, a[k].y, b[k + 1].x, b[k + 1].y);
    });
    var overhead = [roof];
    [x + 250, x + w - 250].forEach(function (px) {
      var fan = scene.add.graphics({ x: px, y: y + 450 }).setDepth(3501).setAlpha(0.5);
      fan.fillStyle(0x4a5058, 1);
      for (var n = 0; n < 3; n++) {
        var ang = n * Math.PI * 2 / 3;
        fan.fillTriangle(0, 0, Math.cos(ang) * 46, Math.sin(ang) * 46, Math.cos(ang + 0.3) * 44, Math.sin(ang + 0.3) * 44);
      }
      fan.fillCircle(0, 0, 7);
      scene.tweens.add({ targets: fan, angle: 360, duration: 2600, repeat: -1 });
      overhead.push(fan);
    });

    return { solids: solids, roof: overhead, area: { x: x, y: y, w: w, h: h } };
  },

  // The school toilet, after the photo: a long cream building with a red curved roof and round vents, a taller
  // block behind it, windows with bright posters, big blue people signs, and a porch with two wooden doors.
  drawToilet: function (g, x, y, w, h) {
    var i;
    var rw = Math.round(w * 0.6);                                   // the long red roof; the taller block starts after it
    var wy = y + 118;                                               // where the front wall starts
    var wall = h - 118;
    g.fillStyle(0x000000, 0.2); g.fillRect(x + 16, y + 16, w, h);

    // roof, with ridges and round vents
    g.fillStyle(0xc7625b, 1); g.fillRect(x, y, rw, 118);
    g.fillStyle(0xd9736c, 1); g.fillRect(x, y + 26, rw, 34);
    g.fillStyle(0xe58f86, 1); g.fillRect(x, y, rw, 26);
    g.fillStyle(0xa84a45, 0.45);
    for (i = 10; i < rw; i += 14) g.fillRect(x + i, y, 3, 118);
    g.fillStyle(0xe58f86, 1); g.fillRect(x, y + 112, rw, 6);
    [44, 116, 188].forEach(function (vx) {
      g.fillStyle(0x000000, 0.2); g.fillEllipse(x + vx + 4, y + 46, 30, 14);
      g.fillStyle(0xdfe4e8, 1); g.fillCircle(x + vx, y + 34, 14);
      g.fillStyle(0x9aa4ac, 1); g.fillCircle(x + vx, y + 34, 8);
    });

    // the taller cream block behind the porch, with a curved red cap and two vent slits
    var bx = x + rw;
    g.fillStyle(0xf6ecd0, 1); g.fillRect(bx, y, w - rw, 118);
    g.fillStyle(0xc7625b, 1); g.fillRoundedRect(bx - 4, y, w - rw + 4, 26, 12);
    g.fillStyle(0xe58f86, 1); g.fillRect(bx + 10, y + 5, w - rw - 14, 6);
    g.fillStyle(0x3a3f4a, 1); g.fillRect(bx + 20, y + 52, 52, 12); g.fillRect(bx + 92, y + 52, 52, 12);
    g.fillStyle(0x6a7380, 1);
    for (i = 24; i < 72; i += 8) { g.fillRect(bx + i, y + 52, 2, 12); g.fillRect(bx + i + 72, y + 52, 2, 12); }

    // the front wall: cream, with a plinth
    g.fillStyle(0xf6ecd0, 1); g.fillRect(x, wy, w, wall);
    g.fillStyle(0xd8c9a0, 1); g.fillRect(x, y + h - 10, w, 10);

    // windows: dark bars, and two with bright posters (toilet rolls and a red headline)
    var bars = function (wx, ww) {
      g.fillStyle(0x4a4f58, 1); g.fillRect(wx, wy + 22, ww, 50);
      g.fillStyle(0x1e2127, 1); g.fillRect(wx + 4, wy + 26, ww - 8, 42);
      g.fillStyle(0x8a929c, 1);
      for (var bxx = wx + 8; bxx < wx + ww - 6; bxx += 8) g.fillRect(bxx, wy + 26, 3, 42);
    };
    var poster = function (wx, top, bottom) {
      g.fillStyle(0x2a2f38, 1); g.fillRect(wx, wy + 22, 38, 50);
      g.fillStyle(top, 1); g.fillRect(wx + 3, wy + 25, 32, 44);
      g.fillStyle(bottom, 1); g.fillRect(wx + 3, wy + 47, 32, 22);
      g.fillStyle(0xd9342f, 1); g.fillRect(wx + 7, wy + 30, 24, 8);
      g.fillStyle(0xffffff, 1); g.fillCircle(wx + 13, wy + 57, 6); g.fillCircle(wx + 26, wy + 57, 6);
    };
    bars(x + 26, 32);
    poster(x + 64, 0x7bd46a, 0xf6d34a);
    poster(x + 108, 0x3fbf7a, 0xff9a3c);
    bars(x + 152, 44);

    // the blue people signs: a big one by the porch, a small one at the far left
    g.fillStyle(0x2f3fa8, 1);
    g.fillCircle(x + 214, wy + 20, 10); g.fillRoundedRect(x + 201, wy + 34, 26, 34, 6);
    g.fillRect(x + 203, wy + 62, 9, 26); g.fillRect(x + 216, wy + 62, 9, 26);
    g.fillCircle(x + 12, wy + 40, 5); g.fillTriangle(x + 3, wy + 66, x + 21, wy + 66, x + 12, wy + 47);
    g.fillRect(x + 8, wy + 66, 3, 12); g.fillRect(x + 13, wy + 66, 3, 12);

    // the porch: a steel canopy, two white columns, two wooden louvre doors
    var px = x + 234, pw = w - 234;
    g.fillStyle(0xe6dcc0, 1); g.fillRect(px + 14, wy + 16, pw - 28, wall - 16);
    var door = function (dx) {
      g.fillStyle(0x5a3a1e, 1); g.fillRect(dx - 2, wy + 22, 34, wall - 22);
      g.fillStyle(0x8a5a30, 1); g.fillRect(dx, wy + 26, 30, wall - 26);
      g.fillStyle(0x6b4423, 1);
      for (var ly = wy + 34; ly < wy + wall - 12; ly += 8) g.fillRect(dx + 3, ly, 24, 3);
      g.fillStyle(0xffd866, 1); g.fillRect(dx + 22, wy + 66, 4, 9);
    };
    door(x + 274); door(x + 320);
    g.fillStyle(0xf2efe6, 1); g.fillRect(px + 2, wy + 16, 14, wall - 16); g.fillRect(x + 354, wy + 16, 14, wall - 16);
    g.fillStyle(0xd8d2c0, 1); g.fillRect(px + 12, wy + 16, 4, wall - 16); g.fillRect(x + 364, wy + 16, 4, wall - 16);
    g.fillStyle(0x34405e, 1); g.fillRect(px - 10, wy - 6, pw + 10, 22);
    g.fillStyle(0x4d5d86, 1); g.fillRect(px - 10, wy - 6, pw + 10, 7);
    g.fillStyle(0x000000, 0.25); g.fillRect(px - 10, wy + 16, pw + 10, 8);
    g.fillStyle(0x9a6a3a, 1); g.fillRect(x + 374, wy + 22, 3, wall - 34);            // a broom
    g.fillStyle(0xc9a35a, 1); g.fillRect(x + 368, wy + wall - 24, 16, 14);
    g.fillStyle(0xe86aa0, 1); g.fillRect(x + 356, wy + wall - 24, 8, 14);            // a bottle of pink cleaner

    g.lineStyle(4, 0xa8483f, 1); g.strokeRect(x, y, w, h);
  },

  // Momocha: a small pink tea shop with a striped awning, a giant boba cup and two tables.
  // side = the wall the counter is on: "L" (left) or "B" (front, facing down the map)
  drawMomocha: function (g, x, y, w, h, side) {
    g.fillStyle(0x000000, 0.2); g.fillRect(x + 12, y + 12, w, h);
    g.fillStyle(0xfff3e6, 1); g.fillRect(x, y, w, h);
    for (var i = 0; i * 20 < w; i++) {                                // awning
      g.fillStyle(i % 2 ? 0xffffff : 0xff6fae, 1);
      g.fillRect(x + i * 20, y, Math.min(20, w - i * 20), 46);
      g.fillCircle(x + i * 20 + 10, y + 46, 10);
    }
    // boba cup
    var front = side === "B";
    var cx = x + w - (front ? 36 : 42), cy = y + h - (front ? 40 : 52);
    g.fillStyle(0x5a3a1e, 1); g.fillRect(cx - 3, cy - 34, 6, 22);       // straw
    g.fillStyle(0xe8c39e, 1); g.fillTriangle(cx - 22, cy - 14, cx + 22, cy - 14, cx + 14, cy + 34);
    g.fillTriangle(cx - 22, cy - 14, cx - 14, cy + 34, cx + 14, cy + 34);
    g.fillStyle(0xff6fae, 1); g.fillRect(cx - 25, cy - 18, 50, 8);
    g.fillStyle(0x3a2416, 1);
    [[-8, 24], [2, 28], [10, 21], [-2, 17], [-11, 14], [8, 11]].forEach(function (p) { g.fillCircle(cx + p[0], cy + p[1], 4); });
    // counter window on the side where you order
    if (front) {
      g.fillStyle(0x8a5a35, 1); g.fillRect(x + 20, y + h - 48, 66, 48);
      g.fillStyle(0xbfe3f5, 1); g.fillRect(x + 28, y + h - 42, 50, 26);
      g.fillStyle(0xd9b48a, 1); g.fillRect(x + 14, y + h - 16, 78, 10);
    } else {
      g.fillStyle(0x8a5a35, 1); g.fillRect(x, y + h - 68, 52, 52);
      g.fillStyle(0xbfe3f5, 1); g.fillRect(x + 7, y + h - 62, 38, 28);
      g.fillStyle(0xd9b48a, 1); g.fillRect(x - 6, y + h - 30, 64, 10);
    }
    g.lineStyle(4, 0xb82d6a, 1); g.strokeRect(x, y, w, h);
  },

  // The door in the wall, and a mat leading to the spot where you press SPACE.
  drawDoor: function (g, T, b) {
    var S = T.fx;
    var x = T.X(b.x), y = T.Y(b.y), w = b.w * S, h = b.h * S;
    var dx = T.X(b.door[0]), dy = T.Y(b.door[1]);
    var side = CAMPUS.doorSide(b);
    var mat = b.home || b.lab ? 0xffd866 : (b.shop ? 0xff9fc6 : (b.toilet ? 0x6f8fc7 : 0xb98f5a));
    var door = null;
    g.fillStyle(mat, 1);
    if (side === "L") { g.fillRect(dx - 20, dy - 30, x - dx + 20, 60); door = [x - 4, dy - 36, 22, 72]; }
    if (side === "R") { g.fillRect(x + w, dy - 30, dx - x - w + 20, 60); door = [x + w - 18, dy - 36, 22, 72]; }
    if (side === "T") { g.fillRect(dx - 30, dy - 20, 60, y - dy + 20); door = [dx - 34, y - 4, 68, 26]; }
    if (side === "B") { g.fillRect(dx - 30, y + h, 60, dy - y - h + 20); door = [dx - 30, y + h - 56, 60, 58]; }
    if (b.shop || b.toilet || b.id === "hall") return;   // these paint their own doors
    g.fillStyle(0x5a3a1e, 1); g.fillRect(door[0], door[1], door[2], door[3]);
    g.fillStyle(0x8a5a30, 1); g.fillRect(door[0] + 4, door[1] + 4, door[2] - 8, door[3] - 8);
    g.fillStyle(0xffd866, 1); g.fillRect(door[0] + door[2] - 10, door[1] + door[3] / 2 - 4, 5, 8);
  },

  // Trees only decorate: each is its own object so PK can walk behind it.
  TREES: [[44, 64], [150, 64], [262, 64], [345, 64], [520, 64], [650, 64], [770, 64], [870, 80],
          [9, 140], [9, 250], [9, 352], [9, 430], [9, 510], [878, 160], [878, 260], [878, 360], [878, 440], [878, 530],
          [30, 622], [85, 628], [140, 620], [196, 628], [252, 622], [308, 628], [356, 620],
          [530, 622], [590, 628], [650, 620], [710, 628], [770, 622], [830, 628], [878, 616],
          [195, 450], [195, 500], [597, 238], [597, 296]],
  drawTrees: function (T, piece) {
    CAMPUS.TREES.forEach(function (p, i) {
      var x = T.X(p[0]), y = T.Y(p[1]) + 20;
      var t = piece(x - 60, y - 110, 120, 130, y);
      var r = 28 + (i % 3) * 5;
      t.fillStyle(0x000000, 0.2); t.fillEllipse(x, y, r * 2.1, r * 0.7);
      t.fillStyle(0x7a5232, 1); t.fillRect(x - 7, y - 34, 14, 34);
      t.fillStyle(0x3a8a45, 1); t.fillCircle(x - r * 0.55, y - 44, r * 0.75); t.fillCircle(x + r * 0.55, y - 44, r * 0.75);
      t.fillStyle(0x4fae5a, 1); t.fillCircle(x, y - 62, r);
      t.fillStyle(0x74c96c, 1); t.fillCircle(x - r * 0.3, y - 70, r * 0.4);
    });
  }
};



class CampusScene extends MapScene {
  constructor() { super("Campus"); }

  create(data) {
    var size = CAMPUS.worldSize();
    this.setup(data, {
      place: { id: "campus", floor: 0 },
      label: "SCHOOL CAMPUS",
      bounds: { x1: 20, y1: 100, x2: size.w - 20, y2: size.h - 20 },
      scale: 3, foot: { w: 22, h: 12 }, speed: 330, reach: 84, music: "campus",
      idleHint: "FIND A DOOR AND PRESS SPACE  -  PHONE > MAP"
    });
    var self = this;
    var T = CAMPUS.worldTf();
    this.T = T;
    this.pieces = CAMPUS.drawWorld(this, T);
    this.halls = this.pieces.halls;                       // tables, stage, hoops, posts get in the way
    this.halls.forEach(function (hall) { Array.prototype.push.apply(self.solids, hall.solids); });
    // the fence around the school, and the red tile roofs over the two open halls (campus-walls.js)
    Array.prototype.push.apply(this.solids, CAMPUS.addFence(this, T, this.pieces));
    this.roofs = this.halls.map(function (hall) { return CAMPUS.addRoof(self, hall, hall.name, self.pieces); });

    // solids + doors
    var home = null, labDoor = null, shopDoors = {}, historyDoor = null, toiletDoor = null, shoeDoor, hallDoor = null;
    D.campus.buildings.forEach(function (b) {
      if (!b.open) self.solids.push({ x: T.X(b.x), y: T.Y(b.y), w: b.w * T.fx, h: b.h * T.fy });
      var dx = T.X(b.door[0]), dy = T.Y(b.door[1]);
      if (b.home) home = { x: dx, y: dy };
      if (b.lab) labDoor = { x: dx, y: dy };
      if (b.shop) shopDoors[b.id] = { x: dx, y: dy };
      if (b.history) historyDoor = { x: dx, y: dy };
      if (b.toilet) toiletDoor = { x: dx, y: dy };
      if (b.shoes) shoeDoor = { x: dx, y: dy };
      if (b.hall) hallDoor = { x: dx, y: dy };
      if (b.home || b.lab || b.shop || b.history || b.toilet || b.shoes || b.hall) {
        var marker = self.add.graphics().setDepth(3);
        marker.fillStyle(b.shop ? 0xff4f9a : (b.toilet ? 0x4aa3ff : 0xffb400), 1);
        marker.fillRect(dx - 8, dy - 8, 16, 16);
        marker.lineStyle(3, 0x2a2118, 1);
        marker.strokeRect(dx - 8, dy - 8, 16, 16);
        self.tweens.add({ targets: marker, alpha: 0.35, duration: 500, yoyo: true, repeat: -1 });
      }
      // a friend lives outside this building (until they join the gang)
      if (b.npc) {
        var nx = b.npcAt ? T.X(b.npcAt[0]) : dx + (CAMPUS.doorSide(b) === "R" ? 30 : -20);
        var ny = b.npcAt ? T.Y(b.npcAt[1]) : dy + 100;
        self.registerHome(b.npc, nx, ny, { spring: b.npc === "auto" });
      }
      if (b.npc2) self.registerHome(b.npc2, T.X(b.npc2At[0]), T.Y(b.npc2At[1]));     // a second friend in the same place
      if (b.anvil) {     // it stays there even when Keano is out with the gang
        var ax = T.X(b.anvil[0]), ay = T.Y(b.anvil[1]);
        self.add.image(ax, ay, "anvil").setOrigin(0.5, 1).setScale(self.cfg.scale).setDepth(ay);
        self.solids.push({ x: ax - 18, y: ay - 14, w: 36, h: 14 });
      }
      self.interactables.push({
        x: dx, y: dy, tag: "b:" + b.id,
        name: b.home ? "ENTER BUILDING 2 - YOUR CLASS IS ON FLOOR 3"
            : b.lab ? "ENTER BUILDING 9 - MEP LAB (ROOM 921)"
            : b.shop ? "ENTER MOMOCHA"
            : b.history ? "ENTER PHANURANGSI - HISTORY (ROOM 625)"
            : b.toilet ? "ENTER THE TOILET"
            : b.shoes ? "ENTER DUKE'S SHOE SHOP"
            : b.hall ? "ENTER THE AUDITORIUM"
            : b.open ? "LOOK AT " + b.look
            : "LOOK AT " + b.name.toUpperCase(),
        top: dy - 76,
        act: function () { self.useDoor(b); }
      });
    });

    // spawn just outside Building 2's door
    var sx = home.x, sy = home.y + 60;
    // coming out of Building 9: stand outside its door
    if (data && data.spawn === "lab") { sx = labDoor.x - 50; sy = labDoor.y + 20; }
    else if (data && shopDoors[data.spawn]) { sx = shopDoors[data.spawn].x - 20; sy = shopDoors[data.spawn].y + 20; }
    else if (data && data.spawn === "history") { sx = historyDoor.x + 30; sy = historyDoor.y + 20; }
    else if (data && data.spawn === "toilet") { sx = toiletDoor.x; sy = toiletDoor.y + 6; }
    else if (data && data.spawn === "shoeshop") { sx = shoeDoor.x; sy = shoeDoor.y + 22; }
    else if (data && data.spawn === "hall") { sx = hallDoor.x; sy = hallDoor.y + 26; }
    this.makePlayer(sx, sy);
    this.makeMiniMap();

    // the campus is much bigger than the screen: the camera follows PK
    var cam = this.cameras.main;
    cam.setBounds(0, 0, size.w, size.h);
    cam.startFollow(this.player, true);
    cam.setFollowOffset(0, 30);

    this.finish(data);
  }

  // The small map in the top-left corner: gold = doors you can go in, pink = Momocha, white = you.
  makeMiniMap() {
    var self = this;
    var T = CAMPUS.tf(14, 62, 0.2, 0.2);
    var objs = [UI.panel(this, 8, 56, 191, 128)];
    CAMPUS.draw(this, T, { depth: 4801, mini: true }).forEach(function (o) { objs.push(o); });
    var marks = this.add.graphics().setDepth(4802);
    D.campus.buildings.forEach(function (b) {
      if (!b.home && !b.lab && !b.history && !b.shop && !b.toilet && !b.shoes && !b.hall) return;
      var x = T.X(b.x + b.w / 2), y = T.Y(b.y + b.h / 2);
      marks.fillStyle(0x2a2118, 1); marks.fillRect(x - 4, y - 4, 8, 8);
      marks.fillStyle(b.shop ? 0xff4f9a : (b.toilet ? 0x4aa3ff : 0xffb400), 1); marks.fillRect(x - 3, y - 3, 6, 6);
    });
    var you = this.add.graphics().setDepth(4803);
    you.fillStyle(0x1a1a24, 1); you.fillCircle(0, 0, 5);
    you.fillStyle(0xffffff, 1); you.fillCircle(0, 0, 3.5);
    this.tweens.add({ targets: you, scale: 1.45, duration: 450, yoyo: true, repeat: -1 });
    objs[0].setDepth(4800);
    objs.push(marks, you);
    objs.forEach(function (o) { o.setScrollFactor(0); });
    this.mini = { T: T, you: you, objs: objs };
    this.moveMiniDot();
  }

  moveMiniDot() {
    var m = this.mini, S = CAMPUS.worldTf(), p = this.player;
    m.you.setPosition(m.T.X((p.x - S.ox) / S.fx), m.T.Y(70 + (p.y - S.oy) / S.fy));
    var show = !(typeof ZOOM !== "undefined" && ZOOM.z < 1);   // zoomed out you see the real map
    m.objs.forEach(function (o) { o.setVisible(show); });
    this.moveMiniFriends(show, S);
  }

  // Online: the other players on the mini map, each in their own colour with the first letters of their friend.
  // A hollow dot = they are indoors (shown where they went in).
  moveMiniFriends(show, S) {
    var m = this.mini, self = this;
    m.friends = m.friends || {};
    var list = typeof COOP !== "undefined" && COOP.on ? COOP.players : [];
    list.forEach(function (pl) {
      if (pl.slot === COOP.me) return;
      var p = COOP.peers[pl.slot], f = m.friends[pl.slot];
      if (!p || p.cx === undefined || pl.away || !show) { if (f) { f.g.setVisible(false); f.t.setVisible(false); } return; }
      var out = String(p.w).indexOf("Campus:") === 0, col = COOP.COLORS[pl.slot % COOP.COLORS.length];
      var name = (D.heroes[pl.hero] ? D.heroes[pl.hero].name : "?").slice(0, 2).toUpperCase();
      if (!f) f = m.friends[pl.slot] = {
        g: self.add.graphics().setDepth(4804).setScrollFactor(0),
        t: UI.text(self, 0, 0, "", 7, "#ffffff", { raw: true, stroke: "#1a1a24", strokeThickness: 3 }).setOrigin(0.5, 1).setDepth(4805).setScrollFactor(0),
        key: ""
      };
      var key = out + "|" + col + "|" + name;
      if (f.key !== key) {
        f.key = key;
        f.g.clear();
        f.g.fillStyle(0x1a1a24, 1).fillCircle(0, 0, 5);
        f.g.fillStyle(col, 1).fillCircle(0, 0, 3.8);
        if (!out) f.g.fillStyle(0x1a1a24, 1).fillCircle(0, 0, 2);
        f.t.setText(name).setColor(COOP.CSS[pl.slot % COOP.CSS.length]);
      }
      var x = m.T.X((p.cx - S.ox) / S.fx), y = m.T.Y(70 + (p.cy - S.oy) / S.fy);
      f.g.setPosition(x, y).setVisible(true);
      f.t.setPosition(x, y - 4).setVisible(true);
    });
  }

  // Zoomed far out you are only a few pixels tall: a pulsing ring (always the same size on screen) shows where you are.
  markPlayer() {
    var z = this.cameras.main.zoom;
    if (z >= 0.6) { if (this.youMark) this.youMark.setVisible(false); return; }
    if (!this.youMark || !this.youMark.active) {
      var g = this.youMark = this.add.graphics().setDepth(4700);
      g.lineStyle(3, 0x1a1a24, 1); g.strokeCircle(0, 0, 11);
      g.lineStyle(2, 0xffffff, 1); g.strokeCircle(0, 0, 9);
    }
    var beat = 1 + 0.25 * Math.abs(Math.sin(this.time.now / 250));
    this.youMark.setVisible(true).setPosition(this.player.x, this.player.y - 20).setScale(beat / z);
  }

  // draw only the pieces near the camera (keeps phones smooth on a map this big)
  cull() {
    var cam = this.cameras.main, m = 120;
    var vw = cam.width / cam.zoom, vh = H / cam.zoom, cx = cam.scrollX + cam.width / 2, cy = cam.scrollY + H / 2;     // zoom.js and wide.js change these
    var x1 = cx - vw / 2 - m, y1 = cy - vh / 2 - m, x2 = cx + vw / 2 + m, y2 = cy + vh / 2 + m;
    this.pieces.forEach(function (p) { p.g.visible = p.x < x2 && p.x + p.w > x1 && p.y < y2 && p.y + p.h > y1; });
  }

  update(time, delta) {
    super.update(time, delta);
    if (!this.player) return;
    this.cull();
    this.moveMiniDot();
    this.markPlayer();
    // the roof beams turn see-through while PK is under them
    var p = this.player, k = Math.min(1, delta / 150);
    this.halls.forEach(function (hall) {
      var a = hall.area;
      var want = p.x > a.x && p.x < a.x + a.w && p.y > a.y && p.y < a.y + a.h + 20 ? 0.2 : 0.55;
      hall.roof.forEach(function (o) { o.alpha += (want - o.alpha) * k; });
    });
    CAMPUS.moveRoofs(this, delta);
  }

  useDoor(b) {
    if (b.home) {
      this.goScene("Corridor", { floor: 1, spawn: "exit" });
    } else if (b.lab) {
      this.goScene("Bldg9", { floor: 1, spawn: "exit" });
    } else if (b.history) {
      this.goScene("Bldg6", { floor: 1, spawn: "exit" });
    } else if (b.toilet) {
      this.goScene("Toilet", { spawn: "exit" });
    } else if (b.shoes) {
      this.goScene("ShoeShop");
    } else if (b.hall) {
      this.goScene("Hall");
    } else if (b.shop) {
      this.goScene("Momocha", { from: b.id });
    } else {
      var self = this;
      this.openDialog([(b.note) || (b.name.toUpperCase() + " - " + D.campus.lockedText)], function () {
        if (b.id === "dome" || b.id === "canteen") QUESTS.visit(self, b.id);
      });
    }
  }


}
