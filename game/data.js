// ============================================================
//  GAME DATA - edit this file to add friends, jokes and lore.
//  You do not need to touch main.js to change names, stats,
//  dialogue or skill numbers.
//  Everything marked (placeholder) is a stand-in until you
//  send the real details.
// ============================================================
window.GAME_DATA = {
  gameTitle: "SCHOOL LEGENDS",
  subtitle: "Prototype - Chapter 1: The Science Test (placeholder story)",
  startGold: 50,

  // The stories you can pick at NEW GAME. Set ready: true when the senior high story is written.
  stories: [
    { id: "junior", name: "JUNIOR HIGH", years: "M.1 - M.3", blurb: "Chapter 1: The Science Test", ready: true },
    { id: "senior", name: "SENIOR HIGH", years: "M.4 - M.6", blurb: "A different story. Coming soon.", ready: false }
  ],

  // The gang can have this many members at most, PK included.
  maxParty: 5,

  // Chance (0 to 1) that Yaya walks past and Peach loses his turn.
  yayaChance: 0.17,

  // The item PK broke in real life. Change this to the real thing
  // (pencil case? calculator? water bottle?) and it shows up in the battle text.
  brokenItem: "pencil case (placeholder)",

  heroes: {
    pk: {
      id: "pk",
      name: "PK",
      title: "The Science Test Hulk",
      color: 0xd9534f,
      hp: 44,
      atk: 9,
      catchphrase: "Say that again. I dare you.",
      role: "Berserker",
      joke: "Talkative and friendly, until someone pushes him. Then he is a Hulk who can't stop. During a science test he threw his neighbour's pencil case so hard it broke, and he had to pay for it.",
      skills: [
        { id: "attack", name: "Attack", desc: "A normal punch.", target: "foe", min: 1, max: 1 },
        { id: "chatterbox", name: "Chatterbox", desc: "Gets the enemy talking. They skip 2 turns of fighting and take +50% damage.", uses: 2, target: "foe", min: 1, max: 4 },
        { id: "throw", name: "Throw the Desk", desc: "Big damage, but something gets broken.", uses: 1, target: "foe", min: 2, max: 5 },
        { id: "pcx", name: "BlackPCX", desc: "Rides his black PCX scooter at an enemy, rams it, then rides back to where he started. The tyres leave marks (a small repair bill).", uses: 2, target: "foe", min: 2, max: 6 },
        { id: "rage", name: "Science Test Meltdown", desc: "3 turns of double damage. He can't stop, and may hit friends.", uses: 1, target: "self" }
      ]
    },
    peach: {
      id: "peach",
      name: "Peach",
      title: "The Jasmine Assassin",
      color: 0x4fbf9f,
      hp: 34,
      atk: 9,
      catchphrase: "Is that all you've got? (placeholder - send his real one)",
      role: "Assassin",
      joke: "Chinese, annoying, a trash-talker who adores jasmine tea. Weakness: Yaya. She liked him once, but gave up when he kept playing Clash Royale and laughing at the 'dog shocker'. He still tries.",
      skills: [
        { id: "cheapshot", name: "Cheap Shot", desc: "Quick stab. 35% chance to crit for double damage.", target: "foe", min: 1, max: 1 },
        { id: "trashtalk", name: "Trash Talk", desc: "The enemy argues back, and deals half damage for 2 turns.", hellDesc: "The enemy argues back, and hits a bit softer for 2 turns.", uses: 3, target: "foe", min: 1, max: 3 },
        { id: "tesla", name: "Dog Shocker", desc: "Tower: zaps EVERYONE in its 3x3 each round, friends too.", uses: 2, target: "tile", min: 1, max: 3 },
        { id: "tea", name: "Jasmine Tea", desc: "Heals 10 HP. His next Cheap Shot is a sure crit.", hellDesc: "Heals 5 HP. His next Cheap Shot is a sure crit.", uses: 3, target: "self" },
        { id: "nosleep", name: "No Sleep Power", desc: "The enemy takes +30% damage for 2 turns.", uses: 2, target: "foe", min: 1, max: 4 },
        { id: "blowback", name: "Blow Back", desc: "Absorbs 45% of each hit and blows it back, 1 turn.", uses: 2, target: "self" }
      ]
    },
    auto: {
      id: "auto",
      name: "Auto",
      title: "The Big-Ear Mage",
      color: 0x9b7edc,
      hp: 42,
      atk: 8,
      catchphrase: "Do NOT look at my ears.",
      role: "Mage",
      joke: "Looks like a tired salesman and has big ears. Angry at everything. He walks like a spring and sometimes just jumps. Mock his ears and he blows wind at you. Touch his ear while he's gaming and everything explodes.",
      skills: [
        { id: "plug", name: "Plug Zap", desc: "Jabs the enemy with his plug for electric damage.", target: "foe", min: 1, max: 2 },
        { id: "gust", name: "Ear Gust", desc: "Wind out of his ear. Pushes the enemy back. 60% more damage when he is MAD.", uses: 2, target: "foeline", min: 1, max: 3 },
        { id: "spring", name: "Spring Jump", desc: "Bounces over everything to land next to an enemy. Dodges the next hit.", uses: 2, target: "foe", min: 1, max: 4 },
        { id: "ragequit", name: "Rage Quit", desc: "Blows up everything close, friends too. Needs MAD (he snaps at half HP).", uses: 1, target: "area", min: 0, max: 2 }
      ]
    },
    meily: {
      id: "meily",
      name: "Meily",
      mainMenu: false,     // not on the title screen or in WHO DO YOU PLAY AS (she is still a friend you can recruit)
      title: "The Rainbow Queen",
      color: 0xf48fb1,
      gender: "f",
      hp: 34,
      atk: 7,
      catchphrase: "EXCUSE ME?! I CAN FIX THAT!",
      role: "Cleric",
      joke: "Loud, beautiful, and very proud of it. She can fix situations nobody else can fix. When the enemy is a girl she enters Rainbow Love Mode: she heals everyone and floats off into her own world. Fueled by strawberry cheesecake.",
      skills: [
        { id: "attack", name: "Handbag Swing", desc: "Swings her handbag.", target: "foe", min: 1, max: 1 },
        { id: "loud", name: "Loud Voice", desc: "Shouts so loud every enemy nearby skips its next turn.", uses: 2, target: "area", min: 0, max: 3 },
        { id: "fixit", name: "Fix It!", desc: "Heals a friend 15 HP, calms PK and Auto, cuts the bill.", hellDesc: "Heals a friend 8 HP, calms PK and Auto, cuts the bill.", uses: 2, target: "ally", min: 0, max: 3 },
        { id: "cheesecake", name: "Strawberry Cheesecake", desc: "Gives a slice to any friend, anywhere. Heals 12 HP.", hellDesc: "Gives a slice to any friend, anywhere. Heals 6 HP.", uses: 3, target: "ally", min: 0, max: 99 },
        { id: "girlcombo", name: "Girl Squad Combo", desc: "Team attack with a girl standing close. Both heal 5 HP.", hellDesc: "Team attack with a girl standing close. Both heal 3 HP.", uses: 2, target: "foe", min: 1, max: 1 },
        { id: "lovemode", passive: true, name: "Rainbow Love Mode (auto)", desc: "Enemy is a girl? Everyone heals +3 HP and Meily is IN LOVE: nothing can hurt her for 2 turns.", hellDesc: "Enemy is a girl? Everyone heals +2 HP and Meily is IN LOVE: nothing can hurt her for 1 turn." }
      ]
    },
    duke: {
      id: "duke",
      name: "Duke",
      title: "The Shoe Tycoon",
      color: 0x6fb3ff,
      hp: 42,
      atk: 9,
      catchphrase: "Custom shoes, custom problems.",
      role: "Brawler",
      joke: "Handsome and single. His left arm, the Reio Arm, was blessed and shoots glowing magic slime. His right arm is so big it can grab Auto's ear. He owns a shoe shop (weed shoes, rotten shoes) and his brother keeps stealing his money to buy games.",
      skills: [
        { id: "attack", name: "Big Right Hand", desc: "Swings his huge right arm.", target: "foe", min: 1, max: 1 },
        { id: "handtrain", name: "Hand Training", desc: "Trains his giant right hand. Big Right Hand hits +2 harder each time, up to 32 damage.", target: "self" },
        { id: "pingpong", name: "Ping Pong", desc: "Aim, charge and smack a GIANT table tennis ball. It flies straight through everyone it meets, hurting each one (friends too!), and bounces off the walls and tables all around the room.", uses: 3, target: "aim" },
        { id: "reio", name: "Reio Left Arm", desc: "Sticky slime: the enemy can't walk, and deals half damage. Heals Duke.", hellDesc: "Sticky slime: the enemy can't walk, and hits a bit softer. Heals Duke.", uses: 3, target: "foe", min: 1, max: 3 },
        { id: "eargrab", name: "Grab Auto's Ear", desc: "Swings Auto by the ear at an enemy. Auto must be beside Duke, and gets MAD.", uses: 2, target: "foe", min: 1, max: 4 },
        { id: "shoe", name: "Rotten Shoe", desc: "Throws the rottenest shoe from his shop. Huge damage, and the smell ruins things.", uses: 2, target: "foe", min: 2, max: 4 }
      ]
    },
    first: {
      id: "first",
      name: "First",
      title: "The Southern Tamer",
      color: 0xf0ad4e,
      hp: 44,
      atk: 6,
      catchphrase: "Lek oei! Drago oei! Ma ni ta!",   // southern: "come here!" (check the wording with him)
      role: "Tank",
      joke: "A good-looking big guy and a proud otaku. His favourite anime are the sweet love-life ones. Born in Phatthalung in the south, so he calls his pets in a strong southern accent.",
      skills: [
        { id: "attack", name: "Backpack Swing", desc: "Swings his backpack full of anime figures.", target: "foe", min: 1, max: 1 },
        { id: "calllek", name: "Call LEK", desc: "His dog bites a little. The teacher can only attack LEK until First's next turn.", hellDesc: "His dog bites a little and draws attacks, but extra attacks and exams still hit.", uses: 2, target: "self" },
        { id: "calldrago", name: "Call DRAGO", desc: "His bird flies in and gives its life for lightning that hits every enemy.", uses: 1, target: "foe", min: 1, max: 99 },
        { id: "oobamp", name: "OOB AMP OOB", desc: "His secret move. Massive damage. Only once!", uses: 1, target: "foe", min: 1, max: 2 }
      ]
    },
    keano: {
      id: "keano",
      name: "Keano",
      title: "The Pen Blacksmith",
      color: 0xa7b4c2,
      hp: 40,
      atk: 8,
      catchphrase: "Hold still. I'm building potential. (placeholder - send his real one)",
      role: "Blacksmith",
      joke: "Wears glasses and loves forging: swords, axes and very big shields. He can teach anyone a game, and he carries a sharp, fancy, luxury pen.",
      skills: [
        { id: "penstab", name: "Luxury Pen Stab", desc: "Stabs with his sharp, very fancy luxury pen.", target: "foe", min: 1, max: 1 },
        { id: "penthrow", name: "Throw Pen", desc: "Throws his luxury pen from far away. Big damage, but the pen lands on the floor. Walk onto it to pick it up.", target: "foe", min: 2, max: 4 },
        { id: "forge", name: "Building Potential", desc: "Forges a random weapon for the whole team: SWORD, AXE or SHIELD. +44%.", uses: 3, target: "self" },
        { id: "recharge", name: "KKK Recharge", desc: "Teaches the team a game. Each friend gets 1 random spent skill back.", uses: 2, target: "self" }
      ]
    },
    khaohom: {
      id: "khaohom",
      name: "Khaohom",
      mainMenu: false,     // not on the title screen or in WHO DO YOU PLAY AS (she is still a friend you can recruit)
      title: "The Makeup Necromancer",
      color: 0x8e6ad8,
      gender: "f",
      hp: 34,
      atk: 7,
      catchphrase: "Nobody stays down on my watch. (placeholder - send her real one)",
      role: "Necromancer",
      joke: "Meily's friend. A necromancer who carries a first aid kit and a very full makeup set. The kit gets friends back on their feet. The makeup set is for throwing.",
      skills: [
        { id: "makeup", name: "Makeup Set Throw", desc: "CHEMICAL: the enemy takes 10 damage on each of its next 2 turns.", target: "foe", min: 1, max: 3 },
        { id: "revive", name: "First Aid", desc: "Revives a knocked-out friend with 35% HP, anywhere.", hellDesc: "Revives a knocked-out friend with 20% HP, anywhere.", uses: 2, target: "fallen", min: 0, max: 99 },
        { id: "purify", name: "Purify", desc: "Clears every bad effect from one random friend who has one.", uses: 3, target: "self" },
        { id: "girlcombo", name: "Girl Squad Combo", desc: "Team attack with a girl standing close. Both heal 5 HP.", hellDesc: "Team attack with a girl standing close. Both heal 3 HP.", uses: 2, target: "foe", min: 1, max: 1 }
      ]
    },
    manggon: {
      id: "manggon",
      name: "Manggon",
      title: "The Toilet Tank",
      playable: false,     // not a main character: not on the title screen, and you cannot play as him
      color: 0xc9d3de,
      hp: 90,
      atk: 5,
      catchphrase: "Stand behind me. And knock next time.",
      role: "Tank",
      joke: "Very pale, very tall and very big, with short hair. You find him sitting in the first toilet. He takes every hit for the team and gets angrier with each one, but a tank's own skills are a bit... meh.",
      skills: [
        { id: "attack", name: "Belly Bump", desc: "A plain bump. Weak, but every point of damage he deals fills his RAGE bar.", target: "foe", min: 1, max: 1 },
        { id: "bbgun", name: "BB Gun", desc: "Aim, charge and fire one tiny plastic BB from his toy gun. Low damage, but it flies through everyone it meets (friends too!) and bounces around the room.", uses: 7, target: "aim" },
        { id: "push", name: "Push", cost: 12, desc: "Costs 12 RAGE. Small damage, and the enemy slides back 1 square (+3 damage if blocked).", target: "foe", min: 1, max: 1 },
        { id: "golden", name: "Golden Body", cost: 10, desc: "Costs 10 RAGE. For 3 turns he turns to GOLD: every hit on him does half damage (also the hits he takes for friends), but he cannot walk.", target: "self" },
        { id: "bodyguard", passive: true, name: "Bodyguard (auto)", desc: "Hits on the friends nearest to him (3x3) land on him instead. He covers 3 friends on EASY, 2 on NORMAL, 1 on HARD and IMPOSSIBLE. Damage he takes or deals fills his RAGE bar." }
      ]
    }
  },

  // First's pets.
  summons: {
    lek:   { name: "LEK", hp: 48, bite: 3 },          // lots of HP, small bite (3-5)
    drago: { name: "DRAGO", bolt: 13, arc: 9 }       // lightning: the target, then the other enemy
  },

  // Teacher Nette: the M.3 MEP science teacher (MEP Lab, Building 9, room 921).
  // She is NOT as strong as the real M.4-M.6 science teachers, so hp and damage stay modest.
  // Her hp and damage are in "difficulty":
  // Boss strength is chosen in SETTINGS. It does not change with the size of the gang.
  // gymHp = Kongpandin's health. guardMax = how many friends Manggon's Bodyguard covers at once (the nearest ones).
  // gym = Kongpandin's two exercises (battle-gym.js): reps and the size of the green zone (part of the bar) and the time the
  // arrow needs for one way (ms) in WEIGHT TRAINING; what one press adds and what is lost every second in DEADLIFT; chip = the share of the damage a PERFECT lift still lets through; pow = his strength on top of "power"; shakes = how often he heals with a protein shake (heal = share of his health). BEAST MODE (half health) makes the exercises harder and adds the SECOND SET and the SQUAT SLAM.
  difficulty: {
    easy:   { gymHp: 270, guardMax: 3, gym: { reps: 1, zone: 0.30, sweep: 1500, push: 0.10, drain: 0.10, chip: 0, pow: 1.2, shakes: 1, heal: 0.12 },
              bossHp: 180, petHp: 25, power: 1.1, extraAttacks: 0, petAtOnce: false, historyHp: 170, gangHp: 120, rivals: 1, rivalHp: 1.1, rivalHit: 0.75, loot: 30 },
    normal: { gymHp: 420, guardMax: 2, gym: { reps: 2, zone: 0.24, sweep: 1250, push: 0.09, drain: 0.14, chip: 0.15, pow: 1.25, shakes: 2, heal: 0.14 },
              bossHp: 300, petHp: 36, power: 1.6, extraAttacks: 1, petAtOnce: false, historyHp: 245, gangHp: 175, rivals: 2, rivalHp: 1.3, rivalHit: 0.8, loot: 40 },
    hard:   { gymHp: 580, guardMax: 1, gym: { reps: 3, zone: 0.19, sweep: 1050, push: 0.075, drain: 0.17, chip: 0.3, pow: 1.25, shakes: 2, heal: 0.15 },
              bossHp: 430, petHp: 50, power: 2.1, extraAttacks: 2, petAtOnce: true,  historyHp: 370, gangHp: 260, rivals: 3, rivalHp: 1.7, rivalHit: 1.1, loot: 60 },
    // IMPOSSIBLE: HELL. The rules after the first line are only on this difficulty: a rule that a
    // difficulty does not have keeps the usual behaviour (see rule() in scene-battle.js).
    impossible: { gymHp: 660, guardMax: 1, gym: { reps: 3, zone: 0.15, sweep: 900, push: 0.07, drain: 0.19, chip: 0.4, pow: 1.2, shakes: 3, heal: 0.15 },
                  bossHp: 450, petHp: 60, power: 2.2, extraAttacks: 2, petAtOnce: true, historyHp: 390, gangHp: 280, rivals: 3, rivalHp: 1.7, rivalHit: 1.2, loot: 60, lastStand: true,
      hell: true,
      // the enemies
      foeWalk: 1,          // they walk one square further
      smartAim: 0.3,       // chance that an attack goes for the friend with the least HP
      fullExtra: true,     // helpers only take the place of an extra attack while they are still standing
      extraRange: 99,      // extra attacks reach the whole room
      noFreeTurns: true,   // getting serious and handing out the exam still come with extra attacks
      examRadius: 4,
      noRemark: true,      // no Smart Remark (it mostly made PK and Auto stronger)
      burnDmg: 6,
      petPower: 2.2, petHeal: 10, petAnswers: 3, petNoWait: true,
      rivalUses: 2, rivalAngry: 1.6,
      dodgeHp: 0.08,       // Supinij: this much more HP for each of PK, Duke and Auto you keep in your gang
      // your tricks
      noChain: true,       // nobody can be talked or dazed again while already talking or dazed
      alertTurns: 3,
      weakCut: 0.75,       // Trash Talk and Reio Arm: enemy damage x this (not half), and it wears off every turn
      dogResist: true,     // LEK no longer stops the exam, and extra attacks still hit the gang
      healMult: 0.5, reviveShare: 0.2, itemCap: 3, fewerUses: 1, loveTurns: 1, loveRest: 3, yayaChance: 0.3, rageFF: 0.5,
      // the school
      noRun: true, billMult: 4, priceMult: 3, noRepeatItems: true, loseGold: 0.5 }
  },

  boss: {
    name: "Teacher Nette",
    short: "NETTE",
    girl: true,    // she is a girl, so Meily enters Rainbow Love Mode in this fight



    color: 0x5b6ee1,
    // things she says when she starts talking and forgets to fight (her weakness!)
    rambles: [
      "Nette: 'Before we continue, did you know the Philippines has over 7,000 islands? Anyway, mitochondria.'",
      "Nette: 'In my school back then, we did experiments with ONE test tube for the whole class...'",
      "Nette: 'Everything is science. The weather, the food, even your excuses. Especially your excuses.'",
      "Nette: 'That reminds me of a story. It is a long story. It is FOUR stories, actually.'",
      "Nette: 'Class, class, CLASS. I am not angry. I am explaining. Slowly. For an hour.'"
    ]
  },

  // Teacher Supinij: the history teacher (Phanurangsi building, room 625).
  // The friends listed in "rivals" who are NOT in your gang fight on her side:
  // at most 1 on EASY, 2 on NORMAL and all 3 on HARD ("rivals" in difficulty above).
  historyBoss: {
    name: "Teacher Supinij",
    short: "SUPINIJ",
    girl: true,
    color: 0x8a2f3c,
    rivals: ["pk", "duke", "auto"],
    joinLines: {
      pk: "PK: Sorry. She promised me extra marks.",
      duke: "Duke: Nothing personal. She ordered shoes for the whole class.",
      auto: "Auto: You didn't pick me. So I picked HER."
    },
    rambles: [
      "Supinij: 'Which reminds me of the pyramids. Sit down. This takes four thousand years.'",
      "Supinij: 'In my day we memorised every date. EVERY date. Let me begin.'",
      "Supinij: 'You think that was long ago? I have not even reached the good part.'",
      "Supinij: 'There are three causes. Then seven results. Then my own opinion.'"
    ]
  },

  // Teacher Kongpandin: English, and the gym every evening (Building 2, room 224). His fight is in battle-gym.js.
  gymBoss: {
    name: "Teacher Kongpandin",
    short: "KONGPANDIN",
    color: 0x2b4f78,
    rambles: [
      "Kongpandin: 'Protein! P-R-O-T-E-I-N. Thirty grams after every class.'",
      "Kongpandin: 'Present perfect: I HAVE lifted. I have ALWAYS lifted.'",
      "Kongpandin: 'Never skip leg day. Never skip homework. Same rule.'",
      "Kongpandin: 'Let me tell you about my first dumbbell. It was small. I was smaller.'"
    ]
  },

  // The Partimer Gangster: part-timers who hang out in the school toilet next to the canteen.
  // They are the mini-bosses BIG BOSS Sugus wants cleared. It is ONE fight: Thanet leads, New and Jo fight
  // beside him, and all three have to go down ("gangHp" in difficulty is Thanet's health).
  partimer: {
    name: "Thanet",
    short: "THANET",
    color: 0xd9342f,
    mates: ["new", "jo"],
    rambles: [
      "Thanet: 'Welcome to our toilet. Our shift started at six. Nobody asked us to be here.'",
      "Thanet: 'Part-time job, full-time attitude. Remember that.'",
      "Thanet: 'We are the Partimer Gangster. Say it with me. No? Fine, I will say it again.'",
      "Thanet: 'Break time is in twelve minutes. I count them every day.'"
    ]
  },
  // the two who fight beside Thanet (health is multiplied by the difficulty, like Supinij's helpers)
  mates: {
    new: { name: "New", hp: 45, atk: 5 },
    jo:  { name: "Jo",  hp: 50, atk: 6 }
  },

  // ---- The tactical fight: a grid of squares (the MEP Lab, or the history room). ----
  battle: {
    cols: 14, rows: 6,
    tables: [[5, 1], [5, 4], [7, 2], [7, 3]],            // lab tables block the way: [column, row]
    heroStarts: [[3, 2], [3, 3], [3, 1], [3, 4], [2, 2]],
    bossStart: [10, 2],
    petStart: [11, 3],
    walk: { pk: 3, peach: 4, auto: 3, duke: 3, meily: 3, first: 3, keano: 3, khaohom: 3, manggon: 3, nette: 2, chaem: 2, supinij: 2, kongpandin: 3, thanet: 3, new: 4, jo: 3 },
    flankBonus: 0.3,    // close attacks hit this much harder with a second friend next to the enemy
    comboStep: 0.1,     // COMBO: each friend who hits the same enemy in a row adds this much damage...
    comboMax: 0.3,      // ...up to this much (the chain starts again when the enemies' turns come)
    handStep: 2,        // Duke's Hand Training: damage gained each time...
    handMax: 32,        // ...until Big Right Hand reaches this much
    penDamage: 5,       // Keano's Throw Pen: hits like atk + 5..9, from far away
    pcxDamage: 5,       // PK's BlackPCX: atk + 5..8, plus 1 for each square he rides (at most 5)
    pcxRide: 8,         // ...and the road may be at most this many squares long
    // Duke's Ping Pong: a real bouncing ball (speeds are pixels per second on the 64-pixel squares)
    pingSpeedMin: 300,  // thrown with no charge...
    pingSpeedMax: 1000, // ...and with a full charge
    pingDrag: 0.6,      // slows down all the time (higher = stops sooner)
    pingBounce: 0.92,   // keeps this much speed after hitting a wall or table
    pingRadius: 9,      // the ball (sprite and hitbox)
    pingBase: 3,        // a hit does this + speed x pingSpeed damage (+0..1)...
    pingSpeed: 0.0085,
    pingMin: 3,
    pingMaxHits: 8,     // ...and the ball gives up after this many hits (friends count too)
    pingStop: 60,       // it is over when it is slower than this, or has rolled for pingMaxTime seconds
    pingMaxTime: 8,
    pingTurn: 2.6,      // aim turn speed, radians per second
    pingCharge: 0.9,    // seconds from empty to full charge
    // Manggon's BB gun: the same bouncing ball, but tiny, fast and weak (how many bullets: "uses" of the skill)
    bbSpeedMin: 500,
    bbSpeedMax: 1250,
    bbDrag: 0.9,
    bbBounce: 0.85,
    bbRadius: 4,
    bbBase: 1,          // a hit does this + speed x bbSpeed damage (+0..1): 2 to 5
    bbSpeed: 0.0025,
    bbMin: 2,
    bbMaxHits: 3,       // the pellet drops after this many hits
    bbStop: 110,
    bbMaxTime: 4,
    lastStandHp: 0.5,    // IMPOSSIBLE: the last friend standing is saved once; everyone gets up with this share of HP
    lastStandBlast: 0.2, // ...a burst takes this share of every enemy's HP...
    comebackPower: 0.4, // ...then the whole gang deals this much more damage...
    comebackFoe: 1,     // ...and this is the share of their damage the enemies still deal
    gustMad: 1.6,       // Auto's Ear Gust hits this much harder while he is MAD
    furyMax: 24,        // Manggon's RAGE bar: full at this much...
    furyDealt: 1,       // ...he gains this much RAGE for every point of damage he deals...
    furyTaken: 0.5,     // ...and this much for every point he takes (also the hits he takes for a friend)
    guardRange: 1,      // Bodyguard: friends this many squares away (corners count) are covered: 1 = the 3x3 around him (how many: guardMax in difficulty)
    goldTurns: 3,       // Manggon's Golden Body: how many of his own turns it lasts (he cannot walk meanwhile)...
    goldReduce: 0.5,    // ...and the share of every hit on him that it blocks
    pushBonus: 2,       // Manggon's Push: atk + this + 0..2 damage, and the enemy slides back 1 square
    examRadius: 3,      // how far Nette's big exam reaches
    loveTurns: 2,       // how long Meily's Rainbow Love Mode protects her
    loveRest: 2,        // turns before it can happen again
    exposedBonus: 0.3,  // Peach's No Sleep Power: extra damage the enemy takes
    blowBack: 0.45,     // Peach's Blow Back: part of each hit he absorbs and returns
    shockDamage: 4,     // Peach's Dog Shocker: damage to everyone in its 3x3, once a round
    forgeBonus: 0.44,   // Keano's sword (damage), axe (critical chance) and shield (defense)
    forgeTurns: 3,      // how many of their own turns each friend keeps it
    chemDamage: 10,     // Khaohom's makeup set: CHEMICAL damage at the start of the enemy's turn
    chemTurns: 2,       // how many of the enemy's turns it lasts
    reviveShare: 0.35,  // First Aid: part of their full HP a revived friend gets back
    alertTurns: 2,      // after talking or being dazed, they can't be distracted for this many of their turns


  },

  // Cha-em: the teacher's pet. Teacher Nette calls her into the fight.
  pet: {
    name: "Cha-em",
    short: "CHA-EM",
    girl: true,

    maxAnswers: 3,    // how many times she can give Nette HP back
    rambles: [
      "Cha-em: '...and that was only the introduction. Now, part two of my answer...'",
      "Cha-em: 'I read the whole textbook. Twice. Let me start with page one.'",
      "Cha-em: 'Teacher said five minutes. I prepared two hours.'"
    ]
  },

  npcs: {
    pk: {
      x: 230, y: 250, color: 0xd9534f, label: "PK",
      homeName: "THE CLASSROOM (ROOM 233)",
      rejoin: ["PK: Knew you'd be back.", "PK joined your party!"],
      first: ["PK: Science test day. Don't talk to me about my grade.", "PK: Fine, I'm coming.", "PK joined your party!"],
      after: ["PK: Say that again. I dare you."]
    },
    peach: {
      x: 330, y: 470, color: 0x4fbf9f, label: "Peach",
      homeName: "THE CLASSROOM (ROOM 233)",
      rejoin: [
        "Peach: Back already? Fine. I'll bring the tea.",
        "Peach joined your party!"
      ],
      first: [
        "Peach: Oh look, it's the Science Test Hulk. Nice grade, {me}.",
        "{me}: ...Say that again.",
        "Peach: Relax, relax! Only joking. Mostly. Want me along? I'll bring my jasmine tea.",
        "Peach joined your party!"
      ],
      after: [
        "Peach: *sips jasmine tea*  Has Yaya walked by yet? ...Don't look.",
        "Peach: If you hear 'dog shocker', that was me. Don't tell Yaya."
      ]
    },
    auto: {
      x: 150, y: 420, color: 0x9b7edc, label: "Auto",
      homeName: "THE CLASSROOM (ROOM 233)",
      rejoin: [
        "Auto: ...You kicked me out. I remember. I always remember.",
        "Auto: Fine. Just do NOT look at my ears.",
        "Auto joined your party!"
      ],
      first: [
        "Auto: ...What. I'm busy. Being tired.",
        "Auto: And do NOT look at my ears.",
        "{me}: Wasn't going to.",
        "Auto: You were thinking about it. ...Fine. Take me with you. I'll zap something.",
        "Auto joined your party!"
      ],
      after: [
        "Auto: *sigh*  Everything is annoying.",
        "Auto: Nobody touch my ear while I'm gaming. I'm serious."
      ]
    },
    meily: {
      label: "Meily",
      homeName: "THE CANTEEN",
      rejoin: [
        "Meily: You KICKED me?! LOUDLY noted. Fine, I'm back.",
        "Meily joined your party!"
      ],
      first: [
        "Meily: *LOUDLY*  WHO BROKE SOMETHING?! I CAN FIX THAT!",
        "Meily: Don't mind the strawberry cheesecake. It is my fuel.",
        "Meily: Take me along. I'll heal you lot. And if the enemy is a pretty girl... nobody disturb me.",
        "Meily joined your party!"
      ],
      after: [
        "Meily: *eats strawberry cheesecake*  Mmm.",
        "Meily: If anything is broken, I fix it. Loudly."
      ]
    },
    duke: {
      label: "Duke",
      homeName: "HIS SHOE SHOP",
      rejoin: [
        "Duke: Missed me? My brother stole even more money. Let's go.",
        "Duke joined your party!"
      ],
      first: [
        "Duke: Welcome to Duke's Shoe Shop. Custom shoes. Weed shoes, rotten shoes, whatever you like.",
        "Duke: Do not buy the rotten ones. Those are for throwing.",
        "Duke: My brother stole my money again. For a game. Again. Let me come along, I need to hit something.",
        "Duke joined your party!"
      ],
      after: [
        "Duke: *polishes a shoe*  Handsome, single, and broke.",
        "Duke: If you see my brother, tell him I'm watching."
      ]
    },
    first: {
      x: 975, y: 315, color: 0xf0ad4e, label: "First",
      homeName: "THE CLASSROOM (ROOM 233)",
      rejoin: [
        "First: You called me back? Roi jang hu! (So good!)",
        "First joined your party!"
      ],
      first: [
        "First: *pauses the episode*  This better be important. They were about to hold hands.",
        "{me}: Science test. Nette.",
        "First: ...Okay. That IS important.",
        "First: Where I'm from, Phatthalung, we don't fight alone. I've got LEK and DRAGO.",
        "First: I'll stand in front. You hit from behind me.",
        "First joined your party!"
      ],
      after: [
        "First: *watching a sweet love-life anime*  ...I'm not crying. It's the air-con.",
        "First: LEK likes you. DRAGO is still deciding."
      ]
    },
    keano: {
      label: "Keano",
      homeName: "THE CANTEEN (SHOP 13)",
      rejoin: [
        "Keano: You're back. Good. I made a bigger shield while you were gone.",
        "Keano joined your party!"
      ],
      first: [
        "Keano: *CLANG*  *CLANG*  Hold on. This sword is not finished.",
        "{me}: You're making a SWORD? In the CANTEEN?",
        "Keano: *adjusts glasses*  Swords. Axes. Big shields. I am building potential.",
        "Keano: And if you're bad at games, sit down. I'll teach you.",
        "Keano joined your party!"
      ],
      after: [
        "Keano: *polishes his luxury pen*  No, you can't borrow it.",
        "Keano: Stuck on a game? Sit down. I'll teach you."
      ]
    },
    khaohom: {
      label: "Khaohom",
      homeName: "THE MULTI DOME",
      rejoin: [
        "Khaohom: You came back. Good. Nobody should walk around without first aid.",
        "Khaohom joined your party!"
      ],
      first: [
        "Khaohom: *opens a very big makeup case*  Stand still. You look half dead.",
        "{me}: Thanks.",
        "Khaohom: Relax. Half dead I can fix. All the way down I can fix too. Twice.",
        "Khaohom: Meily and I? A great team. Put us side by side and watch.",
        "Khaohom joined your party!"
      ],
      after: [
        "Khaohom: *checks her kit*  First aid, check. Makeup set, check.",
        "Khaohom: Don't touch the purple powder. It is... very chemical."
      ]
    },
    manggon: {
      label: "Manggon",
      homeName: "THE FIRST TOILET",
      rejoin: [
        "Manggon: ...You came back. Good. I just sat down again.",
        "Manggon: Fine. Stand close to me.",
        "Manggon joined your party!"
      ],
      first: [
        "*knock knock*",
        "Manggon: ...Occupied.",
        "{me}: Manggon? Teacher Nette is giving a science test. We need a tank.",
        "Manggon: ...I'm in the middle of something.",
        "{me}: We can wait.",
        "*a very long flush*",
        "The door opens. A very tall, very pale, very big guy has to duck to get out.",
        "Manggon: Okay. I'm out. Stand close to me in a fight.",
        "Manggon: Anything that hits you hits me first. I'm big. It's fine.",
        "Manggon: I'm bad at hitting back. But every hit makes me angrier, and I can use that.",
        "Manggon joined your party!"
      ],
      after: [
        "Manggon: *sitting very calmly*  I'm saving my anger for later.",
        "Manggon: Stand close to me. I mean it."
      ]
    },
    yaya: {
      x: 935, y: 470, color: 0xd67fb5, label: "Yaya",
      alone: [
        "Yaya: Oh, it's you, {me}. Good. I thought you were Peach.",
        "Yaya: He still tries to win me back. Every. Single. Week."
      ],
      asPeach: [
        "Yaya: Peach. No. Whatever it is, no.",
        "Yaya: ...And do not say 'dog shocker'."
      ],
      withPeach: [
        "Yaya: Oh no. He's coming with you?",
        "Yaya: He played Clash Royale on our outing. And laughed. At a 'dog shocker'.",
        "Yaya: ...Tell him the dog shocker thing was a little bit funny. But only a little."
      ]
    }
  },

  // ------------------------------------------------------------
  //  MAPS
  //  The game starts in Building 2, floor 3, room 3 (counting rooms
  //  from the left). Room numbers read building-floor-room: 233.
  //  Rooms that have no story yet are locked with a placeholder line.
  //  Add a line to roomNotes ("floor-room": [...]) to give a room a joke.
  // ------------------------------------------------------------
  building2: {
    name: "Building 2",
    thai: "Sam Praves",
    floors: 4,
    rooms: 6,
    start: { floor: 3, room: 3 },     // your classroom
    english: { floor: 2, room: 4 },   // room 224, English with Teacher Kongpandin
    // The MEP classes are on floor 3: room 231 = M.1, 232 = M.2, 233 = M.3 (your class).
    // The MEP Lab (the boss fight) is NOT here: it is in Building 9, room 921 (see campus below).
    lockedText: "The door is locked. (placeholder - tell me who sits in this room and what happens there)",
    roomNotes: {},   // text for rooms that stay locked: "floor-room": ["line", ...]
    notice: {
      1: ["NOTICE BOARD: Floor 1. Lost property: one pencil case, slightly broken. (placeholder joke)"],
      2: ["NOTICE BOARD: Floor 2. ENGLISH (224): bring a dictionary and a towel."],
      3: ["NOTICE BOARD: Floor 3 (MEP).", "M.3 MEP: SCIENCE TEST TODAY at the MEP Lab, Building 9, Room 921. Teacher Nette says: bring a pen, a clean sheet of paper, and courage."],
      4: ["NOTICE BOARD: Floor 4. You can see the whole school from here. (placeholder)"]
    }
  },

  // Rooms 231 (M.1), 232 (M.2) and 233 (M.3, your class) are all walkable.
  // Only room 233 is decorated (cork board, Group 5 chart, Radiowave poster). 231 and 232 are bare.
  rooms: {
    1: {
      title: "ROOM 231 - M.1 MEP",
      notes: {
        board: ["The whiteboard is clean. Suspiciously clean. Somebody erased it very fast. (placeholder - tell me who sits here)"]
      }
    },
    2: {
      title: "ROOM 232 - M.2 MEP",
      notes: {
        board: ["The whiteboard is full of circuit diagrams and a half-erased note: 'HOMEWORK DUE FRIDAY.' (placeholder - tell me who sits here)"]
      }
    },
    3: {
      title: "ROOM 233 - M.3 MEP",
      notes: {
        cork: ["The cork board is covered in hand-drawn posters: Meiosis, Mitosis, arrows, tiny cells in every colour.", "Somebody spent a LOT of marker on this. The cells are dividing. So is the artist's attention."],
        group5: ["GROUP 5 - MEIOSIS. A white chart of little circles splitting into smaller circles.", "At the bottom, in tiny handwriting: 'we did our best.'"],
        radio: ["A hand-painted poster: a red RADIOWAVE tower on a green hill, blue sky, fluffy clouds.", "It is honestly better than the textbook. (placeholder - tell me who painted it)"],
        board: ["The whiteboard of room 233. Today it says nothing at all. That is the scariest part."]
      }
    }
  },

  // The school map, copied from the traffic plan. Coordinates are the map
  // image's pixels; scene-campus.js scales them to the screen.
  // door = where you stand and press SPACE.
  campus: {
    lockedText: "The door is closed for now. (placeholder - this building can become a future chapter)",
    buildings: [
      { id: "phanu",   name: "Phanurangsi",       short: "PHANU",   kind: "pink",   x: 25,  y: 78,  w: 215, h: 80,  door: [262, 128], history: true },
      { id: "annex1",  name: "Annex",             short: "",        kind: "pink",   x: 249, y: 80,  w: 60,  h: 28,  door: [279, 118] },
      // the canteen is an open hall under an arched roof: you walk straight in (open: true)
      { id: "canteen", name: "Canteen",           short: "CANTEEN", kind: "cyan",   x: 321, y: 80,  w: 138, h: 78,  door: [343, 124], open: true, look: "THE DRINKS STATION",
        npc: "meily", npcAt: [333, 149],
        npc2: "keano", npc2At: [439.4, 104.4], anvil: [451, 104.4],     // Keano forges in front of food shop 13
        note: "BEVERAGES STATION 2 - Fruit juice painted all over it. Somewhere nearby: the smell of strawberry cheesecake." },
      // the school toilet (next to the canteen): a long cream building with a red roof; Home Economics starts after it
      { id: "toilet",  name: "School Toilet",     short: "WC",      kind: "toilet", x: 473, y: 80,  w: 78,  h: 47,  door: [535, 135], toilet: true },
      { id: "homeec",  name: "Home Economics",    short: "HOME EC", kind: "cyan",   x: 559, y: 80,  w: 196, h: 47,  door: [690, 138] },
      { id: "annex2",  name: "Annex",             short: "",        kind: "pink",   x: 767, y: 82,  w: 93,  h: 40,  door: [782, 133] },
      // the Multi Dome is open too: the court, the stage and the school's yellow signs
      { id: "dome",    name: "Multi-purpose Dome", short: "MULTI DOME", kind: "blue", x: 25, y: 167, w: 215, h: 148, door: [132, 217], open: true,
        look: "THE STAGE",
        npc: "khaohom", npcAt: [210, 229],     // just inside the gate
        note: "THE STAGE - The yellow signs say 'Knowledge is happiness' and 'Don't be useless'. No pressure." },
      // Momocha: the bubble tea cafe, left of the gap between Romklao and Nuam, facing the Multi Dome
      { id: "momocha", name: "Momocha",           short: "MOMOCHA", kind: "momocha", x: 282, y: 225, w: 36, h: 32,  door: [268, 241], shop: true },
      // the second Momocha: in front of Rampoei, facing the Small Dome (same menu)
      { id: "momocha2", name: "Momocha",          short: "MOMOCHA", kind: "momocha", x: 661, y: 315, w: 36, h: 32,  door: [679, 357], shop: true },
      { id: "romklao", name: "Romklao",           short: "ROMKLAO", kind: "pink",   x: 320, y: 167, w: 138, h: 69,  door: [308, 201] },
      { id: "nuam",    name: "Nuam",              short: "NUAM",    kind: "pink",   x: 320, y: 245, w: 138, h: 69,  door: [308, 281] },
      { id: "hall",    name: "Auditorium",        short: "HALL",    kind: "orange", x: 476, y: 142, w: 104, h: 172, door: [528, 323], hall: true },
      { id: "building2", name: "Building 2 (Sam Praves)", short: "BLDG 2", kind: "pink", x: 614, y: 164, w: 138, h: 69, door: [764, 198], home: true },
      { id: "rampoey", name: "Rampoei",           short: "RAMPOEI", kind: "pink",   x: 612, y: 245, w: 138, h: 69,  door: [760, 282] },
      { id: "bldg9",   name: "Building 9",        short: "BLDG 9",  kind: "pink",   x: 798, y: 134, w: 64,  h: 244, door: [790, 305], lab: true },
      { id: "maephosop", name: "Mae Phosop",      short: "MAE PHO", kind: "pink",   x: 799, y: 392, w: 63,  h: 171, door: [790, 470] },
      { id: "pool",    name: "Swimming Pool",     short: "POOL",    kind: "cyan",   x: 26,  y: 331, w: 163, h: 230, door: [108, 322], round: true },
      { id: "store",   name: "Store Room",        short: "",        kind: "orange", x: 200, y: 331, w: 42,  h: 39,  door: [221, 322] },
      { id: "pr",      name: "Public Relations",  short: "PR",      kind: "green",  x: 201, y: 378, w: 42,  h: 115, door: [254, 436] },
      { id: "shoeshop", name: "Duke's Shoe Shop",  short: "SHOP", kind: "cyan",   x: 201, y: 515, w: 42,  h: 48,  door: [254, 540], npc: "duke", shoes: true },
      { id: "nurse",   name: "Nurse's Room",      short: "NURSE",   kind: "pink",   x: 316, y: 376, w: 64,  h: 114, door: [306, 432] },
      { id: "security", name: "Security",         short: "GUARD",   kind: "pink",   x: 318, y: 502, w: 62,  h: 60,  door: [306, 532] },
      { id: "smalldome", name: "Small Dome",      short: "DOME",    kind: "blue",   x: 683, y: 366, w: 64,  h: 197, door: [715, 357] },
      { id: "cafe",    name: "Coffee Shop",       short: "CAFE",    kind: "cyan",   x: 381, y: 601, w: 74,  h: 38,  door: [418, 594] }
    ],
    // Walkable football field (not a solid block)
    field: { x: 393, y: 367, w: 278, h: 192 },
    labels: [
      { t: "ENTRANCE", x: 277, y: 445 },
      { t: "PICK-UP / DROP-OFF", x: 527, y: 336 },
      { t: "ROMKLAO 23 RD", x: 66, y: 585 },
      { t: "WAREHOUSE", x: 790, y: 585 },
      { t: "T-JUNCTION", x: 476, y: 572 }
    ]
  },

  // ---- The bag. Items are used up in a fight; gear is worn (one per friend). ----
  //  "loot" in difficulty above is the money a beaten boss drops.
  items: {
    candy: { name: "Fruit Candy", desc: "One friend gets +30 HP.", hellDesc: "One friend gets +15 HP.", heal: 30 },
    yadom: { name: "Ya Dom", desc: "Removes bad effects from one friend." },
    lunch: { name: "Lunch Box", desc: "The whole team gets +15 HP.", hellDesc: "The whole team gets +8 HP.", heal: 15, team: true }
  },
  gear: {
    goggles: { name: "Lab Goggles", desc: "+20 max HP.", maxHp: 20 },
    ruler:   { name: "History Ruler", desc: "+15% damage.", dmgUp: 0.15 },
    shades:  { name: "Boss Shades", desc: "Takes 15% less damage.", armor: 0.15 },
    belt:    { name: "Lifting Belt", desc: "+10 max HP and 10% less damage.", maxHp: 10, armor: 0.1 },
    cap:     { name: "Partimer Cap", desc: "+10 max HP and +5% damage.", maxHp: 10, dmgUp: 0.05 }
  },
  drops: {
    nette:   { gear: "goggles", items: { candy: 2, yadom: 1 } },
    supinij: { gear: "ruler",   items: { candy: 2, lunch: 1 } },
    kongpandin: { gear: "belt", items: { candy: 2, lunch: 2 } },
    thanet:  { gear: "cap",     items: { candy: 1, lunch: 1 } }
  },

  // ---- BIG BOSS Sugus: he sits outside room 233, hands out jobs and phones you (placeholder lines) ----
  sugus: {
    meet: [
      "Sugus: So. You are the one with the science test.",
      "Sugus: Around here they call me BIG BOSS. I don't know who started it. It might have been me.",
      "Sugus: Clear the Partimer Gangster in the toilet, beat both teachers, and I will give you something nice. I also have jobs.",
      "Sugus: If I need you, I will call your phone. Look for BIG BOSS on the screen."
    ],
    shades: [
      "Sugus: The gangsters AND both teachers? ALL of them?",
      "Sugus: Fine. You have earned these. My spare Boss Shades. Look after them.",
      "You got the Boss Shades. Put them on a friend in your BAG."
    ],
    idle: "Sugus: Boss is busy sitting.",

    // what he says when you pick MAIN QUEST (one set for each goal)
    main: {
      gang: [
        "Sugus: First you need a gang. Three friends with you, at least.",
        "Sugus: Ask around the classroom. Friends who like you will follow you."
      ],
      gangster: [
        "Sugus: The Partimer Gangster hang around the school toilet, next to the canteen. Thanet, New and Jo.",
        "Sugus: Part-time workers, full-time trouble. Mini-bosses. Clear all three, then come back."
      ],
      nette: [
        "Sugus: Teacher Nette is in the MEP Lab. Building 9, floor 2, room 921.",
        "Sugus: Bring a full gang. She talks a lot. Make her talk even more."
      ],
      supinij: [
        "Sugus: The last one. Teacher Supinij, Phanurangsi, room 625.",
        "Sugus: Any friend who is not in your gang will stand beside her.",
        "Sugus: To win you must beat HER and every friend who stands with her. Choose your gang well."
      ],
      kongpandin: [
        "Sugus: One more, and this one is STRONG. Teacher Kongpandin, English. Building 2, floor 2, room 224.",
        "Sugus: He makes you lift. Press at the right moment for the dumbbell. Press like crazy for the deadlift. Lift it and nothing hurts.",
        "Sugus: He also has a motorcycle. You cannot lift that one."
      ]
    },

    // phone calls: they ring by themselves (see CALLS in quests.js); the same words come back when you call him
    calls: {
      gang: [
        "Sugus: A gang of three? Good. Now listen.",
        "Sugus: The Partimer Gangster hang around the school toilet, next to the canteen. Thanet, New and Jo.",
        "Sugus: Clear all three for me. Take your whole gang. They are tougher than they look."
      ],
      gangwin: [
        "Sugus: I hear the toilet is quiet now. The part-timers are on their break.",
        "Sugus: Good work. Now the teachers: Nette in Building 9, then Supinij in Phanurangsi."
      ],
      nette: [
        "Sugus: Teacher Nette is down? Impressive.",
        "Sugus: Only Supinij is left, room 625. To beat her you must beat every friend who stands with her too."
      ],
      supinij: [
        "Sugus: Supinij too?! Come to my chair, room 233. I have something for you."
      ],
      gym: [
        "Sugus: You thought you were finished? There is one more teacher. Kongpandin. English. Arms like my chair.",
        "Sugus: Building 2, floor 2, room 224. Warm up first."
      ],
      gymwin: [
        "Sugus: You out-lifted Kongpandin?! Respect. I will stay sitting. That is MY exercise."
      ],
      side: [
        "Sugus: Is my job done? Come and tell me. I am sitting. As always."
      ]
    },
    noJobs: "Sugus: No more jobs for now. Go and beat the teachers. I will call you.",
    moreJobs: "Sugus: I have another job when you want it. Ask me.",
    callHello: "Your phone is ringing. The screen says: BIG BOSS.",
    dialHello: "You call BIG BOSS. It rings twice.",
    dialMissed: "Sugus: Yes! I called you. Listen.",
    dialStranger: "Sugus: Who is this? Come and talk to me first. Building 2, floor 3, beside room 233.",
    dialReward: "Sugus: Come to my chair. I have something for you.",
    dialSide: "Sugus: And my job? Done? Then come and tell me.",
    // you keep calling about the same thing (QUESTS.nagging): angrier every time, after the last one he hangs up and sulks
    nag: [
      ["Sugus: You again? I just told you. Boss does not repeat himself."],
      ["Sugus: STOP CALLING ME! I am trying to sit here!"],
      ["Sugus: THAT IS IT! Call me one more time and you carry this chair. With ME in it!", "BIG BOSS hangs up on you."]
    ],
    nagBusy: "It rings and rings. BIG BOSS is angry and does not pick up. Try again in a minute."
  },

  // side quests, in any order. Report back to Sugus for the reward. (A new one also needs an entry in JOBS of quest-board.js.)
  quests: [
    { id: "drink", name: "BIG BOSS is thirsty", goal: "Bring BIG BOSS a Momocha drink", ready: "Take the drink to BIG BOSS",
      reward: { gold: 20, items: { candy: 1 } },
      ask: ["Sugus: Job one. Boss is thirsty. Bring me something from Momocha. Anything. Not water."],
      wait: "Sugus: I see no drink in your hand. Momocha. Go.",
      done: ["Sugus: Ahh. You understand the business.", "Reward: 20 gold and a Fruit Candy."] },
    { id: "patrol", name: "Patrol", goal: "Check the Multi Dome stage and the canteen", ready: "Report the patrol to BIG BOSS",
      reward: { gold: 15, items: { yadom: 1 } },
      ask: ["Sugus: A boss has to know what is going on. Check the stage in the Multi Dome, and the drinks station in the canteen."],
      wait: "Sugus: The patrol is not finished. The dome AND the canteen.",
      done: ["Sugus: All quiet? Suspicious. Good work.", "Reward: 15 gold and a Ya Dom."] },
    { id: "homework", name: "Homework", goal: "Read the Phanurangsi notice board", ready: "Tell BIG BOSS what the board says",
      reward: { items: { candy: 2 } },
      ask: ["Sugus: I need information. The notice board in Phanurangsi, ground floor. Read it so I don't have to."],
      wait: "Sugus: The board has not been read. I can tell.",
      done: ["Sugus: History is room 625. I knew that. Probably.", "Reward: 2 Fruit Candy."] },
    { id: "eco", name: "Eco-friendly", goal: "Plant the sapling in the school toilet", ready: "Tell BIG BOSS the toilet is green now",
      reward: { gold: 25, items: { yadom: 1 } },
      ask: ["Sugus: The toilet needs to be eco-friendly. There is a plant in a pot by the outside toilets. Take it.", "Sugus: Get soil from the garden behind Phanurangsi, and plant it inside."],
      wait: "Sugus: The toilet is still not green. Plant, soil, toilet.",
      done: ["Sugus: A plant in a toilet. Very eco. I am proud.", "Reward: 25 gold and a Ya Dom."] },
    { id: "polish", name: "Shoe Shine", goal: "Polish four shoes at Duke's Shoe Shop", ready: "Tell BIG BOSS the shoes are shining",
      reward: { gold: 30, items: { candy: 1 } },
      ask: ["Sugus: Duke's Shoe Shop has four dusty shoes. A shop on my turf must shine.", "Sugus: Go inside, find the bench, and polish all four."],
      wait: "Sugus: I see no shine. Four shoes. The bench in the shoe shop.",
      done: ["Sugus: I can see my face in that shoe. A very handsome face.", "Reward: 30 gold and a Fruit Candy."] },
    { id: "teas", name: "Four Iced Teas", goal: "Make four iced teas inside Momocha", ready: "Tell BIG BOSS about the iced teas",
      reward: { gold: 40, items: { lunch: 1 } },
      ask: ["Sugus: Momocha has a rule. Nobody answers anything until a drink is ordered.", "Sugus: Take four friends inside. Make four iced teas. Yourselves."],
      wait: "Sugus: Four friends. Four iced teas. The tea bar inside Momocha.",
      done: ["Sugus: Four iced teas, all at the same time. I did not know tea could look that cool.", "Reward: 40 gold and a Lunch Box."] }
  ],

  // ---- The words of the "Four Iced Teas" scene (the one you lead says the order). Edit them here. ----
  icedTea: { order: "Iced teas. Four of them." },

  // ---- Momocha, the bubble tea cafe (Peach's favourite place). Edit the menu here. ----
  //  effect "tea" = Peach gets one extra Jasmine Tea in the next fight he joins
  //  effect "hp"  = the whole gang starts the next fight with extra HP
  //  You can only carry one drink; buying another replaces it.
  momocha: {
    hpBonus: 5,
    greetPeach: "Peach: 'MOMOCHA! Best jasmine tea in the world. Don't argue.'",
    greet: "A sticky note on the counter: 'Peach's usual: JASMINE TEA.'",
    drinks: [
      { name: "Jasmine Tea",           price: 5, effect: "tea", note: "Peach's favourite. +1 Jasmine Tea for him next fight." },
      { name: "Brown Sugar Boba Milk", price: 8, effect: "hp",  note: "Chewy pearls. Everyone +5 HP next fight." },
      { name: "Thai Milk Tea",         price: 8, effect: "hp",  note: "Very orange, very sweet. Everyone +5 HP next fight." },
      { name: "Matcha Latte",          price: 8, effect: "hp",  note: "Green and serious. Everyone +5 HP next fight." },
      { name: "Taro Milk Tea",         price: 8, effect: "hp",  note: "Purple. Nobody asks why. Everyone +5 HP next fight." }
    ]
  },

  // ---- Building 9: open ground floor with pillars, then floors 2-4 with six rooms each. ----
  building9: {
    floors: 4,
    rooms: 6,
    start: { floor: 1, room: 1 },
    lab: { floor: 2, room: 1 },     // room 921, the MEP Lab
    lockedText: "The brown door is locked. The floor is so clean you can see your face in it. (placeholder - tell me what is in this room)",
    roomNotes: {},
    notice: {
      1: ["SIGN: BUILDING 9. MEP LAB - ROOM 921, UP THE STAIRS ON FLOOR 2."],
      2: ["NOTICE BOARD: Floor 2. MEP LAB (921): goggles on, food out, excuses outside."],
      3: ["NOTICE BOARD: Floor 3. Please keep this building white. (placeholder joke)"],
      4: ["NOTICE BOARD: Floor 4. Whoever drew on the clean wall: we know. (placeholder joke)"]
    }
  },

  // ---- Phanurangsi building (building 6): looks like Building 2. Room 625 is the history room. ----
  building6: {
    floors: 4,
    rooms: 6,
    start: { floor: 1, room: 1 },
    history: { floor: 2, room: 5 },     // room 625
    lockedText: "The door is locked. (placeholder - tell me what is in this room)",
    roomNotes: {},
    notice: {
      1: ["NOTICE BOARD: Floor 1. PHANURANGSI. History is room 625, up the stairs on floor 2."],
      2: ["NOTICE BOARD: Floor 2. HISTORY (625): learn your dates. All of them. (placeholder joke)"],
      3: ["NOTICE BOARD: Floor 3. Quiet please. History is happening downstairs. (placeholder joke)"],
      4: ["NOTICE BOARD: Floor 4. Lost: one timeline, very long. (placeholder joke)"]
    }
  },

  text: {
    historyDoor: [
      "PHANURANGSI  -  ROOM 625  -  HISTORY",
      "Maps on every wall. A timeline runs all the way round the room, and then round it again.",
      "Supinij: 'You are late. In history, late people do not get remembered. Sit.'"
    ],
    historyAlone: "Only Teacher Supinij is inside, with a very thick textbook.",
    historyDoorWon: ["The history room is quiet. The timeline is still going round the walls.", "Supinij: 'You want to take the midterm again? Wonderful.'"],
    historyWin: [
      "Teacher Supinij closes the book. She has run out of dates.",
      "Supinij: '...Well. You will be in my next lesson as an example.'"
    ],
    historyLost: ["You wake up back in the classroom, still hearing dates. Teacher Supinij can wait. Try again!"],
    englishDoor: [
      "BUILDING 2  -  ROOM 224  -  ENGLISH",
      "Half classroom, half gym. The irregular verbs hang next to a rack of dumbbells. A red motorcycle is parked by the window.",
      "Kongpandin: 'Good morning, class! Today we learn heavy vocabulary. VERY heavy.'",
      "Kongpandin: 'Lift with your legs, speak with your heart. Ready? Three, two, one!'"
    ],
    englishDoorWon: ["The English room smells of chalk and protein shake.", "Kongpandin: 'Back for another set? I like that. Good form!'"],
    englishWin: [
      "Teacher Kongpandin puts the last dumbbell back on the rack and shakes everybody's hand.",
      "Kongpandin: 'Excellent form. Excellent English. You pass!'"
    ],
    englishLost: ["You wake up back in the classroom with very sore arms. Teacher Kongpandin can wait. Try again!"],
    intro: [
      "BUILDING 2  -  FLOOR 3  -  ROOM 233  (M.3 MEP)",
      "It is science test day. Teacher Nette is waiting in the MEP Lab, and {me} did not study. (placeholder story)",
      "Talk to your friends. When you are ready, leave the building and walk to BUILDING 9 on the right side of the campus. The MEP Lab is room 921, on floor 2. (PHONE > MAP shows the way.)",
      "Sugus is sitting outside the classroom like he owns it. Talk to him. The gold arrow shows where to go."
    ],
    labDoor: [
      "BUILDING 9  -  ROOM 921  -  MEP LAB",
      "It looks like a kids' laboratory: bright colours, tiny stools, a poster of a smiling atom. But the experiments in here are real.",
      "Teacher Nette: 'Good morning, M.3 MEP! Clean sheet of paper. Pop quiz. I will wait.' (She will not wait.)"
    ],
    labDoorWon: ["The MEP Lab is quiet. A poster of a smiling atom watches you.", "Teacher Nette: 'Back again? Good. I wrote a new test.'"],
    winLines: [
      "Teacher Nette sits down, out of breath. For once, she has nothing to say.",
      "Nette: '...Homework is still due tomorrow.'"
    ],
    lostWake: ["You wake up back in the classroom. Teacher Nette can wait. Try again!"],

    // running away from a fight (the Run away like a failure choice)
    ranAway: {
      nette: [
        "{me} ran away like a failure!",
        "Teacher Nette is still talking as you leave. She does not notice that nobody is listening.",
        "The lab door is open if you want to try again."
      ],
      supinij: [
        "{me} ran away like a failure!",
        "Teacher Supinij calls after you: 'The timeline is not finished, you know.'",
        "The history room is open if you want to try again."
      ],
      kongpandin: [
        "{me} ran away like a failure!",
        "Kongpandin: 'Good cardio! Come back when you want to lift.'",
        "The English room is open if you want to try again."
      ],
      thanet: [
        "{me} ran away like a failure!",
        "Thanet: Ha! Come back with a bigger gang!",
        "The Partimer Gangster are still on shift if you want to try again."
      ]
    },

    // the Partimer Gangster, in the school toilet
    gangDoor: [
      "SCHOOL TOILET  -  NEXT TO THE CANTEEN",
      "Three students in orange part-time aprons lean on the stall doors. A sign on the wall says: PARTIMER GANGSTER. NO SHIFT, NO PROBLEM.",
      "Thanet: Wrong toilet, kid. This one is ours. We work here. Sort of.",
      "New: Thanet, they look like trouble.",
      "Jo: They look like customers. Let's give them our best service.",
      "Thanet: Everybody who wants to pass pays the Partimer tax. Or fights. Let's go."
    ],
    gangDoorWon: [
      "The Partimer Gangster are sitting on the floor with snacks. It is their break time.",
      "Thanet: Back again? We are on break. But we can start a new shift for you."
    ],
    gangWin: [
      "Thanet, New and Jo are all down. The Partimer Gangster have clocked out.",
      "Thanet: ...Okay. Nobody told us you were that good. We quit. For today.",
      "New: Can we still have our break?"
    ],
    gangLost: ["You wake up back in the classroom. The Partimer Gangster are still on shift. Try again!"]
  }
};

// Short name used by the other script files.
const D = window.GAME_DATA;

// IMPOSSIBLE changes some numbers, so a skill or item can say something different there
D.descOf = function (x) { return x.hellDesc && SETTINGS.data.difficulty === "impossible" ? x.hellDesc : x.desc; };
D.usesOf = function (s) {
  var cut = (D.difficulty[SETTINGS.data.difficulty] || D.difficulty.normal).fewerUses || 0;
  return s.uses ? Math.max(1, s.uses - cut) : 0;
};
