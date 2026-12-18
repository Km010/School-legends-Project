// garden.js - the school garden behind Phanurangsi (seen from the side), and the "Eco-friendly" side quest.
// Walk round the back of Phanurangsi on the campus to get in. Loads after scene-campus.js, before main.js.
//   quest flags (registry "quests"): sapling (picked up), soil (dug), planted (in toilet stall 2)
// The pictures are painted once into small canvases (1 painted pixel = 3 screen pixels, like the people).

const GARDEN = {
  W: 2400,
  // where things are on the campus, in map pixels (see D.campus)
  ENTRY: { x1: 20, x2: 242, y: 76.5 },     // walking into this strip behind Phanurangsi takes you to the garden
  BACK: [245, 90],                          // where you stand when you come back
  POT: [519, 133],                          // the pot in front of the toilets

  has: function (reg, flag) { return !!QUESTS.state(reg)[flag]; },
  active: function (reg) { return QUESTS.state(reg).jobs.eco === "active"; },

  // remember a step of the quest
  got: function (scene, flag, toast) {
    var change = {};
    change[flag] = true;
    QUESTS.set(scene.registry, change);
    SAVE.autosave(scene.registry);
    SND.sfx("join");
    scene.toast(toast);
  },

  /* ---------------- painting ---------------- */
  paint: function (scene, key, w, h, draw) {
    if (scene.textures.exists(key)) return key;
    var cv = document.createElement("canvas");
    cv.width = w; cv.height = h;
    var c = cv.getContext("2d"), seed = w * 31 + h * 7 + key.length;
    var rand = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    var r = function (col, x, y, ww, hh) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(ww)), Math.max(1, Math.round(hh))); };
    // a round blob of pixels
    r.blob = function (col, cx, cy, rx, ry) {
      for (var y = -ry; y <= ry; y++) {
        var k = Math.floor(rx * Math.sqrt(1 - (y * y) / (ry * ry + 0.01)));
        r(col, cx - k, cy + y, k * 2 + 1, 1);
      }
    };
    // a clump of leaves: dark underneath, light on top
    r.bush = function (cx, cy, rx, ry, dark, mid, light) {
      r.blob(dark, cx, cy, rx, ry);
      r.blob(mid, cx - 1, cy - 1, rx - 2, ry - 2);
      for (var i = 0; i < rx * ry / 3; i++) {
        var a = rand() * 6.28, d = Math.sqrt(rand());
        var x = cx + Math.cos(a) * d * (rx - 1), y = cy + Math.sin(a) * d * (ry - 1);
        r(y < cy ? light : dark, x, y, 2, 1);
      }
    };
    draw(r, rand, c);
    scene.textures.addCanvas(key, cv);
    return key;
  },

  // every prop: [key, painted width, painted height, painter]. They stand on their bottom edge.
  props: {
    pot: [16, 18, function (r) {
      r("#2a1810", 2, 8, 12, 2); r("#c0673f", 3, 9, 10, 8); r("#e08a5c", 4, 10, 2, 6); r("#8f4526", 11, 10, 2, 7);
      r("#5a3820", 4, 8, 8, 1);
    }],
    potplant: [16, 30, function (r) {
      r("#2a1810", 2, 20, 12, 2); r("#c0673f", 3, 21, 10, 8); r("#e08a5c", 4, 22, 2, 6); r("#8f4526", 11, 22, 2, 7);
      r("#5a3820", 4, 19, 8, 2);
      r("#3d6a1e", 7, 7, 2, 13);
      r.bush(4, 13, 4, 2, "#2f7a2f", "#4fb23f", "#7ed957"); r.bush(12, 10, 4, 2, "#2f7a2f", "#4fb23f", "#7ed957");
      r.bush(8, 5, 4, 4, "#2f7a2f", "#4fb23f", "#8ee066");
    }],
    oleander: [44, 46, function (r, rand) {      // ดอกรำเพย, the school's flower
      r("#6b4a2b", 20, 30, 3, 16); r("#6b4a2b", 26, 32, 2, 14);
      r.bush(22, 22, 19, 16, "#27602c", "#3f8f3a", "#6cbc52");
      for (var i = 0; i < 13; i++) {
        var x = 6 + rand() * 31, y = 9 + rand() * 25;
        r("#f6d32d", x, y, 3, 2); r("#f6d32d", x + 1, y + 2, 1, 1); r("#fff08a", x + 1, y, 1, 1);
      }
    }],
    banana: [56, 70, function (r) {
      [[22, 26, 44], [34, 32, 38]].forEach(function (s) { r("#5f7a37", s[0], s[1], 4, s[2]); r("#8da35a", s[0] + 1, s[1], 2, s[2]); });
      [[24, 24, -20, -8], [24, 22, -12, -18], [24, 20, 4, -18], [25, 24, 20, -12], [36, 30, 17, -4], [35, 30, -8, -14], [24, 28, -22, 6], [36, 32, 16, 10]].forEach(function (l) {
        for (var i = 0; i <= 14; i++) {
          var t = i / 14, x = l[0] + l[2] * t, y = l[1] + l[3] * t + t * t * 8, w = Math.round(Math.sin(t * 3.14) * 5) + 1;
          r("#3f8a2c", x - 1, y, 3, w); r("#5daa3c", x - 1, y - 1, 3, w - 1); r("#a8d86e", x, y, 2, 1);
        }
      });
      r("#c7c94a", 28, 34, 6, 3); r("#a8aa30", 28, 37, 5, 3); r("#c7c94a", 29, 40, 4, 3); r("#7a2f4a", 30, 44, 3, 4);
    }],
    papaya: [40, 72, function (r) {
      r("#8a7a52", 18, 18, 5, 54); r("#b5a270", 19, 18, 2, 54);
      for (var y = 24; y < 70; y += 6) r("#6f6040", 18, y, 5, 1);
      [[-16, -6], [-12, -14], [0, -17], [13, -12], [17, -3], [-15, 4], [15, 7]].forEach(function (l) {
        for (var i = 0; i <= 10; i++) r("#5f8a3a", 20 + l[0] * i / 10, 18 + l[1] * i / 10, 2, 1);
        r.bush(20 + l[0], 18 + l[1], 6, 4, "#2f6a2a", "#4d9a38", "#7cc456");
      });
      r.blob("#e8a22a", 16, 24, 3, 4); r.blob("#8db63c", 24, 25, 3, 4); r.blob("#c9c13c", 20, 30, 3, 3);
    }],
    bed_green: [62, 26, function (r, rand) {
      for (var x = 8; x < 58; x += 8) r.bush(x, 11 + rand() * 2, 6, 5, "#3e8a32", "#6fbf44", "#b4e47a");
      r("#6b4226", 2, 15, 58, 2); r("#8a3f2a", 1, 17, 60, 9);
      for (var i = 0; i < 6; i++) { r("#b5533c", 2 + i * 10, 18, 9, 3); r("#b5533c", 7 + i * 10, 22, 9, 3); }
    }],
    bed_chili: [62, 34, function (r, rand) {
      for (var x = 9; x < 56; x += 11) {
        r("#3d6a1e", x, 14, 1, 10); r.bush(x, 13, 6, 8, "#24592a", "#3e7d32", "#66a94a");
        r("#d9362b", x - 3, 14 + rand() * 4, 1, 4); r("#d9362b", x + 3, 10 + rand() * 4, 1, 4);
        if (x > 30) { r("#7a4a9e", x - 1, 17, 3, 4); r("#a06fc4", x - 1, 17, 1, 2); }
      }
      r("#6b4226", 2, 23, 58, 2); r("#8d897f", 1, 25, 60, 9); r("#b9b3a8", 2, 25, 58, 3);
      for (var i = 1; i < 6; i++) r("#8d897f", 2 + i * 10, 28, 1, 6);
    }],
    shade: [120, 78, function (r, rand) {       // a shade-net house on pipes, pots on two shelves
      for (var y = 4; y < 22; y++) for (var x = 2; x < 118; x++) if ((x + y) % 2 === 0) r(y % 6 < 3 ? "#2f4f3a" : "#3b6348", x, y + Math.round(Math.sin(x / 19) * 1.5), 1, 1);
      r("#b8bec2", 1, 3, 118, 2); r("#7d868c", 1, 22, 118, 2);
      [2, 40, 78, 115].forEach(function (x) { r("#b8bec2", x, 4, 3, 74); r("#7d868c", x + 2, 4, 1, 74); });
      [44, 64].forEach(function (y) {
        r("#8b6b47", 6, y, 108, 3); r("#5f4630", 6, y + 3, 108, 1);
        for (var x = 10; x < 108; x += 13) {
          var pot = rand() < 0.5 ? "#c0673f" : "#262626";
          r(pot, x, y - 7, 8, 7); r(pot, x - 1, y - 8, 10, 2);
          if (rand() < 0.8) r.bush(x + 4, y - 11, 5, 4, "#27602c", "#4a9a3c", "#8ccf5e");
          if (rand() < 0.3) r(rand() < 0.5 ? "#e98bb0" : "#f6d32d", x + 3, y - 13, 2, 2);
        }
      });
      for (var i = 0; i < 4; i++) { var hx = 16 + i * 27; r("#7d868c", hx, 23, 1, 6); r("#c0673f", hx - 3, 29, 7, 4); r.bush(hx, 30, 5, 2, "#2f7a2f", "#5daa3c", "#8ee066"); r("#4a9a3c", hx - 4, 33, 1, 5); r("#4a9a3c", hx + 3, 33, 1, 7); }
    }],
    tools: [56, 48, function (r) {              // hoe, spade and rake on a rack
      r("#6b4f3a", 3, 14, 3, 34); r("#6b4f3a", 50, 14, 3, 34); r("#8b6b47", 2, 18, 52, 3); r("#8b6b47", 2, 34, 52, 2);
      r("#a9743f", 13, 4, 2, 40); r("#7d868c", 10, 3, 9, 3); r("#7d868c", 10, 6, 3, 5);                 // hoe
      r("#a9743f", 27, 6, 2, 30); r("#a9743f", 24, 5, 8, 2); r("#7d868c", 23, 34, 10, 9); r("#a8b0b6", 24, 35, 3, 7); r("#7d868c", 25, 43, 6, 3);
      r("#a9743f", 42, 4, 2, 36); r("#7d868c", 36, 38, 14, 2); for (var i = 36; i < 50; i += 3) r("#7d868c", i, 40, 1, 5);
    }],
    barrow: [44, 26, function (r) {
      r.blob("#262626", 10, 20, 5, 5); r.blob("#9aa0a6", 10, 20, 2, 2);
      r("#2e8b57", 8, 6, 30, 4); r("#2e8b57", 11, 10, 25, 5); r("#2e8b57", 15, 15, 19, 3); r("#53b07c", 9, 7, 27, 1);
      r("#7d868c", 32, 16, 2, 10); r("#a9743f", 34, 9, 10, 2);
      r.blob("#5a3820", 23, 6, 12, 3); r("#8a5a33", 18, 3, 5, 1);
    }],
    soil: [66, 40, function (r, rand) {         // the heap, sacks and a shovel stuck in it
      r("#cfc9b8", 2, 18, 15, 22); r("#e9e4d4", 3, 19, 11, 20); r("#b7b09c", 5, 17, 9, 3); r("#4a9a3c", 6, 27, 6, 4);
      r("#cfc9b8", 14, 26, 14, 14); r("#e9e4d4", 15, 27, 10, 12); r("#2e8b57", 17, 31, 6, 3);
      for (var y = 0; y < 18; y++) { var w = 9 + y * 1.1; r("#5a3820", 43 - w, 22 + y, w * 2, 1); }
      for (var i = 0; i < 70; i++) { var yy = 24 + rand() * 15, ww = 7 + (yy - 22) * 1.1; r(rand() < 0.5 ? "#8a5a33" : "#3b2413", 43 - ww + rand() * ww * 2, yy, 2, 1); }
      r("#a9743f", 46, 4, 2, 20); r("#a9743f", 43, 3, 8, 2); r("#7d868c", 43, 22, 8, 6); r("#a8b0b6", 44, 22, 2, 5);
    }],
    tap: [52, 40, function (r) {                // the water jar, the tap and a hose
      r.blob("#4a2a18", 14, 26, 12, 13); r.blob("#7a4b2a", 13, 25, 10, 11); r("#c99a45", 3, 22, 22, 3); r("#a06a3c", 6, 17, 3, 16); r("#4a2a18", 7, 12, 14, 3); r("#5e9c9a", 9, 12, 10, 1);
      r("#9aa0a6", 42, 8, 3, 32); r("#9aa0a6", 37, 8, 6, 3); r("#c9a13a", 41, 5, 5, 3); r("#8fd0ff", 38, 12, 1, 3);
      for (var i = 0; i < 3; i++) { r("#2f7fc1", 28 + i, 32 + i * 2, 20 - i * 2, 2); }
      r("#2f7fc1", 46, 22, 2, 14); r("#5aa6e0", 30, 32, 14, 1);
    }],
    drums: [46, 36, function (r) {              // compost drums
      [[2, 6], [24, 10]].forEach(function (d) {
        var x = d[0], y = d[1];
        r("#1c4c86", x, y, 20, 36 - y); r("#2766b0", x + 1, y + 1, 17, 36 - y - 2); r("#4a8ad0", x + 3, y + 3, 3, 36 - y - 6);
        r("#1c4c86", x - 1, y, 22, 3); r("#1c4c86", x, y + 10, 20, 2); r("#1c4c86", x, y + 18, 20, 2);
      });
      r("#e9e4d4", 8, 20, 9, 6); r("#4a9a3c", 10, 21, 5, 3);
      r.bush(22, 7, 5, 3, "#3d6a1e", "#6fbf44", "#b4e47a");
    }],
    bench: [60, 34, function (r, rand) {
      r("#8b6b47", 2, 18, 56, 3); r("#8b6b47", 2, 24, 56, 2); r("#5f4630", 5, 21, 3, 13); r("#5f4630", 52, 21, 3, 13);
      for (var x = 5; x < 52; x += 11) {
        var col = rand() < 0.5 ? "#c0673f" : "#262626";
        r(col, x, 11, 8, 7); r(col, x - 1, 10, 10, 2);
        r.bush(x + 4, 6, 5, 5, "#27602c", "#4a9a3c", "#8ccf5e");
      }
      r("#3c9d6b", 24, 27, 11, 7); r("#3c9d6b", 35, 26, 7, 2); r("#2c7a52", 26, 25, 7, 2);
    }],
    tyres: [50, 22, function (r) {              // painted tyres in school green and yellow
      [[10, "#2e8b57", "#e98bb0"], [27, "#f2c230", "#d9362b"], [42, "#2e8b57", "#ffffff"]].forEach(function (t, i) {
        var x = t[0];
        r.bush(x, 8, 7, 5, "#27602c", "#4a9a3c", "#8ccf5e"); r(t[2], x - 3, 6, 2, 2); r(t[2], x + 2, 4, 2, 2); r(t[2], x, 9, 2, 2);
        r.blob(t[1], x, 16, 8, 5); r.blob("#2b2b2b", x, 13, 5, 1);
      });
    }],
    grass: [34, 22, function (r, rand) {        // lemongrass
      for (var i = 0; i < 46; i++) {
        var x = 17 + (rand() - 0.5) * 8, lean = (rand() - 0.5) * 30, h = 8 + rand() * 13;
        for (var j = 0; j < h; j++) { var t = j / h; r(rand() < 0.3 ? "#c6de8c" : "#9bbf6a", x + lean * t * t, 20 - j, 1, 1); }
      }
      r("#e6e3c3", 13, 19, 9, 3);
    }],
    sign: [50, 34, function (r) {
      r("#6b4f3a", 7, 14, 3, 20); r("#6b4f3a", 40, 14, 3, 20);
      r("#173f27", 0, 2, 50, 22); r("#2e7d46", 2, 4, 46, 18); r("#f2c230", 2, 4, 46, 2);
    }],
    sala: [130, 92, function (r) {              // a little pavilion over the lotus pond
      r.blob("#6b5a44", 65, 82, 64, 9); r.blob("#3f7c7a", 65, 81, 60, 7); r.blob("#5e9c9a", 62, 80, 50, 5);
      r("#8b6b47", 30, 68, 72, 5); r("#5f4630", 30, 73, 72, 2);
      [33, 55, 76, 96].forEach(function (x) { r("#efe7d6", x, 34, 3, 36); r("#c9bfa6", x + 2, 34, 1, 36); });
      r("#efe7d6", 33, 56, 66, 2); for (var i = 37; i < 96; i += 6) r("#efe7d6", i, 58, 1, 10);
      for (var y = 0; y < 26; y++) { var w = 6 + y * 1.6; r(y % 4 === 3 ? "#7a2a20" : "#a5422f", 66 - w, 8 + y, w * 2, 1); }
      r("#f2c230", 22, 33, 89, 3); r("#f2c230", 65, 0, 3, 9); r("#a5422f", 21, 30, 4, 3); r("#a5422f", 108, 30, 4, 3);
      [[12, 82], [23, 86], [108, 83], [119, 80], [95, 87]].forEach(function (p, i) {
        r.blob("#2f7a3a", p[0], p[1], 6, 2); r("#4a9a3c", p[0] - 3, p[1] - 1, 5, 1);
        if (i % 2 === 0) { r("#e98bb0", p[0] - 1, p[1] - 6, 4, 4); r("#ffc6da", p[0], p[1] - 7, 2, 3); }
      });
    }],
    flowers: [60, 26, function (r, rand) {
      for (var x = 8; x < 54; x += 9) r.bush(x, 20, 9, 8, "#1f5226", "#33772f", "#58a843");
      var cols = ["#ff8a3d", "#f06a9a", "#9a74d8", "#f6d32d", "#e4513c"];
      for (var i = 0; i < 16; i++) {
        var fx = 4 + rand() * 50, fy = 8 + rand() * 12, c = cols[Math.floor(rand() * cols.length)];
        r(c, fx, fy + 1, 4, 2); r(c, fx + 1, fy, 2, 4); r("#fff3b0", fx + 1, fy + 1, 2, 2);
      }
    }]
  },

  // put a prop on the map, standing on (x, y)
  put: function (scene, name, x, y, depth) {
    var p = GARDEN.props[name];
    var key = GARDEN.paint(scene, "gd_" + name, p[0], p[1], p[2]);
    return scene.add.image(x, y, key).setOrigin(0.5, 1).setScale(3).setDepth(depth === undefined ? y : depth);
  },

  // sky, the back wall of Phanurangsi (as long as the whole garden) and the ground
  backdrop: function (scene) {
    var w = GARDEN.W / 3, h = 200;
    var key = GARDEN.paint(scene, "gd_back", w, h, function (r, rand) {
      // morning sky and soft clouds
      ["#7fc4ee", "#8fcdf1", "#9fd6f3", "#b2def4", "#c6e7f5"].forEach(function (col, i) { r(col, 0, i * 6, w, 6); });
      for (var i = 0; i < 18; i++) { var cx = rand() * w, cy = 4 + rand() * 14; r.blob("#ffffff", cx, cy, 8 + rand() * 9, 3); r.blob("#ffffff", cx + 6, cy - 2, 6, 3); }
      // the pink building
      var top = 24;
      r("#8f5560", 0, top - 5, w, 2); r("#b5483f", 0, top - 3, w, 5); r("#d8736a", 0, top - 3, w, 1);
      r("#e8a0ac", 0, top + 2, w, 116 - top);
      for (var s = 0; s < 1100; s++) r(rand() < 0.5 ? "#e198a5" : "#efabb6", rand() * w, top + 3 + rand() * (112 - top), 2, 1);
      [56, 88].forEach(function (ly) { r("#f4efe6", 0, ly, w, 3); r("#c97c8c", 0, ly + 3, w, 2); });
      for (var x = 8; x < w - 20; x += 27) {
        [32, 64, 94].forEach(function (wy, floor) {
          var hh = floor === 2 ? 14 : 18;
          r("#c97c8c", x - 2, wy - 2, 21, hh + 5); r("#f4efe6", x - 1, wy - 1, 19, hh + 2);
          r("#3e5563", x, wy, 17, hh); r("#5c7b8c", x + 1, wy + 1, 6, hh - 2); r("#a9cbd8", x + 2, wy + 2, 1, 6);
          r("#f4efe6", x + 8, wy, 1, hh); r("#f4efe6", x, wy + 6, 17, 1);
          r("#d9d2c4", x - 2, wy + hh + 1, 21, 2);
        });
      }
      for (var p = 3; p < w; p += 108) { r("#9aa0a6", p, top + 2, 3, 114 - top); r("#c3cad4", p, top + 2, 1, 114 - top); r("#6c7278", p - 1, 60, 5, 2); r("#6c7278", p - 1, 100, 5, 2); }
      // a low hedge along the foot of the wall
      for (var b = 0; b < w; b += 9) r.bush(b + rand() * 4, 117, 8, 6 + rand() * 3, "#2b5f2c", "#3f8f3a", "#6cbc52");
      // grass, then the dirt path
      r("#6da544", 0, 119, w, h - 119); r("#5a8f38", 0, 119, w, 4);
      for (var g = 0; g < 1500; g++) { var gy = 122 + rand() * (h - 124); r(rand() < 0.5 ? "#85bd55" : "#578a36", rand() * w, gy, 1, 2); }
      for (var x2 = 0; x2 < w; x2 += 2) {
        var up = 140 + Math.sin(x2 / 23) * 4 + Math.sin(x2 / 7) * 1.5, dn = 171 + Math.sin(x2 / 31) * 5 + Math.sin(x2 / 9) * 1.5;
        r("#8f6c42", x2, up - 1, 2, dn - up + 3); r("#c3a06b", x2, up, 2, dn - up);
      }
      for (var d = 0; d < 700; d++) r(rand() < 0.5 ? "#a98553" : "#dcbe8a", rand() * w, 142 + rand() * 27, 2, 1);
      // the back gate you came in by
      r("#4a3426", 2, 86, 20, 34); r("#8ad0f0", 4, 88, 16, 30); r("#2f7a3a", 4, 88, 2, 30); r("#2f7a3a", 11, 88, 2, 30); r("#2f7a3a", 18, 88, 2, 30);
      // stone edge at the front
      r("#3b3330", 0, 193, w, 7);
      for (var e = 0; e < w; e += 9) { r("#6f6660", e, 194, 8, 4); r("#8d847c", e, 194, 8, 1); }
    });
    scene.add.image(0, 0, key).setOrigin(0, 0).setScale(3).setDepth(-10);
  }
};

class GardenScene extends MapScene {
  constructor() { super("Garden"); }

  create(data) {
    this.setup(data, {
      place: { id: "garden", floor: 0 },
      label: "SCHOOL GARDEN",
      bounds: { x1: 50, y1: 396, x2: GARDEN.W - 50, y2: 540 },
      scale: 3, foot: { w: 22, h: 12 }, speed: 200
    });
    var self = this;
    this.scrolls = true;                  // wider than the screen: the guide arrow points from beside you (quests.js)
    GARDEN.backdrop(this);

    // the back row of plants (behind where you walk)
    [["oleander", 200, 384], ["banana", 350, 390], ["bed_green", 530, 392], ["bed_chili", 730, 392], ["shade", 1030, 390],
     ["grass", 1235, 388], ["tools", 1330, 390], ["tap", 1660, 390], ["drums", 1810, 390], ["bench", 1960, 390],
     ["papaya", 2075, 386], ["sala", 2245, 392], ["oleander", 868, 372], ["papaya", 1760, 368]].forEach(function (p) {
      GARDEN.put(self, p[0], p[1], p[2]);
    });
    // things standing in the middle, which you walk around
    [["soil", 1500, 446, 180], ["barrow", 1140, 436, 110], ["tyres", 640, 520, 120]].forEach(function (p) {
      GARDEN.put(self, p[0], p[1], p[2]);
      self.solids.push({ x: p[1] - p[3] / 2, y: p[2] - 22, w: p[3], h: 22 });
    });
    // flowers along the front edge
    [110, 330, 900, 1250, 1720, 2000, 2330].forEach(function (x, i) { GARDEN.put(self, "flowers", x, 596 + (i % 2) * 6, 3000); });
    // the signboard
    GARDEN.put(this, "sign", 450, 404);
    UI.text(this, 450, 341, "ECO GARDEN", 8, "#fff4c2").setOrigin(0.5).setDepth(405);

    var spot = function (tag, name, x, y, top, act) { self.interactables.push({ x: x, y: y, tag: tag, name: name, top: top, act: act }); };
    var say = function (lines) { return function () { self.openDialog(lines); }; };
    spot("leave", "LEAVE THE GARDEN", 70, 440, 330, function () { self.goScene("Campus", { spawn: "garden" }); });
    spot("soil", "LOOK AT THE SOIL", 1500, 462, 318, function () { self.useSoil(); });
    spot("oleander", "LOOK AT THE YELLOW FLOWERS", 200, 404, 250, say(["Yellow oleander: the school flower.", "Pretty to look at. Do not eat it."]));
    spot("beds", "LOOK AT THE VEGETABLE BEDS", 630, 404, 300, say(["Morning glory, chilies and eggplants.", "Somebody waters these every morning."]));
    spot("shade", "LOOK AT THE PLANT HOUSE", 1030, 404, 170, say(["Rows of little pots under a shade net.", "Every pot has a class number on it."]));
    spot("tools", "LOOK AT THE GARDEN TOOLS", 1330, 404, 250, say(["A hoe, a spade and a rake.", "All put back where they belong. Suspicious."]));
    spot("compost", "LOOK AT THE COMPOST", 1810, 404, 285, say(["Compost drums. Canteen leftovers become soil.", "Hold your breath and close the lid."]));
    spot("sala", "LOOK AT THE LOTUS POND", 2245, 408, 130, say(["A little pavilion over the water.", "The best nap spot in the school. Teachers know it too."]));

    var back = data && data.spawn === "stairs";          // CONTINUE from the title screen
    this.makePlayer(back ? 120 : 140, 460);
    this.finish(data);
    var cam = this.cameras.main;
    cam.setBounds(0, 0, GARDEN.W, H);
    cam.startFollow(this.player, true);
    if (!data || !data.quiet) this.time.delayedCall(250, function () { if (!self.dlg && !self.pause) self.toast("SCHOOL GARDEN"); });
  }

  useSoil() {
    var reg = this.registry;
    if (GARDEN.active(reg) && !GARDEN.has(reg, "soil")) {
      GARDEN.got(this, "soil", GARDEN.has(reg, "sapling") ? "GOT SOIL! PLANT IT IN THE TOILET." : "GOT SOIL! NOW THE PLANT BY THE TOILETS.");
    } else {
      this.openDialog(GARDEN.has(reg, "soil") ? ["A good heap of dark soil. You already took what you need."] : ["A heap of dark soil and a shovel.", "It smells like rain."]);
    }
  }
}

/* ---------------- on the campus: the pot by the toilets and the way round the back of Phanurangsi ---------------- */
(function () {
  var oldCreate = CampusScene.prototype.create;
  CampusScene.prototype.create = function (data) {
    this.gardenArmed = false;            // armed once you stand outside the strip, so coming back never bounces you
    this.potImg = null;
    oldCreate.apply(this, arguments);
    var self = this, T = this.T, reg = this.registry;

    var px = T.X(GARDEN.POT[0]), py = T.Y(GARDEN.POT[1]);
    var picked = function () { return GARDEN.has(reg, "sapling") || GARDEN.has(reg, "planted"); };
    this.potImg = GARDEN.put(this, picked() ? "pot" : "potplant", px, py);
    GARDEN.paint(this, "gd_pot", GARDEN.props.pot[0], GARDEN.props.pot[1], GARDEN.props.pot[2]);
    this.solids.push({ x: px - 18, y: py - 16, w: 36, h: 16 });
    this.interactables.push({
      x: px, y: py + 14, tag: "b:pot", name: "LOOK AT THE POT", top: py - 96,
      act: function () {
        if (GARDEN.active(reg) && !picked()) {
          self.potImg.setTexture("gd_pot");
          GARDEN.got(self, "sapling", GARDEN.has(reg, "soil") ? "GOT THE PLANT! PLANT IT IN THE TOILET." : "GOT THE PLANT! NOW SOIL FROM THE GARDEN.");
        } else {
          self.openDialog(picked() ? ["An empty pot. The plant has a new home now."] : ["A little sapling in a pot.", "It looks like it wants a better home."]);
        }
      }
    });

    // the way in: a sign at the end of the alley; walking behind the building takes you there
    var sx = T.X(GARDEN.BACK[0]), sy = T.Y(81);
    UI.text(this, sx - 100, T.Y(73.5), "< SCHOOL GARDEN", 9, "#fff4c2", { backgroundColor: "#2e7d46", padding: { x: 6, y: 4 } }).setOrigin(0.5).setDepth(3000);
    this.interactables.push({ x: sx, y: sy, tag: "b:garden", name: "GO ROUND THE BACK - SCHOOL GARDEN", top: sy - 60, act: function () { self.goScene("Garden"); } });

    if (data && data.spawn === "garden") {
      var p = this.player, gx = T.X(GARDEN.BACK[0]), gy = T.Y(GARDEN.BACK[1]);
      p.x = gx; p.y = gy;
      p.img.setPosition(gx, gy); p.shadow.setPosition(gx, gy - 1); p.tag.setPosition(gx, gy - p.lift);
      this.trail = [{ x: gx, y: gy }];
      this.followers.forEach(function (f) { f.a.x = gx; f.a.y = gy; });
      this.cameras.main.centerOn(gx, gy);
    }
  };

  var oldUpdate = CampusScene.prototype.update;
  CampusScene.prototype.update = function (time, delta) {
    oldUpdate.apply(this, arguments);
    var p = this.player;
    if (!p || !this.T) return;
    var T = this.T, E = GARDEN.ENTRY;
    var inside = p.y < T.Y(E.y) && p.x > T.X(E.x1) && p.x < T.X(E.x2);
    if (!inside) this.gardenArmed = true;
    else if (this.gardenArmed && this.keyStack.length === 1 && !this.leaving && !this.dlg) this.goScene("Garden");
  };
})();
