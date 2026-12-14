// anim-world.js - how characters move on the walking screens (every MapScene).
//   * you and your gang: squash and stretch in step, a lean into the walk, dust at the feet, a settle when stopping
//   * friends waiting on the map: glances, little hops and sways, and they turn to look when you come close
//   * the "!" bubble pops in, and a friend who joins gets a burst of sparkles
// Only looks: positions, speeds and rules are untouched. Loads after fx-core.js, before main.js.

(function () {
  var DUST = [0xb5a688, 0xd8cbb0, 0xefe6d2];
  var NEAR = 92;             // friends notice you inside this distance
  var SETTLE = 280;          // ms of bounce after stopping

  // one note per screen, thrown away when the screen closes (scenes are reused)
  function state(s) {
    if (s.__aw) return s.__aw;
    var st = s.__aw = { npcs: [], join: null, bubbleX: null, bubbleY: 0, popT: 0 };
    s.events.once("shutdown", function () { s.__aw = null; });
    return st;
  }

  // one note per walking character; it dies together with the actor
  function walker(a, walkT) {
    return a.__w || (a.__w = {
      x: a.x, y: a.y, walkT: walkT, hold: 0, walkMs: 0, stillMs: 0, stopT: -1, ran: false, lean: 0, dir: 0, face: 0,
      step: Math.floor(walkT * 12 / Math.PI), clock: Math.random() * 6000,
      hopT: -1, hopH: 0, next: 2500 + Math.random() * 3500, lookMs: 0, flipped: false, baseFlip: false
    });
  }

  // a puff at the feet. dir: -1 / 1 = walking left / right (the dust trails behind), 0 = both sides
  function dust(s, a, n, big, dir) {
    FX.emit(s, a.x - dir * 7, a.y - 2, {
      n: n, tex: "fx_dot", tint: DUST, add: false, depth: a.y - 0.5, spread: [7, 2],
      angle: dir > 0 ? [180, 240] : (dir < 0 ? [-60, 0] : [180, 360]),
      speed: big ? [22, 62] : [12, 36], drag: 3, gravity: -12,
      life: big ? [300, 520] : [240, 420], scale: big ? [0.5, 1.15] : [0.35, 0.85], alpha: big ? [0.55, 0] : [0.42, 0]
    });
  }

  // Which picture (frames.js): the direction you walk in, a step of the walk cycle, a blink or a change of stance when standing.
  function frame(s, a, w, walking, run, dx, dy, dt, moved) {
    if (!GFX.p.frames || !a.img || !a.img.active || !ART.sprites[a.key] || !ART.sprites[a.key].face) return;
    if (!FRAMES.ensure(s, a.key)) return;
    if (moved) {                                       // which way: smoothed, so a single sideways nudge does not turn them round
      w.vx = (w.vx || 0) * 0.6 + dx * 0.4; w.vy = (w.vy || 0) * 0.6 + dy * 0.4;
      w.fd = FRAMES.dir8(w.vx, w.vy);
    }
    var fd = w.fd || (w.fd = { d: "d", flip: false });
    var name, n;
    if (walking) {
      var act = run ? "run" : "walk";
      n = Math.floor(w.walkT * 12 / Math.PI) % 4;
      name = FRAMES.name(s, a.key, fd.d, act, n);
      w.idleMs = 0; w.stance = 0;
    } else {
      w.idleMs = (w.idleMs || 0) + dt;
      var blink = (w.idleMs % 3400) > 3250;                 // eyes shut for a moment, every few seconds
      if (w.idleMs > 5200 && !w.stance && Math.random() < 0.004) { w.stance = 1; w.stanceMs = 1400 + Math.random() * 900; }
      if (w.stance) { w.stanceMs -= dt; if (w.stanceMs <= 0) w.stance = 0; }
      if (w.stance) name = FRAMES.name(s, a.key, fd.d, "idle2", Math.floor(w.stanceMs / 450) % 3);
      else name = FRAMES.name(s, a.key, fd.d, "idle", blink ? 2 : (Math.sin(w.clock / 520) > 0.6 ? 1 : 0));
    }
    if (name && a.img.texture.key !== name) a.img.setTexture(name);
    if (name) a.img.setFlipX(fd.flip);
  }

  // squash, stretch, lean and dust for someone who walks (you, or a friend behind you)
  function pose(s, a, walkT, dt, holdMs, dusty) {
    var w = walker(a, walkT);
    var stepped = walkT !== w.walkT;                  // the game's own idea of "walking"
    w.hold = stepped ? holdMs : Math.max(0, w.hold - dt);   // followers pause for a frame now and then: ignore that
    var walking = stepped || w.hold > 0;
    var dx = a.x - w.x, dy = a.y - w.y;
    var moved = dx * dx + dy * dy > 0.04;
    w.x = a.x; w.y = a.y; w.walkT = walkT;
    w.clock += dt;

    var big = a.key === "auto" ? 1.6 : 1;             // Auto moves like a spring
    var sx = 1, sy = 1, shade = 1, lean = 0, v, k;

    if (walking) {
      var run = !!s.running;
      w.ran = run; w.walkMs += dt; w.stillMs = 0; w.stopT = -1; w.lookMs = 0;
      var ph = Math.abs(Math.sin(walkT * 12));        // 0 = foot on the floor, 1 = top of the bob
      v = (ph - 0.62) * (run ? 0.13 : 0.085) * big;
      sy = 1 + v; sx = 1 - v * 0.8;
      shade = 1 - 0.14 * ph;
      var dir = dx > 0.3 ? 1 : (dx < -0.3 ? -1 : 0);
      if (stepped) w.face = dir;                      // on a skipped frame keep leaning the same way
      lean = w.face * (run ? 4.5 : 2.5);
      if (dir) {
        if (run && w.dir && dir !== w.dir && dusty) dust(s, a, 6, true, dir);     // a skid when turning round at a run
        w.dir = dir;
      }
      var step = Math.floor(walkT * 12 / Math.PI);    // a new step: the foot just touched the floor
      if (step !== w.step) {
        w.step = step;
        if (moved && dusty) dust(s, a, run ? 5 : 2, run, dir);
      }
    } else {
      if (w.walkMs > 180) {                           // just stopped
        w.stopT = 0;
        if (dusty) dust(s, a, w.ran ? 8 : 4, w.ran, 0);
      }
      w.walkMs = 0; w.dir = 0; w.face = 0;
      if (w.stopT >= 0) {
        w.stopT += dt;
        k = w.stopT / SETTLE;
        if (k >= 1) w.stopT = -1;
        else {
          v = Math.sin(k * Math.PI * 2) * (1 - k) * (w.ran ? 0.16 : 0.11) * big;
          sy = 1 - v; sx = 1 + v * 0.8;
        }
      } else {
        w.stillMs += dt;                              // breathing, eased in
        v = Math.sin(w.clock / 520) * 0.018 * Math.min(1, w.stillMs / 400);
        sy = 1 + v; sx = 1 - v * 0.5;
      }
    }

    w.lean += (lean - w.lean) * Math.min(1, dt / 90);
    if (!lean && Math.abs(w.lean) < 0.08) w.lean = 0;
    a.img.setScale(a.scale * sx, a.scale * sy);
    a.img.angle = w.lean;
    a.shadow.setScale(shade);
    frame(s, a, w, walking, !!s.running, dx, dy, dt, moved);
    return w;
  }

  // a hop on top of wherever the game has just put them (only for actors the game re-places every frame)
  function hopOffset(w, dt) {
    if (w.hopT < 0) return 0;
    w.hopT += dt;
    var k = w.hopT / 340;
    if (k >= 1) { w.hopT = -1; return 0; }
    return -Math.sin(k * Math.PI) * w.hopH;
  }

  /* ---------------- you ---------------- */
  var oldUpdate = MapScene.prototype.update;
  MapScene.prototype.update = function (time, delta) {
    var r = oldUpdate.apply(this, arguments);
    var p = this.player;
    if (!p || !p.img || !p.img.active) return r;
    var st = state(this), dt = Math.min(50, delta || 16);
    pose(this, p, this.walkT, dt, 0, true);
    friends(this, st, p, dt);
    bubble(this, st, dt);
    return r;
  };

  /* ---------------- your gang ---------------- */
  var oldFollow = MapScene.prototype.moveFollowers;
  MapScene.prototype.moveFollowers = function (delta) {
    var list = this.followers, i, a, w;
    // put a glance back the right way before the game decides which way they face
    for (i = 0; i < list.length; i++) {
      a = list[i].a; w = a.__w;
      if (w && w.flipped) { a.img.setFlipX(w.baseFlip); w.flipped = false; }
    }
    var r = oldFollow.apply(this, arguments);
    var dt = Math.min(50, delta || 16);
    list = this.followers;
    for (i = 0; i < list.length; i++) {
      var f = list[i];
      a = f.a;
      w = pose(this, a, f.walkT, dt, 90, !!GFX.p.dust);    // phones: only the leader kicks up dust

      // standing around: look about, or hop (not while hidden on the same spot as you: no name tag then)
      if (w.stillMs > 1500 && !this.dlg && a.tag.visible) {
        w.next -= dt;
        if (w.next <= 0) {
          w.next = 2600 + Math.random() * 4200;
          if (Math.random() < 0.6) w.lookMs = 600 + Math.random() * 900;
          else { w.hopT = 0; w.hopH = 7; }
        }
      }
      var off = hopOffset(w, dt);
      if (off) {
        a.img.y += off; a.tag.y += off;
        a.shadow.setScale(1 + off * 0.015);
      }
      if (w.lookMs > 0) {
        w.lookMs -= dt;
        w.baseFlip = a.img.flipX;
        a.img.setFlipX(!w.baseFlip);
        w.flipped = true;
      }
    }
    return r;
  };

  /* ---------------- friends standing on the map ---------------- */
  // Their size is already animated by the idle tweens in scene-mapbase.js, so here we add to it, never replace it.
  var oldIdle = MapScene.prototype.idle;
  MapScene.prototype.idle = function (a, spring) {
    var r = oldIdle.apply(this, arguments);
    if (a && a.img) {
      state(this).npcs.push({ a: a, spring: !!spring, base: a.img.flipX, near: null, lookMs: 0,
        next: 900 + Math.random() * 3500, hopT: -1, hopH: 8, swayT: -1, up: false });
    }
    return r;
  };

  function friends(s, st, p, dt) {
    for (var i = st.npcs.length - 1; i >= 0; i--) {
      var e = st.npcs[i], a = e.a;
      if (a.dead || !a.img.active) { st.npcs.splice(i, 1); continue; }
      var img = a.img;
      var px = p.x - a.x, py = p.y - a.y;
      var reach = e.near ? NEAR + 20 : NEAR;          // some slack, so the edge does not flicker
      var near = px * px + py * py < reach * reach;
      var flip = img.flipX;

      if (near) {                                     // turn to you, with a small "oh, hi" hop the first time
        if (px < -6) flip = true; else if (px > 6) flip = false;
        if (e.near === false && !e.spring && e.hopT < 0) e.hopT = 0;
        e.lookMs = 0;
      } else {
        e.next -= dt;
        if (e.next <= 0) {
          e.next = 2200 + Math.random() * 3800;
          var pick = Math.random();
          if (pick < 0.45) e.lookMs = 500 + Math.random() * 1100;
          else if (pick < 0.72 && !e.spring) e.hopT = 0;
          else e.swayT = 0;
        }
        if (e.lookMs > 0) { e.lookMs -= dt; flip = !e.base; } else flip = e.base;
      }
      e.near = near;
      if (flip !== img.flipX) img.setFlipX(flip);

      if (e.spring) {                                 // Auto hops by himself: just add dust where he lands
        if (img.y < a.y - 10) e.up = true;
        else if (e.up && img.y > a.y - 3) { e.up = false; dust(s, a, 5, false, 0); }
      } else {
        // thinner when taller, wider when shorter
        img.scaleX = a.scale * (1 - (img.scaleY / a.scale - 1) * 0.6);
        if (e.hopT >= 0) {
          var off = hopOffset(e, dt);
          img.y = a.y + off;
          if (a.tag) a.tag.y = a.y - a.lift + off;
          a.shadow.setScale(1 + off * 0.02);
          if (e.hopT < 0) dust(s, a, 3, false, 0);
        }
      }

      if (e.swayT >= 0) {
        e.swayT += dt;
        var k = e.swayT / 800;
        if (k >= 1) { e.swayT = -1; img.angle = 0; }
        else img.angle = Math.sin(k * Math.PI * 2) * (1 - k * 0.5) * 5;
      }
    }
  }

  /* ---------------- the "!" bubble ---------------- */
  function bubble(s, st, dt) {
    var b = s.bubble;
    if (!b || !b.active) return;
    if (!b.visible) { st.bubbleX = null; return; }
    if (st.bubbleX !== b.x || Math.abs(b.y - st.bubbleY) > 20) { st.bubbleX = b.x; st.popT = 0; }     // it has just appeared, or moved to another thing
    st.bubbleY = b.y;
    st.popT += dt;
    var size = 1, tilt = 0;
    if (st.popT < 260) {
      var q = st.popT / 260 - 1;
      size = 0.3 + 0.7 * (1 + 3.2 * q * q * q + 2.2 * q * q);      // overshoots a little, then lands on 1
    } else {
      var t = (st.popT - 260) % 1400;
      if (t < 360) tilt = Math.sin(t / 360 * Math.PI * 4) * 8 * (1 - t / 360);
    }
    b.setScale(size);
    b.angle = tilt;
  }

  /* ---------------- a friend joins ---------------- */
  var oldTalk = MapScene.prototype.talkRecruit;
  MapScene.prototype.talkRecruit = function (id) {
    var rec = this.registry.get("recruited");
    if (rec.indexOf(id) === -1 && rec.length < D.maxParty) state(this).join = id;
    return oldTalk.apply(this, arguments);
  };

  var oldSync = MapScene.prototype.syncGang;
  MapScene.prototype.syncGang = function () {
    var r = oldSync.apply(this, arguments);
    var st = this.__aw;
    if (st && st.join) {
      for (var i = 0; i < this.followers.length; i++) {
        var f = this.followers[i];
        if (f.id !== st.join) continue;
        st.join = null;
        try { celebrate(this, f.a, f.walkT); } catch (e) { console.warn(e); }     // the game saves right after this
        break;
      }
    }
    return r;
  };

  function celebrate(s, a, walkT) {
    var x = a.x, y = a.y - 28;
    if (Math.abs(s.player.x - x) > 6) a.img.setFlipX(s.player.x < x);     // still looking at you, as they were a moment ago
    FX.ring(s, x, y, { tint: 0xffd866, from: 0.15, to: 1.1, ms: 520, a: 0.6, depth: 4050 });
    FX.flash(s, x, y, { tint: 0xffe9a8, from: 0.25, to: 1.3, ms: 380, a: 0.35, depth: 4050 });
    FX.emit(s, x, y, { n: 20, tint: [0xffffff, 0xffd866, 0x9ee6ff], speed: [50, 160], drag: 2.5, gravity: 70,
      life: [450, 900], scale: [0.6, 0.1], spread: [10, 16], depth: 4060 });
    FX.emit(s, x, y, { n: 8, tex: "fx_spark", tint: 0xfff0b0, speed: [130, 230], drag: 3,
      life: [240, 400], scale: [1.1, 0.4], point: true, depth: 4060 });
    var w = walker(a, walkT);
    w.hopT = 0; w.hopH = 16;                          // a happy jump
    SND.sfx("sparkle");
  }
})();
