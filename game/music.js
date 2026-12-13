// music.js - your own songs. audio.js plays the game's own tunes; JUKE plays the links you add.
//
//   - A music-file link (.mp3 and so on) plays in the background.
//   - A YouTube link plays in YouTube's own player, and its video has to stay on screen
//     (YouTube does not allow hidden players), so it sits beside the game or inside the phone.
//
// Your song replaces the walking-around music and the fight music too. The win and lose jingles still
// play, then your song returns. Pick "GAME MUSIC" in the phone to hear the original tunes again.
// Songs and playlists are kept in this browser, for all save slots.

const JUKE = {
  KEY: "schoollegends.music",
  WALK: { title: true, school: true, campus: true, cafe: true, battle: true, boss: true },   // the tunes your song replaces
  data: { songs: [], lists: [], now: null, list: null, shuffle: false, loop: "all" },
  audio: null,       // plays music-file links
  player: null,      // YouTube's player
  playerReady: false,
  ytVideo: null,     // the video that is loaded in it
  ytScript: null,
  paused: false,     // you pressed pause
  broken: null,      // id of a song that would not play (the game music comes back)
  error: "",
  listeners: [],
  slot: null,        // set by the phone: the place on its screen where the video goes
  paper: null        // set while the phone is open: the phone itself
};

/* ---------------- saved songs ---------------- */
JUKE.load = function () {
  try {
    var d = JSON.parse(localStorage.getItem(JUKE.KEY) || "null");
    if (d && Array.isArray(d.songs)) Object.assign(JUKE.data, d);
  } catch (e) { /* start with nothing */ }
};
JUKE.save = function () {
  try { localStorage.setItem(JUKE.KEY, JSON.stringify(JUKE.data)); } catch (e) { /* blocked: keep for this visit */ }
};
JUKE.id = function () { return Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36); };
JUKE.song = function (id) { return JUKE.data.songs.find(function (s) { return s.id === id; }) || null; };
JUKE.playlist = function (id) { return JUKE.data.lists.find(function (l) { return l.id === id; }) || null; };
JUKE.current = function () { return JUKE.song(JUKE.data.now); };

// what kind of link is it?
JUKE.parse = function (text) {
  var url = String(text || "").trim();
  var yt = /(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#\s]*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/.exec(url);
  if (yt) return { kind: "yt", url: url, vid: yt[1] };
  if (/open\.spotify\.com|^spotify:/i.test(url)) return { error: "SPOTIFY LINKS CAN'T PLAY HERE. USE YOUTUBE OR AN MP3 LINK." };
  if (/^https?:\/\/\S+$/i.test(url) || /^music\/\S+$/i.test(url)) return { kind: "audio", url: url };
  return { error: "THAT IS NOT A SONG LINK." };
};

JUKE.nameFrom = function (url) {
  var file = url.split(/[?#]/)[0].split("/").filter(Boolean).pop() || "SONG";
  try { file = decodeURIComponent(file); } catch (e) { /* keep it as it is */ }
  return file.replace(/\.[a-z0-9]{2,4}$/i, "").replace(/[_+]+/g, " ").trim().slice(0, 60) || "SONG";
};

// Add a link to the library. Calls done(song) or done(null, "why not").
JUKE.add = function (link, name, done) {
  var p = JUKE.parse(link);
  if (p.error) return done(null, p.error);
  var old = JUKE.data.songs.find(function (s) { return p.vid ? s.vid === p.vid : s.url === p.url; });
  if (old) return done(old);
  var keep = function () {
    var song = { id: JUKE.id(), kind: p.kind, url: p.url, vid: p.vid || null,
      name: String(name || "").trim().slice(0, 60) || (p.kind === "yt" ? LANG.tr("YOUTUBE SONG") : JUKE.nameFrom(p.url)),
      auto: p.kind === "yt" && !String(name || "").trim() };       // take the video's title when it plays
    JUKE.data.songs.push(song);
    JUKE.save();
    done(song);
  };
  if (p.kind === "yt") return keep();
  // check that the file really plays before keeping it
  var probe = new Audio();
  var over = false;
  var end = function (ok) {
    if (over) return;
    over = true;
    clearTimeout(timer);
    probe.removeAttribute("src");
    probe.load();
    if (ok) keep(); else done(null, "THAT LINK WOULD NOT PLAY. IT HAS TO BE A MUSIC FILE OR YOUTUBE.");
  };
  var timer = setTimeout(function () { end(false); }, 9000);
  probe.preload = "metadata";
  probe.onloadedmetadata = function () { end(true); };
  probe.onerror = function () { end(false); };
  probe.src = p.url;
};

JUKE.remove = function (id) {
  var d = JUKE.data;
  d.songs = d.songs.filter(function (s) { return s.id !== id; });
  d.lists.forEach(function (l) { l.ids = l.ids.filter(function (x) { return x !== id; }); });
  if (d.now === id) JUKE.useGame(); else { JUKE.save(); JUKE.tell(); }
};
JUKE.newList = function (name) {
  var l = { id: JUKE.id(), name: String(name || "").trim().slice(0, 40) || LANG.tr("PLAYLIST " + (JUKE.data.lists.length + 1)), ids: [] };
  JUKE.data.lists.push(l);
  JUKE.save();
  return l;
};
JUKE.removeList = function (id) {
  JUKE.data.lists = JUKE.data.lists.filter(function (l) { return l.id !== id; });
  if (JUKE.data.list === id) JUKE.data.list = null;
  JUKE.save();
};
JUKE.addToList = function (listId, songId) {
  var l = JUKE.playlist(listId);
  if (l && l.ids.indexOf(songId) === -1) { l.ids.push(songId); JUKE.save(); }
};
JUKE.removeFromList = function (listId, songId) {
  var l = JUKE.playlist(listId);
  if (!l) return;
  l.ids = l.ids.filter(function (x) { return x !== songId; });
  JUKE.save();
};

/* ---------------- playing ---------------- */
JUKE.play = function (songId, listId) {
  if (!JUKE.song(songId)) return;
  var again = JUKE.data.now === songId;
  JUKE.data.now = songId;
  JUKE.data.list = listId || null;
  JUKE.paused = false;
  JUKE.broken = null;
  JUKE.error = "";
  JUKE.save();
  if (again) JUKE.seek(0);
  JUKE.refresh();
};

JUKE.useGame = function () {
  JUKE.data.now = null;
  JUKE.data.list = null;
  JUKE.error = "";
  JUKE.paused = false;
  JUKE.save();
  JUKE.refresh();
};

JUKE.toggle = function () {
  if (!JUKE.current()) return;
  if (JUKE.broken) {                       // try the link again
    JUKE.broken = null;
    JUKE.error = "";
    JUKE.paused = false;
    JUKE.ytVideo = null;
    if (JUKE.audio) JUKE.audio.removeAttribute("data-url");
  } else JUKE.paused = !JUKE.paused;
  JUKE.refresh();
};

// the songs that "next" and "back" walk through
JUKE.queue = function () {
  var l = JUKE.playlist(JUKE.data.list);
  var ids = l && l.ids.length ? l.ids : JUKE.data.songs.map(function (s) { return s.id; });
  return ids.filter(JUKE.song);
};

JUKE.skip = function (step) {
  var q = JUKE.queue();
  if (!q.length) return;
  var i = q.indexOf(JUKE.data.now);
  var next;
  if (JUKE.data.shuffle && q.length > 1) {
    do { next = q[Math.floor(Math.random() * q.length)]; } while (next === JUKE.data.now);
  } else {
    next = q[(i + step + q.length) % q.length];
  }
  JUKE.play(next, JUKE.data.list);
};

JUKE.ended = function () {
  if (JUKE.data.loop === "one" || JUKE.queue().length < 2) { JUKE.seek(0); JUKE.refresh(); }
  else JUKE.skip(1);
};

JUKE.seek = function (s) {
  if (JUKE.audio && JUKE.audio.src) { try { JUKE.audio.currentTime = s; } catch (e) { /* not loaded yet */ } }
  if (JUKE.player && JUKE.playerReady) JUKE.player.seekTo(s, true);
};

// seconds played and the song's length
JUKE.time = function () {
  var s = JUKE.current();
  if (!s) return { at: 0, len: 0 };
  if (s.kind === "audio" && JUKE.audio) return { at: JUKE.audio.currentTime || 0, len: JUKE.audio.duration || 0 };
  if (s.kind === "yt" && JUKE.playerReady && JUKE.ytVideo === s.vid) {
    return { at: JUKE.player.getCurrentTime() || 0, len: JUKE.player.getDuration() || 0 };
  }
  return { at: 0, len: 0 };
};

JUKE.level = function () {
  return [0, 0.09, 0.75][SETTINGS.data.music] * (SND.ducked ? 0.3 : 1);
};
JUKE.volume = function () {
  if (JUKE.audio) JUKE.audio.volume = JUKE.level();
  if (JUKE.player && JUKE.playerReady) JUKE.player.setVolume(Math.round(JUKE.level() * 100));
};

// does your song take the place of this game tune?
JUKE.takes = function (tune) {
  return !!JUKE.current() && JUKE.broken !== JUKE.data.now && !!JUKE.WALK[tune];
};

// something changed (a song, the screen, a fight): make the sound match
JUKE.refresh = function () {
  if (SND.ctx && SND.wanted) SND.start(SND.wanted);     // starts or stops the game tune, then calls apply
  else JUKE.apply();
  JUKE.tell();
};

JUKE.apply = function () {
  var s = JUKE.current();
  var mine = JUKE.takes(SND.wanted);
  var go = mine && !JUKE.paused && SETTINGS.data.music > 0 && !document.hidden;
  var isAudio = !!s && s.kind === "audio";
  var isVideo = !!s && s.kind === "yt";

  if (JUKE.audio && !(go && isAudio)) JUKE.audio.pause();
  if (mine && isAudio) {
    var a = JUKE.makeAudio();
    if (a.getAttribute("data-url") !== s.url) { a.setAttribute("data-url", s.url); a.src = s.url; }
    JUKE.volume();
    if (go && a.paused) {
      var p = a.play();
      if (p) p.catch(function () { /* the browser wants a click first: the next one will do it */ });
    }
  }

  // the video: on screen means it may play, off screen means it must stop
  var place = JUKE.placeVideo(isVideo && mine);
  var watch = isVideo && !!place && go;
  if (isVideo && place) JUKE.showVideo(s, watch);
  else if (JUKE.playerReady) JUKE.quiet();
};

/* ---------------- the music file player ---------------- */
JUKE.makeAudio = function () {
  if (!JUKE.audio) {
    var a = new Audio();
    a.preload = "auto";
    a.onended = JUKE.ended;
    a.onerror = function () { if (a.getAttribute("data-url")) JUKE.fail("THAT LINK WOULD NOT PLAY."); };
    a.onplay = a.onpause = function () { JUKE.tell(); };
    JUKE.audio = a;
  }
  return JUKE.audio;
};

JUKE.fail = function (why) {
  JUKE.broken = JUKE.data.now;
  JUKE.error = why;
  JUKE.refresh();                       // the game's own music comes back
};

/* ---------------- the YouTube player ---------------- */
// Where the video goes: "phone" (on its screen), "next" (beside the phone), "side" (a column beside
// the game) or null (nowhere, so it has to wait).
JUKE.bigScreen = function () { return !TOUCH.on && window.innerWidth >= 900 && window.innerHeight >= 420; };

JUKE.box = function () {
  var b = document.getElementById("ytbox");
  if (!b) {
    b = document.createElement("div");
    b.id = "ytbox";
    b.innerHTML = '<div id="ytplayer"></div>';
    document.body.appendChild(b);
  }
  return b;
};

JUKE.placeVideo = function (wanted) {
  var where = null;
  var beside = JUKE.paper ? window.innerWidth - JUKE.paper.getBoundingClientRect().right : 0;
  if (wanted) {
    if (JUKE.slot) where = "phone";
    else if (JUKE.bigScreen()) where = "side";
    else if (beside >= 224) where = "next";
  }
  var b = document.getElementById("ytbox");
  if (!where && !b) return null;
  b = JUKE.box();
  var wrap = document.getElementById("wrap");
  var column = !!JUKE.current() && JUKE.current().kind === "yt" && JUKE.takes(SND.wanted) && JUKE.bigScreen();
  var right = column ? "232px" : "";
  if (wrap && wrap.style.right !== right) {
    wrap.style.right = right;
    window.dispatchEvent(new Event("resize"));       // the game fits itself into what is left
  }
  b.className = where || "off";
  if (where === "phone") {
    var r = JUKE.slot.getBoundingClientRect();
    Object.assign(b.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px", right: "auto" });
  } else if (where === "side" || where === "next") {
    Object.assign(b.style, { left: "auto", top: "8px", right: "4px", width: "216px", height: "216px" });
  }
  return where;
};

JUKE.api = function () {
  if (!JUKE.ytScript) {
    JUKE.ytScript = new Promise(function (ok, no) {
      if (window.YT && window.YT.Player) return ok();
      window.onYouTubeIframeAPIReady = ok;
      var s = document.createElement("script");
      s.src = "https://www.youtube.com/iframe_api";
      s.onerror = function () { JUKE.ytScript = null; no(); };
      document.head.appendChild(s);
    });
  }
  return JUKE.ytScript;
};

JUKE.showVideo = function (song, play) {
  JUKE.wantPlay = play;
  if (JUKE.player) {
    if (!JUKE.playerReady) return;
    JUKE.volume();
    if (JUKE.ytVideo !== song.vid) {
      JUKE.ytVideo = song.vid;
      if (play) JUKE.player.loadVideoById(song.vid); else JUKE.player.cueVideoById(song.vid);
    } else if (play) {
      var state = JUKE.player.getPlayerState();
      if (state !== 1 && state !== 3) JUKE.player.playVideo();
    } else JUKE.quiet();
    return;
  }
  if (JUKE.making) return;
  JUKE.making = true;
  JUKE.api().then(function () {
    JUKE.making = false;
    var s = JUKE.current();
    if (!s || s.kind !== "yt" || JUKE.player) return;
    JUKE.ytVideo = s.vid;
    JUKE.player = new window.YT.Player("ytplayer", {
      host: "https://www.youtube-nocookie.com",
      width: "100%", height: "100%",
      videoId: s.vid,
      playerVars: { playsinline: 1, rel: 0, origin: window.location.origin },
      events: {
        onReady: function () { JUKE.playerReady = true; JUKE.apply(); JUKE.tell(); },
        onStateChange: JUKE.onState,
        onError: function () { JUKE.fail("YOUTUBE WILL NOT LET THIS VIDEO PLAY HERE."); }
      }
    });
  }, function () {
    JUKE.making = false;
    JUKE.fail("COULD NOT REACH YOUTUBE.");
  });
};

// our own pause (a fight, the phone closing) is not the same as you pressing pause
JUKE.quiet = function () {
  if (!JUKE.playerReady) return;
  var state = JUKE.player.getPlayerState();
  if (state === 1 || state === 3) { JUKE.ours = true; JUKE.player.pauseVideo(); }
};

JUKE.onState = function (e) {
  var s = JUKE.current();
  if (e.data === 1) {                                   // playing
    JUKE.paused = false;
    JUKE.ours = false;
    if (s && s.auto && s.vid === JUKE.ytVideo) {
      var info = JUKE.player.getVideoData ? JUKE.player.getVideoData() : null;
      if (info && info.title) { s.name = info.title.slice(0, 60); s.auto = false; JUKE.save(); }
    }
  } else if (e.data === 2) {                            // paused
    if (!JUKE.ours) JUKE.paused = true;                 // you used the video's own button
    JUKE.ours = false;
  } else if (e.data === 0) {
    JUKE.ended();
    return;
  } else return;
  JUKE.tell();
};

/* ---------------- tell the phone ---------------- */
JUKE.tell = function () { JUKE.listeners.forEach(function (fn) { fn(); }); };

/* ---------------- join up with audio.js ---------------- */
(function () {
  JUKE.load();
  var start = SND.start;
  var setVolume = SND.setVolume;
  SND.start = function (name) {
    if (JUKE.takes(name)) { SND.stop(); JUKE.apply(); return; }
    JUKE.apply();                                       // your song waits (a fight, a jingle)
    if (SND.song && SND.song.name === (SND.ALIAS[name] || name)) return;
    start.call(SND, name);
  };
  SND.setVolume = function () {
    setVolume.call(SND);
    JUKE.volume();
    if (JUKE.current()) JUKE.apply();
  };
  window.addEventListener("resize", function () { if (JUKE.current() && JUKE.current().kind === "yt") JUKE.placeVideo(JUKE.takes(SND.wanted)); });
  document.addEventListener("visibilitychange", function () { if (JUKE.current()) JUKE.apply(); });

  var css = document.createElement("style");
  css.textContent =
    "#ytbox { position: fixed; z-index: 60; background: #000; border: 3px solid #f4e9c8; box-sizing: border-box; }" +
    "#ytbox.phone { border: 0; }" +
    "#ytbox.off { left: -2000px !important; right: auto !important; top: 0 !important; visibility: hidden; }" +
    "#ytbox iframe, #ytbox > div { width: 100%; height: 100%; border: 0; display: block; }";
  document.head.appendChild(css);
})();
