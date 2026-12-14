// anim-frames.js - the friends' own pictures in a fight (frames.js): turning towards who they hit, a wind-up and a strike,
// a different pose for each kind of skill, a flinch when hit, lying down when knocked out, a jump when winning, and a blink
// or a change of stance when standing about. It only swaps the picture on top of what anim-battle.js already does
// (squash, lean, knock-back): no rule, number or timing changes. It waits for the picture changes through scene.dur(),
// so the FAST button speeds it up too.

(function () {
  if (typeof BattleScene === "undefined" || typeof FRAMES === "undefined") return;

  var P = BattleScene.prototype;
  function wrap(name, make) {
    var old = P[name];
    if (typeof old === "function") P[name] = make(old);
  }
  function safe(fn) { try { fn(); } catch (e) { if (window.console) console.warn("anim-frames", e); } }

  // how each skill looks: [action, length in ms]. Anything not listed uses the friend's own favourite attack.
  var LOOK = {
    attack: null,
    chatterbox: ["cast2", 560], throw: ["attack2", 620], pcx: ["run", 700], rage: ["cast2", 800],
    cheapshot: ["attack3", 420], trashtalk: ["cast2", 560], tesla: ["cast", 640], tea: ["idle2", 700], nosleep: ["cast", 640], blowback: ["cast2", 560],
    plug: ["attack", 460], gust: ["cast", 600], spring: ["victory", 640], ragequit: ["attack2", 620],
    loud: ["cast2", 600], fixit: ["cast", 560], cheesecake: ["idle2", 700], girlcombo: ["cast2", 700],
    handtrain: ["attack3", 560], pingpong: ["attack", 560], reio: ["cast", 640], eargrab: ["attack3", 520], shoe: ["attack2", 560],
    calllek: ["cast", 600], calldrago: ["cast2", 700], oobamp: ["cast", 600],
    penstab: ["attack", 460], penthrow: ["attack2", 560], forge: ["attack2", 700], recharge: ["cast", 640],
    makeup: ["idle2", 700], revive: ["cast", 700], purify: ["cast2", 700],
    ragebait: ["cast2", 560], push: ["attack3", 520], golden: ["victory2", 700]
  };
  // each friend's favourite way to hit (frames.js has three kinds)
  var FAV = { pk: "attack", peach: "attack3", auto: "attack", meily: "attack", duke: "attack3", first: "attack2", keano: "attack2", khaohom: "attack", manggon: "attack2" };

  function can(s, u) { return !!(GFX.p.frames && u && u.fr && u.img && u.img.active); }

  function setup(s, u, key) {
    if (!GFX.p.frames || !ART.sprites[key] || !ART.sprites[key].face) return;
    safe(function () {
      if (!FRAMES.ensure(s, key)) return;
      u.fr = { key: key, act: null, t: 0, ms: 1, hold: false, loop: false, dir: { d: "d", flip: false }, idleMs: 400 + Math.random() * 2500, ko: false, base: u.img.flipX, alt: false, stance: 0 };
      var st = s.__af || (s.__af = { units: [] });
      st.units.push(u);
      if (!st.hooked) {
        st.hooked = true;
        var tick = function (time, delta) { step(s, st, Math.min(50, delta)); };
        s.events.on("postupdate", tick);
        s.events.once("shutdown", function () { s.events.off("postupdate", tick); s.__af = null; });
      }
    });
  }

  // which way is the target, as a picture direction ("l" + flip for the right)
  function toward(u, tx, ty) {
    var dx = tx - u.x, dy = ty - u.y;
    var ax = Math.abs(dx), ay = Math.abs(dy);
    if (ax < 8 && ay < 8) return { d: "d", flip: false };
    return FRAMES.dir8(dx, dy * 0.8);
  }

  function play(s, u, act, ms, o) {
    if (!can(s, u) || u.fr.ko) return;
    o = o || {};
    var f = u.fr;
    if (!f.act) f.base = u.img.flipX;
    f.act = act; f.t = 0; f.ms = Math.max(60, s.dur ? s.dur(ms) : ms);
    f.hold = !!o.hold; f.loop = !!o.loop; f.dir = o.dir || f.dir; f.wait = o.wait || 0;
    f.alt = !!o.alt;
    paint(s, u, 0);
  }

  function paint(s, u, k) {
    var f = u.fr, n = FRAMES.COUNT[f.act] || 1;
    var i = Math.min(n - 1, Math.floor(k * n));
    var name = FRAMES.name(s, f.key, f.dir.d, f.act, i);
    if (!name) return;
    if (u.img.texture.key !== name) u.img.setTexture(name);
    u.img.setFlipX(f.dir.flip);
  }

  function rest(s, u) {
    var f = u.fr;
    f.act = null; f.idleMs = 1200 + Math.random() * 2500;
    if (u.img.texture.key !== f.key) u.img.setTexture(f.key);
    u.img.setFlipX(f.base);
  }

  function step(s, st, dt) {
    for (var i = 0; i < st.units.length; i++) {
      var u = st.units[i], f = u.fr;
      if (!u.img || !u.img.active) continue;
      var down = u.state && u.state.hp <= 0;
      if (down && !f.ko) {                                     // knocked out: lie down
        f.ko = true; f.act = "ko"; f.t = 0; f.ms = 500; f.hold = true; f.loop = false; f.wait = 0;
        f.dir = { d: "l", flip: u.anim ? u.anim.dir > 0 : false };
      } else if (!down && f.ko) { f.ko = false; rest(s, u); continue; }
      if (f.act) {
        if (f.wait > 0) { f.wait -= dt; continue; }
        f.t += dt;
        var k = f.t / f.ms;
        if (k >= 1) {
          if (f.loop) { f.t = 0; k = 0; if (f.act === "victory" || f.act === "victory2") f.act = f.alt ? "victory2" : "victory"; f.alt = !f.alt; }
          else if (f.hold) k = 0.999;
          else { rest(s, u); continue; }
        }
        paint(s, u, k);
      } else if (!u.gone) {
        // standing about: an eye blink, and now and then a change of stance
        f.idleMs -= dt;
        if (f.idleMs <= 0) {
          if (Math.random() < 0.3) play(s, u, "idle2", 1500, { dir: { d: "d", flip: false } });
          else play(s, u, "idle", 220, { dir: { d: "d", flip: false } });
          if (f.act === "idle") f.t = 0;
        }
      }
    }
  }

  /* ---------------- hooks ---------------- */
  wrap("makeUnit", function (old) {
    return function (state, key) {
      var u = old.apply(this, arguments);
      if (state && D.heroes[state.id]) setup(this, u, key);
      return u;
    };
  });

  // the plain attack of anybody: face them, wind up, strike
  wrap("fxLunge", function (old) {
    return function (u, to) {
      var r = old.apply(this, arguments);
      var s = this;
      safe(function () {
        if (!can(s, u) || (u.fr.act && u.fr.act !== "idle" && u.fr.act !== "idle2")) return;
        play(s, u, FAV[u.fr.key] || "attack", 440, { dir: toward(u, to.x, to.y) });
      });
      return r;
    };
  });

  // a skill: its own pose, turned towards the target
  wrap("useSkill", function (old) {
    return function (h, sk, t) {
      var r = old.apply(this, arguments);
      var s = this, u = h && h.unit;
      safe(function () {
        if (!can(s, u) || !sk || sk.item) return;
        var look = LOOK[sk.id];
        var act = look ? look[0] : (FAV[u.fr.key] || "attack");
        var ms = look ? look[1] : 440;
        var tx = u.x, ty = u.y + 40;                                    // no target: look at the audience
        if (t && t.who && t.who.unit) { tx = t.who.unit.x; ty = t.who.unit.y; }
        else if (t && typeof t.c === "number" && typeof GRID !== "undefined") { tx = GRID.x(t.c); ty = GRID.y(t.r); }
        var dir = act === "cast2" || act === "idle2" || act === "victory" || act === "victory2" ? { d: "d", flip: false } : toward(u, tx, ty);
        if (act === "run") dir = toward(u, tx, ty);
        play(s, u, act, ms, { dir: dir });
      });
      return r;
    };
  });

  wrap("fxHit", function (old) {
    return function (u, n, opt) {
      var r = old.apply(this, arguments);
      var s = this;
      safe(function () {
        if (!can(s, u) || !(n > 0) || u.gone || (u.state && u.state.hp <= 0)) return;
        var big = (opt && opt.crit) || n >= 20;
        // flinch away from whoever it was (the hit comes from the other side of the board)
        var from = u.state && s.isFriend && s.isFriend(u.state) ? 1 : -1;
        play(s, u, big ? "hit2" : "hit", big ? 520 : 360, { dir: { d: "l", flip: from > 0 } });
      });
      return r;
    };
  });

  wrap("victory", function (old) {
    return function () {
      var r = old.apply(this, arguments);
      var s = this;
      safe(function () {
        s.livingHeroes().forEach(function (h, i) {
          if (!can(s, h.unit)) return;
          play(s, h.unit, i % 2 ? "victory2" : "victory", 640, { loop: true, wait: 450 + 130 * i, alt: i % 2 === 0, dir: { d: "d", flip: false } });
        });
      });
      return r;
    };
  });
})();
