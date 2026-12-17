// quest-board.js - the QUEST BOARD: a wooden board full of pinned notes, like in an old role-playing game.
//   QUESTBOARD.open(scene, { at: "sugus" })   beside BIG BOSS: take jobs, hand them in, ask him about a quest
//   QUESTBOARD.open(scene, { at: "board" })   a board in the school: read and take jobs
//   QUESTBOARD.open(scene, { at: "phone", onClose: fn })   the QUESTS app: read, follow, drop
//   QUESTBOARD.prop(scene, x, y)              puts a board you can read on the map
//   QUESTBOARD.banner(scene, title, text)     the ribbon "QUEST ACCEPTED" / "QUEST COMPLETE"
// The rules (what is done, what the arrow follows, rewards) are in quests.js; the jobs themselves are in data.js.

const QUESTBOARD = {
  // what is on each note that is not a job of D.quests: the headline, the picture and the words
  STORY: {
    meet:     { head: "ATTENTION!",      pic: ["sugus_face"], body: ["Looking for brave students. Jobs and rewards. Ask for BIG BOSS."] },
    gang:     { head: "A CALL TO ARMS!", pic: ["student1_face", "student2_face", "student3_face"] },
    gangster: { head: "WANTED",          pic: ["thanet"],  drop: "thanet" },
    nette:    { head: "CHALLENGE!",      pic: ["nette"],   drop: "nette" },
    supinij:  { head: "CHALLENGE!",      pic: ["supinij"], drop: "supinij" },
    shades:   { head: "BOUNTY",          pic: ["i_shades"], title: "The Boss's gift", gear: "shades",
                body: ["Finish every quest in the top row, then come to my chair."] }
  },
  JOBS: {
    drink:    { head: "HELP WANTED!", pic: ["i_drink"], where: "(the nearest MOMOCHA)",
                steps: [["Buy a drink at MOMOCHA", "drink"]] },
    patrol:   { head: "BOUNTY", pic: ["a_map"], where: "(Multi Dome and canteen)",
                steps: [["Check the Multi Dome stage", "dome"], ["Check the canteen drinks station", "canteen"]] },
    homework: { head: "HELP WANTED!", pic: ["a_quest"], where: "(Phanurangsi, ground floor)",
                steps: [["Read the Phanurangsi notice board", "read"]] }
  },
  RANKS: [[9, "SCHOOL LEGEND"], [6, "HERO"], [3, "HELPER"], [0, "ROOKIE"]]
};

// every note on the board, top row first: { id, kind: "main" | "job" | "gift", state, ... }
//   state: "open" (can be taken) "active" "ready" (hand it in) "done" "locked"
QUESTBOARD.notes = function (reg) {
  var q = QUESTS.state(reg);
  var main = QUESTS.main(reg);
  var now = main.find(function (m) { return !m.done; });
  var out = main.map(function (m) {
    var s = QUESTBOARD.STORY[m.id];
    var steps = [{ text: m.text, done: m.done, count: m.id === "gang" && !m.done ? Math.min(3, reg.get("recruited").length) + "/3" : "" }];
    return { id: m.id, kind: "main", state: m.done ? "done" : "active", now: m === now, head: s.head, pic: s.pic, title: m.text, where: m.where,
      body: s.body || D.sugus.main[m.id], steps: steps, loot: s.drop ? D.drops[s.drop] : null };
  });
  D.quests.forEach(function (job) {
    var s = QUESTBOARD.JOBS[job.id];
    var st = q.jobs[job.id];
    var ready = QUESTS.ready(reg, job.id);
    var steps = s.steps.map(function (p) {
      return { text: p[0], done: st === "done" || (st === "active" && (p[1] === "drink" ? !!reg.get("drink") : !!q[p[1]])) };
    });
    steps.push({ text: job.ready, done: st === "done" });
    out.push({ id: job.id, kind: "job", state: st === "done" ? "done" : (ready ? "ready" : st || (q.met ? "open" : "locked")),
      head: s.head, pic: s.pic, title: job.name, where: s.where, body: job.ask, steps: steps, loot: job.reward });
  });
  var g = QUESTBOARD.STORY.shades;
  out.push({ id: "shades", kind: "gift", state: q.shades ? "done" : (now ? "locked" : "ready"), head: g.head, pic: g.pic, title: g.title,
    where: "(Building 2, floor 3, by room 233)", body: g.body, loot: { gear: g.gear },
    steps: [{ text: "Finish the story quests", done: !now, count: main.filter(function (m) { return m.done; }).length + "/" + main.length },
            { text: "Collect your reward from BIG BOSS", done: !!q.shades }] });
  return out;
};

// a job to take, or one to hand in? ("!", "?" or "") - shown above BIG BOSS and the boards
QUESTBOARD.mark = function (reg, atBoss) {
  var q = QUESTS.state(reg);
  if (!q.met) return atBoss ? "!" : "";
  var list = QUESTBOARD.notes(reg);
  if (atBoss && list.some(function (n) { return n.state === "ready"; })) return "?";
  return list.some(function (n) { return n.state === "open"; }) ? "!" : "";
};

/* ---------------- painted pictures (one painted pixel = 3 screen pixels) ---------------- */
QUESTBOARD.paint = function (scene) {
  var tx = scene.textures;
  function make(key, w, h, draw) {
    if (tx.exists(key)) return;
    var cv = document.createElement("canvas");
    cv.width = w; cv.height = h;
    var c = cv.getContext("2d"), seed = w * 97 + h * 13;
    var rand = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    draw(function (col, x, y, ww, hh) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(ww), Math.round(hh)); }, rand, c);
    tx.addCanvas(key, cv);
  }
  var DARK = "#24130c", W1 = "#6f4023", W2 = "#8a5530", W3 = "#a56c3f", IRON = "#5c6270", IRONL = "#98a0b0";
  function nail(r, x, y) { r("#20222a", x, y, 3, 3); r(IRON, x, y, 2, 2); r(IRONL, x, y, 1, 1); }
  function beam(r, rand, x, y, w, h) {                    // a timber with grain, light on the top and left
    r(DARK, x, y, w, h); r(W2, x + 1, y + 1, w - 2, h - 2);
    for (var i = 0; i < w * h / 70; i++) {
      var gx = x + 2 + rand() * (w - 5), gy = y + 2 + rand() * (h - 5), n = 3 + rand() * 8;
      if (w > h) r(rand() < 0.6 ? W1 : W3, gx, gy, Math.min(n, x + w - 2 - gx), 1);
      else r(rand() < 0.6 ? W1 : W3, gx, gy, 1, Math.min(n, y + h - 2 - gy));
    }
    r(W3, x + 1, y + 1, w - 2, 1); r(W3, x + 1, y + 1, 1, h - 2);
    r(W1, x + 1, y + h - 2, w - 2, 1); r(W1, x + w - 2, y + 1, 1, h - 2);
  }

  // the stone wall, the board and its frame: as wide as the game
  make("qb_back", 356, 200, function (r, rand, c) {
    var i, j;
    r("#2b2a33", 0, 0, 356, 200);
    for (j = 0; j < 14; j++) {
      for (i = -1; i < 19; i++) {
        var x = i * 20 + (j % 2 ? 10 : 0), y = j * 15, k = rand();
        r(k < 0.3 ? "#55535f" : (k < 0.65 ? "#4b4955" : "#42404b"), x + 1, y + 1, 18, 13);
        r("#6a6875", x + 1, y + 1, 17, 1); r("#383641", x + 2, y + 13, 17, 1);
        if (k > 0.9) r("#3f5a3a", x + 3, y + 10, 8, 3);
      }
    }
    var L = 49, T = 19, w = 258, h = 156;                 // the board
    r("rgba(0,0,0,0.45)", L - 3, T + 2, w + 14, h + 10);
    for (j = 0; j < 8; j++) {                             // planks
      var py = T + 4 + j * 19;
      r(["#7c3f2a", "#743925", "#82442e", "#6c3422"][(j * 3) % 4], L, py, w, 19);
      for (i = 0; i < 46; i++) r(rand() < 0.5 ? "#693120" : "#8c4c34", L + rand() * (w - 22), py + 2 + rand() * 15, 5 + rand() * 18, 1);
      r("#95553a", L, py, w, 1); r("#4c2216", L, py + 18, w, 1);
      r("#4c2216", L + 40 + rand() * 180, py, 1, 18);
    }
    beam(r, rand, L - 7, T - 4, w + 14, 10); beam(r, rand, L - 7, T + h - 6, w + 14, 10);
    beam(r, rand, L - 7, T - 4, 10, h + 8); beam(r, rand, L + w - 3, T - 4, 10, h + 8);
    [[L - 7, T - 4, 1, 1], [L + w + 6, T - 4, -1, 1], [L - 7, T + h + 3, 1, -1], [L + w + 6, T + h + 3, -1, -1]].forEach(function (q) {
      nail(r, q[0] + (q[2] > 0 ? 4 : -6), q[1] + (q[3] > 0 ? 4 : -6));
      nail(r, q[0] + (q[2] > 0 ? 24 : -26), q[1] + (q[3] > 0 ? 4 : -6));
      nail(r, q[0] + (q[2] > 0 ? 4 : -6), q[1] + (q[3] > 0 ? 24 : -26));
    });
    [18, 336].forEach(function (lx) {                     // two lanterns and their light
      var gr = c.createRadialGradient(lx + 1, 70, 4, lx + 1, 70, 78);
      gr.addColorStop(0, "rgba(255,196,96,0.55)"); gr.addColorStop(1, "rgba(255,160,60,0)");
      c.fillStyle = gr; c.fillRect(lx - 80, 0, 162, 150);
      r("#20222a", lx, 40, 2, 16); r("#20222a", lx - 5, 56, 12, 3); r("#20222a", lx - 4, 59, 10, 20); r("#20222a", lx - 5, 78, 12, 3);
      r("#ffb53f", lx - 3, 60, 8, 17); r("#ffe08a", lx - 1, 63, 4, 12); r("#ffffff", lx, 67, 2, 5);
    });
    var v = c.createRadialGradient(178, 95, 70, 178, 100, 215);
    v.addColorStop(0, "rgba(255,200,120,0.14)"); v.addColorStop(0.55, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,0.6)");
    c.fillStyle = v; c.fillRect(0, 0, 356, 200);
  });

  // the sign at the top, on two chains
  make("qb_sign", 112, 27, function (r, rand) {
    [16, 93].forEach(function (x) { for (var y = 0; y < 8; y += 3) { r("#20222a", x, y, 3, 3); r(IRONL, x + 1, y, 1, 2); } });
    beam(r, rand, 2, 6, 108, 20);
    nail(r, 6, 9); nail(r, 103, 9); nail(r, 6, 20); nail(r, 103, 20);
  });

  // a piece of old paper with torn edges
  function paper(key, w, h, big) {
    make(key, w, h, function (r, rand, c) {
      var P = "#ecd6a4", PL = "#f8eac4", PD = "#cfae72", PE = "#9c7740";
      var i, n, fold = big ? 12 : 6;
      r(P, 1, 1, w - 2, h - 2);
      for (i = 0; i < w * h / 26; i++) r(rand() < 0.5 ? "#e4cb94" : "#f2dfb2", 1 + rand() * (w - 6), 1 + rand() * (h - 3), 1 + rand() * 4, 1);
      for (i = 0; i < (big ? 9 : 3); i++) r("rgba(160,112,52,0.18)", 2 + rand() * (w - 18), 2 + rand() * (h - 10), 6 + rand() * 9, 3 + rand() * 4);
      r(PD, 1, h - 4, w - 2, 3); r(PD, w - 4, 1, 3, h - 2); r(PL, 2, 2, w - 5, 1); r(PL, 2, 2, 1, h - 6);
      for (i = 0; i < w; i++) {
        n = rand() < 0.3 ? 2 : (rand() < 0.5 ? 1 : 0); c.clearRect(i, 0, 1, n); r(PE, i, n, 1, 1);
        n = rand() < 0.3 ? 3 : (rand() < 0.5 ? 1 : 0); c.clearRect(i, h - n, 1, n); r(PE, i, h - n - 1, 1, 1);
      }
      for (i = 0; i < h; i++) {
        n = rand() < 0.25 ? 2 : (rand() < 0.5 ? 1 : 0); c.clearRect(0, i, n, 1); r(PE, n, i, 1, 1);
        n = rand() < 0.25 ? 2 : (rand() < 0.5 ? 1 : 0); c.clearRect(w - n, i, n, 1); r(PE, w - n - 1, i, 1, 1);
      }
      for (i = 0; i < fold; i++) { c.clearRect(w - 1 - i, h - fold + i, i + 1, 1); r("#b98f52", w - 3 - i, h - fold + i, 2, 1); }      // a torn corner
      if (big) {                                          // a border with curls
        var b = 6, E = "#a9824a";
        r(E, b, b, w - b * 2, 1); r(E, b, h - b - 1, w - b * 2 - 6, 1); r(E, b, b, 1, h - b * 2); r(E, w - b - 1, b, 1, h - b * 2 - 6);
        [[b, b], [w - b - 5, b], [b, h - b - 5]].forEach(function (q) { r(E, q[0], q[1], 5, 5); r(P, q[0] + 1, q[1] + 1, 3, 3); r("#8a2c22", q[0] + 2, q[1] + 2, 1, 1); });
      }
    });
  }
  paper("qb_note_a", 43, 64); paper("qb_note_b", 53, 62); paper("qb_big", 184, 162, true);

  make("qb_pin", 5, 6, function (r) {
    r("rgba(0,0,0,0.3)", 2, 4, 3, 2); r("#20222a", 0, 0, 5, 5); r("#b9c0cc", 1, 1, 3, 3); r("#ffffff", 1, 1, 1, 1); r("#767d8a", 3, 3, 1, 1);
  });
  // wax seals: red = a story quest, green = done
  [["qb_wax", "#a3231f", "#d8483c", "#6d1512"], ["qb_wax_ok", "#2f7a3a", "#5cb865", "#1c4f25"]].forEach(function (q) {
    make(q[0], 13, 13, function (r) {
      r(q[3], 3, 0, 7, 13); r(q[3], 0, 3, 13, 7); r(q[3], 1, 1, 11, 11); r(q[1], 3, 1, 7, 11); r(q[1], 1, 3, 11, 7); r(q[2], 3, 2, 4, 1); r(q[2], 2, 3, 1, 4);
      r(q[3], 4, 4, 5, 5); r(q[2], 6, 4, 1, 5); r(q[2], 4, 6, 5, 1);
    });
  });
  make("qb_sword", 34, 34, function (r) {                 // stuck in the wood, point down to the right
    var i;
    for (i = 0; i < 20; i++) { r("#20222a", 11 + i, 11 + i, 5, 3); r("#dfe6ee", 12 + i, 11 + i, 2, 2); r("#98a0b0", 13 + i, 12 + i, 2, 1); }
    for (i = 0; i < 12; i++) { r("#20222a", 6 + i, 17 - i, 4, 4); r("#e8b93a", 7 + i, 18 - i, 2, 2); }
    for (i = 0; i < 8; i++) { r("#20222a", 3 + i, 3 + i, 4, 4); r(i % 2 ? "#7a2a1e" : "#a8433b", 4 + i, 4 + i, 2, 2); }
    r("#20222a", 0, 0, 6, 6); r("#e8b93a", 1, 1, 4, 4); r("#e5484d", 2, 2, 2, 2);
  });
  make("qb_frame", 44, 44, function (r, rand) {           // the picture frame on an opened note
    beam(r, rand, 0, 0, 44, 44); r(DARK, 4, 4, 36, 36); r("#c9b283", 5, 5, 34, 34); r("#d8c496", 5, 5, 34, 16);
    nail(r, 1, 1); nail(r, 40, 1); nail(r, 1, 40); nail(r, 40, 40);
  });
  make("qb_prop", 34, 34, function (r, rand) {            // the board you find on the map
    r("rgba(0,0,0,0.25)", 2, 32, 31, 2);
    beam(r, rand, 3, 5, 4, 28); beam(r, rand, 27, 5, 4, 28);
    r(DARK, 4, 7, 26, 19); r("#7c3f2a", 5, 8, 24, 17); r("#693120", 5, 13, 24, 1); r("#693120", 5, 19, 24, 1);
    beam(r, rand, 0, 2, 34, 5); beam(r, rand, 2, 24, 30, 4);
    [[7, 9, 6, 8], [15, 10, 5, 6], [22, 9, 6, 7], [9, 18, 7, 6], [19, 18, 7, 5]].forEach(function (q, i) {
      r("#ecd6a4", q[0], q[1], q[2], q[3]); r("#9c7740", q[0], q[1] + q[3] - 1, q[2], 1);
      r("#6b4f3a", q[0] + 1, q[1] + 2, q[2] - 2, 1); r("#6b4f3a", q[0] + 1, q[1] + 4, q[2] - 3, 1);
      r(i % 2 ? "#b9c0cc" : "#d8483c", q[0] + 2, q[1], 1, 1);
    });
    r("#ffd866", 14, 3, 6, 2);
  });
};

// a board standing on the map (y = where it meets the ground)
QUESTBOARD.prop = function (scene, x, y) {
  QUESTBOARD.paint(scene);
  scene.add.image(x, y, "qb_prop").setOrigin(0.5, 1).setScale(3).setDepth(y);
  scene.solids.push({ x: x - 45, y: y - 26, w: 90, h: 26 });
  scene.interactables.push({ x: x, y: y + 14, tag: "questboard", name: "READ THE QUEST BOARD", top: y - 104,
    act: function () { QUESTBOARD.open(scene, { at: "board" }); } });
};

/* ---------------- the ribbon ---------------- */
QUESTBOARD.noBanner = function (scene) {
  (scene.questBanner || []).forEach(function (o) { scene.tweens.killTweensOf(o); o.destroy(); });
  scene.questBanner = null;
};
QUESTBOARD.banner = function (scene, title, text) {
  QUESTBOARD.paint(scene);
  QUESTBOARD.noBanner(scene);
  var objs = [
    scene.add.image(400, 130, "qb_sign").setScale(4.4, 3.2),
    UI.text(scene, 400, 130, title, 13, UI.GOLD, { stroke: "#24130c", strokeThickness: 5 }).setOrigin(0.5),
    UI.text(scene, 400, 154, text, 8, "#fff3d6", { stroke: "#24130c", strokeThickness: 4 }).setOrigin(0.5)
  ];
  scene.questBanner = objs;
  scene.events.once("shutdown", function () { scene.questBanner = null; });
  objs.forEach(function (o) { o.setDepth(5390).setScrollFactor(0).setAlpha(0); o.y -= 40; });
  scene.tweens.add({ targets: objs, alpha: 1, y: "+=40", duration: 320, ease: "Back.easeOut" });
  scene.tweens.add({ targets: objs, alpha: 0, delay: 2300, duration: 450, onComplete: function () {
    objs.forEach(function (o) { o.destroy(); });
    if (scene.questBanner === objs) scene.questBanner = null;
  } });
};

/* ---------------- the board on the whole screen ---------------- */
QUESTBOARD.open = function (scene, opt) {
  if (scene.questBoard) return;
  opt = opt || {};
  var reg = scene.registry, at = opt.at || "board";
  var INK = "#3a2412", RED = "#8a2c22", FADED = "#7d6238";
  var notes = QUESTBOARD.notes(reg);
  var objs = [], page = [], cards = [], sel = 0, open = null, btns = [], btn = 0, busy = false, msg = null, sure = null;
  var tapped = -1;                                         // touch: the note that was tapped once (the second tap opens it)
  QUESTBOARD.paint(scene);
  QUESTBOARD.noBanner(scene);                              // the ribbon would cover the notes

  function put(list, o, depth) { o.setDepth(depth).setScrollFactor(0); list.push(o); return o; }
  function text(list, depth, x, y, s, size, color, extra) { return put(list, UI.text(scene, x, y, s, size, color, extra), depth); }
  function wipe(list) { list.forEach(function (o) { scene.tweens.killTweensOf(o); o.destroy(); }); list.length = 0; }
  function hit(list, depth, x, y, w, h, over, down) {
    var z = put(list, scene.add.rectangle(x + w / 2, y + h / 2, w, h, 0x000000, 0.001), depth);
    z.setInteractive({ useHandCursor: true });
    z.on("pointerover", over);
    z.on("pointerdown", down);
    return z;
  }
  // pictures side by side, as big as fits
  function pictures(list, depth, pic, x, y, size, dark) {
    pic.forEach(function (key, i) {
      if (!scene.textures.exists(key)) return;
      var im = put(list, scene.add.image(x + (i - (pic.length - 1) / 2) * size * 0.36, y + (pic.length > 1 && i !== 1 ? -size * 0.1 : size * 0.04), key), depth + (i === 1 ? 0.1 : 0));
      im.setScale(size / Math.max(im.width, im.height) * (pic.length > 1 ? 0.6 : 1));
      if (dark) im.setTint(0x3a2412).setAlpha(0.7);
    });
  }
  function stamp(list, depth, x, y, word, color, size) {
    var t = text(list, depth, x, y, word, size, color).setOrigin(0.5).setAngle(-10);
    var b = put(list, scene.add.rectangle(x, y, t.width + 16, t.height + 12).setStrokeStyle(3, Phaser.Display.Color.HexStringToColor(color).color).setAngle(-10), depth);
    return [t, b];
  }
  function gone() { scene.questBoard = null; }
  function close(quiet) {
    if (!quiet) SND.sfx("back");
    scene.events.off("shutdown", gone);
    UI.popKeys(scene, onKey);
    wipe(page); wipe(objs);
    LINEUP.pad(scene, false);
    gone();
    if (!quiet && opt.onClose) opt.onClose();
  }
  function followed(n) { return QUESTS.followId(reg) === n.id; }

  /* ---- the board ---- */
  function card(n, i) {
    var top = i < 5, w = top ? 129 : 159, h = top ? 192 : 186;
    var x = top ? 110 + i * 145 : 130 + (i - 5) * 180, y = top ? [92, 84, 95, 86, 93][i] : [306, 313, 304, 311][i - 5];
    var d = 5303, left = x - w / 2, from = objs.length;
    var locked = n.state === "locked", paper = top ? "qb_note_a" : "qb_note_b";
    var c = { n: n, x: x, up: false };
    put(objs, scene.add.image(x + 5, y + 6, paper).setOrigin(0.5, 0).setScale(3).setFlipX(i % 2 === 1).setTint(0).setAlpha(0.35), d);
    var sheet = put(objs, scene.add.image(x, y, paper).setOrigin(0.5, 0).setScale(3).setFlipX(i % 2 === 1), d);
    if (n.state === "done") sheet.setTint(0xd6cdb8);
    text(objs, d + 1, x, y + (top ? 24 : 22), n.head, 8, locked ? FADED : RED, { wordWrap: { width: w - 18 }, align: "center", lineSpacing: 2 }).setOrigin(0.5, 0);
    put(objs, scene.add.rectangle(x, y + (top ? 82 : 76), 62, 56, locked ? 0xc9b283 : 0xdcc592).setStrokeStyle(3, locked ? 0xa9824a : 0x6b4a2b), d + 1);
    pictures(objs, d + 2, n.pic, x, y + (top ? 82 : 76), 48, locked);
    text(objs, d + 1, x, y + (top ? 117 : 111), locked && n.kind === "job" ? "???" : n.title, 7, locked ? FADED : INK,
      { wordWrap: { width: w - 18 }, align: "center", lineSpacing: 3 }).setOrigin(0.5, 0);
    put(objs, scene.add.image(x, y + 8, "qb_pin").setScale(3).setFlipX(i % 2 === 0), d + 3);

    var label = null;
    if (n.state === "done") stamp(objs, d + 4, x, y + 92, "DONE", "#2f7a3a", 11);
    else if (n.state === "ready") label = ["READY!", "#ffffff", "#2f7a3a"];
    else if (n.state === "open") label = ["NEW!", "#3a2412", "#ffd866"];
    else if (locked) label = ["LOCKED", "#f4e9c8", "#6b4f3a"];
    else if (n.kind === "job") label = ["IN PROGRESS", "#ffffff", "#3a6ea5"];
    if (label) {
      var t = text(objs, d + 4, x, y + h - 20, label[0], 8, label[1], { backgroundColor: label[2], padding: { x: 5, y: 3 } }).setOrigin(0.5);
      if (n.state === "open" || n.state === "ready") scene.tweens.add({ targets: t, alpha: 0.55, duration: 520, yoyo: true, repeat: -1 });
    }
    if (n.kind !== "job" && !label) put(objs, scene.add.image(x + (top ? 0 : 56), y + h - 18, n.state === "done" ? "qb_wax_ok" : "qb_wax").setScale(2), d + 3);
    if (followed(n) && n.state !== "done") put(objs, scene.add.image(left + 15, y + 16, "star").setScale(1.8), d + 4);
    c.edge = put(objs, scene.add.rectangle(x, y + h / 2, w + 6, h + 4).setStrokeStyle(4, 0xffd866), d + 4).setVisible(false);
    c.objs = objs.slice(from);
    hit(objs, d + 5, left, y, w, h, function () { if (!open && !busy && !TOUCH.on) choose(i, true); }, function () {
      if (open || busy) return;
      if (TOUCH.on && (tapped !== i || sel !== i)) { tapped = i; choose(i); } else { choose(i, true); show(); }
    });
    return c;
  }

  function choose(i, quiet) {
    cards.forEach(function (c, j) {                          // the note you point at lifts off the board
      if (c.up === (j === i)) return;
      c.up = j === i;
      c.edge.setVisible(c.up);
      c.objs.forEach(function (o) { o.y += c.up ? -6 : 6; });
    });
    if (sel !== i || !quiet) msg.setText(hint());
    sel = i;
    if (!quiet) SND.sfx("move");
  }
  function hint() {
    return TOUCH.on ? "TAP A NOTE TWICE TO READ IT.   B: CLOSE" : "ARROWS: CHOOSE A NOTE   ENTER: READ   ESC: CLOSE";
  }

  function board() {
    wipe(objs);
    notes = QUESTBOARD.notes(reg);
    put(objs, scene.add.rectangle(W / 2, 300, W, 600, 0x000000, 0.85), 5300).setInteractive();
    put(objs, scene.add.image(400, 300, "qb_back").setScale(3), 5301);
    put(objs, scene.add.image(400, -2, "qb_sign").setOrigin(0.5, 0).setScale(3), 5302);
    text(objs, 5303, 400, 46, "QUEST BOARD", 18, UI.GOLD, { stroke: "#24130c", strokeThickness: 6 }).setOrigin(0.5);
    cards = [];
    notes.forEach(function (n, i) { cards.push(card(n, i)); });

    // the sword in the corner (give it a pull)
    var sword = put(objs, scene.add.image(-28, 2, "qb_sword").setOrigin(0).setScale(3), 5302);
    sword.setInteractive({ useHandCursor: true }).on("pointerdown", function () {
      if (open || busy) return;
      SND.sfx("swing");
      scene.tweens.killTweensOf(sword);
      scene.tweens.add({ targets: sword, angle: { from: -3, to: 3 }, duration: 50, yoyo: true, repeat: 4, onComplete: function () { sword.setAngle(0); } });
      msg.setText("IT IS STUCK. NOBODY KNOWS WHO LEFT IT HERE.");
    });

    // how many seals you have, and your rank
    var got = notes.filter(function (n) { return n.state === "done"; }).length;
    var rank = QUESTBOARD.RANKS.find(function (r) { return got >= r[0]; })[1];
    text(objs, 5303, 30, 556, "RANK", 8, "#e8c98a");
    text(objs, 5303, 30, 574, rank, 10, UI.GOLD);
    notes.forEach(function (n, i) { put(objs, scene.add.image(206 + i * 28, 575, n.state === "done" ? "qb_wax_ok" : "qb_wax").setScale(2).setAlpha(n.state === "done" ? 1 : 0.28), 5303); });
    text(objs, 5303, 456, 575, got + "/" + notes.length, 10, "#ffffff", { raw: true }).setOrigin(0, 0.5);
    msg = text(objs, 5304, 400, 547, hint(), 8, "#fff3d6", { stroke: "#1a0e08", strokeThickness: 4 }).setOrigin(0.5);
    var shut = text(objs, 5306, 770, 562, "CLOSE  X", 9, UI.GOLD, { backgroundColor: "#4a2816", padding: { x: 9, y: 6 } }).setOrigin(1, 0);
    shut.setInteractive({ useHandCursor: true }).on("pointerdown", function () { if (!open && !busy) close(); });
    choose(sel, true);
  }

  /* ---- one note, opened ---- */
  // what you can do with it
  function actions(n) {
    var list = [], boss = at === "sugus", mine = n.state === "active" || n.state === "ready";
    if (n.kind === "job" && n.state === "open" && at !== "phone") list.push(["ACCEPT", accept]);
    if (n.kind !== "main" && n.state === "ready" && boss) list.push([n.kind === "job" ? "HAND IN" : "COLLECT", handIn]);
    // the arrow can follow the story (its next quest) or a job
    if (mine && !followed(n) && (n.kind !== "main" || n.now)) list.push(["FOLLOW", follow]);
    if (boss && n.state === "active") list.push(["ASK BIG BOSS", ask]);
    list.push(["GO BACK", back]);
    if (n.kind === "job" && mine) list.push(["DROP", drop]);            // last, so ENTER does not land on it
    return list;
  }
  function advice(n) {
    if (n.state === "done" || (n.kind === "gift" && n.state === "locked")) return "";
    if (n.state === "locked") return "TALK TO BIG BOSS FIRST.";
    if (n.state === "open") return at === "phone" ? "TAKE THIS JOB AT A QUEST BOARD." : "";
    if (n.state === "ready" && at !== "sugus") return "GO TO BIG BOSS FOR YOUR REWARD.";
    return followed(n) ? "THE GOLD ARROW FOLLOWS THIS QUEST." : "";
  }

  function show(again) {
    wipe(page);
    var n = notes[sel], d = 5320;
    open = n;
    sure = null;
    btn = 0;
    tapped = -1;
    if (!again) SND.sfx("ok");
    var hidden = n.state === "locked" && n.kind === "job";
    put(page, scene.add.rectangle(W / 2, 300, W, 600, 0x000000, 0.55), d).setInteractive().on("pointerdown", function () { if (!busy) back(); });
    put(page, scene.add.image(400, 296, "qb_big").setScale(3), d + 1).setInteractive();      // a tap on the paper does not close it
    put(page, scene.add.image(400, 64, "qb_pin").setScale(4), d + 2);
    text(page, d + 2, 400, 82, n.head, 18, RED).setOrigin(0.5, 0);
    text(page, d + 2, 400, 114, hidden ? "???" : n.title, 11, INK).setOrigin(0.5, 0);
    var line = put(page, scene.add.graphics(), d + 2);
    line.fillStyle(0xa9824a, 1); line.fillRect(176, 142, 448, 2); line.fillRect(392, 138, 16, 10);

    // left: the picture, where it is, the reward
    put(page, scene.add.image(230, 222, "qb_frame").setScale(3), d + 2);
    pictures(page, d + 3, n.pic, 230, 222, 92, hidden);
    text(page, d + 2, 164, 298, "WHERE", 8, RED);
    text(page, d + 2, 164, LANG.th ? 316 : 314, hidden ? "???" : n.where, 8, INK, { wordWrap: { width: 160 }, lineSpacing: 4 });
    text(page, d + 2, 164, 372, "REWARD", 8, RED);
    var x = 180, loot = n.loot || {}, any = false;
    function prize(key, count) {
      any = true;
      var im = put(page, scene.add.image(x, 412, key), d + 3);
      im.setScale(30 / Math.max(im.width, im.height));
      if (count) text(page, d + 3, x + 18, 412, count, 8, INK, { raw: true }).setOrigin(0, 0.5);
      x += count ? 56 : 42;
    }
    if (loot.gold) prize("coin", String(loot.gold));
    if (loot.gear) prize(INVENTORY.LOOKS[loot.gear].icon, "");
    Object.keys(loot.items || {}).forEach(function (id) { prize(INVENTORY.LOOKS[id].icon, "x" + loot.items[id]); });
    if (!any) text(page, d + 2, 164, 392, "FRIENDS AND GLORY", 8, INK, { wordWrap: { width: 160 } });

    // right: his words, then the things to do
    var words = hidden ? "???" : (n.body || []).map(function (s) { return LANG.tr(s.replace(/^Sugus: /, "")); }).join(" ");
    var body = text(page, d + 2, 342, 158, words, 8, INK, { raw: true, wordWrap: { width: 290 }, lineSpacing: 7 });
    var y = Math.max(282, body.y + body.height + 12);
    text(page, d + 2, 342, y, "TO DO", 8, RED);
    y += 20;
    (hidden ? [] : n.steps).forEach(function (s) {
      var box = put(page, scene.add.graphics(), d + 2);
      box.fillStyle(0x6b4a2b, 1); box.fillRect(342, y, 14, 14);
      box.fillStyle(0xf8eac4, 1); box.fillRect(344, y + 2, 10, 10);
      if (s.done) {
        box.fillStyle(0x2f7a3a, 1);
        box.fillRect(344, y + 6, 4, 4); box.fillRect(347, y + 8, 4, 4); box.fillRect(350, y + 4, 4, 5); box.fillRect(353, y, 4, 5);
      }
      var t = text(page, d + 2, 364, y + (LANG.th ? -3 : 3), LANG.tr(s.text) + (s.count ? "  " + s.count : ""), 8, s.done ? FADED : INK,
        { raw: true, wordWrap: { width: 264 }, lineSpacing: 4 });
      y += Math.max(22, t.height + 8);
    });
    text(page, d + 2, 626, 428, "- BIG BOSS", 8, RED).setOrigin(1, 0);
    var tip = advice(n);
    if (tip) text(page, d + 2, 400, 458, tip, 8, "#2b5a8a").setOrigin(0.5);
    if (n.state === "done") stamp(page, d + 4, 560, 398, "DONE", "#2f7a3a", 18);

    // the buttons, wooden like the board
    var list = actions(n), bw = list.length > 3 ? 108 : 134, gap = 10, total = list.length * bw + (list.length - 1) * gap;
    btns = list.map(function (a, i) {
      var bx = 400 - total / 2 + i * (bw + gap);
      var b = { run: a[1], g: put(page, scene.add.graphics(), d + 3), x: bx, w: bw };
      b.t = text(page, d + 4, bx + bw / 2, 493, a[0], 8, "#ffffff").setOrigin(0.5);
      hit(page, d + 5, bx, 474, bw, 38, function () { if (btn !== i && !busy) { btn = i; light(); } }, function () { if (!busy) { btn = i; light(); press(); } });
      return b;
    });
    light();
    if (!again) {
      var fade = page.filter(function (o) { return o.type !== "Rectangle"; });
      fade.forEach(function (o) { o.setAlpha(0); });
      scene.tweens.add({ targets: fade, alpha: 1, duration: 130 });
    }
  }
  function light() {
    btns.forEach(function (b, i) {
      var on = i === btn;
      b.g.clear();
      b.g.fillStyle(on ? 0xffd866 : 0x24130c, 1); b.g.fillRect(b.x, 474, b.w, 38);
      b.g.fillStyle(on ? 0xa56c3f : 0x6f4023, 1); b.g.fillRect(b.x + 3, 477, b.w - 6, 32);
      b.g.fillStyle(on ? 0xc58a55 : 0x8a5530, 1); b.g.fillRect(b.x + 3, 477, b.w - 6, 3);
      b.t.setColor(on ? "#fff3b0" : "#f4e9c8");
    });
  }
  function press() { if (btns[btn]) btns[btn].run(); }
  function back() { SND.sfx("back"); wipe(page); open = null; btns = []; }
  function redo() { SAVE.autosave(reg); board(); show(true); }

  /* ---- what the buttons do ---- */
  function accept() {
    QUESTS.accept(reg, open.id);
    SND.sfx("join");
    if (at === "sugus") VOICE.say("sugus", "job");
    redo();
    QUESTBOARD.banner(scene, "QUEST ACCEPTED", open.title);
  }
  function follow() {
    QUESTS.set(reg, { follow: open.kind === "job" ? open.id : "main" });
    SND.sfx("ok");
    redo();
  }
  function drop() {                                         // press twice, so a slip does not lose a job
    if (sure !== open.id) { sure = open.id; btns[btn].t.setText("SURE?"); SND.sfx("error"); return; }
    QUESTS.drop(reg, open.id);
    SND.sfx("back");
    redo();
  }
  function ask() {
    var n = open;
    close(true);
    if (n.kind === "job") QUESTS.remind(scene, n.id); else QUESTS.tell(scene, n.id);
  }
  // the stamp comes down on the paper, then BIG BOSS says his line
  function handIn() {
    var n = open;
    busy = true;
    var s = stamp(page, 5330, 560, 398, "DONE", "#2f7a3a", 18);
    s.forEach(function (o) { o.setScale(3).setAlpha(0); });
    scene.tweens.add({ targets: s, scale: 1, alpha: 1, duration: 190, ease: "Quad.easeIn", onComplete: function () {
      SND.sfx("hit");
      scene.cameras.main.shake(120, 0.004);
    } });
    scene.time.delayedCall(850, function () {
      close(true);
      QUESTBOARD.banner(scene, "QUEST COMPLETE", n.title);
      if (n.kind === "gift") QUESTS.gift(scene); else QUESTS.handIn(scene, n.id);
    });
  }

  /* ---- keyboard ---- */
  function onKey(k) {
    if (busy) return;
    var left = k === "LEFT" || k === "A", right = k === "RIGHT" || k === "D", up = k === "UP" || k === "W", down = k === "DOWN" || k === "S";
    var ok = k === "ENTER" || k === "SPACE", out = k === "ESC" || k === "P" || k === "Q";
    if (open) {
      if (out) back();
      else if (ok) press();
      else if ((left || right) && btns.length > 1) { btn = (btn + (right ? 1 : btns.length - 1)) % btns.length; SND.sfx("move"); light(); }
      return;
    }
    if (out) close();
    else if (ok) show();
    else if (left) choose((sel + notes.length - 1) % notes.length);
    else if (right) choose((sel + 1) % notes.length);
    else if ((down && sel < 5) || (up && sel >= 5)) {       // to the nearest note of the other row
      var best = -1;
      cards.forEach(function (c, i) {
        if ((i < 5) !== (sel < 5) && (best < 0 || Math.abs(c.x - cards[sel].x) < Math.abs(cards[best].x - cards[sel].x))) best = i;
      });
      choose(best);
    }
  }

  // start on the note that matters most: one to hand in, then a new one, then the story
  var first = notes.findIndex(function (n) { return n.state === "ready"; });
  if (first < 0 && at !== "phone") first = notes.findIndex(function (n) { return n.state === "open"; });
  if (first < 0) first = notes.findIndex(function (n) { return n.now; });
  sel = Math.max(0, first);
  scene.questBoard = true;
  scene.events.once("shutdown", gone);
  LINEUP.pad(scene, true);
  UI.pushKeys(scene, onKey);
  SND.sfx("ok");
  board();
};
