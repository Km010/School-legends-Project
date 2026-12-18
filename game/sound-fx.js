// sound-fx.js - fuller, more cinematic sound. Everything is made by the browser (no audio files).
//   - every SND.sfx gets extra body, a sharper start and a small room echo
//   - new effects: ko, shield, powerup, debuff, sparkle, cheer, charge
//   - a soft background sound for each place (birds, murmur, a clock, drips, fight tension, title air)
//   - a little warmth and width on the music (not on phones)
// It only wraps audio.js; delete its <script> line and the old sound is back.

(function () {
  if (typeof SND === "undefined") return;

  var old = { tone: SND.tone, noise: SND.noise, sfx: SND.sfx, unlock: SND.unlock, music: SND.music, setVolume: SND.setVolume, set: SETTINGS.set };
  var rig = null;          // the echo and warmth boxes, built once for the audio context
  var mod = null;          // set only while the original SND.sfx runs: where its notes go, and how they are changed
  var AMB = { want: null, bed: null, timer: 0, calm: false };

  var low = function () { return typeof FX !== "undefined" && !!FX.low; };
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var pick = function (list) { return list[(Math.random() * list.length) | 0]; };
  var warn = function (e) { if (window.console) console.warn("sound-fx:", e); };
  var cut = function (n) { try { n.disconnect(); } catch (e) { /* already gone */ } };

  /* ---------------- noise and echo buffers ---------------- */
  var cache = {};
  function buffer(name, make) {
    var c = SND.ctx;
    if (!cache[name] || cache[name].ctx !== c) cache[name] = { ctx: c, buf: make(c) };
    return cache[name].buf;
  }
  function white() {
    return buffer("white", function (c) {
      var buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      return buf;
    });
  }
  // softer (pink) noise that loops without a click: for wind, room tone and murmur
  function soft() {
    return buffer("soft", function (c) {
      var n = Math.floor(c.sampleRate * 4), f = Math.floor(c.sampleRate * 0.25);
      var buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0), raw = new Float32Array(n + f);
      var b0 = 0, b1 = 0, b2 = 0, i;
      for (i = 0; i < n + f; i++) {
        var w = Math.random() * 2 - 1;
        b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913;
        raw[i] = (b0 + b1 + b2 + w * 0.1848) * 0.18;
      }
      for (i = 0; i < n; i++) d[i] = raw[i];
      for (i = 0; i < f; i++) d[i] = raw[i] * (i / f) + raw[n + i] * (1 - i / f);       // join the end to the start
      return buf;
    });
  }
  function impulse(c, seconds, shape) {
    var len = Math.floor(c.sampleRate * seconds), buf = c.createBuffer(2, len, c.sampleRate), pre = Math.floor(c.sampleRate * 0.008);
    for (var ch = 0; ch < 2; ch++) {
      var d = buf.getChannelData(ch);
      for (var i = pre; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, shape);
    }
    return buf;
  }

  /* ---------------- the echo and warmth boxes ---------------- */
  function getRig() {
    var c = SND.ctx;
    if (!c || !SND.sfxBus || !SND.musicBus) return null;
    if (rig && rig.ctx === c) return rig;
    var r = { ctx: c, dry: SND.sfxBus };
    var gain = function (v, to) { var g = c.createGain(); g.gain.value = v; g.connect(to); return g; };
    var lowpass = function (hz, to) { var f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = hz; f.connect(to); return f; };

    var verb = c.createConvolver();
    verb.buffer = impulse(c, low() ? 0.5 : 0.9, 3);
    // (the browser turns the echo box down a lot by itself, so it is turned back up here to be heard)
    verb.connect(lowpass(4200, gain(1.3, SND.out)));
    // three "rooms": the sound goes to the effects channel as before, and a part of it into the echo
    [["small", 0.12], ["mid", 0.24], ["big", 0.42]].forEach(function (p) {
      var strip = gain(1, SND.sfxBus);
      strip.connect(gain(p[1], verb));
      r[p[0]] = strip;
    });

    // warmth and width for the music: a copy taken after the volume control, so it follows the setting
    if (!low()) {
      var hall = c.createConvolver();
      hall.buffer = impulse(c, 1.1, 3.2);
      hall.connect(lowpass(2600, gain(1, SND.out)));
      SND.musicBus.connect(gain(0.14, hall));
      if (c.createStereoPanner && c.createDelay) {
        [[0.011, -0.85], [0.019, 0.85]].forEach(function (side) {
          var d = c.createDelay(0.1), p = c.createStereoPanner();
          d.delayTime.value = side[0];
          p.pan.value = side[1];
          p.connect(gain(0.09, SND.out));
          d.connect(p);
          SND.musicBus.connect(d);
        });
      }
    }
    rig = r;
    return r;
  }

  /* ---------------- one-shot building blocks (they tidy themselves up) ---------------- */
  function finishOff(src, nodes) {
    src.onended = function () { cut(src); nodes.forEach(cut); };
  }
  function into(to, pan, nodes) {
    var c = SND.ctx;
    if (!pan || !c.createStereoPanner) return to;
    var p = c.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, pan));
    p.connect(to);
    nodes.push(p);
    return p;
  }
  function envelope(g, at, len, vol, attack) {
    var a = Math.max(0.002, Math.min(attack || 0.006, len * 0.8));
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(vol, at + a);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  }
  // a note: wave shape, start pitch, end pitch (0 = same), when, how long, how loud, swell time, left/right
  function blip(to, type, f0, f1, at, len, vol, attack, pan) {
    var c = SND.ctx, o = c.createOscillator(), g = c.createGain(), nodes = [g];
    o.type = type;
    o.frequency.setValueAtTime(f0, at);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), at + len);
    envelope(g, at, len, vol, attack);
    o.connect(g);
    g.connect(into(to, pan, nodes));
    finishOff(o, nodes);
    o.start(at);
    o.stop(at + len + 0.02);
  }
  // filtered noise: when, how long, how loud, filter type, start and end of the filter, sharpness, swell time
  function air(to, at, len, vol, type, f0, f1, q, attack, pan) {
    var c = SND.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(), nodes = [fl, g];
    s.buffer = white();
    s.loop = true;
    fl.type = type;
    fl.Q.value = q || 0.8;
    fl.frequency.setValueAtTime(f0, at);
    if (f1) fl.frequency.exponentialRampToValueAtTime(f1, at + len);
    envelope(g, at, len, vol, attack || 0.003);
    s.connect(fl);
    fl.connect(g);
    g.connect(into(to, pan, nodes));
    finishOff(s, nodes);
    s.start(at, Math.random() * 1.2);
    s.stop(at + len + 0.02);
  }
  // a run of tiny high notes
  function glint(to, notes, at, gap, vol) {
    notes.forEach(function (f, i) { blip(to, "sine", f, 0, at + i * gap, 0.22, vol, 0.004, i % 2 ? 0.45 : -0.45); });
  }

  /* ---------------- how the original effects are changed ----------------
     room: which echo; trim: the old sound is turned down a little to make space for the new layer
     (so nothing gets louder); bend: a small random change of pitch, so it never sounds twice the same */
  var BASE = {
    ok: { room: "small" }, back: { room: "small" }, error: { room: "small", trim: 0.85 }, tick: { room: "small" }, flutter: { room: "small" },
    step: { room: "step", trim: 0.75, bend: 0.1 },
    door: { room: "mid", trim: 0.8 }, save: { room: "big", trim: 0.9 }, join: { room: "big", trim: 0.9 },
    clank: { room: "mid", trim: 0.85 }, coin: { room: "small", trim: 0.95 },
    swing: { room: "small", trim: 0.85, bend: 0.08 }, hit: { room: "small", trim: 0.8, bend: 0.07 },
    crit: { room: "mid", trim: 0.78, bend: 0.05 }, boom: { room: "big", trim: 0.78, bend: 0.04 },
    heal: { room: "big", trim: 0.85 }, zap: { room: "mid", trim: 0.88, bend: 0.06 }, wind: { room: "mid", trim: 0.85 },
    bark: { room: "mid", trim: 0.9, bend: 0.06 }, bird: { room: "mid", bend: 0.08 }, alarm: { room: "mid", trim: 0.85 },
    rage: { room: "mid", trim: 0.75 }, love: { room: "big", trim: 0.9 }, bell: { room: "big", trim: 0.85 },
    chime: { room: "big", trim: 0.9 }, murmur: { room: "mid" }, whoosh: { room: "mid", trim: 0.85 }, crash: { room: "big", trim: 0.8 }
  };
  var STEP_ROOM = { toilet: "big", hall: "mid", "class": "small", under: "small", fight: "small" };

  SND.tone = function (bus, type, f0, f1, at, len, vol) {
    if (mod && bus === SND.sfxBus) return old.tone.call(SND, mod.bus, type, f0 * mod.bend, f1 ? f1 * mod.bend : f1, at, len, vol * mod.trim);
    return old.tone.apply(SND, arguments);
  };
  SND.noise = function (bus, at, len, vol, filter, f0, f1) {
    if (mod && bus === SND.sfxBus) return old.noise.call(SND, mod.bus, at, len, vol * mod.trim, filter, f0 ? f0 * mod.bend : f0, f1 ? f1 * mod.bend : f1);
    return old.noise.apply(SND, arguments);
  };

  /* ---------------- the extra layers, and the new effects ---------------- */
  // r = the rooms, t = start time, k = this time's pitch change
  var LAYERS = {
    move: function (r, t) { blip(r.dry, "sine", 1320, 0, t, 0.035, 0.022); },
    ok: function (r, t) { blip(r.small, "sine", 330, 0, t, 0.1, 0.045); blip(r.small, "sine", 1980, 0, t + 0.05, 0.12, 0.016); },
    back: function (r, t) { blip(r.small, "sine", 260, 150, t, 0.13, 0.045); },
    error: function (r, t) { blip(r.small, "sine", 82, 55, t, 0.22, 0.05); },
    step: function (r, t, k) {
      if (AMB.want === "outdoor" || AMB.want === "yard") { air(r.dry, t, 0.075, 0.01, "bandpass", rnd(1800, 3200), 0, 0.7, 0.012); return; }
      var to = r[STEP_ROOM[AMB.want]] || r.dry;                    // shoes on a hard floor
      air(to, t, 0.02, 0.014, "bandpass", 2100 * k, 0, 2.5);
      blip(to, "sine", 150 * k, 80, t, 0.06, 0.009);
    },
    door: function (r, t) {
      air(r.mid, t, 0.018, 0.08, "highpass", 2600);
      blip(r.mid, "sine", 95, 48, t + 0.1, 0.2, 0.09);
      air(r.mid, t + 0.13, 0.025, 0.07, "bandpass", 1500, 0, 3);
    },
    save: function (r, t) { glint(r.big, [2093, 2637, 3136, 4186], t + 0.22, 0.055, 0.018); },
    join: function (r, t) { blip(r.big, "triangle", 130.8, 0, t, 0.65, 0.085, 0.02); glint(r.big, [1568, 2093, 2637], t + 0.45, 0.07, 0.016); },
    clank: function (r, t) {
      [0, 0.2].forEach(function (d) { blip(r.mid, "sine", 3730, 3690, t + d, 0.18, 0.022); blip(r.mid, "sine", 210, 120, t + d, 0.08, 0.055); });
    },
    coin: function (r, t) { air(r.dry, t, 0.012, 0.05, "highpass", 6000); blip(r.small, "sine", 2637, 0, t + 0.07, 0.26, 0.018); },
    swing: function (r, t, k) { air(r.small, t, 0.2, 0.08, "bandpass", 500 * k, 2200 * k, 1.4, 0.07); },
    hit: function (r, t, k) { blip(r.small, "sine", 150 * k, 52, t, 0.14, 0.09); air(r.small, t, 0.014, 0.09, "highpass", 3200 * k); },
    crit: function (r, t, k) {
      blip(r.mid, "sine", 96 * k, 34, t, 0.36, 0.13);
      air(r.mid, t, 0.025, 0.13, "highpass", 2600);
      blip(r.mid, "triangle", 2350 * k, 2250 * k, t + 0.01, 0.38, 0.025);
    },
    heal: function (r, t) {
      glint(r.big, [1568, 1976, 2349, 2960, 3520], t + 0.1, 0.06, 0.015);
      air(r.big, t, 0.55, 0.022, "bandpass", 2500, 6000, 0.8, 0.22);
    },
    boom: function (r, t) {
      blip(r.mid, "sine", 62, 28, t, 0.95, 0.15, 0.012);
      air(r.mid, t, 0.06, 0.13, "highpass", 1800);
      for (var i = 0, n = low() ? 3 : 7; i < n; i++) air(r.big, t + rnd(0.1, 0.65), rnd(0.02, 0.07), rnd(0.025, 0.07), "bandpass", rnd(500, 2600), 0, 2);    // bits falling
    },
    zap: function (r, t) {
      for (var i = 0, n = low() ? 2 : 4; i < n; i++) air(r.mid, t + i * 0.035 + rnd(0, 0.02), 0.014, 0.08, "highpass", rnd(3000, 6000));
      blip(r.mid, "square", rnd(1900, 2600), 200, t, 0.07, 0.025);
    },
    wind: function (r, t) { air(r.mid, t, 0.65, 0.085, "bandpass", 300, 1500, 2, 0.28); },
    bark: function (r, t, k) { blip(r.mid, "triangle", 210 * k, 120, t, 0.08, 0.06); blip(r.mid, "triangle", 235 * k, 130, t + 0.15, 0.09, 0.06); },
    bird: function (r, t, k) { blip(r.mid, "sine", 2600 * k, 3900 * k, t + 0.34, 0.08, 0.045); },
    alarm: function (r, t) { [0, 0.16, 0.32].forEach(function (d) { blip(r.mid, "sine", 110, 0, t + d, 0.14, 0.06); }); },
    rage: function (r, t) {
      blip(r.mid, "sine", 40, 112, t, 0.78, 0.13, 0.3);
      air(r.mid, t + 0.45, 0.4, 0.055, "bandpass", 600, 1800, 1, 0.16);
    },
    love: function (r, t) { glint(r.big, [1319, 1568, 1976, 2637], t + 0.24, 0.09, 0.016); },
    bell: function (r, t) {
      [659.3, 523.3, 587.3, 392].forEach(function (f, i) {
        var at = t + i * 0.32;
        blip(r.big, "sine", f * 2.76, 0, at, 0.36, 0.015);        // the metal "ting"
        blip(r.big, "sine", f * 0.5, 0, at, 0.75, 0.035, 0.012);  // the deep hum of the bell
      });
    },
    chime: function (r, t) { [659.3, 523.3, 392].forEach(function (f, i) { blip(r.big, "sine", f * 2, 0, t + i * 0.34, 0.55, 0.025, 0.01); }); },
    whoosh: function (r, t) { air(r.mid, t, 0.5, 0.08, "bandpass", 160, 900, 1.2, 0.22); },
    crash: function (r, t) { blip(r.mid, "sine", 70, 30, t, 1.15, 0.12, 0.012); air(r.big, t, 1.3, 0.065, "highpass", 6000, 3500); },

    /* new effects */
    ko: function (r, t) {                                           // somebody goes down
      blip(r.mid, "sine", 170, 38, t, 0.5, 0.3, 0.008);
      blip(r.mid, "square", 392, 98, t + 0.02, 0.36, 0.055);
      air(r.mid, t, 0.45, 0.18, "lowpass", 1400, 110);
      air(r.small, t, 0.02, 0.12, "highpass", 2500);
      blip(r.big, "triangle", 196, 147, t + 0.18, 0.42, 0.065, 0.02);
    },
    shield: function (r, t) {
      blip(r.mid, "triangle", 1318.5, 0, t, 0.5, 0.085);
      blip(r.mid, "sine", 1975.5, 0, t + 0.012, 0.65, 0.055);
      blip(r.mid, "sine", 2960, 0, t + 0.025, 0.35, 0.022);
      air(r.mid, t, 0.24, 0.08, "bandpass", 900, 4200, 2, 0.09);
      blip(r.small, "sine", 220, 440, t, 0.22, 0.08);
    },
    powerup: function (r, t) {
      [261.6, 329.6, 392, 523.3, 659.3, 784].forEach(function (f, i) {
        blip(r.mid, "square", f, 0, t + i * 0.055, 0.12, 0.05);
        blip(r.mid, "sine", f * 2, 0, t + i * 0.055, 0.14, 0.03);
      });
      air(r.mid, t, 0.45, 0.06, "bandpass", 500, 5000, 1.2, 0.3);
      blip(r.big, "triangle", 1046.5, 0, t + 0.33, 0.5, 0.085);
    },
    debuff: function (r, t) {                                       // two notes that rub against each other, sliding down
      blip(r.mid, "triangle", 660, 185, t, 0.52, 0.13);
      blip(r.mid, "sine", 622, 170, t + 0.03, 0.48, 0.065);
      blip(r.mid, "sawtooth", 330, 92, t + 0.02, 0.5, 0.04);
      air(r.mid, t, 0.45, 0.075, "lowpass", 1600, 180, 1, 0.05);
    },
    sparkle: function (r, t) {
      for (var i = 0, n = low() ? 4 : 7; i < n; i++) {
        blip(r.big, "sine", pick([2093, 2349, 2637, 3136, 3520, 4186]), 0, t + i * 0.045 + rnd(0, 0.015), 0.17, 0.04, 0.004, rnd(-0.6, 0.6));
      }
    },
    cheer: function (r, t) {                                        // a small crowd: voices, "whoo!" and clapping
      var i, at;
      for (i = 0; i < (low() ? 5 : 9); i++) air(r.mid, t + rnd(0, 0.25), rnd(0.7, 1.3), rnd(0.05, 0.085), "bandpass", rnd(600, 1400), rnd(850, 1900), 4, rnd(0.12, 0.3), rnd(-0.7, 0.7));
      for (i = 0; i < (low() ? 2 : 4); i++) {
        var f = rnd(390, 620);
        at = t + rnd(0.02, 0.4);
        blip(r.mid, "triangle", f, f * rnd(1.2, 1.5), at, rnd(0.45, 0.75), 0.022, 0.12, rnd(-0.7, 0.7));
      }
      for (i = 0; i < (low() ? 6 : 14); i++) air(r.mid, t + rnd(0.15, 1.15), 0.018, rnd(0.04, 0.08), "bandpass", rnd(900, 2200), 0, 1.5, 0.002, rnd(-0.8, 0.8));
    },
    charge: function (r, t) {                                       // power building up
      blip(r.mid, "sawtooth", 70, 520, t, 0.75, 0.035, 0.55);
      blip(r.mid, "sine", 140, 1040, t, 0.75, 0.075, 0.55);
      air(r.mid, t, 0.75, 0.1, "bandpass", 300, 4200, 2.5, 0.58);
    }
  };

  // the same new effect asked for twice in a short time is played once
  var HOLD = { ko: 0.12, shield: 0.15, powerup: 0.25, debuff: 0.25, sparkle: 0.12, cheer: 1.5, charge: 0.35 };

  SND.sfx = function (name) {
    var c = SND.ctx;
    if (!c || !SETTINGS.data.sfx || c.state !== "running") return old.sfx.apply(this, arguments);
    if (HOLD[name] && c.currentTime + 0.005 - (SND.last[name] || -9) < HOLD[name]) return;
    var r = null;
    try { r = getRig(); } catch (e) { warn(e); }
    if (!r) return old.sfx.apply(this, arguments);
    var m = BASE.hasOwnProperty(name) ? BASE[name] : null, k = 1, ret;
    if (m && m.bend) k = 1 + rnd(-m.bend, m.bend);
    if (m) mod = { bus: r[m.room === "step" ? STEP_ROOM[AMB.want] : m.room] || r.dry, bend: k, trim: m.trim || 1 };
    var before = SND.last[name];
    try { ret = old.sfx.apply(this, arguments); } finally { mod = null; }
    var t = SND.last[name];
    if (t === undefined || t === before || !LAYERS.hasOwnProperty(name)) return ret;    // too soon after the last one: no layer either
    try { LAYERS[name](r, t, k); } catch (e) { warn(e); }
    return ret;
  };

  /* ---------------- background sound for each place ---------------- */
  // A "bed" is one place's sound. env = the sounds of the place; mus = the musical ones (silent with music off).
  function makeBed(kind) {
    var c = SND.ctx, now = c.currentTime;
    var b = { kind: kind, ctx: c, nodes: [], srcs: [], envL: -1, musL: -1, tick: null };
    var add = function (n) { b.nodes.push(n); return n; };
    b.gain = function (v, to) { var g = add(c.createGain()); g.gain.value = v; if (to) g.connect(to); return g; };
    b.g = b.gain(0.0001, SND.out);
    b.g.gain.setValueAtTime(0.0001, now);
    b.g.gain.linearRampToValueAtTime(1, now + 1.6);                 // fade in
    b.env = b.gain(0, b.g);
    b.mus = b.gain(0, b.g);
    var run = function (src) { b.srcs.push(src); src.start(); return src; };
    b.filter = function (type, hz, q, to) {
      var f = add(c.createBiquadFilter());
      f.type = type; f.frequency.value = hz; f.Q.value = q; f.connect(to);
      return f;
    };
    // endless soft noise through a filter
    b.loop = function (to, type, hz, q, vol) {
      var g = b.gain(vol, to), f = b.filter(type, hz, q, g), s = add(c.createBufferSource());
      s.buffer = soft(); s.loop = true; s.connect(f);
      b.srcs.push(s); s.start(now, Math.random() * 3);
      return { f: f, g: g };
    };
    b.hum = function (to, type, hz, vol) {
      var g = b.gain(vol, to), o = add(c.createOscillator());
      o.type = type; o.frequency.value = hz; o.connect(g); run(o);
      return { o: o, g: g };
    };
    // a very slow wobble on a setting
    b.wobble = function (param, rate, depth) {
      var o = add(c.createOscillator()), g = add(c.createGain());
      o.frequency.value = rate; g.gain.value = depth; o.connect(g); g.connect(param); run(o);
    };
    b.tick = BEDS[kind](b) || function () { };
    return b;
  }

  // calls fn(time) every so often; gap() gives the seconds until the next time
  function every(gap, fn, first) {
    var next = 0;
    return function (now) {
      if (!next || next < now - 1) next = now + (first === undefined ? gap() : first);    // new, or the tab was asleep
      while (next < now + 0.45) { fn(next); next += gap(); }
    };
  }
  function all(list) { return function (now) { for (var i = 0; i < list.length; i++) list[i](now); }; }

  function breeze(b, vol) {
    var wind = b.loop(b.env, "lowpass", 520, 0.5, vol);
    b.wobble(wind.g.gain, 0.09, vol * 0.4);
    b.wobble(wind.f.frequency, 0.063, 220);
    var leaves = b.loop(b.env, "bandpass", 3800, 0.6, vol * 0.14);
    b.wobble(leaves.g.gain, 0.137, vol * 0.08);
  }
  function birds(b, least, most, vol) {
    var slow = low() ? 1.6 : 1;
    return every(function () { return rnd(least, most) * slow; }, function (at) {
      var base = rnd(2500, 4300), pan = rnd(-0.8, 0.8), v = vol * rnd(0.5, 1.2), n = 2 + ((Math.random() * 3) | 0);
      for (var i = 0; i < n; i++) blip(b.env, "sine", base * rnd(0.9, 1.05), base * rnd(1.15, 1.45), at + i * 0.12, rnd(0.05, 0.09), v, 0.012, pan);
    }, 0.8);
  }
  // people talking far away: three bands of noise that swell and drop
  function murmur(b, vol) {
    var voices = [[320, 3], [540, 4], [880, 4]].map(function (p) { return b.loop(b.env, "bandpass", p[0], p[1], vol); });
    return every(function () { return rnd(0.11, 0.26); }, function (at) {
      var v = pick(voices);
      v.g.gain.setTargetAtTime(vol * rnd(0.2, 1.9), at, 0.09);
      v.f.frequency.setTargetAtTime(rnd(300, 950), at, 0.2);
    });
  }

  var BEDS = {
    outdoor: function (b) { breeze(b, 0.075); return birds(b, 1.6, 5, 0.011); },
    yard: function (b) { breeze(b, 0.05); },                                        // the film brings its own birds
    under: function (b) { breeze(b, 0.045); return all([murmur(b, 0.016), birds(b, 4, 10, 0.006)]); },
    hall: function (b) {
      b.loop(b.env, "lowpass", 220, 0.5, 0.055);
      var far = every(function () { return rnd(8, 17); }, function (at) {
        var pan = rnd(-0.8, 0.8);
        if (Math.random() < 0.4) {                                                  // a door somewhere
          blip(b.env, "sine", 110, 55, at, 0.2, 0.028, 0.008, pan);
          air(b.env, at, 0.14, 0.02, "lowpass", 600, 150, 0.8, 0.004, pan);
        } else {                                                                    // somebody walking
          for (var i = 0; i < 4; i++) air(b.env, at + i * 0.42, 0.03, 0.026 - i * 0.004, "bandpass", 900, 0, 2, 0.003, pan);
        }
      });
      return all([murmur(b, 0.028), far]);
    },
    "class": function (b) {
      b.loop(b.env, "lowpass", 300, 0.5, 0.055);
      var fan = b.loop(b.env, "bandpass", 700, 0.8, 0.012);
      b.wobble(fan.g.gain, 2.6, 0.004);                                             // the ceiling fans going round
      b.hum(b.env, "sine", 98, 0.005);
      var tock = false;
      return every(function () { return 1; }, function (at) {
        tock = !tock;
        air(b.env, at, 0.014, 0.05, "bandpass", tock ? 1700 : 2300, 0, 5, 0.002, 0.35);
        blip(b.env, "sine", tock ? 1150 : 1500, 0, at, 0.025, 0.005, 0.002, 0.35);
      }, 0.5);
    },
    toilet: function (b) {
      b.loop(b.env, "lowpass", 260, 0.5, 0.05);
      b.hum(b.env, "sine", 116, 0.004);                                             // the pipes
      var c = b.ctx, out = b.gain(1, b.env), d = c.createDelay(1), back = b.gain(0.4);
      b.nodes.push(d);
      d.delayTime.value = 0.21;
      var tone = b.filter("lowpass", 2600, 0.5, back);
      out.connect(d); d.connect(tone); back.connect(d); tone.connect(b.env);          // the echo off the tiles
      return every(function () { return rnd(1.1, 3.8); }, function (at) {
        var f = rnd(650, 1150), pan = rnd(-0.7, 0.7);
        blip(out, "sine", f, f * rnd(1.8, 2.4), at, 0.075, rnd(0.018, 0.038), 0.003, pan);
        if (Math.random() < 0.25) blip(out, "sine", f * 1.3, f * 2.6, at + 0.14, 0.05, 0.012, 0.003, pan);
      }, 0.7);
    },
    fight: function (b) {
      b.loop(b.env, "lowpass", 420, 0.5, 0.028);
      var body = b.gain(1, b.mus), f = b.filter("lowpass", 230, 2, body);
      b.hum(f, "sawtooth", 55, 0.016);
      b.hum(f, "sawtooth", 55.45, 0.016);
      b.hum(f, "triangle", 82.4, 0.018);
      b.wobble(f.frequency, 0.11, 80);
      b.wobble(body.gain, 0.07, 0.35);
      return every(function () { return rnd(9, 16); }, function (at) {              // now and then the tension rises
        air(b.mus, at, 2.6, 0.018, "bandpass", 180, 950, 2.5, 1.9, rnd(-0.5, 0.5));
      });
    },
    title: function (b) {
      var f = b.filter("lowpass", 1000, 0.6, b.mus);
      [146.83, 220, 329.63, 440].forEach(function (hz, i) {                         // D A E A: fits every chord of the tune
        var a = b.hum(f, "triangle", hz, 0.008);
        b.hum(a.g, "sine", hz * 1.004, 0.9);
        b.wobble(a.g.gain, 0.05 + i * 0.023, 0.005);
      });
      b.wobble(f.frequency, 0.04, 350);
      var sky = b.loop(b.env, "bandpass", 2600, 1.2, 0.012);
      b.wobble(sky.f.frequency, 0.05, 900);
      return every(function () { return rnd(3, 7); }, function (at) {
        blip(b.mus, "sine", pick([1174.7, 1318.5, 1760, 2349.3]), 0, at, 1.4, 0.007, 0.05, rnd(-0.7, 0.7));
      });
    }
  };

  function drop(b, seconds) {
    var p = b.g.gain, now = b.ctx.currentTime;
    var v = p.value;
    p.cancelScheduledValues(now);
    p.setValueAtTime(v, now);
    p.setTargetAtTime(0.0001, now, seconds / 3);
    setTimeout(function () {
      b.srcs.forEach(function (s) { try { s.stop(); } catch (e) { /* already over */ } });
      b.nodes.forEach(cut);
      b.srcs = []; b.nodes = [];
    }, seconds * 1000 + 500);
  }

  // how loud the background is right now
  function mix(b) {
    var m = SETTINGS.data.music;
    var env = m === 2 ? 0.55 : 0.11;                                // quiet (and off): the place gets much softer too
    var mus = m === 2 ? 0.55 : m === 1 ? 0.11 : 0;
    if (typeof JUKE !== "undefined" && m > 0 && !JUKE.paused && JUKE.takes(SND.wanted)) { env *= 0.35; mus = 0; }   // your own song
    if (SND.ducked) { env *= 0.3; mus *= 0.2; }                     // a friend is speaking
    if (AMB.calm) mus = 0;                                          // the fight is over
    var now = b.ctx.currentTime;
    if (env !== b.envL) { b.envL = env; b.env.gain.setTargetAtTime(env, now, 0.12); }
    if (mus !== b.musL) { b.musL = mus; b.mus.gain.setTargetAtTime(mus, now, 0.3); }
  }

  // the one heartbeat: start, stop, fade and schedule the background
  function beat() {
    try {
      var c = SND.ctx;
      var on = !!AMB.want && !!c && c.state === "running" && !!SETTINGS.data.sfx && !document.hidden;
      if (AMB.bed && (!on || AMB.bed.kind !== AMB.want || AMB.bed.ctx !== c)) {
        drop(AMB.bed, on ? 1.4 : 0.3);
        AMB.bed = null;
      }
      if (!on || !getRig()) return;
      if (!AMB.bed) AMB.bed = makeBed(AMB.want);
      mix(AMB.bed);
      AMB.bed.tick(c.currentTime);
    } catch (e) { warn(e); }
  }

  function go(place) {
    AMB.want = place;
    AMB.calm = false;
    if (!AMB.timer) AMB.timer = setInterval(beat, 200);
    beat();
  }

  /* ---------------- join up with the game ---------------- */
  SND.unlock = function () {
    var r = old.unlock.apply(this, arguments);
    try { getRig(); } catch (e) { warn(e); }
    beat();
    return r;
  };
  SND.setVolume = function () {                                     // also runs when a voice starts and stops
    var r = old.setVolume.apply(this, arguments);
    beat();
    return r;
  };
  SETTINGS.set = function () {
    var r = old.set.apply(this, arguments);
    beat();
    return r;
  };
  SND.music = function (name) {
    var r = old.music.apply(this, arguments);
    // the fight drone fades under the jingle, and stays away while we leave (the next screen's music must not bring it back)
    if (name === "victory" || name === "defeat") AMB.calm = true;
    else if (name === "battle" || name === "boss") AMB.calm = false;
    beat();
    return r;
  };
  document.addEventListener("visibilitychange", beat);

  // which background belongs to which screen
  function after(Cls, method, place) {
    var was = Cls.prototype[method];
    Cls.prototype[method] = function () {
      var r = was.apply(this, arguments);
      try { go(place.apply(this, arguments)); } catch (e) { warn(e); }
      return r;
    };
  }
  if (typeof MapScene !== "undefined") after(MapScene, "setup", function (data, cfg) {
    var p = cfg.place;
    if (p.id === "classroom" || p.id === "room") return "class";
    if (p.id === "toilet") return "toilet";
    if (p.id === "shoeshop" || p.id === "momocha") return "class";
    if (p.id === "campus" || p.id === "garden") return "outdoor";
    return p.id === "bldg9" && p.floor === 1 ? "under" : "hall";
  });
  if (typeof BattleScene !== "undefined") after(BattleScene, "create", function () { return "fight"; });
  if (typeof TitleScene !== "undefined") after(TitleScene, "create", function () { return "title"; });
  if (typeof FlagScene !== "undefined") after(FlagScene, "create", function () { return "yard"; });
})();
