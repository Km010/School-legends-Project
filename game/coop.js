// coop.js - online co-op for up to 5 players, each on their own device (version 2). See net.js for the wire.
//
//   This file is the RULES of co-op: who is in the room, the messages, the shared fight. It draws nothing itself:
//     coop-ui.js  the lobby (scene "Coop")      coop-hud.js  everything on top of the game (scene "CoopHud")
//   Both only talk to this file through COOP.api and COOP.listen (below).
//
//   Lobby    : title menu > CO-OP ONLINE. One player HOSTS (gets a room code or an invite link), up to 4 JOIN. Everyone picks a
//              friend (each friend once), a name, and presses READY. The host sets the difficulty and the turn timer and
//              presses START when everybody is ready.
//   World    : everybody starts on the campus with a fresh game of their own (nothing from a saved game is used, and nothing
//              is saved while a room is open). You see the other players walk about, with their names, and can send emotes.
//   Fights   : only the HOST walks into a fight (the guests are pulled in). All screens run the same fight from the same
//              random seed, and every player only chooses for their OWN friend: the choice (walk here, use this skill on that
//              square, wait) is sent to everybody and played on every screen. If a screen ever ends up different, a warning shows.
//              With the turn timer on, a turn that takes too long ends by itself.
//   Leaving  : a guest who drops keeps the seat for 90 seconds (their friend's turns are skipped) and gets back in with the same
//              room code. If the host leaves, the room closes.
// Single player is untouched: everything here only works while COOP.on is true.
//              An aimed shot (Duke's Ping Pong, Manggon's BB gun) sends its direction and power too.
// Not online yet (kept out so that every screen stays the same): the bag in a fight, running away.

const COOP = {
  on: false,            // in a room whose game has started
  link: null,           // the wire (net.js)
  role: null,           // "host" or "guest"
  me: 0,                // my slot (0 = the host)
  code: "",             // the room code
  players: [],          // [{ slot, name, hero, ready, ping, away, peer }]   (peer is only known to the host)
  settings: { diff: "normal", timer: 0 },     // set by the host in the lobby; timer = seconds a turn may take (0 = no limit)
  rng: null,            // set during a fight: the shared random numbers
  inBattle: false,
  scene: null,          // the title scene that opened the lobby
  ghosts: {},           // the other players, as drawn in the current map scene
  ghostScene: null,
  peers: {},            // slot -> { w, x, y, tx, ty, t }
  forfeit: {},          // friend id -> true when their player is gone
  inq: [],              // actions that arrived and wait for their turn
  waitHero: null,       // the friend whose action this screen is waiting for
  userCall: false,
  turnNo: 0,
  turn: null,           // the turn that is running: { hero, slot, n, ends, done, termSeen } (only while the timer is on)
  stats: {},            // slot -> { dmg, taken } for the fight that is running
  sums: {},
  rngCount: 0,
  listeners: [],
  api: {},

  HEROES: ["pk", "peach", "auto", "meily", "duke", "first", "keano", "khaohom", "manggon"],
  COLORS: [0xffd866, 0x6ec1ff, 0x7be08a, 0xff9bd5, 0xffa05a],            // one colour per seat
  CSS: ["#ffd866", "#6ec1ff", "#7be08a", "#ff9bd5", "#ffa05a"],
  EMOTES: ["HI!", "GG", "!", "?", "<3"],
  DIFFS: ["easy", "normal", "hard", "impossible"],
  TIMERS: [0, 30, 60],
  AWAY_MS: 90000        // how long a dropped guest keeps the seat
};

// listen(fn) gets fn(eventName, data) for: "lobby" (players / settings / code changed), "error" (text; the room is closed),
// "started", "away" {player}, "back" {player}, "gone" {player}, "emote" {slot, e}, "toast" {text, bad}, "turn" (turn changed),
// "result" {win, rows, mvp}.  It returns a function that stops listening.
COOP.listen = function (fn) {
  COOP.listeners.push(fn);
  return function () { var i = COOP.listeners.indexOf(fn); if (i >= 0) COOP.listeners.splice(i, 1); };
};
COOP.emit = function (name, data) {
  COOP.listeners.slice().forEach(function (f) { try { f(name, data || {}); } catch (e) { if (window.console) console.warn("coop listener", e); } });
};

(function () {
  var T = function (s) { return typeof LANG !== "undefined" ? LANG.tr(s) : s; };
  var safe = function (fn) { try { return fn(); } catch (e) { if (window.console) console.warn("coop", e); } };
  var HEROES = COOP.HEROES;
  var goOrig = null;
  var timers = { ping: null, tick: null, away: {} };

  // a small fast random generator (the same seed gives the same numbers on every screen)
  function mulberry(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      COOP.rngCount++;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function playerBySlot(slot) { return COOP.players.find(function (p) { return p.slot === slot; }); }
  function playerOfHero(id) { return COOP.players.find(function (p) { return p.hero === id; }); }
  function heroName(id) { return D.heroes[id] ? D.heroes[id].name : id; }
  function cleanName(n, slot) { return String(n || "").replace(/[^A-Za-z0-9฀-๿ _.\-]/g, "").trim().slice(0, 12) || ("PLAYER" + (slot ? " " + (slot + 1) : "")); }
  function cleanSettings(s) {
    s = s || {};
    return { diff: COOP.DIFFS.indexOf(s.diff) >= 0 ? s.diff : "normal", timer: COOP.TIMERS.indexOf(+s.timer) >= 0 ? +s.timer : 0 };
  }
  function publicList() {
    return COOP.players.map(function (p) { return { slot: p.slot, name: p.name, hero: p.hero, ready: !!p.ready, ping: p.ping == null ? null : p.ping, away: !!p.away }; });
  }
  function toast(text, bad) {
    if (COOP.listeners.length) { COOP.emit("toast", { text: text, bad: !!bad }); return; }
    var d = document.createElement("div");                       // nobody is drawing toasts: a plain one
    d.textContent = text;
    d.style.cssText = "position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:9500;padding:8px 14px;border:2px solid " +
      (bad ? "#ff6a6a" : "#ffd866") + ";background:#22223a;color:#fff;font-family:" + (typeof LANG !== "undefined" ? LANG.FONT : "monospace") + ";font-size:14px;max-width:92vw;text-align:center";
    document.body.appendChild(d);
    setTimeout(function () { d.remove(); }, bad ? 6000 : 3000);
  }

  /* ================================================================ messages */
  // everything a guest sends goes to the host; the host passes it on to the others
  function sendUp(msg) { if (COOP.role === "guest" && COOP.link) COOP.link.send(msg); }
  function sendAll(msg) { if (COOP.role === "host" && COOP.link) COOP.link.all(msg); else sendUp(msg); }
  function relay(except, msg) {
    COOP.players.forEach(function (p) { if (p.peer && p.peer !== except) COOP.link.send(p.peer, msg); });
  }
  function freeHero(want, me) {
    var taken = {};
    COOP.players.forEach(function (p) { if (p !== me && p.hero) taken[p.hero] = true; });
    if (want && HEROES.indexOf(want) >= 0 && !taken[want]) return want;
    return HEROES.filter(function (h) { return !taken[h]; })[0];
  }
  function lobbyBroadcast() {
    COOP.link.all({ k: "lobby", players: publicList(), settings: COOP.settings, code: COOP.code });
    COOP.emit("lobby");
  }
  function newToken() { return Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6); }

  function hostGot(peer, msg) {
    var p = COOP.players.find(function (x) { return x.peer === peer; });
    if (msg.k === "hello") return hostHello(peer, p, msg);
    if (!p) return;
    if (msg.k === "pick") {
      if (COOP.on) return;
      p.hero = freeHero(msg.hero, p); p.ready = false;
      lobbyBroadcast();
    } else if (msg.k === "ready") {
      if (COOP.on || !p.hero) return;
      p.ready = !!msg.v;
      lobbyBroadcast();
    } else if (msg.k === "swap") {                                        // a guest wants another friend, in the middle of the game
      if (COOP.on) doSwap(p.slot, msg.hero);
    } else if (msg.k === "pog") {
      var rtt = Math.max(1, Math.round(performance.now() - msg.t));
      p.ping = p.ping == null ? rtt : Math.round(p.ping * 0.6 + rtt * 0.4);
    } else if (msg.k === "ap" || msg.k === "as") {                        // a guest's position / skill in the real-time fight
      msg.s = p.slot;
      if (COOP.arena && COOP.arena.hostMsg) safe(function () { COOP.arena.hostMsg(msg); });
    } else if (msg.k === "pos" || msg.k === "act" || msg.k === "sum" || msg.k === "emo" || msg.k === "mini") {
      msg.s = p.slot;
      if (msg.k === "mini") { if (p.hero === msg.h) miniSettle(msg.n, msg.v); return; }        // the host tells everybody (miniSettle)
      if (msg.k === "act" && msg.a && (msg.a.t === "skill" || msg.a.t === "wait") && COOP.turn && COOP.turn.n === msg.n) COOP.turn.termSeen = true;
      if (msg.k === "emo" && !(msg.e >= 0 && msg.e < COOP.EMOTES.length)) return;
      if (msg.k !== "sum") relay(peer, msg);
      handle(msg);
    }
  }

  // a guest says hello: a new player, or a dropped one coming back
  function hostHello(peer, p, msg) {
    var back = msg.token && COOP.players.find(function (x) { return x.token === msg.token && x.token !== "host" && (x.away || x.peer !== peer); });   // (a reload comes back before the host noticed the old link is dead)
    if (back) {
      clearTimeout(timers.away[back.slot]);
      back.peer = peer; back.away = false; back.ping = null;
      if (!COOP.inBattle) delete COOP.forfeit[back.hero];             // a fight that is running cannot take them in: their friend sits it out
      COOP.link.send(peer, { k: "welcome", slot: back.slot });
      COOP.link.send(peer, { k: "resume", players: publicList(), settings: COOP.settings, code: COOP.code, you: back.slot });
      COOP.link.all({ k: "back", slot: back.slot });
      COOP.emit("back", { player: back });
      toast(back.name + " " + T("IS BACK."));
      return;
    }
    if (p) return;                                                    // a second hello: ignore
    if (COOP.on) { COOP.link.send(peer, { k: "late" }); setTimeout(function () { COOP.link.drop(peer); }, 200); return; }
    if (COOP.players.length >= NET.MAX) { COOP.link.send(peer, { k: "full" }); setTimeout(function () { COOP.link.drop(peer); }, 200); return; }
    var used = {};
    COOP.players.forEach(function (x) { used[x.slot] = true; });
    var slot = 1; while (used[slot]) slot++;
    var name = cleanName(msg.name, slot);
    if (COOP.players.some(function (x) { return x.name.toLowerCase() === name.toLowerCase(); })) name = name.slice(0, 10) + " " + (slot + 1);
    p = { slot: slot, name: name, hero: null, ready: false, ping: null, away: false, peer: peer, token: String(msg.token || newToken()).slice(0, 24) };
    p.hero = freeHero(msg.hero, p);
    COOP.players.push(p);
    COOP.link.send(peer, { k: "welcome", slot: p.slot });
    lobbyBroadcast();
  }

  function guestGot(msg) {
    if (msg.k === "welcome") COOP.me = msg.slot;
    else if (msg.k === "lobby") { COOP.players = msg.players; COOP.settings = cleanSettings(msg.settings); COOP.code = msg.code || COOP.code; COOP.emit("lobby"); }
    else if (msg.k === "pings") { (msg.v || []).forEach(function (q) { var p = playerBySlot(q.slot); if (p) p.ping = q.ping; }); COOP.emit("lobby"); }
    else if (msg.k === "png") sendUp({ k: "pog", t: msg.t });
    else if (msg.k === "swapped") applySwap(msg.slot, msg.hero);
    else if (msg.k === "diff") applyDiff(msg.diff);
    else if (msg.k === "no") toast(T(String(msg.why)), true);
    else if (msg.k === "full") roomFail(T("THE ROOM IS FULL."));
    else if (msg.k === "late") roomFail(T("THE GAME HAS ALREADY STARTED."));
    else if (msg.k === "kicked") roomFail(T("THE HOST REMOVED YOU FROM THE ROOM."));
    else if (msg.k === "resume") resumed(msg);
    else if (msg.k === "closed") {
      if (COOP.on) { COOP.reconnecting = false; toast(T("THE HOST LEFT. THE ROOM IS CLOSED."), true); setTimeout(function () { toTitle(); }, 1800); }
      else roomFail(T("THE HOST LEFT. THE ROOM IS CLOSED."));
    }
    else handle(msg);
  }

  // messages every screen understands (the host calls this for its own and for what it relays)
  function handle(msg) {
    if (msg.k === "start") begin(msg);
    else if (msg.k === "pos") peerPos(msg);
    else if (msg.k === "bstart") safe(function () { enterBattle(activeScene(), msg); });
    else if (msg.k === "astart") safe(function () { enterArena(activeScene(), msg); });
    else if (msg.k === "asn") { if (COOP.arena) safe(function () { COOP.arena.guestMsg(msg); }); }
    else if (msg.k === "act") { COOP.inq.push(msg); safe(drain); }
    else if (msg.k === "minir") safe(function () { miniGot(msg.n, msg.v); });
    else if (msg.k === "tout") safe(function () { onTout(msg); });
    else if (msg.k === "gone") gone(msg.slot);
    else if (msg.k === "away") { var a = playerBySlot(msg.slot); if (a) { markAway(a); } }
    else if (msg.k === "back") { var b = playerBySlot(msg.slot); if (b && b.slot !== COOP.me) { b.away = false; if (!COOP.inBattle) delete COOP.forfeit[b.hero]; COOP.emit("back", { player: b }); toast(b.name + " " + T("IS BACK.")); } }
    else if (msg.k === "emo") COOP.emit("emote", { slot: msg.s, e: msg.e });
    else if (msg.k === "sum") safe(function () { sumGot(msg); });
    else if (msg.k === "desync") toast(T("OUT OF SYNC! LEAVE THE ROOM AND JOIN AGAIN."), true);
  }

  function markAway(p) {
    p.away = true;
    if (p.hero) COOP.forfeit[p.hero] = true;
    delete COOP.peers[p.slot];
    COOP.emit("away", { player: p });
    toast(p.name + " " + T("LOST THE CONNECTION."), true);
    COOP.emit("lobby");
    safe(drain);
  }
  function gone(slot) {
    var p = playerBySlot(slot);
    if (!p) return;
    COOP.players = COOP.players.filter(function (x) { return x !== p; });
    delete COOP.peers[slot];
    if (p.hero) COOP.forfeit[p.hero] = true;
    COOP.emit("gone", { player: p });
    COOP.emit("lobby");
    toast(p.name + " " + T("LEFT THE GAME."));
    safe(drain);
  }

  /* ================================================================ the room (called by the lobby and the HUD) */
  var api = COOP.api;

  api.defaultName = function () { var n = ""; try { n = localStorage.getItem("slg.coopname") || ""; } catch (e) { } return n.slice(0, 12); };
  api.saveName = function (n) { try { localStorage.setItem("slg.coopname", cleanName(n)); } catch (e) { } };
  api.me = function () { return playerBySlot(COOP.me); };
  api.isHost = function () { return COOP.role === "host"; };
  api.invite = function () {
    if (!COOP.code) return "";
    return location.origin + location.pathname + "?room=" + COOP.code + (NET.mode === "local" ? "&net=local" : "");
  };

  // open a room. done(err) - err is a text when it did not work
  api.host = function (name, done) {
    leave();
    api.saveName(name);
    var link = NET.host(function (err) {
      if (err) { leave(); done(T("COULD NOT OPEN A ROOM.") + " " + err); return; }
      COOP.code = link.code;
      COOP.me = 0;
      COOP.players = [{ slot: 0, name: cleanName(name), hero: freeHero("pk", null), ready: true, ping: 0, away: false, peer: null, token: "host" }];
      COOP.settings = cleanSettings(COOP.settings);
      startPings();
      COOP.emit("lobby");
      done(null);
    });
    link.onjoin = function () { };                                    // a seat is only made when the guest says hello
    link.onmsg = hostGot;
    link.onleave = function (peer) {
      var p = COOP.players.find(function (x) { return x.peer === peer; });
      if (!p) return;
      p.peer = null;
      if (COOP.on) {                                                  // the seat is kept for a while
        COOP.link.all({ k: "away", slot: p.slot });
        markAway(p);
        timers.away[p.slot] = setTimeout(function () {
          if (!p.away) return;
          COOP.players = COOP.players.filter(function (x) { return x !== p; });
          COOP.link.all({ k: "gone", slot: p.slot });
          gone2(p);
        }, COOP.AWAY_MS);
      } else {
        COOP.players = COOP.players.filter(function (x) { return x !== p; });
        lobbyBroadcast();
      }
    };
    link.onerror = function (t) { roomFail(T("CONNECTION PROBLEM.") + " " + t); };
    COOP.link = link; COOP.role = "host";
  };
  // the host's own bookkeeping when a guest is gone for good (the others get "gone")
  function gone2(p) {
    delete COOP.peers[p.slot];
    if (p.hero) COOP.forfeit[p.hero] = true;
    COOP.emit("gone", { player: p });
    COOP.emit("lobby");
    toast(p.name + " " + T("LEFT THE GAME."));
    safe(drain);
  }

  // join a room with its code. done(err) when connected (or not)
  api.join = function (code, name, done) {
    code = NET.clean(code);
    if (!code) { done(T("TYPE THE ROOM CODE.")); return; }
    leave();
    api.saveName(name);
    COOP.code = code;
    var tk = ""; try { tk = sessionStorage.getItem("slg.coop." + code) || ""; if (!tk) { tk = newToken(); sessionStorage.setItem("slg.coop." + code, tk); } } catch (e) { tk = newToken(); }
    COOP.joinInfo = { name: cleanName(name), hero: "pk", token: tk };       // the same token after a reload gets the seat back
    connectGuest(code, false, done);
  };
  function connectGuest(code, again, done) {
    var info = COOP.joinInfo;
    var link = NET.join(code, function (err) {
      if (err) { if (again) { done(err); } else { leave(); done(err); } return; }
      COOP.role = "guest";
      if (!again) COOP.players = [];
      link.send({ k: "hello", name: info.name, hero: info.hero, token: info.token });
      startPings();
      done(null);
    });
    link.onmsg = guestGot;
    link.onclose = function () {
      if (COOP.link !== link) return;
      if (COOP.on) return reconnect();
      roomFail(T("THE HOST LEFT. THE ROOM IS CLOSED."));
    };
    COOP.link = link; COOP.role = "guest";
  }
  // my connection dropped in the middle of a game: try to get the seat back
  function reconnect() {
    var tries = 0;
    toast(T("CONNECTION LOST. TRYING TO GET BACK..."), true);
    COOP.reconnecting = true;
    (function again() {
      if (!COOP.reconnecting) return;
      if (tries++ >= 8) { COOP.reconnecting = false; toast(T("THE HOST LEFT. THE ROOM IS CLOSED."), true); setTimeout(function () { toTitle(); }, 1800); return; }
      connectGuest(COOP.code, true, function (err) {
        if (!err) { COOP.reconnecting = false; return; }
        setTimeout(again, 2500);
      });
    })();
  }
  function resumed(msg) {                                             // the host let me back in
    COOP.players = msg.players; COOP.settings = cleanSettings(msg.settings); COOP.code = msg.code || COOP.code; COOP.me = msg.you;
    COOP.reconnecting = false;
    var me = playerBySlot(COOP.me);
    if (me) me.away = false;
    if (!COOP.on) begin({ players: msg.players, diff: COOP.settings.diff, timer: COOP.settings.timer, resumed: true });
    else { applyDiff(COOP.settings.diff); if (me) wear(me.hero); resync(); COOP.emit("lobby"); }
  }

  api.pick = function (hero) {
    if (COOP.on) return;
    var mine = playerBySlot(COOP.me);
    if (COOP.role === "host") { if (mine) { mine.hero = freeHero(hero, mine); mine.ready = true; lobbyBroadcast(); } }
    else { if (COOP.joinInfo) COOP.joinInfo.hero = hero; sendUp({ k: "pick", hero: hero }); }
  };
  api.setReady = function (v) {
    if (COOP.on || COOP.role !== "guest") return;
    sendUp({ k: "ready", v: !!v });
  };
  api.kick = function (slot) {
    if (COOP.role !== "host" || COOP.on) return;
    var p = playerBySlot(slot);
    if (!p || !p.peer) return;
    COOP.link.send(p.peer, { k: "kicked" });
    var peer = p.peer;
    COOP.players = COOP.players.filter(function (x) { return x !== p; });
    p.peer = null;
    setTimeout(function () { COOP.link.drop(peer); }, 200);
    lobbyBroadcast();
  };
  api.setSettings = function (patch) {
    if (COOP.role !== "host" || COOP.on) return;
    COOP.settings = cleanSettings(Object.assign({}, COOP.settings, patch));
    lobbyBroadcast();
  };
  // can the host start? { ok, why }
  api.canStart = function () {
    if (COOP.role !== "host" || COOP.on) return { ok: false, why: "" };
    if (COOP.players.some(function (p) { return !p.hero; })) return { ok: false, why: T("EVERYONE MUST PICK A FRIEND.") };
    if (COOP.players.some(function (p) { return !p.ready; })) return { ok: false, why: T("WAITING FOR EVERYONE TO BE READY...") };
    return { ok: true, why: "" };
  };
  api.start = function () {
    var c = api.canStart();
    if (!c.ok) return c.why;
    var msg = { k: "start", players: publicList(), diff: COOP.settings.diff, timer: COOP.settings.timer };
    COOP.link.all(msg);
    begin(msg);
    return "";
  };
  api.leave = function () { leave(); COOP.emit("lobby"); };
  // leave a room whose game is running, back to the title
  api.quit = function () { toTitle(); };
  api.emote = function (e) {
    if (!COOP.on || !(e >= 0 && e < COOP.EMOTES.length)) return;
    var now = Date.now();
    if (now - (COOP.lastEmote || 0) < 700) return;
    COOP.lastEmote = now;
    sendAll({ k: "emo", s: COOP.me, e: e });
    COOP.emit("emote", { slot: COOP.me, e: e });
  };

  /* ---- another friend, or another difficulty, without leaving the room ---- */
  var swapAt = {};
  api.swap = function (hero) {
    if (!COOP.on) return;
    if (COOP.role === "host") doSwap(COOP.me, hero); else sendUp({ k: "swap", hero: hero });
  };
  api.setDifficulty = function (diff) {                  // the host only
    if (!COOP.on || COOP.role !== "host" || COOP.DIFFS.indexOf(diff) < 0 || diff === COOP.settings.diff) return;
    COOP.link.all({ k: "diff", diff: diff });
    applyDiff(diff);
  };
  function doSwap(slot, hero) {                          // the host decides
    var p = playerBySlot(slot);
    if (!p || HEROES.indexOf(hero) < 0 || p.hero === hero) return;
    var why = "";
    if (COOP.players.some(function (x) { return x !== p && x.hero === hero; })) why = "SOMEBODY ELSE IS PLAYING THAT FRIEND.";
    else if (COOP.inBattle && !COOP.arena) why = "NOT IN THE MIDDLE OF THIS FIGHT.";
    else if (COOP.arena && !COOP.arena.ended && COOP.arena.onBossSide(hero)) why = "THAT FRIEND IS FIGHTING FOR THE TEACHER!";
    else if (Date.now() - (swapAt[slot] || 0) < 3000) why = "WAIT A MOMENT BEFORE CHANGING AGAIN.";
    if (why) {
      if (slot === COOP.me) toast(T(why), true); else if (p.peer) COOP.link.send(p.peer, { k: "no", why: why });
      return;
    }
    swapAt[slot] = Date.now();
    COOP.link.all({ k: "swapped", slot: slot, hero: hero });
    applySwap(slot, hero);
  }
  function applySwap(slot, hero) {                       // every screen
    var p = playerBySlot(slot);
    if (!p || HEROES.indexOf(hero) < 0) return;
    delete COOP.forfeit[p.hero];
    p.hero = hero;
    if (COOP.arena) safe(function () { COOP.arena.swapHero(slot, hero); });
    if (slot === COOP.me) wear(hero); else resync();
    COOP.emit("lobby");
  }
  // somebody else changed friend: put the right people back to standing around the map
  function resync() {
    var s = activeScene();
    if (s && s.player && s.homes && s.syncGang && s.sys.isActive()) safe(function () { s.syncGang(); unstick(s); });
  }
  // a friend who came back to their spot must not trap whoever is standing there
  function unstick(s) {
    var p = s.player, b = s.cfg.bounds;
    if (!s.blocked(p.x, p.y)) return;
    for (var r = 6; r <= 180; r += 6) for (var i = 0; i < 16; i++) {
      var x = p.x + Math.cos(i * Math.PI / 8) * r, y = p.y + Math.sin(i * Math.PI / 8) * r;
      if (x >= b.x1 && x <= b.x2 && y >= b.y1 && y <= b.y2 && !s.blocked(x, y)) { p.x = x; p.y = y; return; }
    }
  }
  // I am this friend now: in my save-less game of the room, and on the map I am on
  function wear(hero) {
    var reg = game.registry, old = reg.get("leader");
    if (old === hero) return;
    var rec = (reg.get("recruited") || [old]).filter(function (id) { return id !== hero; }).map(function (id) { return id === old ? hero : id; });
    if (rec.indexOf(hero) < 0) rec.unshift(hero);
    reg.set("leader", hero);
    reg.set("recruited", rec);
    var s = activeScene();
    if (s && s.player && s.dress && s.syncGang && s.sys.isActive()) safe(function () {
      s.dress(s.player, hero);
      s.syncGang();
      if (s.homes) unstick(s);
      if (s.refreshHud) s.refreshHud();
    });
    if (typeof VOICE !== "undefined") VOICE.say(hero, "join", "hello");
  }
  function applyDiff(diff) {
    if (COOP.DIFFS.indexOf(diff) < 0) return;
    var changed = SETTINGS.data.difficulty !== diff;
    COOP.settings.diff = diff;
    SETTINGS.data.difficulty = diff;                     // for this room only (not saved)
    SETTINGS.look();
    if (!changed) return;
    if (COOP.arena) safe(function () { COOP.arena.setDiff(diff); });
    COOP.emit("lobby");
    toast(T("DIFFICULTY: " + diff.toUpperCase()));
  }

  // a room that could not be kept: tell whoever is looking
  function roomFail(text) { leave(); COOP.emit("error", { text: text }); }

  function leave() {
    COOP.reconnecting = false;
    var l = COOP.link;
    if (l && COOP.role === "host") safe(function () { l.all({ k: "closed" }); });     // the guests know at once that the room is over
    COOP.link = null; COOP.role = null; COOP.players = []; COOP.on = false; COOP.code = ""; COOP.me = 0; COOP.joinInfo = null; COOP.turn = null;
    stopPings();
    Object.keys(timers.away).forEach(function (k) { clearTimeout(timers.away[k]); });
    timers.away = {};
    if (l) safe(function () { l.close(); });
  }

  /* ---- ping ---- */
  function startPings() {
    stopPings();
    timers.ping = setInterval(function () {
      if (COOP.role !== "host" || !COOP.link) return;
      var t = performance.now();
      COOP.players.forEach(function (p) { if (p.peer) COOP.link.send(p.peer, { k: "png", t: t }); });
      COOP.link.all({ k: "pings", v: COOP.players.map(function (p) { return { slot: p.slot, ping: p.ping == null ? null : p.ping }; }) });
      COOP.emit("lobby");
    }, 2000);
  }
  function stopPings() { if (timers.ping) clearInterval(timers.ping); timers.ping = null; }

  /* ================================================================ the game starts */
  function activeScene() {
    return game.scene.getScenes(true).filter(function (s) { return ["Sides", "Shade", "Boot", "Coop", "CoopHud"].indexOf(s.scene.key) < 0; })[0];
  }

  function begin(msg) {
    var oldPeers = {};
    COOP.players.forEach(function (p) { oldPeers[p.slot] = p; });
    COOP.players = msg.players.map(function (p) {
      var o = oldPeers[p.slot] || {};
      return { slot: p.slot, name: p.name, hero: p.hero, ready: true, ping: p.ping == null ? null : p.ping, away: !!p.away, peer: o.peer, token: o.token };
    });
    var mine = playerBySlot(COOP.me);
    COOP.on = true; COOP.forfeit = {}; COOP.inq = []; COOP.peers = {}; COOP.sums = {}; COOP.turnNo = 0; COOP.turn = null; COOP.timedOut = {};
    COOP.players.forEach(function (p) { if (p.away && p.hero) COOP.forfeit[p.hero] = true; });
    COOP.settings = cleanSettings({ diff: msg.diff, timer: msg.timer });
    COOP.myDiff = SETTINGS.data.difficulty;
    SETTINGS.data.difficulty = COOP.settings.diff;                      // everybody plays the host's difficulty (not saved)
    var reg = game.registry;
    SAVE.fresh(reg, { leader: mine.hero, story: "junior" });
    reg.set("slot", null);                                              // nothing is saved while a room is open
    COOP.emit("started");
    var s = activeScene() || (game.scene.isActive("Coop") ? game.scene.getScene("Coop") : null);     // the lobby is a scene of its own
    if (!game.scene.getScene("CoopHud") && typeof CoopHud !== "undefined") game.scene.add("CoopHud", CoopHud);
    if (game.scene.getScene("CoopHud") && !game.scene.isActive("CoopHud")) game.scene.start("CoopHud");
    goOrig(s, "Campus", { spawn: "building2" });
  }

  function toTitle() {
    var wasOn = COOP.on;
    leave();
    COOP.rng = null; COOP.inBattle = false; COOP.stats = {};
    if (wasOn && COOP.myDiff) { SETTINGS.data.difficulty = COOP.myDiff; SETTINGS.look(); }
    game.scene.getScenes(true).forEach(function (x) { if (["Sides", "Shade", "Boot"].indexOf(x.scene.key) < 0) game.scene.stop(x.scene.key); });
    game.scene.start("Title");
    COOP.emit("lobby");
  }

  /* ================================================================ seeing each other on the map */
  function whereOf(s) {
    return s.scene.key + ":" + (s.floor !== undefined ? s.floor : "") + ":" + (s.roomId !== undefined ? s.roomId : (s.room !== undefined && typeof s.room !== "object" ? s.room : ""));
  }
  function peerPos(m) {
    if (m.s === COOP.me) return;
    var p = COOP.peers[m.s] || (COOP.peers[m.s] = { x: m.x, y: m.y, tx: m.x, ty: m.y, w: m.w, vx: 0, vy: 0, t: 0, walk: 0 });
    if (p.w !== m.w) { p.x = m.x; p.y = m.y; }
    p.w = m.w; p.tx = m.x; p.ty = m.y; p.run = !!m.run; p.at = Date.now();
    if (String(m.w).indexOf("Campus:") === 0) { p.cx = m.x; p.cy = m.y; }      // for the campus mini map (also after they go indoors)
  }

  var lastSend = 0, lastX = -1, lastY = -1;
  function presence(time, delta) {
    if (!COOP.on || COOP.inBattle) return;
    var s = activeScene();
    if (!s || !s.player || !s.makeActor || !s.cfg) { clearGhosts(); return; }
    var w = whereOf(s), now = Date.now();
    COOP.where = w;
    // tell the others where I am
    var moved = Math.abs(s.player.x - lastX) + Math.abs(s.player.y - lastY) > 0.5;
    if (now - lastSend > (moved ? 80 : 600)) {
      lastSend = now; lastX = s.player.x; lastY = s.player.y;
      var m = { k: "pos", s: COOP.me, w: w, x: Math.round(s.player.x * 10) / 10, y: Math.round(s.player.y * 10) / 10, run: !!s.running };
      if (COOP.role === "host") COOP.link.all(m); else sendUp(m);
    }
    // draw the others
    if (COOP.ghostScene !== s) { COOP.ghostScene = s; COOP.ghosts = {}; }
    var dt = Math.min(100, delta || 16);
    COOP.players.forEach(function (pl) {
      if (pl.slot === COOP.me) return;
      var p = COOP.peers[pl.slot], g = COOP.ghosts[pl.slot];
      var here = p && !pl.away && p.w === w && now - (p.at || 0) < 4000;
      if (!here) { if (g) { setGhost(g, false); } return; }
      if (g && g.hero !== pl.hero) {                             // they changed friend: draw them again
        if (g.img.active) { g.img.destroy(); g.shadow.destroy(); if (g.tag) g.tag.destroy(); }
        g = null;
      }
      if (!g || !g.img.active) {
        var a = s.makeActor(pl.hero, p.x, p.y, pl.name, s.cfg.scale);
        g = COOP.ghosts[pl.slot] = a;
        g.vx = 0; g.vy = 0; g.walk = 0; g.hero = pl.hero;
        if (g.tag && g.tag.setColor) g.tag.setColor(COOP.CSS[pl.slot % COOP.CSS.length]);   // the name in the player's colour
      }
      setGhost(g, true);
      var k = 1 - Math.pow(0.0005, dt / 1000);                   // glide towards where they are
      var ox = g.x, oy = g.y;
      g.x += (p.tx - g.x) * k; g.y += (p.ty - g.y) * k;
      var mx = g.x - ox, my = g.y - oy, mv = Math.abs(mx) + Math.abs(my) > 0.12;
      g.vx = g.vx * 0.6 + mx * 0.4; g.vy = g.vy * 0.6 + my * 0.4;
      if (mv) { g.walk += dt / 1000; g.still = 0; } else g.still = (g.still || 0) + dt;
      var bob = mv ? -Math.abs(Math.sin(g.walk * 12)) * (1 + s.cfg.scale) * (pl.hero === "auto" ? 2.4 : 1) : 0;
      picture(g, mv, p.run, bob, dt);
      g.img.setPosition(g.x, g.y + bob).setDepth(g.y + 0.4);
      g.shadow.setPosition(g.x, g.y - 1).setDepth(g.y - 1);
      if (g.tag) g.tag.setPosition(g.x, g.y + bob - g.lift);
    });
  }
  function setGhost(g, on) { [g.img, g.shadow, g.tag].forEach(function (o) { if (o && o.active) o.setVisible(on); }); }
  function clearGhosts() { COOP.ghosts = {}; COOP.ghostScene = null; }

  // which picture: the walking or standing pictures of that friend in the direction they go (frames.js), or the plain one
  function picture(g, mv, run, bob, dt) {
    var s = COOP.ghostScene;
    if (GFX.p.frames && FRAMES.ensure(s, g.hero)) {
      if (mv) g.fd = FRAMES.dir8(g.vx, g.vy);
      var fd = g.fd || { d: "d", flip: false };
      var name = mv ? FRAMES.name(s, g.hero, fd.d, run ? "run" : "walk", Math.floor(g.walk * 12 / Math.PI) % 4)
                    : FRAMES.name(s, g.hero, fd.d, "idle", ((g.still || 0) % 3400) > 3250 ? 2 : 0);
      if (name && g.img.texture.key !== name) g.img.setTexture(name);
      g.img.setFlipX(fd.flip);
    } else if (Math.abs(g.vx) > 0.05) g.img.setFlipX(g.vx < 0);
  }
  // where a player's picture is on the screen right now (for the HUD): { x, y } in the game's own pixels, or null
  COOP.screenPos = function (slot) {
    var g = COOP.ghosts[slot], s = COOP.ghostScene;
    if (slot === COOP.me) { var sc = activeScene(); g = sc && sc.player; s = sc; }
    if (!g || !s || !s.cameras) return null;
    var img = g.img || g;
    if (img.visible === false) return null;
    var cam = s.cameras.main;
    var wv = cam.worldView || { x: cam.scrollX, y: cam.scrollY };
    var ox = typeof WIDE !== "undefined" ? WIDE.ox : 0;
    return { x: cam.x + (g.x - wv.x) * cam.zoom - ox, y: cam.y + ((g.y - (g.lift || 30)) - wv.y) * cam.zoom };
  };

  /* ================================================================ fights */
  function enterBattle(scene, msg) {
    if (!scene || scene.scene.key === "Battle" || COOP.inBattle) return;
    COOP.inBattle = true; COOP.rngCount = 0; COOP.battleN = msg.n || msg.party.length;      // everybody uses the same number (the boss is scaled by it)
    COOP.rng = mulberry(msg.seed);
    COOP.battleParty = msg.party; COOP.inq = []; COOP.waitHero = null; COOP.turnNo = 0; COOP.sums = {}; COOP.turn = null; COOP.timedOut = {};
    minis = {}; miniNow = null;
    COOP.stats = {};
    COOP.forfeit = {};                                                  // everybody who is here plays again
    COOP.players.forEach(function (p) { if (p.away && p.hero) COOP.forfeit[p.hero] = true; });
    var reg = game.registry;
    COOP.saved = { recruited: reg.get("recruited"), equip: reg.get("equip"), drink: reg.get("drink") };
    reg.set("recruited", msg.party.slice());
    reg.set("equip", {}); reg.set("drink", null);
    clearGhosts();
    if (typeof PHONE !== "undefined" && PHONE.el) safe(function () { PHONE.close(); });      // a phone left open must not cover the fight
    goOrig(scene, "Battle", msg.data);
  }

  // the host starts the fight on every screen
  function hostBattle(scene, data) {
    var boss = (data && data.boss) || "nette";
    if (ARENA.bosses[boss] && BATTLE_STAGES[boss]) return hostArena(scene, boss);   // every boss is fought in real time (scene-arena.js)
    var party = COOP.players.map(function (p) { return p.hero; });
    var msg = { k: "bstart", data: JSON.parse(JSON.stringify(data || {})), party: party, seed: (Math.random() * 4294967296) >>> 0, n: COOP.players.filter(function (p) { return p.hero && !p.away; }).length };
    COOP.link.all(msg);
    enterBattle(scene, msg);
  }

  // a real-time boss fight: the host says go, everybody opens the arena
  function hostArena(scene, boss) {
    var msg = { k: "astart", boss: boss, players: COOP.players.map(function (p) { return { slot: p.slot, name: p.name, hero: p.hero, away: !!p.away }; }) };
    // Teacher Supinij's friends: only friends nobody in the room picked
    if (boss === "supinij") msg.rivals = pickRivals(COOP.players.map(function (p) { return p.hero; }), D.difficulty[SETTINGS.data.difficulty] || D.difficulty.normal);
    COOP.link.all(msg);
    enterArena(scene, msg);
  }
  function enterArena(scene, msg) {
    if (!scene || scene.scene.key === "Battle" || scene.scene.key === "Arena" || COOP.inBattle) return;
    COOP.inBattle = true; COOP.saved = null;
    clearGhosts();
    if (typeof PHONE !== "undefined" && PHONE.el) safe(function () { PHONE.close(); });
    goOrig(scene, "Arena", { players: msg.players, boss: msg.boss, rivals: msg.rivals });
  }

  function mineTurn(hero) { var p = playerOfHero(hero); return !!p && p.slot === COOP.me; }
  function battleScene() { return game.scene.getScenes(true).filter(function (x) { return x.scene.key === "Battle"; })[0]; }
  function stat(slot) { return COOP.stats[slot] || (COOP.stats[slot] = { dmg: 0, taken: 0 }); }

  // a friend's player is not here: the turn passes
  function skipTurn(s, h) {
    s.mode = "none"; s.actingHero = h;
    safe(function () { s.shout(h, T("OFFLINE"), "#c3cad4"); });
    s.time.delayedCall(s.dur(900), function () { s.endTurn(); s.nextTurn(); });
  }

  function hashOf(s) {
    var a = s.heroes.map(function (h) { return [h.id, h.hp, h.c, h.r, h.alive ? 1 : 0].join(","); });
    a.push("b" + (s.boss ? s.boss.hp + "," + s.boss.c + "," + s.boss.r : ""));
    (s.rivals || []).forEach(function (r) { a.push("r" + r.hp + "," + r.c + "," + r.r); });
    a.push("n" + COOP.rngCount);
    var str = a.join("|"), x = 5381;
    for (var i = 0; i < str.length; i++) x = ((x * 33) ^ str.charCodeAt(i)) >>> 0;
    return x;
  }
  function sumGot(m) {                                   // host: compare what each screen says about the same turn
    if (COOP.role !== "host") return;
    var e = COOP.sums[m.n] || (COOP.sums[m.n] = {});
    e[m.s] = m.v;
    var vals = Object.keys(e).map(function (k) { return e[k]; });
    if (vals.length > 1 && vals.some(function (v) { return v !== vals[0]; }) && !COOP.warned) {
      COOP.warned = true;
      COOP.link.all({ k: "desync" });
      handle({ k: "desync" });
    }
    delete COOP.sums[m.n - 6];
  }

  // play the action of a friend whose player is somebody else
  function drain() {
    if (!COOP.inBattle || !COOP.waitHero) return;
    var s = battleScene();
    if (!s) return;
    var hero = s.heroes.find(function (h) { return h.id === COOP.waitHero; });
    if (!hero) return;
    COOP.inq = COOP.inq.filter(function (m) { return m.n === undefined || m.n >= COOP.turnNo; });      // old turns are over
    var i = COOP.inq.findIndex(function (m) { return m.h === hero.id && (m.n === undefined || m.n === COOP.turnNo); });
    var a = null;
    if (i >= 0) { a = COOP.inq[i].a; COOP.inq.splice(i, 1); }
    else if (COOP.forfeit[hero.id]) a = { t: "wait" };
    else return;
    COOP.waitHero = null;
    s.time.delayedCall(260, function () { safe(function () { play(s, hero, a); }); });
  }

  function play(s, hero, a) {
    s.actingHero = hero;
    if (a.t === "move") {
      s.reach = s.reachFor(hero);
      s.cursor = { c: a.c, r: a.r };
      s.mode = "move";
      s.confirmMove();
    } else if (a.t === "skill") {
      var sk = hero.skills.find(function (x) { return x.id === a.id; });
      if (!sk) return desync(s);
      var t;
      if (sk.target === "aim") {
        var m = a.aim || {};
        if (![m.x, m.y, m.p].every(function (v) { return typeof v === "number" && Math.abs(v) <= 1; })) return desync(s);
        s.aimShot = { x: m.x, y: m.y, p: Math.max(0, m.p) };
      }
      if (sk.target === "self" || sk.target === "area" || sk.target === "aim") t = { c: hero.c, r: hero.r, who: hero };
      else t = s.candidates(hero, sk).find(function (x) { return x.c === a.c && x.r === a.r; });
      if (!t) return desync(s);
      s.mode = "none";
      s.useSkill(hero, sk, t);
    } else {
      s.endTurn();
      s.nextTurn();
    }
  }
  function desync(s) {
    toast(T("OUT OF SYNC! LEAVE THE ROOM AND JOIN AGAIN."), true);
  }

  function sendAct(h, a) {
    if (a && (a.t === "skill" || a.t === "wait") && COOP.turn && COOP.turn.hero === h) COOP.turn.done = true;
    sendAll({ k: "act", s: COOP.me, h: h, a: a, n: COOP.turnNo });
  }

  /* ---- exercises in the enemy's turn (battle-gym.js) ---- */
  // The player of the friend plays it. Only the HOST's word counts, so that every screen gets the same result even when
  // somebody drops out: the result goes to the host, and the host tells everybody. n = the number of the exercise in this fight.
  var minis = {}, miniNow = null;
  COOP.mini = {
    // this screen has come to exercise n: done(v) when the result is known. Returns true when it is ours to play.
    wait: function (n, hero, done) {
      if (minis[n] !== undefined) { done(minis[n]); return false; }
      miniNow = { n: n, hero: hero, done: done, at: Date.now() };
      return mineTurn(hero);
    },
    done: function (n, hero, v) {
      if (COOP.role === "host") miniSettle(n, v); else sendUp({ k: "mini", n: n, h: hero, v: v });
    }
  };
  function miniSettle(n, v) {
    if (COOP.role !== "host" || !COOP.inBattle || minis[n] !== undefined || !(n > 0 && n < 1e5)) return;
    v = typeof v === "number" && v >= 0 && v <= 1 ? Math.round(v * 100) / 100 : 0;
    COOP.link.all({ k: "minir", n: n, v: v });
    miniGot(n, v);
  }
  function miniGot(n, v) {
    if (minis[n] !== undefined) return;
    minis[n] = v;
    var m = miniNow;
    if (m && m.n === n) { miniNow = null; m.done(v); }
  }
  // the host: nobody is there to lift it, or it takes far too long
  function miniTick() {
    var m = miniNow;
    if (!m || !COOP.inBattle || COOP.role !== "host") return;
    if ((COOP.forfeit[m.hero] && !mineTurn(m.hero)) || !playerOfHero(m.hero) || Date.now() - m.at > (COOP.settings.timer ? COOP.settings.timer + 25 : 180) * 1000) miniSettle(m.n, 0);
  }

  /* ---- the turn timer ---- */
  // every screen counts the same turn. The owner ends their own turn when it runs out; if the owner's screen does not answer,
  // the host ends it for everybody a few seconds later ("tout").
  function armTimer(s, h) {
    COOP.turn = null;
    var secs = COOP.settings.timer;
    var p = playerOfHero(h.id);
    if (!secs || !p || (COOP.forfeit[h.id] && p.slot !== COOP.me)) { COOP.emit("turn"); return; }
    COOP.turn = { hero: h.id, slot: p.slot, n: COOP.turnNo, start: Date.now(), ends: Date.now() + secs * 1000, done: false, termSeen: false, fired: false };
    COOP.emit("turn");
  }
  function autoWait(s, h) {
    if (!COOP.turn || COOP.turn.done) return;
    COOP.turn.done = true;
    safe(function () { s.clearMenu(); s.overlay.clear(); s.mode = "none"; s.aimEnd(); s.setHelp(""); });
    sendAct(h.id, { t: "wait" });
    toast(T("OUT OF TIME! THE TURN IS OVER."), true);
    s.endTurn(); s.nextTurn();
  }
  function onTout(msg) {
    if (!COOP.inBattle || COOP.timedOut[msg.n] || msg.n !== COOP.turnNo) return;
    COOP.timedOut[msg.n] = true;
    var s = battleScene();
    if (!s) return;
    if (mineTurn(msg.h)) {
      var h = s.heroes.find(function (x) { return x.id === msg.h; });
      if (h && COOP.turn && !COOP.turn.done) autoWait(s, h);
    } else {
      COOP.inq.push({ k: "act", h: msg.h, a: { t: "wait" }, n: msg.n });
      drain();
    }
  }
  function tick() {
    var t = COOP.turn;
    if (!t || !COOP.inBattle) return;
    var now = Date.now();
    var s = battleScene();
    if (!s || s.ended) { COOP.turn = null; return; }
    if (now > t.ends && !t.fired && t.slot === COOP.me && !t.done) {
      t.fired = true;
      var h = s.heroes.find(function (x) { return x.id === t.hero; });
      if (h && s.actingHero === h) autoWait(s, h);
    }
    if (now > t.ends + 4000 && COOP.role === "host" && !t.termSeen && !t.done && !COOP.timedOut[t.n]) {
      var me = t.slot === COOP.me;
      if (!me) {
        COOP.link.all({ k: "tout", h: t.hero, n: t.n });
        handle({ k: "tout", h: t.hero, n: t.n });
      }
    }
  }

  /* ================================================================ hooking into the game */
  function install() {
    // 1. fights start on every screen, from the host only
    goOrig = UI.go;
    UI.go = function (scene, key, data) {
      if (COOP.on && key === "Battle" && !COOP.inBattle) {
        if (COOP.role === "host") return hostBattle(scene, data);
        return;                                                      // a guest's own fight trigger does nothing
      }
      return goOrig.apply(this, arguments);
    };
    if (typeof MapScene !== "undefined") {
      var sb = MapScene.prototype.startBattle;
      MapScene.prototype.startBattle = function (data) {
        if (COOP.on && COOP.role === "guest" && !COOP.inBattle) { toast(T("ONLY THE HOST STARTS FIGHTS.")); return; }
        return sb.apply(this, arguments);
      };
    }

    // 2. presence on the map
    var lastT = 0;
    game.events.on("prerender", function () { var n = performance.now(); var d = n - lastT; lastT = n; safe(function () { presence(n, d); }); });
    timers.tick = setInterval(function () { safe(tick); safe(miniTick); }, 250);

    // 3. the fight
    var B = BattleScene.prototype;
    var oCreate = B.create;
    B.create = function (data) {
      var r = oCreate.apply(this, arguments);
      if (COOP.inBattle) {
        var s = this;
        s.coop = true;
        s.events.once("shutdown", function () {
          var reg = game.registry;
          if (COOP.saved) { reg.set("recruited", COOP.saved.recruited); reg.set("equip", COOP.saved.equip); reg.set("drink", COOP.saved.drink); COOP.saved = null; }
          COOP.rng = null; COOP.inBattle = false; COOP.waitHero = null; COOP.inq = []; COOP.turn = null; miniNow = null;
          COOP.emit("turn");
        });
      }
      return r;
    };
    var oStart = B.startHeroTurn;
    B.startHeroTurn = function (h) {
      if (!this.coop) return oStart.apply(this, arguments);
      COOP.turnNo++;
      var v = hashOf(this);
      if (COOP.role === "host") sumGot({ n: COOP.turnNo, s: 0, v: v }); else sendUp({ k: "sum", n: COOP.turnNo, v: v });
      if (COOP.forfeit[h.id] && !mineTurn(h.id)) { COOP.turn = null; COOP.emit("turn"); return skipTurn(this, h); }
      armTimer(this, h);
      if (mineTurn(h.id)) return oStart.apply(this, arguments);
      return waitFor(this, h);
    };
    var oEnd = B.endTurn;
    B.endTurn = function () {
      if (this.coop && COOP.turn) { COOP.turn = null; COOP.emit("turn"); }
      return oEnd.apply(this, arguments);
    };
    var oMenu = B.showTurnMenu;
    B.showTurnMenu = function (h) {
      if (this.coop && !mineTurn(h.id)) return waitFor(this, h);
      return oMenu.apply(this, arguments);
    };
    function waitFor(s, h) {
      s.actingHero = h; s.startSquare = s.startSquare || { c: h.c, r: h.r };
      s.clearMenu(); s.mode = "none"; s.overlay.clear(); s.showArrow(h);
      var p = playerOfHero(h.id);
      s.setHelp(T("WAITING FOR") + " " + (p ? p.name : h.name) + "...");
      s.menuTitle.setText(h.name.toUpperCase() + "'S TURN");
      COOP.waitHero = h.id;
      safe(drain);
    }
    var oMove = B.confirmMove;
    B.confirmMove = function () {
      if (this.coop && this.actingHero && mineTurn(this.actingHero.id) && COOP.waitHero === null) {
        var node = GRID.find(this.reach, this.cursor);
        if (node) sendAct(this.actingHero.id, { t: "move", c: node.c, r: node.r });
      }
      return oMove.apply(this, arguments);
    };
    var oPick = B.pick;
    B.pick = function (h, i) {
      if (this.coop && mineTurn(h.id)) {
        var o = this.menuOptions && this.menuOptions[i];
        if (o && !o.reason && (o.skill.id === "waitturn" || o.skill.id === "wait") && this.menuKind === "turn") sendAct(h.id, { t: "wait" });
        else if (o && !o.reason && o.skill.id === "wait") sendAct(h.id, { t: "wait" });
        COOP.userCall = true;
        try { return oPick.apply(this, arguments); } finally { COOP.userCall = false; }
      }
      return oPick.apply(this, arguments);
    };
    var oTarget = B.confirmTarget;
    B.confirmTarget = function () {
      if (this.coop && this.actingHero && mineTurn(this.actingHero.id)) { COOP.userCall = true; try { return oTarget.apply(this, arguments); } finally { COOP.userCall = false; } }
      return oTarget.apply(this, arguments);
    };
    var oUse = B.useSkill;
    B.useSkill = function (h, sk, t) {
      if (this.coop && COOP.userCall && mineTurn(h.id) && sk && !sk.item) {
        COOP.userCall = false;
        sendAct(h.id, { t: "skill", id: sk.id, c: t && t.c, r: t && t.r, aim: sk.target === "aim" ? this.aimShot : undefined });
      }
      return oUse.apply(this, arguments);
    };
    var oThrow = B.aimThrow;
    B.aimThrow = function () {
      if (this.coop && this.aim && mineTurn(this.aim.h.id)) { COOP.userCall = true; try { return oThrow.apply(this, arguments); } finally { COOP.userCall = false; } }
      return oThrow.apply(this, arguments);
    };
    // the little scoreboard of a fight: who hit how hard, who took what
    var oDmg = B.dmgEnemy;
    B.dmgEnemy = function (e, n, opt) {
      var before = e ? e.hp : 0, who = this.actingHero;
      var r = oDmg.apply(this, arguments);
      if (this.coop && e && who) { var p = playerOfHero(who.id); if (p) stat(p.slot).dmg += Math.max(0, before - e.hp); }
      return r;
    };
    var oHurt = B.hurt;
    B.hurt = function (h) {
      var before = h ? h.hp : 0;
      var r = oHurt.apply(this, arguments);
      if (this.coop && h) { var p = playerOfHero(h.id); if (p) stat(p.slot).taken += Math.max(0, before - h.hp); }
      return r;
    };
    function result(s, win) {
      var rows = COOP.players.filter(function (p) { return p.hero; }).map(function (p) {
        var x = stat(p.slot);
        return { slot: p.slot, name: p.name, hero: p.hero, dmg: x.dmg, taken: x.taken };
      });
      var mvp = rows.slice().sort(function (a, b) { return b.dmg - a.dmg; })[0];
      COOP.emit("result", { win: win, rows: rows, mvp: mvp && mvp.dmg > 0 ? mvp.slot : -1 });
    }
    var oVictory = B.victory;
    B.victory = function () { if (this.coop && !this.testFight) safe(function () { result(this, true); }.bind(this)); return oVictory.apply(this, arguments); };
    var oDefeat = B.defeat;
    B.defeat = function () { if (this.coop && !this.testFight) safe(function () { result(this, false); }.bind(this)); return oDefeat.apply(this, arguments); };

    var oPause = B.openPause;
    B.openPause = function () { if (this.coop) { SND.sfx("error"); return; } return oPause.apply(this, arguments); };
    if (typeof LOOT !== "undefined") {
      var oItems = LOOT.items;
      LOOT.items = function () { return COOP.inBattle ? [] : oItems.apply(this, arguments); };
    }

    // 4. how many friends are in the room changes the turn-based bosses too: more friends = a tougher boss (arena-data.js)
    var oLevel = B.level;
    B.level = function () {
      var d = oLevel.apply(this, arguments);
      if (!COOP.inBattle || !COOP.on || typeof ARENA === "undefined") return d;
      var i = ARENA.count(COOP.battleN || 1), o = Object.assign({}, d);
      ["bossHp", "historyHp", "gangHp", "gymHp"].forEach(function (k) { if (typeof o[k] === "number") o[k] = Math.round(o[k] * ARENA.turnBased.hp[i]); });
      if (typeof o.power === "number") o.power = o.power * ARENA.turnBased.power[i];
      return o;
    };

    // 5. in a room nobody follows you and nobody can be recruited: every friend is a player. A friend that a player chose is not on the map.
    if (typeof MapScene !== "undefined") {
      var oTalk = MapScene.prototype.talkRecruit;
      MapScene.prototype.talkRecruit = function (id) {
        if (COOP.on) { this.toast(T("EVERY FRIEND IS A PLAYER IN A ROOM.")); return; }
        return oTalk.apply(this, arguments);
      };
      var oGang = MapScene.prototype.syncGang;
      MapScene.prototype.syncGang = function () {
        var r = oGang.apply(this, arguments), self = this;
        if (COOP.on) {
          COOP.players.forEach(function (p) { var h = p.hero && self.homes && self.homes[p.hero]; if (h && h.shown) self.hideHome(h); });
          (this.followers || []).forEach(function (f) { f.a.img.destroy(); f.a.shadow.destroy(); f.a.tag.destroy(); });
          this.followers = [];
        }
        return r;
      };
    }

    // an invite link opens the lobby on the JOIN page
    var m = /[?&]room=([A-Za-z0-9]{3,8})/.exec(location.search);
    if (m) {
      var tries = 0;
      (function waitTitle() {
        var t = game.scene.getScene("Title");
        if (t && game.scene.isActive("Title") && t.menu) { COOP.open(t, { code: NET.clean(m[1]) }); return; }
        if (tries++ < 120) setTimeout(waitTitle, 250);
      })();
    }
  }

  // the title menu opens the lobby (coop-ui.js)
  COOP.open = function (title, data) {
    COOP.scene = title;
    if (!game.scene.getScene("Coop") && typeof CoopScene !== "undefined") game.scene.add("Coop", CoopScene);
    if (!game.scene.getScene("Coop")) { toast(T("CO-OP IS NOT AVAILABLE."), true); return; }
    UI.go(title, "Coop", data || {});
  };

  // install when the game exists (main.js creates it after this file loads)
  var tries = 0;
  (function wait() {
    if (typeof game !== "undefined" && game && game.scene && game.events && typeof UI !== "undefined" && UI.go) { install(); return; }
    if (tries++ < 400) setTimeout(wait, 50);
  })();
})();
