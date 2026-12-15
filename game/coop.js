// coop.js - online co-op for up to 5 players, each on their own device (see net.js for the wire).
//
//   Lobby    : title menu > CO-OP ONLINE. One player HOSTS (gets a room code), up to 4 JOIN with it. Everyone picks a friend
//              (each friend only once) and a name. The host presses START.
//   World    : everybody starts on the campus with a fresh game of their own (nothing from a saved game is used, and nothing
//              is saved while a room is open). You see the other players walk about, with their names.
//   Fights   : only the HOST walks into a fight (the guests are pulled in). All screens run the same fight from the same
//              random seed, and every player only chooses for their OWN friend: the choice (walk here, use this skill on that
//              square, wait) is sent to everybody and played on every screen. If a screen ever ends up different, a warning shows.
//   Leaving  : a guest who leaves loses their friend's turns (skipped). If the host leaves, the room closes.
// Single player is untouched: everything here only works while COOP.on is true.
// Not online yet (kept out so that every screen stays the same): the bag in a fight, Duke's Ping Pong, running away.

const COOP = {
  on: false,            // in a room that has started
  link: null,           // the wire (net.js)
  role: null,           // "host" or "guest"
  me: 0,                // my slot (0 = the host)
  players: [],          // [{ slot, name, hero, peer }]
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
  sums: {},
  rngCount: 0
};

(function () {
  var T = function (s) { return typeof LANG !== "undefined" ? LANG.tr(s) : s; };
  var safe = function (fn) { try { return fn(); } catch (e) { if (window.console) console.warn("coop", e); } };
  var HEROES = ["pk", "peach", "auto", "meily", "duke", "first", "keano", "khaohom", "manggon"];
  var goOrig = null;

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

  /* ================================================================ messages */
  // everything a guest sends goes to the host; the host passes it on to the others
  function sendUp(msg) { if (COOP.role === "guest" && COOP.link) COOP.link.send(msg); }
  function sendAll(msg) { if (COOP.role === "host" && COOP.link) COOP.link.all(msg); else sendUp(msg); }

  function hostGot(peer, msg) {
    var p = COOP.players.find(function (x) { return x.peer === peer; });
    if (msg.k === "hello") {
      if (!p) return;
      p.name = String(msg.name || "PLAYER").slice(0, 12);
      p.hero = freeHero(msg.hero, p);
      COOP.link.send(peer, { k: "welcome", slot: p.slot });
      lobbyBroadcast();
    } else if (!p) {
      return;
    } else if (msg.k === "pick") {
      p.hero = freeHero(msg.hero, p);
      lobbyBroadcast();
    } else if (msg.k === "pos" || msg.k === "act" || msg.k === "sum") {
      msg.s = p.slot;
      if (msg.k !== "sum") relay(peer, msg);
      handle(msg);
    }
  }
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
    var list = COOP.players.map(function (p) { return { slot: p.slot, name: p.name, hero: p.hero }; });
    COOP.link.all({ k: "lobby", players: list });
    lobbyDraw();
  }

  function guestGot(msg) {
    if (msg.k === "welcome") COOP.me = msg.slot;
    else if (msg.k === "lobby") { COOP.players = msg.players; lobbyDraw(); }
    else if (msg.k === "full") lobbyFail(T("THE ROOM IS FULL."));
    else if (msg.k === "started") lobbyFail(T("THE GAME HAS ALREADY STARTED."));
    else handle(msg);
  }

  // messages every screen understands (the host calls this for its own and for what it relays)
  function handle(msg) {
    if (msg.k === "start") begin(msg);
    else if (msg.k === "pos") peerPos(msg);
    else if (msg.k === "bstart") safe(function () { enterBattle(activeScene(), msg); });
    else if (msg.k === "act") { COOP.inq.push(msg); safe(drain); }
    else if (msg.k === "gone") gone(msg.slot);
    else if (msg.k === "sum") safe(function () { sumGot(msg); });
    else if (msg.k === "desync") toast(T("OUT OF SYNC! LEAVE THE ROOM AND JOIN AGAIN."), true);
  }

  function gone(slot) {
    var p = playerBySlot(slot);
    if (!p) return;
    COOP.players = COOP.players.filter(function (x) { return x !== p; });
    delete COOP.peers[slot];
    if (p.hero) COOP.forfeit[p.hero] = true;
    toast(p.name + " " + T("LEFT THE GAME."));
    safe(drain);
  }

  /* ================================================================ the lobby (a page on top of the game) */
  var box = null, st = null;

  function css() {
    if (document.getElementById("coopCss")) return;
    var s = document.createElement("style");
    s.id = "coopCss";
    s.textContent =
      "#coop{position:fixed;inset:0;z-index:9000;display:flex;align-items:center;justify-content:center;background:rgba(10,10,24,.9);" +
      "font-family:" + (typeof LANG !== "undefined" ? LANG.FONT : "monospace") + ";color:#fff;font-size:14px;line-height:1.5}" +
      "#coop .p{width:min(94vw,520px);max-height:94vh;overflow:auto;background:#22223a;border:3px solid #ffd866;padding:16px;box-sizing:border-box}" +
      "#coop h2{margin:0 0 10px;font-size:16px;color:#ffd866}" +
      "#coop input{width:100%;box-sizing:border-box;font:inherit;font-size:16px;padding:8px;margin:4px 0 10px;background:#12121f;color:#fff;border:2px solid #6b6b9a}" +
      "#coop button{font:inherit;font-size:14px;color:#fff;background:#3a3a63;border:2px solid #8a8ac0;padding:9px 12px;margin:3px 3px 3px 0;cursor:pointer}" +
      "#coop button:hover:not(:disabled){background:#4b4b80}#coop button:disabled{opacity:.4;cursor:default}" +
      "#coop button.on{border-color:#ffd866;background:#5a4a1a}#coop button.go{background:#2f7a3e;border-color:#7be08a}" +
      "#coop .g{display:flex;flex-wrap:wrap}#coop .code{font-size:30px;letter-spacing:6px;color:#7be08a;margin:4px 0 8px}" +
      "#coop .l{margin:6px 0}#coop .m{color:#ff8a8a;min-height:20px}#coop .d{color:#b9bfda;font-size:12px}";
    document.head.appendChild(s);
  }

  function lobbyOpen(title) {
    css();
    COOP.scene = title;
    if (!st) st = { name: "", hero: "pk", view: "start", msg: "", code: "" };
    if (!st.name) st.name = (localStorage.getItem("slg.coopname") || "").slice(0, 12);
    if (!box) {
      box = document.createElement("div"); box.id = "coop"; document.body.appendChild(box);
      ["keydown", "keyup", "keypress"].forEach(function (n) { box.addEventListener(n, function (e) { e.stopPropagation(); }); });   // typing a name must not press game keys
    }
    box.style.display = "flex";
    window.COOP_UI_OPEN = true;
    lobbyDraw();
  }
  function lobbyClose() {
    if (box) box.style.display = "none";
    window.COOP_UI_OPEN = false;
  }
  function lobbyFail(text) { if (st) { st.msg = text; st.view = "start"; } leave(true); lobbyDraw(); }

  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === "text") e.textContent = attrs[k];
      else if (k === "click") e.addEventListener("click", attrs[k]);
      else if (k === "class") e.className = attrs[k];
      else e[k] = attrs[k];
    });
    (kids || []).forEach(function (c) { e.appendChild(c); });
    return e;
  }

  function lobbyDraw() {
    if (!box || box.style.display === "none") return;
    var p = el("div", { class: "p" });
    box.innerHTML = "";
    box.appendChild(p);
    p.appendChild(el("h2", { text: T("CO-OP ONLINE") }));
    var nameIn = null;
    var nameBox = function () {
      p.appendChild(el("div", { class: "d", text: T("YOUR NAME") }));
      nameIn = el("input", { maxLength: 12, value: st.name });
      nameIn.addEventListener("input", function () { st.name = nameIn.value; try { localStorage.setItem("slg.coopname", st.name); } catch (e) { } });
      p.appendChild(nameIn);
    };

    if (st.view === "start") {
      p.appendChild(el("div", { class: "d", text: T("UP TO 5 PLAYERS, EACH ON THEIR OWN DEVICE. ONE HOSTS AND SHARES THE ROOM CODE; THE OTHERS JOIN WITH IT.") }));
      nameBox();
      p.appendChild(el("div", { class: "g" }, [
        el("button", { class: "go", text: T("HOST A ROOM"), click: function () { nameOk(function () { doHost(); }); } })
      ]));
      p.appendChild(el("div", { class: "d", text: T("ROOM CODE") }));
      var codeIn = el("input", { maxLength: 8, value: st.code || "" });
      codeIn.style.textTransform = "uppercase";
      codeIn.addEventListener("input", function () { st.code = codeIn.value; });
      p.appendChild(codeIn);
      p.appendChild(el("div", { class: "g" }, [
        el("button", { text: T("JOIN A ROOM"), click: function () { nameOk(function () { doJoin(NET.clean(st.code)); }); } }),
        el("button", { text: T("GO BACK"), click: function () { lobbyClose(); } })
      ]));
    } else if (st.view === "connecting") {
      p.appendChild(el("div", { class: "l", text: T("CONNECTING...") }));
      p.appendChild(el("button", { text: T("GO BACK"), click: function () { leave(true); st.view = "start"; lobbyDraw(); } }));
    } else {
      if (COOP.role === "host") {
        p.appendChild(el("div", { class: "d", text: T("SHARE THIS CODE WITH YOUR FRIENDS") }));
        p.appendChild(el("div", { class: "code", text: COOP.link.code }));
      }
      p.appendChild(el("div", { class: "d", text: T("PLAYERS") + " (" + COOP.players.length + "/" + NET.MAX + ")" }));
      COOP.players.forEach(function (q) {
        p.appendChild(el("div", { class: "l", text: (q.slot === 0 ? "★ " : "• ") + q.name + " - " + heroName(q.hero) + (q.slot === COOP.me ? "  (" + T("YOU") + ")" : "") }));
      });
      p.appendChild(el("div", { class: "d", text: T("PICK YOUR FRIEND") }));
      var used = {};
      COOP.players.forEach(function (q) { if (q.slot !== COOP.me) used[q.hero] = true; });
      var mine = playerBySlot(COOP.me);
      var g = el("div", { class: "g" });
      HEROES.forEach(function (h) {
        g.appendChild(el("button", {
          text: heroName(h), disabled: !!used[h], class: mine && mine.hero === h ? "on" : "",
          click: function () { pickHero(h); }
        }));
      });
      p.appendChild(g);
      var row = el("div", { class: "g" });
      if (COOP.role === "host") row.appendChild(el("button", { class: "go", text: T("START GAME"), click: function () { hostStart(); } }));
      else p.appendChild(el("div", { class: "l d", text: T("WAITING FOR THE HOST TO START...") }));
      row.appendChild(el("button", { text: T("LEAVE ROOM"), click: function () { leave(true); st.view = "start"; lobbyDraw(); } }));
      p.appendChild(row);
    }
    p.appendChild(el("div", { class: "m", text: st.msg || "" }));
    if (nameIn && st.focusName) nameIn.focus();
  }

  function nameOk(go) {
    st.name = (st.name || "").trim() || "PLAYER";
    st.msg = "";
    go();
  }

  function pickHero(h) {
    var mine = playerBySlot(COOP.me);
    if (COOP.role === "host") { if (mine) { mine.hero = freeHero(h, mine); lobbyBroadcast(); } }
    else sendUp({ k: "pick", hero: h });
  }

  function doHost() {
    st.view = "connecting"; lobbyDraw();
    var link = NET.host(function (err) {
      if (err) { lobbyFail(T("COULD NOT OPEN A ROOM.") + " " + err); return; }
      COOP.link = link; COOP.role = "host"; COOP.me = 0;
      COOP.players = [{ slot: 0, name: st.name, hero: st.hero || "pk", peer: null }];
      st.view = "room"; lobbyDraw();
    });
    link.onjoin = function (peer) {
      if (COOP.on) { link.send(peer, { k: "started" }); return; }    // the game has begun: no new players
      var used = {};
      COOP.players.forEach(function (p) { used[p.slot] = true; });
      var slot = 1; while (used[slot]) slot++;
      COOP.players.push({ slot: slot, name: "PLAYER", hero: null, peer: peer });
    };
    link.onmsg = hostGot;
    link.onleave = function (peer) {
      var p = COOP.players.find(function (x) { return x.peer === peer; });
      if (!p) return;
      if (COOP.on) { COOP.players = COOP.players.filter(function (x) { return x !== p; }); COOP.link.all({ k: "gone", slot: p.slot }); gone2(p); }
      else { COOP.players = COOP.players.filter(function (x) { return x !== p; }); lobbyBroadcast(); }
    };
    link.onerror = function (t) {
      if (st.view !== "connecting") { if (window.console) console.warn("coop", "net", t); return; }   // a hiccup once the room is open must not close it
      lobbyFail(T("CONNECTION PROBLEM.") + " " + t);
    };
    COOP.link = link;
  }
  // the host's own bookkeeping when a guest drops (the others get "gone")
  function gone2(p) {
    delete COOP.peers[p.slot];
    if (p.hero) COOP.forfeit[p.hero] = true;
    toast(p.name + " " + T("LEFT THE GAME."));
    safe(drain);
  }

  function doJoin(code) {
    if (!code) { st.msg = T("TYPE THE ROOM CODE."); lobbyDraw(); return; }
    st.view = "connecting"; lobbyDraw();
    var link = NET.join(code, function (err) {
      if (err) { lobbyFail(err); return; }
      COOP.role = "guest"; COOP.players = [];
      link.send({ k: "hello", name: st.name, hero: st.hero || "pk" });
      st.view = "room"; lobbyDraw();
    });
    link.onmsg = guestGot;
    link.onclose = function () {
      if (COOP.on) { toast(T("THE HOST LEFT. THE ROOM IS CLOSED."), true); setTimeout(function () { toTitle(); }, 1800); }
      else lobbyFail(T("THE HOST LEFT. THE ROOM IS CLOSED."));
    };
    COOP.link = link;
  }

  function leave(keepUi) {
    if (COOP.link) safe(function () { COOP.link.close(); });
    COOP.link = null; COOP.role = null; COOP.players = []; COOP.on = false;
    if (!keepUi) lobbyClose();
  }

  function hostStart() {
    var list = COOP.players.map(function (p) { return { slot: p.slot, name: p.name, hero: p.hero }; });
    if (list.some(function (p) { return !p.hero; })) { st.msg = T("EVERYONE MUST PICK A FRIEND."); lobbyDraw(); return; }
    var msg = { k: "start", players: list, diff: SETTINGS.data.difficulty };
    COOP.link.all(msg);
    begin(msg);
  }

  /* ================================================================ the game starts */
  function activeScene() {
    return game.scene.getScenes(true).filter(function (s) { return ["Sides", "Shade", "Boot"].indexOf(s.scene.key) < 0; })[0];
  }

  function begin(msg) {
    COOP.players = msg.players.map(function (p) { return { slot: p.slot, name: p.name, hero: p.hero, peer: (playerBySlot(p.slot) || {}).peer }; });
    var mine = playerBySlot(COOP.me);
    COOP.on = true; COOP.forfeit = {}; COOP.inq = []; COOP.peers = {}; COOP.sums = {}; COOP.turnNo = 0;
    COOP.myDiff = SETTINGS.data.difficulty;
    SETTINGS.data.difficulty = msg.diff || "normal";                    // everybody plays the host's difficulty (not saved)
    var reg = game.registry;
    SAVE.fresh(reg, { leader: mine.hero, story: "junior" });
    reg.set("slot", null);                                              // nothing is saved while a room is open
    lobbyClose();
    var s = activeScene();
    goOrig(s, "Campus", { spawn: "building2" });
  }

  // everything of the room is let go (the link, the fight state, the difficulty of the host)
  function closeRoom() {
    var wasOn = COOP.on;
    leave(true);
    if (COOP.saved) { var reg = game.registry; reg.set("recruited", COOP.saved.recruited); reg.set("equip", COOP.saved.equip); reg.set("drink", COOP.saved.drink); COOP.saved = null; }
    COOP.rng = null; COOP.inBattle = false; COOP.waitHero = null; COOP.inq = []; COOP.peers = {}; COOP.forfeit = {};
    clearGhosts();
    if (wasOn && COOP.myDiff) { SETTINGS.data.difficulty = COOP.myDiff; COOP.myDiff = null; }
    window.COOP_UI_OPEN = false;
  }

  function toTitle() {
    closeRoom();
    if (box) box.style.display = "none";
    var s = activeScene();
    game.scene.getScenes(true).forEach(function (x) { if (["Sides", "Shade", "Boot"].indexOf(x.scene.key) < 0) game.scene.stop(x.scene.key); });
    game.scene.start("Title");
  }

  /* ================================================================ a little message on the screen */
  function toast(text, bad) {
    var d = document.createElement("div");
    d.textContent = text;
    d.style.cssText = "position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:9500;padding:8px 14px;border:2px solid " +
      (bad ? "#ff6a6a" : "#ffd866") + ";background:#22223a;color:#fff;font-family:" + (typeof LANG !== "undefined" ? LANG.FONT : "monospace") + ";font-size:14px;max-width:92vw;text-align:center";
    document.body.appendChild(d);
    setTimeout(function () { d.remove(); }, bad ? 6000 : 3000);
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
  }

  var lastSend = 0, lastX = -1, lastY = -1;
  function presence(time, delta) {
    if (!COOP.on || COOP.inBattle) return;
    var s = activeScene();
    if (!s || !s.player || !s.makeActor || !s.cfg) { clearGhosts(); return; }
    var w = whereOf(s), now = Date.now();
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
      var here = p && p.w === w && now - (p.at || 0) < 4000;
      if (!here) { if (g) { setGhost(g, false); } return; }
      if (!g || !g.img.active) {
        var a = s.makeActor(pl.hero, p.x, p.y, pl.name, s.cfg.scale);
        g = COOP.ghosts[pl.slot] = a;
        g.vx = 0; g.vy = 0; g.walk = 0; g.hero = pl.hero;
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

  /* ================================================================ fights */
  function enterBattle(scene, msg) {
    if (!scene || scene.scene.key === "Battle" || COOP.inBattle) return;
    COOP.inBattle = true; COOP.rngCount = 0;
    COOP.rng = mulberry(msg.seed);
    COOP.battleParty = msg.party; COOP.inq = []; COOP.waitHero = null; COOP.turnNo = 0; COOP.sums = {};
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
    var party = COOP.players.map(function (p) { return p.hero; });
    var msg = { k: "bstart", data: JSON.parse(JSON.stringify(data || {})), party: party, seed: (Math.random() * 4294967296) >>> 0 };
    COOP.link.all(msg);
    enterBattle(scene, msg);
  }

  function mineTurn(hero) { var p = playerOfHero(hero); return !!p && p.slot === COOP.me; }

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
    var s = game.scene.getScenes(true).filter(function (x) { return x.scene.key === "Battle"; })[0];
    if (!s) return;
    var hero = s.heroes.find(function (h) { return h.id === COOP.waitHero; });
    if (!hero) return;
    var i = COOP.inq.findIndex(function (m) { return m.h === hero.id; });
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
      if (sk.target === "self" || sk.target === "area") t = { c: hero.c, r: hero.r, who: hero };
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

  function sendAct(h, a) { sendAll({ k: "act", s: COOP.me, h: h, a: a }); }

  /* ================================================================ hooking into the game */
  function install() {
    // 1. fights start on every screen, from the host only
    goOrig = UI.go;
    UI.go = function (scene, key, data) {
      if (COOP.on && key === "Title") closeRoom();                    // quit to title: leave the room too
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
          COOP.rng = null; COOP.inBattle = false; COOP.waitHero = null; COOP.inq = [];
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
      if (COOP.forfeit[h.id] && !mineTurn(h.id)) return skipTurn(this, h);
      if (mineTurn(h.id)) return oStart.apply(this, arguments);
      return waitFor(this, h);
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
        sendAct(h.id, { t: "skill", id: sk.id, c: t && t.c, r: t && t.r });
      }
      return oUse.apply(this, arguments);
    };
    // what is not online yet
    var oBlocked = B.blockedReason;
    B.blockedReason = function (h, s) {
      if (this.coop && s && s.id === "pingpong") return T("NOT ONLINE YET");
      return oBlocked.apply(this, arguments);
    };
    var oPause = B.openPause;
    B.openPause = function () { if (this.coop) { SND.sfx("error"); return; } return oPause.apply(this, arguments); };
    if (typeof LOOT !== "undefined") {
      var oItems = LOOT.items;
      LOOT.items = function () { return COOP.inBattle ? [] : oItems.apply(this, arguments); };
    }
  }

  // the title menu opens the lobby
  COOP.open = function (title) { lobbyOpen(title); };

  // install when the game exists (main.js creates it after this file loads)
  var tries = 0;
  (function wait() {
    if (typeof game !== "undefined" && game && game.scene && game.events && typeof UI !== "undefined" && UI.go) { install(); return; }
    if (tries++ < 400) setTimeout(wait, 50);
  })();
})();
