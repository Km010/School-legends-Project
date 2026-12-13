// anim-battle.js - how the fighters MOVE in a fight (no particles here). It changes no rule and delays nothing.
//   drop-in entrance, a bouncing hop for whoever has the turn, a walking waddle, wind-up and follow-through
//   on attacks, knock-back when hit, falling over when knocked out, getting up again, victory jumps, a slump.
//
// How it stays out of the way: the game's own tweens (breathing, hit shake, lunge, hop, walking) are never
// touched. The extra motion is added just before the picture is drawn ("prerender") and taken off again just
// after ("render"), so the game only ever sees its own clean positions, sizes, angles and see-through values.

(function () {
  var P = BattleScene.prototype;
  var PI = Math.PI;
  var low = function () { return typeof FX !== "undefined" && FX.low; };
  var sign = function (n) { return n > 0 ? 1 : (n < 0 ? -1 : 0); };
  // 0 -> 1 -> 0 while k goes from 0 to 1, and nothing outside that
  var bump = function (k) { return k > 0 && k < 1 ? Math.sin(k * PI) : 0; };

  /* ================= the motions. m = the motion, k = how far along (0..1), o = what to add ================= */
  var squash = function (o, s) { o.sy *= 1 - s; o.sx *= 1 + s * 0.85; };     // s < 0 = stretch

  var MOVES = {
    // fall in from above, land with a squash (hidden until it starts)
    enter: function (m, k, o) {
      if (k < 0.62) {
        var f = Math.max(0, k) / 0.62;
        o.dy -= m.h * (1 - f * f);
        squash(o, -0.13 * f);
        o.a *= Math.min(1, f * 2.5);
      } else squash(o, 0.2 * bump((k - 0.62) / 0.38));
    },
    // on top of the game's lunge: pull back, lean into the hit, settle
    strike: function (m, k, o) {
      var w = bump(k / 0.18), s = bump((k - 0.14) / 0.46), f = bump((k - 0.6) / 0.4);
      var go = -m.pull * w + 7 * s - 5 * f;
      o.dx += m.vx * go;
      o.dy += m.vy * go * 0.7;
      o.rot += m.dir * (-7 * w + 14 * s - 4 * f);
      squash(o, 0.1 * w - 0.08 * s + 0.09 * f);
    },
    // knocked back from a hit, then spring into place
    recoil: function (m, k, o) {
      var back = k < 0.16 ? Math.max(0, k) / 0.16 : Math.pow(1 - (k - 0.16) / 0.84, 2);
      o.dx += m.vx * 14 * m.pow * back;
      o.dy += m.vy * 8 * m.pow * back - 5 * m.pow * bump(k / 0.45);
      o.rot += m.dir * m.pow * (12 * back - 4 * bump((k - 0.5) / 0.5));
      squash(o, 0.12 * m.pow * bump(k / 0.35) - 0.05 * bump((k - 0.35) / 0.45));
    },
    // the game's hop takes about 3/4 of this: stretch going up, squash coming down
    hop: function (m, k, o) { squash(o, -0.13 * bump(k / 0.22) + 0.16 * bump((k - 0.76) / 0.24)); },
    // the same for the big spring jump
    leap: function (m, k, o) {
      o.rot += m.dir * 16 * bump(k / 0.65);
      squash(o, -0.12 * bump(k / 0.65) + 0.24 * bump((k - 0.65) / 0.35));
    },
    // swing back, fling forward
    toss: function (m, k, o) {
      var w = bump(k / 0.3), s = bump((k - 0.22) / 0.5);
      o.dx += m.dir * (-6 * w + 9 * s);
      o.rot += m.dir * (-14 * w + 16 * s);
      squash(o, 0.06 * w - 0.05 * s);
    },
    // a skill with no swing of its own: crouch, spring up, land
    cast: function (m, k, o) {
      var up = bump((k - 0.26) / 0.48);
      o.dy -= 15 * up;
      squash(o, 0.13 * bump(k / 0.32) - 0.1 * up + 0.1 * bump((k - 0.74) / 0.26));
    },
    // pushed to another square: slide there instead of jumping there
    slide: function (m, k, o) {
      var left = Math.pow(1 - Math.max(0, k), 3);
      o.dx += m.ox * left;
      o.dy += m.oy * left;
      o.fy += m.oy * left;      // ...and so does the floor under them (the shadow)
      o.rot += sign(-m.ox) * 10 * bump(k);
    },
    land: function (m, k, o) { squash(o, m.pow * bump(k)); },
    // happy jumps, again and again. After the first few they get small (on phones they stop)
    cheer: function (m, k, o) {
      if (m.t < 0) return;
      var j = Math.floor(k), q = k - j;
      var big = j < m.n;
      if (q < 0.7) {
        var p = q / 0.7;
        o.dy -= (big ? m.h : 8) * 4 * p * (1 - p);
        squash(o, -0.1 * bump(p));
        if (big) o.rot += (j % 2 ? -9 : 9) * bump(p);
      } else squash(o, (big ? 0.16 : 0.08) * bump((q - 0.7) / 0.3));
    },
    // the shoulders drop and stay down
    slump: function (m, k, o) {
      var e = Math.max(0, Math.min(1, k));
      e = e * (2 - e);
      if (!m.lying) squash(o, 0.1 * e);      // (squashing a body on its side would only shorten it)
      o.rot += m.dir * 8 * e;
    }
  };

  /* ================= what is kept for each scene and each fighter ================= */
  function newPose() { return { dx: 0, dy: 0, fy: 0, rot: 0, sx: 1, sy: 1, a: 1, alpha: -1, still: 0, koX: 0, koY: 0 }; }

  function add(scene, u, type, delay, length, extra) {
    if (!u || !u.anim) return;
    var m = extra || {};
    m.type = type;
    m.t = -delay;
    m.d = Math.max(1, length);
    u.anim.moves.push(m);
    return m;
  }

  // an "action" motion (not just being hit): useSkill and the enemy attacks look for this
  function act(scene, u, type, length, extra) {
    if (!u || !u.anim) return;
    // one swing at a time: the pen stab both throws and lunges, so the later one wins
    u.anim.moves = u.anim.moves.filter(function (m) { return !(m.swing && m.t <= 0); });
    u.anim.act = scene.__anim.seq;
    add(scene, u, type, 0, length, extra).swing = true;
  }

  // how long until the blow that is on its way reaches this fighter
  function due(st, a) { return Math.max(0, (a.hitAt > st.now ? a.hitAt : st.impactAt) - st.now); }

  function state(s) {
    if (s.__anim) return s.__anim;
    var st = s.__anim = {
      units: [], now: 0, impactAt: 0, seq: 0, outcome: null, pose: newPose(),
      objs: [], props: [], was: [], set: [], n: 0       // what was changed for this one picture
    };
    var tick = function (time, delta) { step(s, st, Math.min(50, delta)); };
    var draw = function () { apply(s, st); };
    var undo = function () { restore(st); };
    s.events.on("postupdate", tick);
    s.events.on("prerender", draw);
    s.events.on("render", undo);
    s.events.on("preupdate", undo);          // just in case a picture was never finished
    s.events.once("shutdown", function () {
      restore(st);
      s.events.off("postupdate", tick);
      s.events.off("prerender", draw);
      s.events.off("render", undo);
      s.events.off("preupdate", undo);
      s.__anim = null;
    });
    return st;
  }

  /* ================= time passing ================= */
  function step(s, st, dt) {
    st.now += dt;
    var running = s.ended && !st.outcome;      // running away: the game moves everybody itself
    for (var i = st.units.length - 1; i >= 0; i--) {
      var u = st.units[i], a = u.anim, img = u.img;
      if (!img || !img.active) { st.units.splice(i, 1); continue; }     // LEK went home

      for (var j = a.moves.length - 1; j >= 0; j--) {
        var m = a.moves[j];
        m.t += dt;
        if (running || (m.type === "cheer" ? m.stop && m.t >= m.d * m.n : m.type !== "slump" && m.t >= m.d)) a.moves.splice(j, 1);
      }

      // knocked out (or out of the fight): fall over. Back up again: stand up.
      var down = u.state.id !== "lek" && (u.state.alive === false || u.state.hp <= 0);
      if (down) {
        if (!a.wasDown) { a.wasDown = true; a.wait = s.dur(140) + due(st, a); }
        if (a.wait > 0) a.wait -= dt;
        else if (!u.goldFx) a.down = Math.min(1, a.down + dt / s.dur(u.gone ? 420 : 540));     // (the gold copy of him cannot topple: wait until it cracks off)
      } else {
        a.wasDown = false;
        if (a.down > 0) {
          a.down = Math.max(0, a.down - dt / s.dur(480));
          if (a.down === 0) add(s, u, "land", 0, s.dur(320), { pow: 0.16 });
        }
      }

      // walking: the game moves the fighter a little every frame (a jump of a whole square is not walking)
      var moved = Math.abs(u.x - a.px) + Math.abs(u.y - a.py);
      var riding = Math.abs(img.y - u.y) > 4;     // PK sits higher than his feet: he is on his scooter
      if (moved > 0 && moved < 48 && !down && !riding && !running) {
        if (u.x !== a.px) a.lean = sign(u.x - a.px);
        else a.lean = 0;
        a.stepping = true;
        a.idle = 0;
        a.walkT += dt * s.speed;
      } else {
        a.idle += dt;
        if (a.stepping && a.idle > 70) {
          a.stepping = false;
          if (a.walk > 0.6 && !down && !riding) add(s, u, "land", 0, s.dur(220), { pow: 0.1 });
        }
      }
      a.px = u.x;
      a.py = u.y;
      a.walk += ((a.stepping ? 1 : 0) - a.walk) * Math.min(1, dt / 60);
      if (a.walk < 0.02) { a.walk = 0; a.walkT = 0; }

      // whoever has the turn bounces on the spot
      var turn = s.arrowFor === u.state && !s.ended && s.mode !== "none" && !down && !u.gone && !u.goldFx &&
        a.down === 0 && !a.stepping && a.moves.length === 0 &&
        Math.abs(img.x - u.x) < 1.5 && Math.abs(img.y - u.y) < 1.5;
      a.bob += ((turn ? 1 : 0) - a.bob) * Math.min(1, dt / (turn ? 160 : 45));
      if (a.bob < 0.02) { a.bob = 0; a.bobT = 0; }
      else a.bobT += dt;
    }
  }

  // is somebody else standing on the square where this one is lying?
  function covered(st, u) {
    for (var i = 0; i < st.units.length; i++) {
      var x = st.units[i];
      if (x !== u && !x.gone && x.state.alive !== false && x.state.c === u.state.c && x.state.r === u.state.r) return true;
    }
    return false;
  }

  // everything that is added to one fighter right now
  function poseOf(s, st, u, o) {
    var a = u.anim;
    o.dx = 0; o.dy = 0; o.fy = 0; o.rot = 0; o.sx = 1; o.sy = 1; o.a = 1; o.alpha = -1; o.still = 0; o.koX = 0; o.koY = 0;
    for (var i = 0; i < a.moves.length; i++) {
      var m = a.moves[i];
      // before its start a motion does nothing, except the two that hold the fighter where it was
      if (m.t < 0 && m.type !== "enter" && m.type !== "slide") continue;
      MOVES[m.type](m, m.t / m.d, o);
    }
    if (a.bob) {
      var h = Math.abs(Math.sin(a.bobT * PI / 520));
      o.dy -= h * 7 * a.bob;
      squash(o, 0.08 * Math.max(0, 1 - h / 0.35) * a.bob);
    }
    if (a.walk) o.rot += (Math.sin(a.walkT * PI / 110) * 6 + a.lean * 5) * a.walk;
    if (u.goldFx) { o.rot = 0; o.sx = 1; o.sy = 1; }      // a golden statue does not bend (it can still be shoved)

    var p = a.down;
    if (p > 0) {
      var e = p < 0.72 ? Math.pow(p / 0.72, 2) : 1 - 0.1 * bump((p - 0.72) / 0.28);   // topple, then one bounce
      var th = a.dir * 82 * e * PI / 180;
      o.koX = -u.img.height * u.scale * 0.5 * Math.sin(th);      // keep the body over its own square
      o.koY = -u.img.width * u.scale * 0.5 * Math.abs(Math.sin(th));
      o.dx += o.koX;
      o.dy += o.koY;
      o.rot += (a.dir * 82 - u.img.angle) * e;      // (u.img.angle: the game tilts a beaten boss a little itself)
      o.still = Math.min(1, p * 2);                 // no more breathing
      if (s.isHero(u.state) && u.state.alive === false) o.alpha = 0.95 + ((covered(st, u) ? 0.3 : 0.55) - 0.95) * p;
      else o.a *= 1 - 0.25 * p;
    }
    return o;
  }

  /* ================= put it on for one picture, take it off again ================= */
  function put(st, obj, prop, v) {
    var was = obj[prop];
    if (was === v) return;
    var i = st.n++;
    st.objs[i] = obj;
    st.props[i] = prop;
    st.was[i] = was;
    obj[prop] = v;
    st.set[i] = obj[prop];
  }

  function restore(st) {
    for (var i = st.n - 1; i >= 0; i--) {
      var o = st.objs[i];
      if (o[st.props[i]] === st.set[i]) o[st.props[i]] = st.was[i];     // leave it if the game wrote a new value
      st.objs[i] = null;
    }
    st.n = 0;
  }

  function shift(st, obj, dx, dy) {
    if (!obj || !obj.active) return;
    put(st, obj, "x", obj.x + dx);
    put(st, obj, "y", obj.y + dy);
  }

  function fade(st, obj, k) { if (obj && obj.active) put(st, obj, "alpha", obj.alpha * k); }

  function apply(s, st) {
    restore(st);
    for (var i = 0; i < st.units.length; i++) {
      var u = st.units[i], img = u.img;
      if (!img || !img.active || !img.visible) continue;
      var o = poseOf(s, st, u, st.pose);
      if (!o.dx && !o.dy && !o.rot && o.sx === 1 && o.sy === 1 && o.a === 1 && o.alpha < 0 && !o.still) continue;
      var x = img.x, y = img.y, kx = img.scaleX, ky = img.scaleY;
      kx += (u.scale - kx) * o.still;
      ky += (u.scale - ky) * o.still;
      put(st, img, "x", x + o.dx);
      put(st, img, "y", y + o.dy);
      put(st, img, "scaleX", kx * o.sx);
      put(st, img, "scaleY", ky * o.sy);
      if (o.rot) put(st, img, "rotation", img.rotation + o.rot * PI / 180);
      if (o.alpha >= 0) put(st, img, "alpha", o.alpha);
      else if (o.a < 1) fade(st, img, o.a);

      // the shadow stays on the floor: it follows sideways and shrinks when its owner is in the air
      var sh = u.shadow;
      if (sh && sh.active) {
        var up = Math.max(0, u.y + o.fy - (y + o.dy - o.koY));
        var size = (1 - Math.min(0.5, up / 170)) * (1 + 0.45 * u.anim.down);
        if (Math.abs(sh.x - u.x) < 0.5) put(st, sh, "x", sh.x + (x - u.x) + o.dx - o.koX);
        if (o.fy) put(st, sh, "y", sh.y + o.fy);
        if (size !== 1) { put(st, sh, "scaleX", sh.scaleX * size); put(st, sh, "scaleY", sh.scaleY * size); }
        if (o.a < 1) fade(st, sh, o.a);
      }
      // not there yet (the entrance): no health bar either
      if (u.anim.down === 0 && o.a < 1) {
        if (u.bar) fade(st, u.bar.g, o.a);
        if (u.fbar) { fade(st, u.fbar.g, o.a); fade(st, u.fbar.title, o.a); fade(st, u.fbar.num, o.a); }
      }
      // Manggon's golden skin, eyes and aura (battle-fury.js) move with him
      var g = u.goldFx;
      if (g && (o.dx || o.dy)) {
        shift(st, g.skin, o.dx, o.dy);
        shift(st, g.eyes, o.dx, o.dy);
        if (g.eyeGlow) { shift(st, g.eyeGlow[0], o.dx, o.dy); shift(st, g.eyeGlow[1], o.dx, o.dy); }
        if (g.aura) { shift(st, g.aura[0], o.dx, o.dy); shift(st, g.aura[1], o.dx, o.dy); }
      }
    }
  }

  /* ================= hooking it onto the fight ================= */
  function wrap(name, make) {
    var old = P[name];
    if (typeof old === "function") P[name] = make(old);
  }

  wrap("makeUnit", function (old) {
    return function (who) {
      var u = old.apply(this, arguments);
      var st = state(this);
      u.anim = {
        moves: [], act: 0, down: 0, wait: 0, wasDown: false, dir: this.isFriend(who) ? -1 : 1,
        walk: 0, walkT: 0, lean: 0, idle: 0, hitAt: 0, stepping: false, bob: 0, bobT: 0, px: u.x, py: u.y
      };
      st.units.push(u);
      return u;
    };
  });

  // the start of the fight: the gang drops in one by one, the boss comes down last and hardest
  wrap("makeUnits", function (old) {
    return function () {
      var r = old.apply(this, arguments);
      var self = this;
      var i = 0;
      var drop = function (who) {
        add(self, who.unit, "enter", self.dur(180 + 95 * i++), self.dur(430), { h: 190 });
      };
      this.heroes.forEach(drop);
      this.rivals.forEach(drop);
      add(this, this.boss.unit, "enter", this.dur(300 + 95 * i), this.dur(540), { h: 260 });
      return r;
    };
  });

  wrap("fxLunge", function (old) {
    return function (u, to) {
      var r = old.apply(this, arguments);
      var st = this.__anim;
      if (!st) return r;
      var dx = to.x - u.x, dy = to.y - u.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
      act(this, u, "strike", this.dur(440), { vx: dx / d, vy: dy / d, dir: sign(dx), pull: Math.max(8, Math.min(15, d * 0.2)) });
      st.impactAt = st.now + this.dur(110);
      return r;
    };
  });

  wrap("fxHop", function (old) {
    return function (u) {
      var r = old.apply(this, arguments);
      if (this.__anim) act(this, u, "hop", this.dur(470));
      return r;
    };
  });

  wrap("fxLeap", function (old) {
    return function (u, x0) {
      var r = old.apply(this, arguments);
      var st = this.__anim;
      if (!st) return r;
      act(this, u, "leap", this.dur(520), { dir: sign(u.x - x0) });
      st.impactAt = st.now + this.dur(330);
      return r;
    };
  });

  // thrown things, wind and DRAGO: a swing, and the knock-back waits until it arrives
  function thrower(name, flight, type, length) {
    wrap(name, function (old) {
      return function (from, to) {
        var r = old.apply(this, arguments);
        var st = this.__anim;
        if (!st) return r;
        act(this, from, type, this.dur(length), { dir: sign(to.x - from.x) || 1 });
        // Peach's Blow Back flies in the middle of the enemy's attack: only what it is aimed at waits for it,
        // not Peach, who is being hit right now
        var back = this.turnIdx >= this.heroes.length && from.state && this.isHero(from.state);
        if (!back) st.impactAt = st.now + this.dur(flight);
        else if (to.anim) to.anim.hitAt = st.now + this.dur(flight);
        return r;
      };
    });
  }
  thrower("fxProj", 300, "toss", 420);
  thrower("fxWind", 280, "toss", 420);
  thrower("fxDrago", 420, "cast", 520);

  wrap("fxHit", function (old) {
    return function (u, n, opt) {
      var r = old.apply(this, arguments);
      var st = this.__anim;
      if (!st || !u.anim || u.gone || !(n > 0)) return r;
      // pushed away from whoever did it; nobody to blame: away from the middle of the room
      var by = this.actor && this.actor.unit;
      if (!by && this.turnIdx >= this.heroes.length) {
        var e = this.enemyAt(this.turnIdx);
        by = e && e.unit;
      }
      var dx = by && by !== u ? u.x - by.x : 0, dy = by && by !== u ? u.y - by.y : 0;
      if (this.ball) { dx = this.ball.vx; dy = this.ball.vy; }     // Ping Pong: the way the ball is going
      if (!dx && !dy) dx = sign(u.x - W / 2) || 1;
      var d = Math.sqrt(dx * dx + dy * dy);
      var dir = sign(dx) || (this.isFriend(u.state) ? -1 : 1);
      if (u.anim.down === 0) u.anim.dir = dir;      // this is the side they would fall to
      add(this, u, "recoil", Math.min(this.dur(330), due(st, u.anim)), this.dur(380),
        { vx: dx / d, vy: dy / d, dir: dir, pow: (opt && opt.crit) || n >= 20 ? 1.55 : 1 });
      return r;
    };
  });

  // somebody was blown or pushed to another square: slide them there
  function slide(scene, u, x0, y0, delay) {
    if (!u || (u.x === x0 && u.y === y0)) return;
    add(scene, u, "slide", scene.dur(delay), scene.dur(260), { ox: x0 - u.x, oy: y0 - u.y });
  }

  wrap("useSkill", function (old) {
    return function (h, s, t) {
      var st = this.__anim;
      if (!st) return old.apply(this, arguments);
      var u = h.unit;
      var pushed = (s.id === "push" || s.id === "gust") && t.who && t.who.unit;
      var x0 = pushed ? pushed.x : 0, y0 = pushed ? pushed.y : 0;
      var seq = ++st.seq;
      var r = old.apply(this, arguments);
      // a skill with no swing, throw or jump of its own still gets a pose (not on the scooter)
      if (u.anim && u.anim.act !== seq && s.id !== "pcx" && h.alive) add(this, u, "cast", 0, this.dur(520));
      if (pushed) slide(this, pushed, x0, y0, s.id === "push" ? 110 : 260);
      return r;
    };
  });

  // the enemies' moves: the same pose for the ones with no swing or throw
  function attack(name, who) {
    wrap(name, function (old) {
      return function () {
        var st = this.__anim;
        var u = st && who.apply(this, arguments);
        if (!u || !u.anim) return old.apply(this, arguments);
        var seq = ++st.seq;
        var r = old.apply(this, arguments);
        var walkOnly = arguments[0] && arguments[0].move === "closer";     // Cha-em only hurrying over
        if (u.anim.act !== seq && !walkOnly) add(this, u, "cast", 0, this.dur(520));
        return r;
      };
    });
  }
  var bossUnit = function () { return this.boss.unit; };
  Object.keys(BATTLE_STAGES).map(function (k) { return BATTLE_STAGES[k].act; })
    .filter(function (n, i, all) { return n && all.indexOf(n) === i; })
    .forEach(function (n) { attack(n, bossUnit); });
  attack("releaseExam", bossUnit);
  attack("petAct", function () { return this.pet && this.pet.unit; });

  wrap("rivalAct", function (old) {
    return function (foe, plan) {
      var st = this.__anim;
      var u = foe.unit;
      if (!st || !u || !u.anim || plan.move === "closer") return old.apply(this, arguments);
      var blown = plan.move === "gust" && plan.target && plan.target.unit;
      var x0 = blown ? blown.x : 0, y0 = blown ? blown.y : 0;
      var seq = ++st.seq;
      var r = old.apply(this, arguments);
      if (u.anim.act !== seq) add(this, u, "cast", 0, this.dur(520));
      if (blown) slide(this, blown, x0, y0, 260);
      return r;
    };
  });

  /* ================= the end (both also run for TEST MODE fights) ================= */
  wrap("victory", function (old) {
    return function () {
      var r = old.apply(this, arguments);
      var st = this.__anim, self = this;
      if (!st) return r;
      st.outcome = "won";
      this.livingHeroes().forEach(function (h, i) {
        add(self, h.unit, "cheer", self.dur(450 + 130 * i), self.dur(560),
          { n: low() ? 3 : 6, h: low() ? 18 : 26, stop: low() });
      });
      return r;
    };
  });

  wrap("defeat", function (old) {
    return function () {
      var r = old.apply(this, arguments);
      var st = this.__anim, self = this;
      if (!st) return r;
      st.outcome = "lost";
      // the fallen settle flatter, each on the side they fell to
      this.heroes.forEach(function (h) {
        add(self, h.unit, "slump", self.dur(250), self.dur(700), h.alive ? { dir: -1 } : { dir: h.unit.anim.dir, lying: true });
      });
      // the winners get two little hops
      this.foes().forEach(function (e, i) {
        add(self, e.unit, "cheer", self.dur(900 + 120 * i), self.dur(520), { n: 2, h: 16, stop: true });
      });
      return r;
    };
  });
})();
