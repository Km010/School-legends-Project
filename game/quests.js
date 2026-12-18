// quests.js - BIG BOSS Sugus (the quest giver), the main and side quests, his phone calls, the two goal
// lines at the bottom of the screen, and the gold arrow that points the way. The side quests and his lines are in data.js.
// The screen with all the notes is in quest-board.js.
//   registry "quests" = { met, gang, shades, jobs: { drink: "active" | "done", ... }, follow: "main" or the id of a job,
//                         dome, canteen, read, told: [story quests already announced],
//                         calls: { which calls have rung }, missed: the call you did not pick up }

const QUESTS = {
  state: function (reg) {
    var q = Object.assign({ follow: "main" }, reg.get("quests"));
    if (q.jobs) { q.jobs = Object.assign({}, q.jobs); return q; }
    // a save from before the quest board: one job at a time, counted by "side"
    var n = q.side || 0;
    q.jobs = {};
    q.calls = Object.assign({}, q.calls);
    D.quests.forEach(function (job, i) {
      if (i < n) q.jobs[job.id] = "done";
      else if (i === n && q.active) {
        q.jobs[job.id] = "active";
        if (q.track === "side" && q.pick) q.follow = job.id;
      }
      if (q.calls["side" + i]) q.calls["job:" + job.id] = true;
    });
    ["side", "active", "track", "pick"].forEach(function (k) { delete q[k]; });
    return q;
  },

  set: function (reg, changes) { reg.set("quests", Object.assign(QUESTS.state(reg), changes)); },

  // the story, in order
  main: function (reg) {
    var q = QUESTS.state(reg);
    if (!q.gang && reg.get("recruited").length >= 3) {     // stays done even if somebody leaves later
      q.gang = true;
      QUESTS.set(reg, { gang: true });
    }
    return [
      { id: "meet",     done: !!q.met,                  text: "Talk to BIG BOSS Sugus",      where: "(Building 2, floor 3, by room 233)" },
      { id: "gang",     done: !!q.gang,                 text: "Get 3 in your gang",          where: "(ask your friends)" },
      { id: "gangster", done: !!reg.get("wonGang"),     text: "Clear the Partimer Gangster", where: "(school toilet, by the canteen)" },
      { id: "nette",    done: !!reg.get("won"),         text: "Beat Teacher Nette",          where: "(Building 9, room 921)" },
      { id: "supinij",  done: !!reg.get("wonHistory"),  text: "Beat Teacher Supinij",        where: "(Phanurangsi, room 625)" },
      // extra: after the reward of BIG BOSS
      { id: "kongpandin", extra: true, done: !!reg.get("wonGym"), text: "Beat Teacher Kongpandin", where: "(Building 2, room 224)" }
    ];
  },

  // is a job finished (but not yet reported)? Without an id: is any of them?
  ready: function (reg, id) {
    if (!id) return !!QUESTS.readyJobs(reg).length;
    var q = QUESTS.state(reg);
    if (q.jobs[id] !== "active") return false;
    if (id === "drink") return !!reg.get("drink");
    if (id === "patrol") return !!(q.dome && q.canteen);
    if (id === "eco") return !!q.planted;
    if (id === "polish") return !!q.shined;
    if (id === "teas") return !!q.teas;
    return !!q.read;
  },
  readyJobs: function (reg) { return D.quests.filter(function (job) { return QUESTS.ready(reg, job.id); }); },

  // what to do next: { main, side }, either may be null. side = the job you follow, or else the first one you have
  goals: function (reg) {
    var q = QUESTS.state(reg);
    var next = QUESTS.main(reg).find(function (m) { return !m.done; });
    var main = next && (!next.extra || q.shades) ? next : (q.shades ? null : { id: "shades", text: "Collect your reward from BIG BOSS", where: "(Building 2, floor 3, by room 233)" });
    var mine = D.quests.filter(function (job) { return q.jobs[job.id] === "active"; });
    var job = mine.find(function (j) { return j.id === q.follow; }) || mine.find(function (j) { return QUESTS.ready(reg, j.id); }) || mine[0];
    var small = null;
    if (job) small = QUESTS.ready(reg, job.id) ? { id: "ready", job: job.id, text: job.ready } : { id: job.id, job: job.id, text: job.goal };
    return { main: main, side: small };
  },

  // the goal the arrow follows: a job only when the player chose it (or just took it)
  tracked: function (reg) {
    var g = QUESTS.goals(reg);
    return g.side && g.side.job === QUESTS.state(reg).follow ? g.side : (g.main || g.side);
  },
  // the same as the id of a note on the quest board
  followId: function (reg) {
    var t = QUESTS.tracked(reg);
    return t ? t.job || t.id : null;
  },

  // taking a job and giving it up
  accept: function (reg, id) {
    var q = QUESTS.state(reg);
    q.jobs[id] = "active";
    QUESTS.set(reg, { jobs: q.jobs, follow: id });            // a job you just took: the arrow leads to it
  },
  FLAGS: { patrol: ["dome", "canteen"], homework: ["read"], eco: ["sapling", "soil", "planted"], polish: ["shined"], teas: ["teas"] },     // what a job remembers while you do it
  drop: function (reg, id) {
    var q = QUESTS.state(reg);
    delete q.jobs[id];
    var change = { jobs: q.jobs, follow: q.follow === id ? "main" : q.follow };
    (QUESTS.FLAGS[id] || []).forEach(function (f) { change[f] = false; });
    QUESTS.set(reg, change);
  },

  // The MOMOCHA shop that is closest to you (there are two). In a building you are at its door.
  nearestShop: function (reg, scene) {
    var list = D.campus.buildings;
    var shops = list.filter(function (b) { return b.shop; });
    var place = reg.get("place") || DEFAULT_PLACE, x, y;
    if (scene && scene.T && scene.player && scene.cfg.place.id === "campus") {
      x = (scene.player.x - scene.T.ox) / scene.T.fx;
      y = 70 + (scene.player.y - scene.T.oy) / scene.T.fy;
    } else {
      var home = list.find(function (b) { if (place.id === "momocha") return b.id === place.door; if (place.id === "hall") return b.hall; return place.id === "bldg9" ? b.lab : (place.id === "bldg6" || place.id === "garden" ? b.history : (place.id === "toilet" ? b.toilet : (place.id === "shoeshop" ? b.shoes : b.home))); });
      x = home.door[0]; y = home.door[1];
    }
    var far = function (b) { return Math.hypot(b.door[0] - x, b.door[1] - y) - (b.id === QUESTS.shop ? 12 : 0); };     // 12: no flicker half way
    var best = shops.slice().sort(function (a, b) { return far(a) - far(b); })[0];
    return (QUESTS.shop = best.id);
  },

  // where a goal is: campus building, floor, and the thing there
  target: function (reg, id, scene) {
    if (id === "meet" || id === "shades" || id === "ready") return { b: "building2", floor: 3, tag: "sugus" };
    if (id === "gang") return { b: "building2", floor: 3, tag: "room:3", classroom: true };
    if (id === "gangster") return { b: "toilet", tag: "gang" };
    if (id === "nette") return { b: "bldg9", floor: 2, tag: "room:1" };
    if (id === "supinij") return { b: "phanu", floor: 2, tag: "room:5" };
    if (id === "kongpandin") return { b: "building2", floor: D.building2.english.floor, tag: "room:" + D.building2.english.room };
    if (id === "drink") return { b: QUESTS.nearestShop(reg, scene), tag: "counter" };
    if (id === "patrol") return { b: QUESTS.state(reg).dome ? "canteen" : "dome" };
    if (id === "homework") return { b: "phanu", floor: 1, tag: "notice" };
    if (id === "polish") return { b: "shoeshop", tag: "bench" };
    if (id === "teas") return { b: QUESTS.nearestShop(reg, scene), tag: "teabar" };
    if (id === "eco") {                        // b = where the arrow leads, map = the building the star goes on
      var f = QUESTS.state(reg);
      if (!f.sapling) return { b: "pot", map: "toilet" };
      if (!f.soil) return { b: "garden", map: "phanu", tag: "soil" };
      return { b: "toilet", tag: "stall2" };
    }
    return null;
  },

  // which thing on THIS map leads towards the target (the tag of something you can use)
  step: function (scene, t) {
    var here = scene.cfg.place.id;
    if (here === "campus") return "b:" + t.b;
    if (here === "classroom") {
      if (t.classroom) {
        var friend = scene.interactables.find(function (it) { return it.tag && it.tag.indexOf("npc:") === 0; });
        if (friend) return friend.tag;
      }
      return "leave";
    }
    if (here === "toilet") return t.b === "toilet" ? t.tag : "leave";
    if (here === "garden") return t.b === "garden" ? t.tag : "leave";
    if (here === "shoeshop") return t.b === "shoeshop" ? t.tag : "leave";
    if (here === "hall") return "leave";
    if (here === "momocha") return /^momocha/.test(t.b) ? t.tag : "leave";      // both doors lead to the same room
    if (here === "room") return "leave";
    var inside = { corridor: "building2", bldg9: "bldg9", bldg6: "phanu" }[here];
    if (inside !== t.b) return "down";
    if (scene.floor !== t.floor) return t.floor > scene.floor ? "up" : "down";
    return t.tag;
  },

  /* ---------------- talking to BIG BOSS ---------------- */
  // First time: his speech, then the quest board. Later: the board at once (with the reward when everything is done).
  talk: function (scene) {
    var reg = scene.registry;
    if (QUESTS.state(reg).met) return QUESTBOARD.open(scene);
    QUESTS.set(reg, { met: true });
    SAVE.autosave(reg);
    VOICE.say("sugus", "hello");
    scene.openDialog(D.sugus.meet, function () { QUESTBOARD.open(scene); });
  },

  say: function (scene, clip, lines) {
    SAVE.autosave(scene.registry);
    VOICE.say("sugus", clip);
    scene.openDialog(lines);
  },

  // the story is finished: the shades
  gift: function (scene) {
    var reg = scene.registry;
    if (QUESTS.state(reg).shades) return;
    LOOT.giveGear(reg, "shades");
    QUESTS.set(reg, { shades: true });
    QUESTS.say(scene, "done", D.sugus.shades);
  },

  // what he says about a story quest, or about a job that is not finished
  tell: function (scene, id) { QUESTS.say(scene, "job", D.sugus.main[id] || [D.sugus.idle]); },
  remind: function (scene, id) { QUESTS.say(scene, "job", [D.quests.find(function (j) { return j.id === id; }).wait]); },

  // a finished job: the reward, and his thanks
  handIn: function (scene, id) {
    var reg = scene.registry;
    if (!QUESTS.ready(reg, id)) return;
    var q = QUESTS.state(reg);
    var job = D.quests.find(function (j) { return j.id === id; });
    if (id === "drink") reg.set("drink", null);          // the Boss drinks it
    if (job.reward.gold) reg.set("gold", reg.get("gold") + job.reward.gold);
    Object.keys(job.reward.items || {}).forEach(function (it) { LOOT.add(reg, it, job.reward.items[it]); });
    q.jobs[id] = "done";
    QUESTS.set(reg, { jobs: q.jobs, follow: q.follow === id ? "main" : q.follow });      // the arrow goes back to the story
    var left = D.quests.some(function (j) { return !q.jobs[j.id]; });
    var all = D.quests.every(function (j) { return q.jobs[j.id] === "done"; });
    scene.refreshHud();
    QUESTS.say(scene, "done", job.done.concat(left ? [D.sugus.moreJobs] : (all && !reg.get("wonHistory") ? [D.sugus.noJobs] : [])));
  },

  /* ---------------- the phone: BIG BOSS rings ---------------- */
  // In the order they are checked. The side-quest call is last.
  CALLS: ["gang", "gangwin", "nette", "supinij", "gym", "gymwin"],

  callKey: function (reg, id) {
    if (id !== "side") return id;
    var done = QUESTS.state(reg).calls || {};
    var job = QUESTS.readyJobs(reg).find(function (j) { return !done["job:" + j.id]; });
    return job ? "job:" + job.id : null;
  },

  // which call should ring now (or null). Each one rings only once.
  callDue: function (reg) {
    QUESTS.main(reg);                         // keeps the "gang" mark up to date
    var q = QUESTS.state(reg);
    if (!q.met || q.missed) return null;
    var done = q.calls || {};
    var due = {
      gang: !!q.gang && !reg.get("wonGang"),
      gangwin: !!reg.get("wonGang"),
      nette: !!reg.get("won"),
      supinij: !!reg.get("wonHistory"),
      gym: !!q.shades && !reg.get("wonGym"),
      gymwin: !!reg.get("wonGym")
    };
    var story = QUESTS.CALLS.filter(function (id) { return due[id] && !done[id]; });
    if (story.length > 1) {                   // an old save with many wins: only the newest news rings
      var calls = Object.assign({}, done);
      story.slice(0, -1).forEach(function (id) { calls[id] = true; });
      QUESTS.set(reg, { calls: calls });
    }
    if (story.length) return story[story.length - 1];
    return QUESTS.callKey(reg, "side") ? "side" : null;
  },

  // the words of a call (he says the same when you ring him back)
  callLines: function (id) { return D.sugus.calls[id]; },

  // the phone rings: ENTER answers, ESC (or ten seconds) and it is a missed call
  ring: function (scene, id, onEnd) {
    var reg = scene.registry;
    var q = QUESTS.state(reg);
    var calls = Object.assign({}, q.calls);
    calls[QUESTS.callKey(reg, id) || id] = true;                      // it never rings twice
    QUESTS.set(reg, { calls: calls });

    var objs = [], over = false, bell = null, quit = null;
    function put(o) { o.setDepth(5301).setScrollFactor(0); objs.push(o); return o; }
    function finish(answered) {
      if (over) return;
      over = true;
      UI.popKeys(scene, onKey);
      if (bell) bell.remove(false);
      if (quit) quit.remove(false);
      scene.tweens.killTweensOf(objs);
      objs.forEach(function (o) { o.destroy(); });
      if (onEnd) onEnd();
      if (answered) {
        SND.sfx("ok");
        QUESTS.pickUp(scene, id, false);
      } else {
        QUESTS.set(reg, { missed: id });
        SAVE.autosave(reg);
        scene.toast("MISSED CALL: BIG BOSS");
      }
    }
    function onKey(k) {
      if (k === "ENTER" || k === "SPACE") finish(true);
      else if (k === "ESC" || k === "P" || k === "Q") finish(false);
    }
    put(UI.panel(scene, 180, 62, 440, 112, { border: 0xff8a80, edge: 0x7a1f26 }));
    put(UI.panel(scene, 198, 80, 84, 62, { fill: 0x2a2a52 }));
    put(scene.add.image(240, 112, "sugus_face").setScale(4.4));
    put(UI.text(scene, 300, 84, "BIG BOSS", 14, UI.GOLD));
    put(UI.text(scene, 300, 112, "IS CALLING YOU...", 9, "#ffffff"));
    var yes = put(UI.text(scene, 300, 142, TOUCH.on ? "A: ANSWER" : "ENTER: ANSWER", 9, "#7be08a", { backgroundColor: "#14142b", padding: { x: 6, y: 4 } }));
    var no = put(UI.text(scene, 470, 142, TOUCH.on ? "B: NOT NOW" : "ESC: NOT NOW", 9, "#ff8a80", { backgroundColor: "#14142b", padding: { x: 6, y: 4 } }));
    yes.setInteractive({ useHandCursor: true }).on("pointerdown", function () { finish(true); });
    no.setInteractive({ useHandCursor: true }).on("pointerdown", function () { finish(false); });
    scene.tweens.add({ targets: objs.slice(), x: "+=3", duration: 60, yoyo: true, repeat: -1 });
    SND.sfx("bell");
    bell = scene.time.addEvent({ delay: 1100, loop: true, callback: function () { SND.sfx("bell"); } });
    quit = scene.time.delayedCall(10000, function () { finish(false); });
    UI.pushKeys(scene, onKey);
  },

  // you picked up (or called him back): the call plays as a talk
  pickUp: function (scene, id, back) {
    var reg = scene.registry;
    if (back) QUESTS.set(reg, { missed: null });
    var lines = [back ? D.sugus.dialMissed : D.sugus.callHello].concat(QUESTS.callLines(id));
    SAVE.autosave(reg);
    VOICE.say("sugus", "job");
    scene.openDialog(lines);
  },

  // Ringing him again and again about the same thing makes him angry: two normal answers, then D.sugus.nag one after the other.
  // After the last one he does not pick up for a minute. Something new to talk about, or a pause, and he is calm again.
  NAG_OK: 2, NAG_CALM: 90000, NAG_SULK: 60000,
  nag: { about: "", n: 0, last: 0, sulk: 0 },
  // how angry is this call? 0 = not, 1.. = the line of D.sugus.nag, -1 = he does not pick up
  nagging: function (about, now) {
    var g = QUESTS.nag;
    if (g.about !== about || (g.sulk ? now >= g.sulk : now - g.last > QUESTS.NAG_CALM)) g = QUESTS.nag = { about: about, n: 0, last: 0, sulk: 0 };
    if (g.sulk) return -1;
    g.n++;
    g.last = now;
    var level = Math.max(0, g.n - QUESTS.NAG_OK);
    if (level >= D.sugus.nag.length) g.sulk = now + QUESTS.NAG_SULK;
    return level;
  },

  // the BIG BOSS app on the phone: ring him up (a missed call first, then a hint about what to do next)
  dial: function (scene) {
    var reg = scene.registry;
    var q = QUESTS.state(reg);
    if (q.missed) return QUESTS.pickUp(scene, q.missed, true);
    var lines;
    if (!q.met) {
      lines = [D.sugus.dialHello, D.sugus.dialStranger];
    } else if (!q.shades && QUESTS.main(reg).every(function (m) { return m.done; })) {
      lines = [D.sugus.dialHello, D.sugus.dialReward];
    } else if (QUESTS.ready(reg)) {
      lines = [D.sugus.dialHello, D.sugus.dialSide];
    } else {
      var now = QUESTS.main(reg).find(function (m) { return !m.done; });
      lines = [D.sugus.dialHello].concat(now && D.sugus.main[now.id] ? D.sugus.main[now.id] : [D.sugus.idle]);
    }
    var mad = QUESTS.nagging(lines.join(), Date.now());
    if (mad < 0) {
      SND.sfx("error");
      return scene.openDialog([D.sugus.nagBusy]);
    }
    if (mad) {
      lines = [D.sugus.dialHello].concat(D.sugus.nag[mad - 1]);
      SND.sfx(mad > 1 ? "hit" : "error");
      scene.cameras.main.shake(120 + mad * 90, 0.002 * mad);
    }
    VOICE.say("sugus", "job");
    scene.openDialog(lines);
  },

  // you looked at something a side quest may care about: "dome", "canteen" or "read"
  visit: function (scene, what) {
    var reg = scene.registry;
    var q = QUESTS.state(reg);
    var job = Object.keys(QUESTS.FLAGS).find(function (id) { return QUESTS.FLAGS[id].indexOf(what) !== -1; });
    if (q.jobs[job] !== "active" || q[what]) return;
    var change = {};
    change[what] = true;
    QUESTS.set(reg, change);
    SAVE.autosave(reg);
    scene.toast(QUESTS.ready(reg, job) ? "DONE! GO BACK TO BIG BOSS." : "ONE DOWN, ONE TO GO.");
  },

  /* ---------------- on the map: goal lines, arrow, star ---------------- */
  makeUi: function (scene) {
    var line = function (y) {
      return UI.text(scene, W / 2, y, "", 8, "#ffffff", { backgroundColor: "#14142bcc", padding: { x: 6, y: LANG.th ? 0 : 3 } })
        .setOrigin(0.5).setDepth(4490).setScrollFactor(0).setVisible(false);
    };
    var arrow = scene.add.image(0, 0, "pointer").setScale(4).setDepth(4480).setVisible(false);
    var dot = scene.add.circle(755 + DW, 16, 5, 0xe5262c).setStrokeStyle(2, 0xf4e9c8).setDepth(5003).setScrollFactor(0).setVisible(false);   // a missed call
    return { main: line(LANG.th ? 531 : 542), side: line(LANG.th ? 553 : 559), arrow: arrow, dot: dot, star: null, m: null, s: null, calm: null, ringing: false, marks: [] };
  },

  // "!" = there is a job to take, "?" = there is one to hand in, floating over BIG BOSS
  updateMarks: function (scene, ui, time, free) {
    if (!(ui.markT > time)) {                              // look again four times a second
      ui.markT = time + 250;
      scene.interactables.forEach(function (it) {
        if (it.tag !== "sugus") return;
        var m = ui.marks.find(function (x) { return x.it === it; });
        if (!m) {
          m = { it: it, text: UI.text(scene, it.x, it.top, "", 20, UI.GOLD, { raw: true, stroke: "#3a2412", strokeThickness: 7 }).setOrigin(0.5, 1).setDepth(4479).setVisible(false) };
          ui.marks.push(m);
        }
        m.sign = QUESTBOARD.mark(scene.registry);
        if (m.text.text !== m.sign) m.text.setText(m.sign);
      });
    }
    ui.marks.forEach(function (m) {
      var arrowHere = ui.arrow.visible && Math.abs(ui.arrow.x - m.it.x) < 4;
      m.text.setVisible(free && !!m.sign && !arrowHere);
      if (m.text.visible) m.text.setY(m.it.top - 2 + Math.sin(time / 240) * 4);
    });
  },

  // a story quest just got done: say so once, with the ribbon
  announce: function (scene) {
    var reg = scene.registry;
    var done = QUESTS.main(reg).filter(function (m) { return m.done; });
    var told = QUESTS.state(reg).told;
    var ids = done.map(function (m) { return m.id; });
    if (told && ids.length === told.length && ids.every(function (id) { return told.indexOf(id) !== -1; })) return false;
    QUESTS.set(reg, { told: ids });
    var fresh = told ? done.filter(function (m) { return told.indexOf(m.id) === -1; }) : [];      // an old save: nothing is news
    if (!fresh.length) return false;
    QUESTBOARD.banner(scene, "QUEST COMPLETE", fresh[fresh.length - 1].text);
    SND.sfx("join");
    return true;
  },

  update: function (scene, time) {
    var ui = scene.goalUi || (scene.goalUi = QUESTS.makeUi(scene));
    var reg = scene.registry;
    var free = scene.keyStack.length === 1 && !scene.leaving;
    var g = QUESTS.goals(reg);
    var cur = QUESTS.tracked(reg);

    // a missed call shows as a red dot on the phone button; a new call rings after the screen has been calm for a moment
    ui.dot.setVisible(!!QUESTS.state(reg).missed && !scene.leaving);
    if (!free || ui.ringing || PHONE.el) {
      ui.calm = null;
    } else if (ui.calm === null) {
      ui.calm = time;
    } else if (time - ui.calm > 500 && QUESTS.announce(scene)) {
      ui.calm = time;                                       // a call waits until the ribbon has been read
    } else if (time - ui.calm > 2500) {
      var call = QUESTS.callDue(reg);
      if (call) {
        ui.ringing = true;
        QUESTS.ring(scene, call, function () { ui.ringing = false; ui.calm = null; });
      }
    }

    var m = g.main ? "MAIN  " + g.main.text + "  " + g.main.where : "";
    var s = g.side ? "SIDE  " + g.side.text : "";
    if (ui.m !== m) { ui.m = m; ui.main.setText(m); }
    if (ui.s !== s) { ui.s = s; ui.side.setText(s); }
    ui.main.setVisible(free && !!m);
    ui.side.setVisible(free && !!s);
    // setColor redraws the letters, so only when the colour really changes
    var mc = g.main && cur && cur.id === g.main.id ? UI.GOLD : "#dfe4f2";
    var sc = g.side && cur && cur.id === g.side.id ? UI.GOLD : "#dfe4f2";
    if (ui.mc !== mc) { ui.mc = mc; ui.main.setColor(mc); }
    if (ui.sc !== sc) { ui.sc = sc; ui.side.setColor(sc); }

    var t = cur ? QUESTS.target(reg, cur.id, scene) : null;

    // the star on the little campus map
    if (scene.mini) {
      var b = t && D.campus.buildings.find(function (x) { return x.id === (t.map || t.b); });
      if (!ui.star) ui.star = scene.add.image(0, 0, "star").setScale(1.6).setDepth(4804).setScrollFactor(0);
      ui.star.setVisible(!!b && !scene.shop && scene.mini.you.visible).setAlpha(Math.floor(time / 300) % 2 ? 1 : 0.45);
      if (b) ui.star.setPosition(scene.mini.T.X(b.x + b.w / 2), scene.mini.T.Y(b.y + b.h / 2));
    }

    QUESTS.updateMarks(scene, ui, time, free);

    // the arrow in the world
    var tag = t && free ? QUESTS.step(scene, t) : null;
    var it = tag ? scene.interactables.find(function (x) { return x.tag === tag; }) : null;
    if (!it || scene.nearest() === it) { ui.arrow.setVisible(false); return; }
    var bob = Math.sin(time / 170) * 5;
    var cam = scene.cameras.main;
    var view = cam.worldView;
    var top = it.top !== undefined ? it.top : it.y - 66;
    var off = (scene.mini || scene.scrolls) && (it.x < view.x + 30 || it.x > view.right - 30 || it.y < view.y + 90 || it.y > view.bottom - 60);
    if (off) {          // not on screen yet: point at it from beside the player
      var p = scene.player;
      var a = Math.atan2(it.y - p.y, it.x - p.x);
      ui.arrow.setPosition(p.x + Math.cos(a) * (96 + bob), p.y - 30 + Math.sin(a) * (96 + bob)).setRotation(a - Math.PI / 2);
    } else {
      ui.arrow.setPosition(it.x, top - 34 + bob).setRotation(0);
    }
    ui.arrow.setVisible(true);
  }
};
