// shoeshop.js - inside Duke's Shoe Shop, and the "Shoe Shine" side quest: polish four shoes on the bench
// by moving the mouse (or a finger) left and right. Loads after garden.js, before main.js.
//   quest flag (registry "quests"): shined (all four done)
// Pictures are painted once into small canvases with GARDEN.paint (1 painted pixel = 3 screen pixels in the room).

const SHOP = {
  REACH: 55,              // how far to each side the cloth cleans (screen pixels)
  SPECK: 340,             // how much rubbing one speck of dirt needs (a swing over it gives 110: about 4 swings)
  KEY_SPEED: 620,         // the cloth with the arrow keys, pixels a second

  active: function (reg) { var q = QUESTS.state(reg); return q.jobs.polish === "active" && !q.shined; },

  /* ---------------- the room ---------------- */
  // one row of little shoes on a shelf (painted pixels). odd: the second shoe grows grass, or is rotten
  shelf: function (r, rand, x, y, w, odd) {
    r("#5a3a22", x, y, w, 3); r("#8a5c34", x, y, w, 1); r("#3b2516", x, y + 3, w, 2);
    var cols = ["#1c1c22", "#7a4222", "#b93a32", "#e8e2d4", "#2f5f9e", "#d8a22c", "#5b3a78"];
    for (var sx = x + 2, i = 0; sx + 13 < x + w; sx += 16, i++) {
      var col = cols[Math.floor(rand() * cols.length)];
      if (i === 1 && odd === "rotten") col = "#6b7a2e";
      r(col, sx, y - 6, 8, 5); r(col, sx + 6, y - 4, 6, 3); r("#ffffff", sx + 1, y - 5, 3, 1);
      r("#d8d0c0", sx, y - 1, 13, 1);
      if (i === 1 && odd === "grass") { r("#4a9a3c", sx + 1, y - 10, 1, 5); r("#6cbc52", sx + 3, y - 12, 1, 7); r("#4a9a3c", sx + 5, y - 9, 1, 4); r("#6cbc52", sx + 6, y - 11, 1, 6); }
      if (i === 1 && odd === "rotten") { r("#3f4a1a", sx + 3, y - 3, 3, 2); r("#1a1a12", sx + 9, y - 12, 2, 1); r("#1a1a12", sx + 12, y - 9, 2, 1); r("#1a1a12", sx + 2, y - 11, 2, 1); }   // flies
    }
  },

  room: function (scene) {
    var key = GARDEN.paint(scene, "shop_room", 356, 200, function (r, rand) {
      // the wall: teal paint over wooden boards
      r("#2f6f76", 0, 0, 356, 86); r("#3b8189", 0, 0, 356, 50);
      for (var s = 0; s < 500; s++) r(rand() < 0.5 ? "#347880" : "#448e96", rand() * 356, rand() * 60, 2, 1);
      r("#c9a05c", 0, 60, 356, 2);
      r("#6b4527", 0, 62, 356, 24);
      for (var x = 0; x < 356; x += 14) { r("#553620", x, 62, 1, 24); r("#80542f", x + 1, 62, 1, 24); }
      r("#3b2516", 0, 83, 356, 3);
      // the floor boards
      for (var j = 0; j < 14; j++) {
        var y = 86 + j * 9;
        r(j % 2 ? "#a4713f" : "#9a6a3b", 0, y, 356, 9); r("#7d5430", 0, y + 8, 356, 1);
        for (var bx = (j * 37) % 53; bx < 356; bx += 53) r("#7d5430", bx, y, 1, 8);
      }
      // the sign board
      r("#2a1810", 120, 17, 116, 22); r("#e8c46a", 122, 19, 112, 18); r("#4a2816", 124, 21, 108, 14);
      // shelves of shoes
      SHOP.shelf(r, rand, 46, 34, 66); SHOP.shelf(r, rand, 46, 54, 66, "grass");
      SHOP.shelf(r, rand, 244, 34, 66, "rotten"); SHOP.shelf(r, rand, 244, 54, 66);
      // the door you came in by
      r("#2a1810", 6, 22, 32, 66); r("#7a4a28", 8, 24, 28, 62); r("#8ad0f0", 12, 28, 20, 24); r("#c8ecfa", 14, 30, 3, 16);
      r("#7a4a28", 21, 28, 2, 24); r("#e8c46a", 30, 58, 3, 3);
      // a round mirror and a poster
      r.blob("#c9a05c", 331, 36, 13, 15); r.blob("#a9d3df", 331, 36, 11, 13); r("#e4f6fa", 325, 29, 2, 9); r("#e4f6fa", 328, 27, 1, 5);
      r("#2a1810", 122, 44, 30, 14); r("#f4ead2", 123, 45, 28, 12);
      // a rug under the bench
      r("#7a2a2a", 112, 120, 90, 34); r("#a8403a", 115, 123, 84, 28); r("#e8c46a", 118, 126, 78, 1); r("#e8c46a", 118, 147, 78, 1);
    });
    scene.add.image(0, 0, key).setOrigin(0, 0).setScale(3).setDepth(-10);
    UI.text(scene, 534, 84, "DUKE'S SHOE SHOP", 12, "#ffd866").setOrigin(0.5).setDepth(-5);
    UI.text(scene, 411, 153, "NO REFUNDS", 7, "#8a2c22").setOrigin(0.5).setDepth(-5);
  },

  // the things that stand on the floor: [painted width, painted height, painter]
  props: {
    bench: [60, 34, function (r) {
      r("#3b2516", 2, 14, 56, 6); r("#a8713f", 3, 14, 54, 4); r("#c99058", 3, 14, 54, 1);
      r("#5a3a22", 5, 20, 5, 14); r("#5a3a22", 50, 20, 5, 14); r("#6b4527", 8, 25, 44, 3);
      r("#1c1c22", 9, 9, 12, 5); r("#8a8f9a", 9, 8, 12, 2); r("#e8c46a", 12, 11, 6, 1);                 // a tin of polish
      r("#c99058", 26, 8, 14, 3); r("#2a1810", 27, 11, 12, 3); for (var x = 27; x < 39; x += 2) r("#4a3426", x, 11, 1, 3);   // a brush
      r("#e8e2d4", 44, 10, 11, 4); r("#c9c2b0", 46, 9, 6, 1); r("#8a8f9a", 49, 12, 4, 2);                // a cloth
    }],
    counter: [64, 40, function (r) {
      r("#3b2516", 0, 10, 64, 30); r("#8a5c34", 2, 14, 60, 24); r("#a8713f", 0, 10, 64, 4); r("#c99058", 0, 10, 64, 1);
      for (var x = 6; x < 58; x += 18) { r("#6b4527", x, 18, 14, 16); r("#80542f", x + 1, 19, 12, 1); }
      r("#2a2a34", 38, 0, 18, 10); r("#55596a", 39, 1, 16, 4); r("#9ad8a0", 41, 2, 8, 2); r("#e8c46a", 40, 7, 14, 1);   // the cash box
      r("#b93a32", 8, 5, 10, 5); r("#b93a32", 15, 7, 7, 3); r("#ffffff", 9, 6, 3, 1); r("#e8e2d4", 8, 10, 14, 1);       // a shoe on show
    }],
    boxes: [30, 32, function (r) {
      [[2, 22, 26, "#c98c4a"], [5, 12, 22, "#b93a32"], [3, 3, 20, "#2f5f9e"]].forEach(function (b) {
        r("#2a1810", b[0] - 1, b[1] - 1, b[2] + 2, 11); r(b[3], b[0], b[1], b[2], 9);
        r("#ffffff", b[0] + 3, b[1] + 3, 7, 3); r("#2a1810", b[0], b[1] + 2, b[2], 1);
      });
    }]
  },

  put: function (scene, name, x, y) {
    var p = SHOP.props[name];
    var key = GARDEN.paint(scene, "shop_" + name, p[0], p[1], p[2]);
    return scene.add.image(x, y, key).setOrigin(0.5, 1).setScale(3).setDepth(y);
  },

  /* ---------------- the four shoes (close up, 1 painted pixel = 5 screen pixels) ---------------- */
  SHOES: [
    { name: "SCHOOL SHOE", main: "#17171f", dark: "#0b0b10", light: "#3d3d52", shine: "#c9cfe8", sole: "#2a2622", lace: "#4a4a5a" },
    { name: "BROWN LOAFER", main: "#7a3f1c", dark: "#4e2710", light: "#a8602f", shine: "#f4cf9a", sole: "#3a2416", strap: "#5c2e14" },
    { name: "STRAP SHOE", main: "#23202c", dark: "#100e16", light: "#4c465e", shine: "#d8d2f0", sole: "#3a3038", strap: "#14121a", buckle: "#e8c46a", low: true },
    { name: "RED SNEAKER", main: "#b42e2a", dark: "#7c1a1c", light: "#dc5347", shine: "#ffc9bc", sole: "#eee8da", lace: "#f6f2e6", high: true }
  ],
  SW: 112, SH: 60, CY: 312,          // the close-up: painted size, and where its middle sits

  shoe: function (scene, i) {
    var p = SHOP.SHOES[i];
    return GARDEN.paint(scene, "shop_shoe" + i, SHOP.SW, SHOP.SH, function (r) {
      var row = function (col, y, x1, x2) { r(col, x1, y, x2 - x1, 1); };
      // the outline of a shoe seen from the side, heel on the left, toe on the right: [y, from, to]
      var top = p.high ? 6 : (p.low ? 26 : 16), rows = [];
      for (var y = top; y < 48; y++) {
        var back = 12 - Math.round(Math.sin(Math.min(1, (y - top) / 26) * Math.PI) * 3);
        var front;
        if (y < 30) front = 46 + Math.round((y - top) * (p.high ? 1.2 : 0.7));       // the ankle and the tongue
        else front = Math.min(104, 58 + Math.round(Math.pow((y - 30) / 12, 0.6) * 46));     // the long round toe
        rows.push([y, back, front]);
      }
      rows.forEach(function (w) { row(p.dark, w[0], w[1] - 1, w[2] + 1); });
      rows.forEach(function (w) { row(p.main, w[0], w[1], w[2]); });
      row(p.dark, top - 1, rows[0][1], rows[0][2]);
      // light along the top, shadow along the bottom
      rows.forEach(function (w, n) {
        r(p.light, w[2] - 4, w[0], 3, 1);
        if (n < 2) row(p.light, w[0], w[1] + 2, w[2] - 2);
        if (w[0] > 43) row(p.dark, w[0], w[1], w[2]);
      });
      r("#0d0a0c", 16, top, 24, 3); r(p.light, 16, top + 3, 24, 1);          // where the foot goes in
      r(p.dark, 70, 34, 1, 12); r(p.dark, 71, 33, 8, 1);                     // the toe cap seam
      r(p.light, 72, 35, 24, 2); r(p.shine, 80, 36, 9, 1);
      r(p.dark, 14, 36, 22, 1);                                              // the heel seam
      if (p.lace) for (var l = 0; l < (p.high ? 6 : 4); l++) {
        var ly = (p.high ? 10 : 20) + l * 4, lx = 40 + l * (p.high ? 3 : 4);
        r(p.lace, lx, ly, 9, 2); r(p.dark, lx + 9, ly + 1, 2, 2);
      }
      if (p.strap && !p.low) { r(p.strap, 44, 27, 20, 7); r(p.light, 44, 27, 20, 1); r(p.dark, 50, 30, 8, 2); }     // the loafer band
      if (p.low) { r(p.strap, 36, 18, 6, 14); r(p.light, 36, 18, 1, 14); r(p.strap, 36, 18, 14, 3); r(p.buckle, 36, 24, 6, 5); r(p.strap, 38, 25, 2, 3); }
      if (p.high) { r("#f6f2e6", 16, 24, 9, 9); r(p.main, 18, 26, 5, 5); r("#f6f2e6", 24, 38, 40, 2); }
      // the sole and the heel
      r("#0d0a0c", 8, 48, 98, 7); r(p.sole, 9, 48, 96, 5); r("#ffffff", 40, 49, 58, 1);
      r("#0d0a0c", 9, 55, 26, 4); r(p.sole, 10, 55, 24, 2);
      for (var t = 40; t < 100; t += 6) r("#0d0a0c", t, 52, 3, 2);
    });
  },

  // the cloth, held in a hand, and a speck of dirt
  tools: function (scene) {
    GARDEN.paint(scene, "shop_cloth", 24, 34, function (r) {
      r.blob("#8a8272", 12, 10, 11, 9); r.blob("#efe9da", 12, 9, 10, 8); r("#d6cfbc", 4, 11, 16, 2); r("#ffffff", 6, 4, 8, 2); r("#c9c2ae", 9, 14, 9, 2);
      r("#8a5030", 6, 17, 13, 12); r("#e8ac7c", 7, 16, 11, 12); r("#f4c49a", 8, 17, 3, 8);
      for (var f = 0; f < 4; f++) { r("#e8ac7c", 6 + f * 3, 13, 3, 5); r("#8a5030", 6 + f * 3 + 2, 14, 1, 4); }
      r("#3a4a86", 6, 28, 13, 6); r("#5468b4", 7, 28, 11, 2);
    });
    GARDEN.paint(scene, "shop_dirt", 14, 12, function (r, rand) {
      r.blob("#8a7458", 7, 6, 6, 4); r.blob("#a08a68", 5, 5, 3, 2);
      for (var i = 0; i < 26; i++) r(rand() < 0.5 ? "#c2ac84" : "#6a563e", rand() * 13, rand() * 11, 1, 1);
    });
    GARDEN.paint(scene, "shop_spark", 9, 9, function (r) {
      r("#fff6c4", 4, 0, 1, 9); r("#fff6c4", 0, 4, 9, 1); r("#ffffff", 3, 3, 3, 3);
    });
  },

  // the picture on the quest board note
  boardPicture: function (scene) { return SHOP.shoe(scene, 0); },

  /* ---------------- the cut-scene at the bench ---------------- */
  // Everything is drawn over the room with depths above 8000, so menus and wide screens leave it where it is.
  polish: function (scene) {
    if (scene.shine) return;
    SHOP.tools(scene);
    if (typeof ZOOM !== "undefined") ZOOM.reset();
    var S = { i: 0, specks: [], objs: [], shoeObjs: [], x: W / 2, y: 330, dir: 0, travel: 0, last: null, busy: true, t: 0 };
    scene.shine = S;
    scene.bubble.setVisible(false);
    LINEUP.pad(scene, true);                               // on a phone: the walking stick gets out of the way
    var add = function (o, d) { o.setDepth(d).setScrollFactor(0); S.objs.push(o); return o; };
    var shade = add(scene.add.rectangle(W / 2, H / 2, 1100, 700, 0x000000, 0.86), 8300).setInteractive();
    var bars = [add(scene.add.rectangle(W / 2, -32, 1100, 64, 0x000000), 8600), add(scene.add.rectangle(W / 2, H + 32, 1100, 64, 0x000000), 8600)];
    bars[0].__film = bars[1].__film = true;
    scene.tweens.add({ targets: bars[0], y: 30, duration: 380, ease: "Sine.easeInOut" });
    scene.tweens.add({ targets: bars[1], y: H - 30, duration: 380, ease: "Sine.easeInOut" });
    // the work table and the lamp light on it
    add(scene.add.ellipse(W / 2, 300, 760, 420, 0xffd890, 0.12), 8310);
    add(scene.add.rectangle(W / 2, 455, 700, 24, 0xa8713f).setStrokeStyle(4, 0x3b2516), 8320);
    add(scene.add.rectangle(W / 2, 446, 700, 6, 0xc99058), 8321);
    S.count = add(UI.text(scene, W / 2, 92, "", 14, UI.GOLD, { stroke: "#1a1a24", strokeThickness: 5 }).setOrigin(0.5), 8610);
    S.name = add(UI.text(scene, W / 2, 122, "", 9, "#ffffff").setOrigin(0.5), 8610);
    add(scene.add.rectangle(W / 2, 492, 366, 24, 0x14142b).setStrokeStyle(3, 0xf4e9c8), 8500);
    S.bar = add(scene.add.rectangle(W / 2 - 178, 492, 356, 16, 0xffd866).setOrigin(0, 0.5), 8501);
    S.help = add(UI.text(scene, W / 2, 522, TOUCH.on ? "SWIPE LEFT AND RIGHT TO POLISH" : "MOVE THE MOUSE LEFT AND RIGHT TO POLISH", 9, "#ffffff").setOrigin(0.5), 8610);
    var quit = add(UI.text(scene, W - 24, 92, TOUCH.on ? "B: STOP" : "ESC: STOP", 9, "#ff8a80", { backgroundColor: "#14142b", padding: { x: 8, y: 6 } }).setOrigin(1, 0.5), 8620);
    quit.setInteractive({ useHandCursor: true }).on("pointerdown", function () { SHOP.stop(scene); });
    S.cloth = add(scene.add.image(S.x, S.y, "shop_cloth").setScale(5).setOrigin(0.5, 0.3), 8450);

    S.keys = UI.pushKeys(scene, function (k) { if (k === "ESC" || k === "P" || k === "Q") SHOP.stop(scene); });
    var move = function (p) {
      var v = p.positionToCamera(scene.cameras.main);
      SHOP.rub(scene, v.x, v.y);
    };
    var lift = function () { if (scene.shine) scene.shine.last = null; };       // a new touch starts afresh (no jump)
    var down = function (p) { lift(); move(p); };
    scene.input.on("pointermove", move).on("pointerdown", down).on("pointerup", lift).on("gameout", lift);
    var tick = function (time, delta) { SHOP.tick(scene, delta); };
    scene.events.on("update", tick);
    var away = function () { SHOP.close(scene, true); };
    scene.events.once("shutdown", away);
    S.off = function () {
      scene.input.off("pointermove", move).off("pointerdown", down).off("pointerup", lift).off("gameout", lift);
      scene.events.off("update", tick);
      scene.events.off("shutdown", away);
    };
    SND.sfx("whoosh");
    SHOP.next(scene, 0);
  },

  // bring shoe number i onto the table, dirty
  next: function (scene, i) {
    var S = scene.shine;
    S.i = i; S.busy = true; S.specks = []; S.last = null; S.dir = 0; S.travel = 0;
    var key = SHOP.shoe(scene, i), cx = W / 2, cy = SHOP.CY;
    var add = function (o, d) { o.setDepth(d).setScrollFactor(0); S.objs.push(o); S.shoeObjs.push(o); return o; };
    S.shoeObjs = [];
    var shoe = add(scene.add.image(cx + 700, cy, key).setScale(5), 8400);
    S.shoe = shoe;
    S.count.setText(LANG.tr("SHOE") + " " + (i + 1) + " / " + SHOP.SHOES.length);
    S.name.setText(SHOP.SHOES[i].name);
    S.bar.scaleX = 0;
    // dirt where the shoe actually has paint, spread from heel to toe
    var tex = scene.textures.get(key).getSourceImage().getContext("2d").getImageData(0, 0, SHOP.SW, SHOP.SH).data;
    var seed = 77 + i * 131;
    var rand = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    var spots = [];
    for (var gx = 12; gx <= 102; gx += 9) {
      var ys = [];
      for (var gy = 8; gy < 52; gy += 2) if (tex[(gy * SHOP.SW + gx) * 4 + 3] > 0) ys.push(gy);
      if (!ys.length) continue;
      for (var n = 0; n < 2; n++) spots.push([gx + rand() * 4 - 2, ys[Math.floor((n + rand()) / 2 * (ys.length - 1))]]);
    }
    spots.forEach(function (s) {
      var x = (s[0] - SHOP.SW / 2) * 5, y = (s[1] - SHOP.SH / 2) * 5;
      var img = add(scene.add.image(cx + 700 + x, cy + y, "shop_dirt").setScale(2.8 + rand() * 1.6).setFlipX(rand() < 0.5), 8410);
      S.specks.push({ img: img, dx: x, left: SHOP.SPECK });
    });
    scene.tweens.add({ targets: S.shoeObjs, x: "-=700", duration: 420, ease: "Cubic.easeOut", onComplete: function () { if (scene.shine === S) S.busy = false; } });
    SND.sfx("swing");
  },

  // the cloth moved to (x, y): every speck it passed over wears away
  rub: function (scene, x, y) {
    var S = scene.shine;
    if (!S) return;
    x = Phaser.Math.Clamp(x, W / 2 - 300, W / 2 + 300);
    S.x = x; S.y = Phaser.Math.Clamp(y, 270, 380);
    S.cloth.setPosition(S.x, S.y);
    var from = S.last === null ? x : S.last;
    S.last = x;
    if (S.busy || x === from) return;
    var lo = Math.min(from, x), hi = Math.max(from, x);
    var dir = x > from ? 1 : -1;
    if (dir !== S.dir) {                                     // turned round: a squeak, and the shoe gives a little
      if (S.travel > 60) {
        SND.sfx("squeak");
        scene.tweens.add({ targets: S.shoe, scaleY: 4.85, duration: 60, yoyo: true });
      }
      S.dir = dir; S.travel = 0;
    }
    S.travel += hi - lo;
    var left = 0, gone = 0;
    S.specks.forEach(function (d) {
      var at = W / 2 + d.dx;
      var over = Math.min(hi, at + SHOP.REACH) - Math.max(lo, at - SHOP.REACH);
      if (over > 0 && d.left > 0) {
        d.left = Math.max(0, d.left - over);
        d.img.setAlpha(0.15 + 0.85 * d.left / SHOP.SPECK);
        if (!d.left) d.img.setAlpha(0);
        if (!d.left) {
          gone++;
          SHOP.sparkle(scene, at, d.img.y, 3);
        }
      }
      left += d.left;
    });
    if (gone) SND.sfx("tick");
    S.bar.scaleX = 1 - left / (SHOP.SPECK * S.specks.length);
    if (left <= SHOP.SPECK * S.specks.length * 0.02) SHOP.shiny(scene);
  },

  sparkle: function (scene, x, y, scale) {
    var S = scene.shine;
    var s = scene.add.image(x, y, "shop_spark").setScale(0).setDepth(8460).setScrollFactor(0);
    S.objs.push(s);
    scene.tweens.add({ targets: s, scale: scale, angle: 90, duration: 220, yoyo: true, onComplete: function () { s.setVisible(false); } });
  },

  // one shoe is done
  shiny: function (scene) {
    var S = scene.shine;
    S.busy = true;
    S.bar.scaleX = 1;
    S.specks.forEach(function (d) { d.img.setAlpha(0); });
    if (S.i + 1 >= SHOP.SHOES.length) {                  // the last one: it counts at once, even if you leave now
      QUESTS.set(scene.registry, { shined: true });
      SAVE.autosave(scene.registry);
      scene.shineSpot.name = "LOOK AT THE BENCH";
      scene.hintSrc = null;
    }
    for (var i = 0; i < 9; i++) SHOP.sparkle(scene, W / 2 - 230 + Math.random() * 460, 220 + Math.random() * 150, 3 + Math.random() * 4);
    var shineBar = scene.add.rectangle(W / 2 - 300, 300, 36, 270, 0xffffff, 0.35).setAngle(18).setDepth(8420).setScrollFactor(0);
    S.objs.push(shineBar);
    scene.tweens.add({ targets: shineBar, x: W / 2 + 300, alpha: 0, duration: 520 });
    var word = UI.text(scene, W / 2, 180, "SHINY!", 24, "#7be08a", { stroke: "#1a1a24", strokeThickness: 7 }).setOrigin(0.5).setDepth(8610).setScrollFactor(0).setScale(0);
    S.objs.push(word);
    scene.tweens.add({ targets: word, scale: 1, duration: 220, ease: "Back.easeOut" });
    SND.sfx("chime");
    S.wait = scene.time.delayedCall(950, function () {
      if (scene.shine !== S) return;
      word.destroy();
      if (S.i + 1 >= SHOP.SHOES.length) return SHOP.finish(scene);
      scene.tweens.add({ targets: S.shoeObjs, x: "-=800", duration: 320, ease: "Cubic.easeIn", onComplete: function () {
        if (scene.shine !== S) return;
        S.shoeObjs.forEach(function (o) { o.destroy(); });
        SHOP.next(scene, S.i + 1);
      } });
    });
  },

  // the arrow keys move the cloth too; drifting dust in the lamp light
  tick: function (scene, delta) {
    var S = scene.shine;
    if (!S) return;
    var dt = Math.min(60, delta || 16);
    var dx = (scene.cursors.right.isDown || scene.keys.D.isDown ? 1 : 0) - (scene.cursors.left.isDown || scene.keys.A.isDown ? 1 : 0);
    if (dx) {
      if (S.last === null) S.last = S.x;
      SHOP.rub(scene, S.x + dx * SHOP.KEY_SPEED * dt / 1000, SHOP.CY + 14);
    }
    S.t += dt;
    S.cloth.setAngle(Math.sin(S.t / 260) * 3 + (S.dir || 0) * 6);
  },

  // ESC: put the cloth down. Nothing is counted; you can start again.
  stop: function (scene) {
    if (!scene.shine) return;
    SND.sfx("back");
    SHOP.close(scene);
  },

  close: function (scene, leaving) {
    var S = scene.shine;
    if (!S) return;
    scene.shine = null;
    S.off();
    if (S.wait) S.wait.remove(false);
    UI.popKeys(scene, S.keys);
    S.objs.forEach(function (o) { if (o.scene) { scene.tweens.killTweensOf(o); o.destroy(); } });
    if (!leaving) LINEUP.pad(scene, false);
  },

  // all four done
  finish: function (scene) {
    SHOP.close(scene);
    SND.sfx("join");
    scene.openDialog(["Four shoes, all shining. You can see your face in them.", "Time to tell BIG BOSS."], function () {
      scene.toast("DONE! GO BACK TO BIG BOSS.");
    });
  }
};

class ShoeShopScene extends MapScene {
  constructor() { super("ShoeShop"); }

  create(data) {
    this.shine = null;
    this.setup(data, {
      place: { id: "shoeshop", floor: 0 },
      label: "DUKE'S SHOE SHOP",
      bounds: { x1: 60, y1: 300, x2: W - 60, y2: 548 },
      scale: 3, foot: { w: 22, h: 12 }, speed: 175
    });
    var self = this;
    SHOP.room(this);
    SHOP.put(this, "bench", 470, 402);
    SHOP.put(this, "counter", 850, 372);
    SHOP.put(this, "boxes", 1000, 450);
    this.solids.push({ x: 382, y: 368, w: 176, h: 34 });
    this.solids.push({ x: 756, y: 330, w: 190, h: 42 });
    this.solids.push({ x: 958, y: 424, w: 84, h: 26 });

    var spot = function (tag, name, x, y, top, act) {
      var it = { x: x, y: y, tag: tag, name: name, top: top, act: act };
      self.interactables.push(it);
      return it;
    };
    var say = function (lines) { return function () { self.openDialog(lines); }; };
    spot("leave", "LEAVE THE SHOP", 66, 312, 70, function () { self.goScene("Campus", { spawn: "shoeshop" }); });
    this.shineSpot = spot("bench", SHOP.active(this.registry) ? "POLISH THE SHOES" : "LOOK AT THE BENCH", 470, 424, 280, function () {
      if (SHOP.active(self.registry)) return SHOP.polish(self);
      self.openDialog(QUESTS.state(self.registry).shined || QUESTS.state(self.registry).jobs.polish === "done"
        ? ["Brushes, cloths and black polish. Everything on the shelf shines."]
        : ["A polishing bench. Brushes, a cloth, and a tin of black polish.", "Four dusty shoes are waiting for somebody patient."]);
    });
    spot("shelf", "LOOK AT THE SHOES", 225, 312, 70, say(["Rows of custom shoes. Some have grass growing in them.", "One smells so bad that flies have moved in."]));
    spot("till", "LOOK AT THE CASH BOX", 850, 392, 240, say(["The cash box is open. It is completely empty.", "Somebody's brother has been here."]));

    var back = data && data.spawn === "stairs";          // CONTINUE from the title screen
    this.makePlayer(back ? 470 : 150, back ? 490 : 360);
    this.finish(data);
    if (!data || !data.quiet) this.time.delayedCall(250, function () { if (!self.dlg && !self.pause && !self.shine) self.toast("DUKE'S SHOE SHOP"); });
  }
}
