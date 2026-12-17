// battle-fury.js - Manggon's RAGE bar in a fight: a real bar like a health bar, but standing upright beside him.
// It fills from the bottom as he takes and deals damage, has a mark where each skill becomes possible
// (Golden Body 10, Push 12), changes from orange to red as it fills, and glows gold when it is full.
// The numbers (bar size, costs, how fast it fills) live in data.js (D.battle.furyMax, furyDealt, furyTaken and the skill "cost").

UI.FuryBar = function (scene, x, y, w, h, max, v, marks) {
  this.scene = scene;
  this.x = x; this.y = y; this.w = w; this.h = h;       // x, y: the bottom left corner of the bar
  this.max = max; this.marks = marks || [];
  this.v = { cur: v, trail: v };
  this.g = scene.add.graphics();
  this.glow = scene.add.image(0, 0, "vw_glow").setBlendMode(Phaser.BlendModes.ADD).setTint(0xffc040).setAlpha(0);
  this.title = UI.text(scene, 0, 0, "RAGE", 7, "#ffb870", { stroke: "#1a1a24", strokeThickness: 3 }).setOrigin(0.5, 1);
  this.num = UI.text(scene, 0, 0, String(v), 8, "#ffffff", { stroke: "#1a1a24", strokeThickness: 3 }).setOrigin(0.5, 0);
  this.pulse = scene.tweens.add({ targets: this.glow, scale: { from: 0.7, to: 1.0 }, duration: 520, yoyo: true, repeat: -1 });
  this.draw();
};
UI.FuryBar.prototype.draw = function () {
  var g = this.g, x = this.x, y = this.y, w = this.w, h = this.h;
  var r = Math.max(0, Math.min(1, this.v.cur / this.max)), t = Math.max(0, Math.min(1, this.v.trail / this.max));
  var full = this.v.cur >= this.max;
  g.clear();
  g.fillStyle(0x1a1a24, 1); g.fillRect(x - 2, y - h - 2, w + 4, h + 4);
  g.fillStyle(0x4a4a5e, 1); g.fillRect(x, y - h, w, h);
  g.fillStyle(0xffe08a, 1); g.fillRect(x, y - Math.round(h * t), w, Math.round(h * t));              // the pale trail
  var col = CVIEW.mix(0xffa23c, 0xe5262c, r);
  g.fillStyle(col, 1); g.fillRect(x, y - Math.round(h * r), w, Math.round(h * r));
  g.fillStyle(0xffffff, 0.35); g.fillRect(x + 1, y - Math.round(h * r), 2, Math.round(h * r));     // shine down the left edge
  var self = this;
  this.marks.forEach(function (m) {                                                                // where a skill becomes possible
    var yy = y - Math.round(h * m / self.max), on = self.v.cur >= m;
    g.fillStyle(on ? 0xfff27a : 0xd7dce2, on ? 1 : 0.8); g.fillRect(x - 3, yy - 1, w + 6, 2);
  });
  if (full) { g.lineStyle(2, 0xffd866, 1); g.strokeRect(x - 1, y - h - 1, w + 2, h + 2); }
  this.glow.setPosition(x + w / 2, y - h / 2).setScale(this.glow.scale, this.glow.scale).setAlpha(full ? 0.5 : 0);
  this.title.setPosition(x + w / 2, y - h - 4);
  this.num.setPosition(x + w / 2, y + 3).setText(String(Math.round(this.v.cur)));
};
UI.FuryBar.prototype.set = function (v, instant) {
  var self = this;
  this.scene.tweens.killTweensOf(this.v);
  if (instant) { this.v.cur = v; this.v.trail = v; this.draw(); return; }
  this.scene.tweens.add({ targets: this.v, cur: v, duration: 250, onUpdate: function () { self.draw(); } });
  this.scene.tweens.add({ targets: this.v, trail: v, duration: 450, delay: 350, onUpdate: function () { self.draw(); } });
};
UI.FuryBar.prototype.setDepth = function (d) { this.g.setDepth(d); this.glow.setDepth(d - 0.1); this.title.setDepth(d + 0.1); this.num.setDepth(d + 0.1); return this; };
UI.FuryBar.prototype.moveTo = function (x, y) { this.x = x; this.y = y; this.draw(); };
UI.FuryBar.prototype.setVisible = function (on) { this.g.setVisible(on); this.title.setVisible(on); this.num.setVisible(on); if (!on) this.glow.setAlpha(0); else this.draw(); };
UI.FuryBar.prototype.destroy = function () { this.pulse.stop(); this.g.destroy(); this.glow.destroy(); this.title.destroy(); this.num.destroy(); };

(function () {
  var proto = BattleScene.prototype;

  // where the bar stands: just right of the character, as tall as the character
  var place = function (u) {
    var half = u.img.displayWidth / 2;
    return { x: u.x + Math.max(26, half) + 6, y: u.y - 2, h: Math.max(44, Math.min(96, u.h)) };
  };

  var makeUnitOld = proto.makeUnit;
  proto.makeUnit = function (state, key, scale) {
    var u = makeUnitOld.call(this, state, key, scale);
    if (state.maxFury && !state.foe) {
      var p = place(u), marks = state.skills.filter(function (s) { return s.cost; }).map(function (s) { return s.cost; });
      u.fbar = new UI.FuryBar(this, p.x, p.y, 11, p.h, state.maxFury, state.fury, marks);
      u.fbar.setDepth(20 + state.r * 10 + 2);
    }
    return u;
  };

  var setUnitPosOld = proto.setUnitPos;
  proto.setUnitPos = function (u, x, y) {
    setUnitPosOld.call(this, u, x, y);
    if (u.fbar) { var p = place(u); u.fbar.moveTo(p.x, p.y); u.fbar.setDepth(20 + u.state.r * 10 + 2); }
  };

  var refreshOld = proto.refreshBars;
  proto.refreshBars = function () {
    refreshOld.call(this);
    this.heroes.forEach(function (h) {
      var b = h.unit && h.unit.fbar;
      if (!b) return;
      b.setVisible(h.alive);
      b.set(h.fury);
    });
  };

  // the bar moves the moment RAGE is gained, not only when the turn ends
  var addFuryOld = proto.addFury;
  proto.addFury = function (h, n) {
    addFuryOld.call(this, h, n);
    if (h.unit && h.unit.fbar) h.unit.fbar.set(h.fury);
  };
})();

// ---- Manggon's GOLDEN BODY look: gold skin, glowing emerald eyes and a gold aura with rising sparkles ----
(function () {
  var proto = BattleScene.prototype;
  var ADD = Phaser.BlendModes.ADD;

  function startGold(s, h) {
    var u = h.unit;
    if (!u || u.goldFx) return;
    var fx = u.goldFx = { aura: [], eyes: s.add.graphics(), spark: [], t: 0 };
    fx.aura.push(s.add.image(u.x, u.y, "vw_glow").setBlendMode(ADD).setTint(0xffc83a).setAlpha(0));
    fx.aura.push(s.add.image(u.x, u.y, "vw_glow").setBlendMode(ADD).setTint(0xfff0a0).setAlpha(0));
    fx.eyeGlow = [0, 1].map(function () { return s.add.image(u.x, u.y, "vw_glow").setBlendMode(ADD).setTint(0x2bff9a).setAlpha(0); });
    u.img.setTint(0xffe27a);
    fx.skin = s.add.image(u.x, u.y, u.img.texture.key).setOrigin(0.5, 1).setBlendMode(ADD).setTint(0xff9a10).setAlpha(0.55);     // a glowing gold copy on top
    // the golden flash when it starts
    var flash = s.add.image(u.x, u.y - u.h / 2, "vw_glow").setBlendMode(ADD).setTint(0xffe27a).setScale(0.3).setAlpha(0.9).setDepth(305);
    s.tweens.add({ targets: flash, scale: 2.6, alpha: 0, duration: 650, onComplete: function () { flash.destroy(); } });
    fx.off = function () { s.events.off("update", fx.tick); };
    fx.tick = function (time, dt) { tickGold(s, h, fx, dt); };
    s.events.on("update", fx.tick);
    s.events.once("shutdown", fx.off);
  }

  function tickGold(s, h, fx, dt) {
    var u = h.unit, img = u.img;
    fx.t += dt;
    var d = img.depth, pulse = 0.5 + 0.5 * Math.sin(fx.t / 260);
    var cx = img.x, cy = img.y - img.displayHeight / 2;
    fx.aura[0].setPosition(cx, cy).setScale(1.5 + pulse * 0.2, 1.9 + pulse * 0.2).setAlpha(0.42 + pulse * 0.15).setDepth(d - 0.6);
    fx.aura[1].setPosition(cx, cy).setScale(0.8, 1.1).setAlpha(0.25 + pulse * 0.1).setDepth(d + 0.3);
    // emerald eyes: the two dark eye pixels of the sprite (columns 5-6 and 11-12, row 4; the outline adds 1)
    var sx = img.scaleX, sy = img.scaleY, g = fx.eyes;
    fx.skin.setPosition(img.x, img.y).setScale(sx, sy).setDepth(d + 0.2).setAlpha(0.45 + pulse * 0.2);
    g.clear().setDepth(d + 0.5);
    [[6, 7], [12, 13]].forEach(function (c, i) {
      var ex = img.x + (c[0] - img.width / 2) * sx, ey = img.y - img.displayHeight + 5 * sy;
      g.fillStyle(0x2bff9a, 1); g.fillRect(ex, ey, 2 * sx, sy);
      g.fillStyle(0xd8ffe9, 1); g.fillRect(ex, ey, sx, sy * 0.5);
      fx.eyeGlow[i].setPosition(ex + sx, ey + sy / 2).setScale(0.28 + pulse * 0.05).setAlpha(0.8).setDepth(d + 0.55);
    });
    // sparkles rising off him
    if (fx.spark.length < 9 && Math.random() < dt / 90) {
      var sp = s.add.rectangle(cx + (Math.random() - 0.5) * img.displayWidth, img.y - Math.random() * img.displayHeight * 0.6, 3, 3, 0xffe27a, 1).setBlendMode(ADD).setDepth(d + 0.6);
      sp.life = 0; sp.vy = 0.02 + Math.random() * 0.03;
      fx.spark.push(sp);
    }
    fx.spark = fx.spark.filter(function (sp) {
      sp.life += dt; sp.y -= sp.vy * dt; sp.setAlpha(Math.max(0, 1 - sp.life / 900));
      if (sp.life > 900) { sp.destroy(); return false; }
      return true;
    });
  }

  function stopGold(s, h) {
    var u = h.unit, fx = u && u.goldFx;
    if (!fx) return;
    fx.off();
    fx.aura.concat(fx.eyeGlow, fx.spark, [fx.skin]).forEach(function (o) { o.destroy(); });
    fx.eyes.destroy();
    u.goldFx = null;
    u.img.clearTint();
    // cracking away: a small burst of gold
    var burst = s.add.image(u.x, u.y - u.h / 2, "vw_glow").setBlendMode(ADD).setTint(0xffe27a).setScale(0.6).setAlpha(0.7).setDepth(305);
    s.tweens.add({ targets: burst, scale: 1.8, alpha: 0, duration: 500, onComplete: function () { burst.destroy(); } });
  }

  var refreshOld2 = proto.refreshBars;
  proto.refreshBars = function () {
    refreshOld2.call(this);
    var s = this;
    this.heroes.forEach(function (h) {
      if (h.gold > 0 && h.alive) startGold(s, h); else stopGold(s, h);
    });
  };
})();
