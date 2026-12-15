// coop-ui.js - the online co-op lobby (scene "Coop"). Pixel-art screens for keyboard, mouse AND touch.
//
//   This file only DRAWS and listens: the rules are in coop.js (COOP.api.* and COOP.listen). It never changes COOP state itself.
//   Screens (one scene, swapped by show()):
//     home        name + HOST A ROOM / JOIN A ROOM / GO BACK
//     join        name + room code (filled from an invite link) + JOIN / GO BACK
//     connecting  waiting for PeerJS (GO BACK cancels)
//     room        room code, invite buttons, 5 seat cards, friend picker, host settings, READY / START GAME / LEAVE ROOM
//   Everything on a screen is an "item" (a button, a seat's KICK, a friend, a stepper, a text field). The cursor (keyboard) moves
//   between items by direction (COOPUI.nextItem); the mouse/finger hits the same items, so every control works the same way.
//   Text typing: Phaser cannot type, so every text field has a real <input> laid exactly over its canvas box (positionInputs()).
//   Layout: everything is laid out in 0..W (the game's own width); wide.js puts the camera in the middle of a wider screen.
//   Depths stay below 5100 (wide.js treats 5100+ as an 800-wide menu and moves it).

const COOPUI = {
  CARD: { x0: 42, y: 86, w: 190, h: 188, gap: 8 },      // the five seat cards (5 * 190 + 4 * 8 = 982, centred in 1066)
  PICK: { x0: 41, y: 306, w: 104, h: 78, gap: 6 },      // the nine friends (9 * 104 + 8 * 6 = 984)
  DIFF_COLOR: { easy: "#7be08a", normal: "#ffffff", hard: "#ffa05a", impossible: "#ff6a6a" },
  NAME_BAD: /[^A-Za-z0-9฀-๿ _.\-]/g,

  // the net.js / PeerJS texts are English: (part of the text, the game's own sentence)
  ERRORS: [
    ["no room with that code.", "NO ROOM WITH THAT CODE."],
    ["no answer from that room. is the code right?", "NO ANSWER FROM THAT ROOM. IS THE CODE RIGHT?"],
    ["could not connect to that room.", "COULD NOT CONNECT TO THAT ROOM."],
    ["could not load the online library. check your internet.", "COULD NOT LOAD THE ONLINE LIBRARY. CHECK YOUR INTERNET."],
    ["the online library did not start.", "THE ONLINE LIBRARY DID NOT START."]
  ],

  warn: function (e) { try { if (window.console) console.warn("coop-ui", e); } catch (x) { } },

  // the item to go to when an arrow key is pressed. items: [{ cx, cy }]. Pure, so that it can be tested without a browser.
  nextItem: function (items, cur, dx, dy) {
    if (!items.length) return null;
    if (!cur || items.indexOf(cur) < 0) return items[0];
    var fwd = [], back = [], i, it, vx, vy, along, across;
    for (i = 0; i < items.length; i++) {
      it = items[i];
      if (it === cur) continue;
      vx = it.cx - cur.cx; vy = it.cy - cur.cy;
      along = dx ? vx * dx : vy * dy;
      across = Math.abs(dx ? vy : vx);
      if (along >= 6) fwd.push({ it: it, dist: along, across: across });
      else if (along <= -6) back.push({ it: it, dist: -along, across: across });
    }
    // the nearest row (or column) that way, and in it the item that is most in line. Nothing that way: the farthest one on the other side.
    var choose = function (list, farthest) {
      if (!list.length) return null;
      var edge = list[0].dist, k;
      for (k = 1; k < list.length; k++) edge = farthest ? Math.max(edge, list[k].dist) : Math.min(edge, list[k].dist);
      var best = null;
      for (k = 0; k < list.length; k++) {
        if (farthest ? list[k].dist < edge - 28 : list[k].dist > edge + 28) continue;
        if (!best || list[k].across < best.across) best = list[k];
      }
      return best.it;
    };
    return fwd.length ? choose(fwd, false) : choose(back, true);
  },

  // 0 unknown, 3 good, 2 ok, 1 bad
  pingLevel: function (ping) {
    if (ping === null || ping === undefined) return 0;
    return ping < 80 ? 3 : (ping < 200 ? 2 : 1);
  },

  // a net.js error text in the game's own words (the part that is English is swapped, the rest is kept)
  niceError: function (text) {
    var s = String(text || ""), low = s.toLowerCase(), i, k, at;
    for (i = 0; i < COOPUI.ERRORS.length; i++) {
      k = COOPUI.ERRORS[i];
      at = low.indexOf(k[0]);
      if (at >= 0) return s.slice(0, at) + LANG.tr(k[1]) + s.slice(at + k[0].length);
    }
    at = low.indexOf("could not connect (");
    if (at >= 0) return s.slice(0, at) + LANG.tr("COULD NOT CONNECT.") + s.slice(s.indexOf(")", at) + 1).replace(/^\./, "");
    return s;
  },

  // copy a text to the clipboard. done(true / false)
  copy: function (text, done) {
    var legacy = function () {
      var ok = false, ta = null;
      try {
        ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0;-webkit-user-select:text;user-select:text";
        document.body.appendChild(ta);
        ta.focus(); ta.select();
        try { ta.setSelectionRange(0, text.length); } catch (e) { }
        ok = !!document.execCommand("copy");
      } catch (e) { ok = false; }
      try { if (ta && ta.parentNode) ta.parentNode.removeChild(ta); } catch (e) { }
      return ok;
    };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(legacy()); });
        return;
      }
    } catch (e) { }
    done(legacy());
  }
};

class CoopScene extends Phaser.Scene {
  constructor() { super("Coop"); }

  init(data) {
    this.startCode = data && data.code ? NET.clean(data.code) : "";
  }

  /* ================================================================ set up and take down */
  create() {
    var self = this;
    // everything starts again from nothing: Phaser reuses this object each time the lobby is opened
    this.objs = []; this.items = []; this.bobs = []; this.stars = []; this.cards = null; this.picks = null;
    this.curItem = null; this.screen = ""; this.from = "home"; this.token = 0;
    this.msg = ""; this.msgT = null; this.armed = null; this.copiedUntil = 0;
    this.dirty = false; this.errs = []; this.started = false; this.busy = false; this.dead = false;
    this.inputs = {}; this.name = ""; this.code = this.startCode || "";
    this.prevReady = {}; this.prevCount = -1; this.pu = 0; this.lastPlace = 0; this.spin = null;
    this.toastObj = null; this.pendingRoom = 0; this.cast = [];
    try { this.name = COOP.api.defaultName() || ""; } catch (e) { this.name = ""; }

    UI.initKeys(this);
    this.cameras.main.fadeIn(300, 0, 0, 0);
    try { LINEUP.pad(this, true); LINEUP.narrow(this, "coop", true); } catch (e) { }     // the phone's stick must not cover the screen
    try { SND.music("title"); } catch (e) { }

    this.buildBackground();
    this.makeInputs();

    UI.pushKeys(this, function (k, ev) { try { self.onKey(k, ev); } catch (e) { COOPUI.warn(e); } });
    this.input.on("pointerdown", function () { self.blurInputs(); });

    this.unlisten = COOP.listen(function (name, data) { try { self.onCoop(name, data || {}); } catch (e) { COOPUI.warn(e); } });
    this.onResize = function () { self.lastPlace = 0; self.positionInputs(true); };
    window.addEventListener("resize", this.onResize);
    if (window.visualViewport) window.visualViewport.addEventListener("resize", this.onResize);
    try { this.scale.on("resize", this.onResize); } catch (e) { }
    this.events.once("shutdown", function () { self.cleanup(); });
    this.events.once("destroy", function () { self.cleanup(); });

    if (this.startCode) { this.show("join"); }
    else if (COOP.role && !COOP.on && COOP.players.length) this.show("room");        // already in a room
    else this.show("home");
  }

  cleanup() {
    if (this.dead) return;
    this.dead = true;
    try { if (this.unlisten) this.unlisten(); } catch (e) { }
    window.removeEventListener("resize", this.onResize);
    if (window.visualViewport) window.visualViewport.removeEventListener("resize", this.onResize);
    try { this.scale.off("resize", this.onResize); } catch (e) { }
    var self = this;
    Object.keys(this.inputs || {}).forEach(function (id) {
      var d = self.inputs[id];
      try { if (d && d.el) { d.el.blur(); if (d.el.parentNode) d.el.parentNode.removeChild(d.el); } } catch (e) { }
    });
    this.inputs = {};
    try { if (this.styleEl && this.styleEl.parentNode) this.styleEl.parentNode.removeChild(this.styleEl); } catch (e) { }
  }

  /* ================================================================ small helpers */
  put(o) { this.objs.push(o); return o; }

  // a label. o: raw (a name: never translated), w (wrap width), fit (shrink to this width), ox/oy origin, depth, extra, align
  lbl(x, y, str, size, color, o) {
    o = o || {};
    var ex = {};
    if (o.raw) ex.raw = true;
    if (o.w) { ex.wordWrap = { width: o.w }; ex.align = o.align || "center"; ex.lineSpacing = o.ls === undefined ? 6 : o.ls; }
    if (o.align && !o.w) ex.align = o.align;
    if (o.extra) Object.keys(o.extra).forEach(function (k) { ex[k] = o.extra[k]; });
    var t = UI.text(this, x, y, str, size, color, ex);
    t.setOrigin(o.ox === undefined ? 0.5 : o.ox, o.oy === undefined ? 0.5 : o.oy);
    t.setDepth(o.depth || 24);
    if (o.fit) this.fit(t, o.fit);
    return this.put(t);
  }

  // make a text fit a width: English letters get smaller, Thai steps 32 > 24 > 16 (Thai cannot go below 16)
  fit(t, maxW) {
    if (!t || !t.active) return;
    t._fit = maxW;
    if (!t._base) t._base = parseInt(t.style.fontSize, 10) || 12;
    var size = t._base, min = LANG.th ? 16 : 6;
    if (parseInt(t.style.fontSize, 10) !== size) t.setFontSize(size);
    var guard = 0;
    while (t.width > maxW && size > min && guard++ < 14) {
      size = LANG.th ? (size > 24 ? 24 : 16) : size - 1;
      t.setFontSize(size);
    }
  }
  setT(t, str) {
    if (!t || !t.active || t._s === str) return;
    t._s = str;
    t.setText(str);
    if (t._fit) this.fit(t, t._fit);
  }
  setC(t, color) {
    if (!t || !t.active || t._c === color) return;
    t._c = color;
    t.setColor(color);
  }

  // a box in the game's style: dark edge, border, fill (UI.panel's look, small)
  box(g, x, y, w, h, border, fill, shadow) {
    if (shadow !== false) { g.fillStyle(0x000000, 0.4); g.fillRect(x + 3, y + 3, w, h); }
    g.fillStyle(border, 1); g.fillRect(x, y, w, h);
    g.fillStyle(fill, 1); g.fillRect(x + 3, y + 3, w - 6, h - 6);
  }

  // the hint line at the bottom
  hint(keys, touch) {
    this.lbl(W / 2, 584, TOUCH.on ? touch : keys, 9, "#ffd866", { fit: 1000, depth: 24 });
  }

  /* ================================================================ background */
  buildBackground() {
    var g = this.add.graphics().setDepth(-10), i, bands = 30;
    for (i = 0; i < bands; i++) {                                   // the title's night sky
      var t = i / (bands - 1);
      var r = Math.round(11 + 28 * t), gr = Math.round(21 + 43 * t), b = Math.round(48 + 62 * t);
      g.fillStyle((r << 16) | (gr << 8) | b, 1);
      g.fillRect(0, Math.floor(i * H / bands), W, Math.ceil(H / bands) + 1);
    }
    g.lineStyle(4, 0xcfd8ec, 0.3); g.strokeRect(14, 14, W - 28, H - 28);
    g.lineStyle(2, 0xcfd8ec, 0.15); g.strokeRect(22, 22, W - 44, H - 44);
    var looks = GFX.p.looks;
    if (looks) {                                                    // a dark skyline along the bottom, painted once
      var sk = this.add.graphics().setDepth(-7);
      var seed = 7, R = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      var x = 22;
      while (x < W - 40) {
        var bw = 46 + Math.floor(R() * 60), bh = 34 + Math.floor(R() * 64);
        sk.fillStyle(0x0f1838, 1); sk.fillRect(x, H - 24 - bh, bw, bh);
        sk.fillStyle(0x1a2750, 1); sk.fillRect(x - 2, H - 27 - bh, bw + 4, 3);
        for (var wy = H - 18 - bh; wy < H - 34; wy += 12) {
          for (var wx = x + 6; wx < x + bw - 8; wx += 11) {
            sk.fillStyle(R() < 0.16 ? 0xb9925a : 0x16224a, 1);
            sk.fillRect(wx, wy, 5, 6);
          }
        }
        x += bw + 4 + Math.floor(R() * 14);
      }
      sk.fillStyle(0x0b1230, 1); sk.fillRect(22, H - 24, W - 44, 10);
    }
    var n = (GFX.p.ambient | 0) * 5;                                 // twinkling stars (none on POTATO)
    for (i = 0; i < n; i++) {
      var s = this.add.image(30 + Math.random() * (W - 60), 28 + Math.random() * 300, "star")
        .setScale(i % 5 === 0 ? 2 : 1).setTint(i % 3 ? 0xdbe7ff : 0xffe8b0).setAlpha(0.3).setDepth(-8);
      this.stars.push({ o: s, p: Math.random() * 6.28, v: 0.0012 + Math.random() * 0.002 });
    }
  }

  // the friends standing beside the panels of HOME / JOIN, bobbing like the title's cast
  buildCast() {
    var self = this, ids = COOP.HEROES.slice(), i, j, t;
    for (i = ids.length - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); t = ids[i]; ids[i] = ids[j]; ids[j] = t; }
    [[118, 0], [226, 1], [840, 2], [948, 3]].forEach(function (p) {
      var id = ids[p[1]];
      if (!self.textures.exists(id)) return;
      self.put(self.add.ellipse(p[0], 436, 54, 14, 0x000000, 0.35).setDepth(8));
      var img = self.put(self.add.image(p[0], 434, id).setOrigin(0.5, 1).setScale(4).setDepth(9));
      self.tweens.add({ targets: img, scaleY: 4.25, duration: 700 + p[1] * 90, yoyo: true, repeat: -1, ease: "Sine.easeInOut", delay: p[1] * 130 });
    });
  }

  /* ================================================================ screens */
  clearScreen() {
    this.tweens.killAll();
    this.hideInputs();
    this.objs.forEach(function (o) { try { if (o && o.destroy) o.destroy(); } catch (e) { } });
    this.objs = []; this.items = []; this.bobs = []; this.cards = null; this.picks = null;
    this.curItem = null; this.msgT = null; this.armed = null; this.spin = null; this.startItem = null; this.cast = [];
    this.toastObj = null;
  }

  show(screen) {
    this.clearScreen();
    this.screen = screen;
    if (screen === "home" || screen === "join") this.from = screen;
    try {
      if (screen === "home") this.buildHome();
      else if (screen === "join") this.buildJoin();
      else if (screen === "connecting") this.buildConnecting();
      else this.buildRoom();
    } catch (e) { COOPUI.warn(e); }
    this.positionInputs(true);
    this.drawAll();
  }

  title(str) {
    this.lbl(W / 2, 48, str, 26, "#ffd866", { extra: { stroke: "#1a1a24", strokeThickness: 6 }, fit: 900, depth: 24 });
  }

  // the red line under the menus
  msgLine(y) {
    this.msgT = this.lbl(W / 2, y, this.msg || "", 10, "#ff9b9b", { w: 700, oy: 0, depth: 24 });
    this.msgT._s = this.msg || "";
  }
  setMsg(text) {
    this.msg = text || "";
    if (this.msgT && this.msgT.active) this.setT(this.msgT, this.msg);
  }

  /* ---------------- HOME ---------------- */
  buildHome() {
    var self = this, cx = W / 2;
    this.buildCast();
    this.title("CO-OP ONLINE");
    this.lbl(cx, 100, "UP TO 5 PLAYERS, EACH ON THEIR OWN DEVICE. ONE HOSTS AND SHARES THE ROOM CODE; THE OTHERS JOIN WITH IT.", 9, "#9ec5ff", { w: 640, depth: 24 });
    this.put(UI.panel(this, 273, 134, 520, 300).setDepth(10));
    this.lbl(303, 156, "YOUR NAME", 10, "#ffd866", { ox: 0 });
    var nameF = this.field("name", 303, 174, 460, 48, 16);
    var host = this.btn({ id: "host", x: 303, y: 240, w: 460, h: 48, label: "HOST A ROOM", accent: 0x7be08a, act: function () { return self.doHost(); } });
    var join = this.btn({ id: "join", x: 303, y: 296, w: 460, h: 48, label: "JOIN A ROOM", accent: 0x6ec1ff, act: function () { self.msg = ""; self.show("join"); } });
    var back = this.btn({ id: "back", x: 303, y: 352, w: 460, h: 48, label: "GO BACK", sound: "back", act: function () { self.toTitle(); } });
    this.msgLine(448);
    this.hint("ARROWS: MOVE   ENTER: OK   ESC: BACK", "TAP TO CHOOSE   B: BACK");
    this.setCur(this.name ? host : nameF, true);
  }

  /* ---------------- JOIN ---------------- */
  buildJoin() {
    var self = this, cx = W / 2;
    this.buildCast();
    this.title("JOIN A ROOM");
    this.lbl(cx, 94, "TYPE THE CODE YOUR FRIEND SENT YOU.", 9, "#9ec5ff", { w: 640, depth: 24 });
    this.put(UI.panel(this, 273, 124, 520, 322).setDepth(10));
    this.lbl(303, 146, "YOUR NAME", 10, "#ffd866", { ox: 0 });
    var nameF = this.field("name", 303, 162, 460, 48, 16);
    this.lbl(303, 230, "ROOM CODE", 10, "#ffd866", { ox: 0 });
    var codeF = this.field("code", 303, 246, 460, 60, 24);
    var join = this.btn({ id: "dojoin", x: 303, y: 324, w: 460, h: 48, label: "JOIN", accent: 0x6ec1ff, act: function () { return self.doJoin(); } });
    var back = this.btn({ id: "back", x: 303, y: 380, w: 460, h: 48, label: "GO BACK", sound: "back", act: function () { self.msg = ""; self.show("home"); } });
    this.msgLine(462);
    this.hint("ARROWS: MOVE   ENTER: OK   ESC: BACK", "TAP TO CHOOSE   B: BACK");
    this.setCur(this.code ? join : codeF, true);
  }

  /* ---------------- CONNECTING ---------------- */
  buildConnecting() {
    var self = this;
    this.put(UI.panel(this, 333, 180, 400, 230).setDepth(10));
    this.lbl(W / 2, 226, "CONNECTING...", 14, "#ffd866", { fit: 360 });
    var sq = [];                                                      // four squares that run in a circle
    for (var i = 0; i < 4; i++) sq.push(this.put(this.add.rectangle(W / 2 - 33 + i * 22, 276, 14, 14, 0xffd866, 0.25).setDepth(24)));
    this.spin = sq;
    this.btn({ id: "back", x: 383, y: 334, w: 300, h: 48, label: "GO BACK", sound: "back", act: function () { self.cancelConnect(); } });
    this.hint("ENTER: OK   ESC: BACK", "TAP TO CHOOSE   B: BACK");
    this.setCur(this.items[0], true);
  }

  /* ---------------- ROOM ---------------- */
  buildRoom() {
    var self = this, C = COOPUI.CARD, Pk = COOPUI.PICK, i;
    var host = COOP.role === "host";
    this.put(UI.panel(this, 14, 8, W - 28, H - 16, { alpha: 0.9 }).setDepth(10));

    // top: the code, the count, the invite buttons
    this.lbl(42, 20, "ROOM CODE", 8, "#9ec5ff", { ox: 0, fit: 190 });
    this.codeT = this.lbl(42, 54, "", 40, "#ffd866", { ox: 0, raw: true, extra: { fontFamily: '"Press Start 2P", monospace', fontSize: "40px", stroke: "#1a1a24", strokeThickness: 8 } });
    this.lbl(480, 20, "PLAYERS", 8, "#9ec5ff", { ox: 0, fit: 150 });
    this.countT = this.lbl(480, 52, "", 24, "#ffffff", { ox: 0, raw: true, extra: { fontFamily: '"Press Start 2P", monospace', fontSize: "24px" } });
    var hasShare = !!(navigator && typeof navigator.share === "function");
    var copyW = 196, copyX = W - 42 - copyW;
    this.copyItem = this.btn({ id: "copy", x: copyX, y: 26, w: copyW, h: 48, label: function () { return self.copiedUntil > Date.now() ? "COPIED!" : "COPY LINK"; },
      accent: 0x6ec1ff, up: true, textColor: function () { return self.copiedUntil > Date.now() ? "#7be08a" : "#ffffff"; }, act: function () { return self.copyLink(); } });
    if (hasShare) this.btn({ id: "share", x: copyX - 8 - 130, y: 26, w: 130, h: 48, label: "SHARE", accent: 0x6ec1ff, up: true, act: function () { return self.shareLink(); } });

    this.buildCards();

    // the nine friends
    this.lbl(42, 292, "PICK YOUR FRIEND", 9, "#ffd866", { ox: 0, fit: 400 });
    this.picks = [];
    COOP.HEROES.forEach(function (id, k) { self.buildPick(id, Pk.x0 + k * (Pk.w + Pk.gap), Pk.y); });

    // room settings
    this.buildStepper("diff", 42, 396, 482, "DIFFICULTY");
    this.buildStepper("timer", 542, 396, 482, "TURN TIMER");
    this.noteT = this.lbl(W / 2, 470, "ONLY THE HOST CAN CHANGE THESE.", 8, "#b9bfda", { fit: 900, depth: 24 });

    // bottom buttons
    if (host) {
      this.startItem = this.btn({ id: "start", x: 233, y: 490, w: 300, h: 46, label: "START GAME", accent: 0x7be08a, pulses: true,
        enabled: function () { return self.canStart().ok; }, act: function () { return self.doStart(); } });
    } else {
      this.btn({ id: "ready", x: 233, y: 490, w: 300, h: 46, label: function () { var m = self.mePlayer(); return m && m.ready ? "CANCEL READY" : "READY"; },
        accent: 0x7be08a, pulses: true, act: function () { return self.toggleReady(); } });
    }
    this.btn({ id: "leave", x: 549, y: 490, w: 220, h: 46, sound: "back",
      label: function () { return self.armed && self.armed.id === "leave" ? "CLOSE THE ROOM?" : "LEAVE ROOM"; },
      accent: 0xff6a6a, act: function () { return self.leaveRoom(); } });
    this.statusT = this.lbl(W / 2, 546, "", 9, "#ffa05a", { w: 900, depth: 24, ox: 0.5, oy: 0 });
    this.hint("ARROWS: MOVE   ENTER: OK   ESC: LEAVE ROOM", "TAP TO CHOOSE   B: LEAVE ROOM");
    this.prevReady = {}; this.prevCount = -1;
    this.setCur(this.startItem || this.items.filter(function (it) { return it.id === "ready"; })[0], true);
    this.refresh();
  }

  // the five seat cards
  buildCards() {
    var self = this, C = COOPUI.CARD;
    this.cards = [];
    for (var i = 0; i < 5; i++) (function (i) {
      var x = C.x0 + i * (C.w + C.gap), y = C.y, cx = x + C.w / 2;
      var c = { i: i, x: x, y: y, cx: cx, sig: "" };
      c.g = self.put(self.add.graphics().setDepth(20));
      c.img = self.put(self.add.image(cx, y + 114, "pk").setOrigin(0.5, 1).setScale(3).setDepth(22));
      c.num = self.lbl(x + 20, y + 20, String(i + 1), 10, "#14142b", { raw: true, depth: 23 });
      c.q = self.lbl(cx, y + 76, "?", 26, "#2f3358", { raw: true, depth: 22 });
      c.nameT = self.lbl(cx, y + 130, "", 10, "#ffffff", { raw: true, fit: C.w - 16, depth: 23 });
      c.heroT = self.lbl(cx, y + 148, "", 8, "#b9bfda", { raw: true, fit: C.w - 16, depth: 23 });
      c.pillT = self.lbl(x + 60, y + 171, "", 8, "#b9bfda", { fit: 90, depth: 24 });
      c.you = self.lbl(x + 56, y + 20, "YOU", 8, "#ffffff", { fit: 44, depth: 23 });
      c.flash = self.put(self.add.rectangle(cx, y + C.h / 2, C.w, C.h, 0xffffff, 0).setDepth(30));
      c.kick = self.btn({ id: "kick" + i, x: x + 118, y: y + 157, w: 64, h: 28, label: function () { return self.armed && self.armed.id === "kick" + i ? "KICK?" : "KICK"; },
        accent: 0xff6a6a, size: 8, hit: [x + 112, y + 150, 76, 38], depth: 24,
        on: function () { return self.canKick(i); }, act: function () { return self.kickSeat(i); } });
      self.bobs.push({ o: c.img, y: y + 114, amp: 3, sp: 210, on: function () { return c.mine && c.has; } });
      self.cards.push(c);
    })(i);
  }

  // one friend in the picker
  buildPick(id, x, y) {
    var self = this, P = COOPUI.PICK, name = D.heroes[id] ? D.heroes[id].name : id;
    var it = this.item({ id: "pick" + id, x: x, y: y, w: P.w, h: P.h, draw: function (it) { self.drawPick(it); }, act: function () { return self.pickHero(id); } });
    it.hero = id;
    it.face = this.put(this.add.image(x + P.w / 2, y + 34, this.textures.exists(id + "_face") ? id + "_face" : id).setScale(3).setDepth(22));
    it.nameT = this.lbl(x + P.w / 2, y + 63, name, 8, "#ffffff", { raw: true, fit: P.w - 10, depth: 23 });
    this.bobs.push({ o: it.face, y: y + 34, amp: 2, sp: 170, on: function () { return self.curItem === it; } });
    this.picks.push(it);
  }

  // DIFFICULTY / TURN TIMER: a label, then  <  value  >
  buildStepper(kind, x, y, w, label) {
    var self = this;
    this.lbl(x, y - 4, label, 9, "#ffd866", { ox: 0, fit: w, depth: 24 });
    var it = this.item({ id: kind, x: x, y: y + 10, w: w, h: 46, draw: function (it) { self.drawStepper(it); },
      focus: function () { return COOP.role === "host"; },
      enabled: function () { return COOP.role === "host"; },
      act: function () { return self.stepSetting(kind, 1); }, step: function (d) { return self.stepSetting(kind, d); } });
    it.kind = kind;
    it.valT = this.lbl(x + w / 2, y + 33, "", 12, "#ffffff", { fit: w - 150, depth: 24 });
    // the two arrows are their own tap zones
    [-1, 1].forEach(function (d) {
      var ax = d < 0 ? x : x + w - 64;
      var hit = self.put(self.add.rectangle(ax + 32, y + 33, 64, 46, 0xffffff, 0.001).setDepth(41));
      hit.setInteractive({ useHandCursor: true });
      hit.on("pointerover", function () { if (!self.busy && COOP.role === "host") self.setCur(it, TOUCH.on); });
      hit.on("pointerdown", function () {
        self.setCur(it, true);
        if (COOP.role !== "host") { SND.sfx("error"); return; }
        self.stepSetting(kind, d);
      });
    });
    return it;
  }

  /* ================================================================ items (the things the cursor can be on) */
  // o: id, x, y, w, h, draw(it), act(), step(d), on() visible, enabled(), focus() can the cursor stop here, hit [x,y,w,h], up (act on release)
  item(o) {
    var self = this;
    var it = Object.assign({ on: function () { return true; }, enabled: function () { return true; } }, o);
    it.cx = o.x + o.w / 2; it.cy = o.y + o.h / 2;
    it.g = this.put(this.add.graphics().setDepth(o.depth || 21));
    var hb = o.hit || [o.x, o.y, o.w, o.h];
    var hit = this.put(this.add.rectangle(hb[0] + hb[2] / 2, hb[1] + hb[3] / 2, hb[2], hb[3], 0xffffff, 0.001).setDepth(40));
    hit.setInteractive({ useHandCursor: true });
    hit.on("pointerover", function () { if (!self.busy && it.on()) self.setCur(it, TOUCH.on); });
    // up: the action runs on the release (COPY LINK, SHARE: a phone only allows the clipboard and the share sheet inside a release / tap)
    hit.on("pointerdown", function () {
      if (self.busy || !it.on()) return;
      self.blurInputs();
      self.setCur(it, true);
      if (o.up) it.pressed = true; else self.activate(it);
    });
    if (o.up) {
      hit.on("pointerup", function () { if (it.pressed) { it.pressed = false; if (!self.busy && it.on()) self.activate(it); } });
      hit.on("pointerout", function () { it.pressed = false; });
    }
    it.hitObj = hit;
    this.items.push(it);
    return it;
  }

  // a button with a label
  btn(o) {
    var self = this;
    var it = this.item(Object.assign({}, o, { draw: function (it) { self.drawBtn(it); } }));
    var lab = o.label;
    it.labelFn = typeof lab === "function" ? lab : function () { return lab; };
    it.t = this.lbl(it.cx, it.cy, "", o.size || 12, "#ffffff", { fit: o.w - (o.w < 100 ? 6 : 16), depth: (o.depth || 21) + 2 });
    return it;
  }

  drawBtn(it) {
    var g = it.g, sel = this.curItem === it, en = it.enabled();
    g.clear();
    var armed = this.armed && (this.armed.id === it.id || (it.id === "leave" && this.armed.id === "leave"));
    var acc = it.accent === undefined ? 0x3b3b6b : it.accent;
    var border = !en ? (sel ? 0x6a5f30 : 0x2a2a3e) : (sel ? 0xffd866 : (armed ? 0xff6a6a : acc));
    if (it.pulses && en && !sel && this.pu) border = 0xffd866;
    var fill = !en ? 0x15152a : (sel ? 0x2a2a52 : (armed ? 0x3a1f2c : 0x1b1b3a));
    this.box(g, it.x, it.y, it.w, it.h, border, fill);
    if (sel) {                                                     // little white corners: the cursor is here
      g.fillStyle(0xffffff, 1);
      g.fillRect(it.x - 2, it.y - 2, 6, 3); g.fillRect(it.x - 2, it.y - 2, 3, 6);
      g.fillRect(it.x + it.w - 4, it.y - 2, 6, 3); g.fillRect(it.x + it.w - 1, it.y - 2, 3, 6);
      g.fillRect(it.x - 2, it.y + it.h - 1, 6, 3); g.fillRect(it.x - 2, it.y + it.h - 4, 3, 6);
      g.fillRect(it.x + it.w - 4, it.y + it.h - 1, 6, 3); g.fillRect(it.x + it.w - 1, it.y + it.h - 4, 3, 6);
    }
    this.setT(it.t, it.labelFn());
    var col = !en ? "#5d6280" : (sel ? UI.GOLD : (armed ? "#ff9b9b" : (it.textColor ? it.textColor() : "#ffffff")));
    this.setC(it.t, col);
    it.t.setVisible(it.on());
    g.setVisible(it.on());
  }

  drawAll() {
    var self = this;
    this.items.forEach(function (it) {
      if (!it.draw) return;
      try { it.draw(it); } catch (e) { COOPUI.warn(e); }
      if (it.hitObj) it.hitObj.setVisible(it.on());
      if (it.g) it.g.setVisible(it.on());
    });
  }

  setCur(it, quiet) {
    if (!it || it === this.curItem) return;
    this.curItem = it;
    if (!quiet) SND.sfx("move");
    this.drawAll();
  }

  nav(dx, dy) {
    var list = this.items.filter(function (i) { return i.on() && (!i.focus || i.focus()); });
    var next = COOPUI.nextItem(list, this.curItem, dx, dy);
    if (next) this.setCur(next);
  }

  activate(it) {
    if (!it || !it.on() || this.busy) return;
    if (!it.enabled()) {
      SND.sfx("error");
      if (it.id === "start") { var c = this.canStart(); if (c.why) this.flashStatus(c.why); }
      return;
    }
    var r = it.act ? it.act() : undefined;
    if (r === false) SND.sfx("error"); else if (r !== "silent") SND.sfx(it.sound || "ok");
  }

  arm(id) {
    var self = this;
    this.armed = { id: id, until: Date.now() + 2800 };
    this.drawAll();
    this.time.delayedCall(2800, function () { if (self.armed && self.armed.id === id) { self.armed = null; self.drawAll(); } });
  }

  /* ================================================================ text fields (a real <input> over the canvas box) */
  makeInputs() {
    var self = this;
    try {
      this.styleEl = document.createElement("style");
      this.styleEl.textContent = ".coopui-in::placeholder{color:#5d6a90;opacity:1}.coopui-in{-webkit-appearance:none;appearance:none;-webkit-tap-highlight-color:transparent}";
      document.head.appendChild(this.styleEl);
    } catch (e) { }
    [["name", 12], ["code", 8]].forEach(function (spec) {
      var id = spec[0], max = spec[1];
      try {
        var el = document.createElement("input");
        el.type = "text"; el.className = "coopui-in"; el.maxLength = max; el.value = id === "name" ? self.name : self.code;
        el.autocomplete = "off"; el.spellcheck = false;
        el.setAttribute("autocapitalize", "off"); el.setAttribute("autocorrect", "off"); el.setAttribute("inputmode", "text");
        el.setAttribute("enterkeyhint", id === "code" ? "go" : "next");
        el.setAttribute("aria-label", LANG.tr(id === "name" ? "YOUR NAME" : "ROOM CODE"));
        el.placeholder = LANG.tr("TYPE HERE");
        el.style.cssText = "position:fixed;z-index:60;display:none;margin:0;padding:0 8px;border:0;outline:0;border-radius:0;background:transparent;" +
          "color:#ffffff;caret-color:#ffd866;text-align:center;box-sizing:border-box;font-family:" + UI.FONT + ";" +
          "-webkit-user-select:text;user-select:text;touch-action:manipulation;" + (id === "code" ? "text-transform:uppercase;" : "");
        var stop = function (e) { e.stopPropagation(); };
        el.addEventListener("keyup", stop);
        el.addEventListener("keypress", stop);
        el.addEventListener("keydown", function (e) {
          e.stopPropagation();                                       // typing must never press a game key
          try { self.onFieldKey(id, e); } catch (x) { COOPUI.warn(x); }
        });
        el.addEventListener("input", function () { try { self.onFieldInput(id); } catch (x) { COOPUI.warn(x); } });
        el.addEventListener("focus", function () { try { self.onFieldFocus(id, true); } catch (x) { COOPUI.warn(x); } });
        el.addEventListener("blur", function () {
          try { self.onFieldFocus(id, false); } catch (x) { COOPUI.warn(x); }
          try { window.scrollTo(0, 0); } catch (x) { }
        });
        document.body.appendChild(el);
        self.inputs[id] = { el: el, box: null, key: "" };
      } catch (e) { self.inputs[id] = null; COOPUI.warn(e); }
    });
  }

  // a field on this screen: the box is drawn here, the text is the input's
  field(id, x, y, w, h, fs) {
    var self = this, d = this.inputs[id];
    var it = this.item({ id: "field-" + id, x: x, y: y, w: w, h: h, depth: 21,
      draw: function (it) {
        var g = it.g, sel = self.curItem === it, typing = d && d.el && document.activeElement === d.el;
        g.clear();
        self.box(g, it.x, it.y, it.w, it.h, typing ? 0xffffff : (sel ? 0xffd866 : 0x5d6a90), typing ? 0x0b0b1c : 0x0e0e22);
      },
      act: function () { self.focusField(id); return "silent"; } });
    it.fieldId = id;
    it.hitObj.input.enabled = false;                                // the real <input> sits above and takes the taps itself
    if (d) { d.box = { x: x, y: y, w: w, h: h, fs: fs }; d.key = ""; }
    return it;
  }

  focusField(id) {
    var d = this.inputs[id];
    if (!d || !d.el) return;
    try {
      d.el.focus();
      var n = d.el.value.length;
      d.el.setSelectionRange(n, n);
    } catch (e) { }
  }
  typing() {
    var self = this, a = document.activeElement;
    return Object.keys(this.inputs).some(function (id) { return self.inputs[id] && self.inputs[id].el === a; });
  }
  blurInputs() {
    var self = this;
    Object.keys(this.inputs).forEach(function (id) { var d = self.inputs[id]; try { if (d && d.el && document.activeElement === d.el) d.el.blur(); } catch (e) { } });
  }
  hideInputs() {
    var self = this;
    Object.keys(this.inputs).forEach(function (id) {
      var d = self.inputs[id];
      if (!d || !d.el) return;
      try { if (document.activeElement === d.el) d.el.blur(); d.el.style.display = "none"; } catch (e) { }
      d.box = null; d.key = "";
    });
  }

  // lay each input exactly over its box (game pixels > screen pixels). Called on a resize and about 3 times a second.
  positionInputs(force) {
    var self = this;
    var canvas = this.game.canvas;
    if (!canvas) return;
    var r = canvas.getBoundingClientRect();
    var gw = this.game.scale.width || W, gh = this.game.scale.height || H;
    var kx = r.width / gw, ky = r.height / gh, ox = typeof WIDE !== "undefined" ? WIDE.ox : 0;
    Object.keys(this.inputs).forEach(function (id) {
      var d = self.inputs[id];
      if (!d || !d.el) return;
      if (!d.box || self.busy) { if (d.el.style.display !== "none") d.el.style.display = "none"; return; }
      var b = d.box;
      var key = [r.left, r.top, r.width, r.height, ox, b.x, b.y, b.w, b.h].join("|");
      if (!force && key === d.key) return;
      d.key = key;
      var s = d.el.style;
      s.display = "block";
      s.left = (r.left + (ox + b.x) * kx) + "px";
      s.top = (r.top + b.y * ky) + "px";
      s.width = (b.w * kx) + "px";
      s.height = (b.h * ky) + "px";
      s.lineHeight = (b.h * ky) + "px";
      s.fontSize = Math.max(8, b.fs * kx) + "px";
    });
  }

  onFieldInput(id) {
    var el = this.inputs[id].el, v = el.value, c;
    if (id === "code") { c = NET.clean(v); this.code = c; }
    else { c = v.replace(COOPUI.NAME_BAD, ""); this.name = c; }
    if (c !== v) el.value = c;
    if (id === "name") { var t = c.trim(); if (t) { try { COOP.api.saveName(t); } catch (e) { } } }
    if (this.msg) this.setMsg("");
  }
  onFieldFocus(id, on) {
    var it = this.items.filter(function (i) { return i.fieldId === id; })[0];
    if (on && it) this.curItem = it;
    this.drawAll();
  }
  onFieldKey(id, e) {
    var k = e.key;
    if (k === "Enter") {
      e.preventDefault();
      this.blurInputs();
      if (id === "name" && this.screen === "join") { SND.sfx("move"); this.focusField("code"); }
      else if (id === "code") this.activate(this.items.filter(function (i) { return i.id === "dojoin"; })[0]);
      else this.nav(0, 1);
    } else if (k === "Escape") { e.preventDefault(); this.blurInputs(); }
    else if (k === "ArrowDown" || k === "ArrowUp" || k === "Tab") {
      e.preventDefault(); this.blurInputs();
      this.nav(0, k === "ArrowUp" || (k === "Tab" && e.shiftKey) ? -1 : 1);
    }
  }

  /* ================================================================ keyboard */
  onKey(k, ev) {
    if (this.busy || this.dead) return;
    // ENTER / SPACE may move the focus into a text field: the same key must not also be typed there
    if (ev && ev.preventDefault && (k === "ENTER" || k === "SPACE") && !this.typing()) { try { ev.preventDefault(); } catch (e) { } }
    if (this.typing()) { if (k === "ESC" || k === "ENTER") this.blurInputs(); return; }   // a typed key never gets here: these come from the phone's pad
    var cur = this.curItem;
    if (k === "ESC") { this.back(); return; }
    var dx = k === "LEFT" || k === "A" ? -1 : (k === "RIGHT" || k === "D" ? 1 : 0);
    var dy = k === "UP" || k === "W" ? -1 : (k === "DOWN" || k === "S" ? 1 : 0);
    if (dx || dy) {
      if (dx && cur && cur.step && cur.on()) { if (cur.enabled()) { SND.sfx("move"); cur.step(dx); } else SND.sfx("error"); return; }
      this.nav(dx, dy);
    } else if (k === "ENTER" || k === "SPACE") this.activate(cur);
  }

  back() {
    SND.sfx("back");
    if (this.screen === "home") this.toTitle();
    else if (this.screen === "join") { this.msg = ""; this.show("home"); }
    else if (this.screen === "connecting") this.cancelConnect();
    else if (this.screen === "room") this.leaveRoom();
  }

  toTitle() {
    if (this.busy) return;
    this.busy = true;
    try { COOP.api.leave(); } catch (e) { }
    this.hideInputs();
    UI.go(this, "Title");
  }

  /* ================================================================ doing things */
  nameNow() { return String(this.name || "").trim(); }

  doHost() {
    var self = this, tok = ++this.token;
    this.msg = "";
    this.show("connecting");
    this.pendingRoom = 0;
    try {
      COOP.api.host(this.nameNow(), function (err) {
        if (tok !== self.token || self.dead) return;
        if (err) { self.connectFailed(err); return; }
        self.show("room");
      });
    } catch (e) { COOPUI.warn(e); this.connectFailed("COULD NOT OPEN A ROOM."); }
    return "silent";
  }

  doJoin() {
    var self = this, code = NET.clean(this.code);
    if (!code) { this.setMsg(LANG.tr("TYPE THE ROOM CODE.")); return false; }
    var tok = ++this.token;
    this.msg = "";
    this.show("connecting");
    try {
      COOP.api.join(code, this.nameNow(), function (err) {
        if (tok !== self.token || self.dead) return;
        if (err) { self.connectFailed(err); return; }
        self.pendingRoom = tok;                                     // connected: the room shows as soon as the host sends the list
        self.pendingAt = Date.now();
        if (COOP.players.length) self.show("room");
      });
    } catch (e) { COOPUI.warn(e); this.connectFailed("COULD NOT CONNECT."); }
    return "silent";
  }

  connectFailed(err) {
    this.errs.length = 0;                                           // coop.js also tells us with an "error" event: say it once
    this.token++;
    this.pendingRoom = 0;
    try { COOP.api.leave(); } catch (e) { }
    SND.sfx("error");
    this.msg = COOPUI.niceError(err);
    this.show(this.from === "join" ? "join" : "home");
  }

  cancelConnect() {
    this.errs.length = 0;
    this.token++;
    this.pendingRoom = 0;
    try { COOP.api.leave(); } catch (e) { }
    this.msg = "";
    this.show(this.from === "join" ? "join" : "home");
  }

  // the room is gone (host left, kicked, connection problem): back to the start with the reason
  onRoomError(text) {
    this.token++;
    this.pendingRoom = 0;
    SND.sfx("error");
    this.msg = COOPUI.niceError(text);
    this.show(this.screen === "connecting" && this.from === "join" ? "join" : "home");
  }

  leaveRoom() {
    var many = COOP.role === "host" && COOP.players.length > 1;
    if (many && !(this.armed && this.armed.id === "leave")) { this.arm("leave"); return "silent"; }   // closing the room sends everybody out: ask once
    this.token++;
    try { COOP.api.leave(); } catch (e) { }
    this.msg = "";
    this.show("home");
    return "silent";
  }

  mePlayer() {
    var me = null;
    COOP.players.forEach(function (p) { if (p.slot === COOP.me) me = p; });
    return me;
  }
  holderOf(id) {
    var h = null;
    COOP.players.forEach(function (p) { if (p.hero === id) h = p; });
    return h;
  }

  pickHero(id) {
    var holder = this.holderOf(id), me = this.mePlayer();
    if (holder && holder !== me) return false;                      // somebody else has that friend
    if (holder === me) return "silent";
    try { COOP.api.pick(id); } catch (e) { COOPUI.warn(e); return false; }
    this.refresh();
    return true;
  }

  toggleReady() {
    var me = this.mePlayer();
    if (!me || !me.hero) return false;
    try { COOP.api.setReady(!me.ready); } catch (e) { COOPUI.warn(e); return false; }
    return true;
  }

  stepSetting(kind, d) {
    if (COOP.role !== "host") return false;
    var list = kind === "diff" ? COOP.DIFFS : COOP.TIMERS;
    var cur = list.indexOf(kind === "diff" ? COOP.settings.diff : COOP.settings.timer);
    if (cur < 0) cur = kind === "diff" ? 1 : 0;
    var v = list[(cur + d + list.length) % list.length];
    try { COOP.api.setSettings(kind === "diff" ? { diff: v } : { timer: v }); } catch (e) { COOPUI.warn(e); return false; }
    this.refresh();
    return true;
  }

  canStart() {
    try { if (COOP.api.canStart) return COOP.api.canStart(); } catch (e) { }
    return { ok: false, why: "" };
  }

  doStart() {
    var c = this.canStart();
    if (!c.ok) { this.flashStatus(c.why); return false; }
    try {
      var why = COOP.api.start();
      if (why) { this.flashStatus(why); return false; }
    } catch (e) { COOPUI.warn(e); }                                        // see onStarted(): the fallback below carries on
    return "silent";
  }

  canKick(i) {
    if (COOP.role !== "host" || i === 0 || COOP.on) return false;
    var p = null;
    COOP.players.forEach(function (q) { if (q.slot === i) p = q; });
    return !!p;
  }
  kickSeat(i) {
    if (!this.canKick(i)) return false;
    if (!(this.armed && this.armed.id === "kick" + i)) { this.arm("kick" + i); return "silent"; }
    this.armed = null;
    try { COOP.api.kick(i); } catch (e) { COOPUI.warn(e); return false; }
    this.refresh();
    return true;
  }

  copyLink() {
    var self = this, url = "";
    try { url = COOP.api.invite(); } catch (e) { }
    if (!url) return false;
    COOPUI.copy(url, function (ok) {
      if (self.dead || self.screen !== "room") return;
      if (ok) {
        self.copiedUntil = Date.now() + 2000;
        self.drawAll();
        self.time.delayedCall(2050, function () { if (!self.dead) self.drawAll(); });
      } else { self.flashStatus("COULD NOT COPY THE LINK."); SND.sfx("error"); }
    });
    return true;
  }
  shareLink() {
    var url = "";
    try { url = COOP.api.invite(); } catch (e) { }
    if (!url) return false;
    try {
      var p = navigator.share({ title: "School Legends", text: LANG.tr("JOIN MY SCHOOL LEGENDS ROOM!"), url: url });
      if (p && p.catch) p.catch(function () { });
    } catch (e) { return false; }
    return true;
  }

  // a line under the buttons that goes away by itself
  flashStatus(text) {
    var self = this;
    this.flashText = text || ""; this.flashUntil = Date.now() + 3500;
    this.refresh();
    this.time.delayedCall(3600, function () { if (!self.dead) self.refresh(); });
  }

  /* ================================================================ drawing the room */
  refresh() {
    if (this.screen !== "room" || !this.cards) return;
    var self = this, C = COOPUI.CARD;
    var bySlot = {}, count = 0;
    COOP.players.forEach(function (p) { bySlot[p.slot] = p; count++; });
    this.setT(this.codeT, COOP.code || "-----");
    this.setT(this.countT, count + "/" + NET.MAX);
    if (this.prevCount >= 0 && count > this.prevCount) SND.sfx("join");
    this.prevCount = count;

    this.cards.forEach(function (c) {
      var p = bySlot[c.i];
      c.has = !!p; c.mine = !!p && p.slot === COOP.me;
      // READY: a quick white flash on the card
      var was = self.prevReady[c.i];
      if (p && p.ready && was === false && c.i !== 0) { self.flashCard(c); }
      self.prevReady[c.i] = p ? !!p.ready : undefined;
      self.drawCard(c, p);
    });

    this.drawAll();

    // the settings and the line under the buttons
    var host = COOP.role === "host";
    this.setT(this.noteT, "ONLY THE HOST CAN CHANGE THESE.");
    this.noteT.setVisible(!host);
    var st = "", col = "#ffa05a";
    if (this.flashText && this.flashUntil > Date.now()) st = this.flashText;
    else if (host) { var c2 = this.canStart(); if (c2.ok) { st = "EVERYONE IS READY!"; col = "#7be08a"; } else st = c2.why || ""; }
    else { var me = this.mePlayer(); st = me && me.ready ? "WAITING FOR THE HOST TO START..." : "PRESS READY WHEN YOU ARE SET."; col = "#b9bfda"; }
    this.setT(this.statusT, st);
    this.setC(this.statusT, col);
  }

  flashCard(c) {
    try {
      c.flash.setAlpha(0.55);
      this.tweens.add({ targets: c.flash, alpha: 0, duration: 320 });
      this.tweens.add({ targets: c.img, scaleY: 3.5, duration: 120, yoyo: true });
      SND.sfx("ok");
    } catch (e) { }
  }

  drawCard(c, p) {
    var C = COOPUI.CARD, g = c.g, x = c.x, y = c.y, w = C.w, h = C.h;
    var away = !!(p && p.away);
    var ping = p ? COOPUI.pingLevel(p.ping) : 0;
    var sig = [p ? [p.name, p.hero, p.ready, away, ping, p.slot === 0].join(",") : "-", c.mine, COOP.role, this.canKick(c.i)].join("|");
    if (sig === c.sig) return;
    c.sig = sig;
    g.clear();
    var seat = COOP.COLORS[c.i % COOP.COLORS.length], css = COOP.CSS[c.i % COOP.CSS.length];
    if (c.mine) { g.fillStyle(0xffffff, 1); g.fillRect(x - 3, y - 3, w + 6, h + 6); }          // my card has a white outline
    this.box(g, x, y, w, h, p ? seat : 0x2b2e52, p ? 0x1b1b3a : 0x121226);
    // the stage the friend stands on
    g.fillStyle(p ? seat : 0x2b2e52, p ? 0.14 : 0.1); g.fillRect(x + 10, y + 36, w - 20, 80);
    if (p) { g.fillStyle(0x000000, 0.35); g.fillRect(x + w / 2 - 26, y + 112, 52, 6); }
    // seat number
    g.fillStyle(p ? seat : 0x2b2e52, 1); g.fillRect(x + 8, y + 8, 24, 24);
    if (p) {
      // the host wears a crown
      if (p.slot === 0) {
        var kx = x + w - 8 - 22 - 12 - 22, ky = y + 10;
        g.fillStyle(0xffd866, 1);
        g.fillRect(kx, ky + 12, 22, 5);
        g.fillRect(kx, ky + 3, 4, 10); g.fillRect(kx + 9, ky, 4, 13); g.fillRect(kx + 18, ky + 3, 4, 10);
        g.fillStyle(0xd9534f, 1); g.fillRect(kx + 9, ky + 13, 4, 3);
      }
      // connection bars
      var bx = x + w - 8 - 22, hs = [5, 8, 11, 14], lit = away ? 0 : (ping === 0 ? 0 : ping + 1);
      var pc = ping === 3 ? 0x7be08a : (ping === 2 ? 0xffd866 : 0xff6a6a);
      for (var b = 0; b < 4; b++) {
        g.fillStyle(b < lit ? pc : 0x3b3b6b, 1);
        g.fillRect(bx + b * 6, y + 10 + (14 - hs[b]), 4, hs[b]);
      }
      // the state pill
      var kick = this.canKick(c.i);
      var pw = kick ? 104 : w - 16, px = x + 8, py = y + 158;
      var pb, pf, pt, pcol;
      if (away) { pb = 0xffa05a; pf = 0x3a2a1c; pt = "AWAY"; pcol = "#ffa05a"; }
      else if (p.slot === 0) { pb = 0xffd866; pf = 0x2e2a18; pt = "HOST"; pcol = "#ffd866"; }
      else if (p.ready) { pb = 0x7be08a; pf = 0x1d3d2a; pt = "READY"; pcol = "#7be08a"; }
      else { pb = 0x3b3b6b; pf = 0x15152a; pt = "NOT READY"; pcol = "#b9bfda"; }
      g.fillStyle(pb, 1); g.fillRect(px, py, pw, 26);
      g.fillStyle(pf, 1); g.fillRect(px + 2, py + 2, pw - 4, 22);
      c.pillT.setPosition(px + pw / 2, py + 14);
      c.pillT._fit = pw - 12;
      this.setT(c.pillT, pt); this.setC(c.pillT, pcol);
      this.fit(c.pillT, pw - 12);
    }
    // texts and the picture
    c.num.setVisible(true);
    this.setC(c.num, p ? "#14142b" : "#5d6280");
    c.q.setVisible(!p);
    c.img.setVisible(!!p && !!p.hero && this.textures.exists(p.hero));
    if (p && p.hero && this.textures.exists(p.hero)) { c.img.setTexture(p.hero); c.img.setAlpha(away ? 0.4 : 1); }
    c.pillT.setVisible(!!p);
    c.you.setVisible(c.mine);
    if (p) {
      this.setT(c.nameT, p.name); this.setC(c.nameT, css);
      this.setT(c.heroT, p.hero && D.heroes[p.hero] ? D.heroes[p.hero].name : "");
    } else {
      this.setT(c.nameT, ""); this.setT(c.heroT, "");
    }
    if (!p) {                                                        // an empty seat
      c.nameT.setVisible(false); c.heroT.setVisible(false);
      if (!c.wait) { c.wait = this.lbl(c.cx, c.y + 150, "WAITING...", 9, "#5d6280", { fit: w - 16, depth: 23 }); }
      c.wait.setVisible(true);
    } else {
      c.nameT.setVisible(true); c.heroT.setVisible(true);
      if (c.wait) c.wait.setVisible(false);
    }
  }

  drawPick(it) {
    var P = COOPUI.PICK, g = it.g, sel = this.curItem === it;
    var holder = this.holderOf(it.hero), me = this.mePlayer();
    var mine = !!holder && holder === me, other = !!holder && !mine;
    g.clear();
    var seat = holder ? COOP.COLORS[holder.slot % COOP.COLORS.length] : 0x3b3b6b;
    if (sel) { g.fillStyle(0xffd866, 1); g.fillRect(it.x - 3, it.y - 3, P.w + 6, P.h + 6); }
    this.box(g, it.x, it.y, P.w, P.h, mine ? 0xffffff : (other ? seat : 0x3b3b6b), other ? 0x14142b : (sel ? 0x2a2a52 : 0x1b1b3a));
    if (holder) { g.fillStyle(seat, 1); g.fillRect(it.x + 6, it.y + 6, 10, 10); }
    if (mine) { g.fillStyle(0x7be08a, 1); g.fillRect(it.x + P.w - 18, it.y + 10, 4, 4); g.fillRect(it.x + P.w - 14, it.y + 14, 4, 4); g.fillRect(it.x + P.w - 10, it.y + 6, 4, 8); }
    it.face.setAlpha(other ? 0.38 : 1);
    this.setC(it.nameT, other ? "#7a7f99" : (mine ? "#ffffff" : (sel ? UI.GOLD : "#ffffff")));
  }

  drawStepper(it) {
    var g = it.g, sel = this.curItem === it, host = COOP.role === "host";
    g.clear();
    this.box(g, it.x, it.y, it.w, it.h, !host ? 0x2a2a3e : (sel ? 0xffd866 : 0x3b3b6b), !host ? 0x15152a : (sel ? 0x2a2a52 : 0x1b1b3a));
    var acol = host ? (sel ? 0xffd866 : 0xffffff) : 0x3b3b6b;
    [-1, 1].forEach(function (d) {                                    // pixel arrows: bars that get taller away from the tip
      var tip = d < 0 ? it.x + 18 : it.x + it.w - 22;
      g.fillStyle(acol, 1);
      for (var k = 0; k < 5; k++) {
        var hh = 4 + k * 4;
        g.fillRect(tip - d * (4 - k) * 4 + (d < 0 ? 0 : 0), it.cy - hh / 2, 4, hh);
      }
    });
    var v, col = "#ffffff";
    if (it.kind === "diff") { v = String(COOP.settings.diff || "normal").toUpperCase(); col = COOPUI.DIFF_COLOR[COOP.settings.diff] || "#ffffff"; }
    else { var t = COOP.settings.timer; v = t ? t + " SEC" : "OFF"; col = t ? "#ffd866" : "#b9bfda"; }
    this.setT(it.valT, v);
    this.setC(it.valT, host ? col : "#8a90ad");
  }

  /* ================================================================ events from coop.js */
  onCoop(name, data) {
    if (this.dead) return;
    if (name === "lobby") this.dirty = true;
    else if (name === "error") { if (this.screen === "connecting" || this.screen === "room") this.errs.push(data.text || ""); }
    else if (name === "started") this.onStarted();
    else if (name === "toast") this.toastMsg(data.text, data.bad);
  }

  // the game begins: coop.js moves on by itself. Stop drawing, and carry on ourselves if it could not (see coopRequests).
  onStarted() {
    var self = this;
    this.started = true; this.busy = true;
    this.hideInputs();
    this.time.delayedCall(1300, function () {
      if (self.dead || !self.scene.isActive() || !COOP.on || self.fellBack) return;
      self.fellBack = true;
      try { UI.go(self, "Campus", { spawn: "building2" }); } catch (e) { COOPUI.warn(e); }
    });
  }

  toastMsg(text, bad) {
    var self = this;
    if (!text) return;
    if (this.toastObj && this.toastObj.active) this.toastObj.destroy();
    var t = UI.text(this, W / 2, 566, text, 10, bad ? "#ff9b9b" : "#ffffff", { backgroundColor: "#22223a", padding: { x: 10, y: 6 }, align: "center", wordWrap: { width: 700 } });
    t.setOrigin(0.5).setDepth(300);
    this.toastObj = t;
    this.time.delayedCall(bad ? 5000 : 3000, function () { if (t.active) t.destroy(); });
  }

  /* ================================================================ every frame (kept very small) */
  update(time, delta) {
    try {
      if (this.dead) return;
      if (typeof ZOOM !== "undefined" && ZOOM.scene === this) ZOOM.reset();      // the wheel must not zoom the lobby
      if (this.started) return;
      if (this.errs.length) {
        var e = this.errs[0]; this.errs.length = 0;
        if (this.screen === "connecting" || this.screen === "room") { this.onRoomError(e); return; }
      }
      if (this.dirty) { this.dirty = false; this.onLobby(); }
      var i;
      for (i = 0; i < this.stars.length; i++) { var s = this.stars[i]; s.o.setAlpha(0.28 + 0.3 * (0.5 + 0.5 * Math.sin(time * s.v + s.p))); }
      for (i = 0; i < this.bobs.length; i++) {
        var b = this.bobs[i], y = b.on() ? b.y - Math.round(Math.abs(Math.sin(time / b.sp)) * b.amp) : b.y;
        if (b.o.y !== y) b.o.y = y;
      }
      if (this.spin) {
        var k = Math.floor(time / 180) % 4;
        for (i = 0; i < 4; i++) this.spin[i].setFillStyle(0xffd866, i === k ? 1 : 0.25);
        if (this.pendingRoom && Date.now() - (this.pendingAt || 0) > 10000) this.connectFailed("NO ANSWER FROM THAT ROOM. IS THE CODE RIGHT?");
      }
      if (this.screen === "room") {                                     // the READY / START button blinks its border
        var pu = Math.floor(time / 450) % 2;
        if (pu !== this.pu) {
          this.pu = pu;
          for (i = 0; i < this.items.length; i++) { var pi = this.items[i]; if (pi.pulses && pi.enabled() && this.curItem !== pi) this.drawBtn(pi); }
        }
      }
      if (time - this.lastPlace > 330) { this.lastPlace = time; this.positionInputs(false); }
    } catch (e2) { COOPUI.warn(e2); }
  }

  onLobby() {
    if (this.screen === "connecting") {
      if (this.pendingRoom && COOP.role && COOP.players.length) this.show("room");
    } else if (this.screen === "room") {
      if (!COOP.role) { this.msg = ""; this.show("home"); return; }          // api.leave() was called (role is gone)
      this.refresh();
    }
  }
}

