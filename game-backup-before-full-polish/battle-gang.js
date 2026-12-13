// battle-gang.js - the Partimer Gangster fight (the school toilet, next to the canteen).
// Same grid and rules as scene-battle.js. Thanet leads; New and Jo fight beside Thanet as the two "rivals".
// To win you must put all three down. (Start it with UI.go(scene, "Battle", { boss: "thanet" }).)
// Thanet, New and Jo are placeholders: friendly part-time workers until real looks and lines come in.

BATTLE_STAGES.thanet = {
  def: function () { return D.partimer; },
  hpKey: "gangHp",
  hasPet: false,
  wonKey: "wonGang",
  back: ["Toilet", { spawn: "gang" }],
  wall: { key: "wetsign", title: "WET FLOOR SIGN" },
  broken: "Broken toilet things",
  plan: "planThanet",
  act: "thanetAttack",
  paint: "paintToiletFight",
  mood: "SCHOOL TOILET: PARTIMER GANGSTER",
  moodExam: "LUNCH RUSH! GET OFF THE '!' SQUARES!",
  moodSerious: "OVERTIME MODE",
  examTag: ["LUNCH RUSH!", "#c0392b", "RUSH"],
  examHere: "!  THE LUNCH RUSH HITS HERE!",
  foeLine: "FIGHTING FOR THANET",
  down: "Thanet clocks out and sits on the floor. But New and Jo are still on shift!",
  dogTag: "THANET MUST ATTACK THE DOG",
  dogReach: "(RUNS TO THANET)",
  dogIn: "LEK runs in! Thanet can only attack the dog until First's next turn.",
  dogBite: function (n) { return "LEK chews on Thanet's mop. " + n + " damage."; },
  dogExam: "Thanet drops the order tickets. There is a DOG in the toilet!",
  dogHit: function (n) { return "Thanet: 'A DOG? In OUR toilet? Who let him in?!'  Thanet forgets everyone else. " + n + " damage to LEK."; },
  dogAgain: function (n) { return "Thanet: 'OUT! Dogs do not have a work permit!'  " + n + " damage to LEK."; },
  second: function (name, n) { return "Thanet: 'And you, " + name + ". Who is on the next shift?'  " + n + " damage."; },
  examDropped: "Thanet puts the order tickets down to give a speech. The lunch rush is cancelled!",
  lecture: "Thanet cannot resist a speech about part-time work. A LECTURE begins! Thanet takes +50% damage while the speech goes on.",
  lectureQuiet: "Thanet has to answer that, and keeps answering. A speech begins!",
  afterTalk: "Thanet: '...where was I? Right. The Partimer tax.'",
  dazedExam: "The lunch rush turns around and goes home! Thanet has to start the shift again.",
  dazed: "Thanet is still confused and does nothing.",
  seriousShout: "OVERTIME!",
  serious: [
    "Thanet: 'That is it. Overtime. Nobody goes home.'",
    "Thanet is going serious! The LUNCH RUSH hits the '!' squares next turn. Get out, or stop Thanet!"
  ],
  examEmpty: "'ORDER UP!'  ...Nobody is there. Thanet serves the empty floor.",
  examHit: function (n) { return "'ORDER UP!'  The whole canteen rushes through the toilet. " + n + " damage to everyone on a '!' square."; },
  intro: function () {
    var lines = [
      "The school toilet, next to the canteen. " + this.boss.name + " leans on a mop like it is a throne.",
      "Thanet: 'Welcome to the Partimer Gangster. We work here. We fight here. We also take breaks here.'"
    ];
    if (this.rivals.length) {
      lines.push("Beside Thanet: " + this.rivals.map(function (r) { return r.name; }).join(" and ") + ". (Red rings under their feet.)");
      lines.push("TIP: To win you must beat Thanet AND both of the gang: New and Jo.");
    } else {
      lines.push("TIP: Beat Thanet and the fight is over.");
    }
    return lines;
  }
};

// The moves of New and Jo. (Two of the ids are borrowed on purpose, so planRival skips friends who are
// already bored or stuck: "chatterbox" = the Partimer card, "reio" = the wet floor.)
RIVAL_MOVES.new = [
  { id: "broom", min: 1, max: 1, weight: 4 },
  { id: "coins", min: 2, max: 5, weight: 4, uses: 2 },
  { id: "chatterbox", min: 1, max: 4, weight: 2, uses: 2 }
];
RIVAL_MOVES.jo = [
  { id: "mop", min: 1, max: 2, weight: 4 },
  { id: "reio", min: 2, max: 4, weight: 3, uses: 2 },
  { id: "bucket", min: 1, max: 3, weight: 2, uses: 1 }
];
RIVAL_BYE.new = "New puts down the broom: 'My break started. Sorry!'  New sits on a bucket.";
RIVAL_BYE.jo = "Jo drops the mop: 'I quit. Until tomorrow.'  Jo sits against the wall.";

// New and Jo are not heroes, so they do not exist in D.heroes. Their numbers are in D.mates.
const _makeRivalsHistory = BattleScene.prototype.makeRivals;
const _rivalActHistory = BattleScene.prototype.rivalAct;

Object.assign(BattleScene.prototype, {
  // for Thanet's fight the two helpers are always New and Jo
  makeRivals: function (ids) {
    if (this.stageId !== "thanet") return _makeRivalsHistory.call(this, ids);
    var self = this;
    var spots = [[9, 1], [9, 4]];
    var level = this.level();
    return D.partimer.mates.map(function (id, i) {
      var m = D.mates[id];
      var r = self.makeFoe(id, m, spots[i], Math.round(m.hp * level.rivalHp));
      r.foe = true;
      r.used = {};
      r.angry = false;
      return r;
    });
  },

  rivalAct: function (r, plan, lines, mult) {
    if (r.id === "new" || r.id === "jo") return this.mateAct(r, plan, lines, mult);
    return _rivalActHistory.call(this, r, plan, lines, mult);
  },

  /* ================= the toilet as a fight board ================= */
  // teal tiles on the back wall, orange stall doors, a pale tile floor
  paintToiletFight: function (g) {
    var T = GRID.tile;
    g.fillStyle(0x2f5560, 1); g.fillRect(0, 0, W, H);
    g.fillStyle(0x37646f, 1); g.fillRect(0, 0, W, GRID.oy - 4);
    g.lineStyle(1, 0x4b7f8b, 0.7);
    for (var x = 0; x < W; x += 20) g.lineBetween(x, 0, x, GRID.oy - 4);
    for (var y = 0; y < GRID.oy - 4; y += 20) g.lineBetween(0, y, W, y);
    g.fillStyle(0xd9d2b8, 1); g.fillRect(0, GRID.oy - 4, W, 4);
    // the floor
    for (var r = 0; r < GRID.rows; r++) {
      for (var c = 0; c < GRID.cols; c++) {
        var fx = GRID.ox + c * T, fy = GRID.oy + r * T;
        g.fillStyle((c + r) % 2 ? 0xdbe8ec : 0xc7dbe1, 1);
        g.fillRect(fx, fy, T, T);
        g.lineStyle(1, 0x000000, 0.14);
        g.strokeRect(fx, fy, T, T);
      }
    }
    // a drain and a puddle in the middle
    g.fillStyle(0x7fa8b6, 0.55); g.fillEllipse(GRID.ox + 6 * T + 10, GRID.oy + 5 * T - 24, 90, 26);
    g.fillStyle(0x4a5560, 1); g.fillCircle(GRID.ox + 6 * T + 8, GRID.oy + 3 * T + 32, 9);
    g.lineStyle(1, 0x1a1a24, 1); g.lineBetween(GRID.ox + 6 * T + 2, GRID.oy + 3 * T + 32, GRID.ox + 6 * T + 14, GRID.oy + 3 * T + 32);
    // right wall: a row of orange stall doors, seen from the side
    for (var s = 0; s < 3; s++) {
      var sy = 92 + s * 118;
      g.fillStyle(0xe8892f, 1); g.fillRect(728 + DW, sy, 64, 80);
      g.fillStyle(0xc9701a, 1); g.fillRect(728 + DW, sy, 64, 6); g.fillRect(728 + DW, sy + 74, 64, 6);
      g.fillStyle(0xf2a85a, 1); g.fillRect(736 + DW, sy + 14, 48, 6); g.fillRect(736 + DW, sy + 26, 48, 6); g.fillRect(736 + DW, sy + 38, 48, 6);
      g.fillStyle(0xf4e9c8, 1); g.fillCircle(742 + DW, sy + 56, 3);
    }
    // left wall: sinks with a mirror above
    for (var k = 0; k < 3; k++) {
      var ky = 92 + k * 118;
      g.fillStyle(0xbfe3f5, 1); g.fillRect(10, ky, 52, 34);
      g.fillStyle(0xeaf6fb, 1); g.fillRect(14, ky + 4, 8, 26);
      g.fillStyle(0xf4f0e6, 1); g.fillRect(8, ky + 44, 56, 28);
      g.fillStyle(0xcfd6dc, 1); g.fillRect(14, ky + 50, 44, 16);
      g.fillStyle(0x8a8f9c, 1); g.fillRect(34, ky + 40, 4, 8);
    }
  },

  /* ================= Thanet ================= */
  //   TRAY    - a stack of canteen trays, thrown from far away     MOP     - a soaking wet mop: big hit, and the target slips
  //   MEETING - everyone, and one friend has to write the minutes  PITCH   - the Partimer card: one friend loses a turn
  //   LUNCH RUSH - the '!' squares, like Nette's exam
  planThanet: function (steps) {
    var b = this.boss;
    var heroes = this.livingHeroes();
    var pool = heroes.filter(function (h) { return !(h.inLove > 0); });
    if (!pool.length) pool = heroes;
    pool = this.baitPool(pool);                  // Manggon's Ragebait
    var reach = this.reachFor(b, steps);
    var far = { tray: 6, mop: 3, pitch: 4 };      // the others work from anywhere
    var inReach = function (move) {
      return pool.filter(function (h) {
        if (move === "pitch" && h.bored) return false;
        return reach.some(function (n) { return GRID.dist(n, h) <= far[move]; });
      });
    };
    var moves = [["tray", 3], ["mop", 3], ["meeting", 2], ["pitch", 2], ["rush", b.phase2 ? 5 : 3]]
      .filter(function (m) { return m[0] !== b.last && (!far[m[0]] || inReach(m[0]).length); });
    var move = weighted(moves);
    if (b.force) { move = b.force; b.force = null; }   // used for testing
    if (far[move] && !inReach(move).length) move = "meeting";
    b.last = move;

    var list = far[move] ? inReach(move) : pool;
    var target = this.pickTarget(list);
    var radius = this.rule("examRadius", D.battle.examRadius);
    var score = function (n) {
      if (move === "rush") return heroes.filter(function (h) { return GRID.dist(n, h) <= radius; }).length * 10 - n.d;
      var nearest = Math.min.apply(null, heroes.map(function (h) { return GRID.dist(n, h); }));
      return -Math.abs(nearest - 2) * 10 - n.d;
    };
    var spots = reach.filter(function (n) { return !far[move] || GRID.dist(n, target) <= far[move]; });
    var node = spots.reduce(function (best, n) { return !best || score(n) > score(best) ? n : best; }, null) || reach[0];
    return { move: move, target: target, node: node };
  },

  thanetAttack: function (plan, lines, mult) {
    var self = this;
    var b = this.boss;
    var bu = b.unit;
    var t = plan.target;
    var heroes = this.livingHeroes();
    var dmg;
    VOICE.say("thanet", plan.move);

    if (plan.move === "tray") {
      dmg = Math.round((8 + rnd(0, 3)) * mult);
      this.fxProj(bu, t.unit, "bag", 3, true);
      this.shout(b, "TRAYS!", "#ffd866");
      lines.push("TRAYS! Thanet throws a stack of canteen trays at " + t.name + ". " + dmg + " damage.");
      this.hurt(t, dmg, lines);

    } else if (plan.move === "mop") {
      dmg = Math.round((11 + rnd(0, 3)) * mult);
      this.fxLunge(bu, t.unit);
      this.shout(b, "MOP!", "#7fdbff");
      lines.push("MOP! Thanet swings a soaking wet mop at " + t.name + ". " + dmg + " damage.");
      this.hurt(t, dmg, lines);
      if (t.alive && !(t.inLove > 0)) {
        t.stuck = 1;
        this.shout(t, "SLIPPED!", "#9ec5ff");
        lines.push(t.name + " slips on the wet floor and cannot walk next turn.");
      }

    } else if (plan.move === "meeting") {
      dmg = Math.round(4 * mult);
      this.cameras.main.shake(this.dur(150), 0.004);
      this.shout(b, "MEETING!", "#e0b36a");
      lines.push("STAFF MEETING! Thanet: 'Everybody listen. This will only take three hours.'  Everyone takes " + dmg + " damage.");
      heroes.forEach(function (x) { self.hurt(x, dmg, lines); });
      var left = heroes.filter(function (x) { return x.alive && !(x.inLove > 0); });
      if (left.length) {
        var w = left[rnd(0, left.length - 1)];
        w.hw = 1;
        lines.push(w.name + " has to write the meeting notes: HOMEWORK (next attack -40%).");
      }

    } else if (plan.move === "pitch") {
      this.shout(b, "JOIN US!", "#ffb38a");
      lines.push("Thanet pulls out a Partimer card. 'Join the gang. Free snacks. Terrible pay.'");
      if (t.alive && !(t.inLove > 0)) {
        t.bored = "pitch";
        lines.push(t.name + " is reading the tiny print and will lose the next turn.");
      }

    } else {
      this.cameras.main.shake(this.dur(200), 0.005);
      this.shout(b, "LUNCH RUSH!", "#ff8a80");
      lines.push("Thanet: 'Lunch rush is coming. Nobody leaves their post.'");
      lines.push("LUNCH RUSH! It hits the '!' squares next turn. Walk out, make Thanet talk, or daze Thanet!");
      this.startExam();
    }
  },

  /* ================= New and Jo ================= */
  mateAct: function (r, plan, lines, mult) {
    var t = plan.target;
    var u = r.unit;
    var move = plan.move;
    if (move === "closer") { lines.push(r.name + " moves closer."); return; }
    r.used[move] = (r.used[move] || 0) + 1;
    VOICE.say(r.id, move);
    var power = function (n) { return Math.max(1, Math.round(n * mult)); };
    var atk = D.mates[r.id].atk;
    var dmg;

    if (move === "broom") {
      dmg = power(atk + rnd(0, 3));
      this.fxLunge(u, t.unit);
      lines.push("New whacks " + t.name + " with a broom! " + dmg + " damage.");
      this.hurt(t, dmg, lines);

    } else if (move === "coins") {
      dmg = power(8 + rnd(0, 3));
      this.fxProj(u, t.unit, "coin", 3, true);
      lines.push("New flicks coins from the tip jar at " + t.name + "! " + dmg + " damage.");
      this.hurt(t, dmg, lines);

    } else if (move === "chatterbox") {      // the Partimer card
      this.shout(r, "JOIN US!", "#ffffff");
      lines.push("New hands " + t.name + " a Partimer card: 'Sign here. Just here. And here.'");
      if (t.alive && !(t.inLove > 0)) {
        t.bored = "pitch";
        lines.push(t.name + " is reading the tiny print and will lose the next turn.");
      }

    } else if (move === "mop") {
      dmg = power(atk + rnd(0, 3));
      this.fxLunge(u, t.unit);
      lines.push("Jo smacks " + t.name + " with the mop! " + dmg + " damage.");
      this.hurt(t, dmg, lines);

    } else if (move === "reio") {            // the wet floor
      dmg = power(5 + rnd(0, 3));
      this.fxProj(u, t.unit, "star", 3, true);
      lines.push("Jo tips a puddle of soapy water under " + t.name + "! " + dmg + " damage.");
      this.hurt(t, dmg, lines);
      if (t.alive && !(t.inLove > 0)) {
        t.stuck = 1;
        this.shout(t, "SLIPPED!", "#9ec5ff");
        lines.push(t.name + " slips and cannot walk next turn.");
      }

    } else {      // bucket
      dmg = power(13 + rnd(0, 3));
      this.fxProj(u, t.unit, "bag", 3, true);
      this.shout(t, "SPLASH!", "#7fdbff");
      lines.push("Jo empties the whole mop bucket over " + t.name + "! " + dmg + " damage.");
      this.hurt(t, dmg, lines);
    }
  }
});
