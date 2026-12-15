// quests.js - BIG BOSS Sugus (the quest giver), the main and side quests, his phone calls, the two goal
// lines at the bottom of the screen, and the gold arrow that points the way. The side quests and his lines are in data.js.
//   registry "quests" = { met, gang, shades, side: which side quest, active, dome, canteen, read, track,
//                         calls: { which calls have rung }, missed: the call you did not pick up }

const QUESTS = {
  state: function (reg) { return Object.assign({ side: 0, track: "main" }, reg.get("quests")); },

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
      { id: "supinij",  done: !!reg.get("wonHistory"),  text: "Beat Teacher Supinij",        where: "(Phanurangsi, room 625)" }
    ];
  },

  // is the current side quest finished (but not yet reported)?
  ready: function (reg) {
    var q = QUESTS.state(reg);
    var side = D.quests[q.side];
    if (!q.active || !side) return false;
    if (side.id === "drink") return !!reg.get("drink");
    if (side.id === "patrol") return !!(q.dome && q.canteen);
    return !!q.read;
  },

  // what to do next: { main, side }, either may be null
  goals: function (reg) {
    var q = QUESTS.state(reg);
    var next = QUESTS.main(reg).find(function (m) { return !m.done; });
    var main = next || (q.shades ? null : { id: "shades", text: "Collect your reward from BIG BOSS", where: "(Building 2, floor 3, by room 233)" });
    var side = D.quests[q.side];
    var small = null;
    if (q.met && q.active && side) {
      small = QUESTS.ready(reg) ? { id: "ready", text: side.ready } : { id: side.id, text: side.goal };
    }
    return { main: main, side: small };
  },

  // the goal the arrow follows
  tracked: function (reg) {
    var g = QUESTS.goals(reg);
    var q = QUESTS.state(reg);
    // the arrow follows the side quest only when the player chose that in the pause menu (pick); BIG BOSS's menu never flips it
    return q.track === "side" && q.pick ? (g.side || g.main) : (g.main || g.side);
  },

  // where a goal is: campus building, floor, and the thing there
  target: function (reg, id) {
    if (id === "meet" || id === "shades" || id === "ready") return { b: "building2", floor: 3, tag: "sugus" };
    if (id === "gang") return { b: "building2", floor: 3, tag: "room:3", classroom: true };
    if (id === "gangster") return { b: "toilet", tag: "gang" };
    if (id === "nette") return { b: "bldg9", floor: 2, tag: "room:1" };
    if (id === "supinij") return { b: "phanu", floor: 2, tag: "room:5" };
    if (id === "drink") return { b: "momocha" };
    if (id === "patrol") return { b: QUESTS.state(reg).dome ? "canteen" : "dome" };
    if (id === "homework") return { b: "phanu", floor: 1, tag: "notice" };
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
    if (here === "room") return "leave";
    var inside = { corridor: "building2", bldg9: "bldg9", bldg6: "phanu" }[here];
    if (inside !== t.b) return "down";
    if (scene.floor !== t.floor) return t.floor > scene.floor ? "up" : "down";
    return t.tag;
  },

  /* ---------------- talking to BIG BOSS ---------------- */
  // First time: his speech, then the job menu. Later: the job menu at once (or the reward, when everything is done).
  talk: function (scene) {
    var reg = scene.registry;
    var q = QUESTS.state(reg);

    if (!q.met) {
      QUESTS.set(reg, { met: true });
      SAVE.autosave(reg);
      VOICE.say("sugus", "hello");
      scene.openDialog(D.sugus.meet, function () { QUESTS.menu(scene); });
    } else if (!q.shades && QUESTS.main(reg).every(function (m) { return m.done; })) {
      LOOT.giveGear(reg, "shades");
      QUESTS.set(reg, { shades: true });
      SAVE.autosave(reg);
      VOICE.say("sugus", "done");
      scene.openDialog(D.sugus.shades);
    } else {
      QUESTS.menu(scene);
    }
  },

  // The quest giver screen: pick MAIN QUEST or SIDE QUEST.
  menu: function (scene) {
    var reg = scene.registry;
    var q = QUESTS.state(reg);
    var side = D.quests[q.side];
    var g = QUESTS.goals(reg);
    var objs = [], menu = null, info = null;
    function put(o) { o.setDepth(5301).setScrollFactor(0); objs.push(o); return o; }
    function close() {
      UI.popKeys(scene, onKey);
      LINEUP.pad(scene, false);
      menu.destroy();
      objs.forEach(function (o) { o.destroy(); });
    }
    // what each choice is about, under the menu
    function describe(i) {
      if (i === 0) {
        return g.main ? "MAIN  " + g.main.text + "\n" + g.main.where : "MAIN  ALL DONE. BIG BOSS IS PROUD OF YOU.";
      }
      if (i === 1) {
        if (!side) return "SIDE  NO MORE JOBS FOR NOW.";
        if (QUESTS.ready(reg)) return "SIDE  DONE!  " + side.ready;
        return q.active ? "SIDE  " + side.goal : "SIDE  A NEW JOB IS WAITING FOR YOU.";
      }
      return "SEE YOU LATER.";
    }
    function pick(i) {
      close();
      if (i === 0) {
        QUESTS.set(reg, { track: "main", pick: false });
        var now = QUESTS.main(reg).find(function (m) { return !m.done; });
        var lines = now && D.sugus.main[now.id] ? D.sugus.main[now.id] : [D.sugus.idle];
        SAVE.autosave(reg);
        VOICE.say("sugus", "job");
        scene.openDialog(lines);
      } else if (i === 1) {
        QUESTS.sideTalk(scene);
      } else {
        SND.sfx("back");
      }
    }
    function onKey(k) {
      if (k === "UP" || k === "W") menu.move(-1);
      else if (k === "DOWN" || k === "S") menu.move(1);
      else if (k === "ENTER" || k === "SPACE") menu.choose();
      else if (k === "ESC" || k === "P" || k === "Q") { SND.sfx("back"); close(); }
    }
    put(UI.panel(scene, 150, 110, 500, 340));
    put(UI.panel(scene, 170, 128, 76, 56, { fill: 0x2a2a52 }));
    put(scene.add.image(208, 156, "sugus_face").setScale(4));
    put(UI.text(scene, 268, 134, "BIG BOSS SUGUS", 13, UI.GOLD));
    put(UI.text(scene, 268, 164, "WHAT DO YOU NEED?", 9, "#dfe4f2"));
    menu = new UI.Menu(scene, 200, 220, [
      { label: "MAIN QUEST" },
      { label: "SIDE QUEST" + (side && QUESTS.ready(reg) ? "  !" : "") },
      { label: "LEAVE" }
    ], {
      size: 12, lineH: 34, depth: 5302, fixed: true,
      onMove: function (i) { info.setText(describe(i)); },
      onChoose: function (i) { pick(i); }
    });
    var line = scene.add.graphics();
    line.fillStyle(0x3b3b6b, 1);
    line.fillRect(170, 334, 460, 3);
    put(line);
    info = put(UI.text(scene, 180, 350, describe(0), 9, "#ffffff", { wordWrap: { width: 440 }, lineSpacing: 8 }));
    put(UI.text(scene, 400, 428, TOUCH.on ? "A: CHOOSE   B: LEAVE" : "ENTER: CHOOSE   ESC: LEAVE", 8, UI.GOLD)).setOrigin(0.5);
    UI.pushKeys(scene, onKey);
    LINEUP.pad(scene, true);
  },

  // The side quest: hear the job, wait for it, or hand it in. (One job at a time, in order.)
  sideTalk: function (scene) {
    var reg = scene.registry;
    var q = QUESTS.state(reg);
    var side = D.quests[q.side];
    var lines, clip = "job";
    if (side && QUESTS.ready(reg)) {
      lines = side.done.slice();
      clip = "done";
      if (side.id === "drink") reg.set("drink", null);          // the Boss drinks it
      if (side.reward.gold) reg.set("gold", reg.get("gold") + side.reward.gold);
      Object.keys(side.reward.items || {}).forEach(function (id) { LOOT.add(reg, id, side.reward.items[id]); });
      QUESTS.set(reg, { side: q.side + 1, active: false, dome: false, canteen: false, read: false, track: "main", pick: false });   // job handed in: the arrow goes back to the story
      if (D.quests[q.side + 1]) lines.push(D.sugus.moreJobs);
      scene.refreshHud();
    } else if (side && q.active) {
      lines = [side.wait];
    } else if (side) {
      lines = side.ask;
      QUESTS.set(reg, { active: true, track: "side", pick: true });   // a job you just took: the arrow leads to it
    } else {
      lines = [D.sugus.noJobs];
    }
    SAVE.autosave(reg);
    VOICE.say("sugus", clip);
    scene.openDialog(lines);
  },

  /* ---------------- the phone: BIG BOSS rings ---------------- */
  // In the order they are checked. The side-quest call is last.
  CALLS: ["gang", "gangwin", "nette", "supinij"],

  callKey: function (id, q) { return id === "side" ? "side" + q.side : id; },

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
      supinij: !!reg.get("wonHistory")
    };
    var story = QUESTS.CALLS.filter(function (id) { return due[id] && !done[id]; });
    if (story.length > 1) {                   // an old save with many wins: only the newest news rings
      var calls = Object.assign({}, done);
      story.slice(0, -1).forEach(function (id) { calls[id] = true; });
      QUESTS.set(reg, { calls: calls });
    }
    if (story.length) return story[story.length - 1];
    return QUESTS.ready(reg) && !done[QUESTS.callKey("side", q)] ? "side" : null;
  },

  // the words of a call (he says the same when you ring him back)
  callLines: function (id) { return D.sugus.calls[id]; },

  // the phone rings: ENTER answers, ESC (or ten seconds) and it is a missed call
  ring: function (scene, id, onEnd) {
    var reg = scene.registry;
    var q = QUESTS.state(reg);
    var calls = Object.assign({}, q.calls);
    calls[QUESTS.callKey(id, q)] = true;                      // it never rings twice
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

  // the BIG BOSS app on the phone: ring him up (a missed call first, then a hint about what to do next)
  // How many times you rang him lately. Calls count when they are close together (within ANGER.gap ms);
  // 3rd = annoyed, 4th = angry warning, 5th = he switches the phone off for ANGER.off ms. Not saved: a new session starts calm.
  ANGER: { gap: 120000, off: 90000, n: 0, last: 0, until: 0 },

  anger: function () {
    var A = QUESTS.ANGER, now = Date.now();
    if (now < A.until) return "closed";
    if (A.until) { A.until = 0; A.n = 0; A.last = 0; return "cooled"; }
    if (now - A.last > A.gap) A.n = 0;
    A.n++;
    A.last = now;
    if (A.n >= 5) { A.until = now + A.off; return "off"; }
    if (A.n === 4) return "angry";
    if (A.n === 3) return "annoyed";
    return "calm";
  },

  dial: function (scene) {
    var reg = scene.registry;
    var q = QUESTS.state(reg);
    if (q.missed) return QUESTS.pickUp(scene, q.missed, true);
    var mood = QUESTS.anger();
    if (mood === "closed") { SND.sfx("error"); return scene.toast(D.sugus.dialClosed); }
    if (mood === "off") { SND.sfx("error"); VOICE.say("sugus", "job"); return scene.openDialog(D.sugus.dialOff); }
    if (mood === "angry") { SND.sfx("error"); VOICE.say("sugus", "job"); return scene.openDialog([D.sugus.dialHello].concat(D.sugus.dialAngry)); }
    if (mood === "annoyed") { VOICE.say("sugus", "job"); return scene.openDialog([D.sugus.dialHello, D.sugus.dialAnnoyed]); }
    var lines;
    if (mood === "cooled") lines = [D.sugus.dialCool];
    else lines = null;
    if (lines) { VOICE.say("sugus", "job"); return scene.openDialog(lines); }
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
    VOICE.say("sugus", "job");
    scene.openDialog(lines);
  },

  // you looked at something a side quest may care about: "dome", "canteen" or "read"
  visit: function (scene, what) {
    var reg = scene.registry;
    var q = QUESTS.state(reg);
    var side = D.quests[q.side];
    if (!q.active || !side || q[what]) return;
    var counts = side.id === "patrol" ? (what === "dome" || what === "canteen") : (side.id === "homework" && what === "read");
    if (!counts) return;
    var change = {};
    change[what] = true;
    QUESTS.set(reg, change);
    SAVE.autosave(reg);
    scene.toast(QUESTS.ready(reg) ? "DONE! GO BACK TO BIG BOSS." : "ONE DOWN, ONE TO GO.");
  },

  /* ---------------- on the map: goal lines, arrow, star ---------------- */
  makeUi: function (scene) {
    var line = function (y) {
      return UI.text(scene, W / 2, y, "", 8, "#ffffff", { backgroundColor: "#14142bcc", padding: { x: 6, y: LANG.th ? 0 : 3 } })
        .setOrigin(0.5).setDepth(4490).setScrollFactor(0).setVisible(false);
    };
    var arrow = scene.add.image(0, 0, "pointer").setScale(4).setDepth(4480).setVisible(false);
    var dot = scene.add.circle(755 + DW, 16, 5, 0xe5262c).setStrokeStyle(2, 0xf4e9c8).setDepth(5003).setScrollFactor(0).setVisible(false);   // a missed call
    return { main: line(LANG.th ? 531 : 542), side: line(LANG.th ? 553 : 559), arrow: arrow, dot: dot, star: null, m: null, s: null, calm: null, ringing: false };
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

    var t = cur ? QUESTS.target(reg, cur.id) : null;

    // the star on the little campus map
    if (scene.mini) {
      var b = t && D.campus.buildings.find(function (x) { return x.id === t.b; });
      if (!ui.star) ui.star = scene.add.image(0, 0, "star").setScale(1.6).setDepth(4804).setScrollFactor(0);
      ui.star.setVisible(!!b && !scene.shop && scene.mini.you.visible).setAlpha(Math.floor(time / 300) % 2 ? 1 : 0.45);
      if (b) ui.star.setPosition(scene.mini.T.X(b.x + b.w / 2), scene.mini.T.Y(b.y + b.h / 2));
    }

    // the arrow in the world
    var tag = t && free ? QUESTS.step(scene, t) : null;
    var it = tag ? scene.interactables.find(function (x) { return x.tag === tag; }) : null;
    if (!it || scene.nearest() === it) { ui.arrow.setVisible(false); return; }
    var bob = Math.sin(time / 170) * 5;
    var cam = scene.cameras.main;
    var view = cam.worldView;
    var top = it.top !== undefined ? it.top : it.y - 66;
    var off = scene.mini && (it.x < view.x + 30 || it.x > view.right - 30 || it.y < view.y + 90 || it.y > view.bottom - 60);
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
