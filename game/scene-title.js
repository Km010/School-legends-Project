// scene-title.js - Boot (loads font + art), animated title, main menu, new game choices, settings and save slots.

const W = 1066;     // the game's own size: widescreen, 16:9
const H = 600;
const DW = W - 800, DX = DW / 2;     // how much wider than the old 800, and half of it

class BootScene extends Phaser.Scene {
  constructor() { super("Boot"); }

  create() {
    var self = this;
    this.cameras.main.setBackgroundColor("#0b1020");
    UI.text(this, W / 2, H / 2, "LOADING...", 14, "#9ec5ff").setOrigin(0.5);
    SAVE.init();
    var line = document.getElementById("loading");    // the page's own loading line: the game is up now
    if (line) line.remove();
    var started = false;
    function go() {
      if (started) return;
      started = true;
      ART.build(self);
      if (!self.resume()) self.scene.start("Title");
    }
    try {
      Promise.all([
        document.fonts.load('16px "Press Start 2P"'),
        document.fonts.load('16px "Unifont Thai"', "\u0e01\u0e02"),
        document.fonts.load('500 16px "Chakra Petch"', "\u0e01\u0e02"),
        VOICE.init()
      ]).then(go, go);
    } catch (e) {
      go();
    }
    setTimeout(go, 2500);
  }

  // Back from a language change or the voice studio in the middle of a game: carry on.
  resume() {
    var slot = 0;
    try {
      slot = Number(sessionStorage.getItem("schoollegends.resume"));
      sessionStorage.removeItem("schoollegends.resume");
    } catch (e) { return false; }
    var data = slot && SAVE.available ? SAVE.read(slot) : null;
    if (!data) return false;
    SAVE.apply(this.registry, data);
    this.registry.set("slot", slot);
    var place = this.registry.get("place");
    this.scene.start(PLACE_SCENE[place.id] || "World", { floor: place.floor, room: place.room, spawn: place.id === "campus" ? "building2" : "stairs" });
    return true;
  }
}

class TitleScene extends Phaser.Scene {
  constructor() { super("Title"); }

  create(data) {
    var back = data && data.settings;                  // here again after choosing other graphics
    this.sys.settings.data = {};                       // used once: Phaser would hand it to a later start with no data
    UI.initKeys(this);
    LINEUP.narrow(this, "title", true);
    // This screen is laid out 800 wide (middle = 400). The camera slides it to the middle of the widescreen;
    // only the background, below, is painted the full width: -DX .. 800 + DX.
    this.cameras.main.setScroll(-DX, 0);
    if (back === undefined) this.cameras.main.fadeIn(400, 0, 0, 0);
    SND.music("title");
    this.state = "main";
    this.rows = [];
    this.layer = [];
    this.drift = [];

    this.buildBackground();
    this.buildLogo();
    this.buildCast();

    UI.text(this, 44 - DX, H - 22, "v" + GAME_VERSION, 8, "#5d6a90", { raw: true });
    this.notice = UI.text(this, 400, 566, "", 10, "#ff9b9b").setOrigin(0.5);

    this.showMain();
    var self = this;
    UI.pushKeys(this, function (k) { self.onKey(k); });
    if (back !== undefined) this.openSettings(back);
  }

  /* ---------------- background ---------------- */
  buildBackground() {
    var g = this.add.graphics().setDepth(-10);
    var bands = 30;
    for (var i = 0; i < bands; i++) {
      var t = i / (bands - 1);
      var r = Math.round(11 + (39 - 11) * t);
      var gr = Math.round(21 + (64 - 21) * t);
      var b = Math.round(48 + (110 - 48) * t);
      g.fillStyle((r << 16) | (gr << 8) | b, 1);
      g.fillRect(-DX, Math.floor(i * H / bands), W, Math.ceil(H / bands) + 1);
    }
    g.lineStyle(4, 0xcfd8ec, 0.3);
    g.strokeRect(14 - DX, 14, W - 28, H - 28);
    g.lineStyle(2, 0xcfd8ec, 0.15);
    g.strokeRect(22 - DX, 22, W - 44, H - 44);

    // Floating chalk doodles
    var words = ["E=mc2", "H2O", "x^2+y^2", "7x8=56", "ABC", "TESLA!", "A+", "SCI TEST", "2+2=?", "NaCl"];
    for (var n = 0; n < 12; n++) {
      var t1 = UI.text(this, Phaser.Math.Between(40 - DX, 700 + DX), Phaser.Math.Between(40, 560),
        words[n % words.length], 12, "#cfd8ec", { raw: true }).setAlpha(0.18).setDepth(-5);
      this.drift.push({ o: t1, vx: Phaser.Math.FloatBetween(-6, 6), vy: -Phaser.Math.FloatBetween(6, 16) });
    }
    ["star", "bolt", "star", "bolt", "star"].forEach(function (key, idx) {
      var im = this.add.image(Phaser.Math.Between(60 - DX, 740 + DX), Phaser.Math.Between(60, 560), key)
        .setScale(3).setAlpha(0.3).setDepth(-5);
      this.drift.push({ o: im, vx: Phaser.Math.FloatBetween(-5, 5), vy: -Phaser.Math.FloatBetween(8, 18) });
    }, this);
  }

  /* ---------------- animated logo ---------------- */
  buildLogo() {
    var self = this;
    var lines = [
      { s: "SCHOOL", y: 52, c: "#ffd866" },
      { s: "LEGENDS", y: 124, c: "#ff8a5c" }
    ];
    var size = 64;
    this.letters = [];
    lines.forEach(function (ln, li) {
      var gap = 6;
      var step = size + gap;
      var total = ln.s.length * step - gap;
      var x0 = 400 - total / 2 + size / 2;
      ln.s.split("").forEach(function (ch, i) {
        var t = UI.text(self, x0 + i * step, -120, ch, size, ln.c, { stroke: "#1a1a24", strokeThickness: 12, raw: true,
          fontFamily: '"Press Start 2P", monospace', fontSize: size + "px" })
          .setOrigin(0.5, 0).setDepth(10);
        t.baseY = ln.y;
        t.baseColor = ln.c;
        self.tweens.add({
          targets: t, y: ln.y, duration: 800, delay: 300 + (li * 7 + i) * 85, ease: "Bounce.easeOut",
          onComplete: function () {
            self.tweens.add({
              targets: t, y: ln.y - 5, duration: 900, yoyo: true, repeat: -1,
              ease: "Sine.easeInOut", delay: i * 80
            });
          }
        });
        self.letters.push(t);
      });
    });

    // Shine sweeps across the letters every few seconds
    this.time.addEvent({ delay: 3600, startAt: 2600, loop: true, callback: function () { self.shine(); } });

    // Random lightning between the lines
    this.bolt = this.add.graphics().setDepth(9);
    var nextBolt = function () {
      self.time.delayedCall(Phaser.Math.Between(1400, 3200), function () { self.zap(); nextBolt(); });
    };
    nextBolt();

    // Little bolt icons beside the logo
    [110, 690].forEach(function (x) {
      var b = self.add.image(x, 120, "bolt").setScale(6).setDepth(9);
      self.tweens.add({ targets: b, alpha: 0.25, duration: 220, yoyo: true, repeat: -1, repeatDelay: Phaser.Math.Between(400, 1400) });
      self.tweens.add({ targets: b, y: 112, duration: 1200, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    });

    UI.text(this, 400, 212, "A SCHOOL FRIENDS RPG", 12, "#9ec5ff").setOrigin(0.5);
  }

  shine() {
    var self = this;
    this.letters.forEach(function (t, i) {
      self.time.delayedCall(i * 75, function () {
        if (!t.active) return;
        t.setColor("#ffffff");
        self.tweens.add({ targets: t, scale: 1.18, duration: 110, yoyo: true });
        self.time.delayedCall(180, function () { if (t.active) t.setColor(t.baseColor); });
      });
    });
  }

  zap() {
    var g = this.bolt;
    var x = Phaser.Math.Between(120, 680);
    var y = 36;
    g.clear();
    g.lineStyle(5, 0xfff27a, 0.35);
    var pts = [[x, y]];
    while (y < 230) {
      x += Phaser.Math.Between(-22, 22);
      y += Phaser.Math.Between(18, 34);
      pts.push([x, y]);
    }
    var draw = function (width, alpha, color) {
      g.lineStyle(width, color, alpha);
      g.beginPath();
      g.moveTo(pts[0][0], pts[0][1]);
      for (var i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
      g.strokePath();
    };
    draw(8, 0.25, 0xfff27a);
    draw(3, 0.9, 0xffffff);
    g.setAlpha(1);
    this.tweens.add({ targets: g, alpha: 0, duration: 260 });
  }

  /* ---------------- the cast, bobbing at the bottom ---------------- */
  buildCast() {
    var self = this;
    var cast = [["pk", 160], ["peach", 256], ["auto", 352], ["duke", 448], ["first", 544], ["keano", 640]];     // main characters only (see mainMenu / playable in data.js)
    this.cast = [];
    cast.forEach(function (c) {
      var shadow = self.add.ellipse(c[1], 336, 54, 14, 0x000000, 0.35);
      var img = self.add.image(c[1], 334, c[0]).setOrigin(0.5, 1).setScale(4);
      self.cast.push(img);
      if (c[0] === "auto") {
        // Auto moves like a spring
        self.tweens.add({ targets: img, scaleY: 4.7, scaleX: 3.6, duration: 280, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
        var hop = function () {
          self.time.delayedCall(Phaser.Math.Between(1800, 3600), function () {
            self.tweens.add({ targets: img, y: 300, duration: 260, yoyo: true, ease: "Quad.easeOut" });
            hop();
          });
        };
        hop();
      } else {
        self.tweens.add({
          targets: img, scaleY: 4.25, duration: 700 + Phaser.Math.Between(0, 300),
          yoyo: true, repeat: -1, ease: "Sine.easeInOut", delay: Phaser.Math.Between(0, 400)
        });
      }
      shadow.setDepth(0);
    });
  }

  update(time, delta) {
    var dt = delta / 1000;
    this.drift.forEach(function (d) {
      d.o.x += d.vx * dt;
      d.o.y += d.vy * dt;
      if (d.o.y < -30) { d.o.y = H + 20; d.o.x = Phaser.Math.Between(40 - DX, 760 + DX); }
      if (d.o.x < -60 - DX) d.o.x = 800 + DX + 40;
      if (d.o.x > 800 + DX + 60) d.o.x = -40 - DX;
    });
  }

  /* ---------------- main menu ---------------- */
  clearLayer() {
    this.layer.forEach(function (o) { if (o && o.destroy) o.destroy(); });
    this.layer = [];
  }

  // start a new screen: remove the menu and everything the last screen drew
  clearScreen(state) {
    this.state = state;
    if (this.menu) { this.menu.destroy(); this.menu = null; }
    this.clearRows();
    this.clearLayer();
    this.say("");
    this.cast.forEach(function (c) { c.setVisible(state === "main"); });   // no heads poking over the panels
  }

  clearRows() {
    this.rows.forEach(function (o) { o.destroy(); });
    this.rows = [];
  }

  showMain() {
    var self = this;
    this.clearScreen("main");
    var canContinue = SAVE.available && SAVE.hasAny();
    var items = [
      { label: "NEW GAME" },
      { label: "CONTINUE", disabled: !canContinue },
      { label: "CO-OP ONLINE" },
      { label: "HOW TO PLAY" },
      { label: "SETTINGS" }
    ];
    this.menu = new UI.Menu(this, 290, 372, items, {
      size: 16, lineH: 36,
      onChoose: function (i, it) { self.chooseMain(i, it); }
    });
    this.say(SAVE.available ? "" : "SAVING IS BLOCKED IN THIS BROWSER. YOU CAN STILL PLAY.");
  }

  say(msg) { this.notice.setText(msg || ""); }

  chooseMain(i, it) {
    if (it.disabled) { this.say("NO SAVED GAME YET. START A NEW GAME FIRST."); return; }
    this.say("");
    if (i === 0) this.openStory();
    else if (i === 1) this.openSlots("load");
    else if (i === 2) { if (typeof COOP !== "undefined") COOP.open(this); }
    else if (i === 3) this.openHow();
    else this.openSettings(0);
  }

  /* ---------------- new game 1: junior or senior high ---------------- */
  openStory() {
    this.clearScreen("story");
    this.storySel = 0;
    this.drawStory();
  }

  drawStory() {
    var self = this;
    this.clearRows();
    var add = function (o) { self.rows.push(o); return o; };
    add(UI.panel(this, 50, 236, 700, 334).setDepth(20));
    add(UI.text(this, 400, 262, "WHICH SCHOOL STORY?", 14, UI.GOLD).setOrigin(0.5).setDepth(22));
    D.stories.forEach(function (st, i) {
      var x = 74 + i * 334, y = 290;
      var sel = i === self.storySel;
      var g = add(self.add.graphics().setDepth(21));
      g.fillStyle(sel ? 0xffd866 : 0x3b3b6b, 1); g.fillRect(x, y, 318, 220);
      g.fillStyle(st.ready ? (sel ? 0x2a2a52 : 0x1b1b3a) : 0x17171f, 1); g.fillRect(x + 4, y + 4, 310, 212);
      var mid = x + 159;
      add(UI.text(self, mid, y + 36, st.name, 16, st.ready ? "#ffffff" : "#7a7f99").setOrigin(0.5).setDepth(22));
      add(UI.text(self, mid, y + 68, st.years, 11, st.ready ? "#9ec5ff" : "#5d6280").setOrigin(0.5).setDepth(22));
      add(UI.text(self, mid, y + 100, st.blurb, 8, st.ready ? "#ffffff" : "#7a7f99",
        { align: "center", wordWrap: { width: 280 }, lineSpacing: 8 }).setOrigin(0.5, 0).setDepth(22));
      add(UI.text(self, mid, y + 182, st.ready ? "PLAY" : "COMING SOON", 12, st.ready ? "#7be08a" : "#ff9b9b").setOrigin(0.5).setDepth(22));
      var hit = add(self.add.rectangle(mid, y + 110, 318, 220, 0xffffff, 0.001).setDepth(30));
      hit.setInteractive({ useHandCursor: true });
      hit.on("pointerover", function () { if (self.state === "story" && self.storySel !== i) { self.storySel = i; SND.sfx("move"); self.drawStory(); } });
      hit.on("pointerdown", function () { if (self.state === "story") { self.storySel = i; self.pickStory(); } });
    });
    add(UI.text(this, 400, 546, "LEFT / RIGHT: CHOOSE   ENTER: OK   ESC: BACK", 9, UI.GOLD).setOrigin(0.5).setDepth(22));
  }

  pickStory() {
    var st = D.stories[this.storySel];
    if (!st.ready) {
      SND.sfx("error");
      this.drawStory();
      this.rows.push(UI.text(this, 400, 526, "SENIOR HIGH IS NOT WRITTEN YET.", 9, "#ff9b9b").setOrigin(0.5).setDepth(22));
      return;
    }
    SND.sfx("ok");
    this.newStory = st.id;
    this.openHero();
  }

  /* ---------------- new game 2: who do you play as ---------------- */
  openHero() {
    this.clearScreen("hero");
    this.heroIds = Object.keys(D.heroes).filter(function (id) { return D.heroes[id].playable !== false && D.heroes[id].mainMenu !== false; });     // main characters only
    this.heroSel = Math.max(0, this.heroIds.indexOf(this.newLeader || "pk"));
    this.drawHero();
  }

  drawHero() {
    var self = this;
    this.clearRows();
    var add = function (o) { self.rows.push(o); return o; };
    add(UI.panel(this, 50, 236, 700, 334).setDepth(20));
    add(UI.text(this, 400, 262, "WHO DO YOU PLAY AS?", 14, UI.GOLD).setOrigin(0.5).setDepth(22));
    // the cards get narrower as more friends join the game
    var n = this.heroIds.length;
    var step = Math.min(109, Math.floor(676 / n)), cw = step - 6, mid = Math.round(cw / 2);
    var left = Math.round((800 - (step * (n - 1) + cw)) / 2);
    this.heroIds.forEach(function (id, i) {
      var x = left + i * step, y = 286;
      var sel = i === self.heroSel;
      var g = add(self.add.graphics().setDepth(21));
      g.fillStyle(sel ? 0xffd866 : 0x3b3b6b, 1); g.fillRect(x, y, cw, 132);
      g.fillStyle(sel ? 0x2a2a52 : 0x1b1b3a, 1); g.fillRect(x + 4, y + 4, cw - 8, 124);
      add(self.add.image(x + mid, y + 100, id).setOrigin(0.5, 1).setScale(sel ? 4.5 : 4).setDepth(22));
      add(UI.text(self, x + mid, y + 116, D.heroes[id].name, 10, sel ? UI.GOLD : "#ffffff").setOrigin(0.5).setDepth(22));
      var hit = add(self.add.rectangle(x + mid, y + 66, cw, 132, 0xffffff, 0.001).setDepth(30));
      hit.setInteractive({ useHandCursor: true });
      hit.on("pointerover", function () { if (self.state === "hero" && self.heroSel !== i) { self.heroSel = i; SND.sfx("move"); self.drawHero(); } });
      hit.on("pointerdown", function () { if (self.state === "hero") { self.heroSel = i; self.pickHero(); } });
    });
    var h = D.heroes[this.heroIds[this.heroSel]];
    add(UI.text(this, 400, 440, h.title + "  /  " + h.role, 10, "#9ec5ff").setOrigin(0.5).setDepth(22));
    add(UI.text(this, 400, 464, "HP " + h.hp + "    ATK " + h.atk, 10, "#ffffff").setOrigin(0.5).setDepth(22));
    add(UI.text(this, 400, 492, "\"" + h.catchphrase.replace(/\s*\(placeholder.*\)$/, "") + "\"", 8, UI.DIM,
      { align: "center", wordWrap: { width: 640 }, lineSpacing: 6 }).setOrigin(0.5).setDepth(22));
    add(UI.text(this, 400, 522, "THE OTHERS WAIT FOR YOU AT THEIR SPOTS.", 8, "#ffb38a").setOrigin(0.5).setDepth(22));
    add(UI.text(this, 400, 548, "LEFT / RIGHT: CHOOSE   ENTER: OK   ESC: BACK", 9, UI.GOLD).setOrigin(0.5).setDepth(22));
  }

  pickHero() {
    this.newLeader = this.heroIds[this.heroSel];
    SND.sfx("ok");
    VOICE.say(this.newLeader, "hello");
    this.openSlots("new");
  }

  /* ---------------- settings ---------------- */
  openSettings(sel) {
    var self = this;
    this.clearScreen("settings");
    this.layer.push(UI.panel(this, 80, 250, 640, 320).setDepth(20));
    this.layer.push(UI.text(this, 110, 272, "SETTINGS", 14, UI.GOLD).setDepth(21));
    this.menu = new UI.Menu(this, 110, 308, UI.settingsItems(true), {
      size: 12, lineH: 32, depth: 21, sel: sel,
      onChoose: function (i, it) {
        it.act();
        if (it.id === "gfx") self.scene.restart({ settings: i });      // draw the title again with the new graphics
        else if (it.id !== "lang" && it.id !== "studio") self.openSettings(i);
      }
    });
    this.layer.push(UI.text(this, 400, 548, "ENTER: CHANGE   ESC: BACK", 9, UI.GOLD).setOrigin(0.5).setDepth(21));
  }

  /* ---------------- how to play ---------------- */
  openHow() {
    this.clearScreen("how");
    var p = UI.panel(this, 80, 250, 640, 320).setDepth(20);
    var keys = TOUCH.on ? [
      ["STICK (LEFT)", "WALK"],
      ["A", "TALK, CONFIRM"],
      ["B", "PAUSE / BACK"],
      ["FAST", "BATTLE SPEED x1 / x2"],
      ["KICK", "KICK A FRIEND (PARTY)"],
      ["PINCH (2 FINGERS)", "ZOOM IN / OUT"],
      ["TAP SCREEN", "MENUS AND TEXT"]
    ] : [
      ["ARROWS / WASD", "WALK"],
      ["SPACE / ENTER", "TALK, CONFIRM"],
      ["UP / DOWN", "CHOOSE IN MENUS"],
      ["ESC or P", "PAUSE + PARTY INFO"],
      ["TAB", "INVENTORY"],
      ["V", "PHONE: PARTY, QUESTS, MAP, MUSIC"],
      ["F", "BATTLE SPEED x1 / x2"],
      ["MOUSE", "CLICK MENUS. WHEEL: ZOOM"]
    ];
    var head = UI.text(this, 110, 272, "HOW TO PLAY", 11, UI.GOLD).setDepth(21);
    var cols = UI.columns(this, 110, 306, keys, 190, 10, 7);
    cols.forEach(function (c) { c.setDepth(21); });
    var goal = UI.text(this, 110, 486, "FIND FRIENDS AND RECRUIT THEM (5 MAX).\nTHEN WIN THE POP QUIZ IN THE SCIENCE LAB!", 11, "#ffffff", { lineSpacing: 8 }).setDepth(21);
    var hint = UI.text(this, 400, 548, "ESC / ENTER: BACK", 10, UI.GOLD).setOrigin(0.5).setDepth(21);
    for (var gap = 6; gap >= 0 && cols[1].y + cols[1].height > goal.y - 6; gap--) {
      cols.forEach(function (c) { c.setLineSpacing(gap); });
    }
    this.layer.push(p, head, cols[0], cols[1], goal, hint);
  }

  /* ---------------- save slots ---------------- */
  openSlots(mode) {
    this.clearScreen("slots");
    this.slotMode = mode;
    this.saves = SAVE.list();
    this.slotSel = 0;
    if (mode === "load") {
      var first = this.saves.findIndex(function (d) { return !!d; });
      this.slotSel = first >= 0 ? first : 0;
    }
    this.drawSlots();
  }

  drawSlots() {
    var self = this;
    this.clearRows();
    var add = function (o) { self.rows.push(o); return o; };

    add(UI.panel(this, 50, 236, 700, 334).setDepth(20));
    add(UI.text(this, 76, 252, this.slotMode === "new" ? "NEW GAME - CHOOSE A SLOT" : "CONTINUE - CHOOSE A SAVE", 12, UI.GOLD).setDepth(21));

    for (var i = 0; i < 3; i++) {
      (function (i) {
        var y = 280 + i * 84;
        var sel = i === self.slotSel;
        var d = self.saves[i];
        var g = add(self.add.graphics().setDepth(21));
        g.fillStyle(sel ? 0xffd866 : 0x3b3b6b, 1);
        g.fillRect(70, y, 660, 76);
        g.fillStyle(sel ? 0x2a2a52 : 0x1b1b3a, 1);
        g.fillRect(74, y + 4, 652, 68);

        add(UI.text(self, 90, y + 12, "SLOT " + (i + 1), 12, sel ? UI.GOLD : "#ffffff").setDepth(22));
        if (d) {
          var leader = d.recruited.indexOf(d.leader) !== -1 ? d.leader : d.recruited[0];
          var party = [leader].concat(d.recruited.filter(function (id) { return id !== leader; }));
          var gap = Math.min(54, 270 / Math.max(1, party.length - 1));   // a big gang stands closer
          party.forEach(function (id, idx) {
            add(self.add.image(110 + idx * gap, y + 54, id + "_face").setScale(3).setDepth(22));
          });
          add(self.add.image(400, y + 22, "coin").setScale(2).setDepth(22));
          add(UI.text(self, 418, y + 14, String(d.gold), 12, "#ffffff").setDepth(22));
          add(UI.text(self, 400, y + 46, d.won ? "CHAPTER 1 CLEAR" : "CHAPTER 1", 10, d.won ? "#7be08a" : "#9ec5ff").setDepth(22));
          add(UI.text(self, 718, y + 14, "TIME " + UI.fmtTime(d.playMs), 10, "#ffffff").setOrigin(1, 0).setDepth(22));
          add(UI.text(self, 718, y + 46, UI.fmtDate(d.savedAt), 9, UI.DIM).setOrigin(1, 0).setDepth(22));
        } else {
          add(UI.text(self, 400, y + 38, "- EMPTY -", 12, "#5d6280").setOrigin(0.5).setDepth(22));
        }
        if (d && TOUCH.on) {                    // a keyboard has the D key; a finger gets a button
          var del = add(UI.text(self, 536, y + 22, "DELETE", 9, "#ff9b9b",
            { backgroundColor: "#4a1f30", padding: { x: 7, y: 7 } }).setOrigin(0.5).setDepth(31));
          del.setInteractive({ useHandCursor: true });
          del.on("pointerdown", function () {
            if (self.state !== "slots") return;
            self.slotSel = i;
            self.drawSlots();            // light up the slot being asked about
            SND.sfx("ok");
            self.askConfirm("DELETE SLOT " + (i + 1) + "? THIS CANNOT BE UNDONE.", "delete");
          });
        }
        var hit = add(self.add.rectangle(400, y + 38, 660, 76, 0xffffff, 0.001).setDepth(30));
        hit.setInteractive({ useHandCursor: true });
        hit.on("pointerover", function () { if (self.state === "slots" && self.slotSel !== i) { self.slotSel = i; SND.sfx("move"); self.drawSlots(); } });
        hit.on("pointerdown", function () { if (self.state === "slots") { self.slotSel = i; self.pickSlot(); } });
      })(i);
    }
    var hintText = TOUCH.on ? "TAP A SLOT.   B: BACK"
      : (this.slotMode === "new" ? "ENTER: START   D: DELETE   ESC: BACK" : "ENTER: LOAD   D: DELETE   ESC: BACK");
    add(UI.text(this, 400, 552, hintText, 9, UI.GOLD).setOrigin(0.5).setDepth(22));
  }

  pickSlot() {
    var i = this.slotSel;
    var d = this.saves[i];
    if (this.slotMode === "load") {
      if (!d) { this.say("THAT SLOT IS EMPTY."); return; }
      this.startGame(i + 1, d);
    } else if (d) {
      this.askConfirm("OVERWRITE SLOT " + (i + 1) + "? THE OLD SAVE WILL BE LOST.", "new");
    } else {
      this.startGame(i + 1, null);
    }
  }

  askConfirm(msg, kind) {
    this.state = "confirm";
    this.confirmKind = kind;
    this.confirmObjs = [];
    var p = UI.panel(this, 120, 300, 560, 150, { border: 0xff9b9b }).setDepth(50);
    var t = UI.text(this, 400, 346, msg, 11, "#ffffff", { align: "center", wordWrap: { width: 500 }, lineSpacing: 8 }).setOrigin(0.5, 0).setDepth(51);
    var h = UI.text(this, 400, 420, "ENTER: YES      ESC: NO", 11, UI.GOLD).setOrigin(0.5).setDepth(51);
    this.confirmObjs.push(p, t, h);
  }

  closeConfirm() {
    this.confirmObjs.forEach(function (o) { o.destroy(); });
    this.confirmObjs = [];
    this.state = "slots";
  }

  startGame(slot, data) {
    var reg = this.registry;
    if (data) SAVE.apply(reg, data); else SAVE.fresh(reg, { leader: this.newLeader, story: this.newStory });
    reg.set("slot", SAVE.available ? slot : null);
    if (!data && SAVE.available) SAVE.write(slot, SAVE.snapshot(reg));
    var place = reg.get("place") || DEFAULT_PLACE;
    if (!data) UI.go(this, "Flag", { next: { key: "World", data: { intro: true } } });     // the flag ceremony first (scene-flag.js)
    else UI.go(this, PLACE_SCENE[place.id] || "World", { floor: place.floor, room: place.room, spawn: place.id === "campus" ? "building2" : "stairs" });
  }

  /* ---------------- keyboard ---------------- */
  onKey(k) {
    var up = k === "UP" || k === "W";
    var down = k === "DOWN" || k === "S";
    var ok = k === "ENTER" || k === "SPACE";
    if (this.state === "main") {
      if (up) this.menu.move(-1);
      else if (down) this.menu.move(1);
      else if (ok) this.menu.choose();
    } else if (this.state === "how") {
      if (ok || k === "ESC") { SND.sfx("back"); this.showMain(); }
    } else if (this.state === "settings") {
      if (up) this.menu.move(-1);
      else if (down) this.menu.move(1);
      else if (ok) this.menu.choose();
      else if (k === "ESC") { SND.sfx("back"); this.showMain(); }
    } else if (this.state === "story" || this.state === "hero") {
      var side = k === "LEFT" || k === "A" || up ? -1 : (k === "RIGHT" || k === "D" || down ? 1 : 0);
      if (this.state === "story") {
        if (side) { this.storySel = (this.storySel + side + D.stories.length) % D.stories.length; SND.sfx("move"); this.drawStory(); }
        else if (ok) this.pickStory();
        else if (k === "ESC") { SND.sfx("back"); this.showMain(); }
      } else {
        if (side) { this.heroSel = (this.heroSel + side + this.heroIds.length) % this.heroIds.length; SND.sfx("move"); this.drawHero(); }
        else if (ok) this.pickHero();
        else if (k === "ESC") { SND.sfx("back"); this.openStory(); }
      }
    } else if (this.state === "slots") {
      if (up) { this.slotSel = (this.slotSel + 2) % 3; SND.sfx("move"); this.drawSlots(); }
      else if (down) { this.slotSel = (this.slotSel + 1) % 3; SND.sfx("move"); this.drawSlots(); }
      else if (ok) { SND.sfx("ok"); this.pickSlot(); }
      else if (k === "ESC") { SND.sfx("back"); if (this.slotMode === "new") this.openHero(); else this.showMain(); }
      else if (k === "D" && this.saves[this.slotSel]) this.askConfirm("DELETE SLOT " + (this.slotSel + 1) + "? THIS CANNOT BE UNDONE.", "delete");
    } else if (this.state === "confirm") {
      if (ok) {
        var kind = this.confirmKind;
        this.closeConfirm();
        if (kind === "delete") {
          SAVE.remove(this.slotSel + 1);
          this.saves = SAVE.list();
          this.drawSlots();
        } else {
          this.startGame(this.slotSel + 1, null);
        }
      } else if (k === "ESC") {
        this.closeConfirm();
      }
    }
  }
}
