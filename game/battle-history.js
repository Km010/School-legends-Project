// battle-history.js - Teacher Supinij's fight (history, Phanurangsi room 625).
// It uses the same grid and rules as scene-battle.js; this file adds her words, her room, her moves,
// and the friends who are on her side because they are not in your gang.

BATTLE_STAGES.supinij = {
  def: function () { return D.historyBoss; },
  hpKey: "historyHp",
  hasPet: false,
  wonKey: "wonHistory",
  back: ["Bldg6", { floor: 2, spawn: "room", room: 5 }],
  wall: { key: "desk", title: "DESK" },
  broken: "Broken classroom things",
  plan: "planSupinij",
  act: "supinijAttack",
  paint: "paintHistory",
  mood: "ROOM 625: HISTORY CLASS",
  moodExam: "MIDTERM! GET OFF THE '!' SQUARES!",
  moodSerious: "MIDTERM WEEK MODE",
  examTag: ["MIDTERM!", "#c0392b", "EXAM"],
  examHere: "!  THE MIDTERM HITS HERE!",
  foeLine: "FIGHTING FOR THE TEACHER",
  down: "Teacher Supinij sits down, out of dates. But the friends on her side are still fighting!",
  dogTag: "SUPINIJ MUST ATTACK HIM",
  dogReach: "(RUNS TO SUPINIJ)",
  dogIn: "LEK runs in! Supinij can only attack the dog until First's next turn.",
  dogBite: function (n) { return "LEK chews on Supinij's textbook. " + n + " damage."; },
  dogExam: "Supinij drops the midterm papers. There is a DOG in her class!",
  dogHit: function (n) { return "Supinij: 'A DOG? In MY history class?!'  She forgets everyone else. " + n + " damage to LEK."; },
  dogAgain: function (n) { return "Supinij: 'OUT! Dogs are not on the class list!'  " + n + " damage to LEK."; },
  second: function (name, n) { return "Supinij: 'And you, " + name + ". Name three dates.'  " + n + " damage."; },
  examDropped: "She puts the midterm down to tell a story. The midterm is cancelled!",
  lecture: "Teacher Supinij cannot resist a story. She starts a LECTURE! She takes +50% damage while she talks.",
  lectureQuiet: "She cannot let that go without correcting the dates. She starts talking!",
  afterTalk: "Supinij: '...where was I? Ah, yes. Page one.'",
  dazedExam: "The midterm papers fly everywhere! Supinij has to start over.",
  dazed: "Teacher Supinij has lost her place and does nothing.",
  seriousShout: "MIDTERM WEEK!",
  serious: [
    "Supinij: 'Enough. Books closed. Midterm week starts NOW.'",
    "She is going serious! The MIDTERM hits the '!' squares next turn. Get out, or stop her!"
  ],
  examEmpty: "'TIME IS UP!'  ...Nobody is there. Supinij gives the empty floor a zero.",
  examHit: function (n) { return "'TIME IS UP!'  Supinij collects the midterm. So many dates. " + n + " damage to everyone on a '!' square."; },
  intro: function () {
    var lines = [
      "Phanurangsi, room 625. " + this.boss.name + " is drawing a timeline right across the board.",
      "Supinij: 'Sit down. Today we study history. Slow students become part of it.'"
    ];
    if (this.rivals.length) {
      lines.push("On her side today: " + this.rivals.map(function (r) { return r.name; }).join(", ") + ". (Red rings under their feet.)");
      lines.push("TIP: To win you must beat Teacher Supinij AND every friend who is on her side.");
    } else {
      lines.push("TIP: Beat Teacher Supinij and the fight is over.");
    }
    return lines;
  }
};

// The moves of a friend who is on her side. still = it starts from where they stand (no walking first).
const RIVAL_MOVES = {
  pk: [
    { id: "attack", min: 1, max: 1, weight: 4 },
    { id: "throw", min: 2, max: 5, weight: 4, uses: 1 },
    { id: "chatterbox", min: 1, max: 4, weight: 2, uses: 2 }
  ],
  duke: [
    { id: "attack", min: 1, max: 1, weight: 4 },
    { id: "reio", min: 1, max: 3, weight: 3, uses: 2 },
    { id: "shoe", min: 2, max: 4, weight: 3, uses: 1 }
  ],
  auto: [
    { id: "plug", min: 1, max: 2, weight: 4 },
    { id: "gust", min: 1, max: 3, line: true, weight: 3, uses: 2 },
    { id: "spring", min: 2, max: 4, weight: 2, uses: 2, still: true }
  ]
};

// at half health these two lose their temper and hit harder
const RIVAL_ANGRY = {
  pk: "PK's eyes go red. SCIENCE TEST MELTDOWN!",
  auto: "Auto has had ENOUGH. His ears turn bright red: he is MAD!"
};

const RIVAL_BYE = {
  pk: "PK snaps out of it: 'Wait... why am I helping HISTORY?'  PK sits down.",
  duke: "Duke snaps out of it: 'Enough. My shoe shop needs me.'  He sits down.",
  auto: "Auto snaps out of it: '...Everything is annoying.'  He sits down on the floor."
};

Object.assign(BattleScene.prototype, {
  /* ================= her room ================= */
  // a wooden floor, a bookshelf, old maps and a pyramid poster
  paintHistory: function (g) {
    var T = GRID.tile;
    g.fillStyle(0x4a2f28, 1); g.fillRect(0, 0, W, H);
    g.fillStyle(0x6e3a3f, 1); g.fillRect(0, 0, W, GRID.oy - 4);
    g.fillStyle(0xe8c98a, 1); g.fillRect(0, GRID.oy - 4, W, 4);
    for (var r = 0; r < GRID.rows; r++) {
      for (var c = 0; c < GRID.cols; c++) {
        var x = GRID.ox + c * T, y = GRID.oy + r * T;
        g.fillStyle((c + r) % 2 ? 0xd2a877 : 0xc89c6c, 1);
        g.fillRect(x, y, T, T);
        g.fillStyle(0x000000, 0.08);
        g.fillRect(x, y + 20, T, 2); g.fillRect(x, y + 42, T, 2);
        g.lineStyle(1, 0x000000, 0.16);
        g.strokeRect(x, y, T, T);
      }
    }
    // left wall: bookshelves
    var spines = [0xa23a37, 0x2f6a8a, 0x3a7a4a, 0xc9a23a, 0x6a4a8a];
    for (var s = 0; s < 3; s++) {
      var sy = 92 + s * 118;
      g.fillStyle(0x6b4a2b, 1); g.fillRect(8, sy, 64, 76);
      g.fillStyle(0x2f2018, 1); g.fillRect(12, sy + 4, 56, 32); g.fillRect(12, sy + 40, 56, 32);
      for (var b = 0; b < 6; b++) {
        g.fillStyle(spines[(b + s) % 5], 1); g.fillRect(14 + b * 9, sy + 10 + (b % 2) * 4, 7, 26 - (b % 2) * 4);
        g.fillStyle(spines[(b + s + 2) % 5], 1); g.fillRect(14 + b * 9, sy + 44 + ((b + 1) % 2) * 4, 7, 28 - ((b + 1) % 2) * 4);
      }
    }
    // right wall: a world map, a pyramid poster and a long old scroll
    g.fillStyle(0x6b4a2b, 1); g.fillRect(728 + DW, 92, 64, 76); g.fillRect(728 + DW, 210, 64, 76); g.fillRect(728 + DW, 328, 64, 76);
    var R = DW;                                       // the right wall moved this far
    g.fillStyle(0x8fc3df, 1); g.fillRect(732 + R, 96, 56, 68);
    g.fillStyle(0x8bb04a, 1);
    g.fillRect(736 + R, 104, 18, 14); g.fillRect(742 + R, 118, 8, 22); g.fillRect(762 + R, 108, 22, 16); g.fillRect(766 + R, 124, 12, 20); g.fillRect(776 + R, 146, 8, 8);
    g.fillStyle(0xbfe3f5, 1); g.fillRect(732 + R, 214, 56, 68);
    g.fillStyle(0xe9d29a, 1); g.fillRect(732 + R, 260, 56, 22);
    g.fillStyle(0xc9a05a, 1); g.fillTriangle(736 + R, 262, 756 + R, 230, 776 + R, 262);
    g.fillStyle(0xa87f40, 1); g.fillTriangle(756 + R, 230, 776 + R, 262, 764 + R, 262); g.fillTriangle(764 + R, 266, 778 + R, 246, 788 + R, 266);
    g.fillStyle(0xffd866, 1); g.fillCircle(778 + R, 226, 7);
    g.fillStyle(0xf4e9c8, 1); g.fillRect(732 + R, 332, 56, 68);
    g.fillStyle(0x8a6a4a, 1);
    for (var l = 0; l < 7; l++) g.fillRect(738 + R, 340 + l * 8, l % 3 ? 44 : 32, 2);
  },

  /* ================= Teacher Supinij ================= */
  //   DATE QUIZ - one friend, from far away        BOOK     - a very heavy volume, big hit
  //   TIMELINE  - everyone in one row              ESSAY    - everyone, and one gets HOMEWORK
  //   READING   - one friend falls asleep          MIDTERM  - the '!' squares, like Nette's exam
  planSupinij: function (steps) {
    var b = this.boss;
    var heroes = this.livingHeroes();
    var pool = heroes.filter(function (h) { return !(h.inLove > 0); });
    if (!pool.length) pool = heroes;
    pool = this.baitPool(pool);                  // Manggon's Ragebait
    var reach = this.reachFor(b, steps);
    var far = { quiz: 6, book: 3, reading: 4 };      // the others work from anywhere
    var inReach = function (move) {
      return pool.filter(function (h) {
        if (move === "reading" && h.bored) return false;
        return reach.some(function (n) { return GRID.dist(n, h) <= far[move]; });
      });
    };
    var moves = [["quiz", 3], ["book", 3], ["timeline", 3], ["essay", 2], ["reading", 2], ["exam", b.phase2 ? 5 : 3]]
      .filter(function (m) { return m[0] !== b.last && (!far[m[0]] || inReach(m[0]).length); });
    var move = weighted(moves);
    if (b.force) { move = b.force; b.force = null; }   // used for testing
    if (far[move] && !inReach(move).length) move = "essay";
    b.last = move;

    var list = far[move] ? inReach(move) : pool;
    var target = this.pickTarget(list);
    var radius = this.rule("examRadius", D.battle.examRadius);
    var score = function (n) {
      if (move === "exam") return heroes.filter(function (h) { return GRID.dist(n, h) <= radius; }).length * 10 - n.d;
      var nearest = Math.min.apply(null, heroes.map(function (h) { return GRID.dist(n, h); }));
      return -Math.abs(nearest - 2) * 10 - n.d;
    };
    var spots = reach.filter(function (n) { return !far[move] || GRID.dist(n, target) <= far[move]; });
    var node = spots.reduce(function (best, n) { return !best || score(n) > score(best) ? n : best; }, null) || reach[0];
    return { move: move, target: target, node: node };
  },

  supinijAttack: function (plan, lines, mult) {
    var self = this;
    var b = this.boss;
    var bu = b.unit;
    var t = plan.target;
    var heroes = this.livingHeroes();
    var dmg;
    VOICE.say("supinij", plan.move === "exam" ? "midterm" : plan.move);

    if (plan.move === "quiz") {
      dmg = Math.round((8 + rnd(0, 3)) * mult);
      this.fxLunge(bu, t.unit);
      this.shout(b, "WHAT YEAR?!", "#ffd866");
      lines.push("DATE QUIZ! Supinij: 'What year did the Roman Empire fall, " + t.name + "? Three seconds.'");
      lines.push(dmg + " damage.");
      this.hurt(t, dmg, lines);

    } else if (plan.move === "book") {
      dmg = Math.round((11 + rnd(0, 3)) * mult);
      this.fxProj(bu, t.unit, "histbook", 3, true);
      this.shout(b, "VOLUME THREE!", "#e0b36a");
      lines.push("She drops 'World History, Volume 3' on " + t.name + ". All 900 pages. " + dmg + " damage.");
      this.hurt(t, dmg, lines);

    } else if (plan.move === "timeline") {
      dmg = Math.round(7 * mult);
      this.fxTimeline(t.r);
      this.shout(b, "TIMELINE!", "#7fdbff");
      lines.push("TIMELINE! She unrolls a very long timeline right across the room.");
      heroes.filter(function (x) { return x.r === t.r; }).forEach(function (x) {
        lines.push(x.name + " is run over by 3,000 years. " + dmg + " damage.");
        self.hurt(x, dmg, lines);
      });

    } else if (plan.move === "essay") {
      dmg = Math.round(4 * mult);
      this.cameras.main.shake(this.dur(150), 0.004);
      this.shout(b, "ESSAY!", "#e0b36a");
      lines.push("ESSAY! 'Two thousand words on the pyramids, by tomorrow.' Everyone takes " + dmg + " damage.");
      heroes.forEach(function (x) { self.hurt(x, dmg, lines); });
      var left = heroes.filter(function (x) { return x.alive && !(x.inLove > 0); });
      if (left.length) {
        var w = left[rnd(0, left.length - 1)];
        w.hw = 1;
        lines.push(w.name + " has to write it first: HOMEWORK (next attack -40%).");
      }

    } else if (plan.move === "reading") {
      this.shout(b, "CHAPTER ONE...", "#c3cad4");
      lines.push("Supinij opens the textbook and reads it out loud, from the very beginning.");
      if (t.alive && !(t.inLove > 0)) {
        t.bored = "book";
        lines.push(t.name + " is so BORED they will sleep through their next turn.");
      }

    } else {
      this.cameras.main.shake(this.dur(200), 0.005);
      this.shout(b, "MIDTERM!", "#ff8a80");
      lines.push("Supinij: 'Close your books. Midterm. Every date since the beginning of time.'");
      lines.push("MIDTERM! It hits the '!' squares next turn. Walk out, make her talk, or daze her!");
      this.startExam();
    }
  },

  // the timeline rolling across one row of squares
  fxTimeline: function (row) {
    SND.sfx("wind");
    var w = GRID.cols * GRID.tile;
    var g = this.add.graphics().setDepth(8);
    g.fillStyle(0xf4e9c8, 0.92); g.fillRect(-w, -9, w, 18);
    g.fillStyle(0xa23a37, 1); g.fillRect(-w, -1, w, 3);
    g.fillStyle(0x6b4a2b, 1);
    for (var x = 16; x < w; x += 32) g.fillRect(-x, -9, 3, 18);
    g.setPosition(GRID.ox + w, GRID.oy + row * GRID.tile + GRID.tile / 2).setScale(0.02, 1);
    var tweens = this.tweens, fade = this.dur(600);
    tweens.add({
      targets: g, scaleX: 1, duration: this.dur(350),
      onComplete: function () { tweens.add({ targets: g, alpha: 0, delay: fade, duration: fade, onComplete: function () { g.destroy(); } }); }
    });
  },

  /* ================= friends on her side ================= */
  makeRivals: function (ids) {
    var self = this;
    var spots = [[9, 1], [9, 3], [10, 4]];
    var level = this.level();
    return ids.filter(function (id) { return !!RIVAL_MOVES[id] && !self.heroes.some(function (h) { return h.id === id; }); })
      .slice(0, spots.length)
      .map(function (id, i) {
        var r = self.makeFoe(id, D.heroes[id], spots[i], Math.round(D.heroes[id].hp * level.rivalHp));
        r.foe = true;
        r.used = {};
        r.angry = false;
        return r;
      });
  },

  rivalLeaves: function (r) {
    var u = r.unit;
    r.alive = false;
    u.gone = true;
    VOICE.say(r.id, "down");
    u.bar.g.setVisible(false);
    this.setTags(u, []);
    this.tweens.add({ targets: [u.img, u.shadow], alpha: 0, delay: 350, duration: 500 });
    this.notes.push(RIVAL_BYE[r.id]);
  },

  rivalTurn: function (r) {
    var self = this;
    var lines = [];
    this.actor = null;
    if (this.dummy) {                 // TEST MODE dummies never attack
      this.chemTick(r, lines);
      ["exposed", "stuck", "lecture"].forEach(function (k) { if (r[k] > 0) r[k]--; });
      r.skip = false;
      return this.nextTurn();
    }
    this.showArrow(r);
    this.chemTick(r, lines);
    if (!r.alive) return this.endAction(lines);
    if (r.exposed > 0) r.exposed--;
    var weak = r.weak > 0;
    if (this.diff.hell && weak) r.weak--;     // IMPOSSIBLE: it wears off every turn

    var steps = r.walk;
    if (r.stuck > 0) { r.stuck--; steps = 0; }
    if (r.lecture > 0) {
      r.lecture--;
      if (r.lecture === 0) r.calm = this.rule("alertTurns", D.battle.alertTurns);
      lines.push(r.name + " is still talking. Nothing else gets done.");
      return this.endAction(lines);
    }
    if (r.skip) {
      r.skip = false;
      r.calm = this.rule("alertTurns", D.battle.alertTurns);
      lines.push(r.name + " is too shocked to do anything.");
      return this.endAction(lines);
    }
    if (r.calm > 0) r.calm--;

    if (!r.angry && r.hp <= r.maxHp / 2 && RIVAL_ANGRY[r.id]) {
      r.angry = true;
      this.shout(r, r.id === "pk" ? "RAGE!" : "MAD!", "#ff8a80");
      lines.push(RIVAL_ANGRY[r.id]);
    }
    var mult = this.level().rivalHit * (weak ? this.rule("weakCut", 0.5) : 1) * (r.angry ? this.rule("rivalAngry", 1.4) : 1);
    if (!this.diff.hell && r.weak > 0) r.weak--;

    var plan = this.planRival(r, steps);
    this.walkUnit(r, GRID.path(plan.node), function () {
      if (r.alive) self.rivalAct(r, plan, lines, mult);
      self.endAction(lines);
    });
  },

  // Which move, on whom, from which square. They go for your main character when they can.
  planRival: function (r, steps) {
    var self = this;
    var heroes = this.livingHeroes();
    var pool = heroes.filter(function (h) { return !(h.inLove > 0); });   // nobody disturbs Meily
    if (!pool.length) pool = heroes;
    pool = this.baitPool(pool);                  // Manggon's Ragebait
    var leader = this.registry.get("leader");
    var main = pool.find(function (h) { return h.id === leader; });
    var reach = this.reachFor(r, steps);

    var options = [];
    RIVAL_MOVES[r.id].forEach(function (m) {
      if (m.uses && (r.used[m.id] || 0) >= m.uses * self.rule("rivalUses", 1)) return;
      var from = m.still ? [reach[0]] : reach;
      var fits = function (n, h) {
        var d = GRID.dist(n, h);
        return d >= m.min && d <= m.max && (!m.line || GRID.straight(n, h));
      };
      var targets = pool.filter(function (h) {
        if (m.id === "chatterbox" && h.bored) return false;
        if (m.id === "reio" && h.stuck > 0) return false;
        if (m.id === "spring" && !self.landingFor(r, h)) return false;
        return from.some(function (n) { return fits(n, h); });
      });
      if (targets.length) options.push({ move: m, from: from, fits: fits, targets: targets });
    });

    if (!options.length) {      // nobody in reach: walk towards your main character
      var goal = main || pool[0];
      var near = reach.reduce(function (best, n) { return !best || GRID.dist(n, goal) < GRID.dist(best, goal) ? n : best; }, null);
      return { move: "closer", target: goal, node: near };
    }
    var id = weighted(options.map(function (o) { return [o.move.id, o.move.weight]; }));
    if (r.force) { id = r.force; r.force = null; }   // used for testing
    var pick = options.find(function (o) { return o.move.id === id; }) || options[0];
    var target = main && pick.targets.indexOf(main) !== -1 && Math.random() < 0.7 ? main : this.pickTarget(pick.targets);
    var node = pick.from.filter(function (n) { return pick.fits(n, target); })
      .sort(function (a, b) { return a.d - b.d; })[0];
    return { move: pick.move.id, target: target, node: node };
  },

  rivalAct: function (r, plan, lines, mult) {
    var t = plan.target;
    var u = r.unit;
    var move = plan.move;
    if (move === "closer") { lines.push(r.name + " moves closer."); return; }
    r.used[move] = (r.used[move] || 0) + 1;
    VOICE.say(r.id, move);
    var power = function (n) { return Math.max(1, Math.round(n * mult)); };
    var atk = D.heroes[r.id].atk;
    var dmg;

    if (move === "attack") {
      dmg = power(atk + rnd(0, 3));
      this.fxLunge(u, t.unit);
      lines.push(r.id === "duke" ? "Duke swings that huge right arm at " + t.name + "! " + dmg + " damage."
                                 : "PK punches " + t.name + "! " + dmg + " damage.");
      this.hurt(t, dmg, lines);

    } else if (move === "throw") {
      dmg = power(18 + rnd(0, 4));
      this.fxProj(u, t.unit, "desk", 3, true);
      lines.push("PK grabs a desk and hurls it at " + t.name + "! " + dmg + " damage.");
      this.hurt(t, dmg, lines);

    } else if (move === "chatterbox") {
      this.shout(r, "BLAH BLAH BLAH", "#ffffff");
      lines.push("PK starts talking at " + t.name + " and does not stop.");
      if (t.alive && !(t.inLove > 0)) {
        t.bored = "pk";
        lines.push(t.name + " cannot get a word in and will lose their next turn.");
      }

    } else if (move === "reio") {
      dmg = power(6 + rnd(0, 3));
      this.fxProj(u, t.unit, "star", 3, true);
      lines.push("Duke fires sticky slime from the Reio Left Arm! " + dmg + " damage to " + t.name + ".");
      this.hurt(t, dmg, lines);
      if (t.alive && !(t.inLove > 0)) {
        t.stuck = 1;
        this.shout(t, "STUCK!", "#9ec5ff");
        lines.push(t.name + " is stuck and cannot walk next turn.");
      }

    } else if (move === "shoe") {
      dmg = power(14 + rnd(0, 4));
      this.fxLunge(u, t.unit);
      this.shout(t, "STINKY SHOE!", "#a8d65c");
      lines.push("Duke throws the rottenest shoe in the shop at " + t.name + "! " + dmg + " damage.");
      this.hurt(t, dmg, lines);

    } else if (move === "plug") {
      dmg = power(atk + rnd(4, 6));
      this.fxProj(u, t.unit, "plug", 3, false);
      this.fxBolt(u.x, u.y - u.h / 2, t.unit.x, t.unit.y - t.unit.h / 2);
      lines.push("Auto jabs " + t.name + " with his plug. ZZZAP! " + dmg + " damage.");
      this.hurt(t, dmg, lines);

    } else if (move === "gust") {
      dmg = power(10 + rnd(0, 3));
      this.fxWind(u, t.unit);
      var nc = t.c + Math.sign(t.c - r.c), nr = t.r + Math.sign(t.r - r.r);
      var free = GRID.inside(nc, nr) && !GRID.isWall(nc, nr) && !this.unitAt(nc, nr) && !this.towerAt(nc, nr);
      lines.push("A gust of wind blows out of Auto's ear at " + t.name + "! " + dmg + " damage.");
      this.hurt(t, dmg, lines);
      if (free && t.alive && !(t.inLove > 0)) {
        this.placeUnit(t, nc, nr);
        lines.push(t.name + " is blown back one square.");
      }

    } else {      // spring
      dmg = power(12);
      var spot = this.landingFor(r, t);
      var x0 = u.x, y0 = u.y;
      this.placeUnit(r, spot.c, spot.r);
      this.fxLeap(u, x0, y0);
      lines.push("Auto bounces over everything and lands on " + t.name + "! " + dmg + " damage.");
      this.hurt(t, dmg, lines);
    }
  }
});
