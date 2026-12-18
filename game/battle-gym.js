// battle-gym.js - Teacher Kongpandin's fight (English, Building 2 room 224; he lives in the gym).
// Same grid and rules as scene-battle.js. His three skills:
//   WEIGHT TRAINING  he throws a dumbbell at a friend: press when the arrow is in the green. Every good rep takes damage away.
//   DEADLIFT         a barbell lands in front of a friend: press again and again to lift it in time. Lifted = no damage.
//   MOTORCYCLE       he rides at a friend and back again, like PK on the black PCX. Nothing to press.
// The exercises are played in HIS turn by whoever plays the friend he picked (online: their result is sent to everybody, see
// COOP.mini in coop.js). How hard they are: "gym" in D.difficulty.

BATTLE_STAGES.kongpandin = {
  def: function () { return D.gymBoss; },
  he: true,
  hpKey: "gymHp",
  hasPet: false,
  wonKey: "wonGym",
  back: ["Corridor", { floor: 2, spawn: "room", room: 4 }],
  wall: { key: "dumbrack", title: "DUMBBELL RACK" },
  broken: "Broken gym things",
  plan: "planKongpandin",
  act: "kongpandinAttack",
  paint: "paintGym",
  mood: "ROOM 224: ENGLISH AND GYM",
  moodTalk: "BLAH BLAH... HE TAKES +50%",
  moodDog: "HE CAN ONLY SEE THE DOG!",
  moodExam: "ENGLISH TEST! GET OFF THE '!' SQUARES!",
  moodSerious: "BEAST MODE",
  examTag: ["ENGLISH TEST!", "#c0392b", "TEST"],
  examHere: "!  THE ENGLISH TEST HITS HERE!",
  foeLine: "FIGHTING FOR THE TEACHER",
  down: "Teacher Kongpandin sits down on his bench.",
  dogTag: "KONGPANDIN MUST ATTACK HIM",
  dogReach: "(RUNS TO KONGPANDIN)",
  dogIn: "LEK runs in! Kongpandin can only attack the dog until First's next turn.",
  dogBite: function (n) { return "LEK chews on Kongpandin's lifting belt. " + n + " damage."; },
  dogExam: "Kongpandin drops the test papers. There is a DOG in his gym!",
  dogHit: function (n) { return "Kongpandin: 'A DOG! D-O-G! Come here, good boy!'  He forgets everyone else. " + n + " damage to LEK."; },
  dogAgain: function (n) { return "Kongpandin: 'Sit! Stay! Plank!'  " + n + " damage to LEK."; },
  second: function (name, n) { return "Kongpandin: 'And you, " + name + ". Spell BICEPS.'  " + n + " damage."; },
  examDropped: "He puts the test down to talk about protein. The test is cancelled!",
  lecture: "Teacher Kongpandin cannot resist a question about the gym. He starts to talk! He takes +50% damage while he talks.",
  lectureQuiet: "He has to correct that grammar first. He starts talking!",
  keepsGoing: "He keeps going. Nobody dares to interrupt.",
  afterTalk: "Kongpandin: '...where was I? Right. Next set.'",
  dazedExam: "The test papers fly everywhere! Kongpandin has to start over.",
  dazed: "Teacher Kongpandin is still stretching and does nothing.",
  seriousShout: "BEAST MODE!",
  serious: [
    "Kongpandin: 'Warm-up is over. Now we go HEAVY.'",
    "He is going serious! The ENGLISH TEST hits the '!' squares next turn. Get out, or stop him!",
    "His lifts are heavier now, he makes a SECOND SET on somebody else, and he can SQUAT SLAM everyone close to him!"
  ],
  examEmpty: "'PENS DOWN!'  ...Nobody is there. Kongpandin does ten push-ups instead.",
  examHit: function (n) { return "'PENS DOWN!'  Kongpandin slams the dictionary on the floor. " + n + " damage to everyone on a '!' square."; },
  intro: function () {
    return [
      "Building 2, room 224. " + this.boss.name + " is doing pull-ups on the door frame.",
      "Kongpandin: 'Good morning, class! Today: heavy vocabulary.'",
      TOUCH.on ? "TIP: When he makes you lift, TAP. In the green for the dumbbell, as fast as you can for the deadlift. Lift it and nothing hurts."
               : "TIP: When he makes you lift, press SPACE or click. In the green for the dumbbell, as fast as you can for the deadlift. Lift it and nothing hurts."
    ];
  }
};

Object.assign(BattleScene.prototype, {
  /* ================= his room: half classroom, half gym ================= */
  paintGym: function (g) {
    var T = GRID.tile, R = DW, i, s;
    g.fillStyle(0x2a3040, 1); g.fillRect(0, 0, W, H);
    g.fillStyle(0x3a5a78, 1); g.fillRect(0, 0, W, GRID.oy - 4);
    g.fillStyle(0xe8c94a, 1); g.fillRect(0, GRID.oy - 8, W, 4);
    g.fillStyle(0x1a1a24, 1); g.fillRect(0, GRID.oy - 4, W, 4);
    // black rubber mats with coloured specks
    for (var r = 0; r < GRID.rows; r++) {
      for (var c = 0; c < GRID.cols; c++) {
        var x = GRID.ox + c * T, y = GRID.oy + r * T;
        g.fillStyle((c + r) % 2 ? 0x565d6e : 0x4c5363, 1); g.fillRect(x, y, T, T);
        for (i = 0; i < 7; i++) {
          g.fillStyle([0x7f8aa0, 0x5f86b0, 0x8d93a0][i % 3], 0.55);
          g.fillRect(x + (c * 23 + r * 11 + i * 29) % 60, y + (c * 13 + r * 37 + i * 17) % 60, 3, 2);
        }
        g.lineStyle(1, 0x000000, 0.28); g.strokeRect(x, y, T, T);
      }
    }
    // a white line marks the lifting floor in the middle
    g.lineStyle(3, 0xe8edf4, 0.35); g.strokeRect(GRID.ox + 5 * T, GRID.oy + T, 4 * T, 4 * T);
    // left wall: racks of dumbbells
    for (s = 0; s < 3; s++) {
      var sy = 92 + s * 118;
      g.fillStyle(0x1a1a24, 1); g.fillRect(8, sy, 64, 78);
      g.fillStyle(0xb3363e, 1); g.fillRect(8, sy + 22, 64, 5); g.fillRect(8, sy + 48, 64, 5); g.fillRect(8, sy + 73, 64, 5);
      for (i = 0; i < 6; i++) {
        var dx = 12 + (i % 2) * 30, dy = sy + 10 + Math.floor(i / 2) * 26;
        g.fillStyle(0x9aa0a6, 1); g.fillRect(dx + 4, dy + 4, 18, 4);
        g.fillStyle([0x585874, 0x3a6ea5, 0xd9534f][(i + s) % 3], 1); g.fillRect(dx, dy, 7, 12); g.fillRect(dx + 19, dy, 7, 12);
      }
    }
    // right wall: the alphabet, a mirror, a poster
    g.fillStyle(0x6b4a2b, 1); g.fillRect(728 + R, 92, 64, 78); g.fillRect(728 + R, 328, 64, 78);
    g.fillStyle(0x1f5a45, 1); g.fillRect(732 + R, 96, 56, 70);
    g.fillStyle(0xe8f4ec, 1);
    [[0, 0, 4, 18], [10, 0, 4, 18], [0, 0, 14, 4], [0, 8, 14, 3], [20, 0, 4, 18], [20, 0, 11, 4], [20, 7, 11, 4], [20, 14, 11, 4], [30, 3, 4, 5], [30, 10, 4, 5]]
      .forEach(function (q) { g.fillRect(742 + R + q[0], 106 + q[1], q[2], q[3]); });                     // "AB" in chalk
    for (i = 0; i < 4; i++) g.fillRect(740 + R, 134 + i * 8, i % 2 ? 26 : 40, 2);
    g.fillStyle(0x9aa0a6, 1); g.fillRect(728 + R, 210, 64, 78);
    g.fillStyle(0xbfe3f5, 1); g.fillRect(732 + R, 214, 56, 70);
    g.fillStyle(0xe6f6ff, 1); g.fillTriangle(738 + R, 278, 738 + R, 244, 766 + R, 216); g.fillTriangle(752 + R, 282, 786 + R, 230, 786 + R, 246);
    g.fillStyle(0xffd866, 1); g.fillRect(732 + R, 332, 56, 70);
    g.fillStyle(0x1a1a24, 1); g.fillRect(736 + R, 362, 48, 5); g.fillRect(740 + R, 350, 7, 29); g.fillRect(773 + R, 350, 7, 29);
    g.fillRect(742 + R, 388, 36, 4);
  },

  /* ================= what he does ================= */
  planKongpandin: function (steps) {
    var self = this, b = this.boss;
    var heroes = this.livingHeroes();
    var pool = heroes.filter(function (h) { return !(h.inLove > 0); });
    if (!pool.length) pool = heroes;
    var reach = this.reachFor(b, steps);
    var inReach = function (move) {
      if (move === "motorcycle") return steps ? pool.filter(function (h) { return !!self.rideSpot(b, h); }) : [];       // slime: no riding
      if (move === "deadlift") return pool.filter(function (h) { return reach.some(function (n) { return GRID.dist(n, h) <= 4; }); });
      if (move === "slam") return b.phase2 ? pool.filter(function (h) { return reach.some(function (n) { return GRID.dist(n, h) <= 2; }); }) : [];
      if (move === "shake") return (b.shakes || 0) < (self.diff.gym.shakes || 0) && b.hp < b.maxHp * 0.75 ? pool : [];       // only when hurt, a few times
      return pool;                                        // he can throw a dumbbell across the whole room
    };
    var moves = [["weights", 4], ["deadlift", 3], ["motorcycle", 3], ["exam", b.phase2 ? 4 : 2], ["slam", 3], ["shake", 3]]
      .filter(function (m) { return m[0] !== b.last && (m[0] === "exam" || inReach(m[0]).length); });
    var move = weighted(moves);
    if (b.force) { move = b.force; b.force = null; }      // used for testing
    if (move !== "exam" && !inReach(move).length) move = "weights";
    b.last = move;

    var target = this.pickTarget(move === "exam" ? pool : inReach(move));
    if (move === "motorcycle" || move === "shake") return { move: move, target: target, node: reach[0] };       // he starts from where he stands
    if (move === "slam") {                                                                    // the square with the most friends within 2
      var hits = function (n) { return heroes.filter(function (h) { return GRID.dist(n, h) <= 2; }).length * 10 - n.d; };
      var ground = reach.filter(function (n) { return GRID.dist(n, target) <= 2; });
      return { move: move, target: target, node: ground.reduce(function (best, n) { return !best || hits(n) > hits(best) ? n : best; }, null) || reach[0] };
    }
    var radius = this.rule("examRadius", D.battle.examRadius);
    var score = function (n) {
      if (move === "exam") return heroes.filter(function (h) { return GRID.dist(n, h) <= radius; }).length * 10 - n.d;
      var nearest = Math.min.apply(null, heroes.map(function (h) { return GRID.dist(n, h); }));
      return -Math.abs(nearest - 2) * 10 - n.d;
    };
    var spots = reach.filter(function (n) { return move !== "deadlift" || GRID.dist(n, target) <= 4; });
    var node = spots.reduce(function (best, n) { return !best || score(n) > score(best) ? n : best; }, null) || reach[0];
    var plan = { move: move, target: target, node: node };
    if (b.phase2 && (move === "weights" || move === "deadlift")) {                            // BEAST MODE: a second set on somebody else
      var others = pool.filter(function (h) { return h !== target; });
      if (others.length) plan.target2 = this.pickTarget(others);
    }
    return plan;
  },

  // Returns true when the move is not over yet: then fin() ends his turn (see bossTurn).
  // plan.safe = the friends who did their exercise perfectly: the "AND YOU!" hits leave them alone this turn.
  kongpandinAttack: function (plan, lines, mult, fin) {
    var self = this, b = this.boss, bu = b.unit, t = plan.target, G = this.diff.gym, pow = G.pow || 1, dmg;
    VOICE.say("kongpandin", plan.move);

    if (plan.move === "weights" || plan.move === "deadlift") {
      var base = plan.move === "weights" ? 11 : 13;
      dmg = Math.round((base + rnd(0, 3)) * mult * pow);
      var dmg2 = plan.target2 ? Math.round((base + rnd(0, 3)) * mult * pow) : 0;          // both rolled now: the same order on every screen
      this.shout(b, plan.move === "weights" ? "WEIGHT TRAINING!" : "DEADLIFT!", plan.move === "weights" ? "#ffd866" : "#ff8a80");
      this.lift(plan.move, t, dmg, plan, lines, false, function () {
        if (plan.target2 && plan.target2.alive && b.hp > 0) self.lift(plan.move, plan.target2, dmg2, plan, lines, true, fin);
        else fin();
      });
      return true;
    }

    if (plan.move === "slam") {
      dmg = Math.round((9 + rnd(0, 2)) * mult * pow);
      this.shout(b, "SQUAT SLAM!", "#ff8a80");
      this.fxHop(bu);
      this.cameras.main.shake(this.dur(320), 0.011);
      SND.sfx("crash");
      lines.push("Kongpandin leaps and lands in a deep squat. The whole floor shakes!");
      var caught = this.livingHeroes().filter(function (h) { return GRID.dist(b, h) <= 2; });
      if (!caught.length) { lines.push("Nobody was close enough. He does five squats anyway."); return false; }
      lines.push("SQUAT SLAM! " + dmg + " damage to everyone close to him.");
      caught.forEach(function (h) { self.fxBoom(h.unit.x, h.unit.y - 24); self.hurt(h, dmg, lines); });
      return false;
    }

    if (plan.move === "shake") {
      var heal = Math.round(b.maxHp * (G.heal || 0.14));
      b.shakes = (b.shakes || 0) + 1;
      b.hp = Math.min(b.maxHp, b.hp + heal);
      this.shout(b, "PROTEIN SHAKE!", "#7be08a");
      this.fxHeal(bu, heal);
      lines.push("Kongpandin chugs a protein shake. +" + heal + " HP. 'Gains!'");
      return false;
    }

    if (plan.move === "motorcycle") {
      var from = { c: b.c, r: b.r };
      var path = GRID.path(this.rideSpot(b, t));
      var back = path.slice(0, -1).reverse().concat([from]);
      dmg = Math.round((7 + rnd(0, 3) + Math.min(path.length, 3)) * mult * pow);
      var bike = this.add.image(bu.x, bu.y + 2, "moto").setOrigin(0.5, 1).setScale(3.2).setDepth(bu.img.depth + 0.5);
      bike.front = true;                                    // a big bike: it hides his legs (rideUnit)
      this.shout(b, "MOTORCYCLE!", "#ffd866");
      SND.sfx("rage");
      lines.push("Kongpandin jumps on his motorcycle and rides straight at " + t.name + "!");
      this.rideUnit(b, path, bike, function () {
        SND.sfx("boom");
        self.fxBoom(t.unit.x, t.unit.y - 24);
        self.cameras.main.shake(self.dur(200), 0.008);
        self.addBill("Tyre marks (motorcycle)", 5);
        lines.push("VROOOM! BANG! " + dmg + " damage to " + t.name + ". 'Past tense of RIDE? RODE!'");
        self.hurt(t, dmg, lines);
        self.time.delayedCall(self.dur(420), function () {
          self.rideUnit(b, back, bike, function () {
            bike.destroy();
            self.setUnitPos(bu, GRID.x(from.c), GRID.y(from.r));
            fin();
          });
        });
      });
      return true;
    }

    this.cameras.main.shake(this.dur(200), 0.005);
    this.shout(b, "ENGLISH TEST!", "#ff8a80");
    lines.push("Kongpandin: 'Books away! Two hundred words about your favourite exercise.'");
    lines.push("ENGLISH TEST! It hits the '!' squares next turn. Walk out, make him talk, or daze him!");
    this.startExam();
    return false;
  },

  // One exercise on one friend (the first set or the second). A perfect one still costs G.chip of the damage on the hard levels.
  lift: function (kind, t, dmg, plan, lines, second, done) {
    var self = this, b = this.boss, G = this.diff.gym, w = kind === "weights";
    if (second) {
      this.shout(b, "SECOND SET!", "#ffd866");
      lines.push("Kongpandin: 'Second set! Don't stop now!'");
    }
    if (w) this.fxProj(b.unit, t.unit, "dumbbell", 2.4, true);
    else { this.fxHop(b.unit); this.cameras.main.shake(this.dur(220), 0.007); }
    this.time.delayedCall(this.dur(520), function () {
      self.exercise(kind, t, function (v) {
        var left = Math.round(dmg * Math.max(1 - v, G.chip || 0));
        lines.push(w ? "WEIGHT TRAINING! Kongpandin throws a dumbbell to " + t.name + ". 'Slow and controlled!'"
                     : "DEADLIFT! Kongpandin drops a huge barbell in front of " + t.name + ". 'Up! UP! U-P!'");
        if (v >= 1) { plan.safe = (plan.safe || []).concat([t]); self.shout(t, w ? "PERFECT FORM!" : "LIGHT WEIGHT!", "#7be08a"); }
        if (left <= 0) {
          lines.push(w ? t.name + " lifts it at exactly the right moment. No damage! Kongpandin: 'EXCELLENT!'"
                       : t.name + " lifts the whole thing. No damage! Kongpandin wipes away a tear.");
        } else if (v >= 1) {
          lines.push(w ? t.name + " holds the dumbbell but it is heavy. " + left + " damage."
                       : t.name + " gets the barbell up, but it costs. " + left + " damage.");
          self.hurt(t, left, lines);
        } else {
          lines.push(w ? (v > 0 ? t.name + " drops some of the reps. " + left + " damage." : "The dumbbell lands on " + t.name + "'s foot. " + left + " damage.")
                       : "It is too heavy for " + t.name + ". " + left + " damage.");
          self.hurt(t, left, lines);
        }
        done();
      });
    });
  },

  /* ================= the two exercises ================= */
  // cb(v): v = how much of it went well, from 0 (nothing) to 1 (no damage). Online the owner of the friend plays it and
  // everybody else waits for the result.
  exercise: function (kind, h, cb) {
    var self = this;
    if (!this.coop) return this.playExercise(kind, h, cb);
    this.exerciseNo = (this.exerciseNo || 0) + 1;
    var n = this.exerciseNo, note = null, over = false;
    var end = function (v) {
      over = true;
      if (note) note.forEach(function (o) { o.destroy(); });
      if (self.exerciseStop) self.exerciseStop();                       // too late: the room decided without us
      if (self.sys.isActive() && !self.ended) cb(v);
    };
    var wait = function (text) {
      if (over) return;
      note = [UI.panel(self, W / 2 - 190, 210, 380, 70).setDepth(410),
              UI.text(self, W / 2, 245, text, 11, UI.GOLD).setOrigin(0.5).setDepth(411)];
    };
    var mine = COOP.mini.wait(n, h.id, end);
    if (over) return;
    if (!mine) return wait(h.name.toUpperCase() + " IS LIFTING...");
    this.playExercise(kind, h, function (v) {
      if (over) return;
      wait("WAITING...");
      COOP.mini.done(n, h.id, v);
    });
  },

  playExercise: function (kind, h, cb) {
    var self = this, G = this.diff.gym, lift = kind === "deadlift";
    if (this.boss.phase2) G = Object.assign({}, G, { zone: G.zone * 0.8, sweep: G.sweep * 0.82, push: G.push * 0.93, drain: G.drain * 1.2 });       // BEAST MODE: harder
    var objs = [], over = false, state = "ready", t0 = 0;
    var cx = W / 2, top = 100, floor = top + 208, bar = { x: cx - 210, y: top + 232, w: 420, h: 22 };
    var put = function (o, d) { o.setDepth(d || 411); objs.push(o); return o; };
    put(this.add.rectangle(cx, 300, W, 600, 0x05060c, 0.55), 409);
    put(UI.panel(this, cx - 260, top, 520, 300), 410);
    put(UI.text(this, cx, top + 24, lift ? "DEADLIFT" : "WEIGHT TRAINING", 16, UI.GOLD).setOrigin(0.5));
    put(UI.text(this, cx, top + 52, lift ? (TOUCH.on ? "TAP AS FAST AS YOU CAN!" : "PRESS SPACE OR CLICK AS FAST AS YOU CAN!")
      : (TOUCH.on ? "TAP WHEN THE ARROW IS IN THE GREEN" : "PRESS SPACE OR CLICK WHEN THE ARROW IS IN THE GREEN"), 8, "#ffffff").setOrigin(0.5));
    var big = put(UI.text(this, cx, top + 82, "READY?", 24, "#ffffff", { stroke: "#1a1a24", strokeThickness: 8 }).setOrigin(0.5), 415);
    put(this.add.ellipse(cx, floor, 110, 16, 0x000000, 0.4), 411);
    var man = put(this.add.image(cx, floor, h.id).setOrigin(0.5, 1), 412);
    var size = 112 / man.height, tall = 112;             // the same size at every graphics level
    man.setScale(size);
    var iron = put(this.add.image(cx, lift ? floor - 6 : floor - tall * 0.42, lift ? "barbell" : "dumbbell"), 413);
    iron.setScale((lift ? 210 : 84) / iron.width);
    var g = put(this.add.graphics(), 411);
    var low = iron.y, high = lift ? floor - tall * 0.5 : floor - tall - 14;

    // weights: the green zone, where the arrow is, good and bad reps.   deadlift: how high the bar is (0..1)
    var zone = 0.5, at = 0, reps = [], val = 0, LIMIT = 5000, left = 1;
    var newRep = function () { zone = G.zone / 2 + 0.22 + Math.random() * (0.78 - G.zone); t0 = self.time.now; };       // only this screen draws it

    var draw = function () {
      g.clear();
      g.fillStyle(0x0d0f18, 1); g.fillRect(bar.x - 4, bar.y - 4, bar.w + 8, bar.h + 8);
      g.fillStyle(0x4a4f63, 1); g.fillRect(bar.x, bar.y, bar.w, bar.h);
      if (lift) {
        g.fillStyle(val > 0.66 ? 0x4cd964 : (val > 0.33 ? 0xf5c542 : 0xe5484d), 1); g.fillRect(bar.x, bar.y, bar.w * val, bar.h);
        g.fillStyle(0xffffff, 0.3); g.fillRect(bar.x, bar.y, bar.w * val, 5);
        g.fillStyle(0x0d0f18, 1); g.fillRect(bar.x, bar.y + 34, bar.w, 8);                                   // the time left
        g.fillStyle(0x6ec1ff, 1); g.fillRect(bar.x, bar.y + 34, bar.w * left, 8);
        return;
      }
      g.fillStyle(0xb3363e, 1); g.fillRect(bar.x, bar.y, bar.w, bar.h);
      g.fillStyle(0xf5c542, 1); g.fillRect(bar.x + bar.w * (zone - G.zone / 2) - 10, bar.y, bar.w * G.zone + 20, bar.h);
      g.fillStyle(0x4cd964, 1); g.fillRect(bar.x + bar.w * (zone - G.zone / 2), bar.y, bar.w * G.zone, bar.h);
      g.fillStyle(0xffffff, 0.25); g.fillRect(bar.x, bar.y, bar.w, 5);
      var ax = bar.x + bar.w * at;
      g.fillStyle(0xffffff, 1); g.fillRect(ax - 2, bar.y - 4, 4, bar.h + 8);
      g.fillTriangle(ax - 9, bar.y - 18, ax + 9, bar.y - 18, ax, bar.y - 4);
      for (var i = 0; i < G.reps; i++) {                                                                      // one lamp for every rep
        var lx = cx - (G.reps - 1) * 17 + i * 34;
        g.fillStyle(0x0d0f18, 1); g.fillRect(lx - 11, bar.y + 32, 22, 16);
        g.fillStyle(reps[i] === undefined ? 0x4a4f63 : (reps[i] ? 0x4cd964 : 0xe5484d), 1); g.fillRect(lx - 8, bar.y + 35, 16, 10);
      }
    };

    var say = function (text, color) {
      big.setText(text).setColor(color).setVisible(true).setScale(0.6);
      self.tweens.add({ targets: big, scale: 1, duration: 120, ease: "Back.easeOut" });
    };
    var stop = function () {
      if (over) return;
      over = true;
      self.exerciseStop = null;
      UI.popKeys(self, onKey);
      self.input.off("pointerdown", press);
      self.events.off("update", tick);
      objs.forEach(function (o) { self.tweens.killTweensOf(o); o.destroy(); });
    };
    var finish = function (v) {
      state = "end";
      SND.sfx(v >= 1 ? "heal" : "error");
      say(v >= 1 ? "NO DAMAGE!" : (v > 0 ? "HALF WAY..." : "TOO HEAVY!"), v >= 1 ? "#7be08a" : "#ff8a80");
      self.time.delayedCall(750, function () { if (over) return; stop(); cb(Math.round(Math.max(0, Math.min(1, v)) * 100) / 100); });
    };
    var rep = function (good) {
      reps.push(good);
      state = "pause";
      draw();
      self.tweens.killTweensOf(iron);
      if (good) {
        SND.sfx("ok");
        say("GOOD!", "#7be08a");
        self.tweens.add({ targets: iron, y: high, duration: 170, yoyo: reps.length < G.reps, hold: 120, ease: "Quad.easeOut" });
      } else {
        SND.sfx("hit");
        say("MISS!", "#ff8a80");
        self.cameras.main.shake(120, 0.005);
        self.tweens.add({ targets: iron, y: floor - 8, duration: 150, yoyo: reps.length < G.reps, hold: 120, ease: "Quad.easeIn" });
      }
      self.time.delayedCall(560, function () {
        if (over) return;
        if (reps.length >= G.reps) return finish(reps.filter(function (x) { return x; }).length / G.reps);
        big.setVisible(false);
        newRep();
        state = "go";
      });
    };
    var press = function () {
      if (state !== "go") return;
      if (!lift) { move(); rep(Math.abs(at - zone) <= G.zone / 2); return; }
      val = Math.min(1, val + G.push);
      SND.sfx("step");
      man.setScale(size * 1.05, size * 0.95);
      if (val >= 1) { iron.y = high; left = Math.max(left, 0.01); draw(); finish(1); }      // here, not in tick: the drain there comes first
    };
    var onKey = function (k) { if (k === "SPACE" || k === "ENTER") press(); };
    // the arrow goes there and back; after two rounds without a press the rep is lost
    var move = function () {
      var p = (self.time.now - t0) / G.sweep;
      at = p % 2 < 1 ? p % 1 : 1 - p % 1;
      return p;
    };
    var tick = function (time, delta) {
      if (state !== "go") return;
      if (!lift) { if (move() >= 4) { rep(false); return; } draw(); return; }
      val = Math.max(0, val - G.drain * Math.min(100, delta) / 1000);
      left = Math.max(0, 1 - (self.time.now - t0) / LIMIT);
      man.x = cx + (val > 0 ? Math.sin(time / 18) * 2 : 0);
      man.setScale(size + (man.scaleX - size) * 0.8, size + (man.scaleY - size) * 0.8);
      iron.y = low + (high - low) * val;
      draw();
      if (left <= 0) finish(val * 0.5);
    };

    newRep();
    draw();
    UI.pushKeys(this, onKey);
    this.input.on("pointerdown", press);
    this.events.on("update", tick);
    this.exerciseStop = stop;
    SND.sfx("bell");
    this.time.delayedCall(1100, function () {
      if (over) return;
      say("GO!", "#ffd866");
      t0 = self.time.now;
      state = "go";
      self.time.delayedCall(450, function () { if (!over && state === "go") big.setVisible(false); });
    });
  }
});
