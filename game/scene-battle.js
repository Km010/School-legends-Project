// scene-battle.js - the tactical fight on a grid. This file has the rules and Teacher Nette's fight
// (the M.3 MEP science teacher and her teacher's pet, Cha-em, in the MEP Lab).
// Teacher Supinij's history fight is added by battle-history.js.
// Game rules live here; names, stats, reach and skill text live in data.js; grid maths in battle-grid.js.
//
// Turn order: each friend, then the teacher, then Cha-em or anyone else on her side.
// A friend's turn goes:  "menu"   the three choices: Fight, Item, Move (battle-turn.js)
//                        "move"   Move: walk to a blue square, then back to the three choices
//                        "menu"   Fight: pick a skill or Wait. Item: pick something from the bag
//                        "target" pick who (or which square) on the red squares

var HERO_SCALE = 3;
var BOSS_SCALE = 3.4;

// Everything that differs from one boss fight to the other. Start a fight with
// UI.go(scene, "Battle", { boss: "supinij", rivals: [...] }); no boss means Teacher Nette.
const BATTLE_STAGES = {
  nette: {
    def: function () { return D.boss; },
    hpKey: "bossHp",
    hasPet: true,
    wonKey: "won",
    back: ["Bldg9", { floor: 2, spawn: "room", room: 1 }],
    wall: { key: "labtable", title: "LAB TABLE" },
    broken: "Broken lab equipment",
    plan: "planNette",
    act: "netteAttack",
    paint: "paintLab",
    mood: "MEP LAB 921: SCIENCE CLASS",
    moodExam: "EXAM! GET OFF THE '!' SQUARES!",
    moodSerious: "UNIT TEST MODE",
    examTag: ["EXAM!", "#c0392b", "EXAM"],
    examHere: "!  THE EXAM HITS HERE!",
    dogTag: "NETTE MUST ATTACK HIM",
    dogReach: "(RUNS TO NETTE)",
    dogIn: "LEK runs in! Nette can only attack the dog until First's next turn.",
    dogBite: function (n) { return "LEK bites Nette's lab coat. " + n + " damage."; },
    dogExam: "Nette drops the exam papers. There is a DOG in the lab!",
    dogHit: function (n) { return "Nette: 'WHO BROUGHT A DOG INTO MY LAB?!'  She forgets everyone else. " + n + " damage to LEK."; },
    dogAgain: function (n) { return "Nette: 'SIT. I said SIT!'  " + n + " damage to LEK."; },
    second: function (name, n) { return "Nette: 'And ANOTHER thing, " + name + "...'  " + n + " damage."; },
    examDropped: "She drops the exam papers to explain something. The exam is cancelled!",
    lecture: "Teacher Nette cannot resist a conversation. She starts a LECTURE! She takes +50% damage while she talks.",
    lectureQuiet: "She cannot let that go without correcting him. She starts talking!",
    afterTalk: "Nette: '...anyway! Where was I? Oh yes. THE TEST.'",
    dazedExam: "The exam papers fly everywhere! Nette has to start the whole exam over.",
    dazed: "Teacher Nette is still confused and does nothing.",
    seriousShout: "UNIT TEST!",
    serious: [
      "Nette: 'Okay. That is ENOUGH. Unit test. TODAY.'",
      "She is going serious! The 12-page EXAM hits the '!' squares next turn. Get out, or stop her!"
    ],
    examEmpty: "'PENS DOWN!'  ...Nobody is there. Nette collects twelve blank pages from an empty floor.",
    examHit: function (n) { return "'PENS DOWN!'  Nette collects the 12-page exam. It is HARD. " + n + " damage to everyone on a '!' square."; },
    intro: function () {
      return [
        "MEP Lab, room 921. " + this.boss.name + " is writing on the board. She does not stop talking.",
        "Nette: 'Good morning, M.3! Clean sheet of paper. Pop quiz. Also, the homework from last week... where is it?'",
        "TIP: Fight, Move, Item or Wait. Two friends next to an enemy hit harder."
      ];
    }
  }
};

class BattleScene extends Phaser.Scene {
  constructor() { super("Battle"); }

  create(data) {
    var self = this;
    var B = D.battle;
    this.stageId = data && BATTLE_STAGES[data.boss] ? data.boss : "nette";
    this.st = BATTLE_STAGES[this.stageId];
    this.tableList = this.st.noTables ? [] : B.tables;      // the training room (test mode) has no tables
    GRID.setup(Object.assign({}, B, { tables: this.tableList }));
    this.def = this.st.def();
    this.diff = D.difficulty[SETTINGS.data.difficulty] || D.difficulty.normal;   // stays for the whole fight
    UI.initKeys(this);
    this.inventory = null;
    document.body.classList.add("fight");      // phone pad: see index.html
    this.events.once("shutdown", function () { document.body.classList.remove("fight"); });
    this.cameras.main.setBackgroundColor("#1b1b2f");
    this.cameras.main.fadeIn(300, 0, 0, 0);
    SND.music("battle");
    SND.sfx("bell");

    // TEST MODE (test.js) can start a fight with any team (data.testTeam) against a dummy that never attacks (data.dummy)
    this.testFight = !!(data && data.testTeam);
    this.dummy = !!(data && data.dummy);
    var ids = (this.testFight ? data.testTeam : this.registry.get("recruited")).slice();
    var fewer = this.diff.fewerUses || 0;
    this.itemsUsed = 0;       // IMPOSSIBLE caps the items per fight (loot.js)
    this.heroes = ids.map(function (id, i) {
      var h = D.heroes[id];
      return {
        id: id, name: h.name, hp: h.hp, maxHp: h.hp, atk: h.atk,
        c: B.heroStarts[i][0], r: B.heroStarts[i][1], walk: B.walk[id], stuck: 0,
        rage: 0, alive: true, focus: false, mad: false, dodge: false, inLove: 0, loveWait: 0, guard: false,
        hw: 0, burn: 0, scared: false, bored: false,
        fury: 0, gold: 0, maxFury: id === "manggon" ? B.furyMax : 0,     // Manggon's RAGE bar
        sword: 0, axe: 0, shield: 0,     // turns left of Keano's weapons
        skills: h.skills.filter(function (s) { return !s.passive; }).map(function (s) {
          if (s.uses === undefined) return Object.assign({}, s, { left: Infinity });
          var uses = Math.max(1, s.uses - fewer);
          return Object.assign({}, s, { uses: uses, left: uses });
        })
      };
    });
    this.applyGear();
    var drinkLine = this.useDrink();
    // charge = she is handing out the big exam (hits the red squares next turn unless stopped)
    // lecture = talking and forgot to fight (the weakness of both: takes +50% damage)
    var bossHp = this.level()[this.st.hpKey];
    if (this.diff.dodgeHp && this.stageId === "supinij") {     // IMPOSSIBLE: keeping her helpers in your gang is no escape
      var kept = this.heroes.filter(function (h) { return D.historyBoss.rivals.indexOf(h.id) !== -1; }).length;
      bossHp = Math.round(bossHp * (1 + this.diff.dodgeHp * kept));
    }
    this.boss = this.makeFoe(this.stageId, this.def, B.bossStart, bossHp);
    if (this.dummy) this.boss.hp = this.boss.maxHp = 9999;      // (their helpers too: see below)
    this.rivals = this.stageId !== "nette" ? this.makeRivals((data && data.rivals) || []) : [];   // helpers on the boss's side
    if (this.dummy) this.rivals.forEach(function (r) { r.hp = r.maxHp = 9999; });
    this.pet = null;          // Nette calls Cha-em on her first turn
    this.summon = null;       // First's dog LEK while he is on the board
    this.bait = null;         // Manggon while his Ragebait is on: the enemy can only aim at him
    this.tower = null;        // Peach's dog shocker (Tesla tower), one at a time
    this.pen = null;          // Keano's pen while it lies on the floor ({ c, r, img, glow })
    this.ball = null;         // Duke's Ping Pong ball while it is flying (battle-extra.js)
    this.aim = null;          // ...and his aim arrow while he is choosing where to throw
    this.lastStandUsed = false;   // IMPOSSIBLE: the one-time save (battle-extra.js)
    this.comeback = false;        // ...and the power that comes after it
    this.exam = null;         // red squares while the big exam is coming
    this.actor = null;
    this.actingHero = null;
    this.notes = [];
    this.billItems = [];
    this.turnIdx = -1;
    this.mode = "none";
    this.speed = 1;
    this.ended = false;
    this.recent = [];
    this.menu = null;
    this.inBag = false;
    this.menuOptions = [];
    this.lastPick = 0;
    this.turnSel = 0;
    this.menuKind = "";
    this.moveFrom = null;
    this.skill = null;
    this.reach = [];
    this.targetList = [];
    this.cursor = { c: 0, r: 0 };
    this.arrowFor = null;
    this.aura = null;

    this.drawBackdrop();
    this.makeUnits();
    this.makePanels();
    this.refreshBars();
    this.drawStrip();

    UI.pushKeys(this, function (k) { self.onKey(k); });
    this.input.on("pointerdown", function (p) { self.onTap(p); });
    this.input.on("pointermove", function (p) { self.onHover(p); });

    VOICE.say(this.stageId, "hello");
    var warn = this.diff.hell && !this.testFight ? ["IMPOSSIBLE: HELL MODE. HEALING IS HALVED, ONLY " + this.diff.itemCap + " ITEMS, AND NOBODY RUNS AWAY."] : [];
    this.say((drinkLine ? [drinkLine] : []).concat(warn, this.st.intro.call(this)), function () { self.nextTurn(); });
  }

  // A drink bought at Momocha works for one fight. Returns the line that announces it.
  useDrink() {
    var kind = this.registry.get("drink");
    if (!kind) return null;
    if (kind === "tea") {
      var peach = this.heroes.find(function (h) { return h.id === "peach"; });
      if (!peach) return null;       // keep it for a fight Peach joins
      this.registry.set("drink", null);
      peach.skills.forEach(function (s) { if (s.id === "tea") s.left++; });
      return "Peach has his Momocha jasmine tea with him: one extra Jasmine Tea this fight.";
    }
    this.registry.set("drink", null);
    var bonus = D.momocha.hpBonus;
    this.heroes.forEach(function (h) { h.hp += bonus; h.maxHp += bonus; });
    return "The Momocha milk tea kicks in: everyone has +" + bonus + " HP this fight.";
  }

  dur(ms) { return ms / this.speed; }

  /* ================= who is where ================= */
  makeFoe(id, def, start, hp) {     // hp is set by the difficulty, not the gang size
    return {
      id: id, name: def.name, hp: hp, maxHp: hp, c: start[0], r: start[1],
      walk: this.dummy ? D.battle.walk[id] : D.battle.walk[id] + this.rule("foeWalk", 0),
      alive: true, skip: false, weak: 0, charge: false, lecture: 0, stuck: 0, phase2: false,
      last: "", rambleI: 0, talkWait: 0, justArrived: false, calm: 0,  // calm: cannot be distracted again yet
      answers: 0,                   // how often Cha-em has cheered Nette up
      exposed: 0,                   // turns left of Peach's No Sleep Power on them
      chem: 0                       // turns left of Khaohom's CHEMICAL on them
    };
  }

  // PK may not be in the gang; then nothing that is about him happens
  pkHero() { return this.heroes.find(function (h) { return h.id === "pk"; }) || { alive: false, rage: 0 }; }

  level() { return this.diff; }

  // A rule that only some difficulties have (data.js, "difficulty"); the others get the usual value.
  rule(key, usual) { var v = this.diff[key]; return v === undefined ? usual : v; }

  healAmount(n) { return Math.max(1, Math.round(n * this.rule("healMult", 1))); }

  // Who an enemy goes for: anybody on the list, or (IMPOSSIBLE, some of the time) whoever has the least HP.
  // Manggon's Ragebait beats both (free = an extra attack that ignores it on IMPOSSIBLE).
  pickTarget(list, free) {
    var baited = this.baitFor(list, free);
    if (baited) return baited;
    if (this.diff.smartAim && Math.random() < this.diff.smartAim) {
      return list.slice().sort(function (a, b) { return a.hp - b.hp; })[0];
    }
    return list[rnd(0, list.length - 1)];
  }

  // Manggon, if his Ragebait is on and he is one of the choices
  baitFor(list, free) {
    var b = this.bait;
    return b && b.alive && !free && list.indexOf(b) !== -1 ? b : null;
  }

  baitPool(list) {
    var b = this.baitFor(list);
    return b ? [b] : list;
  }

  // Can this enemy be talked into a lecture, or shouted still, right now?
  wontFall(e) { return e.calm > 0 || (!!this.diff.noChain && (e.lecture > 0 || !!e.skip)); }

  isHero(s) { return !s.foe && !!D.heroes[s.id]; }    // foe: a friend who is on the teacher's side

  // on the gang's side: a friend, or First's dog
  isFriend(s) { return this.isHero(s) || !!s.summon; }

  livingHeroes() { return this.heroes.filter(function (h) { return h.alive; }); }

  foes() { return [this.boss, this.pet].concat(this.rivals).filter(function (e) { return e && e.alive; }); }

  // Won = the boss is down AND so is everybody who fights beside her (Supinij's friends, Thanet's gang).
  cleared() { return this.boss.hp <= 0 && this.rivals.every(function (r) { return !r.alive; }); }

  // The boss is out of health but her helpers are not: she leaves the board, the fight goes on.
  bossDown() {
    var b = this.boss;
    var u = b.unit;
    b.alive = false;
    b.charge = false;
    b.lecture = 0;
    b.skip = false;
    this.clearExam();
    this.dismissSummon();
    u.gone = true;
    VOICE.say(this.stageId, "down");
    u.bar.g.setVisible(false);
    this.setTags(u, []);
    this.tweens.add({ targets: [u.img, u.shadow], alpha: 0, delay: 350, duration: 500 });
    this.notes.push(this.st.down);
  }

  // Enemy turns come after the friends': the teacher, then Cha-em, then anyone else on her side.
  enemyAt(i) {
    var k = i - this.heroes.length;
    var e = k === 0 ? this.boss : (k === 1 ? this.pet : this.rivals[k - 2]);
    return e && e.alive ? e : null;
  }

  unitAt(c, r) {
    var all = this.livingHeroes().concat(this.foes());
    if (this.summon) all.push(this.summon);
    return all.find(function (x) { return x.c === c && x.r === r; }) || null;
  }

  towerAt(c, r) { var t = this.tower; return t && t.c === c && t.r === r ? t : null; }

  // the 3x3 squares the tower reaches
  shockZone(at) {
    var out = [];
    for (var dc = -1; dc <= 1; dc++) {
      for (var dr = -1; dr <= 1; dr++) {
        if (GRID.inside(at.c + dc, at.r + dr)) out.push({ c: at.c + dc, r: at.r + dr });
      }
    }
    return out;
  }

  inShockZone(x) { var t = this.tower; return !!t && Math.abs(x.c - t.c) <= 1 && Math.abs(x.r - t.r) <= 1; }

  // The squares someone can walk to this turn.
  reachFor(state, steps) {
    var self = this;
    var mine = this.isFriend(state);
    if (steps === undefined) steps = this.isHero(state) && (state.stuck > 0 || state.gold > 0) ? 0 : state.walk;   // slime
    return GRID.reach(state, steps, {
      hop: state.id === "auto",     // he walks like a spring
      blocked: function (c, r) { var o = self.unitAt(c, r); return !!o && self.isFriend(o) !== mine; },
      taken: function (c, r) { var o = self.unitAt(c, r); return (!!o && o !== state) || !!self.towerAt(c, r); }
    });
  }

  /* ================= drawing ================= */
  drawBackdrop() {
    var g = this.add.graphics().setDepth(0);
    this[this.st.paint](g);
    this.tableImgs = [];
    this.tableList.forEach(function (t) {     // furniture that blocks a square
      this.tableImgs.push(this.add.image(GRID.x(t[0]), GRID.y(t[1]) + 4, this.st.wall.key).setOrigin(0.5, 1).setScale(3.4).setDepth(21 + t[1] * 10));
    }, this);

    this.overlay = this.add.graphics().setDepth(5);    // blue = walk, red = skill reach
    this.dangerG = this.add.graphics().setDepth(6);    // the exam zone, drawn on top so it is never hidden
    this.cursorG = this.add.graphics().setDepth(85);
    this.tweens.add({ targets: this.dangerG, alpha: 0.45, duration: 380, yoyo: true, repeat: -1 });

    // red vignette for PK's rage
    this.vig = this.add.rectangle(W / 2, 300, W, 600, 0xff0000, 1).setDepth(90).setAlpha(0.06).setVisible(false);
    this.tweens.add({ targets: this.vig, alpha: 0.2, duration: 450, yoyo: true, repeat: -1 });
  }

  paintLab(g) {
    // The MEP Lab seen from the front-top: it looks like a kids' lab but the experiments are real.
    var T = GRID.tile;
    g.fillStyle(0x2f5670, 1); g.fillRect(0, 0, W, H);
    g.fillStyle(0x3f6f8f, 1); g.fillRect(0, 0, W, GRID.oy - 4);
    g.fillStyle(0xf0b84a, 1); g.fillRect(0, GRID.oy - 4, W, 4);
    for (var r = 0; r < GRID.rows; r++) {
      for (var c = 0; c < GRID.cols; c++) {
        g.fillStyle((c + r) % 2 ? 0xe8e2d2 : 0xd8d2c0, 1);
        g.fillRect(GRID.ox + c * T, GRID.oy + r * T, T, T);
        g.lineStyle(1, 0x000000, 0.12);
        g.strokeRect(GRID.ox + c * T, GRID.oy + r * T, T, T);
      }
    }
    // shelves with colourful flasks on both side walls
    var cols = [0xff6b9a, 0x7be08a, 0x6fb3ff, 0xffd866];
    [8, 728 + DW].forEach(function (x, side) {
      for (var s = 0; s < 3; s++) {
        var y = 92 + s * 118;
        g.fillStyle(0x6b4f3a, 1); g.fillRect(x, y, 64, 60);
        g.fillStyle(0xe8dfc8, 1); g.fillRect(x + 4, y + 4, 56, 52);
        for (var f = 0; f < 2; f++) {
          g.fillStyle(cols[(s + f + side) % 4], 1); g.fillRect(x + 12 + f * 26, y + 30, 16, 22);
          g.fillStyle(0xffffff, 0.85); g.fillRect(x + 16 + f * 26, y + 18, 8, 12);
        }
      }
    });
  }

  makeUnit(state, key, scale) {
    var x = GRID.x(state.c), y = GRID.y(state.r);
    var shadow = this.add.ellipse(x, y - 1, scale * 12, 10, 0x000000, 0.35);
    var img = this.add.image(x, y, key).setOrigin(0.5, 1).setScale(scale);
    var bar = new UI.HpBar(this, x - 20, y + 2, 40, 4, state.maxHp, state.hp);
    var u = { img: img, shadow: shadow, bar: bar, tags: [], x: x, y: y, h: img.displayHeight, scale: scale, state: state, gone: false };
    state.unit = u;
    this.setUnitPos(u, x, y);
    var spring = state.id === "auto";
    var talker = state.id === "nette" || state.id === "chaem" || state.id === "supinij";    // they never stop talking
    this.tweens.add({
      targets: img,
      scaleY: scale * (spring ? 1.08 : (talker ? 1.06 : 1.045)),
      scaleX: scale * (spring ? 0.9 : 1),
      duration: spring ? 270 : (talker ? 210 : 650 + Phaser.Math.Between(0, 250)),
      yoyo: true, repeat: -1, ease: "Sine.easeInOut"
    });
    return u;
  }

  setUnitPos(u, x, y) {
    var d = 20 + u.state.r * 10;     // lower rows are drawn in front
    u.x = x; u.y = y;
    u.shadow.setPosition(x, y - 1).setDepth(d);
    u.img.setPosition(x, y).setDepth(d + 1);
    u.bar.moveTo(x - 20, y + 2);
    u.bar.setDepth(d + 2);
    this.layoutTags(u);
    if (this.arrowFor === u.state) { this.arrow.setPosition(x, y - u.h - 6); this.moveGlow(u); }
    if (this.aura && u.state.id === "pk" && !u.state.foe) this.aura.setPosition(x, y - u.h / 2).setDepth(d - 1);
  }

  placeUnit(state, c, r) {
    state.c = c;
    state.r = r;
    this.setUnitPos(state.unit, GRID.x(c), GRID.y(r));
  }

  // walk square by square, then call cb
  walkUnit(state, path, cb) {
    var self = this;
    var u = state.unit;
    var i = 0;
    var step = function () {
      if (i >= path.length) { cb(); return; }
      var p = path[i++];
      SND.sfx("step");
      var x0 = u.x, y0 = u.y;
      var x1 = GRID.x(p.c), y1 = GRID.y(p.r);
      var lift = GRID.isWall(p.c, p.r) ? 26 : 6;
      var t = { v: 0 };
      self.tweens.add({
        targets: t, v: 1, duration: self.dur(110),
        onUpdate: function () { self.setUnitPos(u, x0 + (x1 - x0) * t.v, y0 + (y1 - y0) * t.v - Math.sin(t.v * Math.PI) * lift); },
        onComplete: function () { self.placeUnit(state, p.c, p.r); step(); }
      });
    };
    step();
  }

  makeUnits() {
    this.heroes.forEach(function (h) { this.makeUnit(h, h.id, HERO_SCALE); }, this);
    this.units = this.heroes.map(function (h) { return h.unit; });
    this.makeUnit(this.boss, this.stageId, BOSS_SCALE);
    this.bossUnit = this.boss.unit;
    this.rivals.forEach(function (r) {
      this.makeUnit(r, r.id, HERO_SCALE).shadow.setFillStyle(0xe5262c, 0.75).setScale(1.3, 1.4);   // red ring: not on your side today
    }, this);

    var pku = this.pkHero().unit || this.units[0];
    this.aura = this.add.ellipse(pku.x, pku.y - pku.h / 2, 62, pku.h + 8, 0xff2a2a, 0.35).setVisible(false);
    this.setUnitPos(pku, pku.x, pku.y);
    this.tweens.add({ targets: this.aura, alpha: 0.12, scaleX: 1.15, duration: 380, yoyo: true, repeat: -1 });

    this.arrow = this.add.image(0, 0, "arrow").setOrigin(0.5, 1).setScale(3).setTint(0xffd866).setDepth(86).setVisible(false);
    this.tweens.add({ targets: this.arrow, scaleY: 3.8, duration: 320, yoyo: true, repeat: -1 });
    this.makeTurnGlow();
  }

  showArrow(state) {
    this.arrowFor = state;
    this.arrow.setPosition(state.unit.x, state.unit.y - state.unit.h - 6).setVisible(true);
    this.turnGlow(state);
  }

  hideArrow() {
    this.arrowFor = null;
    this.arrow.setVisible(false);
    this.turnGlowOff();
    this.drawHpList();
  }

  makePanels() {
    UI.panel(this, 20, 452, 440 + DW, 136).setDepth(100);
    UI.panel(this, 476 + DW, 452, 304, 136).setDepth(100);
    this.logText = UI.text(this, 38, 462, "", 8, UI.DIM, { wordWrap: { width: 404 + DW }, lineSpacing: 5, maxLines: 2 }).setDepth(101);
    this.msgText = UI.text(this, 38, 494, "", 11, "#ffffff", { wordWrap: { width: 404 + DW }, lineSpacing: 6 }).setDepth(101);
    this.menuTitle = UI.text(this, 492 + DW, 462, "", 9, UI.GOLD).setDepth(101);
    this.infoText = UI.text(this, 492 + DW, 482, "", 8, "#ffffff", { wordWrap: { width: 272 }, lineSpacing: 5 }).setDepth(101);
    // Nette's banner: what she is up to, and her health
    UI.panel(this, 316 + DX, 6, 344, 48).setDepth(100);
    this.moodText = UI.text(this, 488 + DX, 20, "", 8, "#e8efe8").setOrigin(0.5).setDepth(101);
    UI.text(this, 330 + DX, 33, this.def.short, 8, "#ffffff").setDepth(101);
    this.bossBar = new UI.HpBar(this, 394 + DX, 33, 168, 8, this.boss.maxHp, this.boss.hp).setDepth(101);   // room for the bigger Thai-mode letters
    this.bossHpText = UI.text(this, 650 + DX, 33, "", 8, "#ffffff").setOrigin(1, 0).setDepth(101);
    this.speedText = UI.text(this, 792 + DW, 14, "SPEED x1 [F]", 7, UI.DIM).setOrigin(1, 0).setDepth(101);
    this.pauseHint = UI.text(this, 792 + DW, 30, "ESC / P: MENU", 7, UI.DIM).setOrigin(1, 0).setDepth(101);
    this.makeSkipButton();
  }

  // Row of faces across the top: who acts next.
  drawStrip() {
    var self = this;
    if (this.strip) this.strip.forEach(function (o) { o.destroy(); });
    this.strip = [];
    var n = this.heroes.length;
    var order = [];
    this.heroes.forEach(function (h, i) { if (h.alive) order.push({ face: h.id + "_face", idx: i }); });
    if (this.boss.alive) order.push({ face: this.stageId + "_face", idx: n });
    if (this.pet && this.pet.alive) order.push({ face: "chaem_face", idx: n + 1 });
    this.rivals.forEach(function (r, i) { if (r.alive) order.push({ face: r.id + "_face", idx: n + 2 + i, rival: true }); });
    var many = order.length > 7;           // a crowded fight: smaller faces so the banner stays clear
    var gap = many ? 31 : 38;
    this.strip.push(UI.panel(this, 16, 6, 18 + order.length * gap, 48).setDepth(100));
    order.forEach(function (o, k) {
      var x = (many ? 40 : 44) + k * gap;
      if (o.idx === self.turnIdx) self.strip.push(self.add.rectangle(x, 30, gap - 4, 32, 0xffd866, 1).setDepth(101));
      if (o.rival) self.strip.push(self.add.rectangle(x, 47, gap - 8, 3, 0xe5262c, 1).setDepth(103));
      self.strip.push(self.add.image(x, 30, o.face).setScale(many ? 1.6 : 2).setDepth(102));
    });
  }

  // [full name, colour, short name for the little label on the board]
  tagsFor(s) {
    var t = [];
    if (s.summon) return [[this.st.dogTag, "#8a5a1e", "TAUNT"]];
    if (this.isHero(s)) {
      if (this.bait === s) t.push(["TAUNT: THEY CAN ONLY AIM AT HIM", "#8a5a1e", "TAUNT"]);
      // (Manggon's RAGE and GOLD are shown by his RAGE bar and gold look, not by text labels)
      if (s.rage > 0) t.push(["RAGE " + s.rage, "#c0392b", "RAGE"]);
      if (s.focus) t.push(["FOCUS", "#a67c00", "FOC"]);
      if (s.guard) t.push(["BLOW BACK", "#2f8a70", "BACK"]);
      if (s.mad) t.push(["MAD", "#d35400", "MAD"]);
      if (s.dodge) t.push(["DODGE", "#1f7a8c", "DODG"]);
      if (s.inLove > 0) t.push(["IN LOVE", "#c2185b", "LOVE"]);
      if (s.stuck > 0) t.push(["STUCK", "#2d6cdf", "STUK"]);
      if (s.hw > 0) t.push(["HOMEWORK", "#7a5c2e", "HW"]);
      if (s.burn > 0) t.push(["BURN " + s.burn, "#2e8b57", "BURN"]);
      if (s.scared) t.push(["SCARED", "#6b5b95", "EEK"]);
      if (s.bored) t.push(["BORED", "#556070", "ZZZ"]);
      if (s.sword > 0) t.push(["SWORD " + s.sword, "#8a6d1e", "SWD"]);
      if (s.axe > 0) t.push(["AXE " + s.axe, "#8a3d1e", "AXE"]);
      if (s.shield > 0) t.push(["SHIELD " + s.shield, "#2d5c8a", "SHLD"]);
      if (this.comeback) t.push(["DESPERATE POWER", "#c0392b", "PWR"]);
    } else {
      if (s.charge) t.push(this.st.examTag);
      if (s.angry) t.push(s.id === "pk" ? ["RAGE", "#c0392b", "RAGE"] : ["MAD", "#d35400", "MAD"]);
      if (s.lecture > 0) t.push(["TALKING (+50% DAMAGE)", "#b8860b", "TALK"]);
      if (s.chem > 0) t.push(["CHEMICAL " + s.chem, "#6a2d8a", "CHEM"]);
      if (s.exposed > 0) t.push(["WIDE OPEN " + s.exposed, "#8a2d6b", "OPEN"]);
      if (s.skip) t.push(["DAZED", "#6c5ce7", "DAZE"]);
      if (s.stuck > 0) t.push(["STUCK", "#2d6cdf", "STUK"]);
      if (s.weak > 0) t.push(["WEAK " + s.weak, "#555a7a", "WEAK"]);
      if (s.calm > 0) t.push(["ALERT (CAN'T BE DISTRACTED)", "#7a2d2d", "ALRT"]);
    }
    return t;
  }

  // at most two little labels in the corner of the square
  setTags(u, list) {
    u.tags.forEach(function (t) { t.destroy(); });
    u.tags = list.slice(0, 2).map(function (it) {
      return UI.text(this, 0, 0, it[2], 7, "#ffffff", { backgroundColor: it[1], padding: { x: 1, y: 1 } }).setDepth(87);
    }, this);
    this.layoutTags(u);
  }

  layoutTags(u) {
    u.tags.forEach(function (t, i) { t.setPosition(u.x - 31, u.y - 54 + i * 10); });
  }

  refreshBars() {
    var self = this;
    this.heroes.forEach(function (h) {
      var u = h.unit;
      u.bar.set(h.hp);
      u.img.setAlpha(h.alive ? 1 : 0.3);
      self.setTags(u, h.alive ? self.tagsFor(h) : []);
    });
    var b = this.boss;
    b.unit.bar.set(b.hp);
    this.setTags(b.unit, this.tagsFor(b));
    if (this.pet) {
      this.pet.unit.bar.set(this.pet.hp);
      this.setTags(this.pet.unit, this.pet.alive ? this.tagsFor(this.pet) : []);
    }
    this.rivals.forEach(function (r) {
      r.unit.bar.set(r.hp);
      self.setTags(r.unit, r.alive ? self.tagsFor(r) : []);
    });
    if (this.summon) {
      this.summon.unit.bar.set(this.summon.hp);
      this.setTags(this.summon.unit, this.tagsFor(this.summon));
    }
    this.bossBar.set(b.hp);
    this.bossHpText.setText(Math.max(0, b.hp) + "/" + b.maxHp);
    // the banner and her colour show what she is up to
    var mood = [this.st.mood, "#e8efe8"];
    if (b.lecture > 0) mood = ["BLAH BLAH... SHE TAKES +50%", "#ffd866"];
    else if (this.summon && !(this.diff.dogResist && b.charge)) mood = ["SHE CAN ONLY SEE THE DOG!", "#ffcf7a"];
    else if (b.charge) mood = [this.st.moodExam, "#ff8a80"];
    else if (b.phase2) mood = [this.st.moodSerious, "#ffb38a"];
    this.moodText.setText(mood[0]).setColor(mood[1]);
    if (b.charge) b.unit.img.setTint(0xffb0a0);
    else if (b.lecture > 0) b.unit.img.setTint(0xfff0b0);
    else b.unit.img.clearTint();

    var pk = this.pkHero();
    var raging = this.heroes.some(function (h) { return h.rage > 0 && h.alive; });
    this.aura.setVisible(pk.rage > 0 && pk.alive);
    this.vig.setVisible(raging);
    this.drawHpList();
  }

  /* ---------- squares: highlights, cursor, info ---------- */
  paintSquares(g, list, color, alpha) {
    var T = GRID.tile;
    list.forEach(function (t) {
      if (GRID.isWall(t.c, t.r)) return;
      var x = GRID.ox + t.c * T, y = GRID.oy + t.r * T;
      g.fillStyle(color, alpha);
      g.fillRect(x + 2, y + 2, T - 4, T - 4);
      g.lineStyle(2, color, 0.9);
      g.strokeRect(x + 2, y + 2, T - 4, T - 4);
    });
  }

  setCursor(c, r) {
    this.cursor = { c: c, r: r };
    this.drawCursor();
    if (this.mode === "move" || this.mode === "target") this.showInfo(c, r);
  }

  moveCursor(dc, dr) {
    SND.sfx("move");
    this.setCursor(
      Phaser.Math.Clamp(this.cursor.c + dc, 0, GRID.cols - 1),
      Phaser.Math.Clamp(this.cursor.r + dr, 0, GRID.rows - 1)
    );
  }

  drawCursor() {
    var g = this.cursorG;
    g.clear();
    if (this.mode !== "move" && this.mode !== "target") return;
    var T = GRID.tile;
    var x = GRID.ox + this.cursor.c * T, y = GRID.oy + this.cursor.r * T;
    g.lineStyle(7, 0x1a1a24, 1); g.strokeRect(x + 2, y + 2, T - 4, T - 4);
    g.lineStyle(3, 0xffd866, 1); g.strokeRect(x + 2, y + 2, T - 4, T - 4);
    if (this.mode === "target" && this.skill.id === "tesla") this.paintSquares(g, this.shockZone(this.cursor), 0xfff27a, 0.18);
  }

  // the right-hand panel describes whatever the cursor is on
  showInfo(c, r) {
    // while she picks who to revive, describe the friend lying on the square
    var down = this.mode === "target" && this.skill.target === "fallen" ? GRID.find(this.targetList, { c: c, r: r }) : null;
    var o = down ? down.who : this.unitAt(c, r);
    var title = "FLOOR";
    var lines = [];
    if (down) {
      title = o.name.toUpperCase();
      lines.push("KNOCKED OUT");
      lines.push("BACK WITH " + this.reviveHp(o) + " HP");
    } else if (o) {
      title = o.name.toUpperCase();
      lines.push("HP " + o.hp + "/" + o.maxHp + (o.summon ? "   FIRST'S DOG" : "   WALK " + o.walk));
      if (o.foe) lines.push(this.st.foeLine || "FIGHTING FOR THE TEACHER");
      var tags = this.tagsFor(o).map(function (t) { return t[0]; });
      lines.push(tags.length ? tags.join(", ") : "FEELING FINE");
    } else if (GRID.isWall(c, r)) {
      title = this.st.wall.title;
      lines.push("BLOCKS THE WAY. AUTO CAN HOP OVER IT.");
    }
    if (this.exam && GRID.find(this.exam, { c: c, r: r })) lines.push(this.st.examHere);
    if (this.towerAt(c, r)) lines.push("YOUR DOG SHOCKER.");
    if (this.pen && this.pen.c === c && this.pen.r === r) lines.push("KEANO'S LUXURY PEN. WALK ONTO IT TO PICK IT UP.");
    if (this.inShockZone({ c: c, r: r })) lines.push("THE DOG SHOCKER ZAPS HERE.");
    this.menuTitle.setText(title);
    this.infoText.setText(lines.join("\n"));
  }

  // instructions and skill descriptions in the big panel
  setHelp(text) {
    if (this.msgCtl) this.msgCtl.cancel();
    this.msgText.setFontSize(UI.size(9));
    this.msgText.setText(text);
    this.logText.setText(this.recent.slice(-1).join("\n"));
  }

  /* ================= effects ================= */
  unitOf(s) { return s.unit; }

  fxHit(u, n, opt) {
    opt = opt || {};
    SND.sfx(opt.crit ? "crit" : "hit");
    UI.float(this, u.x, u.y - u.h - 8, opt.crit ? "CRIT -" + n : "-" + n, opt.crit ? "#ffd866" : "#ff6b6b", opt.crit ? 16 : 14);
    if (u.hitA) u.hitA.stop();
    if (u.hitX) u.hitX.stop();
    var rest = function () { u.img.setAlpha(u.gone ? 0 : (u.state.alive === false ? 0.3 : 1)); u.img.x = u.x; };
    rest();
    if (u.gone) return;
    u.hitA = this.tweens.add({ targets: u.img, alpha: 0.2, duration: this.dur(55), yoyo: true, repeat: 3, onComplete: rest });
    u.hitX = this.tweens.add({ targets: u.img, x: u.x + 6, duration: this.dur(40), yoyo: true, repeat: 3 });
    if (n >= 20) this.cameras.main.shake(this.dur(200), 0.006);
  }

  fxHeal(u, n) {
    SND.sfx("heal");
    UI.float(this, u.x, u.y - u.h - 8, "+" + n, "#7be08a", 14);
    this.tweens.add({
      targets: u.img, alpha: 0.6, duration: this.dur(90), yoyo: true, repeat: 1,
      onComplete: function () { u.img.setAlpha(1); }
    });
  }

  fxLunge(u, to) {
    SND.sfx("swing");
    var dx = (to.x - u.x) * 0.35, dy = (to.y - u.y) * 0.35;
    this.tweens.add({
      targets: u.img, x: u.x + dx, y: u.y + dy, duration: this.dur(130), yoyo: true, ease: "Quad.easeOut",
      onComplete: function () { u.img.setPosition(u.x, u.y); }
    });
  }

  fxHop(u) {
    SND.sfx("swing");
    this.tweens.add({ targets: u.img, y: u.y - 40, duration: this.dur(180), yoyo: true, ease: "Quad.easeOut", onComplete: function () { u.img.y = u.y; } });
  }

  // a big arc from where the character was to where they are now
  fxLeap(u, x0, y0) {
    var t = { v: 0 };
    this.tweens.add({
      targets: t, v: 1, duration: this.dur(340),
      onUpdate: function () { u.img.setPosition(x0 + (u.x - x0) * t.v, y0 + (u.y - y0) * t.v - Math.sin(t.v * Math.PI) * 80); },
      onComplete: function () { u.img.setPosition(u.x, u.y); }
    });
  }

  fxBolt(x1, y1, x2, y2) {
    SND.sfx("zap");
    var g = this.add.graphics().setDepth(300);
    var pts = [[x1, y1]];
    var steps = 6;
    for (var i = 1; i < steps; i++) {
      var t = i / steps;
      pts.push([x1 + (x2 - x1) * t + Phaser.Math.Between(-10, 10), y1 + (y2 - y1) * t + Phaser.Math.Between(-10, 10)]);
    }
    pts.push([x2, y2]);
    [[9, 0.3, 0xfff27a], [3, 1, 0xffffff]].forEach(function (s) {
      g.lineStyle(s[0], s[2], s[1]);
      g.beginPath();
      g.moveTo(pts[0][0], pts[0][1]);
      for (var k = 1; k < pts.length; k++) g.lineTo(pts[k][0], pts[k][1]);
      g.strokePath();
    });
    this.tweens.add({ targets: g, alpha: 0, duration: this.dur(300), onComplete: function () { g.destroy(); } });
  }

  fxProj(from, to, key, scale, spin, aim) {
    SND.sfx("swing");
    var im = this.add.image(from.x, from.y - from.h / 2, key).setScale(scale).setDepth(300);
    var fly = {
      targets: im, x: to.x, y: to.y - to.h / 2, duration: this.dur(320), ease: "Quad.easeIn",
      onComplete: function () { im.destroy(); }
    };
    if (aim) im.setRotation(Math.atan2(to.y - to.h / 2 - im.y, to.x - im.x));
    else fly.angle = spin ? 540 : 0;
    this.tweens.add(fly);
  }

  fxWind(from, to) {
    SND.sfx("wind");
    for (var i = 0; i < 4; i++) {
      var e = this.add.ellipse(from.x, from.y - from.h * 0.7 + i * 5, 34, 7, 0xffffff, 0.85).setDepth(300);
      this.tweens.add({
        targets: e, x: to.x, y: to.y - to.h / 2 + (i - 2) * 10, scaleX: 1.6, alpha: 0.1,
        duration: this.dur(380), delay: this.dur(i * 50), onComplete: (function (o) { return function () { o.destroy(); }; })(e)
      });
    }
  }

  fxBoom(x, y) {
    SND.sfx("boom");
    [0xfff27a, 0xff8a3c, 0xffffff].forEach(function (c, i) {
      var e = this.add.ellipse(x, y, 16, 16, c, 0.85).setDepth(310);
      this.tweens.add({
        targets: e, scale: 4.5 - i, alpha: 0, duration: this.dur(500), delay: this.dur(i * 70),
        onComplete: function () { e.destroy(); }
      });
    }, this);
  }

  // DRAGO flies over the target, lightning comes down through him and jumps to the enemies.
  fxDrago(from, to, others) {
    var self = this;
    SND.sfx("bird");
    var bird = this.add.image(from.x, from.y - from.h, "drago").setScale(3).setDepth(305);
    bird.setFlipX(to.x < from.x);
    var bx = to.x, by = Math.max(30, to.y - to.h - 18);
    this.tweens.add({
      targets: bird, x: bx, y: by, duration: this.dur(420), ease: "Sine.easeIn",
      onComplete: function () {
        self.cameras.main.flash(self.dur(220), 255, 250, 170);
        self.cameras.main.shake(self.dur(300), 0.01);
        self.fxBolt(bx, 0, bx, by);
        self.fxBolt(bx, by, to.x, to.y - to.h / 2);
        others.forEach(function (o) { self.fxBolt(bx, by, o.x, o.y - o.h / 2); });
        self.fxBoom(bx, by);
        self.tweens.add({ targets: bird, alpha: 0, y: by + 34, angle: 180, duration: self.dur(600), onComplete: function () { bird.destroy(); } });
      }
    });
  }

  fxRageStart() {
    SND.sfx("rage");
    this.cameras.main.shake(this.dur(450), 0.012);
    this.cameras.main.flash(this.dur(250), 255, 40, 40);
  }

  shout(state, text, color) {
    var u = state.unit;
    UI.float(this, Phaser.Math.Clamp(u.x, 110, 690), Math.max(70, u.y - u.h - 20), text, color, 11);
  }

  /* ================= messages ================= */
  say(lines, cb) {
    this.mode = "msg";
    this.clearMenu();
    this.drawCursor();
    this.infoText.setText("");
    this.msgQ = lines.slice();
    this.msgI = 0;
    this.msgCb = cb;
    if (!this.msgQ.length) { this.mode = "none"; cb(); return; }
    this.skipBtn.setVisible(true);
    this.showMsg();
  }

  showMsg() {
    var self = this;
    this.logText.setText(this.recent.slice(-1).join("\n"));
    this.msgText.setFontSize(UI.size(11));
    this.msgCtl = UI.typewrite(this, this.msgText, this.msgQ[this.msgI], {
      speed: 20, getSpeed: function () { return self.speed; }
    });
  }

  confirm() {
    if (this.mode === "msg") {
      if (!this.msgCtl.done) { this.msgCtl.skip(); return; }
      this.recent.push(this.msgQ[this.msgI]);
      this.msgI++;
      if (this.msgI >= this.msgQ.length) {
        this.mode = "none";
        this.skipBtn.setVisible(false);
        var cb = this.msgCb;
        this.msgCb = null;
        if (cb) cb();
      } else {
        this.showMsg();
      }
    } else if (this.mode === "menu") {
      this.menu.choose();
    } else if (this.mode === "move") {
      this.confirmMove();
    } else if (this.mode === "target") {
      this.confirmTarget();
    } else if (this.mode === "aim") {
      this.aimConfirm();
    }
  }

  /* ================= a friend's turn: walk, skill, target ================= */
  startHeroTurn(h) {
    this.actingHero = h;
    this.startSquare = { c: h.c, r: h.r };
    this.lastPick = -1;
    this.turnSel = 0;
    this.showTurnMenu(h);
  }

  enterMove() {
    var h = this.actingHero;
    this.clearMenu();
    this.mode = "move";
    this.reach = this.reachFor(h);
    this.overlay.clear();
    this.paintSquares(this.overlay, this.reach, 0x3b8eea, 0.34);
    this.showArrow(h);
    this.setCursor(h.c, h.r);
    this.setHelp(h.name.toUpperCase() + "'S TURN: WALK TO A BLUE SQUARE.\n" + (this.pen && h.id === "keano" ? "THE GOLD SPARKLE IS YOUR PEN. WALK ONTO IT!\n" : "\n") + "SPACE / ENTER: GO THERE (OWN SQUARE = STAY)\nESC: BACK");
  }

  confirmMove() {
    var self = this;
    var h = this.actingHero;
    var node = GRID.find(this.reach, this.cursor);
    if (!node) { this.cameras.main.shake(90, 0.003); return; }
    SND.sfx("ok");
    this.mode = "none";
    this.overlay.clear();
    this.drawCursor();
    this.menuTitle.setText("");
    this.infoText.setText("");
    var path = GRID.path(node);
    this.walkUnit(h, path, function () {
      var got = self.pickUpPen(h, path);
      self.turnSel = 0;
      if (got) self.say(["Keano picks up his luxury pen. Back in business!"], function () { self.showTurnMenu(h); });
      else self.showTurnMenu(h);
    });
  }

  // on a phone: has this square (or "area") been tapped once already? If not, remember it.
  tapArmed(key) {
    var a = this.armed;
    if (a && a.key === key && !(ZOOM.pinched >= a.at)) { this.armed = null; return true; }
    this.armed = { key: key, at: Date.now() };
    SND.sfx("move");
    return false;
  }

  clearMenu() {
    this.armed = null;
    if (this.menu) { this.menu.destroy(); this.menu = null; }
    this.menuTitle.setText("");
  }

  // Everyone or everything this skill could be used on from where the friend stands.
  candidates(h, s) {
    var self = this;
    if (s.target === "self" || s.target === "aim") return [{ c: h.c, r: h.r, who: h }];
    if (s.target === "tile") {
      return GRID.within(h, s.min, s.max).filter(function (t) { return !self.unitAt(t.c, t.r) && !self.towerAt(t.c, t.r); });
    }
    if (s.target === "fallen") {     // knocked-out friends, one per square
      var out = [];
      this.heroes.forEach(function (x) { if (!x.alive && !GRID.find(out, x)) out.push({ c: x.c, r: x.r, who: x }); });
      return out;
    }
    var pool = (s.target === "ally" || s.allies) ? this.livingHeroes() : this.foes();
    return pool.filter(function (x) {
      var d = GRID.dist(h, x);
      if (d < s.min || d > s.max) return false;
      if (s.target === "foeline" && !GRID.straight(h, x)) return false;
      if (s.id === "spring" && !self.landingFor(h, x)) return false;
      if (s.id === "pcx" && !self.rideSpot(h, x)) return false;
      if (s.id === "chatterbox" && self.wontFall(x)) return false;
      if (s.item === "candy" && x.hp >= x.maxHp) return false;
      if (s.item === "yadom" && !self.badEffects(x).length) return false;
      return true;
    }).map(function (x) { return { c: x.c, r: x.r, who: x }; })
      .sort(function (a, b) { return a.c - b.c || a.r - b.r; });
  }

  // friends (not Keano himself) who have used up some of a skill
  spentFriends(h) {
    return this.livingHeroes().filter(function (x) { return x !== h && x.skills.some(isSpent); });
  }

  rangeSquares(h, s) {
    if (s.id === "bag" || s.id === "bagback" || s.id === "run" || s.id === "runno" || s.id === "runyes") return [{ c: h.c, r: h.r }];
    if (s.item) return (s.target === "self" ? this.livingHeroes() : this.candidates(h, s).map(function (t) { return t.who; }))
      .map(function (x) { return { c: x.c, r: x.r }; });
    if (s.id === "forge" || s.id === "recharge" || s.id === "purify") return this.livingHeroes().map(function (x) { return { c: x.c, r: x.r }; });
    if (s.target === "fallen") return this.candidates(h, s);
    if (s.target === "self" || s.target === "aim" || s.id === "wait") return [{ c: h.c, r: h.r }];
    var list = GRID.within(h, s.min, s.max);
    if (s.target === "foeline") list = list.filter(function (t) { return GRID.straight(h, t); });
    return list;
  }

  reachText(s) {
    if (s.id === "wait" || s.id === "bag" || s.id === "bagback" || s.id === "run" || s.id === "runno" || s.id === "runyes") return "";
    if (s.item && s.target === "self") return "(THE WHOLE TEAM)";
    if (s.id === "calllek") return this.st.dogReach;
    if (s.id === "forge" || s.id === "recharge") return "(THE WHOLE TEAM)";
    if (s.id === "purify") return "(RANDOM FRIEND)";
    if (s.target === "aim") return "(AIM + CHARGE)";
    if (s.target === "self") return "(YOURSELF)";
    if (s.max >= 99) return "(ANYWHERE)";
    if (s.target === "area") return "(" + s.max + " AROUND YOU)";
    return "(REACH " + (s.min === s.max ? s.max : s.min + "-" + s.max) + (s.target === "foeline" ? ", STRAIGHT)" : ")");
  }

  // The free square next to an enemy that Auto can spring to.
  landingFor(h, e) {
    var self = this;
    var spots = [[1, 0], [-1, 0], [0, 1], [0, -1]]
      .map(function (d) { return { c: e.c + d[0], r: e.r + d[1] }; })
      .filter(function (t) {
        if (!GRID.inside(t.c, t.r) || GRID.isWall(t.c, t.r)) return false;
        var o = self.unitAt(t.c, t.r);
        return (!o || o === h) && !self.towerAt(t.c, t.r);
      });
    spots.sort(function (a, b) { return GRID.dist(h, a) - GRID.dist(h, b); });
    return spots[0] || null;
  }

  blockedReason(h, s) {
    if (s.item) return this.itemReason(s);
    if (s.left <= 0) return "NO USES LEFT";
    if (s.cost && h.fury < s.cost && !(TEST.on && TEST.infinite)) return "NOT ENOUGH RAGE (" + h.fury + "/" + s.cost + ")";
    if (s.id === "golden" && h.gold > 0) return "ALREADY GOLDEN";
    if (s.id === "recharge" && !this.spentFriends(h).length) return "NOBODY HAS A SPENT SKILL YET";
    if (s.id === "ragequit" && !h.mad) return "AUTO MUST BE MAD FIRST";
    if (s.id === "revive" && this.heroes.every(function (x) { return x.alive; })) return "NOBODY IS KNOCKED OUT";
    if (s.id === "purify" && !this.sickFriends().length) return "NOBODY HAS A BAD EFFECT";
    if (s.id === "girlcombo" && !this.girlPartner(h)) {
      var mateId = h.id === "meily" ? "khaohom" : "meily";      // the two girls are each other's partner
      var mate = this.heroes.find(function (x) { return x.id === mateId; });
      var who = D.heroes[mateId].name.toUpperCase();
      if (!mate) return who + " IS NOT IN THE PARTY";
      if (!mate.alive) return who + " IS KNOCKED OUT";
      return who + " MUST BE WITHIN 2 SQUARES";
    }
    if (s.id === "eargrab") {
      var au = this.heroes.find(function (x) { return x.id === "auto"; });
      if (!au) return "AUTO IS NOT IN THE PARTY";
      if (!au.alive) return "AUTO IS KNOCKED OUT";
      if (Math.max(Math.abs(h.c - au.c), Math.abs(h.r - au.r)) !== 1) return "AUTO MUST BE NEXT TO DUKE";   // corners count
    }
    if ((s.id === "penstab" || s.id === "penthrow") && this.pen) return "YOUR PEN IS ON THE FLOOR. WALK ONTO IT!";
    if (s.id === "handtrain" && h.atk >= D.battle.handMax) return "HIS RIGHT HAND IS ALREADY AT FULL POWER";
    if (s.id === "pcx" && h.stuck > 0) return "STUCK IN SLIME! NO RIDING";
    if (!this.candidates(h, s).length) {
      if (s.id === "pcx" && this.foes().some(function (x) { return GRID.dist(h, x) >= s.min && GRID.dist(h, x) <= s.max; })) return "NO FREE ROAD TO THE ENEMY";
      if (s.id === "chatterbox" && this.foes().some(function (e) { return this.wontFall(e) && GRID.dist(h, e) <= s.max; }, this)) return "THEY WON'T FALL FOR IT YET";
      if (s.target === "tile") return "NO FREE SQUARE";
      return s.target === "ally" || s.allies ? "NO FRIEND IN THE RED SQUARES" : "NO ENEMY IN THE RED SQUARES";
    }
    return null;
  }

  // Another girl in the gang, standing close, who can still fight (for Meily's and Khaohom's combo).
  girlPartner(h) {
    return this.heroes.find(function (x) { return x !== h && x.alive && D.heroes[x.id].gender === "f" && GRID.dist(h, x) <= 2; });
  }

  showMenu(h) {
    var self = this;
    this.clearMenu();
    this.mode = "menu";
    this.inBag = false;
    this.menuKind = "fight";
    this.drawCursor();
    this.infoText.setText("");
    this.menuOptions = h.skills.map(function (s) { return { skill: s, reason: self.blockedReason(h, s) }; });
    var items = this.menuOptions.map(function (o) {
      return { label: o.skill.name + (o.skill.uses ? " x" + Math.max(0, o.skill.left) : "") + (o.skill.cost ? " (" + o.skill.cost + " RAGE)" : ""), disabled: !!o.reason };
    });
    var sel = this.lastPick >= 0 && this.lastPick < this.menuOptions.length ? this.lastPick : this.menuOptions.findIndex(function (o) { return !o.reason; });
    if (sel < 0) sel = 0;      // nothing can be used right now (no enemy in reach): the list still opens, and says why
    // Thai letters are taller: with 8 rows the title makes way (the HP list still shows whose turn it is)
    var tight = LANG.th && items.length > 7;
    this.menuTitle.setText(tight ? "" : h.name.toUpperCase() + "'S TURN");
    this.menu = new UI.Menu(this, 492 + DW, tight ? 464 : 480, items, {
      size: 9, lineH: tight ? 14 : (items.length > 7 ? 13 : (items.length > 6 ? 15 : 17)), depth: 120, sel: sel,
      hitW: 270, confirm: function () { return true; },
      onMove: function () { self.describe(); },
      onChoose: function (i) { self.pick(h, i); }
    });
    this.describe();
  }

  describe() {
    if (this.menuKind === "turn") return this.describeTurn();
    var o = this.menuOptions[this.menu.sel];
    var s = o.skill;
    var h = this.actingHero;
    var txt = s.name.toUpperCase() + "  " + this.reachText(s) + "\n" + D.descOf(s);
    if (o.reason) txt += "\n[ " + o.reason + " ]";
    txt += TOUCH.on ? (s.id === "bagback" ? "\nB: BACK" : "\nTAP TWICE TO USE IT.   B: BACK") : "\nESC: BACK";
    this.setHelp(txt);
    // show on the board how far the highlighted skill reaches
    this.overlay.clear();
    this.paintSquares(this.overlay, this.rangeSquares(h, s), 0xff5a5a, 0.22);
  }

  pick(h, i) {
    if (this.menuKind === "turn") return this.pickTurn(h, i);
    var o = this.menuOptions[i];
    if (o.reason) {
      this.setHelp("CAN'T USE " + o.skill.name.toUpperCase() + ":\n" + o.reason + "\nESC: BACK");
      SND.sfx("error");
      this.cameras.main.shake(100, 0.003);
      return;
    }
    if (!this.inBag) this.lastPick = i;
    var s = o.skill;
    if (s.id === "wait") {
      this.endTurn();
      this.nextTurn();
    } else if (s.id === "bag") {
      SND.sfx("ok");
      this.bagMenu(h);
    } else if (s.id === "bagback") {
      this.back();
    } else if (s.target === "self") {
      this.useSkill(h, s, { c: h.c, r: h.r, who: h });
    } else if (s.target === "aim") {
      this.enterAim(h, s);
    } else {
      this.enterTarget(h, s);
    }
  }

  enterTarget(h, s) {
    this.clearMenu();
    this.mode = "target";
    this.skill = s;
    this.targetList = this.candidates(h, s);
    this.overlay.clear();
    this.paintSquares(this.overlay, this.rangeSquares(h, s), 0xff5a5a, s.target === "area" ? 0.42 : 0.24);
    var first = { c: h.c, r: h.r };
    if (s.target !== "area") {
      first = this.targetList.slice().sort(function (a, b) { return GRID.dist(h, a) - GRID.dist(h, b); })[0];
    }
    this.setCursor(first.c, first.r);
    this.targetHelp();
  }

  targetHelp() {
    var s = this.skill;
    var how = s.target === "area" ? "EVERYTHING RED IS AFFECTED."
      : (s.target === "tile" ? "STICK / ARROWS: PICK A RED SQUARE." : "STICK / ARROWS: CHANGE TARGET.");
    this.setHelp(s.name.toUpperCase() + "\n" + how + (TOUCH.on ? "\n\nTAP TWICE OR A: DO IT\nB: BACK" : "\n\nSPACE / ENTER: DO IT\nESC: BACK"));
  }

  cycleTarget(d) {
    var n = this.targetList.length;
    var now = this.targetList.indexOf(GRID.find(this.targetList, this.cursor));
    var next = this.targetList[(Math.max(0, now) + d + n) % n];
    SND.sfx("move");
    this.setCursor(next.c, next.r);
  }

  confirmTarget() {
    var s = this.skill;
    var h = this.actingHero;
    var t = s.target === "area" ? { c: h.c, r: h.r, who: h } : GRID.find(this.targetList, this.cursor);
    if (!t) { this.cameras.main.shake(90, 0.003); return; }
    this.useSkill(h, s, t);
  }

  // B: one step back
  back() {
    var h = this.actingHero;
    SND.sfx("back");
    if (this.mode === "target") {
      if (this.skill && this.skill.item) this.bagMenu(h);
      else this.showMenu(h);
    } else if (this.mode === "aim") {
      this.aimEnd();
      this.showMenu(h);
    } else if (this.mode === "move") {
      this.cancelMove();
    } else if (this.mode === "menu" && this.menuKind !== "turn") {
      this.showTurnMenu(h);
    }
  }

  endTurn() {
    this.clearMenu();
    this.mode = "none";
    this.actingHero = null;
    this.overlay.clear();
    this.drawCursor();
    this.infoText.setText("");
  }

  /* ================= keyboard, mouse and taps ================= */
  onKey(k) {
    if (this.ended) return;
    if (k === "F") {
      this.speed = this.speed === 1 ? 2 : 1;
      this.speedText.setText("SPEED x" + this.speed + " [F]");
      return;
    }
    if (k === "TAB") { if (this.mode !== "none") INVENTORY.open(this, { battle: true }); return; }
    if (k === "P") { if (this.mode !== "none") this.openPause(); return; }
    if (k === "ESC") {
      if (this.mode === "menu" && this.menuKind === "turn") this.openPause();
      else if (this.mode === "menu" || this.mode === "target" || this.mode === "move" || this.mode === "aim") this.back();
      else if (this.mode === "msg") this.skipMessages();
      return;
    }
    if (k === "ENTER" || k === "SPACE") { this.confirm(); return; }
    var dir = { UP: [0, -1], W: [0, -1], DOWN: [0, 1], S: [0, 1], LEFT: [-1, 0], A: [-1, 0], RIGHT: [1, 0], D: [1, 0] }[k];
    if (!dir) return;
    if (this.armed && this.mode === "target") this.targetHelp();
    this.armed = null;
    if (this.mode === "menu") {
      if (dir[1]) this.menu.move(dir[1]);
    } else if (this.mode === "move" || (this.mode === "target" && this.skill.target === "tile")) {
      this.moveCursor(dir[0], dir[1]);
    } else if (this.mode === "target" && this.skill.target !== "area") {
      this.cycleTarget(dir[0] + dir[1]);
    }
  }

  onTap(p) {
    if (this.ended || this.keyStack.length !== 1) return;
    if (this.mode === "msg") { this.confirm(); return; }
    if (this.mode === "aim") { this.aimPoint(p, true); return; }
    var t = GRID.tileAt(p.x, p.y);
    if (!t) return;
    if (this.mode === "move") {
      this.setCursor(t.c, t.r);
      if (GRID.find(this.reach, t)) this.confirmMove();
    } else if (this.mode === "target") {
      var area = this.skill.target === "area";
      if (!GRID.find(area ? this.rangeSquares(this.actingHero, this.skill) : this.targetList, t)) return;
      if (!area) this.setCursor(t.c, t.r);
      if (TOUCH.on && !this.tapArmed(area ? "area" : t.c + "," + t.r)) {
        this.setHelp(this.skill.name.toUpperCase() + "\nTAP AGAIN TO DO IT!\n\nB: BACK");
        return;
      }
      this.confirmTarget();
    }
  }

  onHover(p) {
    if (this.ended || this.keyStack.length !== 1) return;
    if (this.mode === "aim") { this.aimPoint(p, false); return; }
    var t = GRID.tileAt(p.x, p.y);
    if (!t || (t.c === this.cursor.c && t.r === this.cursor.r)) return;
    if (this.mode === "move") this.setCursor(t.c, t.r);
    else if (this.mode === "target" && this.skill.target !== "area" &&
             (this.skill.target === "tile" || GRID.find(this.targetList, t))) this.setCursor(t.c, t.r);
  }

  openPause() {
    var self = this;
    new PauseMenu(this, {
      mode: "battle",
      getHeroIds: function () { return self.heroes.map(function (h) { return h.id; }); },
      canRun: function () { return !!self.actingHero && !self.ended && (self.mode === "menu" || self.mode === "target" || self.mode === "move"); },
      onRun: this.diff.noRun && !this.testFight ? null : function () { self.runAway(self.actingHero); },     // IMPOSSIBLE: no way out
      onClose: function () {}
    });
  }

  /* ================= turn flow ================= */
  nextTurn() {
    this.hideArrow();
    if (this.cleared()) return this.victory();
    if (this.heroes.every(function (h) { return !h.alive; })) return this.defeat();
    var n = this.heroes.length;
    var done = this.heroes[this.turnIdx];     // who just had a turn (nobody for the enemies)
    var wasGold = !!done && done.gold > 0;
    if (done) ["sword", "axe", "shield", "stuck", "gold"].forEach(function (k) { if (done[k] > 0) done[k]--; });
    if (wasGold && done.gold === 0 && done.alive) this.notes.push("Manggon's golden skin cracks and fades. He can walk again.");
    var total = n + 2 + this.rivals.length;
    this.turnIdx = (this.turnIdx + 1) % total;
    while (this.turnIdx >= n && !this.enemyAt(this.turnIdx)) this.turnIdx = (this.turnIdx + 1) % total;     // a boss who is down is skipped
    if (this.turnIdx >= n) this.resetCombos();
    this.drawStrip();
    this.refreshBars();
    if (this.turnIdx === n) return this.bossTurn();
    if (this.turnIdx === n + 1) return this.petTurn();
    if (this.turnIdx > n + 1) return this.rivalTurn(this.enemyAt(this.turnIdx));
    var h = this.heroes[this.turnIdx];
    h.guard = false;     // Peach's Blow Back lasts until his next turn
    if (this.bait === h) this.bait = null;     // ...and so does Manggon's Ragebait
    // LEK stays for one round: he goes home when it is First's turn again (even if First is down)
    if (this.summon && this.summon.owner === h) {
      this.shout(this.summon, "BYE LEK!", "#ffcf7a");
      this.dismissSummon();
      this.refreshBars();
    }
    if (!h.alive) return this.nextTurn();
    this.showArrow(h);
    if (h.scared) {
      h.scared = false;
      this.shout(h, "EEEEK!", "#b8a7e8");
      return this.endAction([h.name + " is still screaming about the frog. They lose their turn."]);
    }
    if (h.bored) {
      var why = h.bored;       // "book" = Supinij read aloud, "pk" = PK would not stop talking
      h.bored = false;
      this.shout(h, "ZZZ...", "#c3cad4");
      return this.endAction([h.name + (why === "book" ? " fell asleep during the textbook reading. They lose their turn."
        : why === "pk" ? " is still stuck listening to PK. They lose their turn."
        : why === "pitch" ? " is still thinking about the Partimer card. They lose their turn."
        : " fell asleep during Cha-em's answer. They lose their turn.")]);
    }
    if (h.rage > 0) return this.rageTurn(h);
    // Meily's Rainbow Love Mode: against a girl she heals everyone and is not to be disturbed.
    if (h.id === "meily") {
      if (h.inLove > 0) { h.inLove--; if (h.inLove === 0) h.loveWait = this.rule("loveRest", D.battle.loveRest); }
      else if (h.loveWait > 0) h.loveWait--;
      if (this.def.girl && h.inLove === 0 && !h.loveWait) return this.loveMode(h);
    }
    // Peach's weakness: Yaya walks past and he forgets what he was doing.
    if (h.id === "peach" && Math.random() < this.rule("yayaChance", D.yayaChance)) {
      this.shout(h, "YAYA!", "#ff9bd5");
      return this.endAction([
        "Yaya walks past the door.",
        "Peach freezes, fixes his hair and tries to look cool. He loses his turn.",
        "Yaya does not notice. (Again.)"
      ]);
    }
    this.startHeroTurn(h);
  }

  loveMode(h) {
    var self = this;
    var warm = this.healAmount(3);
    var lines = [
      "Meily spots the girl across the room and her whole face lights up.",
      "RAINBOW LOVE MODE! Everyone feels warm and recovers " + warm + " HP.",
      "Meily: 'I'M IN LOVE, DON'T DISTURB NOW!'"
    ];
    h.inLove = this.rule("loveTurns", D.battle.loveTurns);
    SND.sfx("love");
    VOICE.say("meily", "lovemode");
    this.shout(h, "IN LOVE!", "#ff6fa8");
    this.livingHeroes().forEach(function (x) { self.heal(x, warm); });
    this.refreshBars();
    this.say(lines, function () { self.startHeroTurn(h); });
  }

  endAction(lines) {
    var self = this;
    lines = lines.concat(this.notes);
    this.notes = [];
    this.endTurn();
    if (this.arrowFor && this.arrowFor.alive === false) this.hideArrow();
    this.refreshBars();
    this.drawStrip();
    this.say(lines, function () { self.nextTurn(); });
  }

  addBill(label, amt) { this.billItems.push({ label: label, amount: amt * this.rule("billMult", 1) }); }

  itemName() { return D.brokenItem.replace(/\s*\(placeholder\)/i, ""); }

  // Damage to Nette or Cha-em. Homework weighs the attacker down (-40%); their weakness is talking (+50%).
  dmgEnemy(e, n, opt) {
    opt = opt || {};
    if (!e.alive) return;
    var base = n;
    var a = this.actor;
    if (a && a.hw > 0) {
      n = Math.max(1, Math.round(n * 0.6));
      this.notes.push(a.name + " is slowed by HOMEWORK: " + (n - base) + " damage.");
    }
    if (a && a.sword > 0) {
      var sharp = Math.round(n * D.battle.forgeBonus);
      n += sharp;
      this.notes.push("Keano's SWORD: +" + sharp + " damage.");
    }
    if (a && a.dmgUp) {
      var more = Math.max(1, Math.round(n * a.dmgUp));
      n += more;
      this.notes.push((a.gearName || "History Ruler") + ": +" + more + " damage.");
    }
    n = this.boostHit(a, e, n, opt);      // combo and comeback (battle-extra.js)
    // opt.rolled = the skill has already rolled its own critical (Cheap Shot)
    if (a && a.axe > 0 && !opt.rolled && Math.random() < D.battle.forgeBonus) {
      this.notes.push("Keano's AXE lands a CRITICAL! +" + n + " damage.");
      n *= 2;
      opt.crit = true;
    }
    if (e.lecture > 0 && !opt.blast) {      // the last stand's burst takes no bonuses, so it never knocks out
      var extra = Math.round(n * 0.5);
      n += extra;
      opt.crit = true;
      this.notes.push(e.name + " is too busy talking to defend! +" + extra + " bonus damage.");
    }
    if (e.exposed > 0 && !opt.blast) {
      var open = Math.round(n * D.battle.exposedBonus);
      n += open;
      this.notes.push(e.name + " has no guard (No Sleep Power): +" + open + " damage.");
    }
    if (a && a.maxFury) this.addFury(a, n * D.battle.furyDealt);      // Manggon: damage dealt fills his RAGE bar
    if (TEST.on && TEST.oneHit) n = Math.max(n, e.maxHp);      // TEST MODE: one hit kills
    e.hp = Math.max(0, e.hp - n);
    if (e.foe && e.hp <= 0) this.rivalLeaves(e);
    else if (e === this.pet && e.hp <= 0) this.petLeaves();
    else if (e.hp > 0) VOICE.hurt(e.id);
    this.fxHit(e.unit, n, opt);
    if (e === this.boss && e.hp <= 0 && !this.cleared()) this.bossDown();
  }

  // A close attack. It hits harder if a second friend is also next to the enemy.
  melee(h, e, dmg, opt) {
    var helper = this.livingHeroes().find(function (x) { return x !== h && GRID.dist(x, e) === 1; });
    if (!helper && this.summon && GRID.dist(this.summon, e) === 1) helper = this.summon;   // LEK flanks too
    if (helper) {
      var extra = Math.round(dmg * D.battle.flankBonus);
      dmg += extra;
      this.shout(e, "FLANK!", "#7fdbff");
      this.notes.push("FLANK! " + helper.name + " has the other side. +" + extra + " damage.");
    }
    this.fxLunge(h.unit, e.unit);
    this.dmgEnemy(e, dmg, opt);
    return dmg;
  }

  petLeaves() {
    var p = this.pet;
    var u = p.unit;
    p.alive = false;
    u.gone = true;
    VOICE.say("chaem", "down");
    u.bar.g.setVisible(false);
    this.setTags(u, []);
    this.tweens.add({ targets: [u.img, u.shadow], alpha: 0, delay: 350, duration: 500 });
    this.notes.push("Cha-em: 'I am telling the principal!' She marches out of the lab.");
  }

  // ownSide = the damage does not come from an enemy (the dog shocker), so Blow Back ignores it
  hurt(h, dmg, lines, ownSide) {
    var u = h.unit;
    if (!h.alive) return;
    if (TEST.on && TEST.god && dmg > 0 && this.isHero(h)) {      // TEST MODE: god mode
      this.shout(h, "GOD MODE", "#ffd866");
      return;
    }
    if (h.inLove > 0 && dmg > 0) {
      this.shout(h, "DON'T DISTURB", "#ff6fa8");
      lines.push(h.name + " is in her own world. Nothing can reach her!");
      return;
    }
    if (h.dodge && dmg > 0) {
      h.dodge = false;
      this.shout(h, "DODGE!", "#7fdbff");
      this.fxHop(u);
      lines.push(h.name + " springs out of the way! No damage.");
      return;
    }
    // Manggon's BODYGUARD: a hit on a friend in the 3x3 around him lands on him instead
    var guard = dmg > 0 && !ownSide ? this.bodyguardFor(h) : null;
    if (guard) {
      this.shout(guard, "GUARD!", "#dfe6ee");
      this.fxHop(guard.unit);
      lines.push("Manggon steps in and takes the hit for " + h.name + "!");
      this.hurt(guard, dmg, lines);
      return;
    }
    if (h.shield > 0 && dmg > 0) {
      var blocked = Math.round(dmg * D.battle.forgeBonus);
      if (blocked > 0) {
        dmg -= blocked;
        lines.push("Keano's SHIELD blocks " + blocked + " of it for " + h.name + ".");
      }
    }
    if (h.gold > 0 && dmg > 0) {        // Manggon's Golden Body
      var less = Math.round(dmg * D.battle.goldReduce);
      if (less > 0) {
        dmg -= less;
        this.shout(h, "CLANG!", "#ffd866");
        lines.push("Golden Body: " + h.name + " takes " + less + " less.");
      }
    }
    if (h.armor && dmg > 0 && !ownSide) {
      var off = Math.round(dmg * h.armor);
      if (off > 0) {
        dmg -= off;
        lines.push("Boss Shades: " + h.name + " takes " + off + " less.");
      }
    }
    if (this.comeback && dmg > 0 && !ownSide) dmg = Math.max(1, Math.round(dmg * D.battle.comebackFoe));
    // Peach's Blow Back: he soaks up part of an enemy hit and returns it
    var n = this.heroes.length;
    var foe = this.turnIdx >= n ? this.enemyAt(this.turnIdx) : null;
    if (h.guard && dmg > 0 && foe && !ownSide) {
      var back = Math.max(1, Math.round(dmg * D.battle.blowBack));
      dmg -= back;
      this.shout(h, "BLOW BACK!", "#7fffd4");
      this.fxWind(u, foe.unit);
      lines.push("Peach absorbs " + back + " of it and blows it back at " + foe.name + "!");
      this.dmgEnemy(foe, back);
    }
    var saved = !ownSide && this.canLastStand(h, dmg);       // IMPOSSIBLE: the last friend standing keeps 1 HP
    if (saved) dmg = Math.max(0, h.hp - 1);
    h.hp -= dmg;
    if (h.maxFury && dmg > 0) this.addFury(h, dmg * D.battle.furyTaken);      // Manggon: damage taken fills his RAGE bar
    if (h.hp <= 0) {
      h.hp = 0;
      h.alive = false;
      h.rage = 0;
      h.fury = 0;
      h.gold = 0;
      h.mad = false;
      lines.push(h.name + " is knocked out!");
    }
    if (h.alive) VOICE.hurt(h.id);
    else VOICE.say(h.id, "down");
    this.fxHit(u, dmg);
    if (saved) this.lastStand(h, lines);
    // Auto is angry at everything: at half health he snaps (once per fight)
    if (h.id === "auto" && h.alive && !h.mad && !h.snapped && h.hp <= h.maxHp / 2) {
      h.mad = true;
      h.snapped = true;
      lines.push("Auto has had ENOUGH. His ears turn bright red: he is MAD!");
    }
  }

  // Manggon covers every friend in the 3x3 around him (corners count)
  bodyguardFor(h) {
    if (h.id === "manggon" || !this.isHero(h)) return null;
    var m = this.heroes.find(function (x) { return x.id === "manggon" && x.alive; });
    if (!m) return null;
    return Math.max(Math.abs(m.c - h.c), Math.abs(m.r - h.r)) <= D.battle.guardRange ? m : null;
  }

  // Manggon's RAGE bar
  addFury(h, n) {
    if (!h.maxFury || !h.alive || n <= 0) return;
    h.fury = Math.min(h.maxFury, h.fury + Math.max(1, Math.round(n)));
  }

  heal(t, n) {
    t.hp = Math.min(t.maxHp, t.hp + n);
    this.fxHeal(t.unit, n);
  }

  startRage(pk, why) {
    pk.rage = 3;
    this.addBill(this.st.broken, 10);
    this.fxRageStart();
    return why;
  }

  /* ---------- the dog shocker (Tesla tower) ---------- */
  // It stands until the fight ends (placing it again moves it). Once every round, just before
  // Nette's turn, it zaps EVERYONE in the 3x3 around it: enemies, friends and LEK alike.
  placeTower(c, r) {
    this.removeTower();
    var T = GRID.tile;
    var zone = this.add.graphics().setDepth(4);
    this.shockZone({ c: c, r: r }).forEach(function (sq) {
      var x = GRID.ox + sq.c * T, y = GRID.oy + sq.r * T;
      zone.fillStyle(0xfff27a, 0.2); zone.fillRect(x + 1, y + 1, T - 2, T - 2);
      zone.lineStyle(2, 0xe0b83a, 0.75); zone.strokeRect(x + 5, y + 5, T - 10, T - 10);
    });
    this.tweens.add({ targets: zone, alpha: 0.4, duration: 600, yoyo: true, repeat: -1 });
    var img = this.add.image(GRID.x(c), GRID.y(r), "tesla").setOrigin(0.5, 1).setScale(3).setDepth(20 + r * 10);
    this.tower = { c: c, r: r, img: img, zone: zone };
  }

  removeTower() {
    var t = this.tower;
    if (!t) return;
    this.tweens.killTweensOf(t.zone);
    t.zone.destroy();
    t.img.destroy();
    this.tower = null;
  }

  shockTick(lines) {
    var t = this.tower;
    if (!t) return;
    var self = this;
    var inside = function (x) { return self.inShockZone(x); };
    var foes = this.foes().filter(inside);
    var friends = this.livingHeroes().filter(inside);
    var dog = this.summon && inside(this.summon) ? this.summon : null;
    var all = foes.concat(friends);
    if (dog) all.push(dog);
    if (!all.length) return;
    var dmg = D.battle.shockDamage;
    var keep = this.actor;
    this.actor = null;
    var x0 = t.img.x, y0 = t.img.y - t.img.displayHeight + 6;
    all.forEach(function (x) { self.fxBolt(x0, y0, x.unit.x, x.unit.y - x.unit.h / 2); });
    lines.push("DOG SHOCKER! BZZT! It zaps " + all.map(function (x) { return x.name; }).join(", ") + ": " + dmg + " damage each.");
    foes.forEach(function (e) { self.dmgEnemy(e, dmg); });
    friends.forEach(function (h) { self.hurt(h, dmg, lines, true); });
    if (dog) this.hurtSummon(dmg, lines);
    this.actor = keep;
  }

  /* ================= the friends' skills ================= */
  // t = { c, r, who } : the square that was picked and who stands on it
  useSkill(h, s, t) {
    if (s.item) return this.useItem(h, s, t);
    var lines = [];
    var u = h.unit;
    var e = t.who && !this.isHero(t.who) ? t.who : null;
    var pow = h.rage > 0 ? 2 : 1;
    this.mode = "none";
    this.clearMenu();
    this.overlay.clear();
    this.drawCursor();
    if (s.uses && !(TEST.on && TEST.infinite)) s.left--;      // TEST MODE: unlimited uses
    if (s.cost && !(TEST.on && TEST.infinite)) h.fury -= s.cost;      // Manggon pays in RAGE
    this.actor = h;
    VOICE.say(h.id, s.id);

    if (s.id === "attack") {
      var dmg = (h.atk + rnd(0, 3)) * pow;
      if (h.id === "duke") dmg = Math.min(D.battle.handMax, dmg);       // Hand Training stops at 32
      lines.push(h.name + " attacks " + e.name + "! " + dmg + " damage.");
      this.melee(h, e, dmg);

    } else if (s.id === "chatterbox") {
      this.shout(e, "BLAH BLAH BLAH", "#ffffff");
      lines.push("PK says one word about science. Just one.");
      this.startTalk(e, lines, 2);

    } else if (s.id === "throw") {
      var td = 22 + rnd(0, 4);
      this.fxProj(u, e.unit, "desk", 3, true);
      this.addBill("Desk (thrown)", 8);
      lines.push("PK grabs a desk and hurls it at " + e.name + "!");
      lines.push(td + " damage! The desk is in pieces.");
      this.dmgEnemy(e, td);

    } else if (s.id === "rage") {
      this.startRage(h);
      lines.push("'" + D.heroes.pk.catchphrase + "'  PK's eyes go red.");
      lines.push("SCIENCE TEST MELTDOWN! For 3 turns PK charges on his own!");

    } else if (s.id === "cheapshot") {
      var crit = h.focus || Math.random() < 0.35 + (h.axe > 0 ? D.battle.forgeBonus : 0);
      h.focus = false;
      var cd = (h.atk + rnd(0, 3)) * (crit ? 2 : 1);
      lines.push(crit ? "Peach slips behind " + e.name + "... CRITICAL! " + cd + " damage."
                      : "Peach stabs from the side. " + cd + " damage.");
      this.melee(h, e, cd, { crit: crit, rolled: true });

    } else if (s.id === "trashtalk") {
      e.weak = 2;
      this.shout(h, "TRASH TALK", "#ffd866");
      lines.push("Peach: 'Is that all you've got? My tea has more backbone than you.'");
      lines.push("6 damage. " + e.name + " is so annoyed: " + (this.diff.weakCut ? "a bit less" : "half") + " damage for 2 turns.");
      this.dmgEnemy(e, 6);
      if (e.alive && e.lecture === 0) this.startTalk(e, lines, 1, true);
      var auto = this.heroes.find(function (x) { return x.id === "auto" && x.alive && !x.mad; });
      if (auto && Math.random() < 0.33) {
        auto.mad = true;
        lines.push("Peach: 'Nice ears, Auto.'  (Peach, why?)");
        lines.push("Auto's ears turn bright red. He is MAD!");
      }

    } else if (s.id === "tesla") {
      var moved = !!this.tower;
      this.placeTower(t.c, t.r);
      lines.push(moved ? "Peach drags his Tesla tower to a new spot. BZZ." : "Peach sets up his Tesla tower. The DOG SHOCKER.");
      lines.push("Every round it zaps EVERYONE in the 3x3 around it. Friends, stay out! Peach starts laughing.");

    } else if (s.id === "tea") {
      h.focus = true;
      this.heal(h, this.healAmount(10));
      lines.push("Peach sips his jasmine tea. Calm. Focused.");
      lines.push("Peach recovers HP. His next Cheap Shot will be a critical hit.");

    } else if (s.id === "nosleep") {
      e.exposed = 2;
      this.shout(h, "NO SLEEP!", "#d6a2ff");
      lines.push("Peach was up all night playing Clash Royale. His dead-eyed stare is terrifying.");
      lines.push(e.name + " drops all guard: +30% damage taken for 2 turns.");

    } else if (s.id === "blowback") {
      h.guard = true;
      this.shout(h, "BRING IT!", "#7fffd4");
      lines.push("Peach: 'Go on. Hit me. I dare you.'");
      lines.push("Until his next turn he absorbs 45% of every hit and blows it back.");

    } else if (s.id === "plug") {
      var pd = (h.atk + rnd(5, 8)) * pow;
      this.fxProj(u, e.unit, "plug", 3, false);
      this.fxBolt(u.x, u.y - u.h / 2, e.unit.x, e.unit.y - e.unit.h / 2);
      lines.push("Auto jabs " + e.name + " with his plug. ZZZAP! " + pd + " electric damage.");
      this.dmgEnemy(e, pd);

    } else if (s.id === "gust") {
      var gd = Math.round((12 + rnd(0, 3)) * (h.mad ? D.battle.gustMad : 1));
      var wasMad = h.mad;
      h.mad = false;
      this.fxWind(u, e.unit);
      var nc = e.c + Math.sign(e.c - h.c), nr = e.r + Math.sign(e.r - h.r);
      var free = GRID.inside(nc, nr) && !GRID.isWall(nc, nr) && !this.unitAt(nc, nr) && !this.towerAt(nc, nr);
      lines.push(wasMad ? "Auto's ears blast a HUGE gust of wind! " + gd + " damage."
                        : "A gust of wind blows out of Auto's ear! " + gd + " damage.");
      if (free) {
        this.placeUnit(e, nc, nr);
        lines.push(e.name + " is blown back one square.");
      } else {
        gd += 3;
        this.cameras.main.shake(this.dur(200), 0.008);
        lines.push("Nowhere to go! " + e.name + " is slammed into it. +3 damage.");
      }
      this.dmgEnemy(e, gd, { crit: wasMad });
      if (wasMad) lines.push("Auto calms down a little. Just a little.");

    } else if (s.id === "ragebait") {
      this.bait = h;
      this.cameras.main.shake(this.dur(160), 0.004);
      this.shout(h, "COME AT ME!", "#ffb066");
      lines.push("Manggon looks the enemy in the eye and says: 'Is that all you've got?'");
      lines.push(this.diff.dogResist && !this.dummy
        ? "It works! The main attack goes for Manggon. Extra attacks and exams still hit the gang."
        : "It works! Until his next turn the enemy can only aim at Manggon. Area attacks still hit everyone.");

    } else if (s.id === "golden") {
      h.gold = D.battle.goldTurns;
      this.cameras.main.shake(this.dur(220), 0.006);
      this.shout(h, "GOLDEN BODY!", "#ffd866");
      lines.push("Manggon's skin turns solid GOLD. His eyes glow emerald and a golden aura bursts out of him.");
      lines.push("For 3 turns he takes half damage from everything. But he is far too heavy to walk.");

    } else if (s.id === "push") {
      var pushDmg = h.atk + D.battle.pushBonus + rnd(0, 2);
      var pushC = e.c + Math.sign(e.c - h.c), pushR = e.r + Math.sign(e.r - h.r);
      var pushFree = GRID.inside(pushC, pushR) && !GRID.isWall(pushC, pushR) && !this.unitAt(pushC, pushR) && !this.towerAt(pushC, pushR);
      this.fxLunge(u, e.unit);
      lines.push("Manggon leans in with his whole body and PUSHES " + e.name + ". " + pushDmg + " damage.");
      if (pushFree) {
        this.placeUnit(e, pushC, pushR);
        lines.push(e.name + " slides back one square.");
      } else {
        pushDmg += 3;
        this.cameras.main.shake(this.dur(200), 0.008);
        lines.push("Nowhere to go! " + e.name + " is squashed against it. +3 damage.");
      }
      this.dmgEnemy(e, pushDmg);

    } else if (s.id === "spring") {
      var spot = this.landingFor(h, e);
      var x0 = u.x, y0 = u.y;
      h.dodge = true;
      this.placeUnit(h, spot.c, spot.r);
      this.fxLeap(u, x0, y0);
      lines.push("Auto bounces up and down like a spring, then lands on " + e.name + ". 16 damage.");
      lines.push("He will dodge the next hit.");
      this.dmgEnemy(e, 16);

    } else if (s.id === "loud") {
      var near = this.candidates(h, s).map(function (x) { return x.who; });
      this.cameras.main.shake(this.dur(350), 0.01);
      lines.push("Meily: 'EXCUSE ME?!'  She shouts so loudly the whole room shakes.");
      near.forEach(function (x) {
        var ld = 10 + rnd(0, 2);
        this.shout(x, "EXCUSE ME?!", "#ff9bd5");
        if (this.wontFall(x)) {
          lines.push(ld + " damage. " + x.name + " is ready for it this time and does not freeze.");
        } else {
          x.skip = true;
          lines.push(ld + " damage. " + x.name + " is too shocked to act next turn!");
        }
        this.dmgEnemy(x, ld);
      }, this);

    } else if (s.id === "fixit") {
      var ft = t.who;
      var fix = this.healAmount(15);
      this.heal(ft, fix);
      lines.push("Meily: 'I can fix that!'  She gets to work, very loudly.");
      lines.push(ft.name + " recovers " + fix + " HP.");
      var pk0 = this.pkHero();
      if (pk0.alive && pk0.rage > 0) { pk0.rage = 0; lines.push("PK's rage melts away. He is calm again."); }
      this.heroes.forEach(function (x) { if (x.mad) { x.mad = false; lines.push(x.name + " calms down. Mostly."); } });
      if (this.billItems.length) {
        var bi = 0;
        this.billItems.forEach(function (it, i) { if (it.amount > this.billItems[bi].amount) bi = i; }, this);
        var gone = this.billItems.splice(bi, 1)[0];
        lines.push("Meily repairs: " + gone.label + ". " + gone.amount + " gold off the repair bill!");
      } else {
        lines.push("Nothing is broken yet, so the repair bill stays empty. (She will remember that.)");
      }

    } else if (s.id === "cheesecake") {
      var ct = t.who;
      if (ct !== h) this.fxProj(u, ct.unit, "cake", 3, false);
      var slice = this.healAmount(12);
      this.heal(ct, slice);
      lines.push("Meily hands out strawberry cheesecake. 'Eat. EAT.'");
      lines.push(ct.name + " recovers " + slice + " HP.");

    } else if (s.id === "makeup") {
      e.chem = D.battle.chemTurns;      // throwing again starts the count over, it does not stack
      this.fxProj(u, e.unit, "makeup", 3, true);
      this.fxPowder(e.unit, 320);
      this.shout(e, "CHEMICAL!", "#d6a2ff");
      lines.push("Khaohom throws her whole makeup set at " + e.name + "!");
      lines.push("CHEMICAL! " + e.name + " will take " + D.battle.chemDamage + " damage on each of the next " + D.battle.chemTurns + " turns.");

    } else if (s.id === "revive") {
      this.revive(h, t.who, lines);

    } else if (s.id === "purify") {
      this.purify(h, lines);

    } else if (s.id === "penstab") {
      var pn = (h.atk + rnd(1, 4)) * pow;
      this.fxProj(u, e.unit, "pen", 3, false, true);
      this.shout(h, "SO FANCY!", "#ffd866");
      lines.push("Keano stabs " + e.name + " with his very fancy luxury pen. " + pn + " damage.");
      this.melee(h, e, pn);

    } else if (s.id === "pcx") {
      return this.pcxAttack(h, e, lines, pow);

    } else if (s.id === "pingpong") {
      return this.pingPong(h, e, lines);

    } else if (s.id === "penthrow") {
      var tn = (h.atk + rnd(D.battle.penDamage, D.battle.penDamage + 4)) * pow;
      this.fxProj(u, e.unit, "pen", 3, true);
      this.shout(h, "PEN FLY!", "#ffd866");
      lines.push("Keano throws his very fancy luxury pen at " + e.name + ". " + tn + " damage!");
      lines.push("The pen lands on the floor. Keano has to walk onto it to pick it up.");
      this.dmgEnemy(e, tn);
      this.dropPen(e, h);

    } else if (s.id === "handtrain") {
      this.handTrain(h, lines);

    } else if (s.id === "forge") {
      this.forge(h, lines);

    } else if (s.id === "recharge") {
      this.recharge(h, lines);

    } else if (s.id === "girlcombo") {
      var gp = this.girlPartner(h);
      var gd2 = h.atk + gp.atk + 8 + rnd(0, 4);
      this.fxLunge(gp.unit, e.unit);
      var pose = this.healAmount(5);
      this.heal(h, pose);
      this.heal(gp, pose);
      lines.push(h.name + " and " + gp.name + " strike a pose together. GIRL SQUAD COMBO!");
      lines.push(gd2 + " damage! " + h.name + " and " + gp.name + " recover " + pose + " HP each.");
      this.melee(h, e, gd2, { crit: true });

    } else if (s.id === "reio") {
      var rd = 7 + rnd(0, 3);
      this.fxProj(u, e.unit, "star", 3, true);
      e.weak = 2;
      e.stuck = 1;
      this.shout(e, "STUCK!", "#9ec5ff");
      var slime = this.healAmount(8);
      this.heal(h, slime);
      lines.push("Duke raises his blessed Reio Left Arm. A glowing blob of sticky slime flies out!");
      lines.push(rd + " damage. " + e.name + " is stuck to the floor and deals " + (this.diff.weakCut ? "a bit less" : "half") + " damage for 2 turns.");
      lines.push("The slime's life power heals Duke for " + slime + " HP.");
      this.dmgEnemy(e, rd);

    } else if (s.id === "eargrab") {
      var au = this.heroes.find(function (x) { return x.id === "auto"; });
      var ed = 18 + rnd(0, 4);
      this.fxLunge(u, e.unit);
      this.fxProj(au.unit, e.unit, "auto", 2, true);
      lines.push("Duke's huge right arm grabs Auto by the ear and swings him like a club!");
      lines.push(ed + " damage to " + e.name + ".");
      this.dmgEnemy(e, ed, { crit: true });
      this.hurt(au, 4, lines);
      if (au.alive) {
        au.mad = true;
        lines.push("Auto: 'DO NOT TOUCH MY EAR!'  He is MAD now.");
      }

    } else if (s.id === "shoe") {
      var sd = 16 + rnd(0, 4);
      this.fxLunge(u, e.unit);
      this.shout(e, "STINKY SHOE!", "#a8d65c");
      this.addBill("Rotten shoe (the smell)", 6);
      lines.push("Duke opens his shop bag: weed shoes, rotten shoes, and one bad idea. He throws the rottenest.");
      lines.push(sd + " damage! The whole room smells now.");
      this.dmgEnemy(e, sd);

    } else if (s.id === "ragequit") {
      h.mad = false;
      var self = this;
      var blown = this.candidates(h, s).map(function (x) { return x.who; });
      var close = this.livingHeroes().filter(function (x) { return GRID.dist(h, x) <= s.max; });
      this.cameras.main.flash(this.dur(300), 255, 255, 255);
      this.cameras.main.shake(this.dur(600), 0.02);
      this.addBill("Everything (Auto blew it up)", 20);
      lines.push("Someone touched Auto's ear while he was gaming...");
      lines.push("RAGE QUIT! Everything around him explodes!");
      blown.forEach(function (x) {
        var qd = 34 + rnd(0, 5);
        self.fxBoom(x.unit.x, x.unit.y - 28);
        lines.push(qd + " damage to " + x.name + ".");
        self.dmgEnemy(x, qd, { crit: true });
      });
      lines.push("Anyone standing close takes 5 damage too.");
      close.forEach(function (x) { self.fxBoom(x.unit.x, x.unit.y - 28); self.hurt(x, 5, lines); });

    } else if (s.id === "calllek") {
      this.callLek(h, lines);

    } else if (s.id === "calldrago") {
      this.callDrago(h, e, lines);

    } else if (s.id === "oobamp") {
      var od = 24 + rnd(0, 4);
      this.cameras.main.flash(this.dur(300), 255, 220, 120);
      this.cameras.main.shake(this.dur(500), 0.016);
      this.shout(h, "OOB AMP OOB!", "#ffd866");
      this.fxLunge(u, e.unit);
      this.fxBoom(e.unit.x, e.unit.y - 28);
      lines.push("First takes a very deep breath. The whole room goes quiet...");
      lines.push("'OOB! AMP! OOB!!'  " + od + " damage to " + e.name + "!");
      this.dmgEnemy(e, od, { crit: true });
    }

    if (h.hw > 0) h.hw--;
    this.actor = null;
    this.endAction(lines);
  }

  /* ================= Keano ================= */
  // Building Potential: one random weapon, and its bonus for the whole team.
  forge(h, lines) {
    var self = this;
    var kind = this.forceForge || ["sword", "axe", "shield"][rnd(0, 2)];   // forceForge: used for testing
    var pct = Math.round(D.battle.forgeBonus * 100);
    var turns = D.battle.forgeTurns;
    SND.sfx("clank");
    this.cameras.main.shake(this.dur(250), 0.006);
    this.shout(h, kind.toUpperCase() + "!", "#ffd866");
    this.livingHeroes().forEach(function (x) {
      x[kind] = turns + (x === h ? 1 : 0);     // his own turn is ending right now
      var im = self.add.image(x.unit.x, x.unit.y - x.unit.h + 6, kind).setScale(3).setDepth(305);
      self.tweens.add({ targets: im, y: im.y - 26, alpha: 0, duration: self.dur(1100), ease: "Quad.easeIn", onComplete: function () { im.destroy(); } });
    });
    lines.push("CLANG! CLANG! Keano is building potential...");
    if (kind === "sword") lines.push("He forged a SWORD! The team deals +" + pct + "% damage for " + turns + " turns.");
    else if (kind === "axe") lines.push("He forged an AXE! The team has +" + pct + "% critical chance for " + turns + " turns.");
    else lines.push("He forged a BIG SHIELD! The team has +" + pct + "% defense for " + turns + " turns.");
  }

  // KKK Recharge: every other friend gets one use of one random spent skill back.
  recharge(h, lines) {
    var self = this;
    SND.sfx("save");
    this.shout(h, "GAME LESSON!", "#7fffd4");
    lines.push("Keano sits the team down: 'No, no. Press THIS button.' The lesson is a success.");
    this.spentFriends(h).forEach(function (x) {
      var spent = x.skills.filter(isSpent);
      var back = spent[rnd(0, spent.length - 1)];
      back.left++;
      UI.float(self, x.unit.x, x.unit.y - x.unit.h - 8, "+1", "#7fffd4", 14);
      lines.push(x.name + " gets 1 " + back.name + " back.");
    });
  }

  /* ================= Khaohom ================= */
  reviveHp(x) { return Math.max(1, Math.round(x.maxHp * this.rule("reviveShare", D.battle.reviveShare))); }

  // First Aid: a knocked-out friend gets up with part of their HP and a clean slate.
  revive(h, x, lines) {
    var self = this;
    // somebody may be standing where they fell
    if (this.unitAt(x.c, x.r) || this.towerAt(x.c, x.r)) {
      var spot = GRID.all()
        .filter(function (t) { return !GRID.isWall(t.c, t.r) && !self.unitAt(t.c, t.r) && !self.towerAt(t.c, t.r); })
        .sort(function (a, b) { return GRID.dist(x, a) - GRID.dist(x, b); })[0];
      this.placeUnit(x, spot.c, spot.r);
    }
    var hp = this.reviveHp(x);
    Object.assign(x, {
      alive: true, hp: hp, rage: 0, mad: false, burn: 0, hw: 0, scared: false, bored: false, stuck: 0,
      dodge: false, focus: false, guard: false, inLove: 0, sword: 0, axe: 0, shield: 0
    });
    x.unit.img.setAlpha(1);
    this.fxHeal(x.unit, hp);
    var ghost = this.add.image(x.unit.x + 14, x.unit.y - 12, "ghost").setScale(3).setDepth(305);
    this.tweens.add({ targets: ghost, y: ghost.y - 56, alpha: 0, duration: this.dur(1300), ease: "Sine.easeIn", onComplete: function () { ghost.destroy(); } });
    this.shout(h, "GET UP!", "#d6a2ff");
    lines.push("Khaohom: 'Get up. Nobody said you could lie down.'");
    lines.push(x.name + " is back on their feet with " + hp + " HP!");
  }

  // The bad effects Purify can wash off. (Auto being MAD powers him up, so it stays.)
  badEffects(x) {
    return [["rage", " is calm again."], ["burn", " stops burning."], ["hw", "'s homework vanishes."], ["stuck", " pulls free of the slime."],
            ["scared", " is not scared anymore."], ["bored", " is wide awake again."]]
      .filter(function (k) { return !!x[k[0]]; });
  }

  sickFriends() {
    var self = this;
    return this.livingHeroes().filter(function (x) { return self.badEffects(x).length > 0; });
  }

  // Purify: one random friend who has something wrong loses all of it.
  purify(h, lines) {
    var sick = this.sickFriends();
    var x = sick[rnd(0, sick.length - 1)];
    SND.sfx("heal");
    this.shout(x, "PURIFY!", "#ffffff");
    this.fxPowder(x.unit, 0);
    lines.push("Khaohom waves a makeup wipe like a magic wand.");
    this.badEffects(x).forEach(function (k) {
      x[k[0]] = typeof x[k[0]] === "boolean" ? false : 0;
      lines.push(x.name + k[1]);
    });
  }

  // a puff of coloured powder around somebody, after a short wait
  fxPowder(u, wait) {
    this.time.delayedCall(this.dur(wait), function () {
      [0xd67fb5, 0x8e6ad8, 0x9ec5ff, 0xffd866, 0xd67fb5, 0x8e6ad8].forEach(function (color, i) {
        var puff = this.add.ellipse(u.x - 20 + i * 8, u.y - 18 - (i % 3) * 10, 16, 14, color, 0.85).setDepth(305);
        this.tweens.add({ targets: puff, y: puff.y - 28, scale: 1.8, alpha: 0, duration: this.dur(700), onComplete: function () { puff.destroy(); } });
      }, this);
    }, [], this);
  }

  // CHEMICAL hurts at the start of the enemy's own turn.
  chemTick(e, lines) {
    if (!(e.chem > 0)) return;
    e.chem--;
    var n = D.battle.chemDamage;
    this.fxPowder(e.unit, 0);
    lines.push("The CHEMICAL stings " + e.name + ". " + n + " damage.");
    this.dmgEnemy(e, n);
  }

  /* ================= First's pets ================= */
  // LEK appears on the free square nearest to Nette, bites a little, and draws all of her attacks.
  callLek(h, lines) {
    var self = this;
    var b = this.boss;
    var P = D.summons.lek;
    this.dismissSummon();
    var spot = GRID.all()
      .filter(function (t) { return !GRID.isWall(t.c, t.r) && !self.unitAt(t.c, t.r) && !self.towerAt(t.c, t.r); })
      .sort(function (x, y) { return GRID.dist(b, x) - GRID.dist(b, y) || GRID.dist(h, x) - GRID.dist(h, y); })[0];
    this.summon = { id: "lek", name: P.name, summon: true, owner: h, alive: true, hp: P.hp, maxHp: P.hp, c: spot.c, r: spot.r, walk: 0 };
    var u = this.makeUnit(this.summon, "lek", HERO_SCALE);
    u.img.setFlipX(b.c < spot.c);
    this.fxLeap(u, h.unit.x, h.unit.y);
    this.shout(h, "LEK OEI! MA NI!", "#ffd866");
    SND.sfx("bark");
    lines.push("First calls out in a thick southern accent: 'LEK OEI! MA NI TA!'");
    lines.push(this.diff.dogResist && !this.dummy ? "LEK runs in! He draws attacks, but others can still be hit and an exam still comes." : this.st.dogIn);
    if (GRID.dist(this.summon, b) === 1) {
      var bite = P.bite + rnd(0, 2);
      this.fxLunge(u, b.unit);
      lines.push(this.st.dogBite(bite));
      this.dmgEnemy(b, bite);
    }
  }

  // DRAGO gives everything to call down lightning: on the target, and across to every other enemy.
  callDrago(h, e, lines) {
    var P = D.summons.drago;
    var others = this.foes().filter(function (x) { return x !== e; });
    var d1 = P.bolt + rnd(0, 4);
    var d2 = P.arc + rnd(0, 3);
    this.shout(h, "DRAGO! BIN PAI!", "#fff27a");
    this.fxDrago(h.unit, e.unit, others.map(function (x) { return x.unit; }));
    lines.push("First: 'DRAGO! BIN PAI TA!'  His bird flies straight at " + e.name + "...");
    lines.push("DRAGO gives everything to build a lightning bolt. ZRAAAK!");
    lines.push(d1 + " damage to " + e.name + (others.length ? " and " + d2 + " to " + others.map(function (x) { return x.name; }).join(", ") : "") + "!");
    lines.push("DRAGO did not make it. First takes off his glasses for a moment.");
    this.dmgEnemy(e, d1, { crit: true });
    others.forEach(function (x) { this.dmgEnemy(x, d2); }, this);
  }

  hurtSummon(dmg, lines) {
    var s = this.summon;
    if (!s) return;
    s.hp = Math.max(0, s.hp - dmg);
    this.fxHit(s.unit, dmg);
    if (s.hp <= 0) {
      lines.push("LEK has had enough and runs home for dinner.");
      this.dismissSummon();
    }
  }

  dismissSummon() {
    var s = this.summon;
    if (!s) return;
    this.summon = null;
    var u = s.unit;
    u.gone = true;
    if (u.hitA) u.hitA.stop();
    if (u.hitX) u.hitX.stop();
    this.setTags(u, []);
    this.tweens.killTweensOf([u.bar.v, u.img]);
    u.bar.destroy();
    this.tweens.add({
      targets: [u.img, u.shadow], alpha: 0, duration: this.dur(450),
      onComplete: function () { u.img.destroy(); u.shadow.destroy(); }
    });
  }

  // Their weakness: they LOVE to talk. Get one started and she forgets to fight (and to defend).
  startTalk(e, lines, turns, quiet) {
    if (!e.alive) return;
    if (this.wontFall(e)) {
      lines.push(e.name + " is not falling for that again so soon.");
      return;
    }
    e.lecture = Math.max(e.lecture, turns);
    if (e.charge) {
      e.charge = false;
      this.clearExam();
      lines.push(this.st.examDropped);
    }
    this.shout(e, e.foe ? "BLAH BLAH BLAH" : "SHE'S TALKING!", "#ffd866");
    VOICE.say(e.id, "talk");
    if (e === this.pet) {
      lines.push(quiet ? "Cha-em: 'Actually, that is not correct...' and off she goes."
                       : "Cha-em knows everything, except when to stop. She starts a TWO-HOUR answer!");
    } else if (e.foe) {
      lines.push(quiet ? e.name + " has to answer that, and keeps answering."
                       : e.name + " cannot stop talking now: +50% damage while it lasts.");
    } else {
      lines.push(quiet ? this.st.lectureQuiet : this.st.lecture);
    }
  }

  // Meltdown: PK walks at the nearest target by himself. Sometimes it is a friend.
  rageTurn(h) {
    var self = this;
    var allies = this.livingHeroes().filter(function (x) { return x !== h; });
    var hitAlly = allies.length > 0 && Math.random() < this.rule("rageFF", 0.3);
    var pool = hitAlly ? allies : this.foes();
    var best = null;
    var reach = this.reachFor(h);
    pool.forEach(function (x) {
      reach.forEach(function (n) {
        var d = GRID.dist(n, x);
        var score = d === 1 ? n.d : 100 + d * 10 + n.d;
        if (!best || score < best.score) best = { x: x, node: n, score: score };
      });
    });
    this.mode = "none";
    this.showArrow(h);
    this.walkUnit(h, GRID.path(best.node), function () { self.rageHit(h, best.x, hitAlly); });
  }

  rageHit(h, x, hitAlly) {
    var lines = [];
    var base = (h.atk + rnd(0, 3)) * 2;
    this.actor = h;
    if (GRID.dist(h, x) !== 1) {
      lines.push("PK stomps closer, shouting. Nothing is in reach yet!");
    } else if (hitAlly) {
      var dmg = Math.round(base / 2);
      this.fxLunge(h.unit, x.unit);
      this.addBill(x.name + "'s " + this.itemName(), 10);
      lines.push("PK can't stop! He smashes " + x.name + "'s " + this.itemName() + "!");
      lines.push(x.name + " takes " + dmg + " damage. Someone will have to pay for that.");
      this.hurt(x, dmg, lines);
    } else {
      lines.push("PK RAGES at " + x.name + "! " + base + " damage!");
      this.melee(h, x, base, { crit: true });
    }
    h.rage--;
    if (h.hw > 0) h.hw--;
    this.actor = null;
    if (h.rage === 0) lines.push("PK finally calms down and looks at the mess...");
    this.endAction(lines);
  }

  /* ================= Teacher Nette ================= */
  // She is a weaker, M.3-level science teacher, but she has a few tricks:
  //   PHYSICS  - Law of Gravity (big single hit)
  //   CHEMICAL - Mystery Beaker (splashes a square and its neighbours, they BURN)
  //   BIOLOGY  - Frog Surprise (small hit, the victim SCREAMS and loses a turn)
  //   THE EXAM - she hands out a 12-page test and red squares appear. Next turn everyone standing on
  //              them is hit and gets HOMEWORK. Walk out, make her talk, or daze her.
  bossTurn() {
    var self = this;
    var lines = [];
    var b = this.boss;
    this.actor = null;
    if (this.dummy) {                 // TEST MODE training dummy: statuses run out, but it never attacks
      this.chemTick(b, lines);
      ["exposed", "stuck", "lecture", "weak"].forEach(function (k) { if (b[k] > 0) b[k]--; });
      b.skip = false;
      this.shockTick(lines);
      return this.nextTurn();
    }
    this.showArrow(b);
    this.chemTick(b, lines);
    if (b.hp <= 0) return this.endAction(lines);
    if (b.exposed > 0) b.exposed--;
    var weak = b.weak > 0;
    if (this.diff.hell && weak) b.weak--;      // IMPOSSIBLE: wears off even while she is not attacking

    // on higher difficulty she calls Cha-em at once; otherwise only when she is losing
    if (this.st.hasPet && !this.pet && (this.level().petAtOnce || b.hp <= b.maxHp / 2)) this.callPet(lines);

    // chemical burns tick first
    this.livingHeroes().forEach(function (h) {
      if (h.burn > 0) {
        h.burn--;
        var burn = self.rule("burnDmg", 3);
        lines.push(h.name + " is still burning from the chemicals. " + burn + " damage.");
        self.hurt(h, burn, lines);
      }
    });
    if (!this.livingHeroes().length) return this.endAction(lines);

    // Peach's dog shocker ticks once a round, here
    this.shockTick(lines);
    if (b.hp <= 0 || !this.livingHeroes().length) return this.endAction(lines);

    var steps = b.walk;
    if (b.stuck > 0) { b.stuck--; steps = 0; }

    // she is mid-lecture: no attack, just talking (and taking extra damage)
    if (b.lecture > 0) {
      b.lecture--;
      if (b.lecture === 0) b.calm = this.rule("alertTurns", D.battle.alertTurns);
      b.charge = false;
      this.clearExam();
      var r = this.def.rambles;
      lines.push(r[b.rambleI % r.length]);
      b.rambleI++;
      lines.push(b.lecture > 0 ? "She keeps going. Nobody dares to interrupt." : this.st.afterTalk);
      return this.endAction(lines);
    }

    // dazed (Loud Voice)
    if (b.skip) {
      b.skip = false;
      b.calm = this.rule("alertTurns", D.battle.alertTurns);
      if (b.charge) { b.charge = false; this.clearExam(); lines.push(this.st.dazedExam); }
      else lines.push(this.st.dazed);
      return this.endAction(lines);
    }

    if (b.calm > 0) b.calm--;

    var mult = this.level().power * (weak ? this.rule("weakCut", 0.5) : 1);
    if (!this.diff.hell && b.weak > 0) b.weak--;

    // First's dog is out: she forgets everything else, even the exam (not on IMPOSSIBLE)
    if (this.summon && !(this.diff.dogResist && b.charge)) {
      if (b.charge) {
        b.charge = false;
        this.clearExam();
        lines.push(this.st.dogExam);
      }
      var near = this.reachFor(b, steps).reduce(function (best, n) {
        var score = GRID.dist(n, self.summon) * 10 + n.d;
        return !best || score < best.score ? { node: n, score: score } : best;
      }, null);
      return this.walkUnit(b, GRID.path(near.node), function () {
        if (b.hp > 0 && self.summon) self.attackDog(lines, mult);
        if (self.diff.dogResist) self.extraAttacks(lines, mult);
        self.endAction(lines);
      });
    }

    // at half health she gets serious
    if (!b.phase2 && b.hp <= b.maxHp / 2) {
      b.phase2 = true;
      SND.music("boss");
      SND.sfx("alarm");
      this.cameras.main.shake(this.dur(400), 0.01);
      this.shout(b, this.st.seriousShout, "#ff8a80");
      this.st.serious.forEach(function (l) { lines.push(l); });
      this.startExam();
      if (this.diff.noFreeTurns) this.extraAttacks(lines, mult);
      return this.endAction(lines);
    }

    if (b.charge) {
      this.releaseExam(lines, mult);
      this.extraAttacks(lines, mult);
      return this.endAction(lines);
    }

    var plan = this[this.st.plan](steps);
    this.walkUnit(b, GRID.path(plan.node), function () {
      if (b.hp > 0) {
        self[self.st.act](plan, lines, mult);
        if (plan.move !== "exam" || self.diff.noFreeTurns) self.extraAttacks(lines, mult);
      }
      self.endAction(lines);
    });
  }

  // A big gang gives her plenty to complain about: one more attack, or two against a full gang.
  extraAttacks(lines, mult) {
    // helpers on her side take the place of her extra attacks
    var helpers = this.diff.fullExtra ? this.rivals.filter(function (r) { return r.alive; }).length : this.rivals.length;
    var n = Math.max(0, this.level().extraAttacks - helpers);
    for (var i = 0; i < n && this.boss.hp > 0; i++) this.secondAttack(lines, mult);
  }

  // Every attack goes on LEK (against a big gang she gets two).
  attackDog(lines, mult) {
    var b = this.boss;
    var dmg = Math.round((11 + rnd(0, 3)) * mult);
    this.fxLunge(b.unit, this.summon.unit);
    this.shout(b, "A DOG?!", "#ff8a80");
    SND.sfx("bark");
    lines.push(this.st.dogHit(dmg));
    this.hurtSummon(dmg, lines);
    if (this.summon && this.level().extraAttacks > 0) {
      var more = Math.round((6 + rnd(0, 2)) * mult);
      lines.push(this.st.dogAgain(more));
      this.hurtSummon(more, lines);
    }
  }

  secondAttack(lines, mult) {
    var b = this.boss;
    var range = this.rule("extraRange", 6);
    var pool = this.livingHeroes().filter(function (h) { return !(h.inLove > 0) && GRID.dist(b, h) <= range; });
    if (!pool.length) return;
    var t = this.pickTarget(pool, this.diff.dogResist);
    var dmg = Math.round((6 + rnd(0, 2)) * mult);
    this.shout(t, "AND YOU!", "#ffb38a");
    lines.push(this.st.second(t.name, dmg));
    this.hurt(t, dmg, lines);
  }

  // Pick an attack that can actually reach somebody, and a square to use it from.
  planNette(steps) {
    var b = this.boss;
    var heroes = this.livingHeroes();
    var pool = heroes.filter(function (h) { return !(h.inLove > 0); });   // nobody disturbs Meily
    if (!pool.length) pool = heroes;
    pool = this.baitPool(pool);                  // Manggon's Ragebait
    var reach = this.reachFor(b, steps);
    var far = { physics: 3, chem: 4, bio: 3, quiz: 6 };    // the others work from anywhere
    var inReach = function (move) {
      return pool.filter(function (h) { return reach.some(function (n) { return GRID.dist(n, h) <= far[move]; }); });
    };
    var noRemark = this.diff.noRemark || !!(this.bait && this.bait.alive);     // her remarks are for Auto and PK only
    var moves = [
      ["physics", 3], ["chem", 3], ["bio", 2], ["quiz", 3], ["homework", 2], ["remark", 2],
      ["exam", b.phase2 ? 5 : 3]
    ].filter(function (m) { return m[0] !== b.last && !(noRemark && m[0] === "remark") && (!far[m[0]] || inReach(m[0]).length); });
    var move = weighted(moves);
    if (b.force) { move = b.force; b.force = null; }   // used for testing
    if (far[move] && !inReach(move).length) move = "homework";
    b.last = move;

    var target = far[move] ? this.pickTarget(inReach(move)) : null;
    var radius = this.rule("examRadius", D.battle.examRadius);
    var score = function (n) {
      if (move === "exam") return heroes.filter(function (h) { return GRID.dist(n, h) <= radius; }).length * 10 - n.d;
      var nearest = Math.min.apply(null, heroes.map(function (h) { return GRID.dist(n, h); }));
      return -Math.abs(nearest - 2) * 10 - n.d;      // she likes to stand two squares away
    };
    var spots = reach.filter(function (n) { return !target || GRID.dist(n, target) <= far[move]; });
    var node = spots.reduce(function (best, n) { return !best || score(n) > score(best) ? n : best; }, null) || reach[0];
    return { move: move, target: target, node: node };
  }

  netteAttack(plan, lines, mult) {
    var self = this;
    var b = this.boss;
    var bu = b.unit;
    var t = plan.target;
    var heroes = this.livingHeroes();
    var dmg;
    VOICE.say("nette", plan.move);

    if (plan.move === "physics") {
      dmg = Math.round((11 + rnd(0, 3)) * mult);
      this.fxLunge(bu, t.unit);
      this.shout(b, "PHYSICS!", "#7fdbff");
      lines.push("PHYSICS! Nette: 'Every action has an equal and opposite reaction. Also, detention.'");
      lines.push("She drops a very heavy textbook on " + t.name + ". " + dmg + " damage.");
      this.hurt(t, dmg, lines);

    } else if (plan.move === "chem") {
      dmg = Math.round(6 * mult);
      this.shout(b, "CHEMICAL!", "#7be08a");
      lines.push("CHEMISTRY! Nette mixes two clear liquids and throws them. It goes POP.");
      GRID.within(t, 0, 1).forEach(function (sq) { self.fxBoom(GRID.x(sq.c), GRID.y(sq.r) - 28); });
      heroes.filter(function (x) { return GRID.dist(t, x) <= 1; }).forEach(function (x) {
        lines.push(x.name + " is splashed! " + dmg + " damage, and now they BURN for 2 turns.");
        self.hurt(x, dmg, lines);
        if (x.alive && !(x.inLove > 0)) x.burn = 2;
      });

    } else if (plan.move === "bio") {
      dmg = Math.round(4 * mult);
      this.shout(b, "BIOLOGY!", "#c8a2ff");
      lines.push("BIOLOGY! Nette pulls a frog out of her pocket. 'Today we dissect this. Or you.'");
      lines.push("The frog jumps on " + t.name + ". " + dmg + " damage.");
      this.hurt(t, dmg, lines);
      if (t.alive && !(t.inLove > 0)) { t.scared = true; lines.push(t.name + " SCREAMS and will lose their next turn."); }

    } else if (plan.move === "quiz") {
      dmg = Math.round((8 + rnd(0, 3)) * mult);
      this.fxLunge(bu, t.unit);
      this.shout(b, "POP QUIZ!", "#ffd866");
      lines.push("Pop Quiz! Nette points at " + t.name + ". 'What is the powerhouse of the cell? You have three seconds.'");
      lines.push(dmg + " damage.");
      this.hurt(t, dmg, lines);

    } else if (plan.move === "homework") {
      dmg = Math.round(5 * mult);
      this.cameras.main.shake(this.dur(150), 0.004);
      this.shout(b, "HOMEWORK!", "#e0b36a");
      lines.push("Extra Homework! 'Chapters 4 to 9, by tomorrow.' Everyone takes " + dmg + " damage.");
      heroes.forEach(function (x) { self.hurt(x, dmg, lines); });

    } else if (plan.move === "exam") {
      this.cameras.main.shake(this.dur(200), 0.005);
      this.shout(b, "EXAM TIME!", "#ff8a80");
      lines.push("Nette: 'Take out a clean sheet of paper. Twelve pages. Pens down in ONE turn.'");
      lines.push("EXAM! It hits the '!' squares next turn. Walk out, make her talk, or daze her!");
      this.startExam();

    } else {
      var pk = this.pkHero();
      var auto = this.heroes.find(function (x) { return x.id === "auto" && x.alive; });
      dmg = Math.round(4 * mult);
      if (auto && (Math.random() < 0.55 || !pk.alive)) {
        lines.push("Smart Remark: 'Nice ears, Auto. Can you hear me from over there?'  " + dmg + " damage.");
        this.hurt(auto, dmg, lines);
        if (auto.alive && !auto.mad) {
          auto.mad = true;
          lines.push("Auto's ears turn bright red. He is MAD!");
        }
      } else {
        var victim = pk.alive ? pk : heroes[rnd(0, heroes.length - 1)];
        lines.push("Smart Remark: 'Nice science grade, " + victim.name + ".'  " + dmg + " damage.");
        this.hurt(victim, dmg, lines);
        if (victim === pk && pk.alive && pk.rage === 0) {
          this.startRage(pk);
          lines.push("PK's eyes go red. SCIENCE TEST MELTDOWN! (3 turns)");
        }
      }
    }
  }

  startExam() {
    SND.sfx("alarm");
    this.boss.charge = true;
    this.exam = GRID.within(this.boss, 0, this.rule("examRadius", D.battle.examRadius));
    this.dangerG.clear();
    this.paintSquares(this.dangerG, this.exam, 0xe5262c, 0.3);
    // a "!" in the corner of every square the exam will hit
    this.exam.forEach(function (t) {
      var x = GRID.ox + t.c * GRID.tile + GRID.tile - 13, y = GRID.oy + t.r * GRID.tile + 6;
      this.dangerG.fillStyle(0xffffff, 1); this.dangerG.fillRect(x - 2, y - 2, 9, 21);
      this.dangerG.fillStyle(0xc4101a, 1); this.dangerG.fillRect(x, y, 5, 10); this.dangerG.fillRect(x, y + 12, 5, 5);
    }, this);
  }

  clearExam() {
    this.exam = null;
    this.dangerG.clear();
  }

  releaseExam(lines, mult) {
    var b = this.boss;
    var zone = this.exam || [];
    var caught = this.livingHeroes().filter(function (h) { return !!GRID.find(zone, h); });
    var dmg = Math.round((b.phase2 ? 11 : 9) * mult);
    b.charge = false;
    zone.forEach(function (sq, i) { if (i % 3 === 0) this.fxBoom(GRID.x(sq.c), GRID.y(sq.r) - 28); }, this);
    this.clearExam();
    this.cameras.main.shake(this.dur(350), 0.008);
    if (!caught.length) {
      lines.push(this.st.examEmpty);
      return;
    }
    lines.push(this.st.examHit(dmg));
    caught.forEach(function (x) {
      this.hurt(x, dmg, lines);
      if (x.alive && !(x.inLove > 0)) x.hw = 1;
    }, this);
    lines.push("They also get HOMEWORK: their next attack is weaker (-40%).");
  }

  /* ================= Cha-em, the teacher's pet ================= */
  callPet(lines) {
    var self = this;
    var want = { c: D.battle.petStart[0], r: D.battle.petStart[1] };
    var spot = GRID.all()
      .filter(function (t) { return !GRID.isWall(t.c, t.r) && !self.unitAt(t.c, t.r) && !self.towerAt(t.c, t.r); })
      .sort(function (a, b) { return GRID.dist(want, a) - GRID.dist(want, b); })[0];
    this.pet = this.makeFoe("chaem", D.pet, [spot.c, spot.r], this.level().petHp);
    this.pet.justArrived = !this.diff.petNoWait;
    var u = this.makeUnit(this.pet, "chaem", HERO_SCALE);
    u.img.setAlpha(0);
    this.tweens.add({ targets: u.img, alpha: 1, duration: this.dur(500) });
    this.shout(this.pet, "CHA-EM!", "#ffd866");
    VOICE.say("chaem", "hello");
    lines.push("Nette: 'CHA-EM! Come and help your favourite teacher!'");
    lines.push("Cha-em: 'Yes, teacher! I know all the answers, teacher!'");
  }

  petTurn() {
    var self = this;
    var p = this.pet;
    var lines = [];
    this.actor = null;
    if (p.justArrived) { p.justArrived = false; return this.nextTurn(); }
    this.showArrow(p);
    this.chemTick(p, lines);
    if (!p.alive) return this.endAction(lines);
    if (p.exposed > 0) p.exposed--;
    var weak = p.weak > 0;
    if (this.diff.hell && weak) p.weak--;

    var steps = p.walk;
    if (p.stuck > 0) { p.stuck--; steps = 0; }
    if (p.talkWait > 0) p.talkWait--;

    if (p.lecture > 0) {
      p.lecture--;
      if (p.lecture === 0) p.calm = this.rule("alertTurns", D.battle.alertTurns);
      var r = D.pet.rambles;
      lines.push(r[p.rambleI % r.length]);
      p.rambleI++;
      return this.endAction(lines);
    }
    if (p.skip) {
      p.skip = false;
      p.calm = this.rule("alertTurns", D.battle.alertTurns);
      lines.push("Cha-em is too shocked to say anything. A very rare moment.");
      return this.endAction(lines);
    }

    if (p.calm > 0) p.calm--;
    var mult = this.rule("petPower", 1) * (weak ? this.rule("weakCut", 0.5) : 1);
    if (!this.diff.hell && p.weak > 0) p.weak--;
    var plan = this.planPet(steps);
    this.walkUnit(p, GRID.path(plan.node), function () {
      if (p.alive) self.petAct(plan, lines, mult);
      self.endAction(lines);
    });
  }

  planPet(steps) {
    var p = this.pet;
    var b = this.boss;
    var heroes = this.livingHeroes();
    var pool = heroes.filter(function (h) { return !(h.inLove > 0); });
    var reach = this.reachFor(p, steps);
    var far = { homework: 4, talk: 2, actually: 3 };
    var inReach = function (move) {
      return pool.filter(function (h) {
        if (move === "homework" && h.hw > 0) return false;
        if (move === "talk" && (h.bored || h.scared)) return false;
        return reach.some(function (n) { return GRID.dist(n, h) <= far[move]; });
      });
    };
    var moves = [];
    if (b.maxHp - b.hp >= 6 && p.answers < this.rule("petAnswers", D.pet.maxAnswers)) moves.push(["answer", 2]);
    if (inReach("homework").length) moves.push(["homework", 3]);
    if (p.talkWait === 0 && inReach("talk").length) moves.push(["talk", 2]);
    if (inReach("actually").length) moves.push(["actually", 3]);
    moves = moves.filter(function (m) { return m[0] !== p.last; });
    var move = moves.length ? weighted(moves) : "closer";
    if (p.force) { move = p.force; p.force = null; }   // used for testing
    if (far[move] && !inReach(move).length) move = "closer";
    p.last = move;

    var target = far[move] ? this.pickTarget(inReach(move)) : null;
    var score = function (n) {
      var nearest = Math.min.apply(null, heroes.map(function (h) { return GRID.dist(n, h); }));
      if (move === "answer") return Math.min(nearest, 5) * 10 - n.d;     // answers from a safe distance
      return -Math.abs(nearest - 2) * 10 - n.d;
    };
    var spots = reach.filter(function (n) { return !target || GRID.dist(n, target) <= far[move]; });
    var node = spots.reduce(function (best, n) { return !best || score(n) > score(best) ? n : best; }, null) || reach[0];
    return { move: move, target: target, node: node };
  }

  petAct(plan, lines, mult) {
    var p = this.pet;
    var b = this.boss;
    var t = plan.target;
    VOICE.say("chaem", plan.move);
    if (plan.move === "answer") {
      this.shout(p, "I KNOW!", "#ffd866");
      p.answers++;
      var cheer = this.rule("petHeal", 6);
      b.hp = Math.min(b.maxHp, b.hp + cheer);
      this.fxHeal(b.unit, cheer);
      lines.push("Cha-em: 'Teacher! Teacher! I know the answer!'  Nette is so proud that she recovers " + cheer + " HP.");
    } else if (plan.move === "homework") {
      this.shout(p, "TEACHER!", "#e0b36a");
      t.hw = 1;
      lines.push("Cha-em: 'Teacher, you forgot to give " + t.name + " the homework!'");
      lines.push(t.name + " gets HOMEWORK: their next attack is weaker.");
    } else if (plan.move === "talk") {
      this.shout(p, "TWO-HOUR TALK", "#c3cad4");
      p.talkWait = 3;
      t.bored = true;
      lines.push("Cha-em corners " + t.name + ": 'Let me explain. It only takes two hours.'");
      lines.push(t.name + " is so BORED they will sleep through their next turn.");
    } else if (plan.move === "actually") {
      var dmg = Math.round(4 * mult);
      this.shout(p, "ACTUALLY...", "#9ec5ff");
      this.fxLunge(p.unit, t.unit);
      lines.push("Cha-em: 'Actually, " + t.name + ", that is wrong.'  " + dmg + " damage to their pride.");
      this.hurt(t, dmg, lines);
    } else {
      lines.push("Cha-em hurries closer with her notebook open.");
    }
  }

  /* ================= ending ================= */
  clearPanels() {
    this.endTurn();
    this.hideArrow();
    if (this.turnText) this.turnText.setVisible(false);
    this.skipBtn.setVisible(false);
    this.clearExam();
    this.dismissSummon();
    this.removeTower();
    this.msgText.setText("");
    this.logText.setText("");
    this.speedText.setText("");
    this.pauseHint.setText("");
  }

  banner(text, color) {
    var t = UI.text(this, W / 2, 130, text, 52, color, { stroke: "#1a1a24", strokeThickness: 12 })
      .setOrigin(0.5).setDepth(400).setScale(0);
    this.tweens.add({ targets: t, scale: 1, duration: 600, ease: "Back.easeOut" });
    return t;
  }

  // TEST MODE fights: no reward, no bill, nothing saved, no story change
  testEnd(text, color) {
    var self = this;
    this.ended = true;
    this.mode = "none";
    this.clearPanels();
    this.refreshBars();
    SND.music(color === "#ffd866" ? "victory" : "defeat");
    this.banner(text, color);
    this.time.delayedCall(1500, function () {
      var hint = UI.text(self, W / 2, 230, "ENTER: BACK", 12, UI.GOLD, { stroke: "#1a1a24", strokeThickness: 6 }).setOrigin(0.5).setDepth(400);
      self.tweens.add({ targets: hint, alpha: 0.3, duration: 500, yoyo: true, repeat: -1 });
      UI.pushKeys(self, function (k) {
        if (k === "ENTER" || k === "SPACE") UI.go(self, self.st.back[0], self.st.back[1]);
      });
    });
  }

  victory() {
    var self = this;
    if (this.testFight) return this.testEnd("TEST WON!", "#ffd866");
    this.ended = true;
    this.mode = "none";
    this.clearPanels();
    this.refreshBars();

    // Duke's brother always finds a way to take money for games.
    if (this.heroes.some(function (x) { return x.id === "duke"; })) this.addBill("Duke's brother (for games)", 10);

    var gold = this.registry.get("gold");
    var total = this.billItems.reduce(function (s, i) { return s + i.amount; }, 0);
    var paid = Math.min(gold, total);
    var repeat = !!this.registry.get(this.st.wonKey);
    this.loot = LOOT.drop(this.registry, this.stageId, this.diff, repeat);     // items and gear go in the bag
    this.registry.set("gold", gold - paid + this.loot.gold);
    this.registry.set(this.st.wonKey, true);
    var saved = SAVE.autosave(this.registry);

    var bu = this.bossUnit;
    bu.gone = true;
    this.tweens.add({ targets: bu.img, alpha: 0, y: bu.y + 20, angle: 20, duration: 900 });
    this.tweens.add({ targets: bu.shadow, alpha: 0, duration: 900 });
    bu.bar.g.setVisible(false);
    this.setTags(bu, []);
    this.foes().forEach(function (e) {     // whoever was on her side stops too
      if (e === this.boss) return;
      this.tweens.add({ targets: [e.unit.img, e.unit.shadow], alpha: 0, duration: 900, delay: 300 });
      e.unit.bar.g.setVisible(false);
      this.setTags(e.unit, []);
    }, this);
    this.cameras.main.flash(300, 255, 255, 255);
    SND.music("victory");
    VOICE.say(this.stageId, "down");
    this.time.delayedCall(2200, function () {
      var lead = self.registry.get("leader") || "pk";
      var winner = self.heroes.find(function (x) { return x.id === lead && x.alive; }) || self.livingHeroes()[0];
      if (winner) VOICE.say(winner.id, "win");
    });
    this.time.delayedCall(500, function () { self.banner("VICTORY!", "#ffd866"); });

    // group identical items so the bill stays short
    var groups = {};
    var order = [];
    this.billItems.forEach(function (it) {
      if (!groups[it.label]) { groups[it.label] = { label: it.label, amount: 0, n: 0 }; order.push(it.label); }
      groups[it.label].amount += it.amount;
      groups[it.label].n++;
    });
    var rows = order.map(function (l) { return groups[l]; });

    this.time.delayedCall(1700, function () { self.showBill(rows, total, paid, gold, saved); });
  }

  showBill(rows, total, paid, gold, saved) {
    var self = this;
    var depth = 500;
    var h = 150 + Math.max(1, rows.length) * 22 + 60;
    var top = Math.max(190, 450 - h / 2 - 20);
    this.billTop = top;
    this.billHeight = h;
    this.dropsShown = false;
    UI.panel(this, 180 + DX, top, 440, h).setDepth(depth);
    UI.text(this, W / 2, top + 18, "REPAIR BILL", 14, UI.GOLD).setOrigin(0.5, 0).setDepth(depth + 1);
    this.billFast = false;
    var y = top + 52;

    var finish = function () {
      var ty = y + 6;
      var g = self.add.graphics().setDepth(depth + 1);
      g.fillStyle(0xf4e9c8, 1); g.fillRect(204 + DX, ty - 4, 392, 2);
      if (total === 0) {
        UI.text(self, W / 2, ty + 14, "NOTHING BROKE. A MIRACLE.", 10, "#7be08a").setOrigin(0.5, 0).setDepth(depth + 1);
      } else {
        UI.text(self, 204 + DX, ty + 8, "TOTAL", 10, "#ffffff").setDepth(depth + 1);
        UI.text(self, 596 + DX, ty + 8, "-" + total, 10, "#ff6b6b").setOrigin(1, 0).setDepth(depth + 1);
        self.add.image(214 + DX, ty + 44, "coin").setScale(2).setDepth(depth + 1);
        var goldT = UI.text(self, 236 + DX, ty + 36, "GOLD  " + gold, 10, UI.GOLD).setDepth(depth + 1);
        var c = { v: gold };
        self.tweens.add({
          targets: c, v: gold - paid, duration: 900, delay: 300,
          onUpdate: function () { goldT.setText("GOLD  " + Math.round(c.v)); }
        });
        UI.text(self, W / 2, ty + 64, UI.heroName(self.registry.get("leader") || "pk") + ": ...I gotta pay for it.", 9, "#ffb38a").setOrigin(0.5, 0).setDepth(depth + 1);
        if (paid < total) {
          UI.text(self, W / 2, ty + 84, "ONLY " + paid + " GOLD TO TAKE. THE REST IS FORGIVEN.", 8, UI.DIM).setOrigin(0.5, 0).setDepth(depth + 1);
        }
      }
      var hint = UI.text(self, W / 2, top + h - 22, "ENTER: CONTINUE", 9, UI.GOLD).setOrigin(0.5).setDepth(depth + 1);
      self.tweens.add({ targets: hint, alpha: 0.3, duration: 500, yoyo: true, repeat: -1 });
      self.billReady = true;
    };

    var step = function (k) {
      if (k >= rows.length) { finish(); return; }
      var r = rows[k];
      SND.sfx("coin");
      UI.text(self, 204 + DX, y, r.label + (r.n > 1 ? " x" + r.n : ""), 9, "#ffffff").setDepth(depth + 1);
      UI.text(self, 596 + DX, y, "-" + r.amount, 9, "#ff6b6b").setOrigin(1, 0).setDepth(depth + 1);
      y += 22;
      self.time.delayedCall(self.billFast ? 0 : 450, function () { step(k + 1); });
    };
    this.billReady = false;
    this.winData = { result: "won", paid: paid, saved: saved, boss: this.stageId };
    UI.pushKeys(this, function (k) {
      if (k !== "ENTER" && k !== "SPACE") return;
      if (!self.billReady) { self.billFast = true; return; }
      if (!self.dropsShown) return self.showDrops();
      UI.go(self, self.st.back[0], Object.assign({}, self.st.back[1], self.winData));
    });
    step(0);
  }

  defeat() {
    var self = this;
    if (this.testFight) return this.testEnd("TEST LOST...", "#9aa0b5");
    this.ended = true;
    this.mode = "none";
    this.clearPanels();
    this.refreshBars();
    this.cameras.main.shake(300, 0.01);
    SND.music("defeat");
    var taken = Math.floor((this.registry.get("gold") || 0) * (this.diff.loseGold || 0));   // IMPOSSIBLE: losing costs gold
    if (taken > 0) {
      this.registry.set("gold", this.registry.get("gold") - taken);
      SAVE.autosave(this.registry);
    }
    this.time.delayedCall(400, function () { self.banner("DEFEATED...", "#9aa0b5"); });
    this.time.delayedCall(1600, function () {
      var hint = UI.text(self, W / 2, 230, "ENTER: TRY AGAIN", 12, UI.GOLD, { stroke: "#1a1a24", strokeThickness: 6 }).setOrigin(0.5).setDepth(400);
      self.tweens.add({ targets: hint, alpha: 0.3, duration: 500, yoyo: true, repeat: -1 });
      if (taken > 0) UI.text(self, W / 2, 262, "THE ENEMY TOOK " + taken + " GOLD.", 10, "#ff6b6b", { stroke: "#1a1a24", strokeThickness: 6 }).setOrigin(0.5).setDepth(400);
      UI.pushKeys(self, function (k) {
        if (k === "ENTER" || k === "SPACE") UI.go(self, "World", { result: "lost", boss: self.stageId });
      });
    });
  }
}

// a skill with limited uses that has been used
function isSpent(s) { return s.uses !== undefined && s.left < s.uses; }

function rnd(a, b) { return Math.floor(Math.random() * (b - a + 1)) + a; }

// pick one of [[name, weight], ...]
function weighted(list) {
  var total = list.reduce(function (s, m) { return s + m[1]; }, 0);
  var roll = Math.random() * total;
  for (var i = 0; i < list.length; i++) {
    roll -= list[i][1];
    if (roll <= 0) return list[i][0];
  }
  return list[0][0];
}
