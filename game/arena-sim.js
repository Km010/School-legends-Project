// arena-sim.js - the rules of the real-time boss fights. They run on the HOST only (scene-arena.js sends the result to everybody).
// Times are in milliseconds of fight time (sim.t). Positions are where the feet stand. Numbers are in arena-data.js.

Object.assign(ArenaScene.prototype, {
  initSim: function () {
    var self = this, n = this.n;
    var S = this.sim = { t: 0, over: false, projs: [], timers: [], turrets: [], out: [], pid: 1, stats: {}, players: {}, foes: [], snapAt: 0, loveAt: 3000, burnAt: 1000 };
    S.pow = (ARENA.hit[this.diffKey] || 1) * ARENA.dmg(n);
    S.pace = ARENA.pace(n);
    S.ease = ARENA.ease[this.diffKey] || ARENA.ease.normal;
    S.woke = 0;
    this.foeList.forEach(function (d) {
      var v = self.fv[d.uid], def = ARENA.bosses[d.id];
      S.foes.push({ uid: d.uid, id: d.id, def: def, main: d.main, must: d.must, x: v.x, y: v.y, hp: d.hp, maxHp: d.hp, phase: 1, act: null, nextAt: 1400 + d.uid * 500, last: "",
        stunUntil: 0, slowUntil: 0, weakUntil: 0, exposedUntil: 0, exposedMult: 1, lectureUntil: 0, dotUntil: 0, dotNext: 0, dotDmg: 0, brk: 0, flip: true, windUntil: 0 });
    });
    this.list.forEach(function (q) {
      var v = self.view[q.slot], h = D.heroes[q.hero], hp = Math.round(h.hp * ARENA.heroHp);
      S.players[q.slot] = { slot: q.slot, hero: q.hero, name: v.name, x: v.x, y: v.y, hp: hp, maxHp: hp, atk: h.atk, alive: !q.away, away: !!q.away, flip: false, cd: {},
        stunUntil: 0, invUntil: 0, burnUntil: 0, slowUntil: 0, dmgUntil: 0, dmgMult: 1, takeUntil: 0, takeMult: 1, reflectUntil: 0, critNext: false, tauntUntil: 0, madUntil: 0,
        trainUntil: 0, forgeUntil: 0, forgeMult: 1, combo: 0, comboAt: 0, dodgeAt: -9999, dodgeCd: 0, mash: null, rev: 0 };
      S.stats[q.slot] = { dmg: 0, taken: 0 };
    });
    var meily = this.players().filter(function (p) { return p.hero === "meily"; })[0];
    var main = D[this.foeDefKey()];
    if (meily && main && main.girl) { meily.invUntil = 6000; S.love = true; }        // Rainbow Love Mode: the boss is a girl
  },
  foeDefKey: function () { return { nette: "boss", supinij: "historyBoss", kongpandin: "gymBoss", thanet: "partimer" }[this.stageId]; },

  /* ---------------------------------------------------------------- small helpers */
  dist: function (a, b) { return Math.hypot(a.x - b.x, a.y - b.y); },
  players: function () { var S = this.sim; return Object.keys(S.players).map(function (k) { return S.players[k]; }); },
  alive: function () { return this.players().filter(function (p) { return p.alive && !p.away; }); },
  liveFoes: function () { return this.sim.foes.filter(function (f) { return f.hp > 0; }); },
  nearestFoe: function (p) { var self = this; return this.liveFoes().reduce(function (m, f) { return !m || self.dist(p, f) < self.dist(p, m) ? f : m; }, null); },
  radius: function (f) { return f.main ? 50 : 32; },
  later: function (ms, fn) { this.sim.timers.push({ at: this.sim.t + ms, fn: fn }); },
  clampX: function (x) { return Math.max(this.X0, Math.min(this.X1, x)); },
  clampY: function (y) { return Math.max(this.Y0, Math.min(this.Y1, y)); },
  slide: function (o, x, y) { if (!this.blocked(x, o.y)) o.x = x; if (!this.blocked(o.x, y)) o.y = y; },
  txt: function (slot, text, col) { this.ev({ e: "txt", slot: slot, text: text, col: col }); },

  /* ---------------------------------------------------------------- hits on the boss's side */
  hitFoe: function (p, f, base, opt) {
    var S = this.sim, t = S.t; opt = opt || {};
    if (S.over || !f || f.hp <= 0 || !p) return 0;
    var m = (p.dmgUntil > t ? p.dmgMult : 1) * (p.forgeUntil > t ? p.forgeMult : 1) * (f.exposedUntil > t ? f.exposedMult : 1) * (f.lectureUntil > t ? 1.5 : 1);
    if (p.hero === "auto" && (p.hp <= p.maxHp / 2 || p.madUntil > t)) m *= 1.3;
    var crit = !opt.noCrit && (p.critNext || (opt.crit && Math.random() < opt.crit));
    if (crit) { m *= 2; p.critNext = false; }
    var dmg = Math.max(1, Math.round(base * m));
    f.hp = Math.max(0, f.hp - dmg);
    S.stats[p.slot].dmg += dmg;
    this.ev({ e: "dmg", uid: f.uid, v: dmg, crit: crit, big: !!opt.big, by: p.slot, quiet: !!opt.quiet });
    if (f.act && f.act.heal) {                                  // enough damage stops the protein shake
      f.act.taken += dmg;
      if (f.act.taken > f.maxHp * 0.03) { this.cancel(f); f.nextAt = t + 900; this.ev({ e: "shout", uid: f.uid, text: "INTERRUPTED!", col: "#7be08a" }); }
    }
    if (f.hp > 0 && f.stunUntil <= t) {                         // the BREAK bar: hit them enough and they stagger
      f.brk += dmg * (opt.big ? 1.6 : 1);
      if (f.brk >= this.brkMax(f)) {
        f.brk = 0; this.cancel(f); f.stunUntil = t + 2200; f.exposedUntil = t + 2200; f.exposedMult = 1.35; f.nextAt = t + 2600;
        this.ev({ e: "shout", uid: f.uid, text: "BREAK!", col: "#ffd866" });
      }
    }
    if (f.main && f.hp > 0) {
      var want = f.hp <= f.maxHp * 0.25 ? 3 : (f.hp <= f.maxHp * 0.55 ? 2 : 1);
      if (want > f.phase) {
        f.phase = want; f.nextAt = Math.max(f.nextAt, t + 700);
        this.ev({ e: "shout", uid: f.uid, text: want === 2 ? "PHASE 2!" : "RAGE!", col: "#ff8a80", say: want === 2 ? "THE BOSS IS SERIOUS NOW: COMBO ATTACKS!" : "RAGE! EVEN FASTER!" });
      }
    }
    if (f.hp <= 0) {
      this.cancel(f);
      this.ev({ e: "down", uid: f.uid });
      if (!S.foes.some(function (x) { return x.must && x.hp > 0; })) this.end(true);
    }
    return dmg;
  },
  brkMax: function (f) { return Math.max(60, f.maxHp * (f.main ? 0.16 : 0.45)); },
  cancel: function (f) {
    if (f.act || f.windUntil > this.sim.t) this.ev({ e: "tcancel", uid: f.uid });
    if (f.act) f.act.dead = true;
    f.act = null; f.windUntil = 0;
  },

  /* ---------------------------------------------------------------- hits on the friends */
  hurtPlayer: function (p, dmg, opt) {
    var self = this, S = this.sim; opt = opt || {};
    if (!p || !p.alive || p.away || S.over) return;
    var land = function () {
      var t = S.t;
      if (!p.alive || p.away || S.over) return;
      if (!opt.noGuard) {                                  // Manggon's Bodyguard: a hit on a friend near him lands on him
        var gd = ARENA.guard[self.diffKey] || 135;
        var mg = self.alive().filter(function (q) { return q.hero === "manggon" && q !== p && self.dist(q, p) <= gd; })[0];
        if (mg) { p = mg; self.txt(mg.slot, "GUARD!", "#9ad0ff"); }
      }
      if (!opt.tick && p.invUntil > t) return;
      var d = dmg * (p.takeUntil > t ? p.takeMult : 1);
      if (p.reflectUntil > t && opt.from) { var back = Math.round(d * 0.45); d -= back; self.hitFoe(p, opt.from, back, { noCrit: true }); }
      d = Math.max(1, Math.round(d));
      p.hp = Math.max(0, p.hp - d);
      S.stats[p.slot].taken += d;
      self.ev({ e: "hurt", slot: p.slot, v: d, tick: !!opt.tick });
      if (!opt.tick) {
        p.invUntil = Math.max(p.invUntil, t + ARENA.hurtSafe);
        if (opt.stun) { p.stunUntil = t + opt.stun; self.txt(p.slot, "STUNNED!", "#c8a2ff"); }
        if (opt.slow) p.slowUntil = t + opt.slow;
        if (opt.burn) p.burnUntil = t + opt.burn * 1000 + 100;
        if (opt.mock) {
          if (p.hero === "auto") { p.madUntil = t + 8000; self.txt(p.slot, "MAD!", "#ff8a80"); }
          if (p.hero === "pk") { p.dmgUntil = t + 6000; p.dmgMult = 1.5; self.txt(p.slot, "MELTDOWN!", "#ff8a80"); }
        }
      }
      if (p.hp <= 0) {
        p.alive = false; p.burnUntil = 0; p.mash = null; p.rev = 0;
        self.txt(p.slot, "KNOCKED OUT!", "#ff8a80");
        if (!self.alive().length) self.allDown();
      }
    };
    // a guest's dodge takes a moment to get here: give it that moment before the hit counts
    if (!opt.tick && COOP.on && p.slot !== this.me) this.later(ARENA.lagGrace, land); else land();
  },

  // everybody is knocked out: a SECOND WIND if this difficulty still has one, otherwise the fight is lost
  allDown: function () {
    var S = this.sim, self = this;
    if (S.over) return;
    if (S.woke >= S.ease.wake) return this.end(false);
    S.woke++;
    this.players().forEach(function (p) { if (!p.away) { self.standUp(p, 0.6); p.invUntil = S.t + 2600; p.burnUntil = 0; p.slowUntil = 0; } });
    this.ev({ e: "shout", uid: 0, text: "SECOND WIND!", col: "#7be08a" });
  },

  heal: function (p, n) {
    if (!p || !p.alive || p.away) return;
    var before = p.hp; p.hp = Math.min(p.maxHp, p.hp + n);
    if (p.hp > before) this.ev({ e: "heal", who: p.slot, v: Math.round(p.hp - before) });
  },

  /* ---------------------------------------------------------------- what a friend does */
  useDodge: function (slot) {
    var S = this.sim, p = S.players[slot], t = S.t;
    if (!p || S.over || !p.alive || p.away || p.stunUntil > t || p.mash || p.dodgeCd > t + 150) return;
    p.dodgeCd = t + ARENA.dodge.cd * 1000; p.dodgeAt = t;
    p.invUntil = Math.max(p.invUntil, t + ARENA.dodge.safe);
    this.ev({ e: "dodge", slot: slot });
  },

  useSkill: function (slot, i) {
    var self = this, S = this.sim, p = S.players[slot], t = S.t;
    if (i < 0) return this.useDodge(slot);
    if (!p || S.over || !p.alive || p.away) return;
    if (p.mash) {                                                  // DEADLIFT: every attack press lifts a bit
      p.mash.count++;
      this.ev({ e: "mash", slot: slot, count: p.mash.count, need: p.mash.need });
      if (p.mash.count >= p.mash.need) { p.mash = null; p.stunUntil = 0; p.invUntil = t + 600; this.txt(slot, "LIFTED IT!", "#7be08a"); }
      return;
    }
    if (p.stunUntil > t) return;
    var sk = (ARENA.skills[p.hero] || [])[i];
    if (!sk || (p.cd[i] || 0) > t + 120) return;
    var f = this.nearestFoe(p);
    if (!f) return;
    var deny = function (why) { self.ev({ e: "deny", slot: slot, i: i, why: why }); };
    var far = this.dist(p, f), rad = this.radius(f), base = p.atk * (sk.k || 0), step = 0, big = false;
    if (i === 0) {                                                 // the 3-hit combo
      step = (t - p.comboAt <= ARENA.comboWindow) ? (p.combo + 1) % ARENA.combo.length : 0;
      base *= ARENA.combo[step]; big = step === ARENA.combo.length - 1;
    }
    var act = function (a, miss) { var e = { e: "anim", who: slot, a: a, uid: f.uid }; if (!miss) e.sk = i; self.ev(e); };
    switch (sk.type) {
      case "melee":
        act("attack" + (step ? step + 1 : ""), far > sk.range + rad);
        if (far > sk.range + rad) return deny("TOO FAR");
        if (sk.train && p.trainUntil > t) base *= 1.4;
        this.hitFoe(p, f, base, { crit: sk.crit, big: big });
        if (big && !f.main) this.slide(f, f.x + (f.x - p.x) / (far || 1) * 40, f.y + (f.y - p.y) / (far || 1) * 40);
        break;
      case "shot":
        act("attack");
        var L = far || 1, sp = sk.speed * 1.2, life = (sk.pierce ? sk.range : Math.min(sk.range, L + 140)) / sp * 1000, id = S.pid++;
        S.projs.push({ id: id, mine: true, owner: slot, x: p.x, y: p.y, vx: (f.x - p.x) / L * sp, vy: (f.y - p.y) / L * sp, life: life, base: base, pierce: !!sk.pierce, hit: {}, r: big ? 22 : 14, sk: sk, big: big });
        this.ev({ e: "proj", id: id, x: p.x, y: p.y, tx: f.x, ty: f.y, sp: sp, life: life, art: sk.art, mine: true });
        break;
      case "aoe":
        if (sk.needs === "mad" && !(p.hp <= p.maxHp / 2 || p.madUntil > t)) return deny("NEEDS MAD");
        if (sk.r < 900 && far > sk.r + rad + 40) return deny("TOO FAR");
        act("cast");
        this.ev({ e: "boom", x: f.x, y: f.y, r: Math.min(sk.r, 200), col: 0xffd866 });
        this.liveFoes().forEach(function (x) { if (x === f || self.dist(x, f) <= sk.r) self.hitFoe(p, x, base, { big: true }); });
        if (sk.heal) { this.heal(p, sk.heal); var ally = this.lowest(p, 220); if (ally && ally !== p) this.heal(ally, sk.heal); }
        break;
      case "dash":
        act("attack");
        var L1 = far || 1, go = Math.min(sk.dist, Math.max(0, L1 - rad - 8));
        this.slide(p, this.clampX(p.x + (f.x - p.x) / L1 * go), this.clampY(p.y + (f.y - p.y) / L1 * go));
        this.ev({ e: "tp", slot: slot, x: p.x, y: p.y });
        p.invUntil = Math.max(p.invUntil, t + (sk.dodge ? sk.dodge * 1000 : 300));
        if (this.dist(p, f) <= rad + 70) this.hitFoe(p, f, base, { big: true });
        break;
      case "push":
        if (far > 220) return deny("TOO FAR");
        act("attack3");
        var L2 = far || 1;
        this.slide(f, this.clampX(f.x + (f.x - p.x) / L2 * sk.dist), this.clampY(f.y + (f.y - p.y) / L2 * sk.dist));
        this.hitFoe(p, f, base, { big: true });
        break;
      case "debuff":
        if (sk.range && far > sk.range + rad) return deny("TOO FAR");
        act("cast");
        if (sk.what === "stun") { this.cancel(f); f.stunUntil = t + sk.dur * 1000; f.nextAt = Math.max(f.nextAt, t + sk.dur * 1000 + 300); this.ev({ e: "shout", uid: f.uid, text: "STUNNED!", col: "#9a9aff" }); }
        else if (sk.what === "weak") { f.weakUntil = t + sk.dur * 1000; this.ev({ e: "shout", uid: f.uid, text: "SOFTER HITS", col: "#c8a2ff" }); }
        else if (sk.what === "exposed") { f.exposedUntil = t + sk.dur * 1000; f.exposedMult = sk.mult; this.ev({ e: "shout", uid: f.uid, text: "+" + Math.round((sk.mult - 1) * 100) + "% DAMAGE", col: "#ffd866" }); }
        else if (sk.what === "slime") { f.slowUntil = f.weakUntil = t + sk.dur * 1000; if (sk.heal) this.heal(p, sk.heal); this.ev({ e: "shout", uid: f.uid, text: "SLIMED!", col: "#7be08a" }); }
        if (sk.also === "exposed") { f.exposedUntil = t + sk.alsoDur * 1000; f.exposedMult = sk.mult; }
        break;
      case "self":
        act("cast");
        if (sk.what === "dmg") { p.dmgUntil = t + sk.dur * 1000; p.dmgMult = sk.mult; this.txt(slot, "x" + sk.mult + " DAMAGE!", "#ff8a80"); }
        else if (sk.what === "tea") { this.heal(p, this.diff.hell ? sk.heal / 2 : sk.heal); p.critNext = true; this.txt(slot, "NEXT HIT CRITS", "#ffd866"); }
        else if (sk.what === "reflect") { p.reflectUntil = t + sk.dur * 1000; this.txt(slot, "BLOW BACK!", "#c8a2ff"); }
        else if (sk.what === "train") { p.trainUntil = t + sk.dur * 1000; this.txt(slot, "HAND +40%", "#ffd866"); }
        else if (sk.what === "gold") { p.takeUntil = t + sk.dur * 1000; p.takeMult = sk.mult; this.txt(slot, "GOLDEN BODY", "#ffd866"); }
        break;
      case "team":
        act("cast");
        if (sk.what === "forge") {
          var kinds = [["SWORD", 1.44, 1], ["AXE", 1.44, 1], ["SHIELD", 1, 0.7]], pick = kinds[Math.floor(Math.random() * 3)];
          this.alive().forEach(function (q) {
            if (pick[1] > 1) { q.forgeUntil = t + sk.dur * 1000; q.forgeMult = pick[1]; } else { q.takeUntil = t + sk.dur * 1000; q.takeMult = pick[2]; }
            self.txt(q.slot, pick[0] + "!", "#ffd866");
          });
        } else if (sk.what === "recharge") {
          this.players().forEach(function (q) { if (q.slot !== slot) { q.cd = {}; q.cdBy = {}; } });
          this.txt(slot, "SKILLS READY!", "#7be08a");
        } else if (sk.what === "purify") {
          this.alive().forEach(function (q) { if (self.dist(p, q) <= 260) { q.burnUntil = 0; q.stunUntil = 0; q.slowUntil = 0; } });
          this.txt(slot, "PURIFIED", "#c8a2ff");
        }
        break;
      case "heal":
        var tg = this.lowest(p, sk.range || 300, true);
        if (!tg) return deny("NOBODY HURT");
        act("cast");
        this.heal(tg, this.diff.hell ? Math.round(sk.hp / 2) : sk.hp);
        break;
      case "revive":
        var dead = this.players().filter(function (q) { return !q.alive && !q.away; })[0];
        if (!dead) return deny("NOBODY DOWN");
        act("cast");
        this.standUp(dead, this.diff.hell ? 0.2 : sk.pct);
        break;
      case "turret":
        act("cast");
        S.turrets.push({ x: p.x, y: p.y, until: t + sk.dur * 1000, next: t + 500, owner: p, k: sk.k, r: sk.r });
        this.ev({ e: "boom", x: p.x, y: p.y, r: 30, col: 0xffe066 });
        this.txt(slot, "DOG SHOCKER!", "#ffe066");
        break;
      case "taunt":
        act("cast");
        p.tauntUntil = t + sk.dur * 1000;
        this.txt(slot, "LEK!", "#ffd866");
        for (var j = 1; j <= 3; j++) this.later(j * 1100, function () { self.hitFoe(p, self.nearestFoe(p), p.atk * sk.k, { noCrit: true }); });
        break;
    }
    if (i === 0) { p.combo = step; p.comboAt = t; }
    p.cd[i] = t + (i === 0 ? ARENA.basicCd : sk.cd * ARENA.cdMult) * 1000;
  },

  standUp: function (p, pct) {
    p.alive = true; p.hp = Math.max(1, Math.round(p.maxHp * pct)); p.invUntil = this.sim.t + 1800; p.stunUntil = 0; p.rev = 0;
    this.txt(p.slot, "BACK UP!", "#7be08a");
  },

  lowest: function (p, range, hurtOnly) {
    var best = null, self = this;
    this.alive().forEach(function (q) {
      if (hurtOnly && q.hp >= q.maxHp) return;
      if (self.dist(p, q) > range) return;
      if (!best || q.hp / q.maxHp < best.hp / best.maxHp) best = q;
    });
    return best;
  },

  /* ---------------------------------------------------------------- every step */
  simStep: function (dt, time) {
    var self = this, S = this.sim;
    if (S.over) return;
    S.t += dt;
    var t = S.t;
    this.players().forEach(function (p) {
      if (COOP.on && !p.away) {                              // somebody left the room
        var cp = COOP.players.filter(function (x) { return x.slot === p.slot; })[0];
        if (cp && cp.away) { p.away = true; p.alive = false; p.mash = null; if (!self.alive().length) self.allDown(); }
      }
      if (p.mash && t >= p.mash.until) { var m = p.mash; p.mash = null; p.stunUntil = 0; p.invUntil = 0; self.hurtPlayer(p, m.dmg, { from: m.from }); }
      if (!p.alive && !p.away) {                             // a friend standing close gets them up
        var near = self.alive().some(function (q) { return self.dist(p, q) <= ARENA.revive.near; });
        p.rev = near ? p.rev + dt : Math.max(0, p.rev - dt);
        if (p.rev >= ARENA.revive.ms) self.standUp(p, self.diff.hell ? 0.2 : ARENA.revive.hp);
      }
    });
    if (S.over) return;
    var due = S.timers.filter(function (x) { return t >= x.at; });       // timers may add new timers
    S.timers = S.timers.filter(function (x) { return t < x.at; });
    due.forEach(function (x) { x.fn(); });
    if (t >= S.burnAt) { S.burnAt = t + 1000; this.alive().forEach(function (p) { if (p.burnUntil > t) self.hurtPlayer(p, Math.max(1, Math.round(2 * S.pow)), { noGuard: true, tick: true }); }); }
    this.liveFoes().forEach(function (f) { if (f.dotUntil > t && t >= f.dotNext) { f.dotNext = t + 1000; self.hitFoe(S.players[f.dotOwner], f, f.dotDmg, { noCrit: true, quiet: true }); } });
    if (S.love && t >= S.loveAt) { S.loveAt = t + 3000; this.alive().forEach(function (p) { self.heal(p, 1); }); }
    S.turrets = S.turrets.filter(function (u) {
      if (t > u.until) return false;
      if (t >= u.next) {
        u.next = t + 800;
        var f = self.nearestFoe(u);
        if (f && self.dist(u, f) <= u.r + self.radius(f)) { self.ev({ e: "boom", x: f.x, y: f.y, r: 34, col: 0xffe066 }); self.hitFoe(u.owner, f, u.owner.atk * u.k, { noCrit: true }); }
      }
      return true;
    });
    this.moveShots(dt);
    S.foes.forEach(function (f) { if (!S.over) self.foeStep(f, dt); });
    if (S.over) return;
    if (time - S.snapAt > 66) { S.snapAt = time; this.sendSnap(); }
  },

  moveShots: function (dt) {
    var self = this, S = this.sim;
    S.projs = S.projs.filter(function (q) {
      q.x += q.vx * dt / 1000; q.y += q.vy * dt / 1000; q.life -= dt;
      var gone = q.life <= 0;
      if (q.mine) {
        var o = S.players[q.owner];
        self.liveFoes().forEach(function (f) {
          if (gone || q.hit[f.uid] || Math.hypot(q.x - f.x, q.y - f.y) > self.radius(f) + q.r) return;
          q.hit[f.uid] = true;
          self.hitFoe(o, f, q.base, { crit: q.sk.crit, big: q.big });
          if (q.sk.dot) { f.dotUntil = S.t + 5000; f.dotNext = S.t + 800; f.dotDmg = Math.max(1, Math.round(o.atk * 0.7)); f.dotOwner = q.owner; }
          if (!q.pierce) gone = true;
        });
      } else {
        for (var k in S.players) {
          var p = S.players[k];
          if (p.alive && !p.away && p.invUntil <= S.t && Math.hypot(q.x - p.x, q.y - p.y) <= ARENA.heroRadius + q.r) {
            gone = true; self.hurtPlayer(p, q.dmg, q.opt); break;
          }
        }
      }
      if (gone) self.ev({ e: "pend", id: q.id });
      return !gone;
    });
  },

  /* ---------------------------------------------------------------- the boss and their helpers */
  foeStep: function (f, dt) {
    var S = this.sim, t = S.t;
    if (f.hp <= 0 || f.stunUntil > t) return;
    if (f.act) {
      if (t >= f.act.at) { var a = f.act; f.act = null; a.fire(); if (!S.over) this.after(f, a); }
      return;
    }
    if (f.lectureUntil > t || f.windUntil > t) return;
    if (f.lectureUntil) { f.lectureUntil = 0; f.nextAt = t + 500; this.ev({ e: "shout", uid: f.uid, text: "...ANYWAY!", col: "#ffd866" }); }
    var alive = this.alive(); if (!alive.length) return;
    var taunt = alive.filter(function (p) { return p.tauntUntil > t; })[0];
    var near = taunt || this.nearestTarget(f, alive);
    var d = this.dist(near, f), sp = f.def.speed * (f.slowUntil > t ? 0.5 : 1) * (1 + (f.phase - 1) * 0.18);
    var dir = d > f.def.keep + 30 ? 1 : (d < f.def.keep - 50 && f.def.keep > 100 ? -1 : 0);
    var strafe = dir ? 0 : (Math.floor((t + f.uid * 700) / 1400) % 2 ? 0.55 : -0.55);                  // never just standing there
    var vx = (near.x - f.x) / (d || 1), vy = (near.y - f.y) / (d || 1);
    this.slide(f, f.x + (vx * dir - vy * strafe) * sp * dt / 1000, f.y + (vy * dir + vx * strafe) * sp * dt / 1000);
    f.flip = near.x < f.x;
    if (t >= f.nextAt) this.startMove(f, taunt || alive[Math.floor(Math.random() * alive.length)]);
  },
  nearestTarget: function (f, alive) { var self = this; return alive.reduce(function (m, p) { return !m || self.dist(p, f) < self.dist(m, f) ? p : m; }, null); },

  restMs: function (f) { var S = this.sim; return (650 + Math.random() * 450) * S.pace * (f.def.pace || 1) * S.ease.rest * S.ease.rage[f.phase - 1]; },

  // after an attack: a short opening to hit back, and in phase 2 sometimes a second attack straight after
  after: function (f, a) {
    var self = this, S = this.sim;
    if (a.move.type === "lecture") return;
    f.windUntil = S.t + (f.phase >= 3 ? 250 : 450);
    f.nextAt = S.t + this.restMs(f);
    if (a.move.then && f.phase >= 2 && !a.chained && Math.random() < S.ease.chain) {
      this.later(f.phase >= 3 ? 280 : 480, function () {
        var alive = self.alive();
        if (f.hp > 0 && !f.act && f.stunUntil <= S.t && alive.length && !S.over) { f.windUntil = 0; self.startMove(f, alive[Math.floor(Math.random() * alive.length)], a.move.then, true); }
      });
    }
  },

  startMove: function (f, tg, force, chained) {
    var self = this, S = this.sim, t = S.t, moves = f.def.moves, ids = Object.keys(moves), name = force;
    if (!name) {
      var pool = ids.filter(function (k) { return k !== f.last && !(moves[k].type === "heal" && f.hp > f.maxHp * 0.75) && !(moves[k].type === "lecture" && f.phase > 1); });
      if (!pool.length) pool = ids;
      var wt = function (k) { return f.phase >= 2 && moves[k].w2 ? moves[k].w2 : moves[k].w; };
      var r = Math.random() * pool.reduce(function (s, k) { return s + wt(k); }, 0);
      name = pool[pool.length - 1];
      for (var i = 0; i < pool.length; i++) { r -= wt(pool[i]); if (r <= 0) { name = pool[i]; break; } }
    }
    var m = moves[name]; if (!m) return;
    f.last = name;
    f.flip = tg.x < f.x;
    if (m.say) this.ev({ e: "shout", uid: f.uid, text: m.say, col: "#ffd866", voice: name });
    if (m.type === "lecture") {
      f.lectureUntil = t + m.ms;
      this.ev({ e: "shout", uid: f.uid, text: "", say: "SHE CANNOT STOP TALKING. +50% DAMAGE!" });
      return;
    }
    var wind = m.wind * S.ease.wind * (chained ? 0.8 : 1) * (f.phase >= 3 ? 0.88 : 1);
    var pow = S.pow * (f.weakUntil > t ? 0.5 : 1), dmg = (m.dmg || 0) * pow;
    var opt = { from: f, stun: m.stun, slow: m.slow, burn: m.burn, mock: m.mock };
    var tele = function (e) { self.ev(Object.assign({ e: "tele", uid: f.uid, ms: wind }, e)); };
    var inCircle = function (x, y, r) {
      self.ev({ e: "boom", x: x, y: y, r: r });
      self.alive().forEach(function (p) { if (Math.hypot(p.x - x, p.y - y) <= r + ARENA.heroRadius * 0.5) self.hurtPlayer(p, dmg, opt); });
    };
    var onLine = function (x1, y1, x2, y2, half) {
      var dx = x2 - x1, dy = y2 - y1, LL = dx * dx + dy * dy || 1;
      self.alive().forEach(function (p) {
        var u = Math.max(0, Math.min(1, ((p.x - x1) * dx + (p.y - y1) * dy) / LL));
        if (Math.hypot(p.x - (x1 + dx * u), p.y - (y1 + dy * u)) <= half) self.hurtPlayer(p, dmg, opt);
      });
    };
    var act = { at: t + wind, move: m, chained: chained, fire: null };
    var tx = tg.x, ty = tg.y;

    if (m.type === "shot") {
      var ang = Math.atan2(ty - f.y, tx - f.x), n = m.n + (f.phase >= 3 && m.n > 1 ? 2 : 0), gap = m.spread || 0.25;
      for (var s = 0; s < n; s++) { var a0 = ang + (s - (n - 1) / 2) * gap; tele({ shape: "line", x: f.x, y: f.y, x2: f.x + Math.cos(a0) * 260, y2: f.y + Math.sin(a0) * 260, w: m.r * 1.6 }); }
      act.fire = function () {
        for (var s = 0; s < n; s++) {
          var a = ang + (s - (n - 1) / 2) * gap, id = S.pid++, vx = Math.cos(a) * m.speed, vy = Math.sin(a) * m.speed;
          S.projs.push({ id: id, mine: false, x: f.x, y: f.y, vx: vx, vy: vy, life: 1500, dmg: dmg, r: m.r, opt: opt });
          self.ev({ e: "proj", id: id, x: f.x, y: f.y, tx: f.x + vx, ty: f.y + vy, sp: m.speed, life: 1500, art: m.art });
        }
        self.ev({ e: "anim", foe: f.uid, a: "attack" });
      };
    } else if (m.type === "circle") {
      var spots = m.all ? this.alive().map(function (p) { return { x: p.x, y: p.y }; }) : [{ x: tx, y: ty }];
      var extra = (m.rain || 0) + (m.all || m.rain ? ARENA.byPlayers.zones[ARENA.count(this.n)] + f.phase - 1 : 0);
      for (var z = 0; z < extra; z++) spots.push({ x: this.X0 + Math.random() * (this.X1 - this.X0), y: this.Y0 + Math.random() * (this.Y1 - this.Y0) });
      spots.forEach(function (q) { tele({ shape: "circle", x: q.x, y: q.y, r: m.r }); });
      act.fire = function () { self.ev({ e: "anim", foe: f.uid, a: "attack" }); spots.forEach(function (q) { inCircle(q.x, q.y, m.r); }); };
    } else if (m.type === "ring") {
      tele({ shape: "circle", x: f.x, y: f.y, r: m.r });
      act.fire = function () { self.ev({ e: "anim", foe: f.uid, a: "attack3" }); self.ev({ e: "shake" }); inCircle(f.x, f.y, m.r); };
    } else if (m.type === "melee") {
      var L = Math.hypot(tx - f.x, ty - f.y) || 1, reach = Math.min(L, m.r + 30), mx = f.x + (tx - f.x) / L * reach, my = f.y + (ty - f.y) / L * reach;
      tele({ shape: "circle", x: mx, y: my, r: m.r });
      act.fire = function () {
        self.ev({ e: "anim", foe: f.uid, a: "attack" });
        self.slide(f, f.x + (mx - f.x) * 0.6, f.y + (my - f.y) * 0.6);
        inCircle(mx, my, m.r);
      };
    } else if (m.type === "charge") {
      var L1 = Math.hypot(tx - f.x, ty - f.y) || 1, ex = this.clampX(f.x + (tx - f.x) / L1 * m.len), ey = this.clampY(f.y + (ty - f.y) / L1 * m.len);
      tele({ shape: "line", x: f.x, y: f.y, x2: ex, y2: ey, w: m.width });
      act.fire = function () {
        self.ev({ e: "anim", foe: f.uid, a: "run", ms: 260 });
        onLine(f.x, f.y, ex, ey, m.width / 2 + 6);
        if (!self.blocked(ex, ey)) { f.x = ex; f.y = ey; }
        self.ev({ e: "boom", x: ex, y: ey, r: 40 });
      };
    } else if (m.type === "lane") {
      var lanes = [ty];
      if (m.twice && f.phase >= 2) lanes.push(ty > (this.Y0 + this.Y1) / 2 ? ty - m.h * 1.6 : ty + m.h * 1.6);
      lanes.forEach(function (y) { tele({ shape: "lane", x: self.X0 - 16, y: y, x2: self.X1 + 16, h: m.h }); });
      act.fire = function () {
        self.ev({ e: "anim", foe: f.uid, a: "cast" }); self.ev({ e: "shake" });
        lanes.forEach(function (y) { self.ev({ e: "sweep", y: y, h: m.h }); });
        self.alive().forEach(function (p) { if (lanes.some(function (y) { return Math.abs(p.y - y) <= m.h / 2 + 6; })) self.hurtPlayer(p, dmg, opt); });
      };
    } else if (m.type === "safe") {
      var safe = { x: this.X0 + 90 + Math.random() * (this.X1 - this.X0 - 180), y: this.Y0 + 60 + Math.random() * (this.Y1 - this.Y0 - 100) };
      if (this.blocked(safe.x, safe.y)) safe = { x: this.X0 + 110, y: this.Y0 + 80 };
      tele({ shape: "safe", x: safe.x, y: safe.y, r: m.r, note: "GET INTO THE GREEN CIRCLE!" });
      act.fire = function () {
        self.ev({ e: "anim", foe: f.uid, a: "cast" }); self.ev({ e: "shake" }); self.ev({ e: "flash" });
        self.alive().forEach(function (p) { if (Math.hypot(p.x - safe.x, p.y - safe.y) > m.r) self.hurtPlayer(p, dmg, opt); });
      };
    } else if (m.type === "heal") {
      act.heal = true; act.taken = 0;
      tele({ shape: "heal", x: f.x, y: f.y, r: 40, note: "HIT HIM TO STOP THE SHAKE!" });
      act.fire = function () { var h = Math.round(f.maxHp * m.pct); f.hp = Math.min(f.maxHp, f.hp + h); self.ev({ e: "shout", uid: f.uid, text: "+" + h + " HP", col: "#7be08a" }); };
    } else if (m.type === "timing") {
      var slot = tg.slot;
      tele({ shape: "timing", slot: slot, x: tx, y: ty, r: 30, note: "PRESS DODGE AT THE LAST MOMENT!" });
      act.fire = function () {
        var p = S.players[slot]; if (!p || !p.alive) return;
        var judge = function () {
          if (S.t - p.dodgeAt <= ARENA.dodge.perfect + ARENA.lagGrace * 2) { self.txt(slot, "PERFECT!", "#7be08a"); p.critNext = true; }
          else { p.invUntil = 0; self.hurtPlayer(p, dmg, opt); }
        };
        self.ev({ e: "anim", foe: f.uid, a: "attack" });
        if (COOP.on && slot !== self.me) self.later(ARENA.lagGrace, judge); else judge();
      };
    } else if (m.type === "mash") {
      var who = tg.slot;
      tele({ shape: "circle", slot: who, x: tx, y: ty, r: 34, note: "MASH THE ATTACK BUTTON TO LIFT IT!" });
      act.fire = function () {
        var p = S.players[who]; if (!p || !p.alive) return;
        var need = Math.round((m.need + (f.phase - 1) * 2) * S.ease.mash);
        p.mash = { count: 0, need: need, until: S.t + m.ms, dmg: dmg, from: f };
        p.stunUntil = S.t + m.ms;
        self.ev({ e: "anim", foe: f.uid, a: "cast" });
        self.ev({ e: "mash", slot: who, count: 0, need: need });
      };
    }
    f.act = act;
  },

  /* ---------------------------------------------------------------- the picture, and the end */
  playerRow: function (p) {
    var t = this.sim.t, sk = ARENA.skills[p.hero] || [];
    var fl = (p.alive ? 1 : 0) | (p.stunUntil > t ? 2 : 0) | (p.invUntil > t ? 4 : 0) | (p.burnUntil > t ? 8 : 0) | (p.slowUntil > t ? 32 : 0) |
      (p.takeUntil > t && p.takeMult < 1 ? 64 : 0) | (p.flip ? 128 : 0) | (p.away ? 256 : 0) | (p.mash ? 512 : 0);
    return [p.slot, Math.round(p.x), Math.round(p.y), p.hp, fl, sk.map(function (s, i) { return Math.max(0, Math.round(((p.cd[i] || 0) - t) / 50) * 50); }),
      p.maxHp, Math.round(Math.max(0, p.dodgeCd - t)), Math.round(p.rev / ARENA.revive.ms * 100)];
  },
  foeRow: function (f) {
    var t = this.sim.t;
    var fl = (f.hp > 0 ? 1 : 0) | (f.stunUntil > t ? 2 : 0) | (f.lectureUntil > t ? 16 : 0) | (f.slowUntil > t ? 32 : 0) | (f.act ? 64 : 0) | (f.flip ? 128 : 0);
    return [f.uid, Math.round(f.x), Math.round(f.y), Math.round(f.hp), fl, Math.round(f.brk / this.brkMax(f) * 100)];
  },
  snapshot: function () {
    var self = this;
    return { k: "asn", pl: this.players().map(function (p) { return self.playerRow(p); }), f: this.sim.foes.map(function (f) { return self.foeRow(f); }) };
  },
  sendSnap: function () {
    var S = this.sim;
    if (!COOP.on || !COOP.link) { S.out.length = 0; return; }
    var m = this.snapshot(); m.ev = S.out.splice(0);
    COOP.link.all(m);
  },

  end: function (win) {
    var S = this.sim; if (S.over) return;
    S.over = true;
    var rows = this.list.filter(function (q) { return !q.away; }).map(function (q) {
      var s = S.stats[q.slot] || { dmg: 0, taken: 0 }, pp = COOP.on ? COOP.players.filter(function (x) { return x.slot === q.slot; })[0] : null;
      return { slot: q.slot, name: (pp && pp.name) || q.name || q.hero, hero: q.hero, dmg: s.dmg, taken: s.taken };
    });
    var mvp = rows.slice().sort(function (a, c) { return c.dmg - a.dmg; })[0];
    this.applySnap(this.snapshot());
    this.ev({ e: "end", win: win, rows: rows, mvp: mvp && mvp.dmg > 0 ? mvp.slot : -1 });
    this.sendSnap();
  }
});
