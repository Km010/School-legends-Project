// arena-sim.js - the rules of the real-time boss fight. They run on the HOST only (scene-arena.js sends the result to everybody).
// Times are in milliseconds of fight time (sim.t). Positions are where a friend's feet stand.

Object.assign(ArenaScene.prototype, {
  initSim: function () {
    var self = this, n = this.n, b0 = this.bv;
    var S = this.sim = { t: 0, over: false, projs: [], timers: [], turrets: [], out: [], pid: 1, stats: {}, players: {}, snapAt: 0, loveAt: 3000, burnAt: 1000 };
    S.pow = this.diff.power * 0.7 * ARENA.dmg(n);          // how hard everything she does hits
    S.pace = ARENA.pace(n);
    var hp = ARENA.bossHp(this.diff, n);
    S.boss = { x: b0.x, y: b0.y, hp: hp, maxHp: hp, phase2: false, act: null, nextAt: 3500, last: "", stunUntil: 0, slowUntil: 0, weakUntil: 0, exposedUntil: 0, exposedMult: 1, lectureUntil: 0, dotUntil: 0, dotNext: 0, dotDmg: 0, flip: true };
    this.list.forEach(function (q) {
      var v = self.view[q.slot], h = D.heroes[q.hero];
      S.players[q.slot] = { slot: q.slot, hero: q.hero, name: v.name, x: v.x, y: v.y, hp: h.hp, maxHp: h.hp, atk: h.atk, alive: !q.away, away: !!q.away, flip: false, cd: {},
        stunUntil: 0, invUntil: 0, burnUntil: 0, dmgUntil: 0, dmgMult: 1, takeUntil: 0, takeMult: 1, spdUntil: 0, reflectUntil: 0, critNext: false, tauntUntil: 0, madUntil: 0, trainUntil: 0, forgeUntil: 0, forgeMult: 1 };
      S.stats[q.slot] = { dmg: 0, taken: 0 };
    });
    var meily = S.players[(this.list.filter(function (q) { return q.hero === "meily" && !q.away; })[0] || {}).slot];
    if (meily && D.boss.girl) { meily.invUntil = 6000; S.love = true; }                 // Rainbow Love Mode: she is a girl
  },

  /* ---------------------------------------------------------------- small helpers */
  dist: function (a, b) { return Math.hypot(a.x - b.x, a.y - b.y); },
  alive: function () { var S = this.sim; return Object.keys(S.players).map(function (k) { return S.players[k]; }).filter(function (p) { return p.alive && !p.away; }); },
  later: function (ms, fn) { this.sim.timers.push({ at: this.sim.t + ms, fn: fn }); },
  numAt: function (x, y, v, c, big) { this.ev({ e: "num", x: x, y: y, v: v, c: c, big: big }); },

  /* ---------------------------------------------------------------- hits */
  hitBoss: function (p, base, opt) {
    var S = this.sim, b = S.boss, t = S.t; opt = opt || {};
    if (S.over || b.hp <= 0) return 0;
    var m = (p.dmgUntil > t ? p.dmgMult : 1) * (p.forgeUntil > t ? p.forgeMult : 1) * (b.exposedUntil > t ? b.exposedMult : 1) * (b.lectureUntil > t ? 1.5 : 1);
    if (p.hero === "auto" && (p.hp <= p.maxHp / 2 || p.madUntil > t)) m *= 1.3;
    var crit = !opt.noCrit && (p.critNext || (opt.crit && Math.random() < opt.crit));
    if (crit) { m *= 2; p.critNext = false; }
    var dmg = Math.max(1, Math.round(base * m));
    b.hp = Math.max(0, b.hp - dmg);
    S.stats[p.slot].dmg += dmg;
    this.numAt(b.x + (Math.random() * 30 - 15), b.y - 90, dmg, crit ? "#ffd866" : "#ffffff", crit);
    this.ev({ e: "hit", who: "b" });
    if (!b.phase2 && b.hp <= b.maxHp / 2 && b.hp > 0) {
      b.phase2 = true; b.nextAt = Math.max(b.nextAt, t + 900);
      this.ev({ e: "shout", text: "UNIT TEST!", col: "#ff8a80", say: "NETTE GETS SERIOUS! SHE IS FASTER AND THE EXAM IS BACK." });
    }
    if (b.hp <= 0) this.end(true);
    return dmg;
  },

  hurtPlayer: function (p, dmg, opt) {
    var S = this.sim, t = S.t; opt = opt || {};
    if (!p || !p.alive || p.away || S.over) return;
    if (!opt.noGuard) {                                  // Manggon's Bodyguard: a hit on a friend near him lands on him
      var gd = ARENA.guard[this.diffKey] || 135, mg = null, k;
      for (k in S.players) { var q = S.players[k]; if (q.hero === "manggon" && q.alive && !q.away && q !== p && this.dist(q, p) <= gd) mg = q; }
      if (mg) { p = mg; this.ev({ e: "txt", slot: mg.slot, text: "GUARD!", col: "#9ad0ff" }); }
    }
    if (p.invUntil > t) { this.ev({ e: "txt", slot: p.slot, text: "SAFE", col: "#9ad0ff" }); return; }
    var d = dmg * (p.takeUntil > t ? p.takeMult : 1);
    if (p.reflectUntil > t) { var back = Math.round(d * 0.45); d -= back; this.hitBoss(p, back, { noCrit: true }); }
    d = Math.max(1, Math.round(d));
    p.hp = Math.max(0, p.hp - d);
    S.stats[p.slot].taken += d;
    this.numAt(p.x, p.y - 20, d, "#ff6b6b");
    this.ev({ e: "hit", who: p.slot });
    if (p.hp <= 0) {
      p.alive = false; p.burnUntil = 0;
      this.ev({ e: "txt", slot: p.slot, text: "KNOCKED OUT!", col: "#ff8a80" });
      if (!this.alive().length) this.end(false);
    }
  },

  heal: function (p, n) {
    if (!p || !p.alive || p.away) return;
    var before = p.hp; p.hp = Math.min(p.maxHp, p.hp + n);
    if (p.hp > before) this.ev({ e: "heal", who: p.slot, v: Math.round(p.hp - before) });
  },

  shootBoss: function (p, sk) {
    var S = this.sim, b = S.boss, id = S.pid++;
    var tx = b.x, ty = b.y, L = this.dist(p, b) || 1, sp = sk.speed, life = Math.min(sk.range, L + 120) / sp * 1000;
    if (sk.pierce) life = sk.range / sp * 1000;
    S.projs.push({ id: id, mine: true, owner: p.slot, x: p.x, y: p.y, vx: (tx - p.x) / L * sp, vy: (ty - p.y) / L * sp, life: life, base: p.atk * sk.k, pierce: !!sk.pierce, hit: false, r: 14, sk: sk });
    this.ev({ e: "proj", id: id, x: p.x, y: p.y, tx: tx, ty: ty, sp: sp, life: life, art: sk.art, mine: true });
  },

  /* ---------------------------------------------------------------- a friend uses a skill */
  useSkill: function (slot, i) {
    var self = this, S = this.sim, p = S.players[slot], t = S.t, b = S.boss;
    if (!p || S.over || !p.alive || p.away || p.stunUntil > t) return;
    var sk = (ARENA.skills[p.hero] || [])[i];
    if (!sk || (p.cd[i] || 0) > t) return;
    var deny = function (why) { self.ev({ e: "deny", slot: slot, i: i, why: why }); };
    var far = this.dist(p, b), base = p.atk * (sk.k || 0), dmgPos = b.hp > 0;
    var ok = true;
    switch (sk.type) {
      case "melee":
        if (far > sk.range + ARENA.bossRadius) return deny("TOO FAR");
        if (sk.train && p.trainUntil > t) base *= 1.4;
        this.hitBoss(p, base, { crit: sk.crit });
        break;
      case "shot": this.shootBoss(p, sk); break;
      case "aoe":
        if (sk.needs === "mad" && !(p.hp <= p.maxHp / 2 || p.madUntil > t)) return deny("NEEDS MAD");
        if (sk.r < 900 && far > sk.r + ARENA.bossRadius + 40) return deny("TOO FAR");
        this.ev({ e: "boom", x: b.x, y: b.y, r: Math.min(sk.r, 200), col: 0xffd866 });
        this.hitBoss(p, base);
        if (sk.heal) { this.heal(p, sk.heal); var ally = this.lowest(p, 220); if (ally && ally !== p) this.heal(ally, sk.heal); }
        break;
      case "dash":
        var L = far || 1, go = Math.min(sk.dist, Math.max(0, L - 60)), nx = p.x + (b.x - p.x) / L * go, ny = p.y + (b.y - p.y) / L * go;
        if (!this.blocked(nx, ny)) { p.x = nx; p.y = ny; }
        this.ev({ e: "tp", slot: slot, x: p.x, y: p.y });
        if (sk.dodge) p.invUntil = Math.max(p.invUntil, t + sk.dodge * 1000);
        if (this.dist(p, b) <= ARENA.bossRadius + 70) this.hitBoss(p, base);
        break;
      case "push":
        if (far > 200) return deny("TOO FAR");
        var L2 = far || 1, bx = b.x + (b.x - p.x) / L2 * sk.dist, by = b.y + (b.y - p.y) / L2 * sk.dist;
        if (!this.blocked(bx, b.y)) b.x = bx; if (!this.blocked(b.x, by)) b.y = by;
        this.hitBoss(p, base);
        break;
      case "debuff":
        if (sk.range && far > sk.range + ARENA.bossRadius) return deny("TOO FAR");
        if (sk.what === "stun") { b.stunUntil = t + sk.dur * 1000; b.act = null; b.nextAt = Math.max(b.nextAt, t + sk.dur * 1000 + 400); this.ev({ e: "shout", text: "STUNNED!", col: "#9a9aff" }); }
        else if (sk.what === "weak") { b.weakUntil = t + sk.dur * 1000; this.ev({ e: "shout", text: "SOFTER HITS", col: "#c8a2ff" }); }
        else if (sk.what === "exposed") { b.exposedUntil = t + sk.dur * 1000; b.exposedMult = sk.mult; this.ev({ e: "shout", text: "+" + Math.round((sk.mult - 1) * 100) + "% DAMAGE", col: "#ffd866" }); }
        else if (sk.what === "slime") { b.slowUntil = t + sk.dur * 1000; b.weakUntil = t + sk.dur * 1000; if (sk.heal) this.heal(p, sk.heal); this.ev({ e: "shout", text: "SLIMED!", col: "#7be08a" }); }
        if (sk.also === "exposed") { b.exposedUntil = t + sk.alsoDur * 1000; b.exposedMult = sk.mult; }
        break;
      case "self":
        if (sk.what === "dmg") { p.dmgUntil = t + sk.dur * 1000; p.dmgMult = sk.mult; this.ev({ e: "txt", slot: slot, text: "x" + sk.mult + " DAMAGE!", col: "#ff8a80" }); }
        else if (sk.what === "tea") { this.heal(p, this.diff.hell ? sk.heal / 2 : sk.heal); p.critNext = true; this.ev({ e: "txt", slot: slot, text: "NEXT HIT CRITS", col: "#ffd866" }); }
        else if (sk.what === "reflect") { p.reflectUntil = t + sk.dur * 1000; this.ev({ e: "txt", slot: slot, text: "BLOW BACK!", col: "#c8a2ff" }); }
        else if (sk.what === "train") { p.trainUntil = t + sk.dur * 1000; this.ev({ e: "txt", slot: slot, text: "HAND +40%", col: "#ffd866" }); }
        else if (sk.what === "gold") { p.takeUntil = t + sk.dur * 1000; p.takeMult = sk.mult; p.spdUntil = t + sk.dur * 1000; this.ev({ e: "txt", slot: slot, text: "GOLDEN BODY", col: "#ffd866" }); }
        break;
      case "team":
        if (sk.what === "forge") {
          var kinds = [["SWORD", 1.44, 1], ["AXE", 1.44, 1], ["SHIELD", 1, 0.7]], pick = kinds[Math.floor(Math.random() * 3)];
          this.alive().forEach(function (q) { if (pick[1] > 1) { q.forgeUntil = t + sk.dur * 1000; q.forgeMult = pick[1]; } else { q.takeUntil = t + sk.dur * 1000; q.takeMult = pick[2]; } self.ev({ e: "txt", slot: q.slot, text: pick[0] + "!", col: "#ffd866" }); });
        } else if (sk.what === "recharge") {
          Object.keys(S.players).forEach(function (k) { if (+k !== slot) S.players[k].cd = {}; });
          this.ev({ e: "txt", slot: slot, text: "SKILLS READY!", col: "#7be08a" });
        } else if (sk.what === "purify") {
          this.alive().forEach(function (q) { if (self.dist(p, q) <= 260) { q.burnUntil = 0; q.stunUntil = 0; } });
          this.ev({ e: "txt", slot: slot, text: "PURIFIED", col: "#c8a2ff" });
        }
        break;
      case "heal":
        var tg = this.lowest(p, sk.range || 300, true);
        if (!tg) return deny("NOBODY HURT");
        this.heal(tg, this.diff.hell ? Math.round(sk.hp / 2) : sk.hp);
        break;
      case "revive":
        var dead = Object.keys(S.players).map(function (k) { return S.players[k]; }).filter(function (q) { return !q.alive && !q.away; })[0];
        if (!dead) return deny("NOBODY DOWN");
        dead.alive = true; dead.hp = Math.round(dead.maxHp * (this.diff.hell ? 0.2 : sk.pct)); dead.invUntil = t + 1800; dead.stunUntil = 0;
        this.ev({ e: "txt", slot: dead.slot, text: "BACK UP!", col: "#7be08a" });
        break;
      case "turret":
        S.turrets.push({ x: p.x, y: p.y, until: t + sk.dur * 1000, next: t + 600, owner: p, k: sk.k, r: sk.r });
        this.ev({ e: "boom", x: p.x, y: p.y, r: 30, col: 0xffe066 });
        this.ev({ e: "txt", slot: slot, text: "DOG SHOCKER!", col: "#ffe066" });
        break;
      case "taunt":
        p.tauntUntil = t + sk.dur * 1000;
        this.ev({ e: "txt", slot: slot, text: "LEK!", col: "#ffd866" });
        for (var j = 1; j <= 3; j++) this.later(j * 1400, function () { if (b.hp > 0) self.hitBoss(p, base, { noCrit: true }); });
        break;
    }
    p.cd[i] = t + sk.cd * 1000;
  },

  lowest: function (p, range, hurtOnly) {
    var best = null, S = this.sim, self = this;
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
    var t = S.t, b = S.boss;
    // the others' pictures follow what the host knows; players who left stop being part of the fight
    Object.keys(S.players).forEach(function (k) {
      var p = S.players[k], v = self.view[k];
      if (COOP.on && !p.away) { var cp = COOP.players.filter(function (x) { return x.slot === p.slot; })[0]; if (cp && cp.away) { p.away = true; p.alive = false; v.img.setVisible(false); v.shadow.setVisible(false); v.tag.setVisible(false); if (!self.alive().length) self.end(false); } }
      if (+k !== self.me) { v.tx = p.x; v.ty = p.y; v.flip = p.flip; }
      v.hp = p.hp; v.maxHp = p.maxHp; v.alive = p.alive; v.away = p.away;
      v.flags = (p.alive ? 1 : 0) | (p.stunUntil > t ? 2 : 0) | (p.invUntil > t ? 4 : 0) | (p.burnUntil > t ? 8 : 0) | (p.spdUntil > t ? 32 : 0);
      if (+k === self.me) { var sk = ARENA.skills[p.hero] || []; sk.forEach(function (s, i) { var left = (p.cd[i] || 0) - t; if (left > 0) self.cd[i] = self.time.now + left; else if ((self.cd[i] || 0) > self.time.now + 250) delete self.cd[i]; }); }
    });
    var bv = this.bv; bv.tx = b.x; bv.ty = b.y; bv.hp = b.hp; bv.maxHp = b.maxHp; bv.flip = b.flip;
    bv.flags = (b.stunUntil > t ? 2 : 0) | (b.lectureUntil > t ? 16 : 0) | (b.slowUntil > t ? 32 : 0);

    // timers, burning, Love Mode, the Dog Shocker, the shots
    S.timers = S.timers.filter(function (x) { if (t >= x.at) { x.fn(); return false; } return true; });
    if (t >= S.burnAt) { S.burnAt = t + 1000; this.alive().forEach(function (p) { if (p.burnUntil > t) self.hurtPlayer(p, Math.max(1, Math.round(2 * S.pow)), { noGuard: true }); }); }
    if (b.dotUntil > t && t >= b.dotNext) { b.dotNext = t + 1000; var owner = S.players[b.dotOwner]; if (owner && b.hp > 0) this.hitBoss(owner, b.dotDmg, { noCrit: true }); }
    if (S.love && t >= S.loveAt) { S.loveAt = t + 3000; this.alive().forEach(function (p) { self.heal(p, 1); }); }
    S.turrets = S.turrets.filter(function (u) {
      if (t > u.until) return false;
      if (t >= u.next) { u.next = t + 1000; if (self.dist(u, b) <= u.r + ARENA.bossRadius) { self.ev({ e: "boom", x: b.x, y: b.y, r: 40, col: 0xffe066 }); self.hitBoss(u.owner, u.owner.atk * u.k, { noCrit: true }); } }
      return true;
    });
    this.moveShots(dt);
    this.bossStep(dt);
    if (S.over) return;
    if (time - S.snapAt > 80) { S.snapAt = time; this.sendSnap(); }
  },

  moveShots: function (dt) {
    var self = this, S = this.sim, b = S.boss;
    S.projs = S.projs.filter(function (q) {
      q.x += q.vx * dt / 1000; q.y += q.vy * dt / 1000; q.life -= dt;
      var gone = q.life <= 0;
      if (q.mine) {
        if (!q.hit && b.hp > 0 && Math.hypot(q.x - b.x, q.y - b.y) <= ARENA.bossRadius + q.r) {
          q.hit = true;
          var o = S.players[q.owner];
          if (o) { self.hitBoss(o, q.base, { crit: q.sk.crit }); if (q.sk.dot) { b.dotUntil = S.t + 6000; b.dotNext = S.t + 1000; b.dotDmg = Math.max(1, Math.round(o.atk * 0.6)); b.dotOwner = q.owner; } }
          if (!q.pierce) gone = true;
        }
      } else {
        for (var k in S.players) {
          var p = S.players[k];
          if (!q.done && p.alive && !p.away && Math.hypot(q.x - p.x, q.y - p.y) <= ARENA.heroRadius + q.r) {
            q.done = true; self.hurtPlayer(p, q.dmg); if (q.after) q.after(p); gone = true; break;
          }
        }
      }
      if (gone) self.ev({ e: "pend", id: q.id });
      return !gone;
    });
  },

  /* ---------------------------------------------------------------- Teacher Nette */
  bossStep: function (dt) {
    var S = this.sim, b = S.boss, t = S.t;
    if (b.hp <= 0) return;
    if (b.stunUntil > t) return;
    if (b.act) { if (t >= b.act.at) { var a = b.act; b.act = null; a.fire(); b.nextAt = t + this.restMs(); } return; }
    if (b.lectureUntil > t) return;
    if (b.lectureUntil && b.lectureUntil <= t) { b.lectureUntil = 0; b.nextAt = t + 600; this.ev({ e: "shout", text: "...ANYWAY!", col: "#ffd866" }); }
    var alive = this.alive(); if (!alive.length) return;
    var near = alive.reduce(function (m, p) { return !m || Math.hypot(p.x - b.x, p.y - b.y) < Math.hypot(m.x - b.x, m.y - b.y) ? p : m; }, null);
    var d = Math.hypot(near.x - b.x, near.y - b.y), sp = ARENA.bossSpeed * (b.slowUntil > t ? 0.5 : 1) * (b.phase2 ? 1.25 : 1) * (S.pace < 1 ? 1.1 : 1);
    var dir = d > 230 ? 1 : (d < 120 ? -1 : 0);                  // she likes to stand a few steps away
    if (dir) {
      var vx = (near.x - b.x) / (d || 1) * dir, vy = (near.y - b.y) / (d || 1) * dir;
      var nx = b.x + vx * sp * dt / 1000, ny = b.y + vy * sp * dt / 1000;
      if (!this.blocked(nx, b.y)) b.x = nx; if (!this.blocked(b.x, ny)) b.y = ny;
    }
    b.flip = near.x > b.x ? true : false;
    if (t >= b.nextAt) this.startMove(alive);
  },

  restMs: function () { var S = this.sim; return (1700 + Math.random() * 600) * S.pace * (S.boss.phase2 ? 0.72 : 1); },

  pickTarget: function (alive) {
    var S = this.sim, t = S.t, taunt = alive.filter(function (p) { return p.tauntUntil > t; })[0];
    return taunt || alive[Math.floor(Math.random() * alive.length)];
  },

  tele: function (e, ms, fire, extra) {
    var S = this.sim, b = S.boss;
    this.ev(Object.assign({ e: "tele", ms: ms }, e, extra || {}));
    b.act = { at: S.t + ms, fire: fire };
  },

  startMove: function (alive) {
    var self = this, S = this.sim, b = S.boss, t = S.t, pow = S.pow, ph2 = b.phase2;
    var hasRemark = alive.some(function (p) { return p.hero === "auto" || p.hero === "pk"; });
    var moves = [["physics", 3], ["chem", 3], ["bio", 2], ["quiz", 3], ["homework", 2], ["remark", hasRemark ? 2 : 0], ["lecture", ph2 ? 0 : 1], ["exam", ph2 ? 5 : 2]]
      .filter(function (m) { return m[1] > 0 && m[0] !== b.last; });
    var sum = moves.reduce(function (s, m) { return s + m[1]; }, 0), r = Math.random() * sum, move = moves[0][0];
    for (var i = 0; i < moves.length; i++) { r -= moves[i][1]; if (r <= 0) { move = moves[i][0]; break; } }
    b.last = move;
    var tg = this.pickTarget(alive), weak = b.weakUntil > t ? 0.5 : 1, tx = tg.x, ty = tg.y;
    var hitAround = function (x, y, r2, dmg, after) { self.ev({ e: "boom", x: x, y: y, r: r2 }); self.alive().forEach(function (p) { if (Math.hypot(p.x - x, p.y - y) <= r2 + ARENA.heroRadius * 0.6) { self.hurtPlayer(p, dmg * weak); if (after) after(p); } }); };
    var shot = function (x2, y2, dmg, art, spd, r2, after) {
      var id = S.pid++, L = Math.hypot(x2 - b.x, y2 - b.y) || 1;
      S.projs.push({ id: id, mine: false, x: b.x, y: b.y, vx: (x2 - b.x) / L * spd, vy: (y2 - b.y) / L * spd, life: 1500, dmg: dmg * weak, r: r2, after: after });
      self.ev({ e: "proj", id: id, x: b.x, y: b.y, tx: x2, ty: y2, sp: spd, life: 1500, art: art });
    };

    if (move === "physics") {
      this.tele({ shape: "line", x: b.x, y: b.y, x2: tx, y2: ty, w: 30, name: "physics", say: "PHYSICS!" }, 800, function () { shot(tx, ty, 11 * pow, "book", 460, 16); });
    } else if (move === "chem") {
      this.tele({ shape: "circle", x: tx, y: ty, r: 78, name: "chem", say: "CHEMICAL!" }, 1050, function () { hitAround(tx, ty, 78, 6 * pow, function (p) { p.burnUntil = S.t + 3200; }); });
    } else if (move === "bio") {
      this.tele({ shape: "circle", x: tx, y: ty, r: 62, name: "bio", say: "BIOLOGY!" }, 750, function () { hitAround(tx, ty, 62, 4 * pow, function (p) { p.stunUntil = S.t + 1300; self.ev({ e: "txt", slot: p.slot, text: "SCREAM!", col: "#c8a2ff" }); }); });
    } else if (move === "quiz") {
      var L = Math.hypot(tx - b.x, ty - b.y) || 1, ex = b.x + (tx - b.x) / L * 320, ey = b.y + (ty - b.y) / L * 320;
      this.tele({ shape: "line", x: b.x, y: b.y, x2: ex, y2: ey, w: 70, name: "quiz", say: "POP QUIZ!" }, 800, function () {
        var x1 = b.x, y1 = b.y, dx = ex - x1, dy = ey - y1, LL = dx * dx + dy * dy || 1;
        self.alive().forEach(function (p) { var u = Math.max(0, Math.min(1, ((p.x - x1) * dx + (p.y - y1) * dy) / LL)); if (Math.hypot(p.x - (x1 + dx * u), p.y - (y1 + dy * u)) <= 38) self.hurtPlayer(p, 9 * pow * weak); });
        if (!self.blocked(ex, ey)) { b.x = ex; b.y = ey; } self.ev({ e: "boom", x: ex, y: ey, r: 40 });
      });
    } else if (move === "homework") {
      this.tele({ shape: "circle", x: b.x, y: b.y, r: 160, name: "homework", say: "HOMEWORK!" }, 950, function () { hitAround(b.x, b.y, 160, 6 * pow); self.cameras.main.shake(150, 0.004); });
    } else if (move === "remark") {
      var vic = alive.filter(function (p) { return p.hero === "auto"; })[0] || alive.filter(function (p) { return p.hero === "pk"; })[0] || tg;
      this.tele({ shape: "line", x: b.x, y: b.y, x2: vic.x, y2: vic.y, w: 16, name: "remark", say: "SMART REMARK" }, 450, function () {
        shot(vic.x, vic.y, 4 * pow, "talk", 620, 12, function (p) {
          if (p.hero === "auto") { p.madUntil = S.t + 8000; self.ev({ e: "txt", slot: p.slot, text: "MAD!", col: "#ff8a80" }); }
          if (p.hero === "pk") { p.dmgUntil = S.t + 6000; p.dmgMult = 1.5; self.ev({ e: "txt", slot: p.slot, text: "MELTDOWN!", col: "#ff8a80" }); }
        });
      });
    } else if (move === "lecture") {
      b.lectureUntil = t + 3800; b.act = null;
      this.ev({ e: "shout", text: "LECTURE!", col: "#ffd866", say: "NETTE CANNOT STOP TALKING. SHE TAKES +50% DAMAGE!" });
      try { VOICE.say("nette", "lecture"); } catch (e) { }
    } else {
      var spots = alive.map(function (p) { return { x: p.x, y: p.y }; });
      for (var z = 0; z < ARENA.byPlayers.zones[ARENA.count(this.n)]; z++) spots.push({ x: this.X0 + Math.random() * (this.X1 - this.X0), y: this.Y0 + Math.random() * (this.Y1 - this.Y0) });
      var dmg = 10 * pow * (ph2 ? 1.25 : 1);
      this.tele({ shape: "circle", x: spots[0].x, y: spots[0].y, r: 95, name: "exam", say: "EXAM TIME!", note: "EXAM! GET OUT OF THE RED CIRCLES!" }, 2300, function () { spots.forEach(function (s) { hitAround(s.x, s.y, 95, dmg); }); });
      spots.slice(1).forEach(function (s) { self.ev({ e: "tele", shape: "circle", x: s.x, y: s.y, r: 95, ms: 2300 }); });
    }
  },

  /* ---------------------------------------------------------------- the picture, and the end */
  sendSnap: function () {
    var S = this.sim, t = S.t, b = S.boss;
    if (!COOP.on || !COOP.link) { S.out.length = 0; return; }
    var pl = Object.keys(S.players).map(function (k) {
      var p = S.players[k], sk = ARENA.skills[p.hero] || [];
      var fl = (p.alive ? 1 : 0) | (p.stunUntil > t ? 2 : 0) | (p.invUntil > t ? 4 : 0) | (p.burnUntil > t ? 8 : 0) | (p.spdUntil > t ? 32 : 0) | (p.flip ? 128 : 0) | (p.away ? 256 : 0);
      return [p.slot, Math.round(p.x), Math.round(p.y), p.hp, fl, sk.map(function (s, i) { return Math.max(0, Math.round(((p.cd[i] || 0) - t) / 50) * 50); }), p.maxHp];
    });
    COOP.link.all({ k: "asn", pl: pl, b: [Math.round(b.x), Math.round(b.y), Math.round(b.hp), b.maxHp, (b.stunUntil > t ? 2 : 0) | (b.lectureUntil > t ? 16 : 0) | (b.slowUntil > t ? 32 : 0), b.flip ? 1 : 0], ev: S.out.splice(0) });
  },

  end: function (win) {
    var S = this.sim; if (S.over) return;
    S.over = true;
    var rows = this.list.filter(function (q) { return !q.away; }).map(function (q) {
      var s = S.stats[q.slot] || { dmg: 0, taken: 0 }, pp = COOP.on ? COOP.players.filter(function (x) { return x.slot === q.slot; })[0] : null;
      return { slot: q.slot, name: (pp && pp.name) || q.name || q.hero, hero: q.hero, dmg: s.dmg, taken: s.taken };
    });
    var mvp = rows.slice().sort(function (a, c) { return c.dmg - a.dmg; })[0];
    this.ev({ e: "end", win: win, rows: rows, mvp: mvp && mvp.dmg > 0 ? mvp.slot : -1 });
    this.sendSnap();
  }
});
