// story.js - cut-scenes that happen IN the game: you stop, the friends act it out on the map, then you play on.
// (Not videos.) Loads after anim-world.js, before main.js.
//
//   STORY.play(scene, steps, onEnd)   runs the steps one after another. While it runs you cannot walk or open menus,
//                                     and ESC (B on a phone) skips to the end.
//   Steps: { wait: ms } | { say: actor, text, ms } | { move: actor, to: [[x, y], ...], speed, act: "run" | "walk" }
//          { hop: actor, times } | { shake: ms } | { dialog: [lines] } | { all: [steps at the same time] }
//          { do: function () }
//   An "actor" is a puppet made with STORY.puppet(scene, key, x, y, label): the real character is hidden meanwhile.
//
//   Film tools (looks only):
//     { cam: [actors or {x,y}], z: 2, ms: 500 }   the camera moves in on them and keeps following (z: 1 = back to normal)
//     { bars: true | false }                      film bars and soft dark edges
//     { slow: 0.4 }                               slow motion (1 = normal speed)
//     { flash: 0xffffff, ms: 200 }   { mark: actor, text: "!!", color: "#ff5a4a", ms: 900 }   { music: "battle" }
// Everything runs from the scene's own update, so it can be skipped cleanly at any moment.

const STORY = {
  /* ---------------------------------------------------------------- the player */
  puppet: function (scene, key, x, y, label) {
    if (GFX.p.frames) FRAMES.ensure(scene, key);
    var a = scene.makeActor(key, x, y, label, scene.cfg.scale);
    a.fd = { d: "d", flip: false }; a.act = "idle"; a.t = 0; a.hopT = -1;
    scene.story.puppets.push(a);
    return a;
  },

  play: function (scene, steps, onEnd) {
    var st = scene.story;
    st.steps = steps.slice(); st.cur = null; st.onEnd = onEnd; st.on = true; st.waiting = false;
    st.keys = UI.pushKeys(scene, function (k) { if (k === "ESC") STORY.skip(scene); });
    st.slow = 1; st.film = []; st.cam = null; st.bars = null; st.vig = null; st.music = SND.wanted;
    if (typeof ZOOM !== "undefined") ZOOM.reset();
    SND.sfx("ok");
  },

  begin: function (scene) {
    scene.story = { on: false, puppets: [], bubbles: [], steps: [], cur: null };
    return scene.story;
  },

  skip: function (scene) { STORY.end(scene); },

  end: function (scene) {
    var st = scene.story;
    if (!st || !st.on) return;
    st.on = false;
    st.bubbles.forEach(function (b) { b.t.destroy(); });
    st.puppets.forEach(function (a) { a.img.destroy(); a.shadow.destroy(); if (a.tag) a.tag.destroy(); });
    st.bubbles = []; st.puppets = []; st.steps = []; st.cur = null;
    // the camera, the film bars, the music and the speed go back to normal (also when skipped)
    (st.film || []).forEach(function (o) { scene.tweens.killTweensOf(o); o.destroy(); });
    st.film = []; st.bars = st.vig = st.cam = null; st.slow = 1;
    if (typeof ZOOM !== "undefined") ZOOM.reset();
    if (st.music) SND.music(st.music);
    if (scene.hint) scene.hint.setDepth(4500);
    UI.popKeys(scene, st.keys);
    if (st.onEnd) st.onEnd();
  },

  // start one step: returns an object with tick(dt) -> true when finished
  step: function (scene, s) {
    var st = scene.story, t = 0;
    if (s.all) {
      var list = s.all.map(function (x) { return STORY.step(scene, x); });
      return { tick: function (dt) { list = list.filter(function (p) { return !p.tick(dt); }); return !list.length; } };
    }
    if (s.cam !== undefined) {
      var from = st.cam ? { z: st.cam.z, x: st.cam.x, y: st.cam.y } : { z: 1, x: W / 2, y: H / 2 };
      st.cam = { on: s.cam, to: s.z || 2, ms: s.ms || 500, t: 0, from: from, z: from.z, x: from.x, y: from.y, lift: s.lift === undefined ? 30 : s.lift };
      return { tick: function () { return true; } };
    }
    if (s.bars !== undefined) { STORY.bars(scene, s.bars); return { tick: function () { return true; } }; }
    if (s.slow !== undefined) { st.slow = s.slow; return { tick: function () { return true; } }; }
    if (s.music) { SND.music(s.music); return { tick: function () { return true; } }; }
    if (s.flash !== undefined) {
      var f = scene.add.rectangle(533, 300, 1100, 700, s.flash, 0.8).setScrollFactor(0).setDepth(8450);
      f.__film = true;
      st.film.push(f);
      scene.tweens.add({ targets: f, alpha: 0, duration: s.ms || 220 });
      return { tick: function () { return true; } };
    }
    if (s.mark) {                                               // a comic mark that pops over a head
      var m = UI.text(scene, s.mark.x + 30, s.mark.y - s.mark.lift - 12, s.text, 16, s.color || "#ff5a4a", { stroke: "#1a1a24", strokeThickness: 5, raw: true }).setOrigin(0.5, 1).setDepth(4650).setScale(0);
      st.film.push(m);
      scene.tweens.add({ targets: m, scale: 1, duration: 180, ease: "Back.easeOut" });
      scene.tweens.add({ targets: m, alpha: 0, delay: s.ms || 800, duration: 160 });
      return { tick: function () { return true; } };
    }
    if (s.wait) return { tick: function (dt) { t += dt; return t >= s.wait; } };
    if (s.say) {
      STORY.bubble(scene, s.say, s.text, s.ms || 900);
      return { tick: function (dt) { t += dt; return s.pass ? true : t >= (s.ms || 900); } };
    }
    if (s.move) {
      var a = s.move, i = 0, next = 0, path = s.to;
      return {
        tick: function (dt) {
          var left = (s.speed || 200) * dt / 1000;
          while (i < path.length && left > 0) {
            var dx = path[i][0] - a.x, dy = path[i][1] - a.y, d = Math.hypot(dx, dy);
            if (d > 0.5) a.fd = FRAMES.dir8(dx, dy);
            if (d <= left) { a.x = path[i][0]; a.y = path[i][1]; left -= d; i++; }
            else { a.x += dx / d * left; a.y += dy / d * left; left = 0; }
          }
          a.act = s.act || "walk";
          if (s.chatter) { next -= dt; if (next <= 0) { next = s.every || 800; STORY.bubble(scene, a, s.chatter[(t++) % s.chatter.length], 650); } }
          if (i >= path.length) { a.act = "idle"; return true; }
          return false;
        }
      };
    }
    if (s.hop) {
      var times = s.times || 1;
      return { tick: function (dt) { if (s.hop.hopT < 0) { if (!times) return true; times--; s.hop.hopT = 0; SND.sfx("move"); } return false; } };
    }
    if (s.shake) { scene.cameras.main.shake(s.shake, 0.008); SND.sfx("hit"); return { tick: function (dt) { t += dt; return t >= s.shake; } }; }
    if (s.dialog) {
      var done = false;
      scene.openDialog(s.dialog, function () { done = true; });
      return { tick: function () { return done; } };
    }
    s.do();
    return { tick: function () { return true; } };
  },

  // film bars slide in from above and below, and the edges of the picture get darker
  bars: function (scene, on) {
    var st = scene.story;
    if (!st.bars) {
      if (!on) return;
      var key = "story_vig";
      if (!scene.textures.exists(key)) {
        var c = scene.textures.createCanvas(key, 270, 150), x = c.getContext(), g = x.createRadialGradient(135, 75, 40, 135, 75, 160);
        g.addColorStop(0, "rgba(8,6,18,0)"); g.addColorStop(0.55, "rgba(8,6,18,0.18)"); g.addColorStop(1, "rgba(8,6,18,0.82)");
        x.fillStyle = g; x.fillRect(0, 0, 270, 150); c.refresh();
      }
      st.vig = scene.add.image(W / 2, H / 2, key).setDisplaySize(1070, 600).setScrollFactor(0).setDepth(8400).setAlpha(0);
      st.bars = [scene.add.rectangle(W / 2, -32, 1100, 64, 0x000000).setScrollFactor(0).setDepth(8500),
        scene.add.rectangle(W / 2, H + 32, 1100, 64, 0x000000).setScrollFactor(0).setDepth(8500)];
      st.vig.__film = "vig"; st.bars[0].__film = st.bars[1].__film = true;
      st.film.push(st.vig, st.bars[0], st.bars[1]);
    }
    scene.tweens.add({ targets: st.bars[0], y: on ? 30 : -32, duration: 380, ease: "Sine.easeInOut" });
    scene.tweens.add({ targets: st.bars[1], y: on ? H - 30 : H + 32, duration: 380, ease: "Sine.easeInOut" });
    scene.tweens.add({ targets: st.vig, alpha: on ? 1 : 0.55, duration: 500 });
  },

  // each frame: ease the camera towards whoever it is watching
  camera: function (scene, dt) {
    var c = scene.story.cam;
    if (!c || typeof ZOOM === "undefined") return;
    var x = 0, y = 0;
    c.on.forEach(function (a) { x += a.x / c.on.length; y += (a.y - c.lift) / c.on.length; });
    if (c.to <= 1) { x = W / 2; y = H / 2; }
    c.t += dt;
    var p = Math.min(1, c.t / c.ms), k = p * p * (3 - 2 * p);
    c.z = c.from.z + (c.to - c.from.z) * k;
    if (p < 1) { c.x = c.from.x + (x - c.from.x) * k; c.y = c.from.y + (y - c.from.y) * k; }
    else { var f = 1 - Math.pow(0.001, dt / 1000); c.x += (x - c.x) * f; c.y += (y - c.y) * f; }
    ZOOM.cine(scene, c.z, c.x, c.y);
    if (p >= 1 && c.to <= 1) scene.story.cam = null;
  },

  bubble: function (scene, a, text, ms) {
    var st = scene.story;
    st.bubbles = st.bubbles.filter(function (b) { if (b.a !== a) return true; b.t.destroy(); return false; });
    var t = UI.text(scene, a.x, a.y - a.lift - 16, text, 10, "#1a1a24", { backgroundColor: "#fff8e0", padding: { x: 6, y: 4 } }).setOrigin(0.5, 1).setDepth(4600);
    st.bubbles.push({ a: a, t: t, left: ms });
    SND.sfx("tick");
  },

  update: function (scene, delta) {
    var st = scene.story, dt = Math.min(60, delta || 16);
    if (!st || !st.on) return;
    if (!scene.dlg && scene.keyStack[scene.keyStack.length - 1] !== st.keys) return;   // a menu is open on top: hold still
    var wall = dt;
    dt *= st.slow;                                             // slow motion
    // the steps (a dialog on screen is waited for; it has its own keys)
    var guard = 0;
    while (st.on && guard++ < 6) {
      if (!st.cur) {
        if (!st.steps.length) { STORY.end(scene); return; }
        st.cur = STORY.step(scene, st.steps.shift());
      }
      if (!st.cur.tick(dt)) break;
      st.cur = null; dt = 0;
    }
    if (!st.on) return;
    STORY.camera(scene, wall);
    // draw the puppets and their speech bubbles
    var real = Math.min(60, delta || 16) * st.slow;
    st.puppets.forEach(function (a) {
      a.t += real;
      var moving = a.act === "walk" || a.act === "run", lift = 0;
      if (a.hopT >= 0) { a.hopT += real; if (a.hopT >= 300) a.hopT = -1; else lift = -Math.sin(a.hopT / 300 * Math.PI) * 18; }
      if (moving) lift = -Math.abs(Math.sin(a.t / 1000 * 14)) * 5;
      var n = moving ? Math.floor(a.t / (a.act === "run" ? 80 : 120)) % 4 : Math.floor(a.t / 450) % 2;
      var name = GFX.p.frames ? FRAMES.name(scene, a.key, a.fd.d, a.act, n) : "";
      if (name && a.img.texture.key !== name) a.img.setTexture(name);
      a.img.setFlipX(a.fd.flip).setPosition(a.x, a.y + lift).setDepth(a.y);
      // runners lean the way they go and kick up dust; standing ones breathe
      var lean = a.act === "run" && a.lastX !== undefined ? Math.max(-7, Math.min(7, (a.x - a.lastX) * 2)) : 0;
      a.img.setAngle(lean + (a.tilt || 0));
      var breathe = moving ? 0 : Math.sin(a.t / 420) * 0.018;
      a.img.setScale(scene.cfg.scale * (1 - breathe), scene.cfg.scale * (1 + breathe));
      if (a.act === "run" && a.t - (a.dustAt || 0) > 90) {
        a.dustAt = a.t; a.steps = (a.steps || 0) + 1;
        for (var i = 0; i < 2; i++) {
          var d = scene.add.rectangle(a.x + Math.random() * 14 - 7, a.y - 2, 6, 6, 0xd8cfb8, 0.9).setDepth(a.y - 2);
          st.film.push(d);
          scene.tweens.add({ targets: d, y: d.y - 8 - Math.random() * 14, x: d.x + Math.random() * 20 - 10, alpha: 0, scale: 0.3, duration: 340 });
        }
        if (a.steps % 2) SND.sfx("move");
      }
      a.lastX = a.x;
      a.shadow.setPosition(a.x, a.y - 1).setDepth(a.y - 1);
      if (a.tag) a.tag.setPosition(a.x, a.y + lift - a.lift);
    });
    st.bubbles = st.bubbles.filter(function (b) {
      b.left -= real;
      if (b.left <= 0) { b.t.destroy(); return false; }
      b.t.setPosition(b.a.x, b.a.y - b.a.lift - 16);
      return true;
    });
  },

  /* ---------------------------------------------------------------- scene 1: First and Note (room 233) */
  NOTE: { x: 700, y: 520, near: 125 },

  seen: function (reg, id) { return !!(reg.get("quests") || {})[id]; },
  mark: function (reg, id) { var q = Object.assign({}, reg.get("quests")); q[id] = true; reg.set("quests", q); },

  addNote: function (scene) {
    var p = STORY.NOTE;
    var a = scene.makeActor("note", p.x, p.y, "Note", scene.cfg.scale);
    scene.solids.push({ x: p.x - 13, y: p.y - 12, w: 26, h: 12 });
    scene.idle(a, false);
    scene.interactables.push({ x: p.x, y: p.y, name: "TALK TO NOTE", top: p.y - a.lift - 8, act: function () {
      scene.openDialog(STORY.seen(scene.registry, "noteChase") ? ["Note: I said I'm sorry already!"] : ["Note: OOB AMP..."]);
    } });
    scene.note = a;
    STORY.begin(scene);
  },

  // First has to be with you: the one you play as, or a friend behind you
  findFirst: function (scene) {
    if (scene.player && scene.player.key === "first") return { a: scene.player, who: "player" };
    var f = scene.followers.filter(function (x) { return x.id === "first"; })[0];
    if (f) return { a: f.a, who: "follower" };
    return null;
  },

  noteChase: function (scene) {
    var found = STORY.findFirst(scene);
    if (!found) return;
    var P = STORY.NOTE, real = found.a, noteReal = scene.note, st = scene.story;
    var show = function (a, on) { a.img.setVisible(on); a.shadow.setVisible(on); if (a.tag) a.tag.setVisible(on); };
    st.hidden = [real, noteReal];
    show(real, false); show(noteReal, false);
    var note = STORY.puppet(scene, "note", P.x, P.y, "Note");
    var first = STORY.puppet(scene, "first", real.x, real.y, "First");
    note.fd = FRAMES.dir8(first.x - note.x, first.y - note.y);
    first.fd = FRAMES.dir8(note.x - first.x, note.y - first.y);

    // First comes over to Note along the free aisles between the desks
    var side = first.x < P.x ? -1 : 1, come = [];
    if (Math.abs(first.y - P.y) > 30) come = [[975, first.y < 360 ? 305 : 405], [975, P.y]];
    come.push([P.x + (come.length ? 1 : side) * 75, P.y]);
    var loop = [[975, 520], [975, 305], [560, 305], [260, 305], [250, 405], [600, 405], [840, 405]];
    var caught = [840, 405];
    var oob = ["OOB AMP~", "OOB AMP OOB~!", "OOB! AMP!"];
    var end = { x: caught[0] + 46, y: caught[1] };

    STORY.play(scene, [
      // wide shot: the film starts while First walks up
      { bars: true }, { cam: [first, note], z: 1.35, ms: 900 },
      { move: first, to: come, speed: 190 },
      { do: function () { note.fd = FRAMES.dir8(first.x - note.x, 0); first.fd = FRAMES.dir8(note.x - first.x, 0); } },
      // close on Note, closer with every tease
      { cam: [note], z: 2.1, ms: 450 },
      { hop: note },
      { say: note, text: "OOB AMP~", ms: 800 },
      { cam: [note, first], z: 2.3, ms: 350 },
      { hop: note },
      { say: note, text: "OOB AMP OOB~!", ms: 800 },
      { cam: [note], z: 2.6, ms: 300 },
      { hop: note, times: 2 },
      { say: note, text: "OOB! AMP! OOB! AMP!", ms: 1100 },
      // hard cut to First: the anger lands in slow motion
      { music: "boss" }, { cam: [first], z: 2.9, ms: 220 }, { flash: 0xff3020, ms: 320 }, { slow: 0.55 },
      { all: [{ say: first, text: "!!!", ms: 900 }, { shake: 350 }, { mark: first, text: "!!", ms: 700 }, { do: function () { first.img.setTint(0xff8a80); } }] },
      { slow: 1 },
      { say: first, text: "NOTE!!", ms: 800 },
      // the chase: the camera runs with them
      { mark: note, text: "!", color: "#6ec1ff", ms: 600 }, { cam: [note, first, note], z: 1.75, ms: 500 },
      { all: [
        { move: note, to: loop.concat([[end.x, end.y]]), speed: 265, act: "run", chatter: oob, every: 900 },
        { move: first, to: [[P.x, P.y]].concat(loop.slice(0, -1), [[760, 405]]), speed: 248, act: "run", chatter: ["!!", "NOTE!!"], every: 1500 }
      ] },
      // the grab, in slow motion
      { cam: [first, note], z: 2.5, ms: 500 }, { slow: 0.35 },
      { move: first, to: [[end.x - 40, end.y]], speed: 260, act: "run" },
      { slow: 1 }, { flash: 0xffffff, ms: 260 },
      { do: function () { first.fd = FRAMES.dir8(1, 0); note.fd = FRAMES.dir8(-1, 0); first.img.clearTint(); SND.sfx("crash"); } },
      { all: [{ shake: 250 }, { hop: note }, { say: first, text: "GOT YOU!", ms: 900 }] },
      // the apology: quiet, the picture open for the words
      { do: function () { SND.music(scene.story.music || "school"); } }, { bars: false }, { cam: [first, note], z: 1.9, ms: 500, lift: -40 },
      { dialog: ["Note: Okay, okay! I'm sorry!", "First: ...Fine. Go.", "First lets Note go."] },
      // Note walks off and the camera pulls back
      { bars: true }, { cam: [note], z: 1, ms: 1100 },
      { move: note, to: [[975, 405], [975, 520], [P.x, P.y]], speed: 210 }
    ], function () {
      STORY.mark(scene.registry, "noteChase");
      show(noteReal, true);
      // First stays where they caught Note; a follower then walks back to you by themself
      real.x = caught[0]; real.y = caught[1];
      real.img.setPosition(real.x, real.y);
      real.shadow.setPosition(real.x, real.y - 1);
      if (real.tag) real.tag.setPosition(real.x, real.y - real.lift);
      show(real, true);
      st.hidden = null;
    });
  }
};

(function () {
  var oldNpcs = WorldScene.prototype.makeNpcs;
  WorldScene.prototype.makeNpcs = function () {
    this.story = null; this.note = null;
    oldNpcs.apply(this, arguments);
    STORY.addNote(this);
  };

  var oldUpdate = MapScene.prototype.update;
  MapScene.prototype.update = function (time, delta) {
    var r = oldUpdate.apply(this, arguments);
    var st = this.story;
    if (!st || !this.sys.isActive()) return r;
    if (st.on) {
      STORY.update(this, delta);
      if (st.on && st.hidden) st.hidden.forEach(function (a) { if (a.tag) a.tag.setVisible(false); });   // the walking code shows names again
      if (st.on && !this.dlg) { this.setHint("ESC: SKIP"); this.hint.setDepth(8600); this.bubble.setVisible(false); }   // above the film bars
    } else if (this.note && this.note.img.active && !COOP.on && this.keyStack.length === 1 && !this.leaving && this.player &&
               !STORY.seen(this.registry, "noteChase") && Math.hypot(this.player.x - STORY.NOTE.x, this.player.y - STORY.NOTE.y) < STORY.NOTE.near) {
      STORY.noteChase(this);
    }
    return r;
  };

  // no phone or bag in the middle of a scene (the buttons at the top of the screen are still there)
  [typeof PHONE !== "undefined" ? PHONE : null, typeof INVENTORY !== "undefined" ? INVENTORY : null].forEach(function (menu) {
    if (!menu) return;
    var open = menu.open;
    menu.open = function (scene) { if (scene && scene.story && scene.story.on) return; return open.apply(this, arguments); };
  });
})();
