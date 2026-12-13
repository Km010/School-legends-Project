// battle-ui.js - extra things on the fight screen (added to BattleScene):
//   the HP % list down the left side, the highlight under whoever is acting, and SKIP for fight messages.

Object.assign(BattleScene.prototype, {

  /* ---------- HP list: everyone in the fight, your team first, the other side in red ---------- */
  hpRows: function () {
    var rows = this.heroes.map(function (h) { return { s: h, face: h.id + "_face", foe: false }; });
    if (this.summon) rows.push({ s: this.summon, face: "lek", foe: false });
    rows.push({ s: this.boss, face: this.stageId + "_face", foe: true });
    if (this.pet) rows.push({ s: this.pet, face: "chaem_face", foe: true });
    this.rivals.forEach(function (r) { rows.push({ s: r, face: r.id + "_face", foe: true }); });
    return rows;
  },

  drawHpList: function () {
    if (this.hpObjs) this.hpObjs.forEach(function (o) { o.destroy(); });
    var objs = this.hpObjs = [];
    var rows = this.hpRows();
    var H = 35, top = 62;
    var g = this.add.graphics().setDepth(95);
    objs.push(g);
    g.fillStyle(0x3b3b6b, 1);
    g.fillRect(2, top - 4, 76, rows.length * H + 8);
    g.fillStyle(0x14142b, 1);
    g.fillRect(4, top - 2, 72, rows.length * H + 4);

    rows.forEach(function (row, i) {
      var s = row.s;
      var y = top + i * H;
      var ko = s.hp <= 0 || s.alive === false;
      var ratio = ko ? 0 : Math.min(1, s.hp / s.maxHp);
      var color = ratio > 0.5 ? 0x4cd964 : (ratio > 0.25 ? 0xf5c542 : 0xe5484d);
      if (row.foe) {
        g.fillStyle(0x3a1822, 1); g.fillRect(5, y, 70, H - 1);
        if (i && !rows[i - 1].foe) { g.fillStyle(0xe5262c, 1); g.fillRect(4, y - 1, 72, 2); }
      }
      if (this.arrowFor === s) {
        g.lineStyle(2, row.foe ? 0xff6b6b : 0xffd866, 1);
        g.strokeRect(5, y + 1, 70, H - 3);
        g.fillStyle(row.foe ? 0xff6b6b : 0xffd866, 0.28); g.fillRect(5, y + 1, 70, H - 3);
      }
      var face = this.add.image(24, y + 13, row.face).setScale(row.face === "lek" ? 1.6 : 2).setDepth(96);
      if (ko) face.setAlpha(0.35);
      var label = UI.text(this, 74, y + 14, ko ? "KO" : Math.max(1, Math.ceil(ratio * 100)) + "%", 7,
        ko ? UI.DIM : "#" + color.toString(16).padStart(6, "0"), { stroke: "#14142b", strokeThickness: 3 })
        .setOrigin(1, 0.5).setDepth(97);
      objs.push(face, label);
      g.fillStyle(0x4a4a5e, 1); g.fillRect(8, y + 27, 64, 4);
      g.fillStyle(color, 1); g.fillRect(8, y + 27, Math.round(64 * ratio), 4);
      if (s.maxFury && !ko) {                                    // Manggon's RAGE bar
        g.fillStyle(0x4a4a5e, 1); g.fillRect(8, y + 32, 64, 2);
        g.fillStyle(0xff9a3c, 1); g.fillRect(8, y + 32, Math.round(64 * Math.min(1, s.fury / s.maxFury)), 2);
      }
    }, this);
  },

  /* ---------- whose turn: a blinking square under them and a short banner ---------- */
  makeTurnGlow: function () {
    this.glow = this.add.graphics().setVisible(false);
    this.tweens.add({ targets: this.glow, alpha: 0.4, duration: 360, yoyo: true, repeat: -1 });
    this.bannerFor = null;
    this.turnText = null;
  },

  turnGlow: function (state) {
    var foe = !this.isFriend(state);
    var color = foe ? 0xff4d4d : 0xffd866;
    this.glow.clear();
    this.glow.fillStyle(color, 0.45); this.glow.fillRect(-30, -30, 60, 60);
    this.glow.lineStyle(4, color, 1); this.glow.strokeRect(-30, -30, 60, 60);
    this.glow.setVisible(true);
    this.moveGlow(state.unit);
    if (this.bannerFor !== state) {
      this.bannerFor = state;
      this.turnBanner(state.name.toUpperCase() + "'S TURN", foe ? "#ff8a80" : "#ffd866");
    }
    this.drawHpList();
  },

  moveGlow: function (u) {
    this.glow.setPosition(u.x, u.y - 24).setDepth(20 + u.state.r * 10 - 1);   // under the character, over the floor
  },

  turnGlowOff: function () {
    this.glow.setVisible(false);
    this.bannerFor = null;
  },

  turnBanner: function (text, color) {
    if (this.turnText) this.turnText.destroy();
    var t = this.turnText = UI.text(this, W / 2, 84, text, 14, color, { stroke: "#1a1a24", strokeThickness: 7 })
      .setOrigin(0.5).setDepth(350).setScale(0.4);
    this.tweens.add({ targets: t, scale: 1, duration: this.dur(180), ease: "Back.easeOut" });
    this.tweens.add({ targets: t, alpha: 0, delay: this.dur(800), duration: this.dur(300) });
  },

  /* ---------- SKIP: jump past the messages ---------- */
  makeSkipButton: function () {
    var self = this;
    this.skipBtn = UI.text(this, 448 + DW, 574, TOUCH.on ? "SKIP >>  B" : "SKIP >>  ESC", 7, UI.GOLD, { backgroundColor: "#2a2a52", padding: { x: 5, y: 3 } })
      .setOrigin(1, 0.5).setDepth(130).setVisible(false);
    this.skipBtn.setInteractive({ useHandCursor: true });
    this.skipBtn.on("pointerdown", function () { self.skipMessages(); });
  },

  skipMessages: function () {
    if (this.mode !== "msg") return;
    SND.sfx("back");
    if (this.msgCtl) this.msgCtl.cancel();
    for (; this.msgI < this.msgQ.length - 1; this.msgI++) this.recent.push(this.msgQ[this.msgI]);
    this.showMsg();                       // the last line stays on screen, written out in full
    this.msgCtl.skip();
    this.confirm();
  }
});
