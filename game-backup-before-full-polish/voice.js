// voice.js - your friends' real voices.
//
// A clip is named <who>_<moment>, for example "first_oobamp" or "peach_hello". It can come from:
//   1. this device: recorded in the VOICE STUDIO (voices.html) and kept in the browser, or
//   2. the website: a file in the voices/ folder, listed in voices/voices.js.
// A moment with no clip is simply silent (the sound effects still play).

const VOICE = {
  DB: "schoollegends-voices",
  local: {},        // clip name -> true, recorded on this device
  files: {},        // clip name -> path in voices/
  cache: {},        // clip name -> decoded sound (or null if it cannot be played)
  now: null,        // what is speaking at the moment
  pending: 0,       // the line that is still loading
  ticket: 0,

  init: function () {
    (window.VOICE_FILES || []).forEach(function (f) { VOICE.files[f.replace(/\.[a-z0-9]+$/i, "")] = "voices/" + f; });
    return VOICE.keys().then(function (keys) { keys.forEach(function (k) { VOICE.local[k] = true; }); });
  },

  has: function (name) { return !!(VOICE.local[name] || VOICE.files[name]); },

  // Play who's clip for this moment (or for the fallback moment). Returns true if there is one.
  // polite = do not interrupt somebody who is already speaking.
  say: function (who, moment, fallback, polite) {
    if (!SETTINGS.data.voice || !SND.ctx) return false;
    var name = who + "_" + moment;
    if (!VOICE.has(name) && fallback) name = who + "_" + fallback;
    if (!VOICE.has(name)) return false;
    if (polite && (VOICE.now || VOICE.pending)) return false;
    var mine = VOICE.pending = ++VOICE.ticket;
    VOICE.load(name).then(function (buf) {
      if (VOICE.pending !== mine) return;          // someone else started talking meanwhile
      VOICE.pending = 0;
      if (buf) VOICE.play(buf);
    });
    return true;
  },

  // Several fighters can be hit by one move (a lecture, a lunch rush, the dog's lightning).
  // Then only ONE of them screams, chosen at random. All the hurt calls of one moment are
  // collected first, then one fighter who has a "hurt" clip is picked.
  hurtList: [],
  hurtTimer: 0,
  hurt: function (who) {
    if (VOICE.hurtList.indexOf(who) < 0) VOICE.hurtList.push(who);
    if (VOICE.hurtTimer) return;
    VOICE.hurtTimer = setTimeout(function () {
      var pick = VOICE.hurtList.filter(function (w) { return VOICE.has(w + "_hurt"); });
      VOICE.hurtList = [];
      VOICE.hurtTimer = 0;
      if (pick.length) VOICE.say(pick[Math.floor(Math.random() * pick.length)], "hurt", null, true);
    }, 60);
  },

  load: function (name) {
    if (name in VOICE.cache) return Promise.resolve(VOICE.cache[name]);
    var bytes = VOICE.local[name]
      ? VOICE.get(name).then(function (blob) { return blob.arrayBuffer(); })
      : fetch(VOICE.files[name]).then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });
    return bytes
      .then(function (ab) { return new Promise(function (ok, no) { SND.ctx.decodeAudioData(ab, ok, no); }); })
      .then(function (buf) { VOICE.cache[name] = buf; return buf; })
      .catch(function () { VOICE.cache[name] = null; return null; });
  },

  play: function (buf) {
    VOICE.stop();
    var s = SND.ctx.createBufferSource();
    var g = SND.ctx.createGain();
    g.gain.value = 1.3;
    s.buffer = buf;
    s.connect(g);
    g.connect(SND.out);
    s.onended = function () { if (VOICE.now === s) { VOICE.now = null; SND.duck(false); } };
    VOICE.now = s;
    SND.duck(true);
    s.start();
  },

  stop: function () {
    var s = VOICE.now;
    VOICE.now = null;
    if (!s) return;
    try { s.stop(); } catch (e) { /* already over */ }
    SND.duck(false);
  },

  /* ---------------- clips kept on this device ---------------- */
  store: function (mode, work) {
    return new Promise(function (resolve, reject) {
      var open = indexedDB.open(VOICE.DB, 1);
      open.onupgradeneeded = function () { open.result.createObjectStore("clips"); };
      open.onerror = function () { reject(open.error); };
      open.onsuccess = function () {
        var db = open.result;
        var tx = db.transaction("clips", mode);
        var req = work(tx.objectStore("clips"));
        tx.oncomplete = function () { db.close(); resolve(req.result); };
        tx.onerror = tx.onabort = function () { db.close(); reject(tx.error); };
      };
    });
  },
  keys: function () { return VOICE.store("readonly", function (s) { return s.getAllKeys(); }).catch(function () { return []; }); },
  get: function (name) { return VOICE.store("readonly", function (s) { return s.get(name); }); },
  put: function (name, blob) {
    return VOICE.store("readwrite", function (s) { return s.put(blob, name); })
      .then(function () { VOICE.local[name] = true; delete VOICE.cache[name]; });
  },
  remove: function (name) {
    return VOICE.store("readwrite", function (s) { return s.delete(name); })
      .then(function () { delete VOICE.local[name]; delete VOICE.cache[name]; });
  }
};
