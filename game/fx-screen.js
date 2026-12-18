// fx-screen.js - polish for the whole screen. Decoration only: no rule, number or callback changes.
//   * moving between places: cinema bars and a soft closing circle over the game's own fade, opening on arrival
//   * talk boxes, menus, panels and toasts slide or fade in, and end exactly where they always were
//   * a small shine when you get something: coins, boss drops, a quest step, a save

(function () {
  var GOLD = 0xffd866, warned = false;

  // decoration must never break the game: a mistake in here is reported once and skipped
  function safe(fn) {
    try { return fn(); } catch (e) {
      if (!warned) { warned = true; console.warn("fx-screen:", e); }
    }
  }
  function wrap(obj, name, make) {
    if (obj && typeof obj[name] === "function") obj[name] = make(obj[name]);
  }
  // in a fight everything obeys the FAST button
  function time(scene, ms) { return typeof scene.dur === "function" ? scene.dur(ms) : ms; }

  /* ================= between two places ================= */
  // Ordinary page parts over the game's canvas: they stay put while one scene closes and the next opens,
  // they cover the painted sides of a wide screen too, and they never take a tap.
  var veil = null;

  function part(parent, css) {
    var e = document.createElement("div");
    e.style.cssText = "position:absolute;pointer-events:none;" + css;
    parent.appendChild(e);
    return e;
  }
  function move(el, from, to, ms, easing) {
    el.animate([from, to], { duration: ms, easing: easing, fill: "both" });
  }
  // lay the veil exactly over the game's canvas, wherever that is now
  function fit(root) {
    var r = game.canvas.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    root.style.left = r.left + "px";
    root.style.top = r.top + "px";
    root.style.width = r.width + "px";
    root.style.height = r.height + "px";
    return true;
  }
  function dropVeil() {
    if (!veil) return;
    clearTimeout(veil.timer);
    veil.root.remove();
    veil = null;
  }

  var SHUT = {
    top: { transform: "translateY(0)" }, bottom: { transform: "translateY(0)" },
    iris: { transform: "scale(0.6)", opacity: 1 }
  };
  var OPEN = {
    top: { transform: "translateY(-102%)" }, bottom: { transform: "translateY(102%)" },
    iris: { transform: "scale(3)", opacity: 0 }
  };

  function curtainClose() {
    dropVeil();
    if (typeof game === "undefined" || !game.canvas || !document.body.animate) return;
    var root = document.createElement("div");
    root.id = "fxveil";
    root.style.cssText = "position:fixed;overflow:hidden;pointer-events:none;";
    if (!fit(root)) return;
    var v = veil = { root: root, opening: false, timer: 0 };
    if (!FX.low) {
      v.iris = part(root, "left:-50%;top:-50%;width:200%;height:200%;background:radial-gradient(circle closest-side," +
        "rgba(5,7,15,0) 30%,rgba(5,7,15,0.75) 55%,#05070f 86%);");
      move(v.iris, OPEN.iris, SHUT.iris, 270, "ease-in");
    }
    v.top = part(root, "left:0;right:0;top:0;height:11%;background:#05070f;border-bottom:1px solid rgba(255,216,102,0.35);");
    v.bottom = part(root, "left:0;right:0;bottom:0;height:11%;background:#05070f;border-top:1px solid rgba(255,216,102,0.35);");
    move(v.top, OPEN.top, SHUT.top, 250, "ease-out");
    move(v.bottom, OPEN.bottom, SHUT.bottom, 250, "ease-out");

    // under the touch pad, so the buttons never disappear
    var frame = document.getElementById("wrap"), pad = document.getElementById("pad");
    if (frame && pad && pad.parentNode === frame) frame.insertBefore(root, pad);
    else document.body.appendChild(root);

    v.timer = setTimeout(curtainOpen, 1600);        // never stays shut, whatever happens to the next screen
  }

  function curtainOpen() {
    safe(function () {
      var v = veil;
      if (!v || v.opening) return;
      v.opening = true;
      clearTimeout(v.timer);
      fit(v.root);          // a phone may have gone full screen or been turned meanwhile
      move(v.top, SHUT.top, OPEN.top, 460, "ease-in-out");
      move(v.bottom, SHUT.bottom, OPEN.bottom, 460, "ease-in-out");
      if (v.iris) move(v.iris, SHUT.iris, OPEN.iris, 480, "ease-out");
      v.timer = setTimeout(dropVeil, 520);
    });
  }

  wrap(UI, "go", function (old) {
    return function (scene, key) {
      var r = old.apply(this, arguments);           // the sound, the locked keys, the fade and the start: unchanged
      safe(function () {
        // the flag film and the title screen open in their own way (the title has its own film bars)
        if (key === "Flag" || key === "Title") return;
        var next = scene.scene.get(key);
        if (!next || !next.events) return;
        curtainClose();
        next.events.off("create", curtainOpen);
        next.events.once("create", curtainOpen);
      });
      return r;
    };
  });

  /* ================= things arriving on screen ================= */
  // which of x / y / alpha a tween of the game's own is already driving: those are left to it
  function busy(scene, o) {
    var out = { x: false, y: false, alpha: false };
    scene.tweens.getTweensOf(o).forEach(function (tw) {
      if (!tw.data || !tw.data.length) { out.x = out.y = out.alpha = true; return; }
      tw.data.forEach(function (d) { if (out.hasOwnProperty(d.key)) out[d.key] = true; });
    });
    return out;
  }

  // Slide from (dx, dy) and fade up. The offset is ADDED to where the thing is, frame by frame, and taken
  // away again, so whatever else moves it (the side shift for menus, a shake) keeps working.
  function enter(scene, list, opt) {
    if (!scene || !scene.tweens || !list || !list.length) return;
    var items = [];
    list.forEach(function (o) {
      if (!o || !o.scene || o.__fxIn || o.visible === false || !(o.alpha > 0)) return;
      var rect = o.type === "Rectangle";
      if (rect && o.fillAlpha < 0.01) return;       // an invisible button: it stays where the finger expects it
      var b = busy(scene, o), still = rect && o.width >= W;     // a dark sheet over everything only fades
      o.__fxIn = true;
      items.push({ o: o, base: o.alpha, last: o.alpha, fade: !b.alpha, ax: 0, ay: 0,
        dx: still || b.x ? 0 : (opt.dx || 0), dy: still || b.y ? 0 : (opt.dy || 0) });
    });
    if (!items.length) return;

    var ms = time(scene, opt.ms || 180), t = 0;
    function place(k) {
      var e = 1 - Math.pow(1 - k, 3);
      items.forEach(function (it) {
        var o = it.o;
        if (!o.scene) return;                       // destroyed meanwhile (the menu was redrawn or closed)
        var x = Math.round(it.dx * (1 - e)), y = Math.round(it.dy * (1 - e));
        if (x !== it.ax) { o.x += x - it.ax; it.ax = x; }
        if (y !== it.ay) { o.y += y - it.ay; it.ay = y; }
        if (it.fade) {
          if (Math.abs(o.alpha - it.last) > 0.002) it.fade = false;      // the game changed it: theirs now
          else {
            // never quite 0, or a tap would miss it
            o.alpha = k >= 1 ? it.base : it.base * (0.02 + 0.98 * e);
            it.last = o.alpha;
          }
        }
        if (k >= 1) o.__fxIn = false;
      });
    }
    place(0);
    var stop = FX.live(scene, function (now, delta) {
      t += delta;
      var k = Math.min(1, t / ms);
      safe(function () { place(k); });
      if (k >= 1) stop();
    });
  }

  // what a call put on the screen: everything that was not there before, on the given layers
  function snapshot(scene) { return new Set(scene.children.list); }
  function added(scene, before, lo, hi) {
    return scene.children.list.filter(function (o) { return !before.has(o) && o.depth >= lo && o.depth <= hi; });
  }

  // Wrap something that opens a menu or a panel. Only the opening is wrapped, never the redraws, so
  // moving the cursor does not make anything flicker.
  //   sceneOf(this, args), when(this, args) = is it really opening, after(scene, newThings)
  function opener(obj, name, sceneOf, lo, hi, opt, when, after) {
    wrap(obj, name, function (old) {
      return function () {
        var self = this, args = arguments;
        var scene = null, before = null;
        safe(function () {
          scene = sceneOf(self, args);
          if (scene && (!when || when(self, args))) before = snapshot(scene);
        });
        var r = old.apply(this, args);
        if (before) safe(function () {
          var things = added(scene, before, lo, hi);
          if (!things.length) return;
          enter(scene, things, opt);
          if (after) after(scene, things);
        });
        return r;
      };
    });
  }
  function itself(self) { return self; }
  function first(self, args) { return args[0]; }

  var MENU = { dy: 12, ms: 180 };
  if (typeof INVENTORY !== "undefined") opener(INVENTORY, "open", first, 6100, 6110, MENU, function (s, a) { return !a[0].inventory; });
  if (typeof QUESTS !== "undefined") {
    opener(QUESTS, "menu", first, 5300, 5310, MENU);
    opener(QUESTS, "ring", first, 5300, 5310, { dy: -24, ms: 260 });      // the call drops in from above
  }
  if (typeof LINEUP !== "undefined") {
    opener(LINEUP, "open", first, 5300, 5310, MENU);
    opener(LINEUP, "ask", first, 5300, 5310, MENU);
  }
  if (typeof MapScene !== "undefined") opener(MapScene.prototype, "openPause", itself, 6000, 6010, MENU);
  if (typeof MomochaScene !== "undefined") opener(MomochaScene.prototype, "openShop", itself, 5100, 5110, MENU);
  if (typeof BattleScene !== "undefined") {
    opener(BattleScene.prototype, "openPause", itself, 6000, 6010, MENU);
    opener(BattleScene.prototype, "showBill", itself, 500, 510, { dy: 16, ms: 240 });
    opener(BattleScene.prototype, "showDrops", itself, 520, 530, { dy: 16, ms: 240 }, null, dropShine);
  }

  // a page of the pause menu (PARTY, SETTINGS, the map ...) when it is picked from the list
  if (typeof PauseMenu !== "undefined") {
    wrap(PauseMenu.prototype, "open", function (old) {
      return function () {
        var r = old.apply(this, arguments);
        var menu = this;
        // the page, and the little menu some pages have (SETTINGS, QUESTS)
        safe(function () { enter(menu.scene, menu.content.concat(menu.sub ? menu.sub.texts : []), { dy: 8, ms: 160 }); });
        return r;
      };
    });
    // saving from the pause menu: the slot you saved to glints
    wrap(PauseMenu.prototype, "doSave", function (old) {
      return function () {
        var r = old.apply(this, arguments);
        var menu = this;
        safe(function () {
          if (!menu.toast || menu.toast.color !== "#7be08a") return;
          var y = 134 + menu.slotSel * 84 + 36;
          shine(menu.scene, 256 + DX + 24, y - 24, { depth: 8200, size: 0.7 });
          shine(menu.scene, 736 + DX - 40, y + 14, { depth: 8200, size: 0.7 });
        });
        return r;
      };
    });
  }

  // the title screen's pages (its main menu has its own entrance)
  if (typeof TitleScene !== "undefined") {
    var T = TitleScene.prototype;
    var turnTo = function (state) { return function (s) { return s.state !== state; }; };
    opener(T, "openStory", itself, 20, 60, MENU);
    opener(T, "openHero", itself, 20, 60, MENU);
    opener(T, "openHow", itself, 20, 60, MENU);
    opener(T, "openSettings", itself, 20, 60, MENU, turnTo("settings"));      // changing a setting redraws it
    opener(T, "openSlots", itself, 20, 60, MENU, turnTo("slots"));
    opener(T, "askConfirm", itself, 20, 60, { dy: 10, ms: 150 });
  }

  // the talk box rises into place when a talk starts (not between two lines, or two talks in a row)
  if (typeof MapScene !== "undefined") {
    wrap(MapScene.prototype, "openDialog", function (old) {
      return function () {
        // the mark lives on dlgObjs, which is made anew on every visit
        var fresh = !this.dlg && !!this.dlgObjs && this.dlgObjs.fxShut !== this.time.now;
        var r = old.apply(this, arguments);
        var s = this;
        if (fresh) safe(function () {
          if (!s.dlg || !s.dlgObjs) return;
          enter(s, s.dlgObjs.filter(function (o) { return o !== s.arrow; }), { dy: 14, ms: 170 });
        });
        return r;
      };
    });
    wrap(MapScene.prototype, "closeDialog", function (old) {
      return function () {
        if (this.dlgObjs) this.dlgObjs.fxShut = this.time.now;
        return old.apply(this, arguments);
      };
    });
  }

  // the phone comes out of the pocket. Only its see-through-ness changes: the video box is placed by
  // measuring the phone, so nothing may move it.
  if (typeof PHONE !== "undefined") {
    wrap(PHONE, "open", function (old) {
      return function () {
        var was = !!PHONE.el;
        var r = old.apply(this, arguments);
        safe(function () {
          if (!was && PHONE.el && PHONE.el.animate) PHONE.el.animate([{ opacity: 0.1 }, { opacity: 1 }], { duration: 180, easing: "ease-out" });
        });
        return r;
      };
    });
  }

  /* ================= the shine ================= */
  // a soft flash, a four-point glint, a thin ring and a few gold flecks. Pinned to the screen.
  function shine(scene, x, y, opt) {
    var depth = opt.depth, size = opt.size || 1;
    FX.tex(scene);
    FX.flash(scene, x, y, { tint: 0xffe9a8, from: 0.15, to: 0.6 * size, ms: time(scene, 340), a: 0.22, depth: depth }).setScrollFactor(0);
    [[0.55, 0.035], [0.035, 0.42]].forEach(function (s) {
      var g = FX.glow(scene, x, y, { tint: 0xfff2c0, sx: s[0] * size * 0.3, sy: s[1] * size * 0.3, a: 0.85, depth: depth }).setScrollFactor(0);
      scene.tweens.add({ targets: g, scaleX: s[0] * size, scaleY: s[1] * size, duration: time(scene, 170), yoyo: true, ease: "Sine.easeOut",
        onComplete: function () { g.destroy(); } });
    });
    if (!FX.low) FX.ring(scene, x, y, { tint: GOLD, from: 0.06, to: 0.4 * size, ms: time(scene, 420), a: 0.55, depth: depth }).setScrollFactor(0);
    FX.emit(scene, x, y, { n: 10, tex: "fx_px", tint: [0xffffff, 0xfff2c0, GOLD], speed: [30, 95], drag: 1.6, gravity: 80,
      life: [time(scene, 380), time(scene, 700)], scale: [1.2, 0.3], spread: [6, 4], depth: depth, fixed: true });
  }

  // a little later, once the thing has arrived. (A screen that closes meanwhile drops its own timers.)
  function later(scene, ms, fn) {
    scene.time.delayedCall(time(scene, ms), function () { safe(fn); });
  }

  // glint on one of the pictures in the top bar ("coin", "a_bag")
  function shineHud(scene, key, ms) {
    later(scene, ms, function () {
      var o = (scene.hudObjs || []).filter(function (h) { return h.active && h.texture && h.texture.key === key; })[0];
      if (!o) return;
      SND.sfx("sparkle");
      shine(scene, o.x, o.y, { depth: 5050, size: 0.75 });      // under the menus
    });
  }

  // boss drops: the heading glints, then the new gear
  function dropShine(scene, things) {
    var y = scene.billTop + 26;
    later(scene, 160, function () {
      SND.sfx("sparkle");
      shine(scene, W / 2 - 108, y, { depth: 600 });
    });
    later(scene, 300, function () { shine(scene, W / 2 + 108, y, { depth: 600, size: 0.8 }); });
    var gear = things.filter(function (o) { return o.type === "Text" && o.style && o.style.color === "#7be08a"; })[0];
    if (!gear) return;
    later(scene, 520, function () {
      if (!gear.active) return;
      var half = gear.width / 2 + 10;
      shine(scene, gear.x - half, gear.y + gear.height / 2, { depth: 600, size: 0.7 });
      shine(scene, gear.x + half, gear.y + gear.height / 2, { depth: 600, size: 0.7 });
    });
  }

  if (typeof MapScene !== "undefined") {
    // toasts slide in from the side; saving and quest steps glint
    var GOOD = { "GAME SAVED": false, "DONE! GO BACK TO BIG BOSS.": true, "ONE DOWN, ONE TO GO.": true };   // true = with a sound
    wrap(MapScene.prototype, "toast", function (old) {
      return function (msg) {
        var r = old.apply(this, arguments);
        var s = this;
        safe(function () {
          var t = s.toastObj;
          if (!t) return;
          var x = t.x - t.width, y = t.y + t.height / 2;          // its left edge, where it ends up
          enter(s, [t], { dx: 28, ms: 220 });
          if (!GOOD.hasOwnProperty(msg)) return;
          later(s, 200, function () {
            if (s.toastObj !== t || !t.active) return;
            if (GOOD[msg]) SND.sfx("sparkle");
            shine(s, x, y, { depth: 8200, size: 0.65 });
          });
        });
        return r;
      };
    });

    // more gold than the last time the top bar was drawn (also after a fight): the coin glints
    var purse = null;
    wrap(MapScene.prototype, "refreshHud", function (old) {
      return function () {
        var r = old.apply(this, arguments);
        var s = this;
        safe(function () {
          var gold = s.registry.get("gold");
          if (purse !== null && gold > purse) shineHud(s, "coin", 420);
          purse = gold;
        });
        return r;
      };
    });
    // another game may be loaded from the title screen: its gold is not "new"
    if (typeof TitleScene !== "undefined") {
      wrap(TitleScene.prototype, "create", function (old) {
        return function () {
          purse = null;
          return old.apply(this, arguments);
        };
      });
    }
  }

  // BIG BOSS hands you something that goes in the bag
  if (typeof QUESTS !== "undefined") {
    var gift = function (name, got) {
      wrap(QUESTS, name, function (old) {
        return function (scene) {
          var before = null;
          safe(function () { before = QUESTS.state(scene.registry); });
          var r = old.apply(this, arguments);
          safe(function () {
            if (before && got(before, QUESTS.state(scene.registry))) shineHud(scene, "a_bag", 250);
          });
          return r;
        };
      });
    };
    gift("gift", function (a, b) { return !a.shades && !!b.shades; });
    gift("handIn", function (a, b) {
      return D.quests.some(function (job) { return a.jobs[job.id] !== "done" && b.jobs[job.id] === "done" && !!Object.keys(job.reward.items || {}).length; });
    });
  }
})();
