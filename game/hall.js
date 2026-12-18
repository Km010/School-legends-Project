// hall.js - inside the Auditorium, painted from photos of the real one: the stage with its screen and
// purple curtains, the stone walls with white arches, the lamps and speakers hanging from the ceiling and
// the wooden floor. The camera looks at the stage; the way out is behind you, at the bottom.
// Loads after garden.js, before main.js.
//   place = { id: "hall" }

const AUDITORIUM = {
  /* ---------------- the room (painted once, 1 painted pixel = 3 screen pixels) ---------------- */
  room: function (scene) {
    var key = GARDEN.paint(scene, "hall_room", 356, 200, function (r, rand) {
      var i, j, x, y;
      var both = function (col, bx, by, w, h) { r(col, bx, by, w, h); r(col, 356 - bx - w, by, w, h); };   // the two sides match

      // the white walls
      r("#e9e6e0", 0, 0, 356, 108);
      both("#dcd8d0", 0, 34, 40, 74);
      both("#cbc6bc", 40, 36, 2, 72);
      // the folded white ceiling, lower at the sides
      for (x = 0; x < 356; x += 2) {
        var edge = Math.min(x, 354 - x);
        var low = edge < 90 ? 40 - Math.floor(edge * 14 / 90) : 26;
        r("#d6d0c6", x, 0, 2, low); r("#f6f3ee", x, low, 2, 3); r("#bdb6aa", x, low + 3, 2, 1);
      }
      r("#cdc6ba", 0, 11, 356, 1);
      for (i = 0; i < 9; i++) r("#c4bdb1", 24 + i * 38, 0, 1, 11);
      for (i = 0; i < 16; i++) { r("#fff6cf", 14 + i * 22, 5, 2, 2); r("#fff6cf", 25 + i * 22, 18, 2, 2); }

      // stone mosaic panels, each with a white arch and a white drape
      [54, 260].forEach(function (px) {
        r("#6f5c50", px, 42, 42, 66);
        for (y = 42; y < 108; y += 3) for (x = px; x < px + 42; x += 3) {
          r(["#8b7565", "#7d6759", "#9a8474", "#6a574b"][(rand() * 4) | 0], x, y, 2, 2);
        }
        var c = px + 21;
        r.blob("#f4f1ea", c, 67, 15, 15); r("#f4f1ea", c - 15, 67, 31, 41);
        r.blob("#cfc9bd", c, 68, 12, 12); r("#cfc9bd", c - 12, 68, 25, 40);
        r("#fbfaf6", c - 11, 66, 23, 42);
        for (i = -9; i <= 9; i += 4) r("#dedad2", c + i, 66 + Math.abs(i), 1, 42 - Math.abs(i));
        r("#c9c3b7", c - 2, 58, 5, 8); r("#fbfaf6", c - 1, 58, 3, 10);        // the knot at the top
        r("#f4f1ea", c - 17, 74, 4, 34); r("#f4f1ea", c + 14, 74, 4, 34);     // the two little columns
        r("#cfc9bd", c - 18, 74, 6, 2); r("#cfc9bd", c + 13, 74, 6, 2);
      });

      // the proscenium: white frames, one inside the other, and the stage behind them
      r("#cbc5ba", 98, 30, 160, 78); r("#f5f2ec", 100, 32, 156, 76);
      r("#bfb8ac", 106, 38, 144, 70); r("#ece8e1", 108, 40, 140, 68);
      r("#8d8896", 112, 43, 132, 49);
      r("#6f6a78", 112, 43, 132, 5);
      // purple-grey curtains on both sides of the screen
      [[112, 24], [220, 24]].forEach(function (p) {
        r("#6d5f86", p[0], 46, p[1], 46);
        for (i = 1; i < p[1]; i += 4) { r("#85759e", p[0] + i, 46, 2, 46); r("#574b6c", p[0] + i + 2, 46, 1, 46); }
      });
      // the big screen
      r("#b89a58", 136, 49, 84, 38); r("#b7c9ee", 138, 51, 80, 34);
      r("#cbd9f5", 138, 51, 80, 14); r("#a2b6e2", 138, 76, 80, 9);
      r("#e6eefc", 142, 55, 22, 2); r("#e6eefc", 142, 59, 12, 2);
      // the lamps over the stage
      r("#1d1b20", 120, 44, 116, 2);
      [134, 162, 192, 220].forEach(function (lx) { r("#1d1b20", lx - 1, 46, 3, 2); r("#2c2a31", lx - 3, 47, 7, 5); r("#f7f3d8", lx - 1, 51, 3, 1); });

      // the stage floor and its front, dressed in green and yellow
      r("#a4655c", 44, 90, 268, 6); r("#c08074", 44, 90, 268, 1); r("#7d463f", 44, 95, 268, 1);
      r("#3a211d", 44, 96, 268, 14);
      r("#e8bc2a", 46, 97, 264, 12);
      for (x = 50; x < 308; x += 5) r("#f7d24a", x, 98, 2, 11);
      for (x = 46; x < 300; x += 33) {
        for (i = 0; i < 33; i++) {
          var sag = Math.round(5 * Math.sin(Math.PI * i / 33));
          r("#17603f", x + i, 96, 1, 2 + sag); r("#2a8a5c", x + i, 97 + sag, 1, 1);
          r("#f4cc3a", x + i, 99 + sag, 1, 2);
        }
      }
      for (x = 46; x <= 310; x += 33) { r.blob("#17603f", x, 98, 3, 3); r.blob("#f6d338", x, 98, 1, 1); }

      // two trusses of lamps, the speakers that hang beside them, and the projector
      [[88, 80], [188, 80]].forEach(function (t) {
        r("#1d1b20", t[0], 16, t[1], 2);
        r("#1d1b20", t[0] + 12, 8, 1, 8); r("#1d1b20", t[0] + t[1] - 12, 8, 1, 8);
        for (i = 0; i < 6; i++) { r("#26242a", t[0] + 6 + i * 13, 18, 6, 6); r("#4a4852", t[0] + 7 + i * 13, 19, 2, 2); r("#fff3c4", t[0] + 7 + i * 13, 23, 4, 1); }
      });
      both("#1d1b20", 76, 13, 2, 5);
      both("#17151a", 70, 18, 14, 34);
      for (j = 0; j < 4; j++) both("#35323b", 71, 20 + j * 8, 12, 6);
      r("#1d1b20", 177, 0, 1, 24); r("#3c3a42", 170, 24, 15, 7); r("#9fd0ee", 174, 31, 5, 1);

      // air-conditioners: a tall one by each wall, and a small one higher up
      both("#b9b4aa", 40, 72, 14, 36);
      both("#f6f5f1", 41, 73, 12, 34);
      for (j = 0; j < 5; j++) both("#8f98a0", 43, 76 + j * 2, 8, 1);
      both("#f6f5f1", 8, 46, 26, 8); both("#8f98a0", 10, 52, 22, 1);
      // a pole with three lamps on the left wall
      r("#2a282e", 20, 58, 2, 40);
      [60, 72, 84].forEach(function (ly) { r("#2a282e", 22, ly, 5, 6); r("#fff0b8", 27, ly + 1, 2, 4); });

      // the wooden floor, with its shine and the old court lines
      r("#8a5a38", 0, 108, 356, 92);
      for (j = 0; j * 7 < 92; j++) {
        y = 108 + j * 7;
        for (x = -((j * 17) % 40); x < 356; x += 40) {
          r(["#8f5e3a", "#855535", "#956440", "#8a5a38"][(rand() * 4) | 0], x, y, 39, 6);
        }
        r("#6f4529", 0, y + 6, 356, 1);
      }
      r("#4a2c1c", 0, 108, 356, 2);
      [146, 170, 194].forEach(function (lx) {                               // the screen shines on the boards
        r("rgba(255,232,205,0.09)", lx, 110, 16, 30); r("rgba(255,232,205,0.07)", lx + 3, 140, 10, 12);
      });
      r("#d2ab4e", 40, 124, 276, 1); r("#d2ab4e", 40, 188, 276, 1); r("#d2ab4e", 40, 124, 1, 65); r("#d2ab4e", 315, 124, 1, 65);
      r("#d2ab4e", 178, 124, 1, 65);
      // the mat by the doors, at the bottom
      r("#3a1c1c", 152, 166, 52, 20); r("#8a2f35", 154, 168, 48, 16); r("#a8454a", 156, 170, 44, 1);
    });
    scene.add.image(0, 0, key).setOrigin(0, 0).setScale(3).setDepth(-10);
    UI.text(scene, 533, 507, "EXIT", 12, "#ffffff", { stroke: "#3a1c1c", strokeThickness: 4 }).setOrigin(0.5).setDepth(-5);
    // the screen and the lamps glow softly
    var glow = scene.add.rectangle(534, 204, 240, 102, 0xbfd4ff, 0.04).setDepth(-9).setBlendMode(Phaser.BlendModes.ADD);
    scene.tweens.add({ targets: glow, alpha: 0.12, duration: 1800, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
  },

  // the long table in green satin, on its flower carpet: painted 76 x 40
  table: function (scene, x, y) {
    var key = GARDEN.paint(scene, "hall_table", 76, 40, function (r) {
      var i, k;
      r("#12503a", 4, 10, 68, 20); r("#f4f1ea", 3, 8, 70, 4); r("#cfc9bd", 3, 12, 70, 1);
      for (i = 6; i < 70; i += 4) r("#1f7a55", i, 13, 1, 17);                    // pleats
      for (k = 4; k < 68; k += 17) {                                             // swags with a yellow edge
        for (i = 0; i < 17; i++) {
          var sag = Math.round(6 * Math.sin(Math.PI * i / 17));
          r("#2a8a5c", k + i, 13, 1, 2 + sag); r("#f4cc3a", k + i, 15 + sag, 1, 1);
        }
        r.blob("#f6d338", k, 14, 2, 2);
      }
      r.blob("#f6d338", 72, 14, 2, 2);
      // flowers in the middle, a microphone on each side
      r("#8a5c34", 34, 5, 8, 3); r.blob("#3f8f4a", 38, 3, 8, 3);
      r.blob("#f4f1ea", 33, 3, 2, 2); r.blob("#f6d338", 38, 1, 2, 1); r.blob("#e8707a", 43, 3, 2, 2);
      [16, 60].forEach(function (m) { r("#2a282e", m, 2, 3, 3); r("#6a6872", m + 1, 5, 1, 3); r("#2a282e", m - 1, 7, 5, 1); });
      // the carpet it stands on
      r("#c2333f", 0, 30, 76, 10); r("#f1e3c0", 2, 32, 72, 6);
      for (i = 6; i < 70; i += 9) { r("#c2333f", i, 33, 4, 3); r("#e8707a", i + 1, 34, 2, 1); r("#4c8a4a", i + 5, 34, 2, 2); }
    });
    return scene.add.image(x, y, key).setOrigin(0.5, 1).setScale(3).setDepth(y);
  }
};

class HallScene extends MapScene {
  constructor() { super("Hall"); }

  create(data) {
    this.setup(data, {
      place: { id: "hall", floor: 0 },
      label: "AUDITORIUM",
      bounds: { x1: 60, y1: 344, x2: W - 60, y2: 548 },
      scale: 3, foot: { w: 22, h: 12 }, speed: 175
    });
    var self = this;
    AUDITORIUM.room(this);
    AUDITORIUM.table(this, 856, 478);
    this.solids.push({ x: 744, y: 448, w: 224, h: 30 });

    var spot = function (tag, name, x, y, top, lines) {
      self.interactables.push({ x: x, y: y, tag: tag, name: name, top: top, act: function () {
        if (tag === "leave") return self.goScene("Campus", { spawn: "hall" });
        self.openDialog(lines);
      } });
    };
    spot("leave", "LEAVE THE AUDITORIUM", 533, 538, 476);
    spot("stage", "LOOK AT THE STAGE", 533, 350, 250,
      ["The stage: a big screen, purple curtains and a row of lamps.", "Standing up there in front of everyone takes real courage."]);
    spot("arch", "LOOK AT THE ARCH", 225, 350, 180,
      ["A white arch in a wall of little stones, hung with white cloth."]);
    spot("table", "LOOK AT THE TABLE", 856, 490, 370,
      ["A long table in green satin, ready for somebody important."]);
    spot("aircon", "STAND BY THE AIR-CON", 140, 356, 214,
      ["Cold air. Nobody is leaving this spot for a while."]);

    var back = data && data.spawn === "stairs";          // CONTINUE from the title screen
    this.makePlayer(back ? 400 : 533, back ? 430 : 456);
    this.finish(data);
    if (!data || !data.quiet) this.time.delayedCall(250, function () { if (!self.dlg && !self.pause) self.toast("AUDITORIUM"); });
  }
}
