// audio.js - all music and sound effects, made by the browser itself.
// Every tune written here is original. To change a song, edit its notes in SND.SONGS.
// A song with `file:` plays that recording instead, when the file is in game/ (its notes are the spare).
//
//   SND.music("campus")   switch the background music
//   SND.sfx("hit")        play a sound effect

const SND = {
  ctx: null,
  out: null,          // master
  musicBus: null,
  sfxBus: null,
  wanted: null,       // the song that should be playing (it may start only after the first tap)
  song: null,
  timer: null,
  ducked: false,
  last: {},          // when each effect was last played

  // Browsers only allow sound after the player presses or taps something.
  unlock: function () {
    if (!SND.ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      SND.ctx = new AC();
      SND.out = SND.ctx.createDynamicsCompressor();
      SND.out.connect(SND.ctx.destination);
      SND.musicBus = SND.ctx.createGain();
      SND.musicBus.connect(SND.out);
      SND.sfxBus = SND.ctx.createGain();
      SND.sfxBus.gain.value = 0.9;
      SND.sfxBus.connect(SND.out);
      SND.setVolume();
    }
    if (SND.ctx.state === "suspended") SND.ctx.resume();
    if (SND.wanted && !SND.song) SND.start(SND.wanted);
  },

  setVolume: function () {
    if (!SND.ctx) return;
    var level = [0, 0.05, 0.42][SETTINGS.data.music];     // off, quiet, normal
    if (SND.ducked) level *= 0.3;            // quieter while a friend is speaking
    SND.musicBus.gain.setTargetAtTime(level, SND.ctx.currentTime, 0.08);
  },

  duck: function (on) { SND.ducked = on; SND.setVolume(); },

  /* ---------------- building blocks ---------------- */
  freq: function (note) {                    // "C4", "F#5"
    var m = /^([A-G])(#?)(\d)$/.exec(note);
    if (!m) return 0;
    var semi = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] ? 1 : 0);
    return 440 * Math.pow(2, (semi - 9) / 12 + (Number(m[3]) - 4));
  },

  tone: function (bus, type, f0, f1, at, len, vol) {
    var c = SND.ctx;
    var o = c.createOscillator();
    var g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, at);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), at + len);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(vol, at + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    o.connect(g);
    g.connect(bus);
    o.start(at);
    o.stop(at + len + 0.02);
  },

  noise: function (bus, at, len, vol, filter, f0, f1) {
    var c = SND.ctx;
    if (!SND.noiseBuf) {
      SND.noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
      var d = SND.noiseBuf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    var s = c.createBufferSource();
    s.buffer = SND.noiseBuf;
    var fl = c.createBiquadFilter();
    fl.type = filter || "highpass";
    fl.frequency.setValueAtTime(f0 || 4000, at);
    if (f1) fl.frequency.exponentialRampToValueAtTime(f1, at + len);
    var g = c.createGain();
    g.gain.setValueAtTime(vol, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    s.connect(fl);
    fl.connect(g);
    g.connect(bus);
    s.start(at, Math.random() * 0.5);
    s.stop(at + len + 0.02);
  },

  // a hen: a short nasal "bok", or a long "bawk" that rises and falls
  cluck: function (bus, at, long) {
    var c = SND.ctx, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
    var len = long ? 0.26 : 0.075;
    o.type = "sawtooth";
    o.frequency.setValueAtTime(long ? 430 : 520, at);
    o.frequency.exponentialRampToValueAtTime(long ? 900 : 780, at + len * 0.35);
    o.frequency.exponentialRampToValueAtTime(long ? 320 : 370, at + len);
    f.type = "bandpass"; f.Q.value = 4;
    f.frequency.setValueAtTime(950, at);
    f.frequency.exponentialRampToValueAtTime(long ? 2000 : 1500, at + len * 0.4);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(0.9, at + 0.012);
    g.gain.setValueAtTime(0.9, at + len * 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    o.connect(f); f.connect(g); g.connect(bus);
    o.start(at); o.stop(at + len + 0.02);
  },

  /* ---------------- sound effects ---------------- */
  sfx: function (name) {
    if (!SND.ctx || !SETTINGS.data.sfx || SND.ctx.state !== "running") return;
    var t = SND.ctx.currentTime + 0.005;
    if (t - (SND.last[name] || -1) < 0.04) return;
    SND.last[name] = t;
    var b = SND.sfxBus;
    var T = function (type, f0, f1, delay, len, vol) { SND.tone(b, type, f0, f1, t + delay, len, vol); };
    var N = function (delay, len, vol, filter, f0, f1) { SND.noise(b, t + delay, len, vol, filter, f0, f1); };
    var run = function (type, notes, gap, len, vol) {
      notes.split(" ").forEach(function (n, i) { T(type, SND.freq(n), 0, i * gap, len, vol); });
    };
    switch (name) {
      case "move":   T("square", 660, 660, 0, 0.05, 0.08); break;
      case "ok":     T("square", 660, 0, 0, 0.06, 0.1); T("square", 990, 0, 0.05, 0.09, 0.1); break;
      case "back":   T("square", 520, 330, 0, 0.11, 0.1); break;
      case "error":  T("sawtooth", 160, 120, 0, 0.18, 0.12); break;
      case "talk":   T("square", 300 + Math.random() * 90, 0, 0, 0.03, 0.045); break;
      case "step":   N(0, 0.04, 0.09, "lowpass", 700); break;
      case "door":   N(0, 0.16, 0.18, "lowpass", 1200, 200); T("triangle", 180, 90, 0, 0.14, 0.16); break;
      case "save":   run("triangle", "C5 E5 G5 C6", 0.06, 0.14, 0.16); break;
      case "join":   run("square", "G4 C5 E5 G5 E5 G5", 0.09, 0.14, 0.11); break;
      case "clank":  [0, 0.2].forEach(function (d) { T("square", 1567, 1500, d, 0.1, 0.1); T("triangle", 2637, 2590, d, 0.22, 0.12); N(d, 0.05, 0.25, "highpass", 4000); }); break;
      case "coin":   T("square", 988, 0, 0, 0.06, 0.1); T("square", 1319, 0, 0.06, 0.22, 0.1); break;
      case "swing":  N(0, 0.12, 0.18, "bandpass", 900, 3200); break;
      case "gulp":   T("sine", 320, 130, 0, 0.11, 0.2); T("sine", 210, 420, 0.1, 0.07, 0.12); break;
      case "pour":   N(0, 0.14, 0.07, "bandpass", 600, 1500); T("sine", 500 + Math.random() * 300, 900, 0, 0.05, 0.02); break;
      case "squeak": N(0, 0.09, 0.12, "bandpass", 1800, 3400); T("sine", 1300 + Math.random() * 500, 2100, 0.01, 0.07, 0.035); break;   // cloth on leather
      case "hit":    N(0, 0.1, 0.32, "lowpass", 2200, 300); T("square", 190, 70, 0, 0.12, 0.16); break;
      case "crit":   N(0, 0.2, 0.42, "lowpass", 5000, 300); T("square", 320, 60, 0, 0.22, 0.2); T("square", 1200, 500, 0.02, 0.1, 0.1); break;
      case "heal":   run("sine", "C5 E5 G5 B5 D6", 0.055, 0.2, 0.14); break;
      case "boom":   N(0, 0.7, 0.55, "lowpass", 2600, 90); T("sine", 110, 35, 0, 0.5, 0.35); break;
      case "zap":    T("sawtooth", 1500, 90, 0, 0.17, 0.12); T("square", 900, 60, 0.04, 0.15, 0.09); N(0, 0.14, 0.18, "highpass", 3000); break;
      case "wind":   N(0, 0.5, 0.3, "bandpass", 400, 2600); break;
      case "bark":   T("sawtooth", 420, 210, 0, 0.09, 0.22); T("sawtooth", 470, 230, 0.15, 0.11, 0.22); break;
      case "bird":   T("sine", 1800, 2900, 0, 0.12, 0.16); T("sine", 2200, 3400, 0.14, 0.16, 0.16); break;
      case "alarm":  [0, 0.16, 0.32].forEach(function (d) { T("square", 880, 0, d, 0.1, 0.14); T("square", 660, 0, d + 0.08, 0.08, 0.14); }); break;
      case "rage":   T("sawtooth", 80, 220, 0, 0.6, 0.24); N(0, 0.6, 0.2, "lowpass", 300, 1800); break;
      case "love":   run("triangle", "E5 G5 B5 E6 B5 E6", 0.08, 0.2, 0.14); break;
      case "bell":   run("triangle", "E5 C5 D5 G4", 0.32, 0.6, 0.2); break;
      // cut-scene sounds
      case "chime":   run("sine", "E5 C5 G4", 0.34, 0.7, 0.16); break;                                  // the loudspeaker "ding dong"
      case "murmur":  N(0, 0.9, 0.06, "bandpass", 420, 650); N(0.25, 0.6, 0.04, "bandpass", 800, 500); break;   // a crowd talking quietly
      case "flutter": N(0, 0.55, 0.05, "bandpass", 1100, 1900); N(0.3, 0.4, 0.03, "bandpass", 1700, 900); break;   // cloth in the wind
      case "tick":    T("square", 1900, 0, 0, 0.02, 0.05); T("triangle", 240, 0, 0, 0.05, 0.08); break;        // the rope on the pole
      case "whoosh":  N(0, 0.4, 0.22, "bandpass", 250, 3500); break;                                       // a camera cut
      case "crash":   N(0, 1, 0.4, "highpass", 5000, 2500); T("sine", 90, 40, 0, 0.9, 0.3); break;
    }
  },

  /* ---------------- the opening cut-scene: flag ceremony tune ---------------- */
  // An original, slow and solemn piece for a small orchestra: strings, brass, flute, timpani, a cymbal swell.
  // It is 12 bars and about 40 seconds. Each note is "NOTE:beats". To change the tune, edit the bars below.
  ANTHEM: {
    bpm: 76,
    bars: [
      "F4:1.5 G4:.5 A4:1 C5:1",    "A#4:1.5 A4:.5 G4:1 F4:1",   "A4:1 C5:1 F5:1.5 E5:.5",   "D5:2 C5:2",
      "C5:1.5 D5:.5 E5:1 G5:1",    "F5:1.5 E5:.5 D5:1 C5:1",    "A#4:1 D5:1 G5:1.5 F5:.5",  "E5:2 D5:1 C5:1",
      "A5:1.5 G5:.5 F5:1 A5:1",    "C6:2 A#5:1 A5:1",           "G5:1 A5:1 A#5:1 G5:1",     "F5:6"
    ],
    chords: ["F", "B", "F", "C", "C", "F", "G", "C", "D", "B", "G", "F"],
    voicing: {
      F: { bass: "F2",  pad: ["A3", "C4", "F4"] },
      B: { bass: "A#2", pad: ["D4", "F4", "A#4"] },
      C: { bass: "C3",  pad: ["G3", "C4", "E4"] },
      G: { bass: "G2",  pad: ["A#3", "D4", "G4"] },
      D: { bass: "D3",  pad: ["A3", "D4", "F4"] }
    }
  },

  // a big hall (a long, soft burst of fading noise)
  hallIR: function () {
    var c = SND.ctx;
    if (SND.hall && SND.hall.ctx === c) return SND.hall.buf;
    var len = Math.floor(c.sampleRate * 2.8), buf = c.createBuffer(2, len, c.sampleRate);
    for (var ch = 0; ch < 2; ch++) {
      var d = buf.getChannelData(ch);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.4);
    }
    SND.hall = { ctx: c, buf: buf };
    return buf;
  },

  // a brass-like note: two slightly out-of-tune saw waves through a filter that opens, with a little vibrato
  horn: function (bus, f, at, len, vol, bright) {
    var c = SND.ctx, g = c.createGain(), fl = c.createBiquadFilter();
    fl.type = "lowpass"; fl.Q.value = 0.7;
    fl.frequency.setValueAtTime(bright * 0.45, at);
    fl.frequency.linearRampToValueAtTime(bright, at + 0.2);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(vol, at + 0.11);
    g.gain.setValueAtTime(vol, at + Math.max(0.12, len - 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, at + len + 0.1);
    [-7, 7].forEach(function (cents) {
      var o = c.createOscillator();
      o.type = "sawtooth"; o.frequency.value = f; o.detune.value = cents;
      if (len > 0.9) {
        var l = c.createOscillator(), lg = c.createGain();
        l.frequency.value = 5.2; lg.gain.value = 7;
        l.connect(lg); lg.connect(o.detune);
        l.start(at + 0.25); l.stop(at + len + 0.15);
      }
      o.connect(fl); o.start(at); o.stop(at + len + 0.15);
    });
    fl.connect(g); g.connect(bus);
  },

  // a string section chord: slow to swell in, slow to fade out
  strings: function (bus, notes, at, len, vol) {
    var c = SND.ctx, g = c.createGain(), fl = c.createBiquadFilter();
    fl.type = "lowpass"; fl.frequency.value = 1100; fl.Q.value = 0.5;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(vol, at + 0.7);
    g.gain.setValueAtTime(vol, at + Math.max(0.71, len - 0.4));
    g.gain.exponentialRampToValueAtTime(0.0001, at + len + 0.8);
    notes.forEach(function (n) {
      [-6, 6].forEach(function (cents) {
        var o = c.createOscillator();
        o.type = "sawtooth"; o.frequency.value = SND.freq(n); o.detune.value = cents;
        o.connect(fl); o.start(at); o.stop(at + len + 0.9);
      });
    });
    fl.connect(g); g.connect(bus);
  },

  timpani: function (bus, at, vol, f) {
    f = f || 84;
    SND.tone(bus, "sine", f * 1.7, f, at, 0.9, vol);
    SND.tone(bus, "triangle", f * 2.4, f * 1.2, at, 0.25, vol * 0.4);
    SND.noise(bus, at, 0.09, vol * 0.7, "lowpass", 700);
  },

  // noise that grows and then fades, like a cymbal swell
  swell: function (bus, at, rise, fall, vol) {
    var c = SND.ctx;
    SND.noise(bus, at, 0.02, 0.0001, "highpass", 4000);        // makes sure the noise buffer exists
    var s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    s.buffer = SND.noiseBuf; s.loop = true;
    fl.type = "highpass"; fl.frequency.setValueAtTime(2500, at); fl.frequency.exponentialRampToValueAtTime(7000, at + rise);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(vol, at + rise);
    g.gain.exponentialRampToValueAtTime(0.0001, at + rise + fall);
    s.connect(fl); fl.connect(g); g.connect(bus);
    s.start(at); s.stop(at + rise + fall + 0.05);
  },

  // Plays the whole tune. Returns { dur, beat, stop() }: dur is how many seconds it lasts, beat is one beat in seconds.
  anthem: function (delay) {
    var A = SND.ANTHEM, beat = 60 / A.bpm, total = 0;
    A.bars.forEach(function (b) { b.split(" ").forEach(function (n) { total += Number(n.split(":")[1]); }); });
    var info = { dur: total * beat + 1.5, beat: beat, stop: function () { } };
    var c = SND.ctx;
    if (!c || !SND.musicBus || c.state !== "running") return info;

    var t0 = c.currentTime + (delay || 1.3);
    var bus = c.createGain(), verb = c.createConvolver(), wet = c.createGain();
    bus.gain.value = 1;
    verb.buffer = SND.hallIR();
    wet.gain.value = 0.42;
    bus.connect(SND.musicBus);
    bus.connect(verb); verb.connect(wet); wet.connect(SND.musicBus);

    var bar = 0, at = t0;
    A.bars.forEach(function (text, bi) {
      var chord = A.voicing[A.chords[bi]];
      var last = bi === A.bars.length - 1;
      var barBeats = last ? 6 : 4;
      var bright = bi >= 8 ? 2600 : 1500;                         // the tune gets brighter for the last part
      var barAt = t0 + bar * beat;
      // the notes
      var pos = 0;
      text.split(" ").forEach(function (tok) {
        var p = tok.split(":"), len = Number(p[1]) * beat;
        var f = SND.freq(p[0]);
        SND.horn(bus, f, barAt + pos * beat, len * 0.97, bi >= 8 ? 0.11 : 0.085, bright);
        if (bi >= 8) SND.tone(bus, "triangle", f * 2, 0, barAt + pos * beat, len * 0.9, 0.03);      // a flute joins in
        pos += Number(p[1]);
      });
      // the strings and the bass
      SND.strings(bus, chord.pad, barAt, barBeats * beat, bi >= 8 ? 0.03 : 0.024);
      SND.tone(bus, "triangle", SND.freq(chord.bass), 0, barAt, (last ? 6 : 1.9) * beat, 0.26);
      if (!last) SND.tone(bus, "triangle", SND.freq(chord.bass), 0, barAt + 2 * beat, 1.9 * beat, 0.2);
      // the drum
      SND.timpani(bus, barAt, bi >= 8 ? 0.34 : 0.22);
      if (bi >= 8 && !last) SND.timpani(bus, barAt + 2 * beat, 0.2, 98);
      bar += barBeats;
    });
    // a quiet drum roll to open, and a big roll before the last chord
    for (var r = 0; r < 14; r++) SND.timpani(bus, t0 - 1.15 + r * 0.075, 0.03 + r * 0.008, 90);
    var lastAt = t0 + 44 * beat;
    for (var q = 0; q < 22; q++) SND.timpani(bus, lastAt - 1.6 + q * 0.072, 0.05 + q * 0.012, 90);
    SND.swell(bus, lastAt - 2.6, 2.6, 2.4, 0.5);
    // the last chord: cymbal crash and a deep boom
    SND.noise(bus, lastAt, 1, 0.3, "highpass", 5200, 3000);
    SND.tone(bus, "sine", 80, 40, lastAt, 1.6, 0.42);
    info.stop = function () {
      bus.gain.setTargetAtTime(0.0001, c.currentTime, 0.25);
      setTimeout(function () { try { bus.disconnect(); wet.disconnect(); } catch (e) { } }, 2500);
    };
    return info;
  },

  /* ---------------- music ---------------- */
  // Each bar has a chord and eight half-beats of melody ("-" holds the note, "." is silence).
  SONGS: {
    title: { bpm: 118, drums: "pop", chords: "C G Am F C G F G",
      tune: ["E5 - G5 - C6 - G5 -", "D5 - G5 - B5 - A5 G5", "C5 - E5 - A5 - G5 E5", "F5 - - A5 G5 - F5 D5",
             "E5 - G5 - C6 - D6 -", "D6 - B5 - G5 - - .", "A5 - C6 A5 F5 - A5 -", "G5 - B5 - D6 - B5 -"] },
    school: { bpm: 96, drums: "soft", chords: "F Dm Bb C F Am Bb C",
      tune: ["A4 - C5 - F5 - E5 C5", "D5 - - - A4 - . .", "Bb4 - D5 - F5 - D5 -", "E5 - G5 - E5 - C5 -",
             "A4 - C5 - F5 - A5 G5", "E5 - - - C5 - . .", "D5 - F5 - Bb5 - A5 F5", "G5 - - - E5 - C5 ."] },
    campus: { bpm: 112, drums: "pop", chords: "G D Em C G D C D",
      tune: ["B4 D5 G5 - D5 - B4 -", "A4 - F#5 - E5 D5 - .", "G4 B4 E5 - G5 - E5 -", "E5 - D5 - C5 - - .",
             "B4 D5 G5 - B5 - A5 G5", "F#5 - A5 - D5 - - .", "E5 - G5 - C6 - B5 G5", "A5 - - F#5 D5 - . ."] },
    cafe: { bpm: 88, drums: "soft", chords: "C Am Dm G C Am F G",
      tune: ["G5 - . E5 - G5 - .", "A5 - . E5 - - . .", "F5 - . D5 - F5 - A5", "G5 - - - D5 - . .",
             "E5 - G5 - C6 - . .", "C6 - A5 - E5 - . .", "F5 - A5 - G5 - F5 -", "D5 - - - . . . ."] },
    battle: { bpm: 142, drums: "rock", chords: "Am F G Am Am F Dm E",
      tune: ["A4 A4 C5 A4 E5 - D5 C5", "F5 - E5 C5 A4 - C5 -", "G4 B4 D5 G5 - F5 D5 B4", "C5 - A4 - . A4 C5 E5",
             "A5 - G5 E5 C5 - E5 -", "F5 F5 A5 F5 C5 - F5 -", "D5 F5 A5 - D6 - C6 A5", "B5 - G#5 - E5 - B4 -"] },
    boss: { bpm: 164, drums: "rock", chords: "Am Am F E Dm Am E E",
      tune: ["E5 A5 E5 A5 C6 - B5 A5", "E5 A5 E5 A5 D6 - C6 B5", "A5 - F5 C5 F5 - A5 C6", "B5 - G#5 - E5 - G#5 B5",
             "D6 - A5 F5 D5 - F5 A5", "C6 - A5 E5 C5 - E5 A5", "G#5 B5 E6 - D6 C6 B5 G#5", "E5 - E5 - E5 - . ."] },
    victory: { bpm: 132, drums: "none", once: true, chords: "C F G C",
      tune: ["C5 C5 C5 E5 - G5 - .", "A5 - F5 - A5 - C6 -", "B5 - G5 - B5 D6 - .", "C6 - - - - - . ."] },
    defeat: { bpm: 80, drums: "none", once: true, chords: "Am F E Am",
      tune: ["E5 - - - C5 - - -", "C5 - - - A4 - - -", "B4 - - - G#4 - - -", "A4 - - - - - . ."] },
    // the chicken dance of the iced tea cut-scene: our own tune. The hen answers each line (x = bok, X = BAWK)
    // The recording at this path plays instead. `from` is the second it starts at. Its beat comes in
    // 1.8 s in, so the cut-scene starts it as the first glass lands.
    chicken: { bpm: 140, drums: "dance", once: true, chords: "C C F G C C F C",
      file: "music/shut-up-chicken.mp3", from: 0, fileGain: 1.4,
      tune: ["G5 . G5 E5 C5 . . .", "A5 . G5 E5 G5 . . .", "F5 F5 A5 . C6 . . .", "D6 - B5 - G5 . . .",
             "G5 . G5 E5 C6 . . .", "A5 . C6 A5 G5 . . .", "F5 A5 C6 A5 D6 . . .", "C6 - G5 - C6 . . ."],
      cluck: [".....xxX", ".....x.X", ".....xxX", ".....xxX", ".....xxX", ".....x.X", ".....xxX", "....xxxX"] },

    // The default music for the title, school, campus and cafe: a laid-back after-school groove in
    // D minor / F major (the key of the school march). 32 bars in four parts:
    //   A = verse, B = the hook (horns, busy arpeggio), A again = more flowing, C = a quiet break.
    // The second time round some instruments come in or drop out, so it does not get tiring.
    // A "fine" song has 16 steps to a bar and a whole band (see SND.playFine).
    afterschool: { fine: true, bpm: 100, swing: 0.25, gain: 0.68,
      levels: { lead: 1.7, keys: 1.4, pad: 1.2, arp: 1.9, horn: 2, bass: 0.35, kit: 0.9, snare: 2.4 },
      chords: "Dm9 Bbmaj7 Fmaj9 C9 Dm9 Bbmaj7 Gm9 A9  Bbmaj7 C9 Am7 Dm9 Bbmaj7 C9 Fmaj9 A9  Dm9 Bbmaj7 Fmaj9 C9 Dm9 Bbmaj7 Gm9 A9  Dm9 Dm9 Gm9 Gm9 Bbmaj7 C9 Am7 A9".replace(/  /g, " "),
      mix: [
        { lead: "saw",   drums: "light", bass: "r.....r...o...5.", keys: "X.....x...x.....", pad: 1, arp: 2, arpStep: 2, horn: 0, crash: 0 },
        { lead: "saw",   drums: "full",  bass: "r..r..5.r..o..5.", keys: "X..x..x...x..x..", pad: 1, arp: 1, arpStep: 1, horn: 1, crash: 1 },
        { lead: "pulse", drums: "flow",  bass: "r..r..r...o.r.5.", keys: "X.....x..x.x....", pad: 1, arp: 1, arpStep: 2, horn: 2, crash: 1 },
        { lead: "glass", drums: "half",  bass: "r.......r.....5.", keys: "X.......X.......", pad: 1, arp: 0, arpStep: 2, horn: 0, crash: 0 }
      ],
      tune: [
        // A
        "A4 - - C5 D5 - - . E5 - D5 C5 D5 - - -", "D5 - - F5 A5 - - . G5 - F5 D5 F5 - - -",
        "C5 - - E5 G5 - - . A5 - G5 E5 G5 - - -", "E5 - - G5 A#5 - - . A5 - G5 E5 D5 - - -",
        "A4 - - C5 D5 - E5 - F5 - - E5 D5 - C5 -", "D5 - - F5 A5 - - . C6 - A5 F5 A5 - - -",
        "A#4 - - D5 F5 - - . G5 - F5 D5 C5 - A#4 -", "C#5 - - E5 G5 - - . A5 - G5 E5 C#5 - . .",
        // B (the hook)
        "D5 - - F5 - - A5 - . G5 - F5 - D5 - -", "E5 - - G5 - - A#5 - . A5 - G5 - E5 - -",
        "C5 - - E5 - - G5 - . E5 - C5 - A4 - -", "D5 - - - - - . . F5 - E5 - D5 - C5 -",
        "D5 - - F5 - - A5 - . C6 - A5 - F5 - -", "E5 - - G5 - - A#5 - D6 - - - C6 - A#5 -",
        "A5 - - - G5 - F5 - C6 - - A5 - G5 - F5", "E5 - - G5 - - C#6 - B5 - - - . . . .",
        // A again (more flowing)
        "A4 - C5 - D5 - F5 - E5 - D5 - C5 - A4 -", "A#4 - D5 - F5 - A5 - G5 - F5 - D5 - A#4 -",
        "A4 - C5 - E5 - G5 - A5 - G5 - E5 - C5 -", "E5 - G5 - A#5 - G5 - E5 - D5 - E5 - G5 -",
        "A4 - D5 - F5 - A5 - C6 - A5 - F5 - D5 -", "D5 - F5 - A5 - C6 - D6 - C6 - A5 - F5 -",
        "A#5 - A5 - G5 - F5 - D5 - F5 - G5 - A5 -", "C#6 - - - A5 - - . E5 - - - . . . .",
        // C (the quiet break)
        "F5 - - - - - - - E5 - - - D5 - - -", "A5 - - - - - - - G5 - - - F5 - E5 -",
        "D5 - - - F5 - - - A5 - - - G5 - - -", "A#5 - - - - - - - A5 - G5 - F5 - D5 -",
        "F5 - - - A5 - - - D6 - - - C6 - - -", "A#5 - - - G5 - - - E5 - - - D5 - - -",
        "C5 - - - E5 - - - A5 - - - G5 - E5 -", "C#6 - - - A5 - - - E5 - - - . . . ."
      ] }
  },

  // These game tunes all play the after-school groove (the fight, boss, win and lose tunes stay as they were).
  // Delete a name from this list to hear its own old tune again.
  ALIAS: { title: "afterschool", school: "afterschool", campus: "afterschool", cafe: "afterschool" },

  CHORDS: {
    C: ["C3", "E4", "G4"], G: ["G2", "D4", "B3"], Am: ["A2", "C4", "E4"], F: ["F2", "A3", "C4"],
    Dm: ["D3", "F4", "A4"], Gm: ["G2", "A#3", "D4"], Em: ["E3", "G4", "B3"], D: ["D3", "F#4", "A3"], E: ["E2", "G#3", "B3"], Bb: ["A#2", "D4", "F4"],
    // for the long songs: bass note first, then four notes for the keys, pad and horns
    Dm9: ["D2", "F3", "A3", "C4", "E4"], Bbmaj7: ["A#1", "F3", "A3", "D4", "F4"], Fmaj9: ["F2", "A3", "C4", "E4", "G4"],
    C9: ["C2", "E3", "A#3", "D4", "G4"], Gm9: ["G2", "A#3", "D4", "F4", "A4"], A9: ["A1", "C#4", "E4", "G4", "B4"],
    Am7: ["A2", "A3", "C4", "E4", "G4"]
  },

  // drum patterns, 16 steps to a bar: k kick, s snare, c snare + clap, g quiet snare, h hat, H loud hat, o open hat
  KITS: {
    light: { k: "k.....k...k.....", s: "....s.......s...", h: "h.h.h.h.h.h.h.h." },
    full:  { k: "k..k..k...k..k..", s: "....c..g....c..g", h: "HhhhHhhhHhhhHhoh" },
    flow:  { k: "k.....k..k.k....", s: "....s.......s..g", h: "h.h.h.hhh.h.h.hh" },
    half:  { k: "k.....k.........", s: "........s.......", h: "..h...h...h...h." }
  },
  ARP: [0, 1, 2, 3, 2, 1, 3, 2, 0, 1, 2, 3, 2, 3, 1, 2],     // which chord note the arpeggio plays on each step
  HORNS: "...x......x..x..",                                 // where the horns hit

  note: function (s) { return s.replace("Bb", "A#"); },

  /* ---------------- songs from a file ---------------- */
  files: {},          // name -> { data, buffer }

  // Fetch and unpack a song's recording before it is needed. No file is fine: the notes play instead.
  preload: function (name) {
    var def = SND.SONGS[name];
    if (!def || !def.file) return;
    var f = SND.files[name];
    if (f) return SND.decode(f);
    f = SND.files[name] = {};
    fetch(def.file + "?v=" + GAME_VERSION)
      .then(function (r) { return r.ok ? r.arrayBuffer() : null; })
      .then(function (data) { f.data = data; SND.decode(f); })
      .catch(function () { delete SND.files[name]; });          // no network: try again next time
  },

  decode: function (f) {
    if (!SND.ctx || !f.data) return;                          // no sound yet (nothing has been pressed)
    var data = f.data;
    f.data = null;
    var p = SND.ctx.decodeAudioData(data, function (b) { f.buffer = b; }, function () {});
    if (p && p.catch) p.catch(function () {});
  },

  music: function (name) {
    SND.wanted = name;
    if (!SND.ctx) return;
    if (SND.song && SND.song.name === (SND.ALIAS[name] || name)) return;
    SND.start(name);
  },

  start: function (name) {
    name = SND.ALIAS[name] || name;
    var def = SND.SONGS[name];
    SND.stop();
    if (!def) return;
    SND.song = { name: name, def: def, step: 0, lap: 0, at: SND.ctx.currentTime + 0.06, chords: def.chords.split(" ") };
    SND.song.bus = SND.ctx.createGain();
    SND.song.bus.gain.value = def.gain || 1;
    SND.song.bus.connect(SND.musicBus);
    var file = def.file && SND.files[name];
    if (file && file.buffer) {                                // the recording, instead of the notes
      var src = SND.ctx.createBufferSource(), g = SND.ctx.createGain();
      src.buffer = file.buffer;
      g.gain.value = def.fileGain || 1;
      src.connect(g); g.connect(SND.song.bus);
      src.start(0, Math.min(def.from || 0, Math.max(0, file.buffer.duration - 1)));
      SND.song.src = src;
      return;
    }
    if (def.fine) SND.rig(SND.song);
    SND.timer = setInterval(SND.pump, 40);
    SND.pump();
  },

  stop: function () {
    clearInterval(SND.timer);
    var s = SND.song;
    SND.song = null;
    if (!s) return;
    s.bus.gain.setTargetAtTime(0.0001, SND.ctx.currentTime, 0.06);
    if (s.src) try { s.src.stop(SND.ctx.currentTime + 0.3); } catch (e) { }
    setTimeout(function () {
      s.bus.disconnect();
      (s.nodes || []).forEach(function (n) { try { n.disconnect(); } catch (e) { } });
    }, 800);
  },

  // schedule the notes that are due in the next quarter of a second
  pump: function () {
    var s = SND.song;
    if (!s || SND.ctx.state !== "running") return;
    var fine = !!s.def.fine;
    var half = (fine ? 15 : 30) / (s.def.bpm * (SND.hell(s) ? 1.12 : 1));   // length of one step (a half-beat, or a quarter-beat in the long songs)
    var total = s.chords.length * (fine ? 16 : 8);
    if (s.at < SND.ctx.currentTime - 0.5) s.at = SND.ctx.currentTime + 0.05;   // the tab was asleep
    while (s.at < SND.ctx.currentTime + 0.25) {
      if (s.step >= total) {
        if (s.def.once) { clearInterval(SND.timer); return; }
        s.step = 0;
        s.lap = (s.lap || 0) + 1;
      }
      if (SETTINGS.data.music) SND.playStep(s, s.step, s.at, half);
      s.step++;
      s.at += half;
    }
  },

  // IMPOSSIBLE: the battle songs play faster and lower
  hell: function (s) { return SETTINGS.data.difficulty === "impossible" && (s.name === "battle" || s.name === "boss"); },

  playStep: function (s, step, at, half) {
    if (s.def.fine) return SND.playFine(s, step, at, half);
    var k = SND.hell(s) ? 0.84 : 1;                 // pitch
    var bar = Math.floor(step / 8), i = step % 8;
    var chord = SND.CHORDS[s.chords[bar]];
    var notes = s.def.tune[bar].split(" ");
    var n = notes[i];
    if (n !== "-" && n !== ".") {
      var len = 1;
      while (i + len < 8 && notes[i + len] === "-") len++;
      var f = SND.freq(SND.note(n)) * k;
      SND.tone(s.bus, "square", f, 0, at, half * len * 0.95, 0.16);
    }
    // bass on the beat, chord on the off-beat
    if (i % 2 === 0) SND.tone(s.bus, "triangle", SND.freq(chord[0]) * (i === 4 ? 1.5 : 1) * k, 0, at, half * 1.6, 0.42);
    else { SND.tone(s.bus, "square", SND.freq(chord[1]) * k, 0, at, half * 0.55, 0.05); SND.tone(s.bus, "square", SND.freq(chord[2]) * k, 0, at, half * 0.55, 0.05); }
    var hen = s.def.cluck ? s.def.cluck[bar].charAt(i) : ".";
    if (hen !== ".") SND.cluck(s.bus, at, hen === "X");
    var d = s.def.drums;
    if (d === "none") return;
    if (d === "dance") {                            // a kick on every beat, a clap on the second and fourth
      if (i % 2 === 0) SND.tone(s.bus, "sine", 150, 45, at, 0.12, 0.55);
      if (i === 2 || i === 6) SND.noise(s.bus, at, 0.09, 0.2, "bandpass", 1500);
      if (i % 2 === 1) SND.noise(s.bus, at, 0.05, 0.1, "highpass", 7000);
      return;
    }
    if (d === "soft") { if (i % 2 === 1) SND.noise(s.bus, at, 0.03, 0.08, "highpass", 6000); if (i === 0) SND.tone(s.bus, "sine", 120, 50, at, 0.1, 0.3); return; }
    if (i === 0 || i === 4 || (d === "rock" && i === 3)) SND.tone(s.bus, "sine", 140, 45, at, 0.12, 0.55);   // kick
    if (i === 2 || i === 6) SND.noise(s.bus, at, 0.1, 0.22, "bandpass", 1800);                              // snare
    SND.noise(s.bus, at, 0.025, d === "rock" ? 0.1 : 0.06, "highpass", 7000);                               // hat
  },

  /* ---------------- the band (for the long songs) ---------------- */
  // a thin or fat square wave, like an old console
  wave: function (duty) {
    if (!SND.waves || SND.waves.ctx !== SND.ctx) SND.waves = { ctx: SND.ctx };
    if (!SND.waves[duty]) {
      var re = new Float32Array(48), im = new Float32Array(48);
      for (var k = 1; k < 48; k++) {
        re[k] = Math.sin(2 * Math.PI * k * duty) / (Math.PI * k);
        im[k] = (1 - Math.cos(2 * Math.PI * k * duty)) / (Math.PI * k);
      }
      SND.waves[duty] = SND.ctx.createPeriodicWave(re, im);
    }
    return SND.waves[duty];
  },

  // a small, dark room (a burst of fading noise)
  roomIR: function () {
    var c = SND.ctx;
    if (SND.ir && SND.ir.ctx === c) return SND.ir.buf;
    var len = Math.floor(c.sampleRate * 1.3), buf = c.createBuffer(2, len, c.sampleRate);
    for (var ch = 0; ch < 2; ch++) {
      var d = buf.getChannelData(ch);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
    SND.ir = { ctx: c, buf: buf };
    return buf;
  },

  // the mixing desk: one channel for each instrument, plus an echo and the little room
  rig: function (s) {
    var c = SND.ctx, nodes = (s.nodes = []);
    s.out = {};
    var gain = function (v, to) { var g = c.createGain(); g.gain.value = v; if (to) g.connect(to); nodes.push(g); return g; };
    var filter = function (type, hz, to) { var f = c.createBiquadFilter(); f.type = type; f.frequency.value = hz; f.Q.value = 0.7; if (to) f.connect(to); nodes.push(f); return f; };
    var room = c.createConvolver();
    room.buffer = SND.roomIR();
    nodes.push(room);
    room.connect(filter("lowpass", 3200, gain(0.5, s.bus)));
    var roomIn = gain(1, room);
    var echo = c.createDelay(2);
    echo.delayTime.value = (60 / s.def.bpm) * 0.75;                 // a dotted eighth note
    nodes.push(echo);
    var echoIn = gain(1, echo);
    var echoLp = filter("lowpass", 2300);
    echo.connect(echoLp);
    echoLp.connect(gain(0.36, echo));                               // it repeats, a bit quieter each time
    echoLp.connect(gain(0.5, s.bus));
    var channel = function (name, lp, echoSend, roomSend) {
      var inp = filter("lowpass", lp), out = gain(s.def.levels[name], s.bus);
      inp.connect(out);
      if (echoSend) out.connect(gain(echoSend, echoIn));
      if (roomSend) out.connect(gain(roomSend, roomIn));
      s.out[name] = out;
      return inp;
    };
    s.lead = channel("lead", 3000, 0.3, 0.18);
    s.keys = channel("keys", 3600, 0.16, 0.22);
    s.pad = channel("pad", 1500, 0, 0.35);
    s.arp = channel("arp", 3400, 0.35, 0.2);
    s.horn = channel("horn", 1800, 0.1, 0.25);
    s.bass = channel("bass", 600, 0, 0);
    s.kit = channel("kit", 16000, 0, 0.08);
    s.snr = channel("snare", 12000, 0, 0.35);
  },

  // one note with a soft start and a soft end (SND.tone is hard-edged)
  voice: function (bus, wave, f, at, len, vol, o) {
    o = o || {};
    var c = SND.ctx, osc = c.createOscillator(), g = c.createGain();
    if (typeof wave === "string") osc.type = wave; else osc.setPeriodicWave(wave);
    osc.frequency.setValueAtTime(f, at);
    if (o.detune) osc.detune.value = o.detune;
    var a = Math.min(o.a || 0.01, len * 0.5), r = o.r || 0.06;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(vol, at + a);
    if (o.dec) g.gain.exponentialRampToValueAtTime(Math.max(0.0001, vol * (o.sus === undefined ? 0.3 : o.sus)), at + Math.min(a + o.dec, len));
    g.gain.setTargetAtTime(0.0001, at + len, r / 3);
    if (o.vib && len > 0.3) {                                      // a slow wobble that fades in on long notes
      var lfo = c.createOscillator(), depth = c.createGain();
      lfo.frequency.value = 5.2;
      depth.gain.setValueAtTime(0, at);
      depth.gain.linearRampToValueAtTime(o.vib, at + Math.min(0.4, len));
      lfo.connect(depth);
      depth.connect(osc.detune);
      lfo.start(at);
      lfo.stop(at + len + r + 0.05);
    }
    osc.connect(g);
    g.connect(bus);
    osc.start(at);
    osc.stop(at + len + r + 0.05);
  },

  lead: function (s, kind, f, at, len, v) {
    var b = s.lead, W = SND.voice;
    if (kind === "pulse") W(b, SND.wave(0.25), f, at, len, 0.075 * v, { a: 0.012, r: 0.1, vib: 8, dec: 0.4, sus: 0.7 });
    else if (kind === "glass") {
      W(b, "sine", f, at, len, 0.045 * v, { a: 0.03, r: 0.3, vib: 9 });
      W(b, "triangle", f * 2, at, Math.min(len, 0.25), 0.012 * v, { a: 0.004, r: 0.1 });
    } else {
      W(b, "sawtooth", f, at, len, 0.055 * v, { a: 0.02, r: 0.14, vib: 10, detune: -7, dec: 0.5, sus: 0.75 });
      W(b, "sawtooth", f, at, len, 0.055 * v, { a: 0.02, r: 0.14, vib: 10, detune: 7, dec: 0.5, sus: 0.75 });
    }
  },

  // an electric piano chord
  keys: function (s, notes, at, len, v) {
    notes.forEach(function (nm, k) {
      var f = SND.freq(nm), t = at + k * 0.008;
      SND.voice(s.keys, "sine", f, t, len, v, { a: 0.004, dec: 0.9, sus: 0.14, r: 0.18 });
      SND.voice(s.keys, "triangle", f, t, len, v * 0.3, { a: 0.004, dec: 0.5, sus: 0.1, r: 0.12 });
      SND.voice(s.keys, "sine", f * 4, t, 0.09, v * 0.16, { a: 0.002, r: 0.05 });       // the little "ting" of the key
    });
  },

  // a short brassy stab
  horns: function (s, notes, at, len, v) {
    notes.slice(0, 3).forEach(function (nm) {
      var f = SND.freq(nm) * 2;
      [-8, 8].forEach(function (d) { SND.voice(s.horn, "sawtooth", f, at, len, v, { a: 0.015, dec: 0.14, sus: 0.3, r: 0.07, detune: d }); });
    });
  },

  kick: function (s, t, v) { SND.tone(s.kit, "sine", 150, 42, t, 0.15, 0.55 * v); SND.noise(s.kit, t, 0.012, 0.12 * v, "highpass", 3000); },
  snare: function (s, t, v) { SND.noise(s.snr, t, 0.15, 0.2 * v, "bandpass", 1800); SND.tone(s.snr, "triangle", 200, 140, t, 0.09, 0.12 * v); },
  clap: function (s, t, v) { [0, 0.011, 0.022].forEach(function (d, k) { SND.noise(s.snr, t + d, k === 2 ? 0.12 : 0.05, 0.11 * v, "bandpass", 1400); }); },
  hat: function (s, t, v, open) { SND.noise(s.kit, t, open ? 0.14 : 0.03, 0.045 * v, "highpass", open ? 6500 : 7500); },

  // one step (a sixteenth note) of a long song: a whole band plays at once
  playFine: function (s, step, at, sx) {
    var def = s.def, bar = Math.floor(step / 16), i = step % 16, m = def.mix[Math.floor(bar / 8)];
    var odd = (s.lap || 0) % 2 === 1;
    var chord = SND.CHORDS[s.chords[bar]], ups = chord.slice(1);
    var t = at + (i % 2 ? def.swing * sx : 0) + Math.random() * 0.006;      // swung, and not quite machine-perfect
    var human = function (v) { return v * (0.88 + Math.random() * 0.24); };
    var barLen = sx * 16;

    // the tune
    var toks = def.tune[bar].split(" "), n = toks[i];
    if (n !== "-" && n !== ".") {
      var run = 1;
      while (i + run < 16 && toks[i + run] === "-") run++;
      SND.lead(s, m.lead, SND.freq(n), t, sx * run * 0.96, human(1));
    }

    // strings: one soft chord for as long as the chord stays the same
    if (i === 0 && m.pad && s.chords[bar - 1] !== s.chords[bar]) {
      var same = 1;
      while (bar + same < s.chords.length && s.chords[bar + same] === s.chords[bar]) same++;
      ups.forEach(function (nm) {
        [-9, 9].forEach(function (d) { SND.voice(s.pad, "triangle", SND.freq(nm), at, barLen * same, 0.012, { a: 0.45, r: 0.7, detune: d }); });
      });
    }

    // electric piano
    var kp = m.keys.charAt(i);
    if (kp !== ".") SND.keys(s, ups, t, kp === "X" ? sx * 6 : sx * 2.5, human(kp === "X" ? 0.035 : 0.03));

    // bass: a deep note and a thinner copy above it (so small speakers can hear it too)
    var bp = m.bass.charAt(i);
    if (bp !== ".") {
      var nx = i + 1;
      while (nx < 16 && m.bass.charAt(nx) === ".") nx++;
      var blen = Math.min(nx - i, 5) * sx * 0.92;
      var rf = SND.freq(chord[0]) * (bp === "o" ? 2 : bp === "5" ? 1.5 : 1);
      SND.voice(s.bass, "sine", rf, t, blen, human(0.4), { a: 0.006, dec: 0.25, sus: 0.6, r: 0.05 });
      SND.voice(s.bass, "sawtooth", rf * 2, t, blen, human(0.12), { a: 0.006, dec: 0.2, sus: 0.4, r: 0.04 });
    }

    // plucked arpeggio
    if ((m.arp === 1 || (m.arp === 2 && odd)) && i % m.arpStep === 0) {
      var acc = i % 4 === 0 ? 1 : i % 2 === 0 ? 0.7 : 0.5;
      SND.voice(s.arp, "triangle", SND.freq(ups[SND.ARP[i] % ups.length]) * 2, t, sx * 1.6, human(0.05 * acc), { a: 0.003, dec: 0.12, sus: 0.08, r: 0.04 });
    }

    // brass stabs
    if ((m.horn === 1 || (m.horn === 2 && odd)) && SND.HORNS.charAt(i) === "x") SND.horns(s, ups, t, sx * 2.2, human(0.03));

    // drums
    var kit = SND.KITS[m.drums], fill = bar % 8 === 7 && i >= 8;       // the last bar of each part ends with a snare roll
    if (bar % 8 === 0 && i === 0 && m.crash) SND.noise(s.kit, t, 0.5, 0.07, "highpass", 5200);
    if (fill) {
      if (i === 8) SND.kick(s, t, 1);
      SND.snare(s, t, (0.25 + 0.75 * (i - 8) / 7) * human(1));
      if (i % 2 === 0) SND.hat(s, t, 0.8, false);
    } else {
      var kc = kit.k.charAt(i), sc = kit.s.charAt(i), hc = kit.h.charAt(i);
      if (kc === "k") SND.kick(s, t, human(1));
      if (sc === "s" || sc === "c") SND.snare(s, t, human(1));
      if (sc === "g") SND.snare(s, t, human(0.3));
      if (sc === "c") SND.clap(s, t, human(1));
      if (hc !== ".") SND.hat(s, t, human(hc === "H" ? 1.5 : hc === "o" ? 1.1 : 0.8), hc === "o");
    }
  }
};

// the first press or tap anywhere switches the sound on
["pointerdown", "touchend", "keydown", "mousedown"].forEach(function (type) {
  window.addEventListener(type, function (ev) { if (ev.isTrusted) SND.unlock(); }, true);
});
