// arena-data.js - the numbers of the REAL-TIME boss fight (co-op only): what every friend can do and how fast,
// what Nette does, and how the number of players changes the fight. The rules that use this are in scene-arena.js.
//
// A friend's skills: n = the name (same as in data.js), cd = seconds until it can be used again, type = what it does:
//   melee  hits the boss when close (range)       shot   flies to the boss (speed, pierce = goes through)
//   aoe    a burst on the boss (r)                 dash   runs toward the boss and hits (dist)
//   self   a power-up on the friend (what, dur)    team   a power-up for everybody (what, dur)
//   heal   heals the friend with the least HP      revive stands a fallen friend up (pct)
//   debuff weakens the boss (what, dur)            turret a Dog Shocker that zaps the boss near it
//   taunt  the boss must hit this friend (dur)     push   knocks the boss back
// k = the damage as a multiple of the friend's atk (data.js). A skill with "first" is the plain attack (no cooldown to speak of).

const ARENA = {
  speed: { pk: 188, peach: 210, auto: 188, duke: 184, meily: 188, first: 184, keano: 188, khaohom: 188, manggon: 162 },   // pixels a second
  heroRadius: 22,
  heroHp: 2.4,          // arena health = the friend's health in data.js times this
  cdMult: 0.7,          // every cooldown is multiplied by this (faster fighting)
  basicCd: 0.42,        // the plain attack
  combo: [1, 1.15, 1.9], comboWindow: 900,          // the plain attack is a 3-hit combo; the third hit is big and pushes
  dodge: { cd: 0.9, dist: 130, ms: 160, safe: 380, perfect: 520 },     // ms of safety; "perfect" = the window for timing moves
  hurtSafe: 800,        // ms of protection after being hit
  lagGrace: 120,        // a guest's dodge may arrive this late and still count
  revive: { near: 62, ms: 3000, hp: 0.3 },          // stand next to a knocked-out friend to get them up

  skills: {
    pk: [
      { n: "Attack", cd: 0.7, type: "melee", k: 1.3, range: 74 },
      { n: "Chatterbox", cd: 15, type: "debuff", what: "stun", dur: 2, also: "exposed", mult: 1.5, alsoDur: 5 },
      { n: "Throw the Desk", cd: 9, type: "shot", k: 4.2, speed: 460, range: 520, art: "desk" },
      { n: "BlackPCX", cd: 8, type: "dash", k: 3, dist: 300 },
      { n: "Science Test Meltdown", cd: 28, type: "self", what: "dmg", mult: 2, dur: 6 }
    ],
    peach: [
      { n: "Cheap Shot", cd: 0.65, type: "melee", k: 1.15, range: 72, crit: 0.35 },
      { n: "Trash Talk", cd: 13, type: "debuff", what: "weak", dur: 6 },
      { n: "Dog Shocker", cd: 18, type: "turret", k: 0.9, dur: 8, r: 120 },
      { n: "Jasmine Tea", cd: 12, type: "self", what: "tea", heal: 10 },
      { n: "No Sleep Power", cd: 14, type: "debuff", what: "exposed", mult: 1.3, dur: 6 },
      { n: "Blow Back", cd: 16, type: "self", what: "reflect", dur: 4 }
    ],
    auto: [
      { n: "Plug Zap", cd: 0.75, type: "shot", k: 1.25, speed: 620, range: 300, art: "zap" },
      { n: "Ear Gust", cd: 8, type: "push", k: 1.6, dist: 110 },
      { n: "Spring Jump", cd: 9, type: "dash", k: 1.7, dist: 220, dodge: 0.9 },
      { n: "Rage Quit", cd: 30, type: "aoe", k: 5.5, r: 130, needs: "mad" }
    ],
    meily: [
      { n: "Handbag Swing", cd: 0.8, type: "melee", k: 1.1, range: 72 },
      { n: "Loud Voice", cd: 16, type: "debuff", what: "stun", dur: 1.6, range: 240 },
      { n: "Fix It!", cd: 8, type: "heal", hp: 15, range: 300 },
      { n: "Strawberry Cheesecake", cd: 10, type: "heal", hp: 12, range: 9999 },
      { n: "Girl Squad Combo", cd: 11, type: "aoe", k: 2.4, r: 120, heal: 5 }
    ],
    duke: [
      { n: "Big Right Hand", cd: 0.9, type: "melee", k: 1.8, range: 78, train: true },
      { n: "Hand Training", cd: 14, type: "self", what: "train", dur: 14 },
      { n: "Ping Pong", cd: 10, type: "shot", k: 3.4, speed: 520, range: 760, art: "ball", pierce: true },
      { n: "Reio Left Arm", cd: 12, type: "debuff", what: "slime", dur: 4, heal: 6 },
      { n: "Grab Auto's Ear", cd: 18, type: "aoe", k: 3.4, r: 110 },
      { n: "Rotten Shoe", cd: 12, type: "shot", k: 4.6, speed: 420, range: 520, art: "shoe" }
    ],
    first: [
      { n: "Backpack Swing", cd: 0.8, type: "melee", k: 1.4, range: 76 },
      { n: "Call LEK", cd: 15, type: "taunt", dur: 5, k: 0.8 },
      { n: "Call DRAGO", cd: 24, type: "aoe", k: 4.2, r: 999 },
      { n: "OOB AMP OOB", cd: 45, type: "shot", k: 10, speed: 700, range: 900, art: "beam", pierce: true }
    ],
    keano: [
      { n: "Luxury Pen Stab", cd: 0.7, type: "melee", k: 1.25, range: 72 },
      { n: "Throw Pen", cd: 7, type: "shot", k: 3.2, speed: 560, range: 560, art: "pen" },
      { n: "Building Potential", cd: 20, type: "team", what: "forge", dur: 10 },
      { n: "KKK Recharge", cd: 45, type: "team", what: "recharge" }
    ],
    khaohom: [
      { n: "Makeup Set Throw", cd: 1.1, type: "shot", k: 1.2, speed: 520, range: 420, art: "makeup", dot: true },
      { n: "First Aid", cd: 30, type: "revive", pct: 0.35 },
      { n: "Purify", cd: 10, type: "team", what: "purify" },
      { n: "Girl Squad Combo", cd: 11, type: "aoe", k: 2.4, r: 120, heal: 5 }
    ],
    manggon: [
      { n: "Belly Bump", cd: 0.9, type: "melee", k: 1.4, range: 76 },
      { n: "BB Gun", cd: 1.5, type: "shot", k: 0.9, speed: 540, range: 640, art: "bb", pierce: true },
      { n: "Push", cd: 8, type: "push", k: 1.6, dist: 120 },
      { n: "Golden Body", cd: 22, type: "self", what: "gold", mult: 0.5, dur: 6 }
    ]
  },

  // how many friends are in the fight changes everything: more friends = a harder boss (on every difficulty in SETTINGS)
  // index 0 is 1 player ... index 4 is 5 players
  byPlayers: {
    hp:    [0.55, 1.0, 1.6, 2.2, 2.8],     // the bosses' health
    dmg:   [0.85, 1.0, 1.15, 1.3, 1.45],   // how hard they hit
    pace:  [1.30, 1.0, 0.88, 0.78, 0.7],   // time between attacks (smaller = faster)
    zones: [1, 1, 1, 2, 2]                 // extra circles in the big attacks
  },
  count: function (n) { return Math.max(1, Math.min(5, n | 0)) - 1; },
  hp: function (n) { return ARENA.byPlayers.hp[ARENA.count(n)]; },
  dmg: function (n) { return ARENA.byPlayers.dmg[ARENA.count(n)]; },
  pace: function (n) { return ARENA.byPlayers.pace[ARENA.count(n)]; },

  baseHp: { easy: 1900, normal: 3000, hard: 4200, impossible: 6000 },
  hit: { easy: 0.45, normal: 0.7, hard: 1.05, impossible: 1.5 },          // damage of everything a boss does

  // How forgiving each difficulty is:
  //   wind  = how long a red warning stays (bigger = more time to get out)     rest = the pause between attacks
  //   chain = chance of a second attack straight after (phase 2)               rage = how much shorter the pause gets in phase 1, 2, 3
  //   mash  = how many presses a DEADLIFT needs (share of the full number)
  //   wake  = SECOND WIND: this many times, when everybody is knocked out, they all stand up again
  ease: {
    easy:       { wind: 1.5,  rest: 1.6,  chain: 0.15, rage: [1, 0.9, 0.8],   mash: 0.6,  wake: 2 },
    normal:     { wind: 1.3,  rest: 1.3,  chain: 0.4,  rage: [1, 0.85, 0.72], mash: 0.75, wake: 1 },
    hard:       { wind: 1.12, rest: 1.1,  chain: 0.6,  rage: [1, 0.82, 0.66], mash: 0.9,  wake: 0 },
    impossible: { wind: 1,    rest: 1,    chain: 0.7,  rage: [1, 0.8, 0.62],  mash: 1,    wake: 0 }
  },

  // Manggon's Bodyguard: friends this close to him get their hits on him instead. Smaller on harder difficulties.
  guard: { easy: 170, normal: 135, hard: 105, impossible: 85 },

  // turn-based test fights in a room
  turnBased: { hp: [0.6, 1.0, 1.35, 1.7, 2.0], power: [0.8, 1.0, 1.1, 1.2, 1.3] },

  // ---------------------------------------------------------------- the bosses
  // A move: type = shot (flying things), circle (red circles), ring (around the boss), charge (a dash along a line),
  // lane (a band across the whole floor), safe (everything outside the green circle), melee (close swing), heal,
  // lecture (stands still, takes more damage), mash (press ATTACK fast to get free), timing (press DODGE at the last moment).
  // wind = warning time in ms, dmg = damage before difficulty and player count, w = how often, p2 = only in phase 2,
  // then = the move that follows at once in phase 2 (a combo).
  bosses: {
    nette: {
      hpMul: 1, speed: 92, keep: 200, moves: {
        physics:  { type: "shot", w: 3, wind: 600, dmg: 11, art: "book", speed: 520, r: 16, n: 1, say: "PHYSICS!", then: "quiz" },
        chem:     { type: "circle", w: 3, wind: 850, dmg: 6, r: 80, burn: 3, say: "CHEMICAL!" },
        bio:      { type: "circle", w: 2, wind: 650, dmg: 5, r: 66, stun: 1000, say: "BIOLOGY!", then: "physics" },
        quiz:     { type: "charge", w: 3, wind: 650, dmg: 9, len: 340, width: 74, say: "POP QUIZ!" },
        homework: { type: "ring", w: 2, wind: 800, dmg: 7, r: 165, say: "HOMEWORK!" },
        remark:   { type: "shot", w: 2, wind: 550, dmg: 4, art: "talk", speed: 640, r: 12, n: 3, spread: 0.22, say: "SMART REMARK", mock: true },
        lecture:  { type: "lecture", w: 1, ms: 3200, say: "LECTURE!" },
        exam:     { type: "circle", w: 2, w2: 4, wind: 1300, dmg: 11, r: 95, all: true, say: "EXAM TIME!" }
      }
    },
    chaem: {          // Nette's helper
      hp: 0.14, speed: 120, keep: 60, pace: 1.7, moves: {
        poke: { type: "melee", w: 3, wind: 550, dmg: 6, r: 56 },
        talk: { type: "shot", w: 2, wind: 700, dmg: 3, art: "talk", speed: 380, r: 12, n: 1, stun: 600 }
      }
    },
    supinij: {
      hpMul: 1.1, speed: 88, keep: 220, moves: {
        quiz:     { type: "shot", w: 3, wind: 600, dmg: 8, art: "talk", speed: 560, r: 14, n: 3, spread: 0.28, say: "WHAT YEAR?!" },
        book:     { type: "circle", w: 3, wind: 850, dmg: 13, r: 78, say: "VOLUME THREE!", then: "quiz" },
        timeline: { type: "lane", w: 3, wind: 950, dmg: 9, h: 84, say: "TIMELINE!", then: "timeline" },
        essay:    { type: "circle", w: 2, wind: 1100, dmg: 7, r: 62, rain: 7, say: "ESSAY!" },
        reading:  { type: "circle", w: 2, wind: 900, dmg: 2, r: 92, stun: 1700, say: "CHAPTER ONE...", then: "book" },
        midterm:  { type: "safe", w: 2, w2: 4, wind: 1600, dmg: 16, r: 92, say: "MIDTERM!" }
      }
    },
    thanet: {
      hpMul: 0.85, speed: 112, keep: 170, moves: {
        tray:    { type: "shot", w: 3, wind: 550, dmg: 9, art: "desk", speed: 500, r: 15, n: 5, spread: 0.24, say: "TRAYS!", then: "mop" },
        mop:     { type: "charge", w: 3, wind: 600, dmg: 12, len: 300, width: 90, slow: 1800, say: "MOP!", then: "tray" },
        meeting: { type: "safe", w: 2, wind: 1500, dmg: 9, r: 105, say: "MEETING!" },
        pitch:   { type: "shot", w: 2, wind: 650, dmg: 2, art: "pen", speed: 430, r: 18, n: 1, stun: 1600, say: "JOIN US!", then: "mop" },
        rush:    { type: "lane", w: 2, w2: 4, wind: 1100, dmg: 13, h: 100, twice: true, say: "LUNCH RUSH!" }
      }
    },
    new: {
      hp: 0.16, speed: 118, keep: 150, pace: 1.6, moves: {
        broom: { type: "melee", w: 3, wind: 600, dmg: 8, r: 62 },
        coins: { type: "shot", w: 2, wind: 650, dmg: 6, art: "zap", speed: 460, r: 11, n: 3, spread: 0.2 }
      }
    },
    jo: {
      hp: 0.18, speed: 104, keep: 90, pace: 1.7, moves: {
        mop:    { type: "melee", w: 3, wind: 650, dmg: 9, r: 66 },
        puddle: { type: "circle", w: 2, wind: 800, dmg: 5, r: 66, slow: 1800 }
      }
    },
    kongpandin: {
      hpMul: 1.25, speed: 100, keep: 130, moves: {
        weights:    { type: "timing", w: 3, wind: 1100, dmg: 16, say: "WEIGHT TRAINING!" },
        deadlift:   { type: "mash", w: 3, wind: 500, dmg: 20, need: 9, ms: 2400, say: "DEADLIFT!" },
        motorcycle: { type: "charge", w: 3, wind: 750, dmg: 15, len: 520, width: 80, say: "MOTORCYCLE!", then: "slam" },
        slam:       { type: "ring", w: 3, wind: 850, dmg: 14, r: 160, say: "SQUAT SLAM!" },
        punch:      { type: "melee", w: 3, wind: 550, dmg: 12, r: 74, then: "slam" },
        shake:      { type: "heal", w: 2, wind: 1400, pct: 0.09, say: "PROTEIN SHAKE!" },
        exam:       { type: "circle", w: 1, w2: 3, wind: 1300, dmg: 11, r: 92, all: true, say: "ENGLISH TEST!" }
      }
    },
    // Supinij's side: friends nobody in the room picked
    pk:   { hp: 0.16, speed: 130, keep: 60,  pace: 1.6, moves: { punch: { type: "melee", w: 3, wind: 550, dmg: 9, r: 58 }, desk: { type: "shot", w: 2, wind: 900, dmg: 11, art: "desk", speed: 420, r: 18, n: 1 } } },
    duke: { hp: 0.16, speed: 115, keep: 120, pace: 1.7, moves: { hand: { type: "melee", w: 3, wind: 650, dmg: 10, r: 66 }, shoe: { type: "circle", w: 2, wind: 900, dmg: 8, r: 70, burn: 2 } } },
    auto: { hp: 0.14, speed: 120, keep: 220, pace: 1.7, moves: { zap: { type: "shot", w: 3, wind: 650, dmg: 7, art: "zap", speed: 560, r: 11, n: 1 }, spring: { type: "charge", w: 2, wind: 700, dmg: 8, len: 280, width: 60 } } }
  },

  // who stands on the boss's side
  side: function (boss, rivals) {
    if (boss === "nette") return ["chaem"];
    if (boss === "thanet") return ["new", "jo"];
    if (boss === "supinij") return (rivals || []).filter(function (id) { return !!ARENA.bosses[id]; });
    return [];
  },

  // every fighter on the boss's side, the same on every screen: [{ uid, id, hp, main, must }]
  foes: function (boss, rivals, diffKey, n) {
    var base = (ARENA.baseHp[diffKey] || ARENA.baseHp.normal) * ARENA.hp(n);
    var list = [{ uid: 0, id: boss, hp: Math.round(base * ARENA.bosses[boss].hpMul), main: true, must: true }];
    ARENA.side(boss, rivals).forEach(function (id, i) {
      list.push({ uid: i + 1, id: id, hp: Math.round(base * ARENA.bosses[id].hp), main: false, must: boss !== "nette" });
    });
    return list;
  }
};
