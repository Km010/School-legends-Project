// battle-run.js - "Run away like a failure".
// The choice lives in the ESC / P menu (scene-pause.js, RUN AWAY), which asks first.
// Then the whole gang runs off the board. No reward and nothing is saved as won.
// The boss is back to full next time.

Object.assign(BattleScene.prototype, {
  runAway: function (h) {
    var self = this;
    this.ended = true;
    this.mode = "none";
    this.clearMenu();
    this.menuTitle.setText("");
    this.overlay.clear();
    this.drawCursor();
    this.clearPanels();
    this.infoText.setText("");
    SND.sfx("error");
    SND.music("defeat");
    this.shout(h, "RUN!!!", "#9aa0b5");
    VOICE.say(h.id, "hurt");
    // everybody turns and sprints off to the left, one after the other
    this.heroes.forEach(function (x, i) {
      var u = x.unit;
      if (!u) return;
      if (u.bar && u.bar.g) u.bar.g.setVisible(false);
      self.setTags(u, []);
      self.tweens.add({ targets: [u.img, u.shadow], x: u.x - 620, delay: 250 + i * 110, duration: 700, ease: "Quad.easeIn" });
    });
    this.time.delayedCall(900, function () {
      self.banner("RAN AWAY...", "#9aa0b5");
      var sub = UI.text(self, W / 2, 196, "LIKE A FAILURE.", 16, "#c9ccd8", { stroke: "#1a1a24", strokeThickness: 6 })
        .setOrigin(0.5).setDepth(400).setAlpha(0);
      self.tweens.add({ targets: sub, alpha: 1, duration: 500, delay: 500 });
    });
    this.time.delayedCall(2300, function () {
      var hint = UI.text(self, W / 2, 250, "ENTER: GO BACK", 12, UI.GOLD, { stroke: "#1a1a24", strokeThickness: 6 }).setOrigin(0.5).setDepth(400);
      self.tweens.add({ targets: hint, alpha: 0.3, duration: 500, yoyo: true, repeat: -1 });
      UI.pushKeys(self, function (k) {
        if (k === "ENTER" || k === "SPACE") UI.go(self, self.st.back[0], Object.assign({}, self.st.back[1], { result: "ran", boss: self.stageId }));
      });
    });
  }
});
