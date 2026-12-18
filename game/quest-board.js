// quest-board.js - the QUEST BOARD: a wooden board of pinned notes, like in an old role-playing game,
// sorted into three tabs: STORY, SIDE JOBS and DONE.
//   QUESTBOARD.open(scene)                    take jobs, hand them in, ask about a quest. Only BIG BOSS opens it (QUESTS.talk)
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
    kongpandin: { head: "HEAVY CHALLENGE!", pic: ["kongpandin"], drop: "kongpandin" },
    shades:   { head: "BOUNTY",          pic: ["i_shades"], title: "The Boss's gift", gear: "shades",
                body: ["Finish every quest in the top row, then come to my chair."] }
  },
  JOBS: {
    drink:    { head: "HELP WANTED!", pic: ["i_drink"], where: "(the nearest MOMOCHA)",
                steps: [["Buy a drink at MOMOCHA", "drink"]] },
    patrol:   { head: "BOUNTY", pic: ["a_map"], where: "(Multi Dome and canteen)",
                steps: [["Check the Multi Dome stage", "dome"], ["Check the canteen drinks station", "canteen"]] },
    homework: { head: "HELP WANTED!", pic: ["a_quest"], where: "(Phanurangsi, ground floor)",
                steps: [["Read the Phanurangsi notice board", "read"]] },
    eco:      { head: "HELP WANTED!", pic: ["gd_potplant"], where: "(toilets and school garden)",
                steps: [["Pick up the plant by the toilets", "sapling"], ["Dig soil in the school garden", "soil"], ["Plant it in the toilet", "planted"]] },
    teas:     { head: "HELP WANTED!", pic: ["tea_cup2"], where: "(inside MOMOCHA)",
                steps: [["Have four friends in your gang", "gang4"], ["Make four iced teas at the tea bar", "teas"]] },
    polish:   { head: "HELP WANTED!", pic: ["shop_shoe0"], where: "(Duke's Shoe Shop)",
                steps: [["Polish all four shoes at the bench", "shined"]] }
  },
  RANKS: [[10, "SCHOOL LEGEND"], [6, "HERO"], [3, "HELPER"], [0, "ROOKIE"]],
  TABS: [["story", "STORY", "ALL DONE. BIG BOSS IS PROUD OF YOU."],
         ["jobs",  "SIDE JOBS", "ALL OF BIG BOSS'S JOBS ARE DONE."],
         ["done",  "DONE", "NOTHING HERE YET."]],
  ROWS: 6                  // notes on one page
};

// which tab a note belongs to
QUESTBOARD.tabOf = function (n) { return n.state === "done" ? "done" : (n.kind === "job" ? "jobs" : "story"); };

// the notes of one tab, in the order they are listed: the story in its own order, jobs by what needs you first
QUESTBOARD.list = function (notes, tab, followId) {
  var list = notes.filter(function (n) { return QUESTBOARD.tabOf(n) === tab; });
  if (tab !== "jobs") return list;
  var rank = function (n) { return n.state === "ready" ? 0 : (n.state === "active" ? (n.id === followId ? 1 : 2) : (n.state === "open" ? 3 : 4)); };
  return list.map(function (n, i) { return [rank(n), i, n]; })
    .sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; })
    .map(function (a) { return a[2]; });
};

// the line under a note's name: what to do next, or where
QUESTBOARD.next = function (n) {
  var todo = n.steps.find(function (s) { return !s.done; });
  var say = function (s) { return LANG.tr(s.text) + (s.count ? "  " + s.count : ""); };
  if (n.state === "locked") {
    if (n.kind === "gift") return say(n.steps[0]);
    return LANG.tr(n.kind === "job" ? "TALK TO BIG BOSS FIRST." : "GET YOUR REWARD FROM BIG BOSS FIRST.");
  }
  if (n.kind !== "main" && todo && n.state !== "open") return say(todo);
  return LANG.tr(n.where) + (n.state !== "done" && n.steps[0].count ? "  " + n.steps[0].count : "");
};

// every note on the board, top row first: { id, kind: "main" | "job" | "gift", state, ... }
//   state: "open" (can be taken) "active" "ready" (hand it in) "done" "locked"
QUESTBOARD.notes = function (reg) {
  var q = QUESTS.state(reg);
  var main = QUESTS.main(reg);
  var now = main.find(function (m) { return !m.done; });
  var need = main.filter(function (m) { return !m.extra; }), all = need.every(function (m) { return m.done; });     // what the gift asks for
  var story = function (m) {
    var s = QUESTBOARD.STORY[m.id];
    var steps = [{ text: m.text, done: m.done, count: m.id === "gang" && !m.done ? Math.min(3, reg.get("recruited").length) + "/3" : "" }];
    return { id: m.id, kind: "main", state: m.done ? "done" : (m.extra && !q.shades ? "locked" : "active"), now: m === now, head: s.head, pic: s.pic, title: m.text, where: m.where,
      body: s.body || D.sugus.main[m.id], steps: steps, loot: s.drop ? D.drops[s.drop] : null };
  };
  var out = need.map(story);
  D.quests.forEach(function (job) {
    var s = QUESTBOARD.JOBS[job.id];
    var st = q.jobs[job.id];
    var ready = QUESTS.ready(reg, job.id);
    var steps = s.steps.map(function (p) {
      var friends = TEA.friends(reg);
      if (p[1] === "gang4") {                              // once the teas are made, who is still with you does not matter
        var there = st === "done" || !!q.teas || friends >= TEA.CUPS;
        return { text: p[0], done: there, count: there ? "" : friends + "/" + TEA.CUPS };
      }
      return { text: p[0], done: st === "done" || (st === "active" && (p[1] === "drink" ? !!reg.get("drink") : !!q[p[1]])) };
    });
    steps.push({ text: job.ready, done: st === "done" });
    out.push({ id: job.id, kind: "job", state: st === "done" ? "done" : (ready ? "ready" : st || (q.met ? "open" : "locked")),
      head: s.head, pic: s.pic, title: job.name, where: s.where, body: job.ask, steps: steps, loot: job.reward });
  });
  var g = QUESTBOARD.STORY.shades;
  out.push({ id: "shades", kind: "gift", state: q.shades ? "done" : (all ? "ready" : "locked"), head: g.head, pic: g.pic, title: g.title,
    where: "(Building 2, floor 3, by room 233)", body: g.body, loot: { gear: g.gear },
    steps: [{ text: "Finish the story quests", done: all, count: need.filter(function (m) { return m.done; }).length + "/" + need.length },
            { text: "Collect your reward from BIG BOSS", done: !!q.shades }] });
  return out.concat(main.filter(function (m) { return m.extra; }).map(story));        // the strong one, after everything else
};

// a job to take, or one to hand in? ("!", "?" or "") - shown above BIG BOSS
QUESTBOARD.mark = function (reg) {
  var q = QUESTS.state(reg);
  if (!q.met) return "!";
  var list = QUESTBOARD.notes(reg);
  if (list.some(function (n) { return n.state === "ready"; })) return "?";
  return list.some(function (n) { return n.state === "open"; }) ? "!" : "";
};

/* ---------------- painted pictures (one painted pixel = 3 screen pixels) ---------------- */
QUESTBOARD.paint = function (scene) {
  var tx = scene.textures;
  SHOP.boardPicture(scene);
  TEA.boardPicture(scene);
  var pp = GARDEN.props.potplant;
  GARDEN.paint(scene, "gd_potplant", pp[0], pp[1], pp[2]);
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
  paper("qb_note_b", 41, 62); paper("qb_big", 184, 162, true);

  // a strip of the same paper for the list: only the two ends are torn, so the words stay clean
  make("qb_row", 200, 19, function (r, rand, c) {
    var i, n;
    r("#ecd6a4", 0, 0, 200, 19);
    for (i = 0; i < 120; i++) r(rand() < 0.5 ? "#e4cb94" : "#f2dfb2", 2 + rand() * 192, 2 + rand() * 14, 1 + rand() * 4, 1);
    r("#f8eac4", 1, 1, 198, 1); r("#cfae72", 1, 16, 198, 2); r("#9c7740", 0, 0, 200, 1); r("#9c7740", 0, 18, 200, 1);
    for (i = 0; i < 19; i++) {
      n = rand() < 0.3 ? 2 : (rand() < 0.5 ? 1 : 0); c.clearRect(0, i, n, 1); r("#9c7740", n, i, 1, 1);
      n = rand() < 0.3 ? 2 : (rand() < 0.5 ? 1 : 0); c.clearRect(200 - n, i, n, 1); r("#9c7740", 199 - n, i, 1, 1);
    }
  });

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
QUESTBOARD.open = function (scene) {
  if (scene.questBoard) return;
  var reg = scene.registry;
  var INK = "#3a2412", RED = "#8a2c22", FADED = "#7d6238";
  var notes = QUESTBOARD.notes(reg);
  var objs = [], page = [], rows = [], open = null, btns = [], btn = 0, busy = false, msg = null, sure = null;
  var tab = "story", sel = null;                           // the tab shown, and the id of the note you point at
  var tapped = null;                                       // touch: the note that was tapped once (the second tap opens it)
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
  }
  function followed(n) { return QUESTS.followId(reg) === n.id; }

  /* ---- the board ---- */
  function shown() { return QUESTBOARD.list(notes, tab, QUESTS.followId(reg)); }

  // one note: a strip of pinned paper with its picture, its name, what to do next and how far it is
  function row(n, slot) {
    var x = 36, y = 132 + slot * 62, d = 5303, from = objs.length;
    var locked = n.state === "locked", done = n.state === "done";
    put(objs, scene.add.image(x + 4, y + 4, "qb_row").setOrigin(0).setScale(3).setFlipX(slot % 2 === 1).setTint(0).setAlpha(0.35), d);
    var sheet = put(objs, scene.add.image(x, y, "qb_row").setOrigin(0).setScale(3).setFlipX(slot % 2 === 1), d);
    if (done) sheet.setTint(0xd6cdb8);
    put(objs, scene.add.rectangle(x + 46, y + 28, 46, 44, locked ? 0xc9b283 : 0xdcc592).setStrokeStyle(2, locked ? 0xa9824a : 0x6b4a2b), d + 1);
    pictures(objs, d + 2, n.pic, x + 46, y + 28, 40, locked);
    put(objs, scene.add.image(x + 13, y + 9, "qb_pin").setScale(2), d + 3);
    text(objs, d + 1, x + 82, y + (LANG.th ? 7 : 13), locked && n.kind === "job" ? "???" : n.title, 10, locked ? FADED : INK);
    text(objs, d + 1, x + 82, y + (LANG.th ? 30 : 34), "> " + QUESTBOARD.next(n), 8, n.state === "ready" ? "#2f7a3a" : (locked || done ? FADED : INK), { raw: true });

    var label = null;
    if (done) stamp(objs, d + 4, x + 536, y + 28, "DONE", "#2f7a3a", 10);
    else if (n.state === "ready") label = ["READY!", "#ffffff", "#2f7a3a"];
    else if (n.state === "open") label = ["NEW!", "#3a2412", "#ffd866"];
    else if (locked) label = ["LOCKED", "#f4e9c8", "#6b4f3a"];
    else if (n.kind === "job") label = ["IN PROGRESS", "#ffffff", "#3a6ea5"];
    if (label) {
      var t = text(objs, d + 4, x + 584, y + 17, label[0], 8, label[1], { backgroundColor: label[2], padding: { x: 5, y: 3 } }).setOrigin(1, 0.5);
      if (n.state === "open" || n.state === "ready") scene.tweens.add({ targets: t, alpha: 0.55, duration: 520, yoyo: true, repeat: -1 });
    }
    if (n.kind !== "job" && !label && !done) put(objs, scene.add.image(x + 562, y + 28, "qb_wax").setScale(2), d + 3);
    if (followed(n) && !done) put(objs, scene.add.image(x + 68, y + 11, "star").setScale(1.6), d + 4);
    var c = { id: n.id, up: false };
    c.edge = put(objs, scene.add.rectangle(x + 300, y + 28, 604, 60).setStrokeStyle(4, 0xffd866), d + 4).setVisible(false);
    c.objs = objs.slice(from);
    hit(objs, d + 5, x, y - 2, 600, 62, function () { if (!open && !busy && !TOUCH.on) choose(n.id, true); }, function () {
      if (open || busy) return;
      if (TOUCH.on && (tapped !== n.id || sel !== n.id)) { tapped = n.id; choose(n.id); } else { choose(n.id, true); show(); }
    });
    return c;
  }

  function choose(id, quiet) {
    rows.forEach(function (c) {                             // the note you point at slides out a little
      if (c.up === (c.id === id)) return;
      c.up = c.id === id;
      c.edge.setVisible(c.up);
      c.objs.forEach(function (o) { o.x += c.up ? 6 : -6; });
    });
    if (sel !== id || !quiet) msg.setText(hint());
    sel = id;
    if (!quiet) SND.sfx("move");
  }
  function hint() {
    return TOUCH.on ? "TAP A NOTE TWICE TO READ IT.   B: CLOSE" : "UP / DOWN: NOTE   LEFT / RIGHT: TAB   ENTER: READ   ESC: CLOSE";
  }
  function turnTo(next) {                                   // another tab, from its first note
    if (next === tab) return;
    tab = next; sel = null; tapped = null;
    SND.sfx("move");
    board();
  }
  function step(by) {                                       // up and down the list, turning pages as you go
    var list = shown();
    if (!list.length) return;
    var i = list.findIndex(function (n) { return n.id === sel; });
    var j = (i + by + list.length) % list.length;
    if (Math.floor(i / QUESTBOARD.ROWS) === Math.floor(j / QUESTBOARD.ROWS)) return choose(list[j].id);
    sel = list[j].id;
    SND.sfx("move");
    board();
  }

  // a plank of the same wood as the buttons; lit = the tab you are on
  function plank(x, y, w, h, lit) {
    var g = put(objs, scene.add.graphics(), 5303);
    g.fillStyle(lit ? 0xffd866 : 0x24130c, 1); g.fillRect(x, y, w, h);
    g.fillStyle(lit ? 0xecd6a4 : 0x6f4023, 1); g.fillRect(x + 3, y + 3, w - 6, h - 6);
    g.fillStyle(lit ? 0xf8eac4 : 0x8a5530, 1); g.fillRect(x + 3, y + 3, w - 6, 3);
  }
  function tabs() {
    QUESTBOARD.TABS.forEach(function (t, i) {
      var x = 80 + i * 190, lit = t[0] === tab;
      var mine = notes.filter(function (n) { return QUESTBOARD.tabOf(n) === t[0]; });
      plank(x, 84, 180, 40, lit);
      text(objs, 5304, x + 90, 104, LANG.tr(t[1]) + "  " + mine.length, 9, lit ? "#3a2412" : "#f4e9c8", { raw: true }).setOrigin(0.5);
      var mark = mine.some(function (n) { return n.state === "ready"; }) ? "?" : (mine.some(function (n) { return n.state === "open"; }) ? "!" : "");
      if (mark) text(objs, 5306, x + 172, 86, mark, 16, UI.GOLD, { raw: true, stroke: "#3a2412", strokeThickness: 6 }).setOrigin(0.5);
      hit(objs, 5307, x, 80, 180, 48, function () {}, function () { if (!open && !busy) turnTo(t[0]); });
    });
  }
  function pager(pageNo, pages, list) {
    if (pages < 2) return;
    [["<", 246, -1], [">", 426, 1]].forEach(function (a) {
      var to = pageNo + a[2], can = to >= 0 && to < pages;
      plank(a[1] - 32, 503, 64, 30, false);
      text(objs, 5304, a[1], 518, a[0], 10, "#f4e9c8", { raw: true }).setOrigin(0.5).setAlpha(can ? 1 : 0.35);
      hit(objs, 5307, a[1] - 36, 500, 72, 36, function () {}, function () {
        if (open || busy || !can) return;
        sel = list[to * QUESTBOARD.ROWS].id;
        SND.sfx("move");
        board();
      });
    });
    text(objs, 5304, 336, 518, (pageNo + 1) + " / " + pages, 9, "#ffffff", { raw: true, stroke: "#1a0e08", strokeThickness: 4 }).setOrigin(0.5);
  }
  // how many seals you have, and your rank: a note of its own on the right
  function rankNote() {
    var got = notes.filter(function (n) { return n.state === "done"; }).length;
    var rank = QUESTBOARD.RANKS.find(function (r) { return got >= r[0]; })[1];
    put(objs, scene.add.image(719, 138, "qb_note_b").setOrigin(0.5, 0).setScale(3).setTint(0).setAlpha(0.35), 5303);
    put(objs, scene.add.image(714, 132, "qb_note_b").setOrigin(0.5, 0).setScale(3), 5303);
    put(objs, scene.add.image(714, 140, "qb_pin").setScale(3), 5305);
    text(objs, 5304, 714, 164, "RANK", 8, RED).setOrigin(0.5);
    text(objs, 5304, 714, 180, rank, 10, INK, { align: "center", wordWrap: { width: 100 }, lineSpacing: 4 }).setOrigin(0.5, 0);
    put(objs, scene.add.image(714, 250, "qb_wax_ok").setScale(3), 5304);
    text(objs, 5304, 714, 284, got + " / " + notes.length, 10, INK, { raw: true }).setOrigin(0.5);
  }

  function board() {
    wipe(objs);
    notes = QUESTBOARD.notes(reg);
    put(objs, scene.add.rectangle(W / 2, 300, W, 600, 0x000000, 0.85), 5300).setInteractive();
    put(objs, scene.add.image(400, 300, "qb_back").setScale(3), 5301);
    put(objs, scene.add.image(400, -2, "qb_sign").setOrigin(0.5, 0).setScale(3), 5302);
    text(objs, 5303, 400, 46, "QUEST BOARD", 18, UI.GOLD, { stroke: "#24130c", strokeThickness: 6 }).setOrigin(0.5);

    var list = shown();
    var at = list.findIndex(function (n) { return n.id === sel; });
    if (at < 0) { at = 0; sel = list.length ? list[0].id : null; }
    var pages = Math.max(1, Math.ceil(list.length / QUESTBOARD.ROWS)), pageNo = Math.floor(at / QUESTBOARD.ROWS);
    tabs();
    rows = list.slice(pageNo * QUESTBOARD.ROWS, (pageNo + 1) * QUESTBOARD.ROWS).map(row);
    if (!list.length) {
      var empty = QUESTBOARD.TABS.find(function (t) { return t[0] === tab; })[2];
      text(objs, 5304, 336, 280, empty, 10, "#fff3d6", { stroke: "#1a0e08", strokeThickness: 5, align: "center", wordWrap: { width: 520 }, lineSpacing: 6 }).setOrigin(0.5);
    }
    pager(pageNo, pages, list);
    rankNote();

    // the sword in the corner (give it a pull)
    var sword = put(objs, scene.add.image(-28, 2, "qb_sword").setOrigin(0).setScale(3), 5302);
    sword.setInteractive({ useHandCursor: true }).on("pointerdown", function () {
      if (open || busy) return;
      SND.sfx("swing");
      scene.tweens.killTweensOf(sword);
      scene.tweens.add({ targets: sword, angle: { from: -3, to: 3 }, duration: 50, yoyo: true, repeat: 4, onComplete: function () { sword.setAngle(0); } });
      msg.setText("IT IS STUCK. NOBODY KNOWS WHO LEFT IT HERE.");
    });

    msg = text(objs, 5304, 400, 552, hint(), 8, "#fff3d6", { stroke: "#1a0e08", strokeThickness: 4 }).setOrigin(0.5);
    var shut = text(objs, 5306, 776, 22, "CLOSE  X", 9, UI.GOLD, { backgroundColor: "#4a2816", padding: { x: 9, y: 8 } }).setOrigin(1, 0);
    shut.setInteractive({ useHandCursor: true }).on("pointerdown", function () { if (!open && !busy) close(); });
    choose(sel, true);
  }

  /* ---- one note, opened ---- */
  // what you can do with it
  function actions(n) {
    var list = [], mine = n.state === "active" || n.state === "ready";
    if (n.kind === "job" && n.state === "open") list.push(["ACCEPT", accept]);
    if (n.kind !== "main" && n.state === "ready") list.push([n.kind === "job" ? "HAND IN" : "COLLECT", handIn]);
    // the arrow can follow the story (its next quest) or a job
    if (mine && !followed(n) && (n.kind !== "main" || n.now)) list.push(["FOLLOW", follow]);
    if (n.state === "active") list.push(["ASK BIG BOSS", ask]);
    list.push(["GO BACK", back]);
    if (n.kind === "job" && mine) list.push(["DROP", drop]);            // last, so ENTER does not land on it
    return list;
  }
  function advice(n) {
    if (n.state === "done" || (n.kind === "gift" && n.state === "locked")) return "";
    if (n.state === "locked") return n.kind === "main" ? "GET YOUR REWARD FROM BIG BOSS FIRST." : "TALK TO BIG BOSS FIRST.";
    if (n.state === "open") return "";
    return followed(n) ? "THE GOLD ARROW FOLLOWS THIS QUEST." : "";
  }

  function show(again) {
    var n = notes.find(function (m) { return m.id === sel; }), d = 5320;
    if (!n) return;
    wipe(page);
    open = n;
    sure = null;
    btn = 0;
    tapped = null;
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
    VOICE.say("sugus", "job");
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
    var ok = k === "ENTER" || k === "SPACE", out = k === "ESC" || k === "P";
    if (open) {
      if (out || k === "Q") back();
      else if (ok) press();
      else if ((left || right) && btns.length > 1) { btn = (btn + (right ? 1 : btns.length - 1)) % btns.length; SND.sfx("move"); light(); }
      return;
    }
    if (out) close();
    else if (ok) show();
    else if (up) step(-1);
    else if (down) step(1);
    else if (left || right || k === "Q" || k === "E" || k === "TAB") {
      var ids = QUESTBOARD.TABS.map(function (t) { return t[0]; });
      turnTo(ids[(ids.indexOf(tab) + (left || k === "Q" ? ids.length - 1 : 1)) % ids.length]);
    }
  }

  // open on the note that matters most: one to hand in, then a new one, then the story
  var first = notes.find(function (n) { return n.state === "ready"; }) || notes.find(function (n) { return n.state === "open"; }) ||
    notes.find(function (n) { return n.now && n.state !== "done"; }) ||
    notes.find(function (n) { return n.state === "active" && followed(n); }) || notes.find(function (n) { return n.state === "active"; });
  if (first) { tab = QUESTBOARD.tabOf(first); sel = first.id; }
  scene.questBoard = true;
  scene.events.once("shutdown", gone);
  LINEUP.pad(scene, true);
  UI.pushKeys(scene, onKey);
  SND.sfx("ok");
  board();
};
