// scene-flag.js - the opening cut-scene of a new game: the morning flag ceremony.
//
// It is a short film made of the game's own pieces: a painted dawn sky, the school, a yard full of students,
// a flag that rises while the anthem plays (see SND.anthem in audio.js), cuts to faces, light, birds and dust.
// Press ENTER (or tap) to hurry a line along; press ESC (or tap SKIP) to leave the film.
//
// To change the story, edit FLAGTEXT below. To change the pictures, edit the build...() functions.
// {me} is the name of the friend you chose to play as.

const FLAGTEXT = {
  card: { title: "MONDAY MORNING", place: "MULTI-PURPOSE DOME", clock: "07:55" },
  open: [
    "Morning light pours through the big doors of the multi-purpose dome.",
    "Birds are wide awake. Students are not."
  ],
  call: [
    "Nette: Good morning, students. Please line up in front of the flagpole.",
    "Nette: Quickly, quietly, and in a straight line. Yes, the science test is today."
  ],
  groan: "A tiny groan rolls across the whole court.",
  boss: "Outside the big doors, under a tree, BIG BOSS Sugus sits in his own chair. Nobody asks him to stand.",
  worry: "{me}: ...I did not study.",
  bell: "The bell rings. Everyone stops talking and stands straight.",
  attention: "Nette: Attention! Face the flagpole. Salute the national flag.",
  anthemTag: "THE NATIONAL ANTHEM",
  captions: [
    "Everyone stands still. The flag begins to rise.",
    "Eyes on the flag. Nobody moves.",
    "The flag climbs toward the morning sun."
  ],
  after: [
    "The flag reaches the top. The anthem ends.",
    "For one moment, the whole school is quiet.",
    "{me}: ...Okay. Let's do this.",
    "Nette: Dismissed. Go to your classroom. Room 233. The science test starts in ten minutes.",
    "{me}: ...Ten minutes?!"
  ],
  chapter: { number: "CHAPTER 1", name: "THE SCIENCE TEST" },
  hint: "ENTER / TAP: NEXT      ESC: SKIP",
  skip: "SKIP"
};

const FLAGCOLORS = {
  // the flag: red, white, blue (twice as tall as the others), white, red
  stripes: [[0, 1 / 6, 0xa51931], [1 / 6, 2 / 6, 0xf4f5f8], [2 / 6, 4 / 6, 0x2d2a4a], [4 / 6, 5 / 6, 0xf4f5f8], [5 / 6, 1, 0xa51931]],
  sky: [[0, 0x1b2a60], [0.42, 0x5e5aa6], [0.7, 0xe8806c], [0.88, 0xffbf86], [1, 0xffe3ab]]
};

function flagMix(a, b, t) {
  var ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255, br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255;
  return (Math.round(ar + (br - ar) * t) << 16) | (Math.round(ag + (bg - ag) * t) << 8) | Math.round(ab + (bb - ab) * t);
}
function flagRamp(stops, t) {
  for (var i = 1; i < stops.length; i++) {
    if (t <= stops[i][0]) return flagMix(stops[i - 1][1], stops[i][1], (t - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]));
  }
  return stops[stops.length - 1][1];
}

class FlagScene extends Phaser.Scene {
  constructor() { super("Flag"); }

  create(data) {
    var self = this;
    data = data || {};
    this.next = data.next || { key: "World", data: { intro: true } };
    this.from = data.from || "start";                 // (for testing) jump to: "yard", "anthem", "after"
    this.ended = false;
    this.cur = null;                                  // the line being shown
    this.t = 0;
    this.leaderName = D.heroes[this.registry.get("leader") || "pk"].name;
    this.leaderId = this.registry.get("leader") || "pk";

    UI.initKeys(this);
    SND.stop();
    SND.wanted = null;                                // the music is off: only the film's own sounds

    this.makeTextures();
    this.cam = { fx: 760, fy: 170, s: 1.25 };
    this.sunP = 0;                                    // 0..1: how far the sun has climbed
    this.flagP = 0;                                   // 0..1: how far up the pole the flag is
    this.flareAmt = 0.15;
    this.follow = false;
    this.followOff = 60;
    this.birds = [];
    this.crowd = [];
    this.notes = [];

    this.world = this.add.container(0, 0).setDepth(0);
    this.fxl = this.add.container(0, 0).setDepth(3000);
    this.buildSky();
    this.buildSchool();
    this.buildYard();
    this.buildPole();
    this.buildCrowd();
    this.buildShafts();
    this.buildSun();
    this.buildScreenFx();
    this.buildFace();
    this.buildBars();
    this.buildDialog();
    this.buildSkip();
    this.sheet = this.add.rectangle(533, 300, 1066, 600, 0x000000, 1).setDepth(9000);

    UI.pushKeys(this, function (k) {
      if (k === "ENTER" || k === "SPACE") self.advance();
      else if (k === "ESC") self.finish();
    });
    this.input.on("pointerdown", function (p, over) {
      if (over && over.indexOf(self.skipZone) !== -1) return;
      self.advance();
    });
    this.events.once("shutdown", function () { if (self.anthemHandle) self.anthemHandle.stop(); });

    this.sunTween = this.tweens.add({ targets: this, sunP: 1, duration: 125000, ease: "Sine.easeOut" });
    this.run().catch(function (e) { if (window.console) console.error(e); self.finish(); });
  }

  /* =============================== the film =============================== */
  async run() {
    var F = FLAGTEXT, self = this;
    this.fade = 1;
    if (this.from === "start") {
      await this.wait(250);
      this.fadeFrom(1, 2400);
      this.barsTo(54, 1800);
      this.ambience(true);
      // wake-up shot: the sky and the sun, then the title card
      this.later(500, function () { SND.sfx("bird"); });
      this.camTo(760, 150, 1.12, 9000, "Sine.easeInOut");
      await this.card(F.card.title, F.card.place, F.card.clock, 4300);
      this.flock(400, 240, 6, 40, -4);
      this.camTo(640, 330, 0.85, 8500, "Sine.easeInOut");
      await this.say(F.open[0]);
      await this.say(F.open[1]);
      this.layout("walk");
      SND.sfx("step");
      await this.wait(500);
    } else {
      this.fadeFrom(1, 600);
      this.barsTo(54, 100);
      this.cutTo(600, 560, 0.95);
      this.layout("instant");
      this.ambience(true);
    }

    if (this.from === "start" || this.from === "yard") {
      this.murmurOn = true;
      SND.sfx("chime");
      await this.wait(700);
      this.camTo(600, 560, 0.95, 8000, "Sine.easeInOut");
      await this.say(F.call[0]);
      await this.say(F.call[1]);
      await this.say(F.groan);
      this.camTo(560, 650, 1.25, 4500, "Sine.easeInOut");
      await this.say(F.worry.replace("{me}", this.leaderName));
      this.murmurOn = false;
      this.camTo(600, 430, 1.9, 3500, "Sine.easeInOut");           // BIG BOSS Sugus, outside the doors
      await this.say(F.boss);
      // the bell: everyone straightens up
      SND.sfx("bell");
      this.crowdAttention();
      await this.wait(900);
      await this.say(F.bell);
      this.camTo(800, 520, 0.9, 5000, "Sine.easeInOut");
      SND.sfx("chime");
      await this.wait(500);
      await this.say(F.attention);
      this.dlgShow(false);
      await this.wait(700);
    }

    if (this.from !== "after") await this.anthem();
    else { this.flagP = 1; this.crowdAttention(); this.cutTo(700, 465, 0.7); }

    // after the anthem
    this.flareAmt = 0.5;
    this.camTo(700, 465, 0.7, 4000, "Sine.easeInOut");
    this.barsTo(54, 1500);
    await this.wait(700);
    await this.say(F.after[0]);
    await this.say(F.after[1]);
    await this.say(F.after[2].replace("{me}", this.leaderName));
    await this.say(F.after[3]);
    await this.say(F.after[4].replace("{me}", this.leaderName));
    this.dlgShow(false);
    this.dismiss();
    this.camTo(560, 430, 0.85, 6000, "Sine.easeInOut");
    await this.wait(4200);
    await this.chapter();
    this.finish();
  }

  // the flag goes up, the tune plays, the camera moves with it
  async anthem() {
    var F = FLAGTEXT, self = this;
    this.ambience(false);
    this.barsTo(70, 1600);
    var a = SND.anthem(1.3);
    this.anthemHandle = a;
    var beat = a.beat, base = 1300;               // the tune starts 1.3 seconds from now
    var at = function (sec, fn) { self.later(base + sec * 1000, fn); };
    var bar = function (n) { return (n - 1) * 4 * beat; };

    this.showTag(F.anthemTag);
    this.crowdSing(true);
    this.flareAmt = 0.25;
    this.camTo(790, 420, 0.95, base + 6500, "Sine.easeInOut");
    this.tweens.add({ targets: this, flagP: 1, duration: 44 * beat * 1000, delay: base, ease: "Linear" });
    // the rope on the pole, and the wind
    for (var k = 0; k < 44 * beat / 0.75; k++) at(k * 0.75, function () { SND.sfx("tick"); });
    for (var w = 0; w < 40 / 1.2; w++) at(w * 1.2 + 1, function () { SND.sfx("flutter"); });
    this.pullRope(true);

    at(1.2, function () { self.caption(F.captions[0], 5200); });
    at(5.6, function () { self.camTo(1010, 330, 1.3, 6500, "Sine.easeInOut"); });
    at(8, function () { self.follow = true; self.followOff = 80; });
    at(9.2, function () { self.caption(F.captions[1], 3200); });
    // cut: the face of the one you play as
    at(bar(5), function () { self.cut(); self.showFace(self.leaderId, 6.4); self.follow = false; });
    // cut: the whole row, sliding past
    at(bar(7), function () { self.cut(); self.hideFace(); self.cutTo(300, 590, 1.3); self.camTo(640, 500, 1.3, 6200, "Sine.easeInOut"); self.flock(380, 200, 5, 40, -3); });
    at(bar(7) + 1.4, function () { self.caption(F.captions[2], 3800); });
    // cut: the teacher, watching
    at(bar(9), function () { self.cut(); self.showFace("nette", 3.3); });
    // cut: back to the flag, tilting up against the sun
    at(bar(10), function () {
      self.cut(); self.hideFace();
      self.follow = true; self.followOff = 40;
      self.cutTo(960, self.flagY() + 40, 1.12);
      self.tweens.add({ targets: self, flareAmt: 1, duration: 5500, ease: "Sine.easeIn" });
    });
    // the last chord
    at(bar(12), function () {
      SND.sfx("crash");
      self.flashWhite(0.85, 2200);
      self.follow = false;
      self.flock(780, 340, 9, 30, -22);
      SND.sfx("bird");
      self.camTo(780, 330, 0.8, 7000, "Sine.easeInOut");
      self.tweens.add({ targets: self, flareAmt: 0.55, duration: 4000 });
    });
    await this.wait(base + a.dur * 1000 + 600);
    this.pullRope(false);
    this.crowdSing(false);
    this.hideTag();
    this.follow = false;
  }

  async chapter() {
    var F = FLAGTEXT;
    this.fadeTo(1, 1400);
    await this.wait(1500);
    this.world.setVisible(false);
    this.fxl.setVisible(false);
    SND.sfx("bell");
    await this.card2(F.chapter.number, F.chapter.name, 4200);
  }

  /* =============================== timing helpers =============================== */
  wait(ms) { var s = this; return new Promise(function (r) { s.time.delayedCall(ms, function () { if (!s.ended) r(); }); }); }

  // leave the film (it ended, or the player skipped it) and go on to the game
  finish() {
    if (this.ended) return;
    this.ended = true;
    var self = this, next = this.next;
    if (this.anthemHandle) this.anthemHandle.stop();
    SND.sfx("back");
    this.keyStack = [function () { }];
    this.fadeTo(1, 450);
    this.time.delayedCall(520, function () { self.scene.start(next.key, next.data); });
  }
  later(ms, fn) { this.time.delayedCall(ms, function () { if (!this.ended) fn(); }, [], this); }

  camTo(fx, fy, s, ms, ease) {
    if (this.camTw) this.camTw.stop();
    this.camTw = this.tweens.add({ targets: this.cam, fx: fx, fy: fy, s: s, duration: ms, ease: ease || "Sine.easeInOut" });
  }
  cutTo(fx, fy, s) { if (this.camTw) this.camTw.stop(); this.cam.fx = fx; this.cam.fy = fy; this.cam.s = s; }
  cut() { SND.sfx("whoosh"); this.flashWhite(0.35, 300); }

  /* =============================== textures =============================== */
  makeTextures() {
    var self = this;
    var add = function (key, w, h, draw) {
      if (self.textures.exists(key)) return;
      var cv = document.createElement("canvas"); cv.width = w; cv.height = h;
      draw(cv.getContext("2d"), w, h);
      self.textures.addCanvas(key, cv);
    };
    add("fl_glow", 128, 128, function (c, w, h) {
      var g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.25, "rgba(255,255,255,0.55)");
      g.addColorStop(0.6, "rgba(255,255,255,0.12)"); g.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    });
    add("fl_vig", 533, 300, function (c, w, h) {
      var g = c.createRadialGradient(w / 2, h / 2, h * 0.38, w / 2, h / 2, w * 0.62);
      g.addColorStop(0, "rgba(10,6,30,0)"); g.addColorStop(1, "rgba(10,6,30,0.72)");
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    });
    add("fl_note", 12, 16, function (c) {       // a little music note
      c.fillStyle = "#fff";
      c.fillRect(6, 1, 2, 11); c.fillRect(8, 1, 3, 2); c.fillRect(9, 3, 2, 2);
      c.fillRect(2, 10, 6, 4); c.fillRect(1, 11, 8, 2);
    });
  }

  /* =============================== the picture =============================== */
  buildSky() {
    var g = this.add.graphics(), y0 = -420, y1 = 432, n = 56;
    for (var i = 0; i < n; i++) {
      var t = i / (n - 1);
      g.fillStyle(flagRamp(FLAGCOLORS.sky, t), 1);
      g.fillRect(-500, y0 + i * (y1 - y0) / n, 2800, Math.ceil((y1 - y0) / n) + 1);
    }
    this.world.add(g);
    // a few stars still out at the top
    var st = this.add.graphics();
    for (var s = 0; s < 40; s++) {
      st.fillStyle(0xffffff, 0.25 + Math.random() * 0.4);
      st.fillRect(-200 + Math.random() * 2000, -380 + Math.random() * 320, 2, 2);
    }
    this.world.add(st);
    this.starG = st;
    // clouds, lit pink from underneath
    var self = this;
    [[120, 120, 1.2], [520, 60, 0.9], [980, 150, 1.4], [1350, 80, 1.0], [330, 215, 0.8], [800, 245, 0.7], [1180, 235, 0.9]].forEach(function (p, i) {
      var c = self.add.graphics().setPosition(p[0], p[1]);
      var sc = p[2];
      c.fillStyle(0xf39a95, 0.9); c.fillRoundedRect(-80 * sc, 6 * sc, 170 * sc, 16 * sc, 8 * sc);
      c.fillStyle(0xffd0b4, 0.95); c.fillRoundedRect(-60 * sc, -6 * sc, 120 * sc, 18 * sc, 9 * sc); c.fillRoundedRect(-20 * sc, -16 * sc, 70 * sc, 20 * sc, 10 * sc);
      c.fillStyle(0xfff0d8, 0.9); c.fillRoundedRect(-40 * sc, -8 * sc, 70 * sc, 8 * sc, 4 * sc);
      self.world.add(c);
      self.tweens.add({ targets: c, x: p[0] + (i % 2 ? -50 : 50), duration: 60000 + i * 6000, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    });
    // far hills and trees
    var h = this.add.graphics();
    h.fillStyle(0x6a5f98, 1);
    h.fillPoints([{ x: -400, y: 432 }, { x: -400, y: 380 }, { x: -120, y: 345 }, { x: 160, y: 372 }, { x: 420, y: 350 }, { x: 700, y: 378 }, { x: 960, y: 340 }, { x: 1300, y: 372 }, { x: 1600, y: 350 }, { x: 2000, y: 380 }, { x: 2300, y: 432 }], true);
    h.fillStyle(0x3f4a7a, 1);
    for (var k = -4; k < 26; k++) {
      var tx = k * 78 + (k * 37) % 30, ty = 404 + (k * 13) % 14, r = 34 + (k * 17) % 22;
      h.fillCircle(tx, ty, r); h.fillCircle(tx + 28, ty + 8, r * 0.8);
    }
    this.world.add(h);
  }

  buildSchool() {
    // INSIDE the multi-purpose dome. We look down the hall to its big open doors, where the sunrise comes in.
    // Outside the doors (the sky, the hills and the tree) is painted first; the hall's wall is painted over it
    // with a doorway cut out. To change the hall, edit the numbers here.
    var base = 432, ocx = 760, orx = 330, ory = 300;
    var archY = function (x) { var u = (x - ocx) / orx; return Math.abs(u) >= 1 ? base : base - ory * Math.sqrt(1 - u * u); };

    // the tree outside the doors, where BIG BOSS Sugus sits (his chair is added with the crowd)
    var tr = this.add.graphics();
    tr.fillStyle(0x4f8a5c, 1); tr.fillRect(330, 426, 900, 14);
    tr.fillStyle(0x1a1030, 0.3); tr.fillEllipse(590, 442, 170, 14);
    tr.fillStyle(0x4b3a3a, 1); tr.fillRect(520, 290, 20, 150);
    tr.fillStyle(0x2f5a56, 1); tr.fillCircle(530, 275, 64); tr.fillCircle(480, 315, 46); tr.fillCircle(585, 308, 50);
    tr.fillStyle(0x3f7a68, 1); tr.fillCircle(510, 252, 38);
    tr.fillStyle(0xffc98a, 0.3); tr.fillCircle(578, 282, 28);
    this.world.add(tr);

    // the wall, with the doorway
    var pts = [];
    for (var i = 0; i <= 56; i++) { var a = Math.PI * i / 56; pts.push({ x: ocx - Math.cos(a) * orx, y: base - Math.sin(a) * ory }); }
    var wall = pts.concat([{ x: 2300, y: base }, { x: 2300, y: -600 }, { x: -800, y: -600 }, { x: -800, y: base }]);
    var g = this.add.graphics();
    g.fillStyle(0x2b2a58, 1); g.fillPoints(wall, true);
    // panels in the wall (not across the doorway)
    g.lineStyle(2, 0x1f1e45, 0.7);
    for (var x = -720; x < 2300; x += 70) {
      var top = Math.abs(x - ocx) < orx ? archY(x) : base;
      if (Math.abs(x - ocx) < orx) g.lineBetween(x, 80, x, top - 2); else g.lineBetween(x, 80, x, base - 40);
    }
    g.fillStyle(0x3a3970, 1);
    g.fillRect(-800, base - 42, ocx - orx + 800, 42); g.fillRect(ocx + orx, base - 42, 1500, 42);       // the low wall
    // the doorframe, lit by the morning
    g.lineStyle(12, 0x56558f, 1);
    for (var k = 1; k < pts.length; k++) g.lineBetween(pts[k - 1].x, pts[k - 1].y, pts[k].x, pts[k].y);
    g.lineStyle(4, 0xffc98a, 0.7);
    for (var q = 30; q < pts.length; q++) g.lineBetween(pts[q - 1].x, pts[q - 1].y, pts[q].x, pts[q].y);
    // banners on both sides of the doors
    [[372, 0], [1292, 1]].forEach(function (p) {
      g.fillStyle(0xa51931, 1); g.fillRect(p[0], 150, 46, 196);
      g.fillStyle(0xe7c35a, 1); g.fillRect(p[0], 150, 46, 6); g.fillTriangle(p[0], 346, p[0] + 46, 346, p[0] + 23, 372);
      g.fillStyle(0xe7c35a, 1); g.fillCircle(p[0] + 23, 214, 14);
      g.fillStyle(0xa51931, 1); g.fillCircle(p[0] + 23, 214, 8);
    });
    // a basketball board on the wall
    g.fillStyle(0xf4f5f8, 1); g.fillRect(214, 190, 52, 36);
    g.lineStyle(2, 0xd9542a, 1); g.strokeRect(230, 208, 20, 14);
    // pillars
    [120, 320, 1200, 1400].forEach(function (px) {
      g.fillStyle(0x41407a, 1); g.fillRect(px - 24, 70, 48, base - 70);
      g.fillStyle(0x5a59a0, 1); g.fillRect(px - 24, 70, 8, base - 70);
      g.fillStyle(0x2d2c58, 1); g.fillRect(px - 30, 64, 60, 12); g.fillRect(px - 30, base - 14, 60, 14);
    });
    // the sign over the doors
    g.fillStyle(0x16153a, 1); g.fillRoundedRect(ocx - 155, 72, 310, 26, 5);
    g.lineStyle(2, 0xe7c35a, 1); g.strokeRoundedRect(ocx - 155, 72, 310, 26, 5);
    // the roof: dark steel, with beams, braces and big curved ribs
    g.fillStyle(0x16153a, 1); g.fillRect(-800, -600, 3200, 674);
    g.lineStyle(10, 0x4a4a85, 1);
    [60, 0, -70].forEach(function (y) { g.lineBetween(-800, y, 2300, y); });
    g.lineStyle(3, 0x4a4a85, 1);
    for (var z = -800; z < 2300; z += 90) { g.lineBetween(z, 60, z + 45, 0); g.lineBetween(z + 45, 0, z + 90, 60); }
    for (var h = -800; h < 2300; h += 180) g.lineBetween(h, 0, h, -70);
    g.lineStyle(8, 0x56558f, 0.9); g.strokeEllipse(760, 450, 2100, 1000);
    g.lineStyle(6, 0x4a4a85, 0.9); g.strokeEllipse(760, 450, 2700, 1400);
    this.world.add(g);
    // the lamps under the roof
    for (var l = 0; l < 17; l++) {
      var lx = -300 + l * 130;
      var lamp = this.add.graphics(); lamp.fillStyle(0xffe9a8, 1); lamp.fillRect(lx - 14, 62, 28, 8);
      var glow = this.add.image(lx, 74, "fl_glow").setBlendMode(Phaser.BlendModes.ADD).setTint(0xffd890).setScale(1.2).setAlpha(0.45);
      this.world.add(lamp); this.world.add(glow);
    }
    var sign = UI.text(this, ocx, 86, "MULTI-PURPOSE DOME", 9, "#ffd98a").setOrigin(0.5);
    this.world.add(sign);
  }

  buildYard() {
    // the polished wooden floor of the court
    var g = this.add.graphics(), y0 = 432, y1 = 960, n = 32;
    for (var i = 0; i < n; i++) {
      g.fillStyle(flagMix(0xc99a60, 0x7d5636, i / (n - 1)), 1);
      g.fillRect(-800, y0 + i * (y1 - y0) / n, 3200, Math.ceil((y1 - y0) / n) + 1);
    }
    g.lineStyle(2, 0x000000, 0.07);                                                  // boards running toward the doors
    for (var b = -16; b <= 16; b++) { var x0 = 760 + b * 46; g.lineBetween(x0, 432, 760 + (x0 - 760) * 4.85, 960); }
    g.lineStyle(3, 0xffffff, 0.38); g.strokeEllipse(760, 760, 1200, 300);               // the lines of the court
    g.lineBetween(-100, 760, 1620, 760);
    g.fillStyle(0xd9b585, 1); g.fillEllipse(1010, 580, 190, 46);                         // the stand of the flagpole
    g.fillStyle(0xeccfa0, 1); g.fillEllipse(1010, 576, 170, 38);
    this.world.add(g);
    // the morning on the floor
    this.patch = this.add.image(760, 520, "fl_glow").setBlendMode(Phaser.BlendModes.ADD).setTint(0xffc070).setScale(7, 2.6).setAlpha(0.35);
    this.world.add(this.patch);
  }

  // slanting beams of sunlight from the doors (drawn over everything; they only add light)
  buildShafts() {
    var g = this.add.graphics().setBlendMode(Phaser.BlendModes.ADD);
    for (var i = 0; i < 6; i++) {
      var xa = 500 + i * 100, xb = xa + 46 + (i % 2) * 24;
      g.fillStyle(0xffe6b0, 0.06 + (i % 3) * 0.02);
      g.fillPoints([{ x: xa, y: 150 }, { x: xb, y: 150 }, { x: xb - 260 + i * 18, y: 760 }, { x: xa - 360 + i * 18, y: 760 }], true);
    }
    this.world.add(g);
    this.shafts = g;
  }

  buildPole() {
    this.poleX = 1010;
    var g = this.add.graphics();
    g.fillStyle(0x000000, 0.22); g.fillTriangle(1006, 575, 1014, 575, 640, 612);       // long shadow
    g.fillStyle(0xcfd3da, 1); g.fillRect(1006, 118, 8, 458);
    g.fillStyle(0xffffff, 0.8); g.fillRect(1006, 118, 2, 458);
    g.fillStyle(0x8f95a3, 1); g.fillRect(1012, 118, 2, 458);
    g.fillStyle(0xffd24a, 1); g.fillCircle(1010, 112, 8);
    g.fillStyle(0xfff3b0, 1); g.fillCircle(1008, 109, 3);
    g.fillStyle(0x9a8f7a, 1); g.fillRect(996, 566, 28, 12);
    g.lineStyle(1, 0xe8e0c8, 1); g.lineBetween(1018, 122, 1018, 566);               // the rope
    this.world.add(g);
    this.flagG = this.add.graphics();
    this.world.add(this.flagG);
    this.drawFlag(0);
  }

  flagY() { return 440 - 312 * this.flagP; }

  drawFlag(t) {
    var g = this.flagG, W0 = 168, H0 = 112, N = 42, sw = W0 / N;
    var x0 = this.poleX + 4, y0 = this.flagY();
    var wind = 0.55 + 0.45 * Math.sin(t * 0.6);
    g.clear();
    for (var i = 0; i < N; i++) {
      var u = i / (N - 1), amp = (2 + 10 * u) * (0.5 + 0.5 * wind);
      var ph = t * 5.4 - i * 0.43, off = Math.sin(ph) * amp, x = x0 + i * sw;
      FLAGCOLORS.stripes.forEach(function (s) {
        g.fillStyle(s[2], 1);
        g.fillRect(x, y0 + off + s[0] * H0, sw + 1, (s[1] - s[0]) * H0 + 1);
      });
      var sh = Math.cos(ph) * u;
      g.fillStyle(sh > 0 ? 0xffffff : 0x000000, Math.abs(sh) * (sh > 0 ? 0.2 : 0.3));
      g.fillRect(x, y0 + off, sw + 1, H0);
    }
  }

  buildSun() {
    this.sun = this.add.container(790, 380);
    this.rays = this.add.graphics();
    this.rays.setBlendMode(Phaser.BlendModes.ADD);
    for (var i = 0; i < 14; i++) {
      var a = i * Math.PI * 2 / 14, w = 0.045 + (i % 3) * 0.02;
      this.rays.fillStyle(0xffe6a8, 0.11);
      this.rays.fillTriangle(0, 0, Math.cos(a - w) * 1500, Math.sin(a - w) * 1500, Math.cos(a + w) * 1500, Math.sin(a + w) * 1500);
    }
    this.glowA = this.add.image(0, 0, "fl_glow").setBlendMode(Phaser.BlendModes.ADD).setTint(0xffb860).setScale(9).setAlpha(0.8);
    this.glowB = this.add.image(0, 0, "fl_glow").setBlendMode(Phaser.BlendModes.ADD).setTint(0xfff0c0).setScale(3.2).setAlpha(0.95);
    var disk = this.add.graphics();
    disk.fillStyle(0xfff6d0, 1); disk.fillCircle(0, 0, 30);
    disk.fillStyle(0xffffff, 1); disk.fillCircle(-5, -5, 17);
    this.sun.add([this.rays, this.glowA, this.glowB, disk]);
    this.world.addAt(this.sun, 2);               // behind the building, the trees and the people
  }

  buildCrowd() {
    var self = this, lead = this.leaderId;
    var names = ["student1", "student2", "student3", "student4"];
    // every friend is here. The one you play as stands in the middle of the front row.
    var heroes = Object.keys(D.heroes).filter(function (id) { return id !== lead; });
    heroes.splice(Math.floor(heroes.length / 2), 0, lead);
    var others = ["yaya", "chaem", "thanet", "new", "jo"];
    var rows = [
      { y: 506, h: 72, x0: 300, step: 44, n: 14 },
      { y: 548, h: 82, x0: 280, step: 50, n: 12 },
      { y: 600, h: 94, x0: 262, step: 56, n: 11, named: others },
      { y: 656, h: 108, x0: 250, step: 62, n: heroes.length, named: heroes }
    ];
    rows.forEach(function (r, ri) {
      var pick = 0;
      for (var i = 0; i < r.n; i++) {
        var key = names[(i * 3 + ri * 2) % 4], h = r.h, isLead = false;
        if (ri === 3) { key = r.named[i]; isLead = key === lead; if (key === "manggon") h = r.h * 1.2; if (isLead) h = r.h * 1.1; }
        else if (r.named && i % 2 === 1 && pick < r.named.length) key = r.named[pick++];
        var tx = r.x0 + i * r.step + (ri % 2 && ri < 3 ? r.step * 0.25 : 0);
        self.addStudent(key, tx, r.y, h, ri, isLead);
      }
    });
    // First's pets
    this.lek = this.addStudent("lek", 250 + heroes.length * 62 + 6, 662, 44, 3, false);
    this.drago = this.addStudent("drago", 250 + heroes.length * 62 + 64, 640, 40, 3, false);
    // the teachers, and the two who raise the flag
    this.teacher = this.addStudent("nette", 880, 602, 104, 9, false, true);
    this.teacher2 = this.addStudent("supinij", 928, 594, 100, 9, false, true);
    this.raiserA = this.addStudent("student2", 982, 598, 96, 9, false, true);
    this.raiserB = this.addStudent("student3", 1042, 602, 98, 9, false, true);
    this.raiserA.img.setFlipX(false); this.raiserB.img.setFlipX(true);
    // BIG BOSS Sugus does not stand. He sits in his chair, in the shade of the big tree.
    this.boss = this.addStudent("sugus_chair", 590, 442, 62, 9, false, true);
    this.boss.sit = true;
    this.boss.img.setTint(0xd8cce0);
    // back to front
    this.crowd.sort(function (a, b) { return a.y - b.y; });
    this.crowd.forEach(function (c) { self.world.add(c.shadow); self.world.add(c.img); });
    this.layout("hide");
  }

  addStudent(key, x, y, targetH, row, isLeader, fixed) {
    var th = this.textures.get(key).getSourceImage().height;
    var sc = targetH / th;
    var shadow = this.add.ellipse(0, 0, targetH * 0.5, targetH * 0.1, 0x1a1030, 0.32);
    var img = this.add.image(0, 0, key).setOrigin(0.5, 1).setScale(sc).setTint(0xffe2c4);
    var c = { key: key, img: img, shadow: shadow, sc: sc, x: x, y: y, row: row, h: targetH, leader: !!isLeader, fixed: !!fixed, th: th };
    this.crowd.push(c);
    return c;
  }

  // mode "hide": the students wait off to the left; "walk": they walk in and line up; "instant": already in line
  layout(mode) {
    var self = this;
    this.crowd.forEach(function (c, i) {
      c.img.setPosition(c.x, c.y); c.shadow.setPosition(c.x - c.h * 0.2, c.y - 2);
      if (c.fixed || mode === "instant") return;
      c.img.x = -260 - (i % 9) * 40; c.shadow.x = c.img.x - c.h * 0.2;
      if (mode === "hide") return;
      var dur = 2600 + (i * 83) % 1500, delay = (i * 137) % 1600;
      self.tweens.add({ targets: c.img, x: c.x, duration: dur, delay: delay, ease: "Sine.easeOut" });
      self.tweens.add({ targets: c.shadow, x: c.x - c.h * 0.2, duration: dur, delay: delay, ease: "Sine.easeOut" });
      self.tweens.add({ targets: c.img, scaleY: c.sc * 0.94, duration: 170, delay: delay, yoyo: true, repeat: Math.floor(dur / 340), ease: "Sine.easeInOut",
        onComplete: function () { c.img.setScale(c.sc); self.idleBob(c); } });
      self.later(delay + dur * 0.4, function () { SND.sfx("step"); });
    });
    if (mode === "walk") for (var s = 0; s < 8; s++) this.later(300 + s * 520, function () { SND.sfx("step"); });
    [this.teacher, this.teacher2, this.boss].forEach(function (c) { self.idleBob(c); });
  }

  idleBob(c) {
    if (c.bob) c.bob.stop();
    c.img.setScale(c.sc);
    c.bob = this.tweens.add({ targets: c.img, scaleY: c.sc * 1.04, duration: 800 + (c.x * 7) % 500, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
  }

  crowdAttention() {                          // snap to attention: a tiny jump, and then no more fidgeting
    var self = this;
    this.crowd.forEach(function (c) {
      if (c.sit) return;
      if (c.bob) c.bob.stop();
      c.img.setScale(c.sc);
      self.tweens.add({ targets: c.img, y: c.y - 6, duration: 90, yoyo: true, onComplete: function () { c.img.y = c.y; } });
    });
  }

  crowdSing(on) {
    var self = this;
    if (this.singEv) { this.singEv.remove(false); this.singEv = null; }
    if (!on) return;
    this.singEv = this.time.addEvent({
      delay: 520, loop: true, callback: function () {
        var c = self.crowd[Phaser.Math.Between(0, self.crowd.length - 1)];
        if (c.sit) return;
        var n = self.add.image(c.x, c.y - c.h, "fl_note").setScale(1.7 * (c.h / 90)).setTint(0xffe9a0).setAlpha(0);
        self.world.add(n);
        self.tweens.add({ targets: n, y: c.y - c.h - 70, x: c.x + Phaser.Math.Between(-18, 18), alpha: { from: 0.9, to: 0 }, duration: 2400, ease: "Sine.easeOut", onComplete: function () { n.destroy(); } });
      }
    });
  }

  pullRope(on) {
    var self = this;
    if (this.ropeEv) { this.ropeEv.remove(false); this.ropeEv = null; }
    if (!on) return;
    this.ropeEv = this.time.addEvent({
      delay: 1500, loop: true, callback: function () {
        [self.raiserA, self.raiserB].forEach(function (c, i) {
          self.tweens.add({ targets: c.img, scaleY: c.sc * 0.93, scaleX: c.sc * 1.03, duration: 260, delay: i * 120, yoyo: true, ease: "Sine.easeInOut" });
        });
      }
    });
  }

  dismiss() {                                 // "Dismissed": everybody walks back to the building
    var self = this;
    SND.sfx("step");
    this.crowd.forEach(function (c, i) {
      if (c.fixed || c.sit) return;
      var dur = 3800 + (i * 91) % 1800, delay = 400 + (i * 113) % 1400;
      self.idleBob(c);
      self.tweens.add({ targets: c.img, x: 760, y: c.y - 120, alpha: 0, scale: c.sc * 0.55, duration: dur, delay: delay, ease: "Sine.easeIn" });
      self.tweens.add({ targets: c.shadow, x: 760, alpha: 0, duration: dur, delay: delay, ease: "Sine.easeIn" });
    });
    for (var s = 0; s < 10; s++) this.later(s * 380, function () { SND.sfx("step"); });
  }

  /* birds */
  flock(x, y, n, vx, vy) {
    for (var i = 0; i < n; i++) {
      var g = this.add.graphics();
      this.world.add(g);
      this.birds.push({ g: g, x: x - i * 26 - Math.random() * 20, y: y + (i % 3) * 18 - Math.random() * 30, vx: vx * (0.9 + Math.random() * 0.25), vy: vy, ph: Math.random() * 6, sc: 0.8 + Math.random() * 0.6 });
    }
    if (n) SND.sfx("bird");
  }

  /* screen-space light and dust */
  buildScreenFx() {
    var self = this;
    this.motes = [];
    for (var i = 0; i < 44; i++) {
      var m = this.add.image(Math.random() * 1066, Math.random() * 600, "fl_glow").setBlendMode(Phaser.BlendModes.ADD).setTint(i % 3 ? 0xffe3a0 : 0xffc890);
      var sc = 0.03 + Math.random() * 0.09;
      m.setScale(sc);
      this.motes.push({ o: m, vx: 6 + Math.random() * 14, vy: -(3 + Math.random() * 10), ph: Math.random() * 6, a: 0.25 + Math.random() * 0.5 });
      this.fxl.add(m);
    }
    // lens flare ghosts: they line up along the line from the sun through the middle of the picture
    this.flares = [];
    [[0.45, 0x9ad0ff, 1.1], [0.8, 0xffd080, 0.7], [1.25, 0xff9a70, 1.5], [1.7, 0xa8ffd0, 0.8], [2.1, 0xffe0a0, 2.2]].forEach(function (p) {
      var f = self.add.image(0, 0, "fl_glow").setBlendMode(Phaser.BlendModes.ADD).setTint(p[1]);
      self.fxl.add(f);
      self.flares.push({ o: f, k: p[0], sc: p[2] });
    });
    this.streak = this.add.image(0, 0, "fl_glow").setBlendMode(Phaser.BlendModes.ADD).setTint(0xffd8a0);
    this.fxl.add(this.streak);
    this.warm = this.add.rectangle(533, 300, 1066, 600, 0xff8a40, 0.06).setBlendMode(Phaser.BlendModes.ADD).setDepth(3600);
    this.vig = this.add.image(533, 300, "fl_vig").setDisplaySize(1066, 600).setDepth(3800);
    this.white = this.add.rectangle(533, 300, 1068, 602, 0xffffff, 0).setBlendMode(Phaser.BlendModes.ADD).setDepth(8900);
  }

  buildFace() {
    this.face = this.add.container(0, 0).setDepth(3500).setVisible(false);
    this.faceRays = null;
  }

  showFace(id, seconds) {
    var self = this, key = id;
    this.face.removeAll(true);
    this.face.setVisible(true);
    var g = this.add.graphics();
    for (var i = 0; i < 40; i++) { g.fillStyle(flagRamp(FLAGCOLORS.sky, 0.45 + 0.55 * i / 39), 1); g.fillRect(0, i * 15, 1066, 16); }
    this.face.add(g);
    var rays = this.add.graphics().setPosition(800, 120).setBlendMode(Phaser.BlendModes.ADD);
    for (var r = 0; r < 12; r++) {
      var a = r * Math.PI / 6, w = 0.05;
      rays.fillStyle(0xffe6a8, 0.1);
      rays.fillTriangle(0, 0, Math.cos(a - w) * 1500, Math.sin(a - w) * 1500, Math.cos(a + w) * 1500, Math.sin(a + w) * 1500);
    }
    this.faceRays = rays;
    this.face.add(rays);
    var glow = this.add.image(800, 120, "fl_glow").setBlendMode(Phaser.BlendModes.ADD).setTint(0xffc070).setScale(8).setAlpha(0.8);
    this.face.add(glow);
    for (var b = 0; b < 12; b++) {            // soft round lights far behind
      var bo = this.add.image(120 + Math.random() * 820, 90 + Math.random() * 400, "fl_glow").setBlendMode(Phaser.BlendModes.ADD).setTint(0xffd8a8).setScale(0.8 + Math.random() * 1.6).setAlpha(0.18);
      this.face.add(bo);
      this.tweens.add({ targets: bo, x: bo.x + 40, y: bo.y - 30, alpha: 0.05, duration: 3000 + b * 400, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    }
    var tex = this.textures.get(key).getSourceImage();
    var big = 470 / tex.width;                       // a close-up: head and shoulders, the rest hidden by the bottom bar
    var img = this.add.image(533, 150, key).setOrigin(0.5, 0).setScale(big);
    this.face.add(img);
    this.tweens.add({ targets: img, scale: big * 1.1, y: 138, duration: seconds * 1000, ease: "Sine.easeInOut" });
    // a band of light sweeping over
    var sweep = this.add.rectangle(-200, 300, 120, 700, 0xffffff, 0.12).setAngle(14).setBlendMode(Phaser.BlendModes.ADD);
    this.face.add(sweep);
    this.tweens.add({ targets: sweep, x: 1300, duration: seconds * 900, ease: "Sine.easeInOut" });
    this.faceImg = img;
  }

  hideFace() { this.face.setVisible(false); this.faceRays = null; }

  buildBars() {
    this.barH = 0;
    this.barTop = this.add.rectangle(533, 0, 1070, 200, 0x000000, 1).setOrigin(0.5, 1).setDepth(8500);
    this.barBot = this.add.rectangle(533, 600, 1070, 200, 0x000000, 1).setOrigin(0.5, 0).setDepth(8500);
    this.barsTo(0, 1);
    this.tagObjs = [];
  }

  barsTo(h, ms) {
    if (this.barTw) this.barTw.stop();
    var self = this;
    this.barTw = this.tweens.add({ targets: this, barH: h, duration: ms, ease: "Sine.easeInOut", onUpdate: function () { self.applyBars(); } });
    this.applyBars();
  }
  applyBars() { this.barTop.y = this.barH; this.barBot.y = 600 - this.barH; }

  /* the black sheet that fades everything in and out. It is a full-size black rectangle, so wide.js also dims the
     screen beside the picture along with it. */
  fadeFrom(a, ms) {
    if (!this.sheet) this.sheet = this.add.rectangle(533, 300, 1066, 600, 0x000000, a).setDepth(9000);
    this.sheet.setAlpha(a);
    this.tweens.add({ targets: this.sheet, alpha: 0, duration: ms, ease: "Sine.easeInOut" });
  }
  fadeTo(a, ms) {
    if (!this.sheet) this.sheet = this.add.rectangle(533, 300, 1066, 600, 0x000000, 0).setDepth(9000);
    this.tweens.add({ targets: this.sheet, alpha: a, duration: ms, ease: "Sine.easeInOut" });
  }
  flashWhite(a, ms) {
    this.white.setAlpha(a);
    this.tweens.add({ targets: this.white, alpha: 0, duration: ms, ease: "Quad.easeOut" });
  }

  /* title cards */
  card(title, place, clock, ms) {
    var self = this, k = [];
    var t1 = UI.text(this, 533, 255, title, 28, "#ffffff", { stroke: "#1a1030", strokeThickness: 8 }).setOrigin(0.5).setAlpha(0).setDepth(9100);
    var ln = this.add.rectangle(533, 292, 340, 3, 0xffd866, 1).setDepth(9100).setScale(0.02, 1);
    var t2 = UI.text(this, 533, 320, place, 12, "#ffd866", { stroke: "#1a1030", strokeThickness: 5 }).setOrigin(0.5).setAlpha(0).setDepth(9100);
    var t3 = UI.text(this, 533, 350, clock, 14, "#ffffff", { stroke: "#1a1030", strokeThickness: 5, raw: true }).setOrigin(0.5).setAlpha(0).setDepth(9100);
    this.tweens.add({ targets: t1, alpha: 1, y: 250, duration: 1200, delay: 300, ease: "Sine.easeOut" });
    this.tweens.add({ targets: ln, scaleX: 1, duration: 1100, delay: 500, ease: "Sine.easeOut" });
    this.tweens.add({ targets: [t2, t3], alpha: 1, duration: 900, delay: 1100 });
    SND.sfx("ok");
    return new Promise(function (res) {
      self.time.delayedCall(ms - 1100, function () {
        self.tweens.add({ targets: [t1, t2, t3, ln], alpha: 0, duration: 1000, onComplete: function () { [t1, t2, t3, ln].forEach(function (o) { o.destroy(); }); } });
      });
      self.time.delayedCall(ms, function () { if (!self.ended) res(); });
    });
  }

  card2(small, big, ms) {
    var self = this;
    var t0 = UI.text(this, 533, 262, small, 12, "#ffd866", { stroke: "#1a1030", strokeThickness: 5 }).setOrigin(0.5).setAlpha(0).setDepth(9100);
    var t1 = UI.text(this, 533, 306, big, 26, "#ffffff", { stroke: "#1a1030", strokeThickness: 8 }).setOrigin(0.5).setAlpha(0).setDepth(9100);
    var ln = this.add.rectangle(533, 344, 380, 3, 0xffd866, 1).setDepth(9100).setScale(0.02, 1);
    this.tweens.add({ targets: t0, alpha: 1, duration: 900, delay: 400 });
    this.tweens.add({ targets: t1, alpha: 1, duration: 1200, delay: 900 });
    this.tweens.add({ targets: ln, scaleX: 1, duration: 1200, delay: 1000, ease: "Sine.easeOut" });
    return new Promise(function (res) {
      self.time.delayedCall(ms, function () { if (!self.ended) res(); });
    });
  }

  showTag(text) {
    var t = UI.text(this, 76, 82, text, 9, "#ffd866", { stroke: "#1a1030", strokeThickness: 4 }).setOrigin(0, 0.5).setAlpha(0).setDepth(8650);
    var ln = this.add.rectangle(76, 96, Math.max(60, t.width), 2, 0xffd866, 0.9).setOrigin(0, 0.5).setDepth(8650).setScale(0.02, 1);
    this.tweens.add({ targets: t, alpha: 1, duration: 1200, delay: 1200 });
    this.tweens.add({ targets: ln, scaleX: 1, duration: 1200, delay: 1200 });
    this.tagObjs = [t, ln];
  }
  hideTag() {
    this.tagObjs.forEach(function (o) { o.scene && o.scene.tweens.add({ targets: o, alpha: 0, duration: 900, onComplete: function () { o.destroy(); } }); });
    this.tagObjs = [];
  }

  caption(text, ms) {
    var t = UI.text(this, 533, 500, text, 10, "#ffffff", { stroke: "#1a1030", strokeThickness: 5, align: "center", wordWrap: { width: 820 } }).setOrigin(0.5).setAlpha(0).setDepth(8650);
    this.tweens.add({ targets: t, alpha: 1, duration: 700 });
    this.time.delayedCall(ms, function () { t.scene && t.scene.tweens.add({ targets: t, alpha: 0, duration: 800, onComplete: function () { t.destroy(); } }); });
  }

  ambience(on) {
    var self = this;
    if (this.ambEv) { this.ambEv.remove(false); this.ambEv = null; }
    if (!on) return;
    var n = 0;
    this.ambEv = this.time.addEvent({
      delay: 1100, loop: true, callback: function () {
        n++;
        if (n % 3 === 0) SND.sfx("bird");
        if (n % 2 === 0) SND.sfx("flutter");
        if (self.murmurOn && n % 1 === 0) SND.sfx("murmur");
      }
    });
  }

  /* =============================== dialogue =============================== */
  buildDialog() {
    var D0 = 8600;
    this.dlgObjs = [];
    var add = function (o) { o.setDepth(D0); return o; };
    this.dlgPanel = add(UI.panel(this, 63, 436, 940, 100, { alpha: 0.9 }));
    this.dlgPort = add(UI.panel(this, 75, 446, 80, 80, { fill: 0x2a2a52 }));
    this.dlgFace = add(this.add.image(115, 486, "pk_face"));
    this.dlgNameBox = add(UI.panel(this, 168, 420, 170, 26, { fill: 0x2a2a52 }));
    this.dlgName = add(UI.text(this, 253, 433, "", 9, UI.GOLD).setOrigin(0.5));
    this.dlgText = add(UI.text(this, 172, 460, "", 11, "#ffffff", { wordWrap: { width: 800 }, lineSpacing: 8 }));
    this.dlgArrow = add(this.add.triangle(978, 520, 0, 0, 14, 0, 7, 9, 0xffd866));
    this.dlgObjs = [this.dlgPanel, this.dlgPort, this.dlgFace, this.dlgNameBox, this.dlgName, this.dlgText, this.dlgArrow];
    this.hintText = UI.text(this, 533, 572, FLAGTEXT.hint, 7, "#8f95b2", { align: "center" }).setOrigin(0.5).setDepth(8650).setAlpha(0);
    this.dlgFaded = [this.dlgPanel, this.dlgText, this.hintText];
    [this.dlgPanel, this.dlgText, this.dlgArrow].forEach(function (o) { o.setAlpha(0); });
    [this.dlgNameBox, this.dlgName, this.dlgPort, this.dlgFace].forEach(function (o) { o.setVisible(false); });
    this.dlgOn = false;
  }

  dlgShow(on) {
    if (this.dlgOn === on) return;
    this.dlgOn = on;
    var self = this;
    this.tweens.add({ targets: [this.dlgPanel, this.dlgText], alpha: on ? 1 : 0, duration: 260 });
    this.tweens.add({ targets: this.hintText, alpha: on ? 0.8 : 0, duration: 260 });
    if (!on) {
      [this.dlgNameBox, this.dlgName, this.dlgPort, this.dlgFace].forEach(function (o) { o.setVisible(false); });
      this.dlgArrow.setAlpha(0);
    }
  }

  say(raw) {
    var self = this;
    return new Promise(function (resolve) {
      if (self.ended) return;
      var m = /^([A-Za-z]{1,10}):\s*(.+)$/.exec(raw);
      var speaker = m ? m[1] : null, text = m ? m[2] : raw;
      var faceKey = speaker && self.textures.exists(speaker.toLowerCase() + "_face") ? speaker.toLowerCase() + "_face" : null;
      self.dlgShow(true);
      self.dlgNameBox.setVisible(!!speaker); self.dlgName.setVisible(!!speaker);
      self.dlgPort.setVisible(!!faceKey); self.dlgFace.setVisible(!!faceKey);
      self.dlgName.setText(speaker ? speaker.toUpperCase() : "");
      if (faceKey) {
        self.dlgFace.setTexture(faceKey);
        var src = self.textures.get(faceKey).getSourceImage();
        self.dlgFace.setScale(72 / Math.max(src.width, src.height));
      }
      self.dlgText.setX(faceKey ? 172 : 96);
      self.dlgText.setWordWrapWidth(faceKey ? 800 : 880);
      self.dlgArrow.setAlpha(0);
      var cur = { typed: false, timer: null, ctl: null };
      cur.finish = function () {
        if (cur.timer) cur.timer.remove(false);
        if (self.cur === cur) self.cur = null;
        self.dlgArrow.setAlpha(0);
        resolve();
      };
      cur.ctl = UI.typewrite(self, self.dlgText, text, {
        speed: 26,
        onDone: function () {
          cur.typed = true;
          self.dlgArrow.setAlpha(1);
          cur.timer = self.time.delayedCall(Math.max(1900, text.length * 42 + 900), cur.finish);
        }
      });
      self.cur = cur;
    });
  }

  advance() {
    var c = this.cur;
    if (!c || this.ended) return;
    if (!c.typed) c.ctl.skip(); else c.finish();
  }

  buildSkip() {
    var t = UI.text(this, 1040, 28, FLAGTEXT.skip + " >>", 9, "#ffffff", { stroke: "#1a1030", strokeThickness: 4 }).setOrigin(1, 0.5).setDepth(8700).setAlpha(0.75);
    this.skipZone = this.add.rectangle(985, 28, 150, 50, 0xffffff, 0.001).setDepth(8710);
    this.skipZone.setInteractive({ useHandCursor: true });
    var self = this;
    this.skipZone.on("pointerdown", function () { self.finish(); });
    this.skipZone.on("pointerover", function () { t.setAlpha(1); });
    this.skipZone.on("pointerout", function () { t.setAlpha(0.75); });
  }

  /* =============================== frame by frame =============================== */
  update(time, delta) {
    var dt = Math.min(0.1, delta / 1000);
    this.t += dt;
    var cam = this.cam, w = this.world, t = this.t;

    if (this.follow) {
      var target = this.flagY() + this.followOff;
      cam.fy += (target - cam.fy) * Math.min(1, dt * 1.5);
      cam.fx += (1000 - cam.fx) * Math.min(1, dt * 0.8);
    }
    w.setScale(cam.s);
    w.setPosition(533 - cam.s * cam.fx + Math.sin(t * 0.8) * 1.3, 300 - cam.s * cam.fy + Math.cos(t * 0.63) * 1.1);

    // the sun climbs, the rays turn
    var sy = 392 - 160 * this.sunP;
    this.sun.setPosition(790, sy);
    this.rays.rotation += dt * 0.01;
    var pulse = 1 + Math.sin(t * 1.3) * 0.04;
    this.glowA.setScale(9 * pulse); this.glowB.setScale(3.2 * (1 + Math.sin(t * 2.1) * 0.03));
    this.patch.setAlpha(0.3 + this.sunP * 0.2);
    this.shafts.setAlpha(0.55 + 0.35 * Math.sin(t * 0.5) + this.sunP * 0.3);
    this.starG.setAlpha(Math.max(0, 1 - this.sunP * 1.6));
    this.warm.setAlpha(0.04 + this.sunP * 0.05);

    this.drawFlag(t);
    if (this.faceRays) this.faceRays.rotation += dt * 0.03;

    // birds
    for (var i = this.birds.length - 1; i >= 0; i--) {
      var b = this.birds[i];
      b.x += b.vx * dt; b.y += b.vy * dt + Math.sin(t * 2 + b.ph) * 0.2; b.ph += dt * 9;
      var wing = Math.sin(b.ph) * 6 * b.sc;
      b.g.clear();
      if (b.x > 450 && b.x < 1080 && b.y > 150 && b.y < 425) {          // they are outside: seen only through the doors
        b.g.lineStyle(2, 0x1d1a3d, 0.9);
        b.g.lineBetween(b.x - 9 * b.sc, b.y + wing, b.x, b.y); b.g.lineBetween(b.x, b.y, b.x + 9 * b.sc, b.y + wing);
      }
      if (b.x > 2000 || b.y < -500) { b.g.destroy(); this.birds.splice(i, 1); }
    }

    // dust in the light
    var vis = Math.max(0.2, 0.3 + this.flareAmt * 0.7);
    this.motes.forEach(function (m) {
      m.o.x += m.vx * dt; m.o.y += m.vy * dt + Math.sin(t + m.ph) * 0.15;
      if (m.o.x > 1090) m.o.x = -20; if (m.o.y < -20) m.o.y = 620;
      m.o.setAlpha(m.a * (0.55 + 0.45 * Math.sin(t * 1.4 + m.ph)) * vis);
    });

    // lens flare: from the sun, through the middle of the picture
    var sx = w.x + cam.s * 790, syScreen = w.y + cam.s * sy;
    var dx = 533 - sx, dy = 300 - syScreen, dist = Math.sqrt(dx * dx + dy * dy);
    var inView = Math.max(0, 1 - dist / 950) * (this.face.visible ? 0 : 1);
    var amt = this.flareAmt * inView;
    this.flares.forEach(function (f) {
      f.o.setPosition(sx + dx * f.k, syScreen + dy * f.k).setScale(f.sc * 0.55).setAlpha(0.35 * amt);
    });
    this.streak.setPosition(sx, syScreen).setScale(16, 0.35).setAlpha(0.5 * amt);
  }
}
