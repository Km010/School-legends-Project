// arena-fx.js - what the real-time co-op boss fights LOOK and SOUND like: skill effects, voices and movement.
// Looks and sounds only, no rule changes. It wraps ArenaScene, so it loads after coop.js and before main.js.
//
//   Effects    every skill type has its own (slash, muzzle flash and trail, shock rings, dash lines, auras, healing lights,
//              lightning), big skills slide a name banner across, the boss drops in at the start.
//   Voices     a friend's recorded clip when there is one (voice.js). Otherwise a short made-up "vocal" sound in that
//              friend's own pitch (hah! / oof / yay): no words are invented.
//   Movement   friends lunge and hop, hit fighters squash, runners kick up dust, winners jump. Emotes make you hop on the map.
// How much is drawn follows the graphics level (gfx.js).

const ARENAFX = {
  PITCH: { pk: 150, peach: 215, auto: 180, duke: 122, meily: 320, first: 165, keano: 198, khaohom: 350, manggon: 104,
    nette: 300, supinij: 265, kongpandin: 92, thanet: 120, chaem: 330, new: 190, jo: 130 },
  VOWEL: { a: [800, 1200], o: [480, 850], u: [360, 700], e: [520, 1850] },
  // kind of shout -> [first vowel, pitch at the start, pitch at the end, length, loudness]
  SHOUT: { atk: ["a", 1.25, 1.0, 0.11, 0.5], cast: ["o", 1.0, 1.5, 0.24, 0.5], hurt: ["u", 1.3, 0.8, 0.17, 0.55],
    down: ["o", 1.2, 0.55, 0.6, 0.6], win: ["e", 1.2, 1.75, 0.3, 0.55] },
  last: {}
};

(function () {
  if (typeof ArenaScene === "undefined") return;
  var P = ArenaScene.prototype;
  var ADD = Phaser.BlendModes.ADD;
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var safe = function (fn) { try { fn(); } catch (e) { if (window.console) console.warn("arena-fx", e); } };
  var level = function () { return typeof GFX !== "undefined" ? GFX.q : 2; };
  var hue = function (hero) { return (typeof SKILLFX !== "undefined" && SKILLFX.HUE[hero]) || [0xffd866, 0xffffff]; };

  /* ================================================================ voices */
  // a voice-like sound: a buzzing tone through two filters that make it sound like a vowel
  function vocal(who, kind) {
    if (!SETTINGS.data.voice || typeof SND === "undefined" || !SND.ctx || SND.ctx.state !== "running") return;
    var s = ARENAFX.SHOUT[kind], f = ARENAFX.PITCH[who];
    if (!s || !f) return;
    var ctx = SND.ctx, t = ctx.currentTime + 0.01, len = s[3];
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(f * s[1] * rnd(0.96, 1.04), t);
    o.frequency.exponentialRampToValueAtTime(f * s[2], t + len);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(s[4], t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    ARENAFX.VOWEL[s[0]].forEach(function (hz, i) {
      var b = ctx.createBiquadFilter();
      b.type = "bandpass"; b.frequency.value = hz; b.Q.value = 7 + i * 3;
      o.connect(b); b.connect(g);
    });
    g.connect(SND.sfxBus || SND.out);
    o.start(t); o.stop(t + len + 0.05);
  }
  // one shout at a time for each fighter, not faster than every `gap` ms
  function shout(who, kind, gap, clip, important) {
    var now = Date.now(), key = who + "_" + (kind === "hurt" ? "hurt" : "say");
    if (now - (ARENAFX.last[key] || 0) < gap) return;
    ARENAFX.last[key] = now;
    if (typeof VOICE !== "undefined") {
      var attack = kind === "atk" || kind === "cast";
      if (VOICE.say(who, clip || (attack ? "attack" : kind), attack ? "attack" : null, !important)) return;
      var mine = who + "_";                                   // they have recordings: never a made-up sound on top
      if (Object.keys(VOICE.files).concat(Object.keys(VOICE.local)).some(function (n) { return n.indexOf(mine) === 0; })) return;
    }
    vocal(who, kind);
  }

  /* ================================================================ small pictures */
  // every effect goes through keep(): there are never more of them on screen than the graphics level allows
  function keep(sc, o) {
    sc.fxLive = sc.fxLive || 0;
    sc.fxLive++;
    o.once("destroy", function () { sc.fxLive--; });
    return o;
  }
  function room(sc, extra) { return (sc.fxLive || 0) < [12, 40, 90, 150, 230][level()] + (extra || 0); }
  function gone(sc, o, props, ms, ease, delay) {
    sc.tweens.add(Object.assign({ targets: o, duration: ms, ease: ease || "Quad.easeOut", delay: delay || 0, onComplete: function () { o.destroy(); } }, props));
  }
  function bit(sc, x, y, col, w, h, to, ms, depth, add) {
    if (!room(sc)) return;
    var r = keep(sc, sc.add.rectangle(x, y, w, h, col).setDepth(depth || 975));
    if (add) r.setBlendMode(ADD);
    gone(sc, r, to, ms);
    return r;
  }
  function ring(sc, x, y, r0, r1, col, ms, width, depth, flat) {
    if (!room(sc, 6)) return;
    var c = keep(sc, sc.add.circle(x, y, r1, col, 0).setStrokeStyle(width || 3, col, 1).setDepth(depth || 970).setScale(r0 / r1, r0 / r1 * (flat ? 0.45 : 1)));
    gone(sc, c, { scaleX: 1, scaleY: flat ? 0.45 : 1, alpha: 0 }, ms, "Cubic.easeOut");
  }
  function dust(sc, x, y, n) {
    for (var i = 0; i < n; i++) bit(sc, x + rnd(-10, 10), y + rnd(-3, 3), 0xd8cfb8, 6, 6, { x: "+=" + rnd(-18, 18), y: "-=" + rnd(6, 20), alpha: 0, scale: 0.3 }, rnd(260, 420), 18 + y * 0.1);
  }
  function sparks(sc, x, y, cols, n, spread, ms) {
    n = Math.ceil(n * [0.3, 0.6, 1, 1.3, 1.8][level()]);
    for (var i = 0; i < n; i++) {
      var a = rnd(0, Math.PI * 2), d = spread * rnd(0.35, 1);
      bit(sc, x, y, cols[i % cols.length], rnd(3, 7), 3, { x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, alpha: 0, angle: rnd(-180, 180) }, ms || rnd(220, 380), 976, true);
    }
  }
  function rise(sc, x, y, col, n, wide) {
    for (var i = 0; i < n; i++) bit(sc, x + rnd(-wide, wide), y - rnd(0, 20), col, 4, rnd(6, 14), { y: "-=" + rnd(36, 70), alpha: 0 }, rnd(420, 760), 977, true);
  }
  function plus(sc, x, y, col) {
    for (var i = 0; i < 5; i++) {
      var px = x + rnd(-20, 20), py = y - rnd(0, 36), ms = rnd(500, 800);
      bit(sc, px, py, col, 10, 3, { y: py - 34, alpha: 0 }, ms, 978);
      bit(sc, px, py, col, 3, 10, { y: py - 34, alpha: 0 }, ms, 978);
    }
  }
  function slash(sc, x, y, dir, col, big) {
    if (!room(sc, 6)) return;
    var g = keep(sc, sc.add.graphics().setDepth(974).setPosition(x, y));
    var r = big ? 46 : 30, base = dir > 0 ? 0 : Math.PI;
    g.lineStyle(big ? 9 : 5, col, 0.95).beginPath(); g.arc(0, 0, r, base - 1.25, base + 1.25); g.strokePath();
    g.lineStyle(big ? 4 : 2, 0xffffff, 1).beginPath(); g.arc(0, 0, r - 5, base - 1, base + 1); g.strokePath();
    g.setScale(0.5).setAngle(dir > 0 ? -35 : 35);
    gone(sc, g, { scale: 1.35, angle: dir > 0 ? 30 : -30, alpha: 0 }, big ? 230 : 160);
  }
  function bolt(sc, x1, y1, x2, y2, col) {
    if (!room(sc, 6)) return;
    var g = keep(sc, sc.add.graphics().setDepth(979).setBlendMode(ADD));
    [[5, col, 0.6], [2, 0xffffff, 1]].forEach(function (l) {
      g.lineStyle(l[0], l[1], l[2]).beginPath(); g.moveTo(x1, y1);
      for (var i = 1; i < 6; i++) g.lineTo(x1 + (x2 - x1) * i / 6 + rnd(-14, 14), y1 + (y2 - y1) * i / 6 + rnd(-10, 10));
      g.lineTo(x2, y2); g.strokePath();
    });
    gone(sc, g, { alpha: 0 }, 190);
  }
  // the whole screen lights up in one colour for a moment
  function tint(sc, col, alpha, ms) {
    var r = keep(sc, sc.add.rectangle(W / 2, 300, 1100, 600, col, alpha).setDepth(930).setBlendMode(ADD));
    r.__film = true;
    gone(sc, r, { alpha: 0 }, ms);
  }
  // a big skill: a stripe with the friend's face and the skill's name slides across
  function banner(sc, hero, name) {
    if (sc.fxBanner) sc.fxBanner.forEach(function (o) { if (o.active) o.destroy(); });
    var c = hue(hero), y = 116, key = sc.textures.exists(hero + "_face") ? hero + "_face" : hero;
    var strip = sc.add.rectangle(W / 2 - 900, y, 1100, 56, 0x0b1020, 0.55).setDepth(955);
    var edge = sc.add.rectangle(W / 2 - 900, y + 29, 1100, 3, c[0]).setDepth(956);
    var face = sc.add.image(-120, y, key).setDepth(957);
    face.setScale(48 / Math.max(face.width, face.height));
    var text = UI.text(sc, W + 200, y, name.toUpperCase(), 16, "#ffffff", { stroke: "#1a1a24", strokeThickness: 6 }).setOrigin(0.5).setDepth(957);
    var all = sc.fxBanner = [strip, edge, face, text];
    sc.tweens.add({ targets: [strip, edge], x: W / 2, duration: 150, ease: "Cubic.easeOut" });
    sc.tweens.add({ targets: face, x: 190, duration: 220, ease: "Back.easeOut" });
    sc.tweens.add({ targets: text, x: W / 2 + 50, duration: 220, ease: "Back.easeOut" });
    sc.tweens.add({ targets: all, alpha: 0, delay: 800, duration: 220, onComplete: function () { all.forEach(function (o) { if (o.active) o.destroy(); }); } });
  }

  /* ================================================================ movement */
  function lunge(a, dx, dy, ms, hop) { if (a) a.lunge = { t0: null, ms: ms, dx: dx, dy: dy, hop: hop || 0 }; }
  function squash(a, amount, ms) { if (a) a.squash = { t0: null, ms: ms || 160, k: amount }; }

  function move(sc, a, time) {
    var ox = 0, oy = 0, l = a.lunge, s = a.squash;
    if (a.drop) {                                              // falling in at the start
      if (a.drop.t0 === null) a.drop.t0 = time + a.drop.wait;
      var p = Math.max(0, Math.min(1, (time - a.drop.t0) / 520));
      oy -= (1 - p * p) * 460;
      if (p >= 1) { a.drop = null; squash(a, 0.3, 240); dust(sc, a.x, a.y, 14); ring(sc, a.x, a.y, 10, 90, 0xfff1c4, 420, 5, 19, true); sc.cameras.main.shake(180, 0.008); SND.sfx("boom"); }
    }
    if (l) {
      if (l.t0 === null) l.t0 = time;
      var q = (time - l.t0) / l.ms;
      if (q >= 1) a.lunge = null;
      else { var w = Math.sin(q * Math.PI); ox += l.dx * w; oy += l.dy * w - l.hop * w; }
    }
    if (ox || oy) { a.img.x += ox; a.img.y += oy; a.tag.x += ox; a.tag.y += oy; }
    if (s) {
      if (s.t0 === null) s.t0 = time;
      var k = (time - s.t0) / s.ms;
      if (k >= 1) { a.squash = null; a.img.setScale(a.scale); }
      else { var v = Math.sin(k * Math.PI) * s.k; a.img.setScale(a.scale * (1 + v), a.scale * (1 - v)); }
    }
  }

  /* ================================================================ one friend uses a skill */
  function useSkill(sc, e) {
    var v = sc.view[e.who], f = sc.fv[e.uid] || sc.boss;
    if (!v) return;
    var list = ARENA.skills[v.key] || [], sk = list[e.sk];
    if (!sk) return;
    var data = (D.heroes[v.key].skills || []).filter(function (s) { return s.name === sk.n; })[0];
    var id = data ? data.id : "attack";
    var c = hue(v.key), dir = f.x >= v.x ? 1 : -1, L = Math.hypot(f.x - v.x, f.y - v.y) || 1, ux = (f.x - v.x) / L, uy = (f.y - v.y) / L;
    var bx = v.x + ux * 30, by = v.y - 30 + uy * 20, fy = f.y - f.h * 0.45, basic = e.sk === 0, big = sk.cd >= 18;
    var combo3 = e.a === "attack3";

    if (typeof SKILLFX !== "undefined") SKILLFX.sound(id, v.key);
    if (big) { banner(sc, v.key, sk.n); tint(sc, c[0], 0.22, 360); shout(v.key, "cast", 300, id, true); }
    else if (!basic) shout(v.key, sk.type === "melee" || sk.type === "shot" ? "atk" : "cast", 500, id);
    else if (combo3 || Math.random() < 0.25) shout(v.key, "atk", 700, id);

    if (sk.type === "melee") {
      lunge(v, ux * (combo3 ? 24 : 14), uy * 10, 170, combo3 ? 14 : 0);
      slash(sc, bx, by, dir, c[0], combo3);
      if (combo3) { ring(sc, f.x, fy, 8, 60, c[1], 260, 5); sparks(sc, f.x, fy, c, 10, 60); }
    } else if (sk.type === "shot") {
      lunge(v, -ux * 9, -uy * 6, 160);                       // the kick of the throw
      ring(sc, bx, by, 4, 24, c[1], 180, 4);
      sparks(sc, bx, by, c, 5, 30, 200);
    } else if (sk.type === "aoe") {
      lunge(v, 0, 0, 340, 30);
      [0, 90, 180].forEach(function (d, i) { sc.time.delayedCall(d, function () { ring(sc, f.x, f.y, 16, Math.min(sk.r, 220) * (0.6 + i * 0.25), c[i % 2], 420, 6 - i, 972, true); }); });
      sparks(sc, f.x, fy, c, 22, Math.min(sk.r, 130), 480);
      rise(sc, f.x, f.y, c[1], 10, 46);
      sc.cameras.main.shake(160, 0.006);
    } else if (sk.type === "dash") {
      for (var i = 0; i < 9; i++) bit(sc, v.x - ux * rnd(0, 90), v.y - rnd(8, 52), c[1], rnd(18, 46), 3, { alpha: 0, x: "-=" + ux * 30 }, 220, 60 + v.y * 0.1, true);
      dust(sc, v.x, v.y, 8);
    } else if (sk.type === "push") {
      lunge(v, ux * 22, uy * 14, 220);
      [0, 60, 120].forEach(function (d, i) { sc.time.delayedCall(d, function () { slash(sc, v.x + ux * (36 + i * 26), v.y - 30 + uy * (20 + i * 14), dir, c[1], i === 2); }); });
    } else if (sk.type === "debuff") {
      lunge(v, 0, 0, 260, 12);
      for (var k = 0; k < 5; k++) {
        var t = keep(sc, UI.text(sc, f.x, f.y - f.h, k % 2 ? "?" : "!", 12, k % 2 ? "#c8a2ff" : "#ffd866", { raw: true, stroke: "#1a1a24", strokeThickness: 4 }).setOrigin(0.5).setDepth(979));
        gone(sc, t, { x: f.x + Math.cos(k * 1.26) * 40, y: f.y - f.h - 12 + Math.sin(k * 1.26) * 18, alpha: 0, angle: rnd(-40, 40) }, 700, "Sine.easeOut", k * 50);
      }
      ring(sc, f.x, fy, 60, 16, c[0], 380, 4);
    } else if (sk.type === "self" || sk.type === "team") {
      var who = sk.type === "team" ? Object.keys(sc.view).map(function (s) { return sc.view[s]; }) : [v];
      who.forEach(function (w) {
        if (!w.alive || w.away) return;
        ring(sc, w.x, w.y, 6, 44, c[0], 520, 4, 19, true);
        rise(sc, w.x, w.y, c[1], 9, 18);
        lunge(w, 0, 0, 300, 10);
      });
      ring(sc, v.x, v.y - 26, 50, 10, c[1], 300, 3);
    } else if (sk.type === "heal" || sk.type === "revive") {
      lunge(v, 0, 0, 280, 12);
      ring(sc, v.x, v.y, 8, 70, 0x7be08a, 520, 4, 19, true);
      sparks(sc, v.x, v.y - 30, [0x7be08a, 0xffffff], 10, 44, 420);
    } else if (sk.type === "turret") {
      bolt(sc, v.x, v.y - 30, v.x, v.y - 120, 0xffe066);
      ring(sc, v.x, v.y, 8, sk.r, 0xffe066, 500, 3, 19, true);
    } else if (sk.type === "taunt") {
      lunge(v, 0, 0, 300, 18);
      [0, 130, 260].forEach(function (d) { sc.time.delayedCall(d, function () { ring(sc, v.x, v.y - 26, 8, 80, 0xff6a5c, 420, 4); }); });
    }
  }

  /* ================================================================ everything else that happens */
  function onEvent(sc, e, before) {
    var v, f;
    if (e.e === "anim") {
      if (e.who !== undefined && e.sk !== undefined) useSkill(sc, e);
      else if (e.foe !== undefined && (f = sc.fv[e.foe])) {
        if (e.a === "run") { dust(sc, f.x, f.y, 10); for (var i = 0; i < 8; i++) bit(sc, f.x + rnd(-30, 30), f.y - rnd(10, f.h), 0xffffff, rnd(24, 60), 3, { alpha: 0 }, 200, 970, true); }
        else { squash(f, 0.18, 220); lunge(f, f.fd.flip ? -12 : 12, 0, 220, e.a === "cast" ? 16 : 0); if (e.a === "attack3") ring(sc, f.x, f.y, 20, 150, 0xff6a5c, 380, 6, 19, true); }
      }
    } else if (e.e === "tele") {
      f = sc.fv[e.uid];
      if (f) for (var k = 0; k < 10; k++) {                     // power gathering around them while they wind up
        var a = rnd(0, Math.PI * 2);
        bit(sc, f.x + Math.cos(a) * 70, f.y - f.h / 2 + Math.sin(a) * 60, 0xff6a5c, 5, 5, { x: f.x, y: f.y - f.h / 2, alpha: 0.2 }, Math.min(600, e.ms), 976, true);
      }
      if (f && !e.note && Math.random() < 0.4) shout(f.key, "cast", 1600);
    } else if (e.e === "dodge") {
      v = sc.view[e.slot]; if (v) { dust(sc, v.x, v.y, 6); squash(v, 0.2, 180); }
    } else if (e.e === "dmg") {
      f = sc.fv[e.uid]; if (!f || e.quiet) return;
      squash(f, e.big || e.crit ? 0.16 : 0.07, 150);
      if (e.big || e.crit) { ring(sc, f.x, f.y - f.h * 0.45, 6, 44, e.crit ? 0xffd866 : 0xffffff, 230, 5); shout(f.key, "hurt", 1500); }
    } else if (e.e === "hurt") {
      v = sc.view[e.slot]; if (!v || e.tick) return;
      squash(v, 0.2, 200);
      shout(v.key, "hurt", 700, "hurt");
      if (e.slot === sc.me) tint(sc, 0xff2020, 0.2, 260);
    } else if (e.e === "heal") {
      v = sc.view[e.who]; if (v) plus(sc, v.x, v.y - 10, 0x7be08a);
    } else if (e.e === "txt") {
      v = sc.view[e.slot]; if (!v) return;
      if (e.text === "KNOCKED OUT!") { dust(sc, v.x, v.y, 16); ring(sc, v.x, v.y, 8, 50, 0x9aa0b5, 420, 4, 19, true); shout(v.key, "down", 300, "down", true); }
      else if (e.text === "BACK UP!") { beam(sc, v); shout(v.key, "win", 500); lunge(v, 0, 0, 420, 24); }
      else if (e.text === "PERFECT!") { ring(sc, v.x, v.y - 26, 6, 64, 0x7be08a, 320, 6); tint(sc, 0x7be08a, 0.14, 220); }
    } else if (e.e === "shout") {
      f = sc.fv[e.uid] || sc.boss;
      if (e.text === "BREAK!") { [0, 80, 160].forEach(function (d) { sc.time.delayedCall(d, function () { ring(sc, f.x, f.y - f.h / 2, 10, 120, 0xffd866, 380, 6); }); }); shout(f.key, "hurt", 0); }
      else if (e.text === "PHASE 2!" || e.text === "RAGE!") { ring(sc, f.x, f.y, 20, 220, 0xff5a3c, 620, 8, 19, true); rise(sc, f.x, f.y, 0xff5a3c, 26, 50); squash(f, 0.3, 340); shout(f.key, "cast", 0); tint(sc, 0xff5a3c, 0.2, 500); }
      else if (e.text === "SECOND WIND!") { tint(sc, 0x7be08a, 0.3, 700); }
    } else if (e.e === "boom") {
      if (e.col === 0xffe066 && e.r === 34) bolt(sc, e.x + rnd(-40, 40), e.y - 150, e.x, e.y - 20, 0xffe066);          // the Dog Shocker
      else if (!e.col) dust(sc, e.x, e.y, 6);
    } else if (e.e === "pend" && before) {
      sparks(sc, before.x, before.y - 24, [0xffffff, 0xffd866], 6, 26, 200);
    } else if (e.e === "tp" && before) {
      v = sc.view[e.slot]; if (!v) return;
      for (var j = 0; j < 6; j++) bit(sc, before.x + (e.x - before.x) * j / 6, before.y - 28 + (e.y - before.y) * j / 6, hue(v.key)[1], 22, 4, { alpha: 0, scaleX: 0.2 }, 260, 975, true);
      dust(sc, before.x, before.y, 8);
    } else if (e.e === "down") {
      f = sc.fv[e.uid]; if (!f) return;
      [0, 120, 260].forEach(function (d) { sc.time.delayedCall(d, function () { sparks(sc, f.x + rnd(-30, 30), f.y - rnd(20, f.h), [0xffffff, 0xffd866, 0xff8a3d], 16, 80, 460); }); });
      ring(sc, f.x, f.y - f.h / 2, 12, 140, 0xffffff, 520, 6);
      dust(sc, f.x, f.y, 18);
      shout(f.key, "down", 0);
    } else if (e.e === "end") {
      var mine = sc.view[sc.me];
      if (!e.win) return;
      var cols = [0xffd866, 0xff5a7a, 0x6ec1ff, 0x7be08a, 0xffffff];
      for (var n = 0; n < [20, 50, 90, 130, 180][level()]; n++) {
        var x = rnd(0, W), r = sc.add.rectangle(x, rnd(-120, -10), 7, 4, cols[n % cols.length]).setDepth(985);
        gone(sc, r, { x: x + rnd(-80, 80), y: rnd(420, 620), angle: rnd(-540, 540) }, rnd(1400, 2600), "Sine.easeIn", rnd(0, 700));
      }
      if (mine) sc.time.delayedCall(350, function () { shout(mine.key, "win", 0, "win", true); });
    }
  }
  function beam(sc, v) {
    var r = keep(sc, sc.add.rectangle(v.x, v.y, 34, 260, 0xfff6c8, 0.75).setOrigin(0.5, 1).setDepth(972).setBlendMode(ADD));
    gone(sc, r, { scaleX: 0.05, alpha: 0 }, 520);
    ring(sc, v.x, v.y, 8, 46, 0xfff6c8, 500, 4, 19, true);
  }

  var oldPlay = P.play;
  P.play = function (e) {
    var before = null;                                          // where the thing was, before this event moves or removes it
    if (e.e === "pend") { var q = this.projV[e.id]; if (q) before = { x: q.x, y: q.y }; }
    else if (e.e === "tp") { var w = this.view[e.slot]; if (w) before = { x: w.x, y: w.y }; }
    oldPlay.apply(this, arguments);
    var sc = this;
    safe(function () { onEvent(sc, e, before); });
  };

  var oldDraw = P.draw;
  P.draw = function (dt, time) {
    oldDraw.apply(this, arguments);
    var sc = this, frozen = time < this.freezeUntil;
    safe(function () {
      var step = time - (sc.fxAt || 0) > [200, 110, 75, 55, 40][level()];
      if (step) sc.fxAt = time;
      Object.keys(sc.view).concat(Object.keys(sc.fv).map(function (u) { return "f" + u; })).forEach(function (k) {
        var a = k.charAt(0) === "f" ? sc.fv[k.slice(1)] : sc.view[k];
        if (!a || a.away) return;
        if (!frozen) move(sc, a, time);
        if (!step || !a.alive) return;
        if (a.moving > time && Math.random() < 0.3) bit(sc, a.x + rnd(-6, 6), a.y - 2, 0xd8cfb8, 5, 5, { y: "-=8", alpha: 0 }, 260, 18 + a.y * 0.1);
        if (a.slot !== undefined) {
          if (a.flags & 8) bit(sc, a.x + rnd(-10, 10), a.y - rnd(4, 40), 0xff8a3d, 4, 7, { y: "-=18", alpha: 0 }, 320, 40 + a.y * 0.1, true);       // on fire
          if (a.flags & 64) bit(sc, a.x + rnd(-18, 18), a.y - rnd(0, 50), 0xffe27a, 3, 9, { y: "-=26", alpha: 0 }, 460, 40 + a.y * 0.1, true);      // golden body
          if (sc.ended && sc.win && !a.lunge) lunge(a, 0, 0, 420, 22);
        } else {
          if (a.flags & 2) bit(sc, a.x + rnd(-24, 24), a.y - a.h - rnd(0, 12), 0xffe066, 6, 6, { angle: 180, alpha: 0 }, 420, 981, true);          // seeing stars
          if (a.hp > 0 && a.hp <= a.maxHp * 0.55 && a.main) bit(sc, a.x + rnd(-34, 34), a.y - rnd(0, a.h * 0.7), a.hp <= a.maxHp * 0.25 ? 0xc04cff : 0xff5a3c, 4, 8, { y: "-=30", alpha: 0 }, 520, 19 + a.y * 0.1, true);
        }
      });
      if (step && !frozen) Object.keys(sc.projV).forEach(function (id) {                 // trails behind flying things
        var q = sc.projV[id];
        bit(sc, q.x, q.y - 24, q.o.fillColor || 0xffffff, 8, 8, { alpha: 0, scale: 0.2 }, 240, 59 + q.y * 0.1, true);
      });
    });
  };

  // the start: the screen narrows like a film, the boss drops in and their name comes up
  var oldCreate = P.create;
  P.create = function (data) {
    this.fxLive = 0; this.fxAt = 0; this.fxBanner = null;
    oldCreate.apply(this, arguments);
    var sc = this;
    safe(function () {
      Object.keys(sc.fv).forEach(function (u, i) { sc.fv[u].drop = { t0: null, wait: 150 + i * 220 }; });
      var top = sc.add.rectangle(W / 2, -40, 1100, 80, 0x000000).setDepth(985), bottom = sc.add.rectangle(W / 2, 640, 1100, 80, 0x000000).setDepth(985);
      top.__film = bottom.__film = true;
      var name = UI.text(sc, -260, 330, sc.boss.tag.text, 30, "#ff8a80", { stroke: "#1a1a24", strokeThickness: 9, raw: true }).setOrigin(0.5).setDepth(986);
      sc.tweens.add({ targets: top, y: 0, duration: 220 });
      sc.tweens.add({ targets: bottom, y: 600, duration: 220 });
      sc.tweens.add({ targets: name, x: W / 2, duration: 420, delay: 380, ease: "Back.easeOut" });
      sc.tweens.add({ targets: top, y: -40, delay: 1500, duration: 260, onComplete: function () { top.destroy(); } });
      sc.tweens.add({ targets: bottom, y: 640, delay: 1500, duration: 260, onComplete: function () { bottom.destroy(); } });
      sc.tweens.add({ targets: name, x: W + 300, alpha: 0, delay: 1400, duration: 260, onComplete: function () { name.destroy(); } });
    });
  };

  /* ================================================================ emotes: whoever sends one hops */
  if (typeof MapScene !== "undefined") {
    var oldMapUpdate = MapScene.prototype.update;
    MapScene.prototype.update = function (time, delta) {
      var r = oldMapUpdate.apply(this, arguments), p = this.player;
      if (p && p.emoteHop !== undefined && p.img && p.img.active) {
        p.emoteHop += Math.min(50, delta || 16);
        if (p.emoteHop >= 520) delete p.emoteHop;
        else { var up = Math.abs(Math.sin(p.emoteHop / 260 * Math.PI)) * 18; p.img.y -= up; p.tag.y -= up; }
      }
      return r;
    };
  }
  if (typeof COOP !== "undefined") {
    var emit = COOP.emit;
    COOP.emit = function (name, data) {
      emit.apply(this, arguments);
      if (name !== "emote" || !data) return;
      safe(function () {
        if (COOP.arena) { var v = COOP.arena.view[data.slot]; if (v) { lunge(v, 0, 0, 380, 22); rise(COOP.arena, v.x, v.y, 0xffffff, 5, 16); } return; }
        var s = COOP.ghostScene, a = null;
        if (data.slot === COOP.me) { s = game.scene.getScenes(true).filter(function (x) { return x.player && x.makeActor; })[0]; a = s && s.player; }
        else a = COOP.ghosts[data.slot];
        if (!s || !s.sys.isActive() || !a || !a.img || !a.img.active || a.hopping) return;
        if (data.slot === COOP.me) { a.emoteHop = 0; dust(s, a.x, a.y, 7); return; }
        a.hopping = true;
        var sx = a.img.scaleX, sy = a.img.scaleY;
        s.tweens.add({ targets: a.img, scaleX: sx * 0.85, scaleY: sy * 1.22, duration: 130, yoyo: true, repeat: 1,
          onComplete: function () { a.hopping = false; if (a.img.active) a.img.setScale(sx, sy); } });
        dust(s, a.x, a.y, 7);
      });
    };
  }
})();
