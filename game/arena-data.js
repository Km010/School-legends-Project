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
  speed: { pk: 150, peach: 168, auto: 150, duke: 148, meily: 150, first: 148, keano: 150, khaohom: 150, manggon: 128 },   // pixels a second
  bossSpeed: 62, bossRadius: 54, heroRadius: 24,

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
    hp:    [0.55, 1.0, 1.6, 2.2, 2.8],     // the boss's health (more friends hit her more often, so it does not grow as fast as the damage)
    dmg:   [0.70, 1.0, 1.18, 1.35, 1.5],   // how hard she hits
    pace:  [1.35, 1.0, 0.88, 0.78, 0.7],   // time between her attacks (smaller = faster)
    zones: [1, 1, 1, 2, 2]                 // how many circles an EXAM makes on top of one per friend
  },
  count: function (n) { return Math.max(1, Math.min(5, n | 0)) - 1; },
  hp: function (n) { return ARENA.byPlayers.hp[ARENA.count(n)]; },
  dmg: function (n) { return ARENA.byPlayers.dmg[ARENA.count(n)]; },
  pace: function (n) { return ARENA.byPlayers.pace[ARENA.count(n)]; },

  // the boss's health for this difficulty and this many friends
  bossHp: function (diff, n) { return Math.round(diff.bossHp * 5 * ARENA.hp(n)); },

  // Manggon's Bodyguard: friends this close to him get their hits on him instead. Smaller on harder difficulties.
  guard: { easy: 170, normal: 135, hard: 105, impossible: 85 },

  // turn-based bosses in co-op (Supinij, Thanet, Kongpandin) use the same idea: health and strength by number of players
  turnBased: { hp: [0.6, 1.0, 1.35, 1.7, 2.0], power: [0.8, 1.0, 1.1, 1.2, 1.3] }
};
