// fx-core.js - shared helpers for the cinematic layers (look-*.js, anim-*.js, fx-*.js).
// Everything made here cleans itself up when the screen closes.
//
//   FX.tex(scene)                    makes the little textures: vw_glow, vw_vig, fx_dot, fx_ring, fx_spark, fx_leaf, fx_px
//   FX.glow(scene, x, y, opt)        a soft light            { tint, sx, sy, a, depth }
//   FX.emit(scene, x, y, opt)        a burst of particles    (see the list at FX.emit)
//   FX.ring(scene, x, y, opt)        a shock-wave ring       { tint, from, to, ms, a, depth }
//   FX.flash(scene, x, y, opt)       a quick burst of light  { tint, from, to, ms, a, depth }
//   FX.live(scene, fn)               fn(time, delta) every frame until the screen closes; returns a stop function

const FX = {
  // LOW and POTATO (and phones): half the particles, and the layers skip their extras. GFX keeps this up to date.
  low: GFX.q <= 1,

  tex: function (s) {
    CVIEW.tex(s);
    var add = function (key, w, h, draw) {
      if (s.textures.exists(key)) return;
      var cv = document.createElement("canvas"); cv.width = w; cv.height = h;
      draw(cv.getContext("2d"), w, h);
      s.textures.addCanvas(key, cv);
    };
    add("fx_dot", 16, 16, function (c) {
      var g = c.createRadialGradient(8, 8, 0, 8, 8, 8);
      g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.5, "rgba(255,255,255,0.7)"); g.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = g; c.fillRect(0, 0, 16, 16);
    });
    add("fx_ring", 128, 128, function (c) {
      c.strokeStyle = "rgba(255,255,255,0.35)"; c.lineWidth = 12; c.beginPath(); c.arc(64, 64, 54, 0, Math.PI * 2); c.stroke();
      c.strokeStyle = "rgba(255,255,255,1)"; c.lineWidth = 4; c.beginPath(); c.arc(64, 64, 54, 0, Math.PI * 2); c.stroke();
    });
    add("fx_spark", 24, 4, function (c) {
      var g = c.createLinearGradient(0, 0, 24, 0);
      g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(255,255,255,1)");
      c.fillStyle = g; c.fillRect(0, 1, 24, 2);
    });
    add("fx_leaf", 8, 5, function (c) { c.fillStyle = "#ffffff"; c.fillRect(2, 0, 4, 1); c.fillRect(0, 1, 8, 3); c.fillRect(2, 4, 4, 1); });
    add("fx_px", 4, 4, function (c) { c.fillStyle = "#ffffff"; c.fillRect(0, 0, 4, 4); });
  },

  state: function (s) {
    if (s.__fx) return s.__fx;
    var st = s.__fx = { parts: [], ticks: [] };
    var run = function (time, delta) { FX.step(st, time, Math.min(50, delta)); };
    s.events.on("update", run);
    s.events.once("shutdown", function () { s.events.off("update", run); s.__fx = null; });
    return st;
  },

  live: function (s, fn) {
    var st = FX.state(s);
    st.ticks.push(fn);
    return function () { var i = st.ticks.indexOf(fn); if (i >= 0) st.ticks.splice(i, 1); };
  },

  step: function (st, time, dt) {
    var i, n, p, k, f, d, parts = st.parts;
    // the ticks list can change while it runs (a tick stops itself), so walk a copy that is reused, not made anew each frame
    var ticks = st.run || (st.run = []);
    ticks.length = st.ticks.length;
    for (i = 0; i < ticks.length; i++) ticks[i] = st.ticks[i];
    for (i = 0; i < ticks.length; i++) ticks[i](time, dt);
    // particles: update, and close the gaps of the ones that ended, all in place
    f = dt / 1000;
    for (i = 0, n = 0; i < parts.length; i++) {
      p = parts[i];
      p.t += dt;
      k = p.t / p.life;
      if (k >= 1 || !p.o.active) { p.o.destroy(); continue; }
      if (p.drag) { d = Math.max(0, 1 - p.drag * f); p.vx *= d; p.vy *= d; }
      p.vy += p.g * f;
      p.o.x += p.vx * f; p.o.y += p.vy * f;
      p.o.setScale(p.s0 + (p.s1 - p.s0) * k);
      p.o.setAlpha((p.a0 + (p.a1 - p.a0) * k) * (p.fadeIn ? Math.min(1, k / p.fadeIn) : 1));
      if (p.spin) p.o.angle += p.spin * f;
      else if (p.point) p.o.rotation = Math.atan2(p.vy, p.vx);
      parts[n++] = p;
    }
    parts.length = n;
  },

  glow: function (s, x, y, o) {
    o = o || {};
    FX.tex(s);
    var im = s.add.image(x, y, "vw_glow").setBlendMode(Phaser.BlendModes.ADD).setTint(o.tint === undefined ? 0xffffff : o.tint)
      .setScale(o.sx === undefined ? 1 : o.sx, o.sy === undefined ? (o.sx === undefined ? 1 : o.sx) : o.sy)
      .setAlpha(o.a === undefined ? 0.3 : o.a);
    if (o.depth !== undefined) im.setDepth(o.depth);
    return im;
  },

  // opt: n, tex ("fx_dot"), tint (number or list), speed [min,max] px/s, angle [min,max] degrees (0 = right, -90 = up),
  //      gravity px/s2, drag, life [min,max] ms, scale [from,to], alpha [from,to], spread [x,y], depth,
  //      add (true = glowing), spin (deg/s), point (turn to face where it flies), fadeIn (share of life),
  //      fixed (pinned to the screen, not the map)
  emit: function (s, x, y, o) {
    FX.tex(s);
    var st = FX.state(s);
    var n = o.n || 8;
    n = Math.ceil(n * GFX.p.parts);
    var max = GFX.p.maxParts;
    var between = function (r, d) { r = r || d; return r[0] + Math.random() * (r[1] - r[0]); };
    var sc = o.scale || [1, 0.3], al = o.alpha || [1, 0], sp = o.spread || [0, 0];
    for (var i = 0; i < n && st.parts.length < max; i++) {
      var ang = between(o.angle, [0, 360]) * Math.PI / 180, v = between(o.speed, [30, 90]);
      var tint = Array.isArray(o.tint) ? o.tint[(Math.random() * o.tint.length) | 0] : (o.tint === undefined ? 0xffffff : o.tint);
      var im = s.add.image(x + (Math.random() * 2 - 1) * sp[0], y + (Math.random() * 2 - 1) * sp[1], o.tex || "fx_dot")
        .setTint(tint).setScale(sc[0]).setAlpha(o.fadeIn ? 0 : al[0]);
      if (o.add !== false) im.setBlendMode(Phaser.BlendModes.ADD);
      if (o.depth !== undefined) im.setDepth(o.depth);
      if (o.fixed) im.setScrollFactor(0);
      st.parts.push({ o: im, t: 0, life: between(o.life, [400, 800]), vx: Math.cos(ang) * v, vy: Math.sin(ang) * v,
        g: o.gravity || 0, drag: o.drag || 0, s0: sc[0], s1: sc[1], a0: al[0], a1: al[1],
        spin: o.spin ? (Math.random() * 2 - 1) * o.spin : 0, point: !!o.point, fadeIn: o.fadeIn || 0 });
    }
  },

  ring: function (s, x, y, o) {
    o = o || {};
    FX.tex(s);
    var im = s.add.image(x, y, "fx_ring").setBlendMode(Phaser.BlendModes.ADD).setTint(o.tint === undefined ? 0xffffff : o.tint)
      .setScale(o.from === undefined ? 0.1 : o.from).setAlpha(o.a === undefined ? 0.9 : o.a);
    if (o.depth !== undefined) im.setDepth(o.depth);
    s.tweens.add({ targets: im, scale: o.to === undefined ? 1.2 : o.to, alpha: 0, duration: o.ms || 420, ease: "Cubic.easeOut",
      onComplete: function () { im.destroy(); } });
    return im;
  },

  flash: function (s, x, y, o) {
    o = o || {};
    var im = FX.glow(s, x, y, { tint: o.tint, sx: o.from === undefined ? 0.3 : o.from, a: o.a === undefined ? 0.85 : o.a, depth: o.depth });
    s.tweens.add({ targets: im, scale: o.to === undefined ? 1.8 : o.to, alpha: 0, duration: o.ms || 320, ease: "Quad.easeOut",
      onComplete: function () { im.destroy(); } });
    return im;
  }
};
