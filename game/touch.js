// touch.js - on-screen controls for phones and tablets.
// They switch on by themselves when the device has a touch screen as its main input
// (or the first time the screen is touched). The pad sends the same key presses as a
// keyboard, so every scene works the same way with no extra code.
//
//  - The LEFT side of the screen is a floating stick: touch anywhere there and the stick
//    appears under your thumb, so you never have to aim at a small circle.
//  - Holding a direction keeps the key alive (so walking through a door keeps working) and
//    repeats it in menus (so you can scroll a long skill list by holding the stick).
//  - Buttons have a bigger invisible touch area than they look.

const TOUCH = { on: false };

(function () {
  var CODE = { UP: 38, DOWN: 40, LEFT: 37, RIGHT: 39, SPACE: 32, ENTER: 13, ESC: 27, TAB: 9, F: 70, K: 75, SHIFT: 16 };
  var KEY = { UP: "ArrowUp", DOWN: "ArrowDown", LEFT: "ArrowLeft", RIGHT: "ArrowRight", SPACE: " ", ENTER: "Enter", ESC: "Escape", TAB: "Tab", F: "f", K: "k", SHIFT: "Shift" };
  var CODESTR = { UP: "ArrowUp", DOWN: "ArrowDown", LEFT: "ArrowLeft", RIGHT: "ArrowRight", SPACE: "Space", ENTER: "Enter", ESC: "Escape", TAB: "Tab", F: "KeyF", K: "KeyK", SHIFT: "ShiftLeft" };
  var DIRS = ["LEFT", "RIGHT", "UP", "DOWN"];
  var held = {};       // name -> true while the finger is down
  var heldAt = {};     // name -> when it was first pressed
  var lastSent = {};   // name -> when we last sent a key event for it

  function send(name, type, repeat) {
    var ev = new KeyboardEvent(type, {
      key: KEY[name], code: CODESTR[name], keyCode: CODE[name], which: CODE[name],
      repeat: !!repeat, bubbles: true, cancelable: true
    });
    // some browsers (Safari) ignore keyCode in the constructor
    if (ev.keyCode !== CODE[name]) {
      Object.defineProperty(ev, "keyCode", { get: function () { return CODE[name]; } });
      Object.defineProperty(ev, "which", { get: function () { return CODE[name]; } });
    }
    window.dispatchEvent(ev);
  }

  function fire(name, down) {
    if (!!held[name] === down) return;
    held[name] = down;
    if (down) { heldAt[name] = lastSent[name] = Date.now(); send(name, "keydown", false); }
    else send(name, "keyup", false);
  }

  // Keeps held directions alive and repeats them like a real keyboard would.
  setInterval(function () {
    var now = Date.now();
    DIRS.forEach(function (n) {
      if (!held[n]) return;
      var age = now - heldAt[n];
      var since = now - lastSent[n];
      if (age > 380 && since >= 150) {          // a fresh press: menus move one step each time
        send(n, "keyup", false);
        send(n, "keydown", false);
        lastSent[n] = now;
      } else if (age <= 380 && since >= 100) {  // quiet refresh: a new scene still sees the key as held
        send(n, "keydown", true);
        lastSent[n] = now;
      }
    });
  }, 50);

  function releaseAll() {
    Object.keys(held).forEach(function (n) { if (held[n]) fire(n, false); });
    stickEnd();
    [].forEach.call(document.querySelectorAll("#btns button.down"), function (b) { b.classList.remove("down"); });
  }

  function enable() {
    if (TOUCH.on) return;
    TOUCH.on = true;
    document.body.classList.add("touch");
    window.dispatchEvent(new Event("resize"));   // let the game re-fit around the pad
  }

  // ---- the stick ----
  var pad = document.getElementById("pad");
  var zone = document.getElementById("zoneL");
  var stick = document.getElementById("stick");
  var knob = document.getElementById("knob");
  var stickId = null;
  var center = { x: 0, y: 0 };

  // put the stick's centre under the thumb (kept inside the pad)
  function placeStick(x, y) {
    var pr = pad.getBoundingClientRect();
    var s = stick.offsetWidth;
    var lx = Math.min(Math.max(x - pr.left - s / 2, 6), Math.max(6, pr.width - s - 6));
    var ly = Math.min(Math.max(y - pr.top - s / 2, 6), Math.max(6, pr.height - s - 6));
    stick.style.left = lx + "px";
    stick.style.top = ly + "px";
    stick.style.bottom = "auto";
    var r = stick.getBoundingClientRect();
    center.x = r.left + r.width / 2;
    center.y = r.top + r.height / 2;
  }

  function stickMove(e) {
    var s = stick.offsetWidth;
    var dx = e.clientX - center.x;
    var dy = e.clientY - center.y;
    var d = Math.hypot(dx, dy);
    var dead = s * 0.16;
    var max = s * 0.3;
    var kx = d > max ? dx / d * max : dx;
    var ky = d > max ? dy / d * max : dy;
    knob.style.transform = "translate(" + kx + "px," + ky + "px)";
    var ax = Math.abs(dx), ay = Math.abs(dy);
    fire("LEFT", dx < -dead && ax > ay * 0.45);
    fire("RIGHT", dx > dead && ax > ay * 0.45);
    fire("UP", dy < -dead && ay > ax * 0.45);
    fire("DOWN", dy > dead && ay > ax * 0.45);
  }

  function stickEnd() {
    stickId = null;
    knob.style.transform = "";
    stick.classList.remove("live");
    // back to the resting spot set in CSS
    stick.style.left = ""; stick.style.top = ""; stick.style.bottom = "";
    DIRS.forEach(function (n) { fire(n, false); });
  }

  zone.addEventListener("pointerdown", function (e) {
    e.preventDefault();
    if (stickId !== null) return;          // one thumb on the stick at a time
    stickId = e.pointerId;
    try { zone.setPointerCapture(e.pointerId); } catch (x) {}
    stick.classList.add("live");
    placeStick(e.clientX, e.clientY);
    stickMove(e);
  });
  zone.addEventListener("pointermove", function (e) { if (e.pointerId === stickId) stickMove(e); });
  zone.addEventListener("pointerup", function (e) { if (e.pointerId === stickId) stickEnd(); });
  zone.addEventListener("pointercancel", function (e) { if (e.pointerId === stickId) stickEnd(); });
  zone.addEventListener("lostpointercapture", function (e) { if (e.pointerId === stickId) stickEnd(); });

  // ---- buttons ----
  [].forEach.call(document.querySelectorAll("#btns button"), function (b) {
    var name = b.getAttribute("data-k");
    var id = null;
    b.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      if (id !== null) return;
      id = e.pointerId;
      try { b.setPointerCapture(e.pointerId); } catch (x) {}
      b.classList.add("down");
      fire(name, true);
      if (navigator.vibrate) { try { navigator.vibrate(8); } catch (x) {} }
    });
    var up = function (e) {
      if (e.pointerId !== id) return;
      id = null;
      b.classList.remove("down");
      fire(name, false);
    };
    b.addEventListener("pointerup", up);
    b.addEventListener("pointercancel", up);
    b.addEventListener("lostpointercapture", up);
  });

  // ---- keep the browser out of the way ----
  var inPhone = function (e) { return !!(e.target.closest && e.target.closest("#phoneShade")); };
  document.addEventListener("contextmenu", function (e) { if (e.target.tagName !== "INPUT") e.preventDefault(); });
  document.addEventListener("gesturestart", function (e) { e.preventDefault(); });   // iOS pinch zoom
  document.addEventListener("touchmove", function (e) { if (TOUCH.on && !inPhone(e)) e.preventDefault(); }, { passive: false });
  window.addEventListener("blur", releaseAll);
  document.addEventListener("visibilitychange", function () { if (document.hidden) releaseAll(); });

  // ---- full screen: a button on every device, and on a phone any tap goes back into it ----
  // (A browser only allows full screen after a tap or a click. An iPhone does not allow it for web pages
  //  at all: there you use Share > Add to Home Screen, and the game opens without the browser bars.)
  var turnedOff = false;     // you left full screen with the button: taps leave it that way
  var root = document.documentElement;
  var request = root.requestFullscreen || root.webkitRequestFullscreen;
  var installed = window.navigator.standalone || (window.matchMedia && window.matchMedia("(display-mode: fullscreen), (display-mode: standalone)").matches);

  function isFull() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  function lockLandscape() {
    if (!TOUCH.on) return;
    try {
      if (screen.orientation && screen.orientation.lock) screen.orientation.lock("landscape").catch(function () {});
    } catch (e) {}
  }
  function goFullscreen() {
    if (!request || isFull()) return;
    try {
      var p = request.call(root);
      if (p && p.then) p.then(lockLandscape).catch(function () {}); else lockLandscape();
    } catch (e) {}
  }
  function leaveFullscreen() {
    var ex = document.exitFullscreen || document.webkitExitFullscreen;
    if (ex) ex.call(document);
  }
  window.addEventListener("pointerup", function () { if (TOUCH.on && !turnedOff) goFullscreen(); });

  var full = document.createElement("button");
  full.id = "fullbtn";
  full.type = "button";
  full.tabIndex = -1;                  // Space and Enter belong to the game, never to this button
  full.setAttribute("aria-label", "Full screen");
  full.title = "Full screen";
  full.innerHTML = '<svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true">' +
    '<path d="M1 6V1h5M10 1h5v5M15 10v5h-5M6 15H1v-5" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
  full.style.cssText = "position:fixed;left:max(3px,env(safe-area-inset-left));bottom:max(3px,env(safe-area-inset-bottom));z-index:80;" +
    "width:28px;height:28px;padding:3px;box-sizing:border-box;background:rgba(11,16,32,.7);color:#f4e9c8;" +
    "border:2px solid rgba(244,233,200,.6);border-radius:6px;cursor:pointer;line-height:0;touch-action:manipulation;";
  ["pointerdown", "pointerup", "mousedown"].forEach(function (type) {
    full.addEventListener(type, function (e) { e.preventDefault(); e.stopPropagation(); });   // not a tap on the game
  });
  full.addEventListener("click", function () {
    if (isFull()) { turnedOff = true; leaveFullscreen(); }
    else { turnedOff = false; goFullscreen(); }
  });
  if (request && !installed) document.body.appendChild(full);

  // ---- auto detect ----
  var coarse = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
  if (coarse) enable();
  window.addEventListener("touchstart", enable, { passive: true, once: true });
})();
