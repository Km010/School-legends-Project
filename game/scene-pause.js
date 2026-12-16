// scene-pause.js - pause / help overlay, used by both the classroom and the battle.
// It is not a scene: it draws on top of the scene that opens it and owns the keyboard until closed.
//
//   new PauseMenu(scene, {
//     mode: "world" | "battle",
//     getHeroIds: () => ["pk", ...],
//     onClose: () => {},
//     onQuit: () => {}          // world only
//   });

class PauseMenu {
  constructor(scene, opt) {
    var self = this;
    this.scene = scene;
    this.opt = opt;
    LINEUP.narrow(scene, "pause", true);
    this.layer = [];
    this.content = [];
    this.focus = "list";
    this.heroIdx = 0;
    this.slotSel = Math.max(0, (scene.registry.get("slot") || 1) - 1);
    this.toast = null;

    this.app = opt.app || null;    // opened from a phone app: PARTY, QUESTS, MAP or SETTINGS, each on a screen of its own
    this.sections = this.app
      ? [this.app]
      : opt.mode === "world"
        ? (PauseMenu.inRoom() ? ["RESUME", "CONTROLS", "SETTINGS", "LEAVE ROOM"] : ["RESUME", "CONTROLS", "SETTINGS", "SAVE GAME", "QUIT TO TITLE"])
        : ["RESUME", "PARTY", "BAG", "MUSIC", "CONTROLS", "SETTINGS"].concat(opt.onRun ? ["RUN AWAY"] : []);
    this.setSel = 0;
    this.sub = null;          // the menu on the SETTINGS or QUESTS page

    var dim = scene.add.rectangle(W / 2, 300, W, 600, 0x000000, 0.65).setDepth(6000).setInteractive();
    this.layer.push(dim);
    this.layer.push(UI.panel(scene, 40, 36, 720, 528).setDepth(6001));
    this.layer.push(UI.text(scene, 66, 58, this.app || "PAUSED", 16, UI.GOLD).setDepth(6002));
    var divider = scene.add.graphics().setDepth(6002);
    divider.fillStyle(0x3b3b6b, 1);
    divider.fillRect(236, 90, 3, 450);
    this.layer.push(divider);
    this.hint = UI.text(scene, 66, 530, "ESC: BACK", 8, UI.DIM).setDepth(6002);
    this.layer.push(this.hint);

    if (this.app) {
      this.makeCard();
      this.menu = { destroy: function () {} };           // no list on an app screen
      this.hint.setText("ESC: BACK TO PHONE");
      this.hint.setInteractive({ useHandCursor: true }).on("pointerdown", function () { self.close(); });
    } else {
      this.menu = new UI.Menu(scene, 62, 112, this.sections.map(function (s) { return { label: s }; }), {
        size: 11, lineH: 36, depth: 6002, fixed: true,
        onChoose: function (i) { self.open(i); }
      });
    }

    this.layer.forEach(function (o) { o.setScrollFactor(0); });   // stay put while the campus camera is elsewhere
    this.handler = function (k) { self.onKey(k); };
    UI.pushKeys(scene, this.handler);

    if (this.app) {                                      // straight onto the app's own page
      this.open(0);
      this.hint.setText("ESC: BACK TO PHONE");
    }
  }

  // in an online co-op room: nothing is saved, QUIT TO TITLE would leave the room open, and the difficulty is the host's
  static inRoom() { return typeof COOP !== "undefined" && !!COOP.on; }

  // the app's big icon and a line about it, where the pause list would be
  makeCard() {
    var look = {
      PARTY:    ["a_party", 0xa44f84, "YOUR GANG. SKILLS, WHO YOU PLAY AS, AND KICKING SOMEONE OUT."],
      QUESTS:   ["a_quest", 0x5e3fa8, "THE STORY AND BIG BOSS'S JOBS. CHOOSE WHAT THE ARROW SHOWS."],
      MAP:      ["a_map",   0x2b4f78, "THE WHOLE SCHOOL, AND WHERE YOU ARE."],
      SETTINGS: ["a_gear",  0x3b3b6b, "LANGUAGE, MUSIC, SOUNDS AND VOICES."]
    }[this.app];
    var scene = this.scene;
    var g = scene.add.graphics().setDepth(6002);
    g.fillStyle(0xf4e9c8, 1);
    g.fillRoundedRect(93, 112, 112, 112, 16);
    g.fillStyle(look[1], 1);
    g.fillRoundedRect(97, 116, 104, 104, 12);
    this.layer.push(g);
    this.layer.push(scene.add.image(149, 168, look[0]).setScale(6).setDepth(6003));
    this.layer.push(UI.text(scene, 70, 248, look[2], 8, UI.DIM, { wordWrap: { width: 160 }, lineSpacing: 6 }).setDepth(6003));
  }

  /* ---------- helpers ---------- */
  clearContent() {
    if (this.mapTween) { this.mapTween.stop(); this.mapTween = null; }
    if (this.sub) { this.sub.destroy(); this.sub = null; }
    this.content.forEach(function (o) { o.destroy(); });
    this.content = [];
  }
  put(o) { o.setDepth(6003).setScrollFactor(0); this.content.push(o); return o; }
  txt(x, y, s, size, color, extra) { return this.put(UI.text(this.scene, x, y, s, size, color, extra)); }

  close() {
    SND.sfx("back");
    LINEUP.narrow(this.scene, "pause", false);
    UI.popKeys(this.scene, this.handler);
    this.clearContent();
    this.menu.destroy();
    this.layer.forEach(function (o) { o.destroy(); });
    this.layer = [];
    if (this.opt.onClose) this.opt.onClose();
    if (this.scene.gfxRefresh) this.scene.gfxRefresh();      // a fight: new graphics show as soon as the menu closes
    if (this.app) PHONE.open(this.scene);            // backing out of an app goes back to the phone
  }

  back() {
    SND.sfx("back");
    this.focus = "list";
    this.clearContent();
    this.hint.setText("ESC: BACK");
  }

  open(i) {
    var name = this.sections[i];
    this.section = name;
    this.toast = null;
    this.sureSlot = 0;
    this.clearContent();
    if (name === "RESUME") { this.close(); return; }
    if (name === "BAG" || name === "PHONE" || name === "MUSIC") {          // these have their own screens
      var scene = this.scene;
      var battle = this.opt.mode === "battle";
      this.close();
      if (name === "MUSIC") PHONE.open(scene, { music: true });      // your songs, in the middle of a fight
      else if (name === "PHONE") PHONE.open(scene);
      else INVENTORY.open(scene, { battle: battle });
      return;
    }
    this.focus = "content";
    this.hint.setText("ESC: BACK TO LIST");
    if (name === "PARTY") this.renderParty();
    else if (name === "QUESTS") this.renderQuests();
    else if (name === "MAP") this.renderMap();
    else if (name === "CONTROLS") this.renderControls();
    else if (name === "SETTINGS") this.renderSettings();
    else if (name === "SAVE GAME") this.renderSave();
    else if (name === "QUIT TO TITLE") this.renderQuit();
    else if (name === "LEAVE ROOM") this.renderLeave();
    else if (name === "RUN AWAY") this.renderRun();
  }

  /* ---------- PARTY: one card per friend ---------- */
  renderParty() {
    this.clearContent();
    var ids = this.opt.getHeroIds();
    if (this.heroIdx >= ids.length) this.heroIdx = 0;
    if (this.heroIdx < 0) this.heroIdx = ids.length - 1;
    var id = ids[this.heroIdx];
    var h = D.heroes[id];

    this.txt(256, 90, "< LEFT / RIGHT >   " + (this.heroIdx + 1) + " OF " + ids.length, 8, UI.DIM);
    var world = this.opt.mode === "world";
    var leads = world && id === this.scene.leaderId();
    var canKick = world && !leads;
    if (world) this.txt(736, 64, leads ? "YOU PLAY AS THIS ONE" : (h.playable === false ? "NOT A MAIN CHARACTER" : "ENTER: PLAY AS"), 8, leads ? "#7be08a" : (h.playable === false ? UI.DIM : UI.GOLD)).setOrigin(1, 0);
    this.txt(736, 90, "GANG " + ids.length + "/" + D.maxParty + (canKick ? "   K: KICK OUT" : ""), 8, canKick ? "#ff9b9b" : UI.DIM).setOrigin(1, 0);
    if (this.toast) this.txt(256, 66, this.toast.text, 8, this.toast.color);
    this.put(this.scene.add.ellipse(322, 236, 80, 16, 0x000000, 0.4));
    this.put(this.scene.add.image(322, 232, id).setOrigin(0.5, 1).setScale(6));
    this.txt(400, 112, h.name, 16, UI.GOLD);
    this.txt(400, 138, h.title + "  /  " + (h.role || ""), 8, "#9ec5ff");
    var reg = this.scene.registry;
    var worn = D.gear[(reg.get("equip") || {})[id]];
    this.txt(400, 160, "HP " + (h.hp + ((worn && worn.maxHp) || 0)) + "    ATK " + h.atk, 10, "#ffffff");
    if (worn) this.txt(400, 232, "WEARING: " + worn.name, 8, "#7be08a");
    this.txt(400, 182, "\"" + h.catchphrase + "\"", 8, UI.DIM, { wordWrap: { width: 340 }, lineSpacing: 4 });

    this.txt(256, 254, "SKILLS", 10, UI.GOLD);
    var y = 272;
    var rows = h.skills.map(function (s) {
      var n = D.usesOf(s);
      var uses = n ? "   (" + n + " USE" + (n > 1 ? "S" : "") + ")" : "";
      return [this.txt(256, 0, s.name + uses, 9, "#ffffff"),
              this.txt(256, 0, D.descOf(s), 8, UI.DIM, { wordWrap: { width: 480 }, lineSpacing: 2 })];
    }, this);
    var joke = h.joke ? this.txt(256, 0, "THE JOKE: " + h.joke, 8, "#ffb38a", { wordWrap: { width: 480 }, lineSpacing: 3 }) : null;

    // A long description pushes the next skill down. If that sends the joke off the card, pack tighter.
    for (var pitch = h.skills.length > 5 ? 36 : 42; ; pitch -= 3) {
      y = 272;
      rows.forEach(function (r) {
        r[0].setY(y);
        r[1].setY(y + 14);
        y += Math.max(pitch, r[1].height + (LANG.th ? 11 : 15));   // Thai boxes carry spare room of their own
      });
      if (!joke) break;
      joke.setY(Math.max(y + 4, 480));
      if (joke.y + joke.height <= 558 || pitch <= 24) break;
    }
  }

  /* ---------- QUESTS: the story, BIG BOSS's jobs, and what the arrow follows ---------- */
  renderQuests() {
    this.clearContent();
    var self = this;
    var reg = this.scene.registry;
    var q = QUESTS.state(reg);
    this.txt(256, 90, "QUESTS", 12, UI.GOLD);

    this.txt(256, 122, "MAIN", 9, "#9ec5ff");
    var y = 146, found = false;
    QUESTS.main(reg).forEach(function (m) {
      var now = !m.done && !found;
      if (now) found = true;
      this.txt(256, y, m.done ? "[X]" : "[ ]", 9, m.done ? "#7be08a" : UI.DIM);
      this.txt(296, y, m.text, 9, m.done ? UI.DIM : (now ? UI.GOLD : "#ffffff"));
      this.txt(296, y + 14, m.where, 8, UI.DIM);
      y += 31;
    }, this);

    this.txt(256, 304, "SIDE (FROM BIG BOSS SUGUS)", 9, "#9ec5ff");
    D.quests.forEach(function (side, i) {
      var done = i < q.side;
      var open = q.met && q.active && i === q.side;
      var yy = 326 + i * 22;
      this.txt(256, yy, done ? "[X]" : "[ ]", 9, done ? "#7be08a" : UI.DIM);
      this.txt(296, yy, done || open ? side.name : "???", 9, done ? UI.DIM : (open ? UI.GOLD : UI.DIM));
    }, this);
    var small = QUESTS.goals(reg).side;
    this.txt(256, 396, small ? small.text : (q.met ? "ALL OF BIG BOSS'S JOBS ARE DONE." : "TALK TO BIG BOSS TO GET A JOB."), 8, "#ffffff");

    this.sub = new UI.Menu(this.scene, 256, 424, [{ label: "ARROW FOLLOWS: " + (q.track === "side" && q.pick ? "SIDE QUEST" : "MAIN QUEST") }], {
      size: 10, lineH: 28, depth: 6004, fixed: true,
      onChoose: function () {
        QUESTS.set(reg, { track: q.track === "side" && q.pick ? "main" : "side", pick: true });
        SND.sfx("ok");
        SAVE.autosave(reg);
        self.renderQuests();
      }
    });
    this.txt(256, 470, "ENTER: CHANGE   ESC: BACK", 9, UI.GOLD);
  }

  /* ---------- SETTINGS: language, music, sounds, voices ---------- */
  renderSettings() {
    this.clearContent();
    var self = this;
    var world = this.opt.mode === "world";
    var room = PauseMenu.inRoom();           // in a room: no difficulty (the fights must be the same on every screen), no language reload
    this.txt(256, 100, "SETTINGS", 12, UI.GOLD);
    var items = UI.settingsItems(world && !room, function () { return self.keepPlace(); });
    this.sub = new UI.Menu(this.scene, 256, 146, items, {
      size: 11, lineH: 36, depth: 6004, fixed: true, sel: this.setSel,
      onMove: function (i) { self.setSel = i; },
      onChoose: function (i, it) {
        self.setSel = i;
        self.toast = null;
        it.act();
        if (it.id !== "lang" && it.id !== "studio") self.renderSettings();
      }
    });
    this.txt(256, 416, "ENTER: CHANGE   ESC: BACK", 9, UI.GOLD);
    if (world && !room) this.txt(256, 442, "CHANGING LANGUAGE SAVES THE GAME AND RELOADS.", 8, UI.DIM, { wordWrap: { width: 480 }, lineSpacing: 4 });
    if (world && !room && SETTINGS.data.difficulty === "impossible") {
      this.txt(256, 500, "IMPOSSIBLE IS HELL: TOUGHER ENEMIES, HALF HEALING, 3 ITEMS A FIGHT, NO RUNNING AWAY. LOSE AND THEY TAKE HALF YOUR GOLD.", 8, "#ff6b6b", { wordWrap: { width: 480 }, lineSpacing: 6 });
    }
    if (this.toast) this.txt(256, 472, this.toast.text, 8, this.toast.color, { wordWrap: { width: 480 }, lineSpacing: 6 });
  }

  // before the page reloads (language) or leaves (voice studio): save, and come back to this spot
  keepPlace() {
    var reg = this.scene.registry;
    this.scene.flushPlay();
    if (SAVE.autosave(reg)) {
      try { sessionStorage.setItem("schoollegends.resume", String(reg.get("slot"))); } catch (e) { /* back to the title instead */ }
      return true;
    }
    this.toast = { text: "THIS GAME CANNOT BE SAVED. CHANGE IT ON THE TITLE SCREEN.", color: "#ff9b9b" };
    this.renderSettings();
    return false;
  }

  /* ---------- kick someone out of the gang ---------- */
  renderKickConfirm(id) {
    this.clearContent();
    var h = D.heroes[id];
    var n = D.npcs[id];
    this.put(this.scene.add.image(310, 250, id).setOrigin(0.5, 1).setScale(6));
    this.txt(400, 100, "KICK " + h.name.toUpperCase() + " OUT?", 12, UI.GOLD);
    this.txt(400, 140, h.name.toUpperCase() + " WILL GO BACK TO\n" + n.homeName + "\nAND CAN JOIN THE GANG AGAIN LATER.\n\nTHAT FREES A SPOT IN THE GANG.", 9, "#ffffff", { lineSpacing: 8 });
    this.txt(256, 290, "ENTER: KICK OUT          ESC: NO", 10, UI.GOLD);
  }

  /* ---------- MAP: the school, with a "you are here" marker ---------- */
  renderMap() {
    this.clearContent();
    var self = this;
    var T = CAMPUS.tf(260, 124, 0.52, 0.52);
    this.txt(256, 90, "SCHOOL MAP", 12, UI.GOLD);
    CAMPUS.draw(this.scene, T, { depth: 6003, labels: false, shortLabels: true, fontSize: 6 }).forEach(function (o) { o.setScrollFactor(0); self.content.push(o); });

    var place = this.scene.registry.get("place") || DEFAULT_PLACE;
    var home = D.campus.buildings.filter(function (b) { return place.id === "bldg9" ? b.lab : (place.id === "bldg6" ? b.history : (place.id === "toilet" ? b.toilet : b.home)); })[0];
    var hx = T.X(home.x + home.w - 10), hy = T.Y(home.y + 10);
    var px = hx, py = hy;
    var where;
    if (place.id === "campus" && this.scene.player && this.scene.T) {
      var S = this.scene.T;
      px = T.X((this.scene.player.x - S.ox) / S.fx);
      py = T.Y(70 + (this.scene.player.y - S.oy) / S.fy);
      where = "YOU ARE OUTSIDE ON THE CAMPUS.";
    } else if (place.id === "bldg9") {
      where = "YOU ARE IN BUILDING 9, FLOOR " + place.floor + ".";
    } else if (place.id === "bldg6") {
      where = "YOU ARE IN PHANURANGSI, FLOOR " + place.floor + ".";
    } else if (place.id === "toilet") {
      where = "YOU ARE IN THE SCHOOL TOILET.";
    } else if (place.id === "room") {
      where = "YOU ARE IN BUILDING 2, FLOOR " + place.floor + ", ROOM " + roomNumber(place.floor, place.room) + ".";
    } else if (place.id === "corridor") {
      where = "YOU ARE IN BUILDING 2, FLOOR " + place.floor + ", THE CORRIDOR.";
    } else {
      where = "YOU ARE IN BUILDING 2, FLOOR " + D.building2.start.floor + ", ROOM " + roomNumber(D.building2.start.floor, D.building2.start.room) + ".";
    }
    var goal = QUESTS.tracked(this.scene.registry);
    var t = goal && QUESTS.target(this.scene.registry, goal.id);
    var gb = t && D.campus.buildings.find(function (b) { return b.id === t.b; });
    if (gb) this.put(this.scene.add.image(T.X(gb.x + gb.w / 2), T.Y(gb.y + 10), "star").setScale(2.2)).setDepth(6004);
    var dot = this.put(this.scene.add.circle(px, py, 6, 0xff3b3b, 1).setStrokeStyle(2, 0xffffff, 1));
    dot.setDepth(6004);
    this.mapTween = this.scene.tweens.add({ targets: dot, scale: 1.7, duration: 450, yoyo: true, repeat: -1 });

    this.txt(256, 430, where, 8, "#ffffff");
    this.txt(256, 450, "GOLD OUTLINE = BUILDING 2 (SAM PRAVES). BRIGHT PINK = THE TWO MOMOCHA TEA SHOPS.", 7, UI.DIM, { wordWrap: { width: 480 }, lineSpacing: 4 });
    this.txt(256, 478, "YOUR CLASSROOM: FLOOR " + D.building2.start.floor + ", ROOM " + D.building2.start.room + " FROM THE LEFT. MEP LAB: BUILDING 9, FLOOR 2, ROOM 921. HISTORY: PHANURANGSI, ROOM 625.", 7, UI.DIM, { wordWrap: { width: 480 }, lineSpacing: 4 });
  }

  /* ---------- CONTROLS ---------- */
  renderControls() {
    if (this.opt.mode === "battle") return this.renderFightControls();
    var keys = TOUCH.on ? [
      ["STICK", "WALK, CHOOSE IN MENUS"],
      ["A", "TALK, CONFIRM, NEXT LINE"],
      ["B", "THIS MENU / BACK"],
      ["A (PARTY)", "PLAY AS THAT FRIEND"],
      ["RUN (HOLD)", "RUN"],
      ["KICK", "KICK A FRIEND (PHONE > PARTY)"],
      ["FAST", "BATTLE SPEED x1 / x2"],
      ["TOP BAR", "BAG AND PHONE BUTTONS"],
      ["B (TALKING)", "SKIP THE WHOLE TALK"],
      ["PINCH (2 FINGERS)", "ZOOM IN / OUT"],
      ["TAP SCREEN", "MENUS AND TEXT"]
    ] : [
      ["ARROWS / WASD", "WALK"],
      ["SHIFT (HOLD)", "RUN"],
      ["SPACE / ENTER", "TALK, CONFIRM, NEXT LINE"],
      ["UP / DOWN", "CHOOSE IN MENUS"],
      ["ESC or P", "THIS MENU"],
      ["ESC (TALKING)", "SKIP THE WHOLE TALK"],
      ["ENTER (PARTY)", "PLAY AS THAT FRIEND"],
      ["K", "KICK A FRIEND (PHONE > PARTY)"],
      ["TAB", "INVENTORY"],
      ["V", "PHONE: PARTY, QUESTS, MAP, MUSIC"],
      ["F", "BATTLE SPEED x1 / x2"],
      ["WHEEL or + -", "ZOOM IN / OUT (0: RESET)"],
      ["MOUSE", "CLICK MENUS AND TEXT"]
    ];
    var lines = [
      "TIPS",
      "- PK's RAGE HITS HARD BUT CAN'T BE CONTROLLED.",
      "- PEACH FREEZES SOMETIMES WHEN YAYA WALKS BY.",
      "- AUTO'S RAGE QUIT NEEDS HIM TO BE MAD.",
      "- DUKE'S EAR GRAB NEEDS AUTO (AND MAKES HIM MAD).",
      "- A TEACHER CAN ONLY HIT FIRST'S DOG WHILE IT IS OUT.",
      "- FIND DUKE AT HIS SHOE SHOP ON THE CAMPUS.",
      "- DRINKS FROM MOMOCHA HELP IN THE NEXT FIGHT.",
      "- WIN FIGHTS TO KEEP YOUR GOLD SAFE FROM THE",
      "  REPAIR BILL."
    ];
    this.txt(256, 94, "CONTROLS", 12, UI.GOLD);
    var cols = UI.columns(this.scene, 256, 122, keys, 150, 9, 7);
    cols.forEach(function (c) { this.put(c); }, this);
    var tips = this.txt(256, cols[1].y + cols[1].height + 16, lines.join("\n"), 9, "#ffffff", { lineSpacing: 7 });
    this.fit(cols, tips, 7);
  }

  // Thai letters are taller: close up the lines, then shrink them a little, until the page fits the box
  fit(cols, tips, gap) {
    var all = cols.concat(tips);
    var tooTall = function () { return tips.y + tips.height > 556; };
    var place = function () { tips.y = cols[1].y + cols[1].height + 10; };
    while (tooTall() && gap > 0) {
      gap--;
      all.forEach(function (t) { t.setLineSpacing(gap); });
      place();
    }
    for (var px = parseInt(tips.style.fontSize, 10) - 1; tooTall() && px >= 10; px--) {
      all.forEach(function (t) { t.setFontSize(px); });
      place();
    }
  }

  renderFightControls() {
    var keys = TOUCH.on ? [
      ["STICK", "MOVE THE GOLD SQUARE, CHOOSE"],
      ["A", "CONFIRM, NEXT LINE"],
      ["B", "GO BACK ONE STEP / THIS MENU"],
      ["FAST", "BATTLE SPEED x1 / x2"],
      ["TAP A SQUARE", "WALK THERE OR PICK IT"]
    ] : [
      ["ARROWS / WASD", "MOVE THE GOLD SQUARE, CHOOSE"],
      ["SPACE / ENTER", "CONFIRM, NEXT LINE"],
      ["ESC", "GO BACK ONE STEP / THIS MENU"],
      ["P", "THIS MENU"],
      ["TAB", "INVENTORY"],
      ["F", "BATTLE SPEED x1 / x2"],
      ["MOUSE", "CLICK A SQUARE OR A SKILL"]
    ];
    var lines = [
      "HOW A TURN WORKS",
      "1. PICK FIGHT, MOVE, ITEM OR WAIT.",
      "2. MOVE: WALK TO A BLUE SQUARE (OPTIONAL).",
      "3. FIGHT: PICK A SKILL. RED SHOWS HOW FAR IT REACHES.",
      "4. THEN PICK THE TARGET.",
      "",
      "TIPS",
      "- A SECOND FRIEND NEXT TO AN ENEMY MAKES",
      "  CLOSE HITS STRONGER (FLANK).",
      "- HIT THE SAME ENEMY ONE AFTER ANOTHER:",
      "  COMBO! +10% EACH, UP TO +30%.",
      "- SQUARES WITH ! = THE EXAM. GET OUT!",
      "- BOTH ENEMIES LOVE TO TALK. USE THAT,",
      "  BUT NOT TWICE IN A ROW.",
      this.opt.mode === "battle" && !this.opt.onRun ? "- IMPOSSIBLE: NO RUNNING AWAY." : "- GIVING UP? RUN AWAY IS IN THIS MENU."
    ];
    this.txt(256, 100, "FIGHT CONTROLS", 12, UI.GOLD);
    var cols = UI.columns(this.scene, 256, 130, keys, 150, 9, 8);
    cols.forEach(function (c) { this.put(c); }, this);
    var tips = this.txt(256, cols[1].y + cols[1].height + 18, lines.join("\n"), 9, "#ffffff", { lineSpacing: 8 });
    this.fit(cols, tips, 8);
  }

  /* ---------- SAVE ---------- */
  renderSave() {
    this.clearContent();
    var self = this;
    this.txt(256, 100, "SAVE GAME", 12, UI.GOLD);
    if (!SAVE.available) {
      this.txt(256, 140, "SAVING IS BLOCKED IN THIS BROWSER.\nYOU CAN KEEP PLAYING, BUT PROGRESS\nWILL NOT BE KEPT.", 9, "#ff9b9b", { lineSpacing: 8 });
      return;
    }
    var saves = SAVE.list();
    var current = this.scene.registry.get("slot");
    for (var i = 0; i < 3; i++) {
      var y = 134 + i * 84;
      var sel = i === this.slotSel;
      var g = this.scene.add.graphics();
      g.fillStyle(sel ? 0xffd866 : 0x3b3b6b, 1);
      g.fillRect(256, y, 480, 72);
      g.fillStyle(sel ? 0x2a2a52 : 0x1b1b3a, 1);
      g.fillRect(260, y + 4, 472, 64);
      this.put(g);
      this.txt(274, y + 12, "SLOT " + (i + 1) + (current === i + 1 ? "  (CURRENT)" : ""), 10, sel ? UI.GOLD : "#ffffff");
      var d = saves[i];
      if (d) {
        this.txt(274, y + 40, "GOLD " + d.gold + "   TIME " + UI.fmtTime(d.playMs) + "   " + UI.fmtDate(d.savedAt), 8, UI.DIM);
      } else {
        this.txt(274, y + 40, "- EMPTY -", 8, "#5d6280");
      }
    }
    this.txt(256, 392, "UP / DOWN: CHOOSE    ENTER: SAVE HERE", 9, UI.GOLD);
    if (this.toast) this.txt(256, 420, this.toast.text, 10, this.toast.color);
  }

  doSave() {
    var n = this.slotSel + 1;
    // another game's save: ask first
    if (SAVE.available && SAVE.list()[n - 1] && this.scene.registry.get("slot") !== n && this.sureSlot !== n) {
      this.sureSlot = n;
      SND.sfx("error");
      this.toast = { text: "SLOT " + n + " HAS A SAVE. PRESS AGAIN TO OVERWRITE.", color: "#ff9b9b" };
      this.renderSave();
      return;
    }
    this.sureSlot = 0;
    SND.sfx("save");
    var ok = SAVE.available && SAVE.write(n, SAVE.snapshot(this.scene.registry));
    if (ok) this.scene.registry.set("slot", n);
    this.toast = ok ? { text: "SAVED TO SLOT " + n + "!", color: "#7be08a" } : { text: "COULD NOT SAVE.", color: "#ff9b9b" };
    this.renderSave();
  }

  /* ---------- QUIT ---------- */
  // Run away like a failure: only on a friend's turn, and only after ENTER
  renderRun() {
    this.txt(256, 100, "RUN AWAY LIKE A FAILURE", 12, UI.GOLD);
    if (this.opt.canRun && !this.opt.canRun()) {
      this.txt(256, 140, "YOU CAN ONLY RUN AWAY ON YOUR FRIEND'S TURN.", 9, "#ffffff", { wordWrap: { width: 480 }, lineSpacing: 8 });
      return;
    }
    this.txt(256, 140, "GIVE UP THIS FIGHT AND RUN.\nNO REWARD. THE BOSS IS FULL AGAIN NEXT TIME.\nYOU CAN TRY AGAIN LATER.", 9, "#ffffff", { lineSpacing: 8 });
    this.txt(256, 230, "ENTER: YES, RUN AWAY     ESC: NO", 10, UI.GOLD);
  }

  renderQuit() {
    this.txt(256, 100, "QUIT TO TITLE", 12, UI.GOLD);
    this.txt(256, 140, "RETURN TO THE TITLE SCREEN?\nANYTHING SINCE YOUR LAST SAVE IS LOST.", 9, "#ffffff", { lineSpacing: 8 });
    this.txt(256, 220, "ENTER: YES     ESC: NO", 10, UI.GOLD);
  }

  // leave an online room (co-op): back to the title screen. The host closes the room for everybody.
  renderLeave() {
    var host = typeof COOP !== "undefined" && COOP.role === "host";
    this.txt(256, 100, "LEAVE ROOM", 12, UI.GOLD);
    this.txt(256, 140, "LEAVE THE ROOM?\n" + (host ? "THE ROOM IS CLOSED FOR EVERYBODY." : "THE OTHERS CARRY ON WITHOUT YOU."), 9, "#ffffff", { lineSpacing: 8 });
    this.txt(256, 220, "ENTER: YES     ESC: NO", 10, UI.GOLD);
  }

  /* ---------- keyboard ---------- */
  onKey(k) {
    var up = k === "UP" || k === "W";
    var down = k === "DOWN" || k === "S";
    var ok = k === "ENTER" || k === "SPACE";
    var left = k === "LEFT" || k === "A";
    var right = k === "RIGHT" || k === "D";
    if (this.confirmKick) {
      var kid = this.confirmKick;
      this.confirmKick = null;
      if (ok) {
        this.scene.kickMember(kid);
        this.toast = { text: D.heroes[kid].name.toUpperCase() + " WENT BACK TO " + D.npcs[kid].homeName + ".", color: "#7be08a" };
      }
      this.renderParty();
      return;
    }
    if (this.focus === "list") {
      if (up) this.menu.move(-1);
      else if (down) this.menu.move(1);
      else if (ok) this.menu.choose();
      else if (k === "ESC" || k === "P") this.close();
      return;
    }
    if (k === "ESC" || k === "P") { if (this.app) this.close(); else this.back(); return; }
    if (this.section === "PARTY") {
      if (left) { this.heroIdx--; this.toast = null; SND.sfx("move"); this.renderParty(); }
      else if (right) { this.heroIdx++; this.toast = null; SND.sfx("move"); this.renderParty(); }
      else if (ok && this.opt.mode === "world") {
        var who = this.opt.getHeroIds()[this.heroIdx];
        if (who && this.scene.setLeader(who)) {
          SND.sfx("join");
          this.toast = { text: "YOU NOW PLAY AS " + D.heroes[who].name.toUpperCase() + "!", color: "#7be08a" };
          this.renderParty();
        } else if (who && D.heroes[who].playable === false) {
          SND.sfx("error");
        }
      } else if (k === "K" && this.opt.mode === "world") {
        var ids = this.opt.getHeroIds();
        var pick = ids[this.heroIdx];
        if (pick && pick !== this.scene.leaderId()) { SND.sfx("error"); this.confirmKick = pick; this.renderKickConfirm(pick); }
      }
    } else if (this.section === "SAVE GAME") {
      if (up || down) this.sureSlot = 0;
      if (up) { this.slotSel = (this.slotSel + 2) % 3; this.toast = null; SND.sfx("move"); this.renderSave(); }
      else if (down) { this.slotSel = (this.slotSel + 1) % 3; this.toast = null; SND.sfx("move"); this.renderSave(); }
      else if (ok) this.doSave();
    } else if (this.section === "SETTINGS" || this.section === "QUESTS") {
      if (up) this.sub.move(-1);
      else if (down) this.sub.move(1);
      else if (ok) this.sub.choose();
    } else if (this.section === "QUIT TO TITLE") {
      if (ok && this.opt.onQuit) { var q = this.opt.onQuit; UI.popKeys(this.scene, this.handler); q(); }
    } else if (this.section === "LEAVE ROOM") {
      if (ok && typeof COOP !== "undefined" && COOP.api) { UI.popKeys(this.scene, this.handler); COOP.api.quit(); }
    } else if (this.section === "RUN AWAY") {
      if (ok && this.opt.onRun && (!this.opt.canRun || this.opt.canRun())) { var run = this.opt.onRun; this.close(); run(); }
    }
  }
}
