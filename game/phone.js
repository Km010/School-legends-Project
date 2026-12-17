// phone.js - the phone in your pocket (V, or the phone button at the top of the screen).
// It is ordinary web page parts laid over the game, so links can be typed and pasted into it.
//   PHONE.open(scene)

const PHONE = {
  el: null,          // the whole overlay while the phone is out
  scene: null,
  view: "home",      // home, now, songs, lists, list (one playlist), pick (add to which playlist?)
  listId: null,
  pickId: null,
  form: null,        // "song" or "list" while you are typing
  sure: null,        // what "SURE?" is asking about
  note: null,        // { text, good }
  busy: false,
  timer: null
};

PHONE.ICONS = {
  play: '<path d="M2 1l9 5-9 5z"/>',
  pause: '<path d="M2 1h3v10H2zM7 1h3v10H7z"/>',
  next: '<path d="M1 1l7 5-7 5zM9 1h2v10H9z"/>',
  prev: '<path d="M11 1L4 6l7 5zM1 1h2v10H1z"/>',
  back: '<path d="M8 1l2 2-3 3 3 3-2 2-5-5z"/>',
  plus: '<path d="M5 1h2v4h4v2H7v4H5V7H1V5h4z"/>',
  cross: '<path d="M2 1l4 4 4-4 1 1-4 4 4 4-1 1-4-4-4 4-1-1 4-4-4-4z"/>'
};

PHONE.make = function (tag, cls, text, raw) {
  var e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined && text !== null) e.textContent = raw ? text : LANG.tr(text);
  return e;
};
PHONE.button = function (cls, label, fn, raw) {
  var b = PHONE.make("button", cls, label, raw);
  b.type = "button";
  b.onclick = function () { SND.sfx("move"); fn(); };
  return b;
};
PHONE.svgButton = function (cls, icon, title, fn) {
  var b = PHONE.button(cls, null, fn);
  b.innerHTML = '<svg viewBox="0 0 12 12">' + PHONE.ICONS[icon] + "</svg>";
  b.setAttribute("aria-label", title);
  return b;
};
PHONE.art = function (key) {
  var s = ART.sprites[key];
  var im = new Image();
  im.src = ART.toCanvas(ART.norm(s.rows, s.w), s.outline).toDataURL();
  im.alt = "";
  return im;
};

/* ---------------- out of the pocket, and back ---------------- */
PHONE.open = function (scene, opt) {
  if (PHONE.el) return;
  PHONE.scene = scene;
  PHONE.musicOnly = !!(opt && opt.music);     // in a fight the phone is only a music player
  PHONE.view = PHONE.musicOnly ? "now" : "home";
  PHONE.form = PHONE.sure = PHONE.note = null;
  PHONE.styles();

  var shade = PHONE.make("div", LANG.th ? "th" : "");
  shade.id = "phoneShade";
  var phone = PHONE.make("div");
  phone.id = "phone";
  phone.innerHTML = '<div class="speaker"></div><div class="screen"><div class="status"><span class="clock"></span>' +
    '<span class="owner"></span><span class="signal"><i></i><i></i><i></i><b></b></span></div><div class="app"></div></div>';
  var home = PHONE.button("homekey", null, function () {
    if (PHONE.view === "home") PHONE.close(); else PHONE.go("home");
  });
  home.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 1l3 7.5 8 .6-6 5.3 1.9 7.9L12 18l-6.9 4.3L7 14.4 1 9.1l8-.6z"/></svg>';
  home.setAttribute("aria-label", "Home");
  phone.appendChild(home);
  phone.appendChild(PHONE.svgButton("shut", "cross", "Put the phone away", PHONE.close));
  shade.appendChild(phone);
  document.body.appendChild(shade);
  PHONE.el = shade;
  shade.querySelector(".owner").textContent = scene.leaderId ? D.heroes[scene.leaderId()].name : "";

  // typing in the phone must not move your character
  shade.addEventListener("keydown", function (ev) {
    ev.stopPropagation();
    var typing = ev.target.tagName === "INPUT";
    if (ev.key === "Escape") { ev.preventDefault(); PHONE.back(); }
    else if (!typing && (ev.key === "v" || ev.key === "V" || ev.key === "m" || ev.key === "M")) PHONE.close();
  });
  shade.addEventListener("pointerdown", function (ev) { if (ev.target === shade) PHONE.close(); });

  PHONE.keys = function (k) {
    if (k === "ESC" || k === "P") PHONE.back();
    else if (k === "V" || k === "M" || k === "TAB") PHONE.close();
  };
  UI.pushKeys(scene, PHONE.keys);
  scene.events.once("shutdown", PHONE.close);
  window.addEventListener("resize", PHONE.resized);
  JUKE.paper = phone;
  JUKE.listeners = [PHONE.changed];
  PHONE.timer = setInterval(PHONE.tick, 400);
  SND.sfx("ok");
  PHONE.size();
  PHONE.draw();
  PHONE.tick();
};

PHONE.close = function () {
  if (!PHONE.el) return;
  var scene = PHONE.scene;
  clearInterval(PHONE.timer);
  window.removeEventListener("resize", PHONE.resized);
  PHONE.el.remove();
  PHONE.el = null;
  PHONE.scene = null;
  JUKE.slot = null;
  JUKE.paper = null;
  JUKE.listeners = [];
  scene.events.off("shutdown", PHONE.close);
  UI.popKeys(scene, PHONE.keys);
  scene.input.keyboard.resetKeys();          // a key let go inside the phone is not still held
  JUKE.apply();
  SND.sfx("back");
};

PHONE.back = function () {
  SND.sfx("back");
  if (PHONE.musicOnly && !PHONE.form && PHONE.view === "now") PHONE.close();
  else if (PHONE.form) { PHONE.form = null; PHONE.note = null; PHONE.draw(); }
  else if (PHONE.view === "home") PHONE.close();
  else if (PHONE.view === "list") PHONE.go("lists");
  else if (PHONE.view === "pick") PHONE.go("songs");
  else PHONE.go("home");
};

PHONE.go = function (view) {
  if (PHONE.musicOnly && view === "home") { PHONE.close(); return; }     // no home screen in a fight
  PHONE.view = view;
  PHONE.form = PHONE.sure = PHONE.note = null;
  PHONE.draw();
};

PHONE.size = function () {
  if (!PHONE.el) return;
  var phone = PHONE.el.querySelector("#phone");
  var h = Math.max(320, Math.min(window.innerHeight - 8, 590));
  phone.style.height = h + "px";
  phone.style.width = Math.max(244, Math.min(310, Math.round(h * 0.53))) + "px";
  phone.classList.toggle("short", h < 470);
};
PHONE.resized = function () {
  // a keyboard sliding up while you type is not a reason to squash the phone
  if (document.activeElement && document.activeElement.tagName === "INPUT") return;
  PHONE.size();
  JUKE.apply();
};

// the song changed by itself: redraw, but never while someone is typing
PHONE.changed = function () {
  if (PHONE.el && !PHONE.form && !PHONE.busy) PHONE.draw();
};

PHONE.tick = function () {
  if (!PHONE.el) return;
  var now = new Date();
  PHONE.el.querySelector(".clock").textContent = String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0");
  var fill = PHONE.el.querySelector(".bar i");
  if (!fill) return;
  var t = JUKE.time();
  var mmss = function (s) { s = Math.floor(s || 0); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
  fill.style.width = (t.len && isFinite(t.len) ? Math.min(100, t.at / t.len * 100) : 0) + "%";
  PHONE.el.querySelector(".at").textContent = mmss(t.at);
  PHONE.el.querySelector(".len").textContent = t.len && isFinite(t.len) ? mmss(t.len) : "--:--";
};

/* ---------------- the screen ---------------- */
PHONE.draw = function () {
  if (!PHONE.el) return;
  var app = PHONE.el.querySelector(".app");
  var old = app.querySelector(".scroll");
  var keepY = old && PHONE.drawn === PHONE.view ? old.scrollTop : 0;
  app.textContent = "";
  JUKE.slot = null;
  if (PHONE.view === "home") PHONE.drawHome(app);
  else PHONE.drawMusic(app);
  PHONE.drawn = PHONE.view;
  var s = app.querySelector(".scroll");
  if (s) s.scrollTop = keepY;
  JUKE.apply();                          // puts the video where it now belongs
  PHONE.tick();
};

PHONE.drawHome = function (app) {
  var make = PHONE.make;
  var page = make("div", "scroll");
  var grid = make("div", "apps");
  var scene = PHONE.scene;
  var openApp = function (app) {
    return function () {
      PHONE.close();
      scene.openPause({ app: app });
    };
  };
  var missed = !!QUESTS.state(scene.registry).missed;
  [["BIG BOSS", "a_call", "#b3302f", function () { PHONE.close(); QUESTS.dial(scene); }, missed],
   ["MUSIC", "a_music", "#2f8a70", function () { PHONE.go("now"); }],
   ["BAG", "a_bag", "#2b4f78", function () { PHONE.close(); INVENTORY.open(scene, { onClose: function () { PHONE.open(scene); } }); }],
   ["QUESTS", "a_quest", "#5e3fa8", function () { PHONE.close(); QUESTBOARD.open(scene, { at: "phone", onClose: function () { PHONE.open(scene); } }); }],
   ["MAP", "a_map", "#2b4f78", openApp("MAP")],
   ["PARTY", "a_party", "#a44f84", openApp("PARTY")],
   ["SETTINGS", "a_gear", "#3b3b6b", openApp("SETTINGS")]].forEach(function (a) {
    var b = PHONE.button("icon", null, a[3]);
    var tile = make("span", "tile");
    tile.style.background = a[2];
    tile.appendChild(PHONE.art(a[1]));
    if (a[4]) tile.appendChild(make("i", "dot"));            // a missed call
    b.appendChild(tile);
    b.appendChild(make("span", "label", a[0]));
    grid.appendChild(b);
  });
  page.appendChild(grid);
  app.appendChild(page);

  // what is playing, at the bottom of the home screen
  var song = JUKE.current();
  var bar = make("div", "mini");
  var words = PHONE.button("main", null, function () { PHONE.go("now"); });
  words.appendChild(make("small", null, "NOW PLAYING"));
  words.appendChild(make("b", null, song ? song.name : "GAME MUSIC", !!song));
  bar.appendChild(words);
  if (song) bar.appendChild(PHONE.svgButton("side", JUKE.paused ? "play" : "pause", "Play or pause", JUKE.toggle));
  app.appendChild(bar);
};

PHONE.drawMusic = function (app) {
  var make = PHONE.make;
  var head = make("div", "head");
  head.appendChild(PHONE.svgButton("backkey", "back", "Back", PHONE.back));
  var list = PHONE.view === "list" ? JUKE.playlist(PHONE.listId) : null;
  head.appendChild(make("span", null, list ? list.name : "SCHOOL TUNES", !!list));
  app.appendChild(head);

  if (PHONE.view === "now") PHONE.drawNow(app);
  else {
    var page = make("div", "scroll");
    if (PHONE.view === "songs") PHONE.drawSongs(page);
    else if (PHONE.view === "lists") PHONE.drawLists(page);
    else if (PHONE.view === "list") PHONE.drawList(page);
    else PHONE.drawPick(page);
    app.appendChild(page);
  }

  var tabs = make("div", "tabs");
  var at = { now: "now", songs: "songs", pick: "songs", lists: "lists", list: "lists" }[PHONE.view];
  [["now", "PLAYING"], ["songs", "SONGS"], ["lists", "PLAYLISTS"]].forEach(function (t) {
    tabs.appendChild(PHONE.button(at === t[0] ? "on" : "", t[1], function () { PHONE.go(t[0]); }));
  });
  app.appendChild(tabs);
};

// a little square cover drawn from the song's name (every song gets its own)
PHONE.cover = function (name) {
  var cv = document.createElement("canvas");
  cv.width = cv.height = 20;
  var c = cv.getContext("2d");
  var h = 7;
  for (var i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 100003;
  var hues = [["#2f8a70", "#4fbf9f"], ["#5e3fa8", "#8e6ad8"], ["#a44f84", "#d67fb5"], ["#2b4f78", "#3a6ea5"], ["#c07f1f", "#f0ad4e"]];
  var pair = hues[h % hues.length];
  c.fillStyle = pair[0];
  c.fillRect(0, 0, 20, 20);
  c.fillStyle = pair[1];
  for (var y = 0; y < 10; y++) {
    for (var x = 0; x < 5; x++) {
      h = (h * 73 + 41) % 100003;
      if (h % 3 === 0) { c.fillRect(x * 2, y * 2, 2, 2); c.fillRect(18 - x * 2, y * 2, 2, 2); }
    }
  }
  var note = ART.sprites.a_music;
  c.drawImage(ART.toCanvas(ART.norm(note.rows, note.w), true), 3, 5);
  return cv;
};

PHONE.drawNow = function (app) {
  var make = PHONE.make;
  var song = JUKE.current();
  var video = !!song && song.kind === "yt" && JUKE.broken !== song.id;
  var art = make("div", video ? "art" : "art cover");
  if (video) art.appendChild(make("span", "loading", "LOADING THE VIDEO..."));
  else art.appendChild(PHONE.cover(song ? song.name : "game music"));
  app.appendChild(art);

  var page = make("div", "scroll now");
  page.appendChild(make("div", "title", song ? song.name : "GAME MUSIC", !!song));
  var list = JUKE.playlist(JUKE.data.list);
  var from = !song ? "THE ORIGINAL TUNES" : (list ? list.name : (song.kind === "yt" ? "YOUTUBE" : "MUSIC FILE"));
  page.appendChild(make("div", "from", from, !!list));
  var bar = make("div", "bar");
  bar.appendChild(make("i"));
  page.appendChild(bar);
  var times = make("div", "times");
  times.appendChild(make("span", "at", "0:00", true));
  times.appendChild(make("span", "len", "--:--", true));
  page.appendChild(times);

  var row = make("div", "controls");
  var mix = PHONE.button(JUKE.data.shuffle ? "on" : "", "MIX", function () { JUKE.data.shuffle = !JUKE.data.shuffle; JUKE.save(); PHONE.draw(); });
  var loop = PHONE.button(JUKE.data.loop === "one" ? "on" : "", JUKE.data.loop === "one" ? "ONE" : "ALL", function () { JUKE.data.loop = JUKE.data.loop === "one" ? "all" : "one"; JUKE.save(); PHONE.draw(); });
  row.appendChild(mix);
  row.appendChild(PHONE.svgButton("", "prev", "Previous song", function () { JUKE.skip(-1); }));
  row.appendChild(PHONE.svgButton("play", song && !JUKE.paused && !JUKE.broken ? "pause" : "play", "Play or pause", function () {
    if (song) JUKE.toggle(); else if (JUKE.data.songs.length) JUKE.play(JUKE.data.songs[0].id); else PHONE.go("songs");
  }));
  row.appendChild(PHONE.svgButton("", "next", "Next song", function () { JUKE.skip(1); }));
  row.appendChild(loop);
  page.appendChild(row);

  var tell = function (text, cls) { page.appendChild(make("div", "note " + (cls || ""), text)); };
  if (JUKE.error) tell(JUKE.error);
  if (!SETTINGS.data.music) tell("MUSIC IS OFF IN SETTINGS.");
  if (!song) tell("ADD YOUR OWN SONGS IN THE SONGS TAB.", "dim");
  else if (song.kind === "yt" && !JUKE.bigScreen()) tell("YOUTUBE SONGS STOP WHEN YOU CLOSE THE PHONE.", "dim");
  else tell("THIS IS YOUR THEME SONG NOW. IT PLAYS IN FIGHTS TOO.", "dim");
  app.appendChild(page);
  if (video) JUKE.slot = art;
};

PHONE.count = function (l) { return l.ids.length === 1 ? "1 SONG" : l.ids.length + " SONGS"; };

// one line of the song list
PHONE.row = function (title, small, on, tap, raw) {
  var row = PHONE.make("div", "row" + (on ? " on" : ""));
  var main = PHONE.button("main", null, tap);
  main.appendChild(PHONE.make("b", null, title, raw));
  main.appendChild(PHONE.make("small", null, small));
  row.appendChild(main);
  return row;
};
PHONE.removeButton = function (key, title, act) {
  if (PHONE.sure === key) return PHONE.button("side red", "SURE?", function () { PHONE.sure = null; act(); PHONE.draw(); });
  return PHONE.svgButton("side", "cross", title, function () { PHONE.sure = key; PHONE.draw(); });
};
PHONE.showNote = function (page) {
  if (PHONE.note) page.appendChild(PHONE.make("div", "note " + (PHONE.note.good ? "good" : ""), PHONE.note.text));
};

// a small form: some boxes and an OK button
PHONE.makeForm = function (page, fields, okText, submit) {
  var make = PHONE.make;
  var form = make("form");
  var inputs = fields.map(function (f) {
    var i = make("input");
    i.type = "text";
    i.placeholder = LANG.tr(f);
    i.autocomplete = "off";
    i.spellcheck = false;
    form.appendChild(i);
    return i;
  });
  var row = make("div", "pair");
  var ok = make("button", "big", okText);
  ok.type = "submit";
  row.appendChild(ok);
  row.appendChild(PHONE.button("big plain", "CANCEL", function () { PHONE.form = PHONE.note = null; PHONE.draw(); }));
  form.appendChild(row);
  form.onsubmit = function (ev) {
    ev.preventDefault();
    submit(inputs.map(function (i) { return i.value; }), ok);
  };
  page.appendChild(form);
  setTimeout(function () { if (inputs[0].isConnected) inputs[0].focus(); }, 30);
};

PHONE.drawSongs = function (page) {
  var make = PHONE.make;
  if (PHONE.form === "song") {
    PHONE.makeForm(page, ["PASTE A SONG LINK", "NAME (IF YOU LIKE)"], "ADD", function (v, ok) {
      if (PHONE.busy) return;
      PHONE.busy = true;
      ok.textContent = LANG.tr("CHECKING...");
      JUKE.add(v[0], v[1], function (song, why) {
        PHONE.busy = false;
        if (!PHONE.el) return;
        if (!song) {
          SND.sfx("error");
          ok.textContent = LANG.tr("ADD");
          var n = page.querySelector(".note.live") || page.appendChild(make("div", "note live"));
          n.textContent = LANG.tr(why);
          return;
        }
        SND.sfx("join");
        JUKE.play(song.id);
        PHONE.go("now");
      });
    });
    page.appendChild(make("div", "note dim", "YOUTUBE LINKS AND MUSIC FILE LINKS (MP3) WORK."));
    return;
  }
  var add = PHONE.button("big", "+ ADD A LINK", function () { PHONE.form = "song"; PHONE.note = null; PHONE.draw(); });
  page.appendChild(add);
  PHONE.showNote(page);
  page.appendChild(PHONE.row("GAME MUSIC", "THE ORIGINAL TUNES", !JUKE.data.now, function () { JUKE.useGame(); PHONE.go("now"); }));
  JUKE.data.songs.forEach(function (song) {
    var row = PHONE.row(song.name, song.kind === "yt" ? "YOUTUBE" : "MUSIC FILE", JUKE.data.now === song.id,
      function () { JUKE.play(song.id); PHONE.go("now"); }, true);
    row.appendChild(PHONE.svgButton("side", "plus", "Add to a playlist", function () { PHONE.pickId = song.id; PHONE.go("pick"); }));
    row.appendChild(PHONE.removeButton("song:" + song.id, "Delete song", function () { JUKE.remove(song.id); }));
    page.appendChild(row);
  });
  if (!JUKE.data.songs.length) page.appendChild(make("div", "note dim", "NO SONGS YET."));
};

PHONE.newListForm = function (page, after) {
  PHONE.makeForm(page, ["PLAYLIST NAME"], "OK", function (v) {
    var l = JUKE.newList(v[0]);
    SND.sfx("ok");
    after(l);
  });
};

PHONE.drawLists = function (page) {
  var make = PHONE.make;
  if (PHONE.form === "list") {
    PHONE.newListForm(page, function (l) { PHONE.listId = l.id; PHONE.go("list"); });
    return;
  }
  page.appendChild(PHONE.button("big", "+ NEW PLAYLIST", function () { PHONE.form = "list"; PHONE.draw(); }));
  JUKE.data.lists.forEach(function (l) {
    var row = PHONE.row(l.name, PHONE.count(l), JUKE.data.list === l.id,
      function () { PHONE.listId = l.id; PHONE.go("list"); }, true);
    if (l.ids.length) row.appendChild(PHONE.svgButton("side", "play", "Play this playlist", function () { JUKE.play(l.ids[0], l.id); PHONE.go("now"); }));
    page.appendChild(row);
  });
  if (!JUKE.data.lists.length) page.appendChild(make("div", "note dim", "NO PLAYLISTS YET."));
};

PHONE.drawList = function (page) {
  var make = PHONE.make;
  var l = JUKE.playlist(PHONE.listId);
  if (!l) return PHONE.go("lists");
  var pair = make("div", "pair");
  if (l.ids.length) pair.appendChild(PHONE.button("big", "PLAY ALL", function () { JUKE.play(l.ids[0], l.id); PHONE.go("now"); }));
  var key = "list:" + l.id;
  pair.appendChild(PHONE.button("big plain", PHONE.sure === key ? "SURE?" : "DELETE LIST", function () {
    if (PHONE.sure !== key) { PHONE.sure = key; PHONE.draw(); return; }
    JUKE.removeList(l.id);
    PHONE.go("lists");
  }));
  page.appendChild(pair);
  l.ids.map(JUKE.song).filter(Boolean).forEach(function (song) {
    var row = PHONE.row(song.name, song.kind === "yt" ? "YOUTUBE" : "MUSIC FILE", JUKE.data.now === song.id && JUKE.data.list === l.id,
      function () { JUKE.play(song.id, l.id); PHONE.go("now"); }, true);
    row.appendChild(PHONE.removeButton("in:" + song.id, "Take out of playlist", function () { JUKE.removeFromList(l.id, song.id); }));
    page.appendChild(row);
  });
  if (!l.ids.length) page.appendChild(make("div", "note dim", "EMPTY. IN THE SONGS TAB, PRESS + NEXT TO A SONG."));
};

PHONE.drawPick = function (page) {
  var make = PHONE.make;
  var song = JUKE.song(PHONE.pickId);
  if (!song) return PHONE.go("songs");
  var done = function (l) {
    JUKE.addToList(l.id, song.id);
    PHONE.go("songs");
    PHONE.note = { text: "ADDED TO THE PLAYLIST.", good: true };
    PHONE.draw();
  };
  page.appendChild(make("div", "note dim", "ADD TO WHICH PLAYLIST?"));
  page.appendChild(make("div", "title", song.name, true));
  if (PHONE.form === "list") return PHONE.newListForm(page, done);
  JUKE.data.lists.forEach(function (l) {
    page.appendChild(PHONE.row(l.name, PHONE.count(l), l.ids.indexOf(song.id) !== -1, function () { done(l); }, true));
  });
  page.appendChild(PHONE.button("big", "+ NEW PLAYLIST", function () { PHONE.form = "list"; PHONE.draw(); }));
};

/* ---------------- how it looks ---------------- */
PHONE.styles = function () {
  if (document.getElementById("phoneCss")) return;
  var css = document.createElement("style");
  css.id = "phoneCss";
  var font = LANG.th ? LANG.FONT : '"Press Start 2P", "Chakra Petch", monospace';
  css.textContent = [
    "#phoneShade { position: fixed; inset: 0; z-index: 50; background: rgba(0,0,0,0.6); display: flex; align-items: center; justify-content: center; --a: 7px; --b: 8px; --c: 9px; }",
    "#phoneShade.th { --a: 12px; --b: 13px; --c: 14px; }",
    "#phoneShade * { box-sizing: border-box; font-family: " + font + "; }",
    "#phone { position: relative; display: flex; flex-direction: column; padding: 8px 12px 6px; background: #4a3426; border: 4px solid #1a1a24; border-radius: 22px; box-shadow: inset 0 0 0 3px #6b4f3a, 7px 7px 0 rgba(0,0,0,0.45); }",
    "#phone button { color: #fff; background: #3b3b6b; border: 0; border-radius: 0; cursor: pointer; padding: 0; font-size: var(--a); line-height: 1.5; touch-action: manipulation; }",
    "#phone button.on { background: #ffd866; color: #1a1a24; }",
    "#phone svg { width: 12px; height: 12px; fill: currentColor; display: block; margin: auto; }",
    "#phone .speaker { width: 66px; height: 7px; margin: 3px auto 9px; background: #c8a15a; border-radius: 4px; box-shadow: inset 0 2px 0 #6b4f3a; flex: none; }",
    "#phone .screen { flex: 1; min-height: 0; display: flex; flex-direction: column; background: #14142b; color: #fff; border: 3px solid #f4e9c8; }",
    "#phone .status { display: flex; justify-content: space-between; align-items: center; padding: 3px 7px; background: #2a2a52; color: #9ec5ff; font-size: var(--a); flex: none; }",
    "#phone .signal i { display: inline-block; width: 3px; background: #9ec5ff; margin-right: 1px; height: 4px; vertical-align: bottom; }",
    "#phone .signal i + i { height: 6px; } #phone .signal i + i + i { height: 8px; }",
    "#phone .signal b { display: inline-block; width: 12px; height: 7px; margin-left: 4px; background: #7be08a; border: 1px solid #fff; }",
    "#phone .app { flex: 1; min-height: 0; display: flex; flex-direction: column; }",
    "#phone .scroll { flex: 1; min-height: 0; overflow-y: auto; padding: 6px 7px; touch-action: pan-y; }",
    "#phone .apps { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px 4px; padding-top: 12px; }",
    "#phone button.icon { display: flex; flex-direction: column; align-items: center; gap: 6px; background: none; }",
    "#phone .tile { position: relative; width: 52px; height: 52px; display: flex; align-items: center; justify-content: center; border: 3px solid #f4e9c8; border-radius: 12px; }",
    "#phone .tile i.dot { position: absolute; top: -7px; right: -7px; width: 12px; height: 12px; border-radius: 50%; background: #e5262c; border: 2px solid #f4e9c8; }",
    "#phone .tile img { width: 34px; image-rendering: pixelated; }",
    "#phone button.icon:hover .tile { border-color: #ffd866; }",
    "#phone .mini { display: flex; align-items: center; gap: 4px; padding: 4px 6px; background: #23234a; flex: none; }",
    "#phone .head { display: flex; align-items: center; gap: 8px; padding: 4px 6px; color: #7be08a; font-size: var(--b); flex: none; white-space: nowrap; overflow: hidden; }",
    "#phone button.backkey { width: 22px; height: 20px; flex: none; }",
    "#phone .art { flex: none; height: 200px; margin: 0 2px; background: #000; display: flex; align-items: center; justify-content: center; color: #8f95b2; font-size: var(--a); text-align: center; }",
    "#phone .art canvas { width: 200px; height: 200px; image-rendering: pixelated; }",
    "#phone .title { font-size: var(--c); color: #ffd866; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; line-height: 1.6; }",
    "#phone .from { font-size: var(--a); color: #8f95b2; margin-top: 3px; white-space: nowrap; overflow: hidden; }",
    "#phone .bar { height: 6px; background: #3b3b6b; margin-top: 8px; }",
    "#phone .bar i { display: block; height: 100%; width: 0; background: #ffd866; }",
    "#phone .times { display: flex; justify-content: space-between; font-size: var(--a); color: #8f95b2; margin-top: 4px; }",
    "#phone .controls { display: flex; justify-content: center; align-items: center; gap: 6px; margin-top: 7px; }",
    "#phone .controls button { min-width: 34px; height: 30px; }",
    "#phone .controls button.play { width: 40px; height: 40px; background: #7be08a; color: #1a1a24; }",
    "#phone .note { font-size: var(--a); line-height: 1.8; color: #ff9b9b; margin: 7px 0; }",
    "#phone .note.good { color: #7be08a; } #phone .note.dim { color: #8f95b2; }",
    "#phone .row { display: flex; align-items: center; margin-bottom: 4px; background: #1b1b3a; border: 2px solid #3b3b6b; }",
    "#phone .row.on { border-color: #ffd866; }",
    "#phone button.main { flex: 1; min-width: 0; text-align: left; background: none; padding: 6px; }",
    "#phone .main b { display: block; font-weight: normal; font-size: var(--b); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }",
    "#phone .main small { display: block; font-size: var(--a); color: #8f95b2; margin-top: 3px; }",
    "#phone button.side { flex: none; width: 28px; height: 28px; margin-right: 3px; }",
    "#phone button.side.red { width: auto; padding: 0 4px; background: #a23a37; }",
    "#phone button.big, #phone .big { width: 100%; min-height: 30px; margin-bottom: 6px; background: #ffd866; color: #1a1a24; font-size: var(--b); border: 0; cursor: pointer; }",
    "#phone button.big.plain { background: #3b3b6b; color: #fff; }",
    "#phone .pair { display: flex; gap: 5px; }",
    "#phone input { width: 100%; margin-bottom: 6px; padding: 7px; font-family: system-ui, sans-serif; font-size: 16px; color: #1a1a24; background: #fff; border: 2px solid #9ec5ff; -webkit-user-select: text; user-select: text; -webkit-touch-callout: default; }",
    "#phone .tabs { display: flex; gap: 2px; background: #1a1a24; border-top: 2px solid #3b3b6b; flex: none; }",
    "#phone .tabs button { flex: 1; min-height: 28px; }",
    "#phone button.homekey { align-self: center; flex: none; width: 40px; height: 38px; margin-top: 5px; background: none; }",
    "#phone .homekey svg { width: 34px; height: 34px; fill: #ffd866; stroke: #1a1a24; stroke-width: 1.5; }",
    "#phone button.shut { position: absolute; right: -14px; top: -10px; width: 30px; height: 30px; background: #a23a37; border: 3px solid #f4e9c8; }",
    "#phone.short { padding: 5px 9px 3px; }",
    "#phone.short .speaker { height: 4px; margin: 1px auto 4px; }",
    "#phone.short .status { padding: 1px 6px; }",
    "#phone.short .head { display: none; }",
    "#phone.short button.homekey { height: 26px; margin-top: 2px; }",
    "#phone.short .homekey svg { width: 24px; height: 24px; }",
    "#phone.short .tabs button { min-height: 22px; }",
    "#phone.short .scroll.now { padding: 3px 6px; }",
    "#phone.short .now .from, #phone.short .now .times, #phone.short .now .bar { display: none; }",
    "#phone.short .controls { margin-top: 2px; }",
    "#phone.short .art.cover { height: 136px; background: none; }",
    "#phone.short .art.cover canvas { width: 136px; height: 136px; }",
    "#phone.short .art:not(.cover) + .scroll.now .title { display: none; }",
    "#phone.short .controls button, #phone.short .controls button.play { height: 26px; }",
    "#phone.short .apps { gap: 8px 4px; padding-top: 4px; }",
    "#phone.short .tile { width: 42px; height: 42px; }"
  ].join("\n");
  document.head.appendChild(css);
};
