// ui.js - shared pixel-style UI pieces used by every scene.

const UI = {};
UI.FONT = LANG.th ? LANG.FONT : '"Press Start 2P", "Chakra Petch", monospace';
UI.GOLD = "#ffd866";
UI.DIM = "#b9bfda";

// The Thai pixel font (Unifont) is drawn on a 16px grid: 16px and 32px are razor sharp, anything between is soft.
UI.size = function (s) {
  if (!LANG.th) return s;
  return s <= 14 ? 16 : (s <= 22 ? 24 : 32);
};

// Pixel-font text. extra.raw = true shows the words as they are (never translated).
UI.text = function (scene, x, y, str, size, color, extra) {
  var opt = Object.assign({
    fontFamily: UI.FONT,
    fontSize: UI.size(size || 12) + "px",
    color: color || "#ffffff",
    resolution: GFX.p.textRes
  }, extra || {});
  var raw = opt.raw;
  delete opt.raw;
  if (LANG.th) {
    opt.testString = "\u0e1b\u0e39\u0e49\u0e1f\u0e37\u0e49|\u00c9qgy";      // room for the marks above and below
    if (opt.lineSpacing) opt.lineSpacing = Math.max(0, opt.lineSpacing - 5);
    if (opt.wordWrap) opt.wordWrap = Object.assign({ callback: LANG.wrap }, opt.wordWrap);
    if (!opt.padding) opt.padding = { x: 0, y: 1 };
  }
  LANG.skip = !!raw;
  var t = scene.add.text(x, y, str, opt);
  LANG.skip = false;
  if (raw) t.raw = true;
  return t;
};

// Bordered panel with a drop shadow.
UI.panel = function (scene, x, y, w, h, opt) {
  opt = opt || {};
  var g = scene.add.graphics();
  g.fillStyle(0x000000, 0.4);
  g.fillRect(x + 4, y + 4, w, h);
  g.fillStyle(opt.border || 0xf4e9c8, 1);
  g.fillRect(x, y, w, h);
  g.fillStyle(opt.edge || 0x3b3b6b, 1);
  g.fillRect(x + 3, y + 3, w - 6, h - 6);
  g.fillStyle(opt.fill || 0x14142b, opt.alpha === undefined ? 0.96 : opt.alpha);
  g.fillRect(x + 5, y + 5, w - 10, h - 10);
  return g;
};

// ---- Keyboard: one handler stack per scene. The top handler gets every key. ----
UI.initKeys = function (scene) {
  scene.keyStack = [];
  scene.input.keyboard.addCapture("SPACE,UP,DOWN,LEFT,RIGHT,TAB");
  ["ENTER", "SPACE", "UP", "DOWN", "LEFT", "RIGHT", "ESC", "TAB", "P", "W", "A", "S", "D", "K", "F", "M", "V", "Q", "E"].forEach(function (name) {
    scene.input.keyboard.on("keydown-" + name, function (ev) {
      if (ev && ev.repeat) return;
      var s = scene.keyStack;
      if (s.length) s[s.length - 1](name, ev);
    });
  });
};
UI.pushKeys = function (scene, fn) { scene.keyStack.push(fn); return fn; };
UI.popKeys = function (scene, fn) {
  var i = scene.keyStack.indexOf(fn);
  if (i >= 0) scene.keyStack.splice(i, 1);
};

// Fade out, then start another scene.
UI.go = function (scene, key, data) {
  var cam = scene.cameras.main;
  SND.sfx("door");
  scene.keyStack = [function () {}];
  scene.leaving = true;          // on the way out (MapScene must not rebuild itself now, see scene-mapbase.js)
  cam.fadeOut(280, 0, 0, 0);
  cam.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, function () {
    scene.scene.start(key, data || {});
  });
};

// ---- Typewriter text. ctl.skip() finishes the line at once. ----
UI.typewrite = function (scene, obj, str, opt) {
  opt = opt || {};
  var i = 0;
  var ev = null;
  var ctl = { done: false };
  if (LANG.th) {
    str = LANG.tr(str);
    if (obj.style.wordWrapWidth) {
      obj.style.syncFont(obj.canvas, obj.context);
      str = LANG.wrap(str, obj);
    }
  }
  function show(s) {             // already in the right language: do not translate the pieces
    LANG.skip = true;
    obj.setText(s);
    LANG.skip = false;
  }
  function finish() {
    if (ctl.done) return;
    ctl.done = true;
    if (ev) ev.remove(false);
    show(str);
    if (opt.onDone) opt.onDone();
  }
  ctl.skip = finish;
  ctl.cancel = function () { ctl.done = true; if (ev) ev.remove(false); };
  show("");
  if (!str.length) { finish(); return ctl; }
  var delay = (opt.speed || 24) / (opt.getSpeed ? opt.getSpeed() : 1);
  ev = scene.time.addEvent({
    delay: delay,
    loop: true,
    callback: function () {
      i++;
      if (i % 3 === 1 && str.charAt(i) !== " ") SND.sfx("talk");
      if (i >= str.length) finish(); else show(str.slice(0, i));
    }
  });
  return ctl;
};

// ---- HP bar: colour changes with health, with a pale "damage trail". ----
UI.HpBar = function (scene, x, y, w, h, max, hp) {
  this.scene = scene;
  this.x = x; this.y = y; this.w = w; this.h = h;
  this.max = max;
  this.v = { cur: hp, trail: hp };
  this.g = scene.add.graphics();
  this.draw();
};
UI.HpBar.prototype.draw = function () {
  var g = this.g;
  var r = Math.max(0, this.v.cur) / this.max;
  var t = Math.max(0, this.v.trail) / this.max;
  g.clear();
  g.fillStyle(0x1a1a24, 1);
  g.fillRect(this.x - 2, this.y - 2, this.w + 4, this.h + 4);
  g.fillStyle(0x4a4a5e, 1);
  g.fillRect(this.x, this.y, this.w, this.h);
  g.fillStyle(0xffe08a, 1);
  g.fillRect(this.x, this.y, Math.round(this.w * t), this.h);
  g.fillStyle(r > 0.5 ? 0x4cd964 : (r > 0.25 ? 0xf5c542 : 0xe5484d), 1);
  g.fillRect(this.x, this.y, Math.round(this.w * r), this.h);
};
UI.HpBar.prototype.set = function (hp, instant) {
  var self = this;
  this.scene.tweens.killTweensOf(this.v);
  if (instant) {
    this.v.cur = hp; this.v.trail = hp; this.draw();
    return;
  }
  this.scene.tweens.add({ targets: this.v, cur: hp, duration: 250, onUpdate: function () { self.draw(); } });
  this.scene.tweens.add({ targets: this.v, trail: hp, duration: 450, delay: 350, onUpdate: function () { self.draw(); } });
};
UI.HpBar.prototype.setDepth = function (d) { this.g.setDepth(d); return this; };
// follow a character that walks
UI.HpBar.prototype.moveTo = function (x, y) { this.x = x; this.y = y; this.draw(); };
UI.HpBar.prototype.destroy = function () { this.g.destroy(); };

// ---- Vertical menu with keyboard and mouse support. ----
// items: [{ label, disabled }]   opt: { size, lineH, depth, onChoose(i,item), onMove(i,item) }
UI.Menu = function (scene, x, y, items, opt) {
  this.scene = scene;
  this.items = items;
  this.opt = opt || {};
  this.sel = this.opt.sel || 0;
  this.armed = -1;
  this.texts = [];
  var self = this;
  items.forEach(function (it, i) {
    var t = UI.text(scene, x, y + i * (self.opt.lineH || 28), "", self.opt.size || 14, "#ffffff", it.raw ? { raw: true } : null);
    if (self.opt.depth) t.setDepth(self.opt.depth);
    if (self.opt.fixed) t.setScrollFactor(0);
    t.on("pointerover", function () { self.set(i); });
    t.on("pointerdown", function () { self.tap(i); });
    self.texts.push(t);
  });
  this.refresh();
  // hitW: the whole row can be tapped, not just the letters
  this.texts.forEach(function (t) {
    if (!self.opt.hitW) { t.setInteractive({ useHandCursor: true }); return; }
    var h = self.opt.lineH || 28;
    t.setInteractive({ hitArea: new Phaser.Geom.Rectangle(0, (t.height - h) / 2, self.opt.hitW, h),
                       hitAreaCallback: Phaser.Geom.Rectangle.Contains, useHandCursor: true });
  });
};
// A click or a tap. confirm(i) true: on a phone that row needs a second tap, so a slip does nothing.
UI.Menu.prototype.tap = function (i) {
  if (TOUCH.on && this.opt.confirm && this.opt.confirm(i) && this.armed !== i) {
    this.armed = i;
    this.set(i);
    return;
  }
  this.armed = -1;
  this.set(i);
  this.choose();
};
UI.Menu.prototype.refresh = function () {
  var self = this;
  this.items.forEach(function (it, i) {
    var t = self.texts[i];
    t.setText((i === self.sel ? "> " : "  ") + it.label);
    t.setColor(it.disabled ? "#5d6280" : (i === self.sel ? UI.GOLD : "#ffffff"));
  });
};
UI.Menu.prototype.set = function (i) {
  if (i === this.sel) return;
  this.sel = i;
  this.refresh();
  SND.sfx("move");
  if (this.opt.onMove) this.opt.onMove(i, this.items[i]);
};
UI.Menu.prototype.move = function (d) {
  this.armed = -1;
  var n = this.items.length;
  this.set((this.sel + d + n) % n);
};
UI.Menu.prototype.choose = function () {
  var item = this.items[this.sel];
  SND.sfx(item && item.disabled ? "error" : "ok");
  if (this.opt.onChoose) this.opt.onChoose(this.sel, this.items[this.sel]);
};
UI.Menu.prototype.destroy = function () {
  this.texts.forEach(function (t) { t.destroy(); });
  this.texts = [];
};

// ---- Floating number / word that drifts up and fades. ----
UI.float = function (scene, x, y, str, color, size) {
  var t = UI.text(scene, x, y, str, size || 16, color || "#ffffff", { stroke: "#1a1a24", strokeThickness: 5 })
    .setOrigin(0.5).setDepth(5000);
  scene.tweens.add({
    targets: t, y: y - 46, duration: 800, ease: "Sine.easeOut",
    onComplete: function () { t.destroy(); }
  });
  scene.tweens.add({ targets: t, alpha: 0, duration: 350, delay: 500 });
  return t;
};

UI.fmtTime = function (ms) {
  var m = Math.floor((ms || 0) / 60000);
  var h = Math.floor(m / 60);
  return h > 0 ? h + "H " + String(m % 60).padStart(2, "0") + "M" : m + "M";
};
UI.fmtDate = function (t) {
  try {
    return new Date(t).toLocaleString(LANG.th ? "th-TH" : [], { dateStyle: "short", timeStyle: "short" });
  } catch (e) {
    return "";
  }
};

// Two columns (key, what it does) that stay lined up in any font.
UI.columns = function (scene, x, y, rows, gap, size, spacing) {
  var left = UI.text(scene, x, y, rows.map(function (r) { return r[0]; }).join("\n"), size, "#ffffff", { lineSpacing: spacing });
  var right = UI.text(scene, x + gap, y, rows.map(function (r) { return r[1]; }).join("\n"), size, "#ffffff", { lineSpacing: spacing });
  return [left, right];
};

// The choices on the SETTINGS screen. full = also difficulty, language and the voice studio (not during a fight).
// beforeLeaving() is called before the page reloads or moves to the voice studio.
UI.settingsItems = function (full, beforeLeaving) {
  var s = SETTINGS.data;
  var items = [];
  if (full) items.push({ id: "difficulty", label: "DIFFICULTY: " + (s.difficulty || "normal").toUpperCase() });
  if (full) items.push({ id: "lang", label: s.lang === "th" ? "LANGUAGE: \u0e44\u0e17\u0e22" : "LANGUAGE / \u0e20\u0e32\u0e29\u0e32: ENGLISH" });
  items.push({ id: "music", label: "MUSIC: " + ["OFF", "QUIET", "ON"][s.music] });
  items.push({ id: "sfx", label: "SOUND EFFECTS: " + (s.sfx ? "ON" : "OFF") });
  items.push({ id: "voice", label: "FRIEND VOICES: " + (s.voice ? "ON" : "OFF") });
  items.push({ id: "gfx", label: "GRAPHICS: " + GFX.NAMES[GFX.q] + (GFX.auto ? " (AUTO)" : "") });
  if (full) items.push({ id: "studio", label: "RECORD FRIEND VOICES..." });
  items.forEach(function (it) { it.act = function () { UI.changeSetting(it.id, beforeLeaving); }; });
  return items;
};

UI.changeSetting = function (id, beforeLeaving) {
  var s = SETTINGS.data;
  if (id === "difficulty") {
    SETTINGS.set("difficulty", { easy: "normal", normal: "hard", hard: "impossible", impossible: "easy" }[s.difficulty] || "normal");
    SND.sfx("ok");
  } else if (id === "lang") {
    if (beforeLeaving && beforeLeaving() === false) return;
    SETTINGS.set("lang", s.lang === "th" ? "en" : "th");
    window.location.reload();
  } else if (id === "studio") {
    if (beforeLeaving && beforeLeaving() === false) return;
    window.location.href = "voices.html";
  } else if (id === "music") {
    SETTINGS.set("music", (s.music + 2) % 3);          // on -> quiet -> off -> on
    SND.setVolume();
  } else if (id === "sfx") {
    SETTINGS.set("sfx", !s.sfx);
    SND.sfx("ok");
  } else if (id === "gfx") {
    GFX.next();                                        // the screen is built again to show it (see gfx.js)
    SND.sfx("ok");
  } else if (id === "voice") {
    SETTINGS.set("voice", !s.voice);
    if (!s.voice) VOICE.stop();
  }
};

// Wrap a hero id like "pk" into a nice display of its name.
UI.heroName = function (id) { return D.heroes[id] ? D.heroes[id].name : id; };
