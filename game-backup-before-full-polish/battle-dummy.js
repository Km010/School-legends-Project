// battle-dummy.js - the TRAINING ROOM, used only by TEST MODE (test.js).
// Its own little map (blue gym mats, no tables), and its own character: the Training Dummy.
// Start it with UI.go(scene, "Battle", { boss: "dummy", dummy: true, testTeam: [...], rivals: ["dummy", "dummy"] })
// (every id in "rivals" is one more dummy standing next to the first one).
// The dummies never move and never attack. Nothing here is part of the real story.

ART.sprites.dummy = { w: 16, outline: true, face: 7, rows: [
  ".....eeeeee.....",
  "....eeeeeeee....",
  "...eeekeekeee...",
  "...eeeeeeeeee...",
  "...eeekkkkeee...",
  "....eeeeeeee....",
  ".....nnnnnn.....",
  "nnnnnnnnnnnnnnnn",
  "..eeeeeeeeeeee..",
  "..eeerrrrrreee..",
  "..eerrwwwwrree..",
  "..errwwrrwwrre..",
  "..eerrwwwwrree..",
  "..eeerrrrrreee..",
  "..eeeeeeeeeeee..",
  "...eeeeeeeeee...",
  "....nnnnnnnn....",
  "......nNNn......",
  "......nNNn......",
  "......nNNn......",
  "...nnnnnnnnnn...",
  "..nNNNNNNNNNNn.."
] };

D.battle.walk.dummy = 0;

RIVAL_BYE.dummy = "The Training Dummy falls over.";

BATTLE_STAGES.dummy = Object.assign({}, BATTLE_STAGES.nette, {
  def: function () { return { name: "Training Dummy", short: "DUMMY" }; },
  hasPet: false,
  noTables: true,                    // an empty room
  wall: { key: "labtable", title: "TABLE" },
  paint: "paintTrainingRoom",
  mood: "TRAINING ROOM (TEST MODE)",
  foeLine: "TEST DUMMY",
  down: "The Training Dummy falls over. Get up, buddy!",
  dogTag: "THE DUMMY WOULD ATTACK HIM",
  dogReach: "(RUNS TO THE DUMMY)",
  dogIn: "LEK runs in! The dummy does not care.",
  dogBite: function (n) { return "LEK bites the Training Dummy. " + n + " damage."; },
  dogHit: function (n) { return "The dummy does nothing. " + n + " damage to LEK."; },
  dogAgain: function (n) { return "The dummy does nothing again. " + n + " damage to LEK."; },
  second: function (name, n) { return "The dummy ignores " + name + ". " + n + " damage."; },
  intro: function () {
    var lines = [
      "TRAINING ROOM. A Training Dummy stands in the middle of the mats. It never moves and never hits back.",
      "TIP: Try every skill. Esc, then Run Away, leaves. TEST MODE > Cheats has unlimited skills."
    ];
    if (this.rivals.length) lines.splice(1, 0, "There " + (this.rivals.length === 1 ? "is 1 more dummy" : "are " + this.rivals.length + " more dummies") + " next to it, to try skills that hit many enemies.");
    return lines;
  }
});

Object.assign(BattleScene.prototype, {
  // more dummies, standing around the first one
  makeRivals: (function (older) {
    return function (ids) {
      if (this.stageId !== "dummy") return older.call(this, ids);
      var self = this;
      var spots = [[10, 4], [8, 1], [8, 3], [6, 2], [10, 5]];     // (not row 0: the dummy is tall)
      return ids.slice(0, spots.length).map(function (id, i) {
        var r = self.makeFoe("dummy", { name: "Dummy " + (i + 2) }, spots[i], 9999);
        r.foe = true;
        r.used = {};
        r.angry = false;
        return r;
      });
    };
  })(BattleScene.prototype.makeRivals),

  /* ================= the training room: blue mats, target boards on one wall, sandbags on the other ================= */
  paintTrainingRoom: function (g) {
    var T = GRID.tile;
    g.fillStyle(0x23304a, 1); g.fillRect(0, 0, W, H);
    // back wall: dark panels with a red stripe
    g.fillStyle(0x2d3d5e, 1); g.fillRect(0, 0, W, GRID.oy - 4);
    g.lineStyle(1, 0x41557f, 0.8);
    for (var x = 0; x < W; x += 40) g.lineBetween(x, 0, x, GRID.oy - 4);
    g.fillStyle(0xd9534f, 1); g.fillRect(0, GRID.oy - 12, W, 8);
    g.fillStyle(0xffffff, 1); g.fillRect(0, GRID.oy - 4, W, 4);
    // the mats
    for (var r = 0; r < GRID.rows; r++) {
      for (var c = 0; c < GRID.cols; c++) {
        var fx = GRID.ox + c * T, fy = GRID.oy + r * T;
        g.fillStyle((c + r) % 2 ? 0x4f78b5 : 0x4570a8, 1);
        g.fillRect(fx, fy, T, T);
        g.lineStyle(1, 0xffffff, 0.22);
        g.strokeRect(fx, fy, T, T);
      }
    }
    // a white circle in the middle of the mats
    g.lineStyle(3, 0xffffff, 0.35);
    g.strokeCircle(GRID.ox + 7 * T, GRID.oy + 3 * T, 70);
    // left wall: target boards
    [0, 1, 2].forEach(function (s) {
      var cx = 40, cy = 126 + s * 118;
      [[30, 0xffffff], [24, 0xd9534f], [17, 0xffffff], [10, 0xd9534f], [4, 0xffd866]].forEach(function (ring) {
        g.fillStyle(ring[1], 1); g.fillCircle(cx, cy, ring[0]);
      });
      g.lineStyle(2, 0x1a1a24, 1); g.strokeCircle(cx, cy, 30);
    });
    // right wall: hanging sandbags
    [0, 1, 2].forEach(function (s) {
      var cx = 760 + DW, top = 70 + s * 118;
      g.lineStyle(3, 0x9aa0a6, 1); g.lineBetween(cx, top, cx, top + 22);
      g.fillStyle(0x8c5a3c, 1); g.fillRoundedRect(cx - 18, top + 22, 36, 70, 12);
      g.fillStyle(0x6b4128, 1); g.fillRect(cx - 18, top + 46, 36, 6); g.fillRect(cx - 18, top + 68, 36, 6);
      g.lineStyle(2, 0x1a1a24, 1); g.strokeRoundedRect(cx - 18, top + 22, 36, 70, 12);
    });
  }
});
