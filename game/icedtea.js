// icedtea.js - the "Four Iced Teas" side quest: at the tea bar inside Momocha you make four glasses, one step
// at a time (ice, tea, stir, lemon), then your gang of four orders and drinks them in perfect unison
// (a nod to the famous "four iced teas" anime meme, acted by our own friends). Loads after shoeshop.js, before momocha.js.
//   quest flag (registry "quests"): teas (all four made)
//   words you can change: D.icedTea in data.js

const TEA = {
  CUPS: 4,
  CX: 533, BOTTOM: 446,           // the big glass: middle and bottom (screen pixels)
  FILL: 210,                      // how tall the tea can get inside it
  LOW: 0.68, HIGH: 0.86,          // let go of the jug between these two lines
  POUR: 0.00045,                  // glass-fulls a millisecond
  STIR: 1500,                     // how far the spoon has to travel (screen pixels)

  active: function (reg) { var q = QUESTS.state(reg); return q.jobs.teas === "active" && !q.teas; },
  // your gang; in a co-op room nobody can be recruited, so it is the friends the players are playing
  friends: function (reg) {
    var n = typeof COOP !== "undefined" && COOP.on ? COOP.players.filter(function (p) { return p.hero; }).length : (reg.get("recruited") || []).length;
    return Math.min(TEA.CUPS, n);
  },

  // at the tea bar in Momocha
  begin: function (scene) {
    SND.preload("chicken");
    var n = TEA.friends(scene.registry);
    if (n < TEA.CUPS) {
      scene.openDialog(["THE TEA BAR: four glasses, four drinkers. Come with four friends in your gang.",
        LANG.tr("FRIENDS WITH YOU:") + " " + n + " / " + TEA.CUPS]);
      return;
    }
    TEA.make(scene);
  },

  /* ---------------- the pictures (painted once) ---------------- */
  art: function (scene) {
    GARDEN.paint(scene, "tea_glass", 34, 48, function (r) {
      for (var y = 0; y < 46; y++) {
        var in_ = Math.floor(y / 18);
        r("#dff4ff", 1 + in_, y, 2, 1); r("#dff4ff", 31 - in_, y, 2, 1);
        r("#8fb6cc", 3 + in_, y, 1, 1); r("#8fb6cc", 30 - in_, y, 1, 1);
      }
      r("#ffffff", 1, 0, 32, 2);
      r("#dff4ff", 3, 45, 28, 3); r("#8fb6cc", 4, 45, 26, 1);
      r("#ffffff", 6, 5, 2, 24); r("#ffffff", 6, 32, 2, 4); r("#ffffff", 26, 8, 1, 10);
    });
    GARDEN.paint(scene, "tea_ice", 10, 10, function (r) {
      r("#8fc4dc", 1, 1, 8, 8); r("#cfeefa", 2, 2, 6, 6); r("#ffffff", 3, 3, 3, 1); r("#ffffff", 3, 3, 1, 3); r("#a8d8ec", 6, 6, 2, 2);
    });
    GARDEN.paint(scene, "tea_bucket", 30, 28, function (r) {
      r("#2a2e3a", 1, 8, 28, 20); r("#9aa4b4", 2, 9, 26, 18); r("#c9d2de", 4, 10, 5, 16); r("#6d7688", 23, 10, 4, 16);
      r("#2a2e3a", 0, 6, 30, 4); r("#c9d2de", 1, 7, 28, 2);
      [[4, 1], [12, 0], [20, 2], [9, 3], [17, 3]].forEach(function (c) { r("#8fc4dc", c[0], c[1], 7, 6); r("#dff6ff", c[0] + 1, c[1] + 1, 4, 3); });
    });
    GARDEN.paint(scene, "tea_jug", 32, 34, function (r) {
      r("#3b2516", 5, 3, 20, 31); r("#e8f4fa", 6, 4, 18, 29); r("#b4641e", 7, 11, 16, 21); r("#d98a32", 8, 12, 5, 19); r("#f0b25a", 8, 12, 2, 12);
      r("#3b2516", 0, 3, 6, 3); r("#e8f4fa", 1, 4, 6, 1);                 // the spout, on the left
      r("#3b2516", 25, 9, 6, 3); r("#3b2516", 28, 9, 3, 16); r("#3b2516", 24, 22, 6, 3);   // the handle
      r("#2a1810", 5, 1, 20, 3); r("#c98c4a", 7, 2, 16, 1);
    });
    GARDEN.paint(scene, "tea_lemon", 16, 16, function (r) {
      r.blob("#c99a12", 8, 8, 8, 8); r.blob("#ffe24a", 8, 8, 7, 7); r.blob("#fff6b8", 8, 8, 5, 5);
      for (var k = -4; k <= 4; k++) { r("#ffe24a", 8 + k, 8, 1, 1); r("#ffe24a", 8, 8 + k, 1, 1); r("#ffe24a", 8 + k, 8 + k, 1, 1); r("#ffe24a", 8 + k, 8 - k, 1, 1); }
    });
    GARDEN.paint(scene, "tea_spoon", 8, 52, function (r) {
      r("#5a6272", 2, 0, 4, 44); r("#cdd6e4", 3, 1, 2, 42); r.blob("#5a6272", 4, 46, 4, 6); r.blob("#cdd6e4", 4, 46, 3, 4);
    });
    // the little glasses of the cut-scene: empty, half, full
    [["tea_cup0", 0], ["tea_cup1", 4], ["tea_cup2", 8]].forEach(function (c) {
      GARDEN.paint(scene, c[0], 9, 12, function (r) {
        r("#2a2a3a", 0, 0, 9, 12); r("#dff4ff", 1, 1, 7, 10);
        if (c[1]) { r("#c2701f", 1, 11 - c[1], 7, c[1]); r("#e89a3c", 2, 11 - c[1], 2, c[1]); r("#ffffff", 4, 11 - c[1], 2, 2); }
        r("#ffffff", 1, 1, 1, 9); r("#ffe24a", 6, 0, 3, 3);
      });
    });
  },

  // the picture on the quest board note
  boardPicture: function (scene) { TEA.art(scene); return "tea_cup2"; },

  /* ---------------- making the four glasses, close up ---------------- */
  // Everything is drawn over the room with depths above 8000, fixed to the screen.
  make: function (scene) {
    if (scene.tea) return;
    TEA.art(scene);
    if (typeof ZOOM !== "undefined") ZOOM.reset();
    var S = { n: 0, step: 0, objs: [], cup: [], words: [], busy: true, level: 0, cubes: [], travel: 0, last: null, hold: false, spaceWas: false, drag: null, t: 0, drop: 0 };
    scene.tea = S;
    scene.bubble.setVisible(false);
    LINEUP.pad(scene, true);
    var add = function (o, d) { o.setDepth(d).setScrollFactor(0); S.objs.push(o); return o; };
    S.add = add;
    var cx = TEA.CX;
    add(scene.add.rectangle(W / 2, H / 2, 1100, 700, 0x000000, 0.86), 8300).setInteractive();
    var bars = [add(scene.add.rectangle(W / 2, -32, 1100, 64, 0x000000), 8600), add(scene.add.rectangle(W / 2, H + 32, 1100, 64, 0x000000), 8600)];
    bars[0].__film = bars[1].__film = true;
    scene.tweens.add({ targets: bars[0], y: 30, duration: 380, ease: "Sine.easeInOut" });
    scene.tweens.add({ targets: bars[1], y: H - 30, duration: 380, ease: "Sine.easeInOut" });
    add(scene.add.ellipse(cx, 320, 760, 420, 0xffd890, 0.12), 8310);
    add(scene.add.rectangle(cx, 455, 820, 22, 0xa8713f).setStrokeStyle(4, 0x3b2516), 8320);
    add(scene.add.rectangle(cx, 447, 820, 5, 0xc99058), 8321);
    S.count = add(UI.text(scene, cx, 88, "", 14, UI.GOLD, { stroke: "#1a1a24", strokeThickness: 5 }).setOrigin(0.5), 8610);
    ["1 ICE", "2 TEA", "3 STIR", "4 LEMON"].forEach(function (w, i) {
      S.words.push(add(UI.text(scene, cx - 195 + i * 130, 122, w, 9, "#777c92").setOrigin(0.5), 8610));
    });
    // the tools on the table
    S.bucket = add(scene.add.image(270, 446, "tea_bucket").setOrigin(0.5, 1).setScale(4), 8380);
    S.jug = add(scene.add.image(770, 446, "tea_jug").setOrigin(0.5, 1).setScale(4), 8440);
    S.lemon = add(scene.add.image(900, 412, "tea_lemon").setScale(4), 8445);
    S.stream = add(scene.add.rectangle(cx + 30, 0, 9, 1, 0xd98a32).setOrigin(0.5, 0).setVisible(false), 8405);
    S.lines = [TEA.LOW, TEA.HIGH].map(function (v) {
      var y = TEA.BOTTOM - 10 - v * TEA.FILL;
      var g = scene.add.graphics();
      g.lineStyle(3, 0x7be08a, 1);
      for (var x = cx - 96; x < cx + 96; x += 18) g.lineBetween(x, y, x + 9, y);
      return add(g, 8430).setVisible(false);
    });
    S.arrow = add(scene.add.triangle(0, 0, 0, 0, 28, 0, 14, 18, 0xffd866).setStrokeStyle(3, 0x1a1a24), 8470);
    add(scene.add.rectangle(cx, 492, 366, 24, 0x14142b).setStrokeStyle(3, 0xf4e9c8), 8500);
    S.bar = add(scene.add.rectangle(cx - 178, 492, 356, 16, 0xffd866).setOrigin(0, 0.5), 8501);
    S.help = add(UI.text(scene, cx, 522, "", 9, "#ffffff").setOrigin(0.5), 8610);
    var quit = add(UI.text(scene, W - 24, 92, TOUCH.on ? "B: STOP" : "ESC: STOP", 9, "#ff8a80", { backgroundColor: "#14142b", padding: { x: 8, y: 6 } }).setOrigin(1, 0.5), 8620);
    quit.setInteractive({ useHandCursor: true }).on("pointerdown", function () { TEA.stop(scene); });

    S.keys = UI.pushKeys(scene, function (k) {
      if (k === "ESC" || k === "P" || k === "Q") return TEA.stop(scene);
      if (k === "SPACE" || k === "ENTER") TEA.tap(scene);
    });
    // screen pixels (the campus camera scrolls, so not the camera's own coordinates)
    var at = function (p) { return { x: p.x - WIDE.ox, y: p.y }; };
    var move = function (p) { var v = at(p); TEA.move(scene, v.x, v.y); };
    var down = function (p) { var v = at(p); TEA.down(scene, v.x, v.y); };
    var up = function (p) { var v = at(p); TEA.up(scene, v.x, v.y); };
    var out = function () { TEA.up(scene, -999, -999); };
    scene.input.on("pointermove", move).on("pointerdown", down).on("pointerup", up).on("gameout", out);
    var tick = function (time, delta) { TEA.tick(scene, delta); };
    scene.events.on("update", tick);
    var away = function () { TEA.close(scene, true); };
    scene.events.once("shutdown", away);
    S.off = function () {
      scene.input.off("pointermove", move).off("pointerdown", down).off("pointerup", up).off("gameout", out);
      scene.events.off("update", tick);
      scene.events.off("shutdown", away);
    };
    SND.sfx("whoosh");
    TEA.next(scene, 0);
  },

  // bring empty glass number n
  next: function (scene, n) {
    var S = scene.tea, cx = TEA.CX;
    S.n = n; S.busy = true; S.level = 0; S.cubes = []; S.travel = 0; S.drop = 0;
    var add = function (o, d) { S.add(o, d); S.cup.push(o); return o; };
    S.cup = [];
    S.tea = add(scene.add.rectangle(cx + 700, TEA.BOTTOM - 10, 132, TEA.FILL, 0xc2701f, 0.92).setOrigin(0.5, 1), 8400);
    S.tea.scaleY = 0.0001;
    S.glass = add(scene.add.image(cx + 700, TEA.BOTTOM, "tea_glass").setOrigin(0.5, 1).setScale(5), 8420);
    S.count.setText(LANG.tr("ICED TEA") + " " + (n + 1) + " / " + TEA.CUPS);
    scene.tweens.add({ targets: S.cup, x: "-=700", duration: 380, ease: "Cubic.easeOut", onComplete: function () { if (scene.tea === S) TEA.stepStart(scene, 0); } });
    SND.sfx("swing");
  },

  stepStart: function (scene, step) {
    var S = scene.tea;
    S.step = step; S.busy = false; S.travel = 0; S.last = null; S.hold = false; S.drag = null;
    S.words.forEach(function (w, i) { w.setColor(i < step ? "#7be08a" : i === step ? "#ffd866" : "#777c92"); });
    S.lines.forEach(function (l) { l.setVisible(step === 1); });
    S.bar.scaleX = 0.0001;
    var touch = TOUCH.on;
    S.help.setText([touch ? "TAP THE ICE BUCKET THREE TIMES" : "CLICK THE ICE BUCKET THREE TIMES (OR SPACE)",
      touch ? "HOLD TO POUR. LET GO BETWEEN THE GREEN LINES" : "HOLD THE MOUSE OR SPACE TO POUR. LET GO BETWEEN THE GREEN LINES",
      touch ? "SWIPE LEFT AND RIGHT TO STIR" : "MOVE THE MOUSE LEFT AND RIGHT TO STIR",
      touch ? "TAP THE LEMON, OR DRAG IT TO THE GLASS" : "CLICK THE LEMON, OR DRAG IT TO THE GLASS"][step]);
    var at = [S.bucket, S.jug, null, S.lemon][step];
    S.arrowAt = at ? { x: at.x, y: at.getTopCenter().y - 26 } : { x: TEA.CX, y: 176 };
    S.lemon.setPosition(900, 412).setVisible(true);
    if (step === 2) {
      S.spoon = S.add(scene.add.image(TEA.CX, TEA.BOTTOM - 16, "tea_spoon").setOrigin(0.5, 1).setScale(5), 8415);
      S.cup.push(S.spoon);
      S.swirl = [0, 1, 2].map(function (i) {
        var o = S.add(scene.add.rectangle(TEA.CX, TEA.BOTTOM - 50 - i * 42, 26, 5, 0xf0b25a, 0), 8410);
        S.cup.push(o);
        return o;
      });
    }
  },

  stepDone: function (scene) {
    var S = scene.tea;
    if (!S || S.busy) return;              // a step counts once, however many moves arrive after it
    S.busy = true; S.hold = false; S.stream.setVisible(false);
    S.bar.scaleX = 1;
    SND.sfx("ok");
    TEA.spark(scene, TEA.CX - 60 + Math.random() * 120, 240 + Math.random() * 80);
    scene.time.delayedCall(420, function () {
      if (scene.tea !== S) return;
      if (S.step < 3) return TEA.stepStart(scene, S.step + 1);
      TEA.cupDone(scene);
    });
  },

  spark: function (scene, x, y) {
    var S = scene.tea;
    for (var i = 0; i < 6; i++) {
      var s = S.add(scene.add.star(x + Math.random() * 90 - 45, y + Math.random() * 90 - 45, 4, 3, 12, 0xfff6c4).setScale(0), 8460);
      scene.tweens.add({ targets: s, scale: 1, angle: 90, duration: 200, delay: i * 30, yoyo: true });
    }
  },

  cupDone: function (scene) {
    var S = scene.tea, last = S.n + 1 >= TEA.CUPS;
    if (last) {                                  // the fourth one: it counts at once, even if you leave now
      QUESTS.set(scene.registry, { teas: true });
      SAVE.autosave(scene.registry);
      if (scene.teaSpot) { scene.teaSpot.name = "LOOK AT THE TEA BAR"; scene.hintSrc = null; }
    }
    S.words.forEach(function (w) { w.setColor("#7be08a"); });
    TEA.spark(scene, TEA.CX, 280);
    SND.sfx("chime");
    // a small full glass joins the row
    var mini = S.add(scene.add.image(64 + S.n * 48, 190, "tea_cup2").setScale(0), 8610);
    scene.tweens.add({ targets: mini, scale: 4, duration: 260, ease: "Back.easeOut" });
    scene.time.delayedCall(last ? 900 : 550, function () {
      if (scene.tea !== S) return;
      if (last) { TEA.close(scene); return TEA.film(scene); }
      scene.tweens.add({ targets: S.cup, x: "-=800", duration: 300, ease: "Cubic.easeIn", onComplete: function () {
        if (scene.tea !== S) return;
        S.cup.forEach(function (o) { o.destroy(); });
        TEA.next(scene, S.n + 1);
      } });
    });
  },

  // step 1: one cube of ice flies into the glass
  ice: function (scene) {
    var S = scene.tea;
    if (S.drop >= 3) return;
    var spot = [[-34, -30], [30, -38], [-4, -72]][S.drop++];
    var cube = S.add(scene.add.image(S.bucket.x, 360, "tea_ice").setScale(4.4), 8412);
    S.cup.push(cube);
    var rest = TEA.BOTTOM + spot[1];
    S.cubes.push({ img: cube, rest: rest, landed: false });
    var rec = S.cubes[S.cubes.length - 1];
    var k = { v: 0 }, from = { x: S.bucket.x, y: 360 };
    scene.tweens.add({ targets: k, v: 1, duration: 360, onUpdate: function () {
      if (scene.tea !== S) return;
      cube.setPosition(from.x + (TEA.CX + spot[0] - from.x) * k.v, from.y + (rest - from.y) * k.v - Math.sin(k.v * Math.PI) * 190).setAngle(k.v * 260);
    }, onComplete: function () {
      if (scene.tea !== S) return;
      rec.landed = true;
      cube.setAngle(S.drop % 2 ? 8 : -12);
      SND.sfx("tick");
      S.bar.scaleX = S.cubes.filter(function (c) { return c.landed; }).length / 3;
      if (S.step === 0 && !S.busy && S.cubes.every(function (c) { return c.landed; }) && S.cubes.length === 3) TEA.stepDone(scene);
    } });
    SND.sfx("swing");
  },

  // step 2: hold to pour, let go between the lines
  press: function (scene) {
    var S = scene.tea;
    if (S.step !== 1 || S.busy || S.hold) return;
    S.hold = true;
  },
  release: function (scene) {
    var S = scene.tea;
    if (!S || S.step !== 1 || S.busy || !S.hold) return;
    S.hold = false;
    S.stream.setVisible(false);
    if (S.level >= TEA.LOW && S.level <= TEA.HIGH) return TEA.stepDone(scene);
    if (S.level > TEA.HIGH) return TEA.spill(scene);
    TEA.say(scene, "A BIT MORE", "#ffffff");
  },
  spill: function (scene) {
    var S = scene.tea;
    S.hold = false;
    S.stream.setVisible(false);
    S.level = 0;
    SND.sfx("error");
    TEA.say(scene, "TOO MUCH! POUR AGAIN", "#ff8a80");
    scene.cameras.main.shake(160, 0.004);
  },

  say: function (scene, text, color) {
    var S = scene.tea;
    if (S.word) S.word.destroy();
    S.word = S.add(UI.text(scene, TEA.CX, 164, text, 14, color, { stroke: "#1a1a24", strokeThickness: 6 }).setOrigin(0.5), 8610);
    scene.tweens.add({ targets: S.word, alpha: 0, delay: 700, duration: 250 });
  },

  // a click, a tap or SPACE on the step that wants one
  tap: function (scene) {
    var S = scene.tea;
    if (!S || S.busy) return;
    if (S.step === 0) TEA.ice(scene);
    else if (S.step === 3) TEA.squeeze(scene);
  },

  down: function (scene, x, y) {
    var S = scene.tea;
    if (!S || S.busy) return;
    S.last = null;
    if (S.step === 0 && Math.abs(x - S.bucket.x) < 90 && y > 300 && y < 470) TEA.ice(scene);
    else if (S.step === 1 && y > 140) TEA.press(scene);
    else if (S.step === 2) TEA.move(scene, x, y);
    else if (S.step === 3 && Math.hypot(x - S.lemon.x, y - S.lemon.y) < 70) S.drag = { x: x, y: y };
  },

  move: function (scene, x, y) {
    var S = scene.tea;
    if (!S || S.busy) return;
    if (S.step === 2) TEA.stir(scene, x);
    else if (S.step === 3 && S.drag) S.lemon.setPosition(x, y);
  },

  up: function (scene, x, y) {
    var S = scene.tea;
    if (!S) return;
    S.last = null;
    if (S.step === 1) return TEA.release(scene);
    if (S.step === 3 && S.drag && !S.busy) {
      var clicked = Math.hypot(x - S.drag.x, y - S.drag.y) < 14, over = Math.abs(x - TEA.CX) < 130 && y > 150 && y < 470;
      S.drag = null;
      if (clicked || over) TEA.squeeze(scene);
      else S.lemon.setPosition(900, 412);
    }
  },

  // step 3: the spoon follows you from side to side
  stir: function (scene, x) {
    var S = scene.tea;
    if (!S || S.busy || S.step !== 2) return;
    x = Phaser.Math.Clamp(x, TEA.CX - 52, TEA.CX + 52);
    var from = S.last === null ? x : S.last;
    S.last = x;
    S.spoon.setX(x).setAngle((x - TEA.CX) * 0.25);
    var d = Math.abs(x - from);
    if (!d) return;
    var was = Math.floor(S.travel / 180);
    S.travel += d;
    if (Math.floor(S.travel / 180) !== was) SND.sfx("tick");
    S.swirl.forEach(function (o, i) { o.setFillStyle(0xf0b25a, 0.85).setX(TEA.CX + Math.sin(S.travel / 46 + i * 2) * 42); });
    S.bar.scaleX = Math.min(1, S.travel / TEA.STIR);
    if (S.travel >= TEA.STIR) TEA.stepDone(scene);
  },

  // step 4: a slice of lemon on the rim
  squeeze: function (scene) {
    var S = scene.tea;
    if (S.step !== 3 || S.busy) return;
    S.busy = true; S.drag = null;
    var slice = S.add(scene.add.image(S.lemon.x, S.lemon.y, "tea_lemon").setScale(4), 8425);
    S.cup.push(slice);
    S.lemon.setVisible(false);
    scene.tweens.add({ targets: slice, x: TEA.CX + 76, y: TEA.BOTTOM - 236, angle: 360, duration: 340, ease: "Quad.easeInOut", onComplete: function () {
      if (scene.tea !== S) return;
      S.busy = false;                       // the slice has landed: the step can be counted
      TEA.stepDone(scene);
    } });
    SND.sfx("swing");
  },

  tick: function (scene, delta) {
    var S = scene.tea;
    if (!S) return;
    var dt = Math.min(60, delta || 16);
    S.t += dt;
    S.arrow.setPosition(S.arrowAt ? S.arrowAt.x : TEA.CX, (S.arrowAt ? S.arrowAt.y : 176) + Math.sin(S.t / 160) * 5).setVisible(!S.busy && !S.hold);
    // the keys
    var space = scene.cursors.space.isDown;
    if (space && !S.spaceWas) TEA.press(scene);
    if (!space && S.spaceWas) TEA.release(scene);
    S.spaceWas = space;
    var dx = (scene.cursors.right.isDown || scene.keys.D.isDown ? 1 : 0) - (scene.cursors.left.isDown || scene.keys.A.isDown ? 1 : 0);
    // holding an arrow stirs too: the spoon swings to and fro by itself
    if (dx && S.step === 2 && !S.busy) {
      if (S.last === null) S.last = S.spoon.x;
      TEA.stir(scene, TEA.CX + Math.sin(S.t / 110) * 52);
    }
    // the jug tips over while you pour
    var pour = S.hold && S.step === 1 && !S.busy;
    var jx = pour ? TEA.CX + 160 : 770, jy = pour ? 236 : 446;
    S.jug.x += (jx - S.jug.x) * 0.35; S.jug.y += (jy - S.jug.y) * 0.35;
    S.jug.angle += ((pour ? -48 : 0) - S.jug.angle) * 0.35;
    if (pour) {
      S.level = Math.min(1, S.level + dt * TEA.POUR);
      var top = TEA.BOTTOM - 10 - S.level * TEA.FILL;
      S.stream.setVisible(true).setPosition(TEA.CX + 44, 168);
      S.stream.setDisplaySize(7 + Math.sin(S.t / 40) * 2, Math.max(1, top - 168));
      if (S.t % 130 < dt) SND.sfx("pour");
      if (S.level >= 1) TEA.spill(scene);
    }
    if (S.step === 1 && !S.busy) S.bar.scaleX = Math.max(0.0001, S.level);
    if (S.tea && S.tea.active) S.tea.scaleY = Math.max(0.0001, S.level);
    // the ice floats up with the tea
    var surface = TEA.BOTTOM - 10 - S.level * TEA.FILL;
    S.cubes.forEach(function (c, i) {
      if (!c.landed || !c.img.active || S.level <= 0) return;
      var want = Math.min(c.rest, surface + 14 + i * 9);
      c.img.y += (want - c.img.y) * 0.2;
    });
  },

  stop: function (scene) {
    var S = scene.tea;
    if (!S) return;
    SND.sfx("back");
    TEA.close(scene);
    if (!TEA.active(scene.registry)) TEA.film(scene);      // the fourth glass was already made
  },

  close: function (scene, gone) {
    var S = scene.tea;
    if (!S) return;
    scene.tea = null;
    S.off();
    S.objs.forEach(function (o) { scene.tweens.killTweensOf(o); if (!gone) o.destroy(); });
    if (gone) return;
    UI.popKeys(scene, S.keys);
    LINEUP.pad(scene, false);
  },

  /* ---------------- the scene: order, drink together, walk out ---------------- */
  // Inside Momocha, at the long table. The camera is the room's own fixed one (STORY moves in on the four).
  film: function (scene) {
    if (typeof COOP !== "undefined" && COOP.on) return scene.toast("DONE! GO BACK TO BIG BOSS.");     // online the others keep walking about
    TEA.art(scene);
    var ids = scene.gangIds().slice(0, TEA.CUPS);
    var cx = CAFE.TABLE.x, cy = CAFE.TABLE.y - 56, top = CAFE.TABLE.y - 46;       // behind the long table
    var cam = scene.cameras.main, st = STORY.begin(scene);
    var real = [scene.player].concat(scene.followers.map(function (f) { return f.a; }));
    var show = function (on) { real.forEach(function (a) { a.img.setVisible(on); a.shadow.setVisible(on); if (a.tag) a.tag.setVisible(on); }); };
    st.hidden = real;
    show(false);
    var spots = [-123, -41, 41, 123].map(function (d) { return cx + d; });
    var four = ids.map(function (id, i) { return STORY.puppet(scene, id, cx + 330 + i * 56, cy, D.heroes[id].name); });

    var early = [], keep = function (o) { (st.on ? st.film : early).push(o); return o; };     // (STORY.play starts a new list)
    var word = function (text, y, size, color) {
      var t = keep(UI.text(scene, W / 2, y, text, size, color, { stroke: "#1a1a24", strokeThickness: 7, align: "center" }).setOrigin(0.5).setScrollFactor(0).setDepth(8620).setScale(0));
      scene.tweens.add({ targets: t, scale: 1, duration: 200, ease: "Back.easeOut" });
      return t;
    };
    var fade = function (t) { if (t) scene.tweens.add({ targets: t, alpha: 0, duration: 200 }); };
    var cups = [], title = null, rule = null;
    var mouth = function (a) { return a.y - (a.lift - 4) * 0.4; };
    // the famous rumbling letters, beside the heads (not over what is said)
    var rumble = function (x, y, side) {
      for (var i = 0; i < 3; i++) {
        var t = keep(UI.text(scene, x + side * (60 + i * 13), y - i * 17, "ゴ", 14 + i * 2, "#c79bff", { raw: true, stroke: "#1a1a24", strokeThickness: 4 }).setOrigin(0.5).setDepth(4700).setAlpha(0));
        scene.tweens.add({ targets: t, alpha: 1, y: t.y - 14, duration: 320, delay: i * 140, yoyo: true, hold: 600 });
      }
    };
    var drop = function (i) {
      return { do: function () {
        var g = keep(scene.add.image(spots[i], top - 90, "tea_cup2").setOrigin(0.5, 1).setScale(2.6).setDepth(CAFE.TABLE.y + 2));
        cups[i] = g;
        scene.tweens.add({ targets: g, y: top + 6, duration: 130, ease: "Quad.easeIn", onComplete: function () { SND.sfx("hit"); cam.shake(90, 0.003); } });
      } };
    };
    var gulp = function (tex) {
      return { do: function () {
        SND.sfx("gulp");
        cups.forEach(function (g) { g.setTexture(tex); scene.tweens.add({ targets: g, y: g.y - 4, duration: 90, yoyo: true }); });
        four.forEach(function (a) { a.tilt = a.tilt === -9 ? -6 : -9; });
        var t = word("GULP", 150, 16, "#ffd866");
        scene.tweens.add({ targets: t, alpha: 0, y: 128, delay: 220, duration: 140 });
      } };
    };

    var done = function () {
      scene.events.off("shutdown", gone);
      show(true);
      st.hidden = null;
      SND.music("cafe");
      scene.toast("DONE! GO BACK TO BIG BOSS.");
    };
    var gone = function () { st.on = false; st.hidden = null; scene.story = null; };     // taken somewhere else in the middle
    scene.events.once("shutdown", gone);

    var steps = [
      { bars: true }, { cam: four, z: 1.45, ms: 900, lift: 26 },
      { do: function () { rule = word("HOUSE RULE: ORDER FIRST. TALK LATER.", 116, 12, "#ffffff"); } },
      { all: four.map(function (a, i) { return { move: a, to: [[spots[i], cy]], speed: 215 }; }) },
      { do: function () { four.forEach(function (a) { a.fd = FRAMES.dir8(0, 1); }); } },
      { wait: 700 },
      // the order: close on whoever leads
      { do: function () { fade(rule); SND.music("boss"); rumble(four[0].x, four[0].y - 20, -1); rumble(four[0].x, four[0].y - 20, 1); } },
      { cam: [four[0]], z: 2.4, ms: 350, lift: 32 }, { wait: 500 },
      { say: four[0], text: D.icedTea.order, ms: 2000 },
      // four glasses land
      { cam: four, z: 1.8, ms: 350, lift: 26 }, { wait: 450 },
      { do: function () { SND.music("chicken"); } },           // the beat comes in on the first gulp; it plays to the end
      drop(0), { wait: 170 }, drop(1), { wait: 170 }, drop(2), { wait: 170 }, drop(3), { wait: 700 },
      // all four drink, exactly together
      { do: function () {
        four.forEach(function (a) { a.tilt = -6; });
        rumble(four[0].x, four[0].y - 20, -1); rumble(four[3].x, four[3].y - 20, 1);
        cups.forEach(function (g, i) { scene.tweens.add({ targets: g, x: four[i].x - 4, y: mouth(four[i]) + 14, angle: -34, duration: 420, ease: "Sine.easeInOut" }); });
        SND.sfx("swing");
      } },
      { wait: 560 }, gulp("tea_cup2"), { wait: 430 }, gulp("tea_cup1"), { wait: 430 }, gulp("tea_cup0"), { wait: 660 },
      // and down they go, as one
      { do: function () {
        four.forEach(function (a) { a.tilt = 0; });
        cups.forEach(function (g, i) { scene.tweens.add({ targets: g, x: spots[i], y: top + 6, angle: 0, duration: 90, ease: "Quad.easeIn" }); });
      } },
      { wait: 90 },
      { all: [{ flash: 0xffffff, ms: 220 }, { shake: 320 }, { do: function () { SND.sfx("crash"); title = word("FOUR ICED TEAS.", 130, 28, "#ffd866"); } }] },
      { wait: 1500 },
      // not another word: they leave by the door, in step
      { do: function () { fade(title); } },
      { cam: four, z: 1, ms: 900 },
      { all: four.map(function (a, i) { return { move: a, to: [[cx - 250 - (3 - i) * 4, cy], [96 + i * 52, 340]], speed: 170 }; }) },
      { bars: false }, { wait: 450 }
    ];
    STORY.play(scene, steps, done);
    st.film.push.apply(st.film, early);
  }
};
