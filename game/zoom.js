// zoom.js - zoom the MAP (the walking area or the fight board). The menus, text boxes, HP list and
// the on-screen phone pad stay exactly where they are and the same size.
//
//   PC:     mouse wheel (zooms toward the pointer), or the keys + and -  (0 = back to normal size).
//           Right or middle mouse button + drag moves the view.
//   Phone:  pinch with two fingers on the game (the pinch centre also moves the view).
//
//   On a map bigger than the screen (the campus) you can also zoom OUT, until the whole map is on screen.
//
// How: the scene gets a second camera that only draws the "screen" things (HUD, menus, text boxes) at
// normal size, while the main camera draws the map and is zoomed. Phaser's own camera zoom does the
// rest. Everything is only set up while zoomed in; at normal size the game is exactly as before.
//
// What counts as "screen":  walking scenes - anything pinned to the screen (scroll factor 0);
//                           the fight - anything on the layers of the panels, menus and lists (see zoomIsHud).

const ZOOM = {
  z: 1, min: 1, max: 3,
  cx: 400, cy: 300,       // the middle of the view, in map coordinates (scenes whose camera does not follow anybody)
  manualUntil: 0,         // the view does not follow the character until this time (you moved it yourself)
  scene: null, ui: null, saved: null, own: false
};

// Phaser makes its canvas a moment after the page loads, so wait for it.
(function () {
  if (game.isBooted) start(); else game.events.once("ready", start);
})();

// Is this thing part of the "screen" (not the map)?
function zoomIsHud(scene, o) {
  if (scene.scene.key === "Battle") {
    var d = o.depth;
    return !(d < 95 || (d >= 300 && d <= 310) || d === 5000);     // board, people, effects, damage numbers are the map
  }
  return o.scrollFactorX === 0;
}

function start() {
  var canvas = game.canvas;
  var W2 = W / 2, H2 = H / 2;

  function between(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

  // the scene that can be zoomed right now (not the title screen)
  function current() {
    var list = game.scene.getScenes(true).filter(function (s) { return s.scene.key !== "Boot" && s.scene.key !== "Title" && s.scene.key !== "Sides" && s.scene.key !== "Shade" && s.scene.key !== "Coop" && s.scene.key !== "CoopHud"; });
    return list.length ? list[list.length - 1] : null;
  }

  // client (screen) pixels to game pixels: 0..800 is the middle (wide.js adds more at both sides), 0..600
  function toGame(cx, cy) {
    var r = canvas.getBoundingClientRect();
    return { x: (cx - r.left) * game.scale.width / r.width - WIDE.ox, y: (cy - r.top) * H / r.height };
  }

  function follows(s) { return !!(s.cameras.main._follow); }     // the campus camera follows PK by itself

  // How far out you can zoom. A map bigger than the screen: until all of it is visible (a little room is
  // left for the top bar and the quest line). Everything else already shows its whole map, so 1.
  function minZoom(s) {
    var cam = s.cameras.main;
    if (!follows(s) || !cam.useBounds) return ZOOM.min;
    var b = ZOOM.scene === s && ZOOM.bounds ? ZOOM.bounds : cam.getBounds();
    return Math.min(ZOOM.min, cam.width / b.width, (H - 100) / b.height);
  }

  // zoomed out, the view is wider than the map: widen the camera's limits so the map stays in the middle
  function limits(cam) {
    var b = ZOOM.bounds;
    if (!b) return;
    var w = Math.max(b.width, cam.width / ZOOM.z), h = Math.max(b.height, H / ZOOM.z);
    cam.setBounds(b.x - (w - b.width) / 2, b.y - (h - b.height) / 2, w, h);
  }

  /* ---------- set up and take down the two cameras ---------- */
  function attach(s) {
    var cam = s.cameras.main;
    ZOOM.scene = s;
    ZOOM.ui = follows(s) ? WIDE.split(s) : s.cameras.add(WIDE.ox, 0, W, H);
    ZOOM.ui.setScroll(0, 0);
    ZOOM.saved = { x: cam.scrollX, y: cam.scrollY };
    ZOOM.cx = cam.scrollX + W2;
    ZOOM.cy = cam.scrollY + H2;
    ZOOM.own = follows(s);
    ZOOM.bounds = ZOOM.own && cam.useBounds ? cam.getBounds() : null;    // the map's size, to put back later
    s.events.once("shutdown", function () { if (ZOOM.scene === s) forget(); });   // the scene ended (a door, a fight)
    sort(s);
  }

  function forget() {
    ZOOM.z = 1; ZOOM.scene = null; ZOOM.ui = null; ZOOM.saved = null; ZOOM.bounds = null;
    label();
  }

  function detach() {
    var s = ZOOM.scene;
    if (s && s.sys.isActive()) {
      var keep = ZOOM.own && WIDE.ox;                  // a wide screen still needs the campus HUD camera
      if (ZOOM.own) { if (!keep) WIDE.unsplit(s); }
      else {
        s.children.list.forEach(function (o) { o.cameraFilter = 0; o.__zc = undefined; });
        s.cameras.remove(ZOOM.ui);
      }
      var cam = s.cameras.main;
      cam.setZoom(1);
      if (ZOOM.bounds) cam.setBounds(ZOOM.bounds.x, ZOOM.bounds.y, ZOOM.bounds.width, ZOOM.bounds.height);
      if (!ZOOM.own) cam.setScroll(ZOOM.saved.x, ZOOM.saved.y);
    }
    forget();
  }

  // everything on the screen layer is drawn only by the fixed camera, everything else only by the map camera
  function sort(s) { WIDE.sort(s, ZOOM.ui); }

  /* ---------- zoom ---------- */
  // (gx, gy) = the spot of the screen to keep still (game pixels)
  function zoomTo(z2, gx, gy) {
    var s = current();
    if (!s || s.shine || s.tea || s.questBoard || (s.story && s.story.on)) return;               // a scene being acted out, or the quest board, has the screen
    z2 = between(z2, minZoom(s), ZOOM.max);
    if ((ZOOM.z > 1.005 && z2 < 1) || (ZOOM.z < 0.995 && z2 > 1)) z2 = 1;     // stop at normal size on the way past
    if (Math.abs(z2 - 1) < 0.005) { if (ZOOM.scene) detach(); return; }
    if (!ZOOM.scene) attach(s); else if (ZOOM.scene !== s) { detach(); attach(s); }
    var cam = s.cameras.main;
    if (!ZOOM.own) {
      var w = cam.getWorldPoint(gx + WIDE.ox, gy);        // the map spot under that screen spot
      ZOOM.cx = w.x - (gx - W2) / z2;
      ZOOM.cy = w.y - (gy - H2) / z2;
    }
    ZOOM.z = z2;
    apply();
    label();
  }

  function apply() {
    var s = ZOOM.scene;
    if (!s) return;
    var cam = s.cameras.main;
    cam.setZoom(ZOOM.z);
    limits(cam);
    if (!ZOOM.own) {
      ZOOM.cx = between(ZOOM.cx, W2 / ZOOM.z, W - W2 / ZOOM.z);
      ZOOM.cy = between(ZOOM.cy, H2 / ZOOM.z, H - H2 / ZOOM.z);
      cam.centerOn(ZOOM.cx, ZOOM.cy);
    }
  }

  ZOOM.reset = function () { if (ZOOM.scene) detach(); };
  // a scene being acted out drives the camera itself (story.js): zoom z, looking at (cx, cy)
  ZOOM.cine = function (s, z, cx, cy) {
    if (z <= 1.005) { if (ZOOM.scene) detach(); return; }
    if (ZOOM.scene && ZOOM.scene !== s) detach();
    if (!ZOOM.scene) attach(s);
    ZOOM.z = Math.min(z, ZOOM.max); ZOOM.cx = cx; ZOOM.cy = cy;
    ZOOM.manualUntil = Date.now() + 250;                     // do not drift towards your own character meanwhile
    apply();
  };
  ZOOM.by = function (factor) { zoomTo(ZOOM.z * factor, W2, H2); };

  // a screen position (game pixels) -> the spot of the map under it
  ZOOM.toMap = function (gx, gy) {
    var s = ZOOM.scene;
    if (!s || ZOOM.z === 1) return { x: gx, y: gy };
    var w = s.cameras.main.getWorldPoint(gx + WIDE.ox, gy);
    return { x: w.x, y: w.y };
  };

  /* ---------- the little label ---------- */
  var chip = document.createElement("div");
  chip.id = "zoomchip";
  chip.style.cssText = "position:fixed;left:50%;bottom:8px;transform:translateX(-50%);z-index:70;display:none;" +
    "background:rgba(11,16,32,.88);border:2px solid #ffd866;color:#ffd866;padding:5px 9px;cursor:pointer;" +
    "font:8px 'Press Start 2P',monospace;white-space:nowrap;touch-action:manipulation;";
  chip.addEventListener("pointerdown", function (e) { e.stopPropagation(); });
  chip.addEventListener("click", function () { ZOOM.reset(); SND.sfx("back"); });
  document.body.appendChild(chip);

  function label() {
    if (ZOOM.z === 1) { chip.style.display = "none"; return; }
    var text = "ZOOM " + Math.round(ZOOM.z * 100) + "%  -  " + (TOUCH.on ? "TAP" : "CLICK") + " TO RESET";
    chip.textContent = LANG.tr(text);
    chip.style.fontFamily = LANG.th ? LANG.FONT : "'Press Start 2P',monospace";
    chip.style.fontSize = LANG.th ? "12px" : "8px";
    chip.style.display = "block";
    // in the dark space above the game when there is some (a phone held upright), else at the bottom
    var r = canvas.getBoundingClientRect();
    if (r.top >= 30) { chip.style.top = (r.top - 28) + "px"; chip.style.bottom = "auto"; }
    else { chip.style.top = "auto"; chip.style.bottom = "8px"; }
  }

  /* ---------- which events are for the game (not the phone, a text box, the label) ---------- */
  function forGame(target) {
    return !(target && target.closest && target.closest("#phoneShade, #zoomchip, input, textarea, select, #ytbox"));
  }

  /* ---------- PC: the wheel and the keys ---------- */
  window.addEventListener("wheel", function (e) {
    if (!forGame(e.target)) return;
    e.preventDefault();                                   // also stops the browser's own page zoom (ctrl + wheel)
    var dy = e.deltaMode === 1 ? e.deltaY * 16 : (e.deltaMode === 2 ? e.deltaY * 400 : e.deltaY);
    var g = toGame(e.clientX, e.clientY);
    zoomTo(ZOOM.z * Math.exp(-dy * (e.ctrlKey ? 0.012 : 0.0018)), g.x, g.y);
    ZOOM.manualUntil = Date.now() + 3000;
  }, { passive: false });

  window.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || !forGame(e.target)) return;
    if (e.key === "+" || e.key === "=") ZOOM.by(1.25);
    else if (e.key === "-" || e.key === "_") ZOOM.by(0.8);
    else if (e.key === "0") ZOOM.reset();
  });

  /* ---------- PC: move the view with the right or middle button ---------- */
  var drag = null;
  ["pointerdown", "mousedown"].forEach(function (type) {
    window.addEventListener(type, function (e) {
      if (e.button === 0 || (e.pointerType && e.pointerType !== "mouse") || !forGame(e.target) || e.target !== canvas) return;
      e.stopPropagation(); e.preventDefault();             // the game never sees these buttons
      if (type === "pointerdown" && ZOOM.z > 1 && !ZOOM.own) {
        var g = toGame(e.clientX, e.clientY);
        drag = { x: g.x, y: g.y, cx: ZOOM.cx, cy: ZOOM.cy };
      }
    }, true);
  });
  window.addEventListener("pointermove", function (e) {
    if (!drag) return;
    var g = toGame(e.clientX, e.clientY);
    ZOOM.cx = drag.cx - (g.x - drag.x) / ZOOM.z;
    ZOOM.cy = drag.cy - (g.y - drag.y) / ZOOM.z;
    ZOOM.manualUntil = Date.now() + 4000;
    apply();
  }, true);
  window.addEventListener("pointerup", function () { drag = null; }, true);
  window.addEventListener("contextmenu", function (e) { if (e.target === canvas) e.preventDefault(); }, true);

  /* ---------- phone: pinch with two fingers on the game ---------- */
  var fingers = {};          // pointerId -> { x, y }  (only fingers that began on the game)
  var pinch = null;          // { a, b: the two pointer ids, d0, z0, wx, wy }

  function pairOf() {
    var ids = Object.keys(fingers);
    return ids.length >= 2 ? [ids[0], ids[1]] : null;
  }
  function midOf(p) {
    var A = fingers[p[0]], B = fingers[p[1]];
    var g = toGame((A.x + B.x) / 2, (A.y + B.y) / 2);
    return { x: g.x, y: g.y, d: Math.hypot(A.x - B.x, A.y - B.y) };
  }

  window.addEventListener("pointerdown", function (e) {
    if (e.pointerType !== "touch" || e.target !== canvas) return;
    fingers[e.pointerId] = { x: e.clientX, y: e.clientY };
    if (pinch) { e.stopPropagation(); return; }           // a third finger is ignored
    var pair = pairOf();
    if (!pair) return;
    e.stopPropagation();                                    // the second finger is not a tap
    ZOOM.pinched = Date.now();                              // a fight drops what the first finger started
    var m = midOf(pair);
    var w = ZOOM.toMap(m.x, m.y);                           // the map spot between the fingers
    pinch = { a: pair[0], b: pair[1], d0: Math.max(20, m.d), z0: ZOOM.z, wx: w.x, wy: w.y };
  }, true);

  window.addEventListener("pointermove", function (e) {
    if (!fingers[e.pointerId]) return;
    fingers[e.pointerId] = { x: e.clientX, y: e.clientY };
    if (!pinch || (String(e.pointerId) !== pinch.a && String(e.pointerId) !== pinch.b)) return;
    if (String(e.pointerId) === pinch.b) e.stopPropagation();
    var m = midOf([pinch.a, pinch.b]);
    zoomTo(pinch.z0 * m.d / pinch.d0, m.x, m.y);
    if (ZOOM.scene && !ZOOM.own) {                          // keep the map spot between the fingers under the fingers
      ZOOM.cx = pinch.wx - (m.x - W2) / ZOOM.z;
      ZOOM.cy = pinch.wy - (m.y - H2) / ZOOM.z;
      apply();
    }
    ZOOM.manualUntil = Date.now() + 2500;
  }, true);

  function lift(e) {
    if (!fingers[e.pointerId]) return;
    var wasSecond = pinch && String(e.pointerId) === pinch.b;
    delete fingers[e.pointerId];
    if (pinch && (String(e.pointerId) === pinch.a || String(e.pointerId) === pinch.b)) {
      if (wasSecond) e.stopPropagation();
      pinch = null;                                         // a finger that stays down starts a new pinch with the next one
    }
  }
  window.addEventListener("pointerup", lift, true);
  window.addEventListener("pointercancel", lift, true);
  window.addEventListener("touchstart", function (e) {
    if (e.target === canvas && e.touches.length >= 2) e.stopPropagation();      // the second finger is not a tap
  }, true);

  /* ---------- every frame while zoomed: sort new things, follow the character ---------- */
  function focus(s) {
    if (s.mode !== undefined && s.cursor && s.actingHero !== undefined) {          // a fight
      if (s.mode === "move" || s.mode === "target") return { x: GRID.x(s.cursor.c), y: GRID.y(s.cursor.r) - 24 };
      var u = s.actingHero && s.actingHero.unit;
      return u ? { x: u.x, y: u.y - 24 } : null;
    }
    if (s.player && typeof s.player.x === "number") return { x: s.player.x, y: s.player.y - 20 };
    return null;
  }

  var lastW = 0;
  game.events.on("poststep", function () {
    if (ZOOM.z === 1) { lastW = 0; return; }
    var s = ZOOM.scene;
    if (!s || !s.sys.isActive() || current() !== s) { detach(); return; }
    var r = canvas.getBoundingClientRect();
    if (lastW && Math.abs(r.width - lastW) > lastW * 0.15) { lastW = 0; detach(); return; }   // a phone turned sideways
    lastW = r.width;
    sort(s);
    if (ZOOM.own || drag || pinch || Date.now() < ZOOM.manualUntil) { apply(); return; }
    var f = focus(s);
    if (f) {
      var sx = W2 + (f.x - ZOOM.cx) * ZOOM.z, sy = H2 + (f.y - ZOOM.cy) * ZOOM.z;
      var dx = sx < W * 0.3 ? sx - W * 0.3 : (sx > W * 0.7 ? sx - W * 0.7 : 0);
      var dy = sy < H * 0.3 ? sy - H * 0.3 : (sy > H * 0.7 ? sy - H * 0.7 : 0);
      ZOOM.cx += dx / ZOOM.z * 0.2;
      ZOOM.cy += dy / ZOOM.z * 0.2;
    }
    apply();
  });

  /* ---------- fight: taps on the board must be turned into map positions ---------- */
  ["onTap", "onHover"].forEach(function (name) {
    var orig = BattleScene.prototype[name];
    BattleScene.prototype[name] = function (p) {
      // p.x counts from the left edge of a wide screen: take that off first
      if (ZOOM.z === 1 || ZOOM.scene !== this || this.mode === "msg") return orig.call(this, { x: p.x - WIDE.ox, y: p.y });
      if (p.y < GRID.oy || p.y > GRID.oy + GRID.rows * GRID.tile) return;      // the bars and panels around the board
      var w = ZOOM.toMap(p.x - WIDE.ox, p.y);
      return orig.call(this, { x: w.x, y: w.y });
    };
  });
}
