// scene-toilet.js - inside the school toilet next to the canteen.
// Cream walls, a row of stalls with orange walls that stop short of the floor (so you can see the legs
// of whoever is inside), glass-block windows, a mirror and three sinks. Texts for the Thai version are in lang-th.js.

const TOILET = {
  FLOOR: 220,                           // where the stall walls meet the floor
  STALLS: [76, 188, 300, 412, 524, 636], // left edge of each stall (every stall is 108 wide)
  ORANGE: 0xef8f2a, ORANGE_LIGHT: 0xf7ab55, ORANGE_DARK: 0xb8620f
};

// Stall 1 is drawn on its own, so it can change while you are in the room.
//   occupied: a shut door and two big pale legs (Manggon, sitting very calmly)
//   not:      the door is open on a clean toilet
TOILET.stall1 = function (scene, occupied) {
  if (scene.stall1Objs) scene.stall1Objs.forEach(function (o) { scene.tweens.killTweensOf(o); o.destroy(); });
  var objs = scene.stall1Objs = [];
  scene.stall1In = occupied;
  var g = scene.add.graphics().setDepth(0);
  objs.push(g);
  var x0 = TOILET.STALLS[0], cx = x0 + 54, F = TOILET.FLOOR;
  g.fillStyle(0xbdb4a0, 1); g.fillRect(x0, 198, 108, F - 198);           // the floor inside, seen through the gap
  g.fillStyle(0x000000, 0.18); g.fillRect(x0, 198, 108, 8);
  g.fillStyle(TOILET.ORANGE_DARK, 1); g.fillRect(x0, 108, 108, 90);
  if (occupied) {
    g.fillStyle(TOILET.ORANGE, 1); g.fillRect(x0 + 3, 110, 102, 88);     // a shut orange door
    g.fillStyle(TOILET.ORANGE_LIGHT, 1); g.fillRect(x0 + 3, 110, 7, 88);
    g.fillStyle(TOILET.ORANGE_DARK, 0.55); g.fillRect(x0 + 10, 132, 90, 3); g.fillRect(x0 + 10, 174, 90, 3);
    g.fillStyle(TOILET.ORANGE_DARK, 1); g.fillRect(x0, 104, 108, 7);
    g.fillStyle(0xd9d4c8, 1); g.fillRect(x0 + 76, 150, 20, 10);
    g.fillStyle(0xd9342f, 1); g.fillRect(x0 + 82, 153, 8, 4);            // red = busy
    [x0 + 38, x0 + 70].forEach(function (x, i) {                          // big pale legs, grey trousers, white shoes
      g.fillStyle(0x2f2f3d, 1); g.fillRect(x - 10, 198, 20, 9);
      g.fillStyle(0xf6ece4, 1); g.fillRect(x - 6, 207, 12, 7);
      g.fillStyle(0xffffff, 1); g.fillRect(x - 7, 213, 14, 5);
      var shoe = scene.add.rectangle(x, 218, 26, 8, 0xf4f4f4).setOrigin(0.5, 0).setDepth(1);
      objs.push(shoe);
      if (i) scene.tweens.add({ targets: shoe, y: 215, duration: 700, yoyo: true, repeat: -1 });     // one foot taps, slowly
    });
  } else {
    g.fillStyle(0xf4e8c8, 1); g.fillRect(x0 + 8, 110, 92, 88);           // cream wall at the back
    g.fillStyle(0xe9dbb4, 1); g.fillRect(x0 + 8, 160, 92, 38);
    g.fillStyle(0xf6f6f2, 1); g.fillRect(cx - 24, 118, 48, 34);          // tank
    g.fillStyle(0xd7d9d6, 1); g.fillRect(cx - 24, 148, 48, 4);
    g.fillStyle(0xb9bec2, 1); g.fillRect(cx + 12, 112, 10, 6);           // flush button
    g.fillStyle(0xf6f6f2, 1); g.fillEllipse(cx, 168, 58, 40);            // seat
    g.fillStyle(0xc9ced1, 1); g.fillEllipse(cx, 168, 40, 26);            // the bowl, spotless
    g.fillStyle(0x9fd0e0, 1); g.fillEllipse(cx, 168, 34, 20);
    g.fillStyle(0xcdeaf3, 1); g.fillEllipse(cx - 5, 165, 12, 6);
    g.fillStyle(0xe9e9e4, 1); g.fillRect(cx - 18, 184, 36, 32);          // base
    g.fillStyle(0xcfd2d0, 1); g.fillRect(cx - 18, 210, 36, 6);
    g.fillStyle(0xffffff, 1); g.fillRect(x0 + 80, 138, 14, 14);          // paper roll on the wall
    g.fillStyle(0xc9ced1, 1); g.fillRect(x0 + 85, 143, 4, 4);
    g.fillStyle(TOILET.ORANGE, 1); g.fillRect(x0, 108, 8, 112);          // side walls
    g.fillRect(x0 + 100, 108, 8, 112);
    g.fillStyle(TOILET.ORANGE_LIGHT, 1); g.fillRect(x0 + 8, 108, 4, 90);
    g.fillStyle(TOILET.ORANGE, 1); g.fillRect(x0 + 12, 108, 7, 90);      // the open door, seen from the edge
    g.fillStyle(TOILET.ORANGE_DARK, 1); g.fillRect(x0, 104, 108, 7);
    g.fillStyle(0x3aa55a, 1); g.fillRect(x0 + 13, 150, 5, 8);            // green = free
  }
};

TOILET.draw = function (scene) {
  var g = scene.add.graphics().setDepth(0);
  var F = TOILET.FLOOR;
  var i, j;

  // ---- cream back wall, white ceiling strip with lights ----
  var room = W - 80;
  g.fillStyle(0xf4e8c8, 1); g.fillRect(40, 56, room, F - 56);
  g.fillStyle(0xe9dbb4, 1); g.fillRect(40, 150, room, F - 150);             // darker cream lower wall
  g.fillStyle(0xfaf3df, 1); g.fillRect(40, 56, room, 16);
  g.fillStyle(0xfffbe0, 1);
  [120, 300, 480, 660, 840].forEach(function (x) { g.fillRect(x, 60, 40, 5); });

  // ---- glass-block windows high above the stalls ----
  g.fillStyle(0xdfeff2, 1); g.fillRect(70, 78, 680, 24);
  for (i = 0; i < 42; i++) {
    for (j = 0; j < 2; j++) {
      g.fillStyle((i + j) % 2 ? 0xbfe0e8 : 0xcdeaf0, 1);
      g.fillRect(72 + i * 16, 80 + j * 11, 14, 9);
    }
  }
  g.lineStyle(2, 0xb7a77a, 1); g.strokeRect(70, 78, 680, 24);

  // ---- floor: pale bathroom tiles ----
  for (j = 0; F + j * 40 < 556; j++) {
    for (i = 0; 40 + i * 40 < W - 40; i++) {
      g.fillStyle((i + j) % 2 ? 0xdde5e8 : 0xd0dadd, 1);
      g.fillRect(40 + i * 40, F + j * 40, Math.min(40, W - 40 - (40 + i * 40)), Math.min(40, 556 - (F + j * 40)));
    }
  }
  g.fillStyle(0xffffff, 0.14);
  for (i = 40; i <= W - 40; i += 40) g.fillRect(i - 1, F, 2, 336);
  g.fillStyle(0xb8a77a, 1); g.fillRect(40, F - 4, room, 5);                  // skirting
  // floor drain
  g.fillStyle(0x8a959b, 1); g.fillEllipse(404 + DX, 420, 40, 16);
  g.fillStyle(0x5f6a70, 1); g.fillEllipse(404 + DX, 420, 28, 10);
  g.fillStyle(0x8a959b, 1); g.fillRect(392 + DX, 419, 24, 2); g.fillRect(403 + DX, 414, 2, 12);

  // ---- the stalls: orange walls with a gap at the bottom ----
  var stall = function (n) {
    var x0 = TOILET.STALLS[n], cx = x0 + 54;
    g.fillStyle(0xbdb4a0, 1); g.fillRect(x0, 198, 108, F - 198);           // the floor inside, seen through the gap
    g.fillStyle(0x000000, 0.18); g.fillRect(x0, 198, 108, 8);              // shadow under the wall
    g.fillStyle(TOILET.ORANGE_DARK, 1); g.fillRect(x0, 108, 108, 90);      // dark edge, the neighbours' walls show in the gaps
  };
  var door = function (n) {                                                  // a shut orange door
    var x0 = TOILET.STALLS[n];
    g.fillStyle(TOILET.ORANGE, 1); g.fillRect(x0 + 3, 110, 102, 88);
    g.fillStyle(TOILET.ORANGE_LIGHT, 1); g.fillRect(x0 + 3, 110, 7, 88);
    g.fillStyle(TOILET.ORANGE_DARK, 0.55); g.fillRect(x0 + 10, 132, 90, 3); g.fillRect(x0 + 10, 174, 90, 3);
    g.fillStyle(TOILET.ORANGE_DARK, 1); g.fillRect(x0, 104, 108, 7);       // top rail
    g.fillStyle(0xd9d4c8, 1); g.fillRect(x0 + 76, 150, 20, 10);            // lock plate
    g.fillStyle(0xd9342f, 1); g.fillRect(x0 + 82, 153, 8, 4);              // red = busy
  };
  var leg = function (x, hem, skin, shoe, tap, delay) {                      // legs under a door
    g.fillStyle(hem, 1); g.fillRect(x - 7, 198, 14, 9);
    g.fillStyle(skin, 1); g.fillRect(x - 4, 207, 8, 7);
    g.fillStyle(0xffffff, 1); g.fillRect(x - 5, 213, 10, 5);
    var s = scene.add.rectangle(x, 218, 16, 7, shoe).setOrigin(0.5, 0).setDepth(1);
    if (tap) scene.tweens.add({ targets: s, y: 215, duration: 330, yoyo: true, repeat: -1, delay: delay || 0 });
  };

  // stall 1: Manggon is in there until he joins the gang, then the door stands open (see TOILET.stall1)
  TOILET.stall1(scene, (scene.registry.get("met") || []).indexOf("manggon") === -1);

  // stall 2: the door is open, a clean toilet
  stall(1);
  (function () {
    var x0 = TOILET.STALLS[1], cx = x0 + 54;
    g.fillStyle(0xf4e8c8, 1); g.fillRect(x0 + 8, 110, 92, 88);             // cream wall at the back
    g.fillStyle(0xe9dbb4, 1); g.fillRect(x0 + 8, 160, 92, 38);
    g.fillStyle(0xf6f6f2, 1); g.fillRect(cx - 24, 118, 48, 34);            // tank
    g.fillStyle(0xd7d9d6, 1); g.fillRect(cx - 24, 148, 48, 4);
    g.fillStyle(0xb9bec2, 1); g.fillRect(cx + 12, 112, 10, 6);             // flush button
    g.fillStyle(0xf6f6f2, 1); g.fillEllipse(cx, 168, 58, 40);              // seat
    g.fillStyle(0xc9ced1, 1); g.fillEllipse(cx, 168, 40, 26);              // the bowl
    g.fillStyle(0x9fd6f3, 1); g.fillEllipse(cx, 169, 30, 17);
    g.fillStyle(0xe9e9e4, 1); g.fillRect(cx - 18, 184, 36, 32);            // base
    g.fillStyle(0xcfd2d0, 1); g.fillRect(cx - 18, 210, 36, 6);
    g.fillStyle(0xffffff, 1); g.fillRect(x0 + 80, 138, 14, 14);            // paper roll on the wall
    g.fillStyle(0xc9ced1, 1); g.fillRect(x0 + 85, 143, 4, 4);
    g.fillStyle(TOILET.ORANGE, 1); g.fillRect(x0, 108, 8, 112);            // side walls
    g.fillRect(x0 + 100, 108, 8, 112);
    g.fillStyle(TOILET.ORANGE_LIGHT, 1); g.fillRect(x0 + 8, 108, 4, 90);
    g.fillStyle(TOILET.ORANGE, 1); g.fillRect(x0 + 12, 108, 7, 90);        // the open door, seen from the edge
    g.fillStyle(TOILET.ORANGE_DARK, 1); g.fillRect(x0, 104, 108, 7);
    g.fillStyle(0x3aa55a, 1); g.fillRect(x0 + 13, 150, 5, 8);              // green = free

  })();

  // stall 3: someone else is in there
  stall(2); door(2);
  leg(TOILET.STALLS[2] + 41, 0x2d3b73, 0xb9855c, 0xf4f4f4, true, 0);
  leg(TOILET.STALLS[2] + 67, 0x2d3b73, 0xb9855c, 0xf4f4f4, true, 160);

  // stall 4: taped shut
  stall(3); door(3);
  (function () {
    var x0 = TOILET.STALLS[3];
    g.lineStyle(9, 0xf2c230, 1); g.lineBetween(x0 + 8, 118, x0 + 100, 190); g.lineBetween(x0 + 100, 118, x0 + 8, 190);
    g.lineStyle(2, 0x2a2118, 0.7); g.lineBetween(x0 + 8, 118, x0 + 100, 190); g.lineBetween(x0 + 100, 118, x0 + 8, 190);
  })();
  UI.text(scene, TOILET.STALLS[3] + 54, 154, "OUT OF ORDER", 9, "#7a1f1f", {
    backgroundColor: "#fff6d8", padding: { x: 5, y: 4 }, align: "center", wordWrap: { width: 70 }
  }).setOrigin(0.5).setDepth(2);

  // stalls 5 and 6: shut and quiet
  stall(4); door(4);
  stall(5); door(5);

  // ---- mirror, hand dryer and three sinks (at the right-hand end) ----
  var R = DW;                                                                // how far they moved
  g.fillStyle(0x8c949c, 1); g.fillRect(556 + R, 92, 184, 66);
  g.fillStyle(0xd3edf8, 1); g.fillRect(561 + R, 97, 174, 56);
  g.fillStyle(0xffffff, 0.45);
  g.fillTriangle(580 + R, 97, 604 + R, 97, 574 + R, 153); g.fillTriangle(604 + R, 97, 612 + R, 97, 582 + R, 153); g.fillTriangle(582 + R, 153, 574 + R, 153, 604 + R, 97);
  g.fillStyle(0xf6f6f2, 1); g.fillRect(528 + R, 124, 24, 32);                // hand dryer
  g.fillStyle(0x23252b, 1); g.fillRect(534 + R, 150, 12, 7);
  g.fillStyle(0xd9342f, 1); g.fillRect(536 + R, 130, 8, 6);
  [592 + R, 648 + R, 704 + R].forEach(function (sx) {
    g.fillStyle(0xb9bec2, 1); g.fillRect(sx - 4, 192, 8, 28);              // pipe
    g.fillStyle(0xf6f6f2, 1); g.fillRoundedRect(sx - 24, 166, 48, 26, 8);  // basin
    g.fillStyle(0xc9ced1, 1); g.fillRoundedRect(sx - 17, 171, 34, 14, 6);
    g.fillStyle(0x9aa4ac, 1); g.fillRect(sx - 3, 156, 6, 12); g.fillRect(sx - 3, 154, 14, 4);   // tap
  });
  g.fillStyle(0xe86aa0, 1); g.fillRect(616 + R, 170, 8, 14);                 // soap
  g.fillRect(676 + R, 170, 8, 14);

  // ---- door out, on the left wall: dark wood with louvres, and a blue sign ----
  g.fillStyle(0xf2efe6, 1); g.fillRect(28, 396, 30, 124);
  g.fillStyle(0x5a3a1e, 1); g.fillRect(32, 400, 22, 116);
  g.fillStyle(0x8a5a30, 1); g.fillRect(34, 402, 18, 112);
  g.fillStyle(0x6b4423, 1); for (j = 408; j < 508; j += 8) g.fillRect(36, j, 14, 3);
  g.fillStyle(0xffd866, 1); g.fillRect(46, 452, 4, 9);
  g.fillStyle(0x2f3fa8, 1);                                                  // the blue person sign
  g.fillCircle(72, 384, 5); g.fillRoundedRect(66, 391, 12, 16, 3); g.fillRect(67, 405, 4, 10); g.fillRect(73, 405, 4, 10);

  g.lineStyle(4, 0x2a2118, 1); g.strokeRect(40, 56, room, 500);

  // ---- things you can walk around: a mop bucket and a wet floor sign ----
  var bucket = scene.add.graphics().setDepth(344);
  bucket.lineStyle(4, 0x9a6a3a, 1); bucket.lineBetween(106, 322, 84, 262);                // the mop handle
  bucket.fillStyle(0x000000, 0.2); bucket.fillEllipse(116, 346, 46, 12);
  bucket.fillStyle(0x3a74c9, 1); bucket.fillRect(98, 322, 36, 24);
  bucket.fillStyle(0x2a5aa8, 1); bucket.fillEllipse(116, 322, 36, 10);
  bucket.fillStyle(0xb9bec2, 1); bucket.fillEllipse(110, 321, 20, 6);
  bucket.fillStyle(0xe86aa0, 1); bucket.fillRect(142, 330, 10, 16);                       // a bottle of pink cleaner
  bucket.fillStyle(0xffffff, 1); bucket.fillRect(144, 326, 6, 5);
  var sign = scene.add.graphics().setDepth(352);
  sign.fillStyle(0x000000, 0.2); sign.fillEllipse(640, 352, 44, 10);
  sign.fillStyle(0xb88a12, 1); sign.fillTriangle(620, 352, 660, 352, 640, 294);
  sign.fillStyle(0xf6d23a, 1); sign.fillTriangle(625, 349, 655, 349, 640, 302);
  sign.fillStyle(0x23252b, 1); sign.fillRect(638, 318, 4, 16); sign.fillRect(638, 338, 4, 4);
};

// The plant in stall 2 (the "Eco-friendly" quest): soil in the bowl and the sapling.
TOILET.sapling = function (scene) {
  var cx = TOILET.STALLS[1] + 54;
  var g = scene.add.graphics().setDepth(0.5);
    g.fillStyle(0x5a3a1e, 1); g.fillEllipse(cx, 168, 36, 22);
    g.fillStyle(0x7a4f2a, 1); g.fillEllipse(cx, 166, 30, 14);              // a mound of soil
    g.fillStyle(0x9a6a3a, 1); g.fillRect(cx - 9, 165, 3, 2); g.fillRect(cx + 5, 167, 3, 2); g.fillRect(cx - 2, 170, 3, 2);
    g.fillStyle(0x3b2410, 1); g.fillRect(cx - 12, 168, 3, 2); g.fillRect(cx + 9, 165, 3, 2);
    g.fillStyle(0x7a4f2a, 1); g.fillRect(cx - 26, 172, 3, 2); g.fillRect(cx + 22, 175, 3, 2);   // soil crumbs on the seat
    // the sapling: drawn around its own base so it can sway a little
    var sap = scene.add.graphics().setDepth(1);
    sap.x = cx; sap.y = 167;
    sap.fillStyle(0x5f8a2f, 1); sap.fillRect(-1, -30, 3, 30);              // stem
    sap.fillStyle(0x3d6a1e, 1); sap.fillRect(1, -30, 1, 30);
    sap.fillStyle(0x4fb23f, 1);                                             // leaves, left and right
    sap.fillTriangle(-1, -10, -17, -17, -3, -20); sap.fillTriangle(2, -17, 18, -24, 4, -27);
    sap.fillStyle(0x7ed957, 1);
    sap.fillTriangle(-1, -10, -14, -15, -3, -17); sap.fillTriangle(2, -17, 15, -22, 4, -24);
    sap.fillStyle(0x4fb23f, 1); sap.fillTriangle(0, -30, -9, -38, 1, -42); sap.fillTriangle(1, -30, 11, -37, 2, -43);   // the two top leaves
    sap.fillStyle(0x7ed957, 1); sap.fillTriangle(0, -31, -7, -37, 1, -40);
    sap.fillStyle(0x7a4f2a, 1); sap.fillRect(-4, -1, 9, 3);                 // soil heaped round the stem
    scene.tweens.add({ targets: sap, angle: { from: -3, to: 3 }, duration: 1400, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
};

class ToiletScene extends MapScene {
  constructor() { super("Toilet"); }

  create(data) {
    this.setup(data, {
      place: { id: "toilet", floor: 0 },
      label: "SCHOOL TOILET",
      bounds: { x1: 66, y1: 244, x2: W - 66, y2: 548 },
      scale: 3, foot: { w: 22, h: 12 }, speed: 175
    });
    var self = this;
    TOILET.draw(this);
    if (GARDEN.has(this.registry, "planted")) TOILET.sapling(this);
    this.solids.push({ x: 92, y: 330, w: 62, h: 18 });         // the mop bucket
    this.solids.push({ x: 624, y: 342, w: 32, h: 12 });        // the wet floor sign

    var spot = function (tag, name, x, y, top, lines) {
      self.interactables.push({ x: x, y: y, tag: tag, name: name, top: top, act: function () { self.openDialog(lines); } });
    };
    this.interactables.push({
      x: 76, y: 456, tag: "leave", name: "LEAVE THE TOILET", top: 386,
      act: function () { self.goScene("Campus", { spawn: "toilet" }); }
    });
    this.stall1It = {      // Manggon is in here until he joins the gang; after that the stall is empty
      x: TOILET.STALLS[0] + 54, y: 252, tag: "stall1", name: "KNOCK ON STALL 1", top: 186,
      act: function () {
        if (self.stall1In) self.talkRecruit("manggon");
        else self.openDialog([
          "The first stall is empty now. The door is open and the seat is spotless.",
          "Whoever sat here took very good care of it."
        ]);
      }
    };
    this.interactables.push(this.stall1It);
    var stall2 = { x: TOILET.STALLS[1] + 54, y: 252, tag: "stall2", name: "LOOK AT STALL 2", top: 186 };
    var planted = function () { return GARDEN.has(self.registry, "planted"); };
    if (planted()) stall2.name = "LOOK AT THE SAPLING";
    stall2.act = function () {
      var reg = self.registry;
      if (planted()) {
        self.openDialog(["The door is open. Someone planted a tiny sapling in the toilet.", "It is growing happily in the dirt. Best flower pot in the whole school."]);
      } else if (GARDEN.active(reg) && GARDEN.has(reg, "sapling") && GARDEN.has(reg, "soil")) {
        TOILET.sapling(self);
        stall2.name = "LOOK AT THE SAPLING";
        self.hintSrc = null;
        GARDEN.got(self, "planted", "PLANTED! GO BACK TO BIG BOSS.");
      } else if (GARDEN.active(reg)) {
        self.openDialog([GARDEN.has(reg, "sapling") ? "You have the plant. It still needs soil from the garden." : (GARDEN.has(reg, "soil") ? "You have soil. Now the plant from the pot outside." : "An empty toilet. It needs a plant and some soil.")]);
      } else {
        self.openDialog(["The door is open. A clean, empty toilet.", "Nothing lives here. Yet."]);
      }
    };
    this.interactables.push(stall2);
    spot("stall3", "KNOCK ON STALL 3", TOILET.STALLS[2] + 54, 252, 186, [
      "*knock knock*",
      "A tiny whisper comes from inside. \"...is the science test over yet?\"",
      "Better not answer. You did not hear anything."
    ]);
    spot("stall4", "LOOK AT STALL 4", TOILET.STALLS[3] + 54, 252, 186, [
      "An OUT OF ORDER sign is taped to the door.",
      "The tape looks older than your class. Nobody dares to open it."
    ]);
    spot("sinks", "LOOK AT THE SINKS", 648 + DW, 244, 196, [
      "The tap works. The soap is mostly water.",
      "Wash your hands, then go and pass that test."
    ]);
    spot("mirror", "LOOK IN THE MIRROR", 590 + DW, 244, 196, [
      "Looking good. Hair is fine. Face is ready.",
      "The science test is still waiting outside, though."
    ]);
    spot("mop", "LOOK AT THE MOP BUCKET", 120, 372, 284, [
      "A mop, a bucket and a bottle of pink cleaner.",
      "The real heroes of the school work with these."
    ]);
    spot("wet", "LOOK AT THE WET FLOOR SIGN", 640, 378, 300, [
      "It says WET FLOOR. The floor is, in fact, wet.",
      "Nobody slipped today. Well done."
    ]);

    this.makeGang();
    var back = data && data.spawn === "gang";
    this.makePlayer(back ? 440 + DW : 100, 452);
    this.finish(data);
    if (!data || !data.quiet) this.time.delayedCall(250, function () { if (!self.dlg && !self.pause) self.toast("SCHOOL TOILET"); });
  }

  // Manggon sits in stall 1 until he joins. When he is not in the gang afterwards he waits in the middle of the room.
  syncGang() {
    var met = (this.registry.get("met") || []).indexOf("manggon") !== -1;
    if (met && !this.homes.manggon) this.registerHome("manggon", 300, 340);
    if (this.stall1In) this.joinPos.manggon = { x: TOILET.STALLS[0] + 54, y: 262 };     // he steps out of the door
    super.syncGang();
    if (this.stall1It && this.stall1In === met) this.setStall1(!met);
  }

  setStall1(occupied) {
    TOILET.stall1(this, occupied);
    this.stall1It.name = occupied ? "KNOCK ON STALL 1" : "LOOK AT STALL 1";
  }

  // The Partimer Gangster hang around in the empty corner of the room. Talk to any one of them to start the fight.
  makeGang() {
    var self = this;
    var crew = [["thanet", "THANET", 600 + DW, 438], ["new", "NEW", 524 + DW, 408], ["jo", "JO", 676 + DW, 408]];     // above the dialogue box
    this.gangActors = crew.map(function (c) {
      var a = self.makeActor(c[0], c[2], c[3], c[1], 3);
      self.idle(a);
      self.solids.push({ x: c[2] - 16, y: c[3] - 10, w: 32, h: 10 });
      self.interactables.push({
        x: c[2], y: c[3] + 14, tag: "gang", name: "TALK TO THE PARTIMER GANGSTER", top: c[3] - 92,
        act: function () { self.enterGang(); }
      });
      return a;
    });
    UI.text(this, 600 + DW, 290, "PARTIMER GANGSTER", 8, UI.GOLD, { stroke: "#1a1a24", strokeThickness: 4 }).setOrigin(0.5, 1).setDepth(4000);
  }

  // talk, then fight Thanet, New and Jo (all three have to go down)
  enterGang() {
    var self = this;
    var again = !!this.registry.get("wonGang");
    var fight = function () { self.pickLineup(function () { self.startBattle({ boss: "thanet" }); }); };
    this.openDialog((again ? D.text.gangDoorWon : D.text.gangDoor).slice(), again
      ? function () { LINEUP.ask(self, "FIGHT AGAIN?", "YES, FIGHT", fight); }
      : fight);
  }
}
