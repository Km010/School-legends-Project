// coop-hud.js - everything co-op draws on top of the game (scene "CoopHud"). Rules and messages live in coop.js; this file only
// draws, and only talks to coop.js through COOP.api, COOP.listen and the COOP state. It does nothing while COOP.on is false.
//
//   PLAYER CHIPS   everybody in the room: face, name in the seat colour, connection bars, a crown for the host, dim + "..." when away.
//                  Map: left edge (under the campus mini map). Fight: right edge, beside the board. A chip pulses on an emote.
//   TOASTS         COOP "toast" events, sliding in at the top centre (red and longer when bad).
//   EMOTES         keys Z X C V B and the speech-bubble button (top right). The bubble shows above the player's head on the map, above
//                  their friend and their chip in a fight (on their chip only when they are not on this map).
//   FIGHT          turn card (top right, beside the boss banner) + turn timer bar, name plates under every friend, LEAVE button
//                  (with its own are-you-sure), TEAM RESULTS panel after the fight (tap to close, fades after 9 s).
//   CONNECTION     RECONNECTING... banner, and a line naming the players who are offline.
//
// Layering: this scene sits on top of every other scene (it brings itself to the front now and then). Its camera is the middle
// W x 600 box like every normal scene (see wide.js), so everything here is in the game's own 0..W coordinates. All depths are
// below 5100 on purpose: wide.js slides everything at depth 5100-7999 sideways ("menus"). No black sheet as wide as the screen is
// used except by the leave question (wide.js reads it as "a menu is open" and darkens the sides too - that is wanted).
// Every piece runs inside its own try/catch (this.sub) so a mistake in one part never stops the game or the other parts.

const CHUD = {
  SKIP: ["Sides", "Shade", "Boot", "Coop", "CoopHud", "Title"],            // scenes that are not "the game underneath"
  DEP: { plate: 20, chip: 100, card: 200, leave: 260, btn: 300, pick: 400, result: 450, bubble: 500, status: 650, toast: 700, modal: 900 },
  PING: [0x5d6280, 0xe5484d, 0xf5a742, 0xc6e05a, 0x4cd964],               // colour of the bars: unknown, bad ... good
  off: null                                                                // stops the listener of an older run of the scene
};

CHUD.player = function (slot) {
  var l = COOP.players || [];
  for (var i = 0; i < l.length; i++) if (l[i] && l[i].slot === slot) return l[i];
  return null;
};
CHUD.ownerOf = function (hero) {
  var l = COOP.players || [];
  for (var i = 0; i < l.length; i++) if (l[i] && l[i].hero === hero) return l[i];
  return null;
};
CHUD.seat = function (slot) { var n = COOP.CSS.length; return ((slot | 0) % n + n) % n; };
CHUD.css = function (slot) { return COOP.CSS[CHUD.seat(slot)]; };
CHUD.col = function (slot) { return COOP.COLORS[CHUD.seat(slot)]; };
CHUD.tr = function (s) { return typeof LANG !== "undefined" ? LANG.tr(s) : s; };
CHUD.heroName = function (id) {
  return (typeof D !== "undefined" && D.heroes && D.heroes[id]) ? String(D.heroes[id].name).toUpperCase() : String(id || "").toUpperCase();
};
CHUD.faceKey = function (scene, id) {
  if (!id) return null;
  var tx = scene.textures;
  if (tx.exists(id + "_face")) return id + "_face";
  if (tx.exists(id)) return id;
  return null;
};
// a raw (never translated) text, cut with "." until it is not wider than maxW
CHUD.fit = function (t, str, maxW) {
  str = String(str == null ? "" : str);
  t.setText(str);
  if (t.width <= maxW) return;
  var s = str;
  while (s.length > 1) {
    s = s.slice(0, -1);
    t.setText(s + ".");
    if (t.width <= maxW) return;
  }
};
CHUD.typing = function () {
  var a = document.activeElement;
  return !!a && (a.tagName === "INPUT" || a.tagName === "TEXTAREA" || a.tagName === "SELECT" || !!a.isContentEditable);
};
// the same bordered panel as UI.panel, but drawn into a graphics object that can be redrawn
CHUD.box = function (g, x, y, w, h, o) {
  o = o || {};
  g.fillStyle(0x000000, 0.35); g.fillRect(x + 3, y + 3, w, h);
  g.fillStyle(o.border === undefined ? 0xf4e9c8 : o.border, 1); g.fillRect(x, y, w, h);
  g.fillStyle(o.edge === undefined ? 0x3b3b6b : o.edge, 1); g.fillRect(x + 2, y + 2, w - 4, h - 4);
  g.fillStyle(o.fill === undefined ? 0x14142b : o.fill, o.alpha === undefined ? 0.94 : o.alpha); g.fillRect(x + 3, y + 3, w - 6, h - 6);
};
CHUD.crown = function (g, x, y) {
  g.fillStyle(0x2a2118, 1); g.fillRect(x - 1, y - 2, 11, 10);
  g.fillStyle(0xffd866, 1);
  g.fillRect(x, y + 3, 9, 4); g.fillRect(x, y, 2, 4); g.fillRect(x + 3, y - 1, 3, 5); g.fillRect(x + 7, y, 2, 4);
  g.fillStyle(0xff6b6b, 1); g.fillRect(x + 4, y + 4, 1, 1);
};
CHUD.pingLevel = function (ms) {
  if (ms === null || ms === undefined || isNaN(ms)) return 0;
  return ms < 90 ? 4 : (ms < 170 ? 3 : (ms < 320 ? 2 : 1));
};
CHUD.bars = function (g, x, bottom, level, dim) {                 // four little bars, bottom aligned
  for (var i = 0; i < 4; i++) {
    g.fillStyle(i < level ? CHUD.PING[level] : 0x3b3b6b, 1);
    g.fillRect(x + i * 4, bottom - (3 + i * 2), 3, 3 + i * 2);
  }
};
CHUD.hit = function (zone, on) { if (zone && zone.input && zone.input.enabled !== on) zone.input.enabled = on; };
CHUD.easeBack = function (t) { t = Math.min(1, Math.max(0, t)) - 1; return 1 + 2.70158 * t * t * t + 1.70158 * t * t; };

class CoopHud extends Phaser.Scene {
  constructor() { super("CoopHud"); }

  create() {
    var self = this;
    if (CHUD.off) { try { CHUD.off(); } catch (e) { } CHUD.off = null; }
    this.dead = false; this.closing = false;
    this.th = !!(typeof LANG !== "undefined" && LANG.th);
    this.frame = 0; this.errs = {}; this.now = Date.now(); this.dt = 16;
    this.gs = null; this.bs = null; this.mode = "";
    this.dirty = true; this.layKey = ""; this.chipsAt = 0; this.chipAlpha = 1;
    this.chips = {}; this.plates = {}; this.toasts = []; this.bubbles = [];
    this.statusH = 0; this.awayKey = ""; this.awayPill = null;
    this.emoteOpen = false; this.emoteAt = 0; this.confirm = null; this.swap = null;
    this.result = null; this.resultTimer = null; this.bsSeen = null;
    this.cardKey = ""; this.cardOn = false; this.cardMine = false; this.tickAt = -1; this.hintFor = null;
    this.barW = -1; this.barSig = ""; this.secsShown = -1;
    this.fixCam();
    this.sub("buttons", this.buildButtons);
    this.sub("card", this.buildCard);
    this.sub("leave", this.buildLeave);
    this.sub("status", this.buildStatus);

    this.keyFn = function (ev) { try { self.onKey(ev); } catch (e) { self.warn("key", e); } };
    this.input.keyboard.on("keydown", this.keyFn);
    this.input.on("pointerdown", function (p, over) { if (self.emoteOpen && !(over && over.length)) self.closeEmotes(); });   // a tap elsewhere shuts the emote row

    this.unlisten = COOP.listen(function (name, data) { self.onEvent(name, data || {}); });
    CHUD.off = this.unlisten;
    this.events.once("shutdown", function () { self.cleanup(); });
  }

  cleanup() {
    this.dead = true;
    try { if (this.unlisten) this.unlisten(); } catch (e) { }
    if (CHUD.off === this.unlisten) CHUD.off = null;
    this.unlisten = null;
    try { this.input.keyboard.off("keydown", this.keyFn); } catch (e) { }
    try { if (this.confirm && this.confirm.scene && this.confirm.fn && this.confirm.scene.keyStack) UI.popKeys(this.confirm.scene, this.confirm.fn); } catch (e) { }
    this.confirm = null;
    try { this.closeSwap(); } catch (e) { }
  }

  warn(name, e) {
    this.errs[name] = (this.errs[name] || 0) + 1;
    if (this.errs[name] === 1 && window.console) console.warn("coop-hud " + name, e);
  }
  sub(name, fn) { try { fn.call(this); } catch (e) { this.warn(name, e); } }

  fixCam() {
    var ox = typeof WIDE !== "undefined" ? WIDE.ox : 0, c = this.cameras.main;
    if (c.x !== ox || c.width !== W || c.height !== 600) c.setViewport(ox, 0, W, 600);
  }

  /* ============================================================ events from coop.js */
  onEvent(name, d) {
    if (this.dead) return;
    try {
      if (name === "toast") this.addToast(d.text, d.bad);
      else if (name === "emote") this.onEmote(d.slot, d.e);
      else if (name === "lobby" || name === "away" || name === "back" || name === "gone") this.dirty = true;
      else if (name === "result") this.scheduleResult(d);
    } catch (e) { this.warn("event " + name, e); }
  }

  /* ============================================================ each frame */
  update(time, delta) {
    if (this.dead) return;
    this.dt = Math.min(100, delta || 16);
    this.sub("camera", this.fixCam);
    if (!COOP.on) {                                   // the room is over: nothing to draw
      if (!this.closing) { this.closing = true; try { this.scene.stop(); } catch (e) { } }
      return;
    }
    this.now = Date.now();
    this.frame++;
    // zoom.js picks "the last active scene" to zoom: until it skips this scene, never let it zoom this overlay
    if (typeof ZOOM !== "undefined" && ZOOM.scene === this) this.sub("zoom", function () { ZOOM.reset(); });
    this.sub("env", this.env);
    if (this.frame % 30 === 1) this.sub("front", this.keepFront);
    this.sub("chips", this.updateChips);
    this.sub("buttons", this.updateButtons);
    this.sub("battle", this.updateBattle);
    this.sub("bubbles", this.updateBubbles);
    this.sub("status", this.updateStatus);
    this.sub("toasts", this.updateToasts);
    this.sub("result", this.updateResult);
  }

  // which scene is the game underneath, and is it a fight
  env() {
    var list = game.scene.getScenes(true), gs = null;
    for (var i = list.length - 1; i >= 0; i--) {
      if (CHUD.SKIP.indexOf(list[i].scene.key) < 0) { gs = list[i]; break; }
    }
    var bs = null;
    if (gs && gs.scene.key === "Battle" && gs.heroes && gs.heroes.length && gs.heroes[0].unit) bs = gs;
    this.gs = gs; this.bs = bs;
    this.mode = bs ? "battle" : (gs ? "map" : "");
    if (this.swap && this.swap.scene && this.swap.scene !== gs) this.closeSwap();      // the game underneath changed
    if (bs !== this.bsSeen) {                         // a new fight: forget the last result
      this.bsSeen = bs;
      this.hintFor = null;
      if (bs) this.closeResult(true);
    }
  }

  // stay above every other scene (Shade is allowed to be above: it only darkens the sides)
  keepFront() {
    var list = game.scene.getScenes(false), me = list.indexOf(this);
    if (me < 0) return;
    for (var i = list.length - 1; i > me; i--) {
      if (list[i].scene.key !== "Shade") { game.scene.bringToTop("CoopHud"); return; }
    }
  }

  mapFree() {                                         // no menu, phone or talk on top of the map
    var s = this.gs;
    if (!s) return true;
    if (s.keyStack && s.keyStack.length > 1) return false;
    if (s.leaving) return false;
    if (typeof PHONE !== "undefined" && PHONE.el) return false;
    return true;
  }

  // a spot of a scene's own camera (map or board) -> this overlay's own coordinates; follows zoom.js
  toHud(s, wx, wy) {
    var c = s.cameras.main, wv = c.worldView, ox = typeof WIDE !== "undefined" ? WIDE.ox : 0;
    return { x: c.x + (wx - wv.x) * c.zoom - ox, y: c.y + (wy - wv.y) * c.zoom };
  }
  headPos(slot) {                                     // top of a player's name tag on the map, or null
    var s = this.gs;
    if (!s || this.mode !== "map" || !s.cameras) return null;
    var g = null;
    if (slot === COOP.me) g = s.player;
    else if (COOP.ghosts && COOP.ghostScene === s) g = COOP.ghosts[slot];
    if (!g || typeof g.x !== "number") return null;
    var img = g.img || g;
    if (img.visible === false || img.active === false) return null;
    return this.toHud(s, g.x, g.y - (g.lift || 34));
  }
  unitPos(slot) {                                     // the head of a player's friend on the board, or null
    var bs = this.bs, p = CHUD.player(slot);
    if (!bs || !p) return null;
    for (var i = 0; i < bs.heroes.length; i++) {
      var h = bs.heroes[i];
      if (h.id === p.hero && h.unit && !h.unit.gone) return this.toHud(bs, h.unit.x, h.unit.y - (h.unit.h || 60));
    }
    return null;
  }

  /* ============================================================ player chips */
  layout() {
    if (this.mode === "battle") return { kind: "battle", x: W - 82, y0: 150, w: 80, h: this.th ? 49 : 41, show: true };
    var y0 = this.gs && this.gs.mini ? 192 : 60;      // the campus has its mini map in the top left corner
    return { kind: "map", x: 8, y0: y0, w: 156, h: this.th ? 32 : 28, show: !!this.gs };
  }

  newChip(slot) {
    var D0 = CHUD.DEP;
    return {
      slot: slot, sig: "", x: 0, y: 0, w: 0, h: 0, a: -1, away: false, pulseT: 0, lay: null,
      g: this.add.graphics().setDepth(D0.chip),
      glow: this.add.graphics().setDepth(D0.chip + 1),
      face: null, hasFace: false, vis: null,
      top: this.add.graphics().setDepth(D0.chip + 3),
      name: UI.text(this, 0, 0, "", 8, "#ffffff", { raw: true }).setDepth(D0.chip + 2),
      dots: UI.text(this, 0, 0, "", 8, "#b9bfda", { raw: true }).setOrigin(1, 0.5).setDepth(D0.chip + 2).setVisible(false)
    };
  }
  killChip(c) {
    [c.g, c.glow, c.top, c.face, c.name, c.dots].forEach(function (o) { if (o) o.destroy(); });
  }

  syncChips(lay) {
    var list = (COOP.players || []).filter(function (p) { return p && typeof p.slot === "number"; })
      .sort(function (a, b) { return a.slot - b.slot; }).slice(0, 5);
    var seen = {}, self = this;
    list.forEach(function (p, i) {
      seen[p.slot] = true;
      var c = self.chips[p.slot] || (self.chips[p.slot] = self.newChip(p.slot));
      self.paintChip(c, p, lay, i);
    });
    Object.keys(this.chips).forEach(function (k) {
      if (!seen[k]) { self.killChip(self.chips[k]); delete self.chips[k]; }
    });
  }

  paintChip(c, p, lay, i) {
    var map = lay.kind === "map", x = lay.x, y = lay.y0 + i * (lay.h + 3), me = p.slot === COOP.me;
    var lvl = p.away ? 0 : CHUD.pingLevel(p.ping);
    var sig = [lay.kind, x, y, p.name, p.hero, p.away ? 1 : 0, lvl, me ? 1 : 0, p.slot === 0 ? 1 : 0, this.th ? 1 : 0].join("|");
    c.away = !!p.away;
    if (p.away) c.dots.setText(".".repeat(1 + Math.floor(this.now / 350) % 3));
    if (sig === c.sig) return;
    c.sig = sig; c.x = x; c.y = y; c.w = lay.w; c.h = lay.h; c.lay = lay.kind;
    var sc = CHUD.col(p.slot), css = CHUD.css(p.slot), g = c.g;
    g.clear(); c.top.clear();
    CHUD.box(g, x, y, lay.w, lay.h, { border: me ? 0xffd866 : (p.away ? 0x5d6280 : sc), edge: 0x1b1b3a, fill: me ? 0x232350 : 0x14142b, alpha: 0.93 });
    // the face
    var key = CHUD.faceKey(this, p.hero), fx = map ? x + 6 + 12 : x + 5 + 12, fy = map ? y + lay.h / 2 : y + 4 + 12;
    if (key) {
      if (!c.face) c.face = this.add.image(0, 0, key).setDepth(CHUD.DEP.chip + 1);
      else c.face.setTexture(key);
      var m = Math.max(c.face.width, c.face.height) || 16;
      c.face.setScale(Math.max(1, Math.round(24 / m * 2) / 2)).setPosition(fx, fy);
    }
    c.hasFace = !!key;
    // the name
    c.name.setColor(p.away ? "#7f86a8" : css);
    if (map) { c.name.setOrigin(0, 0.5).setPosition(x + 34, y + lay.h / 2 + 1); CHUD.fit(c.name, p.name, lay.w - 34 - 30); }
    else { c.name.setOrigin(0, 0).setPosition(x + 5, y + 4 + 24 + 3); CHUD.fit(c.name, p.name, lay.w - 8); }
    // the connection: four bars, or "..." when away
    var bx = x + lay.w - 4 - 15, bottom = map ? y + lay.h / 2 + 5 : y + 4 + 14;
    if (p.away) c.dots.setPosition(x + lay.w - 4, map ? y + lay.h / 2 + 1 : y + 4 + 12);
    else CHUD.bars(g, bx, bottom, lvl);
    if (p.slot === 0) CHUD.crown(c.top, fx - 4, y - 3);   // the host
    c.a = -1; c.vis = null;                                // alpha and visibility are applied again
  }

  updateChips() {
    var lay = this.layout();
    var key = lay.kind + "|" + lay.x + "|" + lay.y0;
    if (this.dirty || key !== this.layKey || this.now - this.chipsAt > 250) {
      this.dirty = false; this.layKey = key; this.chipsAt = this.now;
      this.syncChips(lay);
    }
    var target = 1;
    if (!lay.show) target = 0;
    else if (this.mode === "battle" && this.result) target = 0;          // the results panel takes the right edge
    else if (this.mode === "map" && !this.mapFree()) target = 0.4;
    this.chipAlpha += (target - this.chipAlpha) * 0.25;
    if (Math.abs(target - this.chipAlpha) < 0.01) this.chipAlpha = target;
    var self = this;
    Object.keys(this.chips).forEach(function (k) {
      var c = self.chips[k], a = self.chipAlpha * (c.away ? 0.62 : 1);
      if (c.a !== a) {
        c.a = a;
        [c.g, c.top, c.face, c.name, c.dots].forEach(function (o) { if (o) o.setAlpha(a); });
      }
      var on = a > 0.02;
      if (c.vis !== on) {
        c.vis = on;
        c.g.setVisible(on); c.top.setVisible(on); c.name.setVisible(on);
        if (c.face) c.face.setVisible(on && c.hasFace);
        c.dots.setVisible(on && c.away);
      }
      if (c.pulseT) {                                  // the ring that grows when this player sends an emote
        var p = 1 - (self.now - c.pulseT) / 700;
        c.glow.clear();
        if (p <= 0) c.pulseT = 0;
        else if (on) {
          var grow = Math.round((1 - p) * 8);
          c.glow.lineStyle(3, CHUD.col(c.slot), p);
          c.glow.strokeRect(c.x - grow, c.y - grow, c.w + grow * 2, c.h + grow * 2);
        }
      }
    });
  }

  /* ============================================================ toasts */
  addToast(text, bad) {
    text = String(text == null ? "" : text);
    if (!text) return;
    var now = Date.now(), i;
    for (i = 0; i < this.toasts.length; i++) if (this.toasts[i].text === text) { this.toasts[i].born = now; return; }   // the same news again: only renew it
    var D0 = CHUD.DEP;
    var t = UI.text(this, W / 2, 0, text, 9, bad ? "#ffd0d0" : "#ffffff", { raw: true, align: "center", wordWrap: { width: 500 } })
      .setOrigin(0.5, 0).setDepth(D0.toast + 1).setAlpha(0);
    var w = Math.ceil(t.width) + 28, h = Math.ceil(t.height) + (this.th ? 12 : 16);
    var g = this.add.graphics().setDepth(D0.toast).setAlpha(0);
    CHUD.box(g, -w / 2, 0, w, h, { border: bad ? 0xff6a6a : 0xffd866, edge: 0x3b3b6b, fill: bad ? 0x2a1018 : 0x14142b, alpha: 0.96 });
    var ty = 58 + this.statusH;
    this.toasts.forEach(function (o) { ty += o.h + 6; });
    this.toasts.push({ g: g, t: t, w: w, h: h, y: ty - 34, born: now, life: bad ? 6000 : 3000, text: text });
    while (this.toasts.length > 4) { var o = this.toasts.shift(); o.g.destroy(); o.t.destroy(); }
    if (bad && typeof SND !== "undefined") { try { SND.sfx("error"); } catch (e) { } }
  }

  updateToasts() {
    var y = 58 + this.statusH, now = Date.now(), k = Math.min(1, this.dt * 0.014);
    for (var i = 0; i < this.toasts.length; i++) {
      var o = this.toasts[i], age = now - o.born;
      if (age > o.life) { o.g.destroy(); o.t.destroy(); this.toasts.splice(i, 1); i--; continue; }
      o.y += (y - o.y) * k;
      y += o.h + 6;
      var a = Math.min(1, age / 200) * Math.min(1, (o.life - age) / 300);
      o.g.setPosition(W / 2, o.y).setAlpha(a);
      o.t.setPosition(W / 2, o.y + (this.th ? 6 : 8)).setAlpha(a);
    }
  }

  /* ============================================================ connection: reconnecting and offline players */
  buildStatus() {
    var D0 = CHUD.DEP;
    var t = UI.text(this, 0, 0, "RECONNECTING...", 10, "#ffd0d0").setOrigin(0.5, 0).setDepth(D0.status + 1).setVisible(false);
    var w = Math.ceil(t.width) + 32, h = Math.ceil(t.height) + (this.th ? 12 : 16);
    var g = this.add.graphics().setDepth(D0.status).setVisible(false);
    CHUD.box(g, -w / 2, 0, w, h, { border: 0xff6a6a, edge: 0x3b3b6b, fill: 0x2a1018, alpha: 0.97 });
    this.rc = { g: g, t: t, h: h };
  }

  updateStatus() {
    var y = 58, rc = this.rc, on = !!COOP.reconnecting;
    if (rc) {
      if (rc.g.visible !== on) { rc.g.setVisible(on); rc.t.setVisible(on); }
      if (on) {
        var a = 0.75 + 0.25 * Math.sin(this.now / 220);
        rc.g.setPosition(W / 2, y).setAlpha(a); rc.t.setPosition(W / 2, y + (this.th ? 6 : 8)).setAlpha(a);
        y += rc.h + 6;
      }
    }
    // who is offline (the others only: if I am the one, the banner above says it)
    var names = (COOP.players || []).filter(function (p) { return p && p.away && p.slot !== COOP.me; }).map(function (p) { return p.name; });
    var key = names.join("|");
    if (key !== this.awayKey) {
      this.awayKey = key;
      if (this.awayPill) { this.awayPill.g.destroy(); this.awayPill.t.destroy(); this.awayPill = null; }
      if (names.length) {
        var D0 = CHUD.DEP;
        var line = CHUD.tr("OFFLINE") + ": " + names.join(", ");
        var t = UI.text(this, 0, 0, line, 8, "#ffcf9a", { raw: true }).setOrigin(0.5, 0).setDepth(D0.status + 1);
        CHUD.fit(t, line, 560);
        var w = Math.ceil(t.width) + 24, h = Math.ceil(t.height) + (this.th ? 8 : 12);
        var g = this.add.graphics().setDepth(D0.status);
        CHUD.box(g, -w / 2, 0, w, h, { border: 0xf5a742, edge: 0x3b3b6b, fill: 0x2a1c08, alpha: 0.95 });
        this.awayPill = { g: g, t: t, h: h };
      }
    }
    if (this.awayPill) {
      this.awayPill.g.setPosition(W / 2, y);
      this.awayPill.t.setPosition(W / 2, y + (this.th ? 4 : 6));
      y += this.awayPill.h + 6;
    }
    this.statusH = y - 58;
  }

  /* ============================================================ emotes */
  buildButtons() {
    var self = this, D0 = CHUD.DEP, x = W - 8 - 34, y = 96;
    this.btn = { x: x, y: y, g: this.add.graphics().setDepth(D0.btn) };
    this.btnZone = this.add.zone(x + 17, y + 17, 44, 44).setDepth(D0.btn + 1).setInteractive({ useHandCursor: true });
    this.btnZone.on("pointerdown", function () { self.toggleEmotes(); });
    this.keyHint = TOUCH.on ? null : UI.text(this, x + 17, y + 38, "Z-B", 7, "#b9bfda", { raw: true }).setOrigin(0.5, 0).setDepth(D0.btn);
    this.picks = COOP.EMOTES.map(function (label, i) {
      var g = self.add.graphics().setDepth(D0.pick).setVisible(false);
      var t = UI.text(self, 0, 0, label, 12, "#1a1a24").setOrigin(0.5).setDepth(D0.pick + 1).setVisible(false);
      var d = TOUCH.on ? null : UI.text(self, 0, 0, "ZXCVB".charAt(i), 7, "#6b6f94", { raw: true }).setOrigin(0, 0).setDepth(D0.pick + 1).setVisible(false);
      var z = self.add.zone(0, 0, 10, 10).setDepth(D0.pick + 2).setInteractive({ useHandCursor: true });
      z.input.enabled = false;
      z.on("pointerdown", function () { self.sendEmote(i); });
      return { g: g, t: t, d: d, z: z };
    });
    this.drawButton();

    // the CHANGE button: another friend or another difficulty, without leaving the room
    var sx = x - 40, g2 = this.add.graphics().setDepth(D0.btn);
    CHUD.box(g2, sx, y, 34, 34, { border: 0xf4e9c8, edge: 0x3b3b6b, fill: 0x14142b, alpha: 0.95 });
    g2.fillStyle(0xffffff, 1);
    g2.fillRect(sx + 8, y + 11, 14, 3); g2.fillTriangle(sx + 21, y + 7, sx + 27, y + 12, sx + 21, y + 18);
    g2.fillRect(sx + 13, y + 22, 14, 3); g2.fillTriangle(sx + 14, y + 18, sx + 8, y + 23, sx + 14, y + 29);
    this.swapZone = this.add.zone(sx + 17, y + 17, 40, 44).setDepth(D0.btn + 1).setInteractive({ useHandCursor: true });
    this.swapZone.on("pointerdown", function () { self.toggleSwap(); });
    if (!TOUCH.on) UI.text(this, sx + 17, y + 38, "H", 7, "#b9bfda", { raw: true }).setOrigin(0.5, 0).setDepth(D0.btn);
  }

  /* ============================================================ change friend / difficulty */
  toggleSwap() { if (this.swap) this.closeSwap(); else this.openSwap(); }

  openSwap() {
    if (this.swap || this.confirm || !COOP.on) return;
    this.closeEmotes();
    var self = this, D0 = CHUD.DEP, objs = [], host = COOP.role === "host";
    var pw = 480, ph = 384, px = (W - pw) / 2, py = 108;
    var add = function (o) { objs.push(o); return o; };
    var button = function (x, y, w, h, opt, fn) {
      var g = add(self.add.graphics().setDepth(D0.modal + 2));
      CHUD.box(g, x, y, w, h, opt);
      if (fn) add(self.add.zone(x + w / 2, y + h / 2, w, h).setDepth(D0.modal + 5).setInteractive({ useHandCursor: true })).on("pointerdown", fn);
    };
    var text = function (x, y, str, size, col, opt) { return add(UI.text(self, x, y, str, size, col, opt).setOrigin(0.5).setDepth(D0.modal + 4)); };
    var back = add(this.add.rectangle(W / 2, 300, W, 600, 0x000000, 0.55).setDepth(D0.modal).setInteractive());
    back.on("pointerdown", function (ptr) { var x = ptr.x - (typeof WIDE !== "undefined" ? WIDE.ox : 0); if (x < px || x > px + pw || ptr.y < py || ptr.y > py + ph) self.closeSwap(); });
    var g = add(this.add.graphics().setDepth(D0.modal + 1));
    CHUD.box(g, px, py, pw, ph, { border: 0xffd866, edge: 0x3b3b6b, fill: 0x14142b, alpha: 0.98 });
    text(W / 2, py + 22, "CHANGE FRIEND", 13, UI.GOLD);
    var mine = CHUD.player(COOP.me) || {};
    COOP.HEROES.forEach(function (id, i) {
      var x = px + 18 + (i % 3) * 150, y = py + 42 + Math.floor(i / 3) * 70, owner = CHUD.ownerOf(id), isMe = mine.hero === id, taken = !!owner && !isMe;
      button(x, y, 144, 62, { border: isMe ? 0xffd866 : (taken ? CHUD.col(owner.slot) : 0xf4e9c8), edge: 0x3b3b6b, fill: isMe ? 0x2a2a52 : 0x1b1b3a, alpha: 1 },
        taken || isMe ? null : function () { self.closeSwap(); try { COOP.api.swap(id); } catch (e) { self.warn("swap", e); } });
      var key = CHUD.faceKey(self, id);
      if (key) {
        var img = add(self.add.image(x + 30, y + 31, key).setDepth(D0.modal + 3));
        img.setScale(46 / Math.max(img.width, img.height)); if (taken) img.setAlpha(0.35);
      }
      text(x + 96, y + (taken ? 22 : 31), CHUD.heroName(id), 8, taken ? "#8a8fb0" : "#ffffff", { raw: true });
      if (taken) { var t = text(x + 96, y + 42, "", 7, CHUD.css(owner.slot), { raw: true }); CHUD.fit(t, owner.name, 80); }
    });
    var dy = py + 270;
    text(W / 2, dy, "DIFFICULTY", 10, UI.GOLD);
    COOP.DIFFS.forEach(function (d, i) {
      var x = px + 18 + i * 112, on = COOP.settings.diff === d;
      button(x, dy + 16, 108, 34, { border: on ? 0xffd866 : 0x6b6f94, edge: 0x3b3b6b, fill: on ? 0x2a2a52 : 0x1b1b3a, alpha: 1 },
        host ? function () { if (COOP.settings.diff === d) return; try { COOP.api.setDifficulty(d); } catch (e) { self.warn("diff", e); } self.closeSwap(); self.openSwap(); } : null);
      text(x + 54, dy + 34, d.toUpperCase(), 8, on ? "#ffd866" : (host ? "#ffffff" : "#6b6f94"));
    });
    if (!host) text(W / 2, dy + 64, "ONLY THE HOST CHANGES THE DIFFICULTY.", 8, "#b9bfda");
    button(px + pw - 46, py + 8, 34, 28, { border: 0xff9b9b, edge: 0x3b3b6b, fill: 0x1b1b3a, alpha: 1 }, function () { self.closeSwap(); });
    text(px + pw - 29, py + 22, "X", 10, "#ffffff", { raw: true });
    this.swap = { objs: objs, scene: null, fn: null };
    var gs = this.gs;                                   // the keyboard underneath waits while this is open
    if (gs && gs.keyStack && typeof UI.pushKeys === "function") {
      this.swap.scene = gs;
      this.swap.fn = UI.pushKeys(gs, function (k) { if (k === "ESC") self.closeSwap(); });
    }
    try { SND.sfx("ok"); } catch (e) { }
  }
  closeSwap() {
    var c = this.swap;
    if (!c) return;
    this.swap = null;
    try { if (c.scene && c.fn && c.scene.keyStack) UI.popKeys(c.scene, c.fn); } catch (e) { }
    c.objs.forEach(function (o) { o.destroy(); });
  }

  drawButton() {
    var g = this.btn.g, x = this.btn.x, y = this.btn.y;
    g.clear();
    CHUD.box(g, x, y, 34, 34, { border: this.emoteOpen ? 0xffd866 : 0xf4e9c8, edge: 0x3b3b6b, fill: this.emoteOpen ? 0x2a2a52 : 0x14142b, alpha: 0.95 });
    g.fillStyle(0xffffff, 1);
    g.fillRect(x + 8, y + 8, 18, 12); g.fillRect(x + 11, y + 20, 4, 3); g.fillRect(x + 11, y + 23, 2, 2);
    g.fillStyle(0x1a1a24, 1);
    g.fillRect(x + 11, y + 13, 2, 2); g.fillRect(x + 16, y + 13, 2, 2); g.fillRect(x + 21, y + 13, 2, 2);
  }

  toggleEmotes() {
    if (this.confirm) return;
    if (this.emoteOpen) this.closeEmotes(); else this.openEmotes();
  }
  openEmotes() {
    this.emoteOpen = true; this.emoteAt = Date.now();
    var x = this.btn.x - 8, y = this.btn.y + 4, h = this.th ? 28 : 26;
    for (var i = this.picks.length - 1; i >= 0; i--) {                 // laid out from the button towards the left
      var p = this.picks[i], w = Math.max(38, Math.ceil(p.t.width) + 16);
      x -= w;
      p.g.clear();
      CHUD.box(p.g, x, y, w, h, { border: 0xf4e9c8, edge: 0x3b3b6b, fill: 0xfff8e0, alpha: 1 });
      p.g.setVisible(true);
      p.t.setPosition(x + w / 2, y + h / 2 + 1).setVisible(true);
      if (p.d) p.d.setPosition(x + 5, y + 4).setVisible(true);
      p.z.setPosition(x + w / 2, y + h / 2).setSize(w + 4, h + 10);
      CHUD.hit(p.z, true);
      x -= 6;
    }
    this.drawButton();
    try { SND.sfx("move"); } catch (e) { }
  }
  closeEmotes() {
    if (!this.emoteOpen) return;
    this.emoteOpen = false;
    this.picks.forEach(function (p) { p.g.setVisible(false); p.t.setVisible(false); if (p.d) p.d.setVisible(false); CHUD.hit(p.z, false); });
    this.drawButton();
  }
  sendEmote(i) {
    this.closeEmotes();
    try { COOP.api.emote(i); } catch (e) { this.warn("emote", e); }
  }
  updateButtons() {
    if (this.emoteOpen && Date.now() - this.emoteAt > 5000) this.closeEmotes();
    CHUD.hit(this.btnZone, !this.confirm);
  }

  onKey(ev) {
    if (!COOP.on || !ev || ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey || CHUD.typing()) return;
    var k = ev.key;
    if (this.confirm) {
      if (k === "y" || k === "Y") this.doLeave();
      else if (k === "n" || k === "N") this.closeConfirm();   // ESC and ENTER go through the key stack pushed in openConfirm
      return;
    }
    // by the key's place on the keyboard, so it also works while typing Thai
    if (ev.code === "KeyH") { if (this.swap || this.mapFree() || (this.gs && this.gs.scene.key === "Arena")) this.toggleSwap(); return; }
    var i = ["KeyZ", "KeyX", "KeyC", "KeyV", "KeyB"].indexOf(ev.code);
    if (i >= 0 && i < COOP.EMOTES.length) this.sendEmote(i);
  }

  // an emote: pulse the chip, and show the bubble
  onEmote(slot, e) {
    var label = COOP.EMOTES[e];
    if (label === undefined || !CHUD.player(slot) || !this.gs) return;
    var c = this.chips[slot];
    if (c) c.pulseT = Date.now();
    if (slot !== COOP.me) { try { SND.sfx("talk"); } catch (x) { } }
    for (var i = this.bubbles.length - 1; i >= 0; i--) {                // one bubble per player
      if (this.bubbles[i].slot === slot) { this.killBubble(this.bubbles[i]); this.bubbles.splice(i, 1); }
    }
    var col = CHUD.col(slot), chipDir = this.mode === "battle" ? "right" : "left";
    var b = { slot: slot, t0: Date.now(), life: 2000, insts: [] };
    if (this.mode === "battle") b.insts.push(this.makeBubble(label, col, "down", "unit"));
    else b.insts.push(this.makeBubble(label, col, "down", "head"));
    b.insts.push(this.makeBubble(label, col, chipDir, "chip"));
    this.bubbles.push(b);
  }

  // a speech bubble drawn around its tip (0,0); dir says where the tip is: "down" = below the box, "left"/"right" = beside it
  makeBubble(label, col, dir, kind) {
    var D0 = CHUD.DEP;
    var t = UI.text(this, 0, 0, label, 12, "#1a1a24").setOrigin(0.5).setDepth(D0.bubble + 1);
    var w = Math.max(34, Math.ceil(t.width) + 16), h = Math.ceil(t.height) + 10;
    var g = this.add.graphics().setDepth(D0.bubble), bx, by, tx, ty, tail;
    if (dir === "down") { bx = -w / 2; by = -(h + 7); tx = 0; ty = -(7 + h / 2); tail = [-5, -7, 5, -7, 0, 0]; }
    else if (dir === "left") { bx = 7; by = -h / 2; tx = 7 + w / 2; ty = 0; tail = [7, -5, 7, 5, 0, 0]; }
    else { bx = -7 - w; by = -h / 2; tx = -7 - w / 2; ty = 0; tail = [-7, -5, -7, 5, 0, 0]; }
    g.fillStyle(col, 1); g.fillRect(bx - 2, by - 2, w + 4, h + 4);
    g.fillTriangle(tail[0], tail[1], tail[2], tail[3], tail[4], tail[5]);
    g.fillStyle(0xfff8e0, 1); g.fillRect(bx, by, w, h);
    return { kind: kind, dir: dir, g: g, t: t, w: w, h: h, tx: tx, ty: ty };
  }
  killBubble(b) { b.insts.forEach(function (n) { n.g.destroy(); n.t.destroy(); }); }

  updateBubbles() {
    var now = Date.now();
    for (var i = this.bubbles.length - 1; i >= 0; i--) {
      var b = this.bubbles[i], age = now - b.t0;
      if (age > b.life || !CHUD.player(b.slot)) { this.killBubble(b); this.bubbles.splice(i, 1); continue; }
      var main = null, self = this;
      b.insts.forEach(function (n) {
        var pos = null;
        if (n.kind === "head") pos = self.headPos(b.slot);
        else if (n.kind === "unit") pos = self.unitPos(b.slot);
        if (pos) {
          pos = { x: pos.x, y: pos.y - (n.kind === "head" ? 20 : 12) };
          pos.x = Math.min(W - n.w / 2 - 4, Math.max(n.w / 2 + 4, pos.x));
          pos.y = Math.max(54 + n.h + 7, Math.min(580, pos.y));
          main = true;
        } else if (n.kind === "chip") {
          var c = self.chips[b.slot];
          if (c && c.lay && (self.mode === "battle" || !main) && self.chipAlpha > 0.1) {
            pos = c.lay === "map" ? { x: c.x + c.w + 2, y: c.y + c.h / 2 } : { x: c.x - 2, y: c.y + c.h / 2 };
          }
        }
        self.placeBubble(n, pos, age, b.life);
      });
    }
  }
  placeBubble(n, pos, age, life) {
    if (!pos) { n.g.setVisible(false); n.t.setVisible(false); return; }
    var s = CHUD.easeBack(age / 180), a = Math.min(1, (life - age) / 300);
    n.g.setVisible(true).setPosition(pos.x, pos.y).setScale(s).setAlpha(a);
    n.t.setVisible(true).setPosition(pos.x + n.tx * s, pos.y + n.ty * s).setScale(s).setAlpha(a);
  }

  /* ============================================================ fight: turn card, timer, name plates, leave */
  buildCard() {
    var D0 = CHUD.DEP, x = 800, y = 6, th = this.th;
    var o = this.card = { x: x, y: y, w: 135, h: 48, bw: 100 };
    o.g = this.add.graphics().setDepth(D0.card);
    o.face = this.textures.exists("pk_face") ? this.add.image(x + 22, y + 24, "pk_face").setDepth(D0.card + 1) : null;
    o.label = UI.text(this, x + 40, y + (th ? 5 : 8), "YOUR TURN!", 8, "#ffd866").setDepth(D0.card + 1);
    o.name = UI.text(this, x + 40, y + (th ? 24 : 20), "", 8, "#ffffff", { raw: true }).setDepth(D0.card + 1);
    o.sub = UI.text(this, x + 40, y + 32, "", 7, "#b9bfda", { raw: true }).setDepth(D0.card + 1);
    o.bar = this.add.graphics().setDepth(D0.card);
    o.num = UI.text(this, x + o.w, y + 52, "", 8, "#ffffff", { raw: true, stroke: "#14142b", strokeThickness: 3 }).setOrigin(1, 0.5).setDepth(D0.card + 1);
    o.objs = [o.g, o.face, o.label, o.name, o.sub, o.bar, o.num].filter(function (z) { return z; });
    this.cardOn = true;
    this.setCardVisible(false);
  }
  setCardVisible(v) {
    if (this.cardOn === v) return;
    this.cardOn = v;
    this.card.objs.forEach(function (z) { z.setVisible(v); });
    if (!v) { this.cardKey = ""; this.barW = -1; this.barSig = ""; this.secsShown = -1; this.card.bar.clear(); this.card.num.setText(""); }
  }
  paintCard(st, hero, p) {
    var o = this.card, mine = !!hero && !!p && p.slot === COOP.me;
    var border = 0xff6a6a, fill = 0x2b1018, label = "ENEMY TURN", lcol = "#ff9b9b", name = String(st.name || st.id || "").toUpperCase(), ncol = "#ffffff", sub = "";
    var face = CHUD.faceKey(this, st.id);
    if (hero) {
      var fname = CHUD.heroName(hero.id);
      if (!p) { border = 0x5d6280; fill = 0x14142b; label = "WAITING FOR"; lcol = "#b9bfda"; name = fname; }
      else if (mine) { border = 0xffd866; fill = 0x3a3010; label = "YOUR TURN!"; lcol = "#ffd866"; name = fname; }
      else if (p.away) { border = 0x5d6280; fill = 0x14142b; label = "OFFLINE"; lcol = "#f5a742"; name = p.name; ncol = "#7f86a8"; sub = fname; }
      else { border = CHUD.col(p.slot); fill = 0x14142b; label = "WAITING FOR"; lcol = "#b9bfda"; name = p.name; ncol = CHUD.css(p.slot); sub = fname; }
    }
    o.g.clear();
    CHUD.box(o.g, o.x, o.y, o.w, o.h, { border: border, edge: 0x1b1b3a, fill: fill, alpha: 0.96 });
    o.label.setText(label); o.label.setColor(lcol); o.label.setAlpha(1);
    o.name.setColor(ncol); CHUD.fit(o.name, name, o.w - 40 - 6);
    o.sub.setText(this.th ? "" : sub); if (!this.th) CHUD.fit(o.sub, sub, o.w - 40 - 6);
    if (o.face) {
      if (face) { o.face.setTexture(face); var m = Math.max(o.face.width, o.face.height) || 16; o.face.setScale(Math.max(1, Math.round(24 / m * 2) / 2)).setVisible(true); }
      else o.face.setVisible(false);
    }
    this.cardMine = mine;
    if (mine) { try { SND.sfx("ok"); } catch (e) { } }
  }

  buildLeave() {
    var self = this, D0 = CHUD.DEP;
    var t = UI.text(this, 0, 0, "LEAVE ROOM", 7, "#ffd0d0").setOrigin(0.5).setDepth(D0.leave + 1);
    var w = Math.ceil(t.width) + 16, h = this.th ? 22 : 18, x = W - 8 - w, y = 34;
    var g = this.add.graphics().setDepth(D0.leave);
    CHUD.box(g, x, y, w, h, { border: 0xff9b9b, edge: 0x3b3b6b, fill: 0x2a1018, alpha: 0.95 });
    t.setPosition(x + w / 2, y + h / 2 + 1);
    var z = this.add.zone(x + w / 2, y + h / 2, w + 8, h + 10).setDepth(D0.leave + 2).setInteractive({ useHandCursor: true });
    z.on("pointerdown", function () { self.openConfirm(); });
    this.leave = { g: g, t: t, z: z, on: true };
    this.showLeave(false);
  }
  showLeave(v) {
    var l = this.leave;
    if (!l) return;
    if (l.on !== v) { l.on = v; l.g.setVisible(v); l.t.setVisible(v); }
    CHUD.hit(l.z, v && !this.confirm);
  }

  openConfirm() {
    if (this.confirm || !COOP.on) return;
    this.closeSwap();
    this.closeEmotes();
    var self = this, D0 = CHUD.DEP, objs = [], host = COOP.role === "host";
    var pw = 440, ph = this.th ? 196 : 176, px = (W - pw) / 2, py = 190;
    var back = this.add.rectangle(W / 2, 300, W, 600, 0x000000, 0.62).setDepth(D0.modal).setInteractive();
    objs.push(back);
    var g = this.add.graphics().setDepth(D0.modal + 1);
    CHUD.box(g, px, py, pw, ph, { border: 0xff9b9b, edge: 0x3b3b6b, fill: 0x14142b, alpha: 0.98 });
    objs.push(g);
    objs.push(UI.text(this, W / 2, py + 22, "LEAVE THE ROOM?", 14, UI.GOLD).setOrigin(0.5, 0).setDepth(D0.modal + 2));
    objs.push(UI.text(this, W / 2, py + (this.th ? 62 : 58), host ? "THE ROOM IS CLOSED FOR EVERYBODY." : "THE OTHERS CARRY ON WITHOUT YOU.", 9, "#ffffff",
      { align: "center", wordWrap: { width: pw - 40 } }).setOrigin(0.5, 0).setDepth(D0.modal + 2));
    var by = py + ph - 56;
    [["YES", W / 2 - 128, 0x7be08a, function () { self.doLeave(); }], ["NO", W / 2 + 18, 0x9aa0b5, function () { self.closeConfirm(); }]].forEach(function (b) {
      var bg = self.add.graphics().setDepth(D0.modal + 2);
      CHUD.box(bg, b[1], by, 110, 38, { border: b[2], edge: 0x3b3b6b, fill: 0x1b1b3a, alpha: 1 });
      objs.push(bg);
      objs.push(UI.text(self, b[1] + 55, by + 20, b[0], 12, "#ffffff").setOrigin(0.5).setDepth(D0.modal + 3));
      var z = self.add.zone(b[1] + 55, by + 19, 118, 46).setDepth(D0.modal + 4).setInteractive({ useHandCursor: true });
      z.on("pointerdown", b[3]);
      objs.push(z);
    });
    this.confirm = { objs: objs, scene: null, fn: null };
    // keyboard keys reach every scene (only taps are "top only"): take them away from the fight underneath the usual way
    var bs = this.bs;
    if (bs && bs.keyStack && typeof UI.pushKeys === "function") {
      this.confirm.scene = bs;
      this.confirm.fn = UI.pushKeys(bs, function (k) {
        if (k === "ENTER" || k === "SPACE") self.doLeave();
        else if (k === "ESC") self.closeConfirm();
      });
    }
    try { SND.sfx("ok"); } catch (e) { }
  }
  closeConfirm() {
    var c = this.confirm;
    if (!c) return;
    this.confirm = null;
    try { if (c.scene && c.fn && c.scene.keyStack) UI.popKeys(c.scene, c.fn); } catch (e) { }
    c.objs.forEach(function (o) { o.destroy(); });
    try { SND.sfx("back"); } catch (e) { }
  }
  doLeave() {
    this.closeConfirm();
    try { COOP.api.quit(); } catch (e) { this.warn("quit", e); }          // this scene is stopped from here on
  }

  updateBattle() {
    var bs = this.bs;
    this.showLeave(!!bs);
    if (!bs) {
      this.setCardVisible(false);
      this.hidePlates(null);
      return;
    }
    if (this.hintFor !== bs) {                                            // "ESC / P: MENU" is a lie in a room (the menu is off)
      this.hintFor = bs;
      try { if (bs.pauseHint) bs.pauseHint.setVisible(false); } catch (e) { }
    }
    this.updatePlates();
    this.updateTurn();
  }

  hidePlates(keep) {
    var self = this;
    Object.keys(this.plates).forEach(function (id) {
      if (keep && keep[id]) return;
      if (self.plates[id].t.visible) self.plates[id].t.setVisible(false);
    });
  }
  updatePlates() {
    var bs = this.bs, seen = {};
    if (bs.ended || (bs.keyStack && bs.keyStack.length > 1)) { this.hidePlates(null); return; }     // the bill, the bag and the like are on top of the board
    for (var i = 0; i < bs.heroes.length; i++) {
      var h = bs.heroes[i], p = CHUD.ownerOf(h.id), u = h.unit;
      if (!p || !u || u.gone) continue;
      seen[h.id] = true;
      var pl = this.plates[h.id];
      if (!pl) pl = this.plates[h.id] = { key: "", t: UI.text(this, 0, 0, "", 7, "#ffffff", { raw: true, stroke: "#14142b", strokeThickness: 3 }).setOrigin(0.5, 0).setDepth(CHUD.DEP.plate) };
      var key = p.slot + "|" + p.name + "|" + (p.away ? 1 : 0);
      if (pl.key !== key) { pl.key = key; pl.t.setColor(p.away ? "#7f86a8" : CHUD.css(p.slot)); CHUD.fit(pl.t, p.name, 66); }
      var pos = this.toHud(bs, u.x, u.y + 9);
      pl.t.setPosition(pos.x, Math.min(pos.y, 441)).setAlpha((p.away ? 0.55 : 1) * (h.alive === false ? 0.5 : 1)).setVisible(true);
    }
    this.hidePlates(seen);
  }

  updateTurn() {
    var bs = this.bs, o = this.card;
    var st = bs.ended ? null : bs.arrowFor;                              // whoever the gold arrow is over
    if (!st) { this.setCardVisible(false); return; }
    var hero = bs.heroes.indexOf(st) >= 0 ? st : null, p = hero ? CHUD.ownerOf(hero.id) : null;
    if (!hero && typeof bs.isFriend === "function" && bs.isFriend(st)) { this.setCardVisible(false); return; }   // First's dog LEK is not an enemy
    var key = hero ? "h|" + hero.id + "|" + (p ? p.slot + "|" + p.name + "|" + (p.away ? 1 : 0) : "-") : "e|" + st.id;
    if (key !== this.cardKey) { this.cardKey = key; this.paintCard(st, hero, p); }
    this.setCardVisible(true);
    if (this.cardMine) o.label.setAlpha(0.7 + 0.3 * Math.sin(this.now / 160));
    // the turn timer: a bar and the seconds left (only when the host switched the timer on)
    var t = COOP.turn, now = this.now;
    var timed = !!t && !t.done && !!hero && t.hero === hero.id && t.ends > now - 1500;
    if (!timed) {
      if (this.barW !== -1) { this.barW = -1; this.barSig = ""; this.secsShown = -1; o.bar.clear(); o.num.setText(""); }
      return;
    }
    var left = Math.max(0, t.ends - now), total = Math.max(1000, t.ends - t.start);
    var secs = Math.ceil(left / 1000), low = secs <= 5;
    var w = Math.round(Math.min(1, left / total) * o.bw), flash = low && Math.floor(now / 250) % 2 === 0;
    var sig = w + "|" + (low ? (flash ? 2 : 1) : 0) + "|" + (secs <= 10 ? 1 : 0);
    if (sig !== this.barSig) {
      this.barSig = sig; this.barW = w;
      o.bar.clear();
      o.bar.fillStyle(0x000000, 0.45); o.bar.fillRect(o.x - 1, o.y + 48, o.bw + 2, 8);
      o.bar.fillStyle(0x3b3b6b, 1); o.bar.fillRect(o.x, o.y + 49, o.bw, 6);
      o.bar.fillStyle(low ? (flash ? 0xff6a6a : 0xe5484d) : (secs <= 10 ? 0xf5c542 : 0x4cd964), 1);
      o.bar.fillRect(o.x, o.y + 49, w, 6);
    }
    if (secs !== this.secsShown) {
      this.secsShown = secs;
      o.num.setText(String(secs)); o.num.setColor(low ? "#ff8a80" : "#ffffff");
      if (low && secs > 0 && this.cardMine && secs !== this.tickAt) { this.tickAt = secs; try { SND.sfx("tick"); } catch (e) { } }
    }
  }

  /* ============================================================ the results of a fight */
  scheduleResult(d) {
    if (this.resultTimer) { this.resultTimer.remove(false); this.resultTimer = null; }
    var self = this;
    this.resultTimer = this.time.delayedCall(900, function () {          // after the VICTORY! / DEFEATED... banner has landed
      self.resultTimer = null;
      self.sub("result", function () { self.showResult(d); });
    });
  }

  showResult(d) {
    if (this.dead || !COOP.on) return;
    this.closeResult(true);
    var rows = (d.rows || []).slice().sort(function (a, b) { return ((b.dmg || 0) - (a.dmg || 0)) || (a.slot - b.slot); }).slice(0, 5);
    if (!rows.length) return;
    var th = this.th, D0 = CHUD.DEP, objs = [], self = this;
    var pw = 296, rowH = th ? 40 : 34, top = 14 + (th ? 22 : 18) + 8 + (th ? 20 : 14) + 6;
    var ph = top + rows.length * rowH + (th ? 34 : 28);
    var px = W - 8 - pw, py = 166;
    var maxDmg = 1; rows.forEach(function (r) { maxDmg = Math.max(maxDmg, r.dmg || 0); });
    var add = function (o, dep) { o.setDepth(D0.result + (dep || 1)); objs.push(o); return o; };
    var g = add(this.add.graphics(), 0);
    CHUD.box(g, px, py, pw, ph, { border: d.win ? 0xffd866 : 0x9aa0b5, edge: 0x3b3b6b, fill: 0x14142b, alpha: 0.97 });
    add(UI.text(this, px + 14, py + 12, "TEAM RESULTS", 9, UI.GOLD));
    add(UI.text(this, px + pw - 12, py + 12, d.win ? "VICTORY!" : "DEFEATED...", 8, d.win ? "#7be08a" : "#9aa0b5").setOrigin(1, 0));
    var hy = py + 12 + (th ? 22 : 18) + 4;
    add(UI.text(this, px + 218, hy, "DAMAGE", 7, "#b9bfda").setOrigin(1, 0));
    add(UI.text(this, px + 286, hy, "TAKEN", 7, "#b9bfda").setOrigin(1, 0));
    rows.forEach(function (r, i) {
      var ry = py + top + i * rowH, cy = ry + rowH / 2, css = CHUD.css(r.slot);
      var key = CHUD.faceKey(self, r.hero);
      if (key) {
        var f = add(self.add.image(px + 24, cy, key));
        var m = Math.max(f.width, f.height) || 16;
        f.setScale(Math.max(1, Math.round(24 / m * 2) / 2));
      }
      var nm = add(UI.text(self, px + 42, ry + (th ? 2 : 4), "", 8, css, { raw: true }));
      CHUD.fit(nm, r.name, 100);
      if (r.slot === d.mvp) {
        CHUD.crown(g, px + 20, ry - 1);
        add(UI.text(self, px + 42 + nm.width + 6, ry + (th ? 2 : 4), "MVP", 8, "#ffd866", { raw: true }));
      }
      var by = ry + (th ? 22 : 18);
      g.fillStyle(0x3b3b6b, 1); g.fillRect(px + 42, by, 130, 8);
      g.fillStyle(CHUD.col(r.slot), 1); g.fillRect(px + 42, by, Math.round(130 * (r.dmg || 0) / maxDmg), 8);
      add(UI.text(self, px + 218, cy, String(r.dmg || 0), 9, "#ffd866", { raw: true }).setOrigin(1, 0.5));
      add(UI.text(self, px + 286, cy, "-" + (r.taken || 0), 9, "#ff8a80", { raw: true }).setOrigin(1, 0.5));
    });
    add(UI.text(this, px + pw / 2, py + ph - (th ? 26 : 20), TOUCH.on ? "TAP TO CLOSE" : "CLICK TO CLOSE", 7, "#b9bfda").setOrigin(0.5, 0));
    var z = add(this.add.zone(px + pw / 2, py + ph / 2, pw, ph).setInteractive({ useHandCursor: true }), 2);
    z.on("pointerdown", function () { if (self.result && !self.result.out) self.result.out = Date.now(); });
    objs.forEach(function (o) { if (o !== z) o.setAlpha(0); });
    this.result = { objs: objs, t0: Date.now(), out: 0, z: z, a: 0 };
    try { SND.sfx(d.win ? "save" : "back"); } catch (e) { }
  }

  updateResult() {
    var r = this.result;
    if (!r) return;
    var now = Date.now(), age = now - r.t0;
    if (!r.out && age > 9000) r.out = now;
    var a = Math.min(1, age / 250);
    if (r.out) a = Math.min(a, 1 - (now - r.out) / 500);
    if (r.out && a <= 0) { this.closeResult(true); return; }
    if (Math.abs(a - r.a) > 0.004) {
      r.a = a;
      r.objs.forEach(function (o) { if (o !== r.z) o.setAlpha(a); });
    }
  }
  closeResult(now) {
    if (this.resultTimer && now) { this.resultTimer.remove(false); this.resultTimer = null; }
    if (!this.result) return;
    this.result.objs.forEach(function (o) { o.destroy(); });
    this.result = null;
  }
}
