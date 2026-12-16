// net.js - the wire for online co-op. No game rules in here: it only connects up to 5 browsers and passes small messages.
//
// The site is a plain file on Netlify, so there is no server of ours. Players connect straight to each other (WebRTC) with
// PeerJS: one player HOSTS and gets a short room code, up to 4 others JOIN with it. The host is the middle of a star:
// guests only talk to the host, and the host passes messages on.
//
//   var link = NET.host(function (err) { ... });         // link.code is the room code once it is open
//     link.send(peerId, msg)  link.all(msg)  link.drop(peerId)  link.close()
//     link.onjoin(peerId)  link.onmsg(peerId, msg)  link.onleave(peerId)  link.onerror(text)
//   var link = NET.join(code, function (err) { ... });   // called when connected (or with an error text)
//     link.send(msg)  link.close()
//     link.onmsg(msg)  link.onclose()
//
// Two ways to carry the messages:
//   "peer"  (the real one) PeerJS from a CDN. Needs the internet; the free PeerJS broker only introduces the browsers.
//   "local" (for tests) a BroadcastChannel between tabs of the same browser. Switch on with  ?net=local  in the address.
// Messages are plain JSON objects. This file also holds BRNG(), the random numbers of the fight rules: the same everywhere
// during a co-op fight (see coop.js), the normal Math.random otherwise.

const NET = {
  PEER_URL: "https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js",
  PREFIX: "slg-",
  MAX: 5,                                            // players in a room, the host included
  mode: /[?&]net=local\b/.test(location.search) ? "local" : "peer",
  loading: null,

  // a room code you can read out loud: no 0/O, 1/I
  makeCode: function () {
    var a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", s = "", i;
    for (i = 0; i < 5; i++) s += a.charAt(Math.floor(Math.random() * a.length));
    return s;
  },
  clean: function (code) { return String(code || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8); },

  // load PeerJS the first time it is needed
  loadPeer: function (done) {
    if (window.Peer) return done(null);
    if (NET.loading) { NET.loading.push(done); return; }
    NET.loading = [done];
    var el = document.createElement("script");
    var finish = function (err) { var l = NET.loading; NET.loading = null; l.forEach(function (f) { f(err); }); };
    el.src = NET.PEER_URL;
    el.onload = function () { finish(window.Peer ? null : "The online library did not start."); };
    el.onerror = function () { finish("Could not load the online library. Check your internet."); };
    document.head.appendChild(el);
  },

  /* ---------------------------------------------------------------- the host */
  host: function (ready) {
    var link = { role: "host", code: "", onjoin: null, onmsg: null, onleave: null, onerror: null, send: null, all: null, close: null };
    if (NET.mode === "local") return NET.localHost(link, ready);
    var conns = {}, peer = null, tries = 0, closed = false, opened = false;
    var open = function () {
      link.code = NET.makeCode();
      peer = new Peer(NET.PREFIX + link.code);
      peer.on("open", function () { opened = true; if (ready) ready(null); });
      peer.on("disconnected", function () { if (!closed) { try { peer.reconnect(); } catch (x) { } } });   // the broker dropped us; the players stay connected
      peer.on("error", function (e) {
        if (e && e.type === "unavailable-id" && tries++ < 4) { try { peer.destroy(); } catch (x) { } open(); return; }
        if (opened) { if (window.console) console.warn("net", e && e.type); return; }     // a hiccup after the room is open must not close it
        if (!closed && link.onerror) link.onerror(String((e && e.type) || e));
        if (ready) { var r = ready; ready = null; r(String((e && e.type) || e)); }
      });
      peer.on("connection", function (c) {
        c.on("open", function () {
          if (Object.keys(conns).length >= NET.MAX - 1) { try { c.send({ k: "full" }); } catch (x) { } setTimeout(function () { c.close(); }, 200); return; }
          conns[c.peer] = c;
          if (link.onjoin) link.onjoin(c.peer);
        });
        c.on("data", function (d) { if (conns[c.peer] && link.onmsg) link.onmsg(c.peer, d); });
        c.on("close", function () { if (conns[c.peer]) { delete conns[c.peer]; if (link.onleave) link.onleave(c.peer); } });
        c.on("error", function () { });
      });
    };
    link.send = function (id, msg) { var c = conns[id]; if (c && c.open) c.send(msg); };
    link.all = function (msg) { Object.keys(conns).forEach(function (id) { link.send(id, msg); }); };
    link.drop = function (id) { var c = conns[id]; if (c) { delete conns[id]; try { c.close(); } catch (x) { } } };
    link.close = function () { closed = true; try { peer && peer.destroy(); } catch (x) { } conns = {}; };
    NET.loadPeer(function (err) { if (err) { ready(err); return; } open(); });
    return link;
  },

  /* ---------------------------------------------------------------- a guest */
  join: function (code, ready) {
    var link = { role: "guest", onmsg: null, onclose: null, send: null, close: null };
    if (NET.mode === "local") return NET.localJoin(link, code, ready);
    var peer = null, conn = null, done = false, closed = false;
    var fail = function (text) { if (done) return; done = true; ready(text); };
    link.send = function (msg) { if (conn && conn.open) conn.send(msg); };
    link.close = function () { closed = true; try { peer && peer.destroy(); } catch (x) { } };
    NET.loadPeer(function (err) {
      if (err) return fail(err);
      peer = new Peer();
      peer.on("open", function () {
        conn = peer.connect(NET.PREFIX + code, { reliable: true });
        conn.on("open", function () { if (!done) { done = true; ready(null); } });
        conn.on("data", function (d) { if (link.onmsg) link.onmsg(d); });
        conn.on("close", function () { if (!closed && link.onclose) link.onclose(); });
        conn.on("error", function () { fail("Could not connect to that room."); });
        setTimeout(function () { if (!done) { fail("No answer from that room. Is the code right?"); link.close(); } }, 12000);
      });
      peer.on("error", function (e) {
        var t = e && e.type;
        if (!done) fail(t === "peer-unavailable" ? "No room with that code." : "Could not connect (" + t + ").");
        // once connected, only the data link closing ends the game (conn "close" above); broker hiccups do not
      });
      peer.on("disconnected", function () { if (!closed && !peer.destroyed) { try { peer.reconnect(); } catch (x) { } } });
    });
    return link;
  },

  /* ---------------------------------------------------------------- the test wire: tabs of one browser */
  localHost: function (link, ready) {
    link.code = NET.makeCode();
    var bc = new BroadcastChannel("slg-" + link.code), seen = {}, timer = null;
    var post = function (o) { bc.postMessage(o); };
    var drop = function (id) { if (seen[id] !== undefined) { delete seen[id]; if (link.onleave) link.onleave(id); } };
    bc.onmessage = function (e) {
      var d = e.data;
      if (!d || d.to !== "host") return;
      if (d.t === "hi") {
        if (Object.keys(seen).length >= NET.MAX - 1 && seen[d.from] === undefined) { post({ t: "data", to: d.from, msg: { k: "full" } }); return; }
        var isNew = seen[d.from] === undefined;
        seen[d.from] = Date.now();
        post({ t: "ok", to: d.from });
        if (isNew && link.onjoin) link.onjoin(d.from);
      } else if (d.t === "ping") seen[d.from] = Date.now();
      else if (d.t === "bye") drop(d.from);
      else if (d.t === "data" && seen[d.from] !== undefined) { seen[d.from] = Date.now(); if (link.onmsg) link.onmsg(d.from, d.msg); }
    };
    timer = setInterval(function () { Object.keys(seen).forEach(function (id) { if (Date.now() - seen[id] > 5000) drop(id); }); }, 1000);
    link.send = function (id, msg) { post({ t: "data", to: id, msg: msg }); };
    link.all = function (msg) { post({ t: "data", to: "*", msg: msg }); };
    link.drop = function (id) { delete seen[id]; post({ t: "hostbye", to: id }); };
    link.close = function () { clearInterval(timer); try { post({ t: "hostbye", to: "*" }); bc.close(); } catch (x) { } };
    window.addEventListener("pagehide", function () { try { post({ t: "hostbye", to: "*" }); } catch (x) { } });
    setTimeout(function () { ready(null); }, 0);
    return link;
  },
  localJoin: function (link, code, ready) {
    var id = "g" + Math.random().toString(36).slice(2, 8), bc = new BroadcastChannel("slg-" + code), up = false, timer = null, tries = 0;
    var post = function (o) { o.from = id; o.to = "host"; bc.postMessage(o); };
    bc.onmessage = function (e) {
      var d = e.data;
      if (!d || (d.to !== id && d.to !== "*")) return;
      if (d.t === "hostbye") { if (up && link.onclose) { up = false; clearInterval(timer); link.onclose(); } return; }
      if (d.t === "ok" && !up) { up = true; clearInterval(timer); timer = setInterval(function () { post({ t: "ping" }); }, 1000); ready(null); }
      else if (d.t === "data" && up && link.onmsg) link.onmsg(d.msg);
    };
    timer = setInterval(function () {
      if (up) return;
      if (tries++ > 6) { clearInterval(timer); ready("No room with that code."); return; }
      post({ t: "hi" });
    }, 400);
    post({ t: "hi" });
    link.send = function (msg) { if (up) post({ t: "data", msg: msg }); };
    link.close = function () { clearInterval(timer); try { post({ t: "bye" }); bc.close(); } catch (x) { } };
    window.addEventListener("pagehide", function () { try { post({ t: "bye" }); } catch (x) { } });
    return link;
  }
};

// The random numbers of the fight rules. In a co-op fight everybody's game runs the same fight from the same seed, so these
// must come out the same on every screen: they come from COOP.rng (coop.js). Looks (sparks, shakes) keep using Math.random.
function BRNG() {
  return typeof COOP !== "undefined" && COOP.rng ? COOP.rng() : Math.random();
}
