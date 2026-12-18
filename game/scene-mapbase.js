// scene-mapbase.js - shared code for every walkable map (classroom, corridor, campus).
// A map scene calls this.setup(data, cfg) first, builds its world, then calls this.finish(data).
//
//   cfg = {
//     place:  { id: "classroom" | "room" | "corridor" | "campus", floor: 3 },
//     label:  "BLDG 2 - FLOOR 3",          // shown in the HUD
//     bounds: { x1, y1, x2, y2 },           // where the player's feet may go
//     scale:  3,                            // actor sprite scale
//     foot:   { w: 22, h: 12 },             // collision box under the feet
//     speed:  175                           // pixels per second
//   }

// Which scene shows which place. Used by Continue and by the battle.
const PLACE_SCENE = { classroom: "World", room: "Room", corridor: "Corridor", campus: "Campus", bldg9: "Bldg9", bldg6: "Bldg6", toilet: "Toilet", garden: "Garden", shoeshop: "ShoeShop", momocha: "Momocha", hall: "Hall" };
const DEFAULT_PLACE = { id: "classroom", floor: 3 };

// Who is on Teacher Supinij's side today: friends from her list who are not in your gang.
// The difficulty sets how many at most; if more are free, it is a surprise which ones.
function pickRivals(gang, level) {
  var free = D.historyBoss.rivals.filter(function (id) { return gang.indexOf(id) === -1; });
  while (free.length > level.rivals) free.splice(Math.floor(Math.random() * free.length), 1);
  return free;
}

class MapScene extends Phaser.Scene {
  setup(data, cfg) {
    UI.initKeys(this);
    this.cfg = cfg;
    this.cameras.main.setBackgroundColor("#0b1020");
    this.cameras.main.fadeIn(350, 0, 0, 0);
    this.dlg = null;
    this.pause = null;
    this.inventory = null;
    this.leaving = false;
    this.solids = [];
    this.interactables = [];
    this.hudObjs = [];
    this.goalUi = null;
    this.acc = 0;
    this.homes = {};       // friends who live on this map: id -> { x, y, shown, actor, ... }
    this.followers = [];   // gang members walking behind the leader
    this.joinPos = {};     // where a friend stood when they joined, so they run to the leader from there
    this.registry.set("place", cfg.place);
    this.stepT = 0;
    this.builtQ = GFX.q;   // the graphics level this map is drawn with
    this.zoomBack = 0;
    SND.music(cfg.music || "school");
  }

  finish(data) {
    var self = this;
    this.syncGang();
    this.makeDialogueUi();
    this.refreshHud();
    this.bubble = UI.text(this, 0, 0, "!", 14, "#1a1a24", { backgroundColor: "#ffd866", padding: { x: 7, y: 5 } })
      .setOrigin(0.5).setDepth(4500).setVisible(false);
    this.hint = UI.text(this, W / 2, 578, "", 9, UI.GOLD, { stroke: "#1a1a24", strokeThickness: 4 }).setOrigin(0.5).setDepth(4500).setScrollFactor(0);
    this.toastObj = null;
    this.hintSrc = null;

    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys("W,A,S,D");
    UI.pushKeys(this, function (k) { self.onKey(k); });
    this.input.on("pointerdown", function () { if (self.dlg) self.advance(); });
    if (data && data.keep) this.putBack(data.keep);
    this.handleResult(data);
  }

  // The player chose other graphics: build this map again, with everyone where they stood.
  rebuild() {
    var p = this.player, place = this.cfg.place;
    this.leaving = true;
    this.flushPlay();
    this.scene.restart({ floor: place.floor, room: place.room, quiet: true, keep: {
      x: p.x, y: p.y, flip: p.img.flipX, trail: this.trail.slice(),
      zoom: typeof ZOOM !== "undefined" && ZOOM.scene === this ? ZOOM.z : 1,
      followers: this.followers.map(function (f) { return { id: f.id, x: f.a.x, y: f.a.y, flip: f.a.img.flipX }; })
    } });
  }

  putBack(keep) {
    var place = function (a, q) {
      a.x = q.x; a.y = q.y;
      a.img.setFlipX(q.flip).setPosition(q.x, q.y).setDepth(q.y);
      a.shadow.setPosition(q.x, q.y - 1).setDepth(q.y - 1);
      if (a.tag) a.tag.setPosition(q.x, q.y - a.lift);
    };
    place(this.player, keep);
    this.trail = keep.trail;
    this.zoomBack = keep.zoom;                  // zoom.js forgets it when a map closes: given back on the first frame
    this.followers.forEach(function (f) {
      keep.followers.forEach(function (q) { if (q.id === f.id) place(f.a, q); });
    });
  }

  // Coming back from a battle
  handleResult(data) {
    if (data && data.intro) {
      SND.sfx("bell");
      this.openDialog(D.text.intro);
    } else if (data && data.result === "won") {
      var who = data.boss;
      // what they say, who hands over the bill, what you did
      var end = {
        thanet:     [D.text.gangWin, "Thanet", "You cleared the Partimer Gangster! Tell BIG BOSS Sugus."],
        supinij:    [D.text.historyWin, "Teacher Supinij", "You passed history class!"],
        kongpandin: [D.text.englishWin, "Teacher Kongpandin", "You passed English class! And leg day."]
      }[who] || [D.text.winLines, "Teacher Nette", "Chapter 1 complete! More friends and chapters can be added in data.js."];
      var lines = end[0].slice(), payer = end[1];
      if (data.paid > 0) {
        lines.push(payer + " hands {me} the repair bill: " + data.paid + " gold.");
        lines.push("{me}: ...I gotta pay for it.");
      } else {
        lines.push("Nothing got broken. {me} is as surprised as everyone else.");
      }
      lines.push(end[2]);
      this.openDialog(lines);
      if (data.saved) this.toast("GAME SAVED");
    } else if (data && data.result === "ran") {
      this.openDialog((D.text.ranAway[data.boss] || D.text.ranAway.nette).slice());
    } else if (data && data.result === "lost") {
      this.openDialog({ supinij: D.text.historyLost, thanet: D.text.gangLost, kongpandin: D.text.englishLost }[data.boss] || D.text.lostWake);
    }
  }

  /* ---------------- actors ---------------- */
  makeActor(key, x, y, label, scale) {
    var shadow = this.add.ellipse(x, y - 1, 13 * scale, 4 * scale, 0x000000, 0.3).setDepth(y - 1);
    var img = this.add.image(x, y, key).setOrigin(0.5, 1).setScale(scale).setDepth(y);
    var lift = scale * Math.max(18, img.height) + 4;    // name tag height: higher for tall people
    var tag = label ? UI.text(this, x, y - lift, label, 8, "#ffffff", { stroke: "#1a1a24", strokeThickness: 4 })
      .setOrigin(0.5, 1).setDepth(4000) : null;
    return { key: key, x: x, y: y, img: img, shadow: shadow, tag: tag, scale: scale, lift: lift };
  }

  // Idle animation. Auto moves like a spring and sometimes just hops.
  idle(a, spring) {
    var self = this;
    if (spring) {
      this.tweens.add({ targets: a.img, scaleY: a.scale * 1.18, scaleX: a.scale * 0.9, duration: 260, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
      var hop = function () {
        self.time.delayedCall(Phaser.Math.Between(1500, 3200), function () {
          if (a.dead) return;
          var targets = [a.img];
          if (a.tag) targets.push(a.tag);
          self.tweens.add({ targets: targets, y: "-=26", duration: 230, yoyo: true, ease: "Quad.easeOut" });
          hop();
        });
      };
      hop();
    } else {
      this.tweens.add({
        targets: a.img, scaleY: a.scale * 1.05, duration: 700 + Phaser.Math.Between(0, 400),
        yoyo: true, repeat: -1, ease: "Sine.easeInOut", delay: Phaser.Math.Between(0, 500)
      });
    }
  }

  makePlayer(x, y) {
    var id = this.leaderId();
    this.player = this.makeActor(id, x, y, D.heroes[id].name, this.cfg.scale);
    this.walkT = 0;
    // the leader's recent path; the gang follows it. It starts as a line trailing off behind the leader (down and to the left),
    // so friends who join before you have walked anywhere already stand apart, with their name tags readable.
    var b = this.cfg.bounds;
    var seed = null;
    // the first direction where the whole line is free of walls and furniture
    [[-3, 3], [3, 3], [0, 3], [-3, 0], [3, 0], [-3, -3], [3, -3], [0, -3]].some(function (d) {
      var line = [];
      for (var j = 60; j >= 1; j--) line.push({ x: Phaser.Math.Clamp(x + d[0] * j, b.x1, b.x2), y: Phaser.Math.Clamp(y + d[1] * j, b.y1, b.y2) });
      if (line.some(function (q) { return this.blocked(q.x, q.y); }, this)) return false;
      // near the edge of a map the line gets squashed: skip it if two friends would stand on each other
      for (var k = 11; k <= 33; k += 11) {
        var u = line[60 - k], w = line[60 - k - 11];
        if (Math.abs(u.x - w.x) <= 24 && Math.abs(u.y - w.y) <= 14) return false;
      }
      seed = line;
      return true;
    }, this);
    this.trail = seed || [];
    this.trail.push({ x: x, y: y });
  }

  /* ---------------- who you play as ---------------- */
  // The chosen main character, as long as they are still in the gang.
  leaderId() {
    var l = this.registry.get("leader") || "pk";
    var rec = this.registry.get("recruited");
    return rec.indexOf(l) !== -1 ? l : rec[0];
  }

  // everyone in the gang, the main character first
  gangIds() {
    var leader = this.leaderId();
    return [leader].concat(this.registry.get("recruited").filter(function (id) { return id !== leader; }));
  }

  setLeader(id) {
    var old = this.leaderId();
    if (id === old || this.gangIds().indexOf(id) === -1 || D.heroes[id].playable === false) return false;     // a friend who is not a main character cannot lead
    this.registry.set("leader", id);
    // the new one steps to the front; the old one takes their place in the line
    this.dress(this.player, id);
    this.followers.forEach(function (f) {
      if (f.id !== id) return;
      f.id = old;
      this.dress(f.a, old);
    }, this);
    this.syncGang();
    this.refreshHud();
    SAVE.autosave(this.registry);
    VOICE.say(id, "join", "hello");
    return true;
  }

  // change which character an actor on the map looks like
  dress(a, id) {
    a.key = id;
    a.img.setTexture(id);
    a.lift = a.scale * Math.max(18, a.img.height) + 4;
    a.tag.setText(D.heroes[id].name);
  }

  /* ---------------- the gang: homes, followers, kicking ---------------- */
  // A friend who lives on this map. They stand here until they join the gang.
  registerHome(id, x, y, opt) {
    this.homes[id] = { id: id, x: x, y: y, spring: !!(opt && opt.spring), shown: false, actor: null, solid: null, it: null };
  }

  showHome(h) {
    var self = this;
    var sc = this.cfg.scale;
    var n = D.npcs[h.id];
    h.actor = this.makeActor(h.id, h.x, h.y, n.label, sc);
    var w = Math.round(8.7 * sc), hh = 4 * sc;
    h.solid = { x: h.x - w / 2, y: h.y - hh, w: w, h: hh };
    this.solids.push(h.solid);
    h.it = { x: h.x, y: h.y, tag: "npc:" + h.id, name: "TALK TO " + n.label.toUpperCase(), top: h.y - h.actor.lift - sc * 4 + 4, act: function () { self.talkRecruit(h.id); } };
    this.interactables.push(h.it);
    this.idle(h.actor, h.spring);
    h.shown = true;
  }

  hideHome(h) {
    var a = h.actor;
    a.dead = true;
    this.tweens.killTweensOf([a.img, a.tag]);
    a.img.destroy(); a.shadow.destroy(); a.tag.destroy();
    this.solids.splice(this.solids.indexOf(h.solid), 1);
    this.interactables.splice(this.interactables.indexOf(h.it), 1);
    h.actor = h.solid = h.it = null;
    h.shown = false;
  }

  // Make the map match the gang: members who joined walk behind the leader,
  // friends who are not in the gang stand at their original spot.
  syncGang() {
    var self = this;
    var rec = this.registry.get("recruited");
    Object.keys(this.homes).forEach(function (id) {
      var h = self.homes[id];
      var inGang = rec.indexOf(id) !== -1;
      if (!inGang && !h.shown) self.showHome(h);
      else if (inGang && h.shown) { self.joinPos[id] = { x: h.x, y: h.y }; self.hideHome(h); }
    });
    // remove followers who left the gang
    var gang = this.gangIds().slice(1);          // everyone except the one you play as
    this.followers = this.followers.filter(function (f) {
      if (gang.indexOf(f.id) !== -1) return true;
      f.a.img.destroy(); f.a.shadow.destroy(); f.a.tag.destroy();
      return false;
    });
    // add followers who joined
    gang.forEach(function (id) {
      if (self.followers.some(function (f) { return f.id === id; })) return;
      var p = self.joinPos[id] || { x: self.player.x, y: self.player.y };
      var a = self.makeActor(id, p.x, p.y, D.heroes[id].name, self.cfg.scale);
      self.followers.push({ id: id, a: a, walkT: 0 });
    });
    this.followers.sort(function (f, g) { return gang.indexOf(f.id) - gang.indexOf(g.id); });
  }

  // Kick a friend out. They go back to their original spot and can rejoin.
  kickMember(id) {
    var rec = this.registry.get("recruited");
    var i = rec.indexOf(id);
    if (i === -1 || id === this.leaderId()) return false;
    rec.splice(i, 1);
    this.registry.set("recruited", rec);
    this.syncGang();
    this.refreshHud();
    SAVE.autosave(this.registry);
    return true;
  }

  moveFollowers(delta) {
    var tr = this.trail;
    var p = this.player;
    var last = tr[tr.length - 1];
    if (Math.hypot(p.x - last.x, p.y - last.y) >= 4) {
      tr.push({ x: p.x, y: p.y });
      if (tr.length > 300) tr.shift();
    }
    var sc = this.cfg.scale;
    var self = this;
    var run = Math.max(240, (this.cfg.speed || 175) * 1.35) * (this.running ? 1.7 : 1);   // keep up with the leader
    this.followers.forEach(function (f, i) {
      var t = tr[Math.max(0, tr.length - 1 - (i + 1) * 11)];      // 11 steps (about 44px) between friends
      var a = f.a;
      var dx = t.x - a.x, dy = t.y - a.y;
      var d = Math.hypot(dx, dy);
      var moving = d > 1.5;
      if (moving) {
        var step = Math.min(d, run * delta / 1000);
        // friends are not ghosts: walls and furniture stop them like they stop you (they slide along, and catch up if stuck)
        var nx = a.x + dx / d * step, ny = a.y + dy / d * step;
        var ox = a.x, oy = a.y;
        if (!self.blocked(nx, a.y)) a.x = nx;
        if (!self.blocked(a.x, ny)) a.y = ny;
        // creeping along a wall counts as stuck too, not only standing dead still (else they jog on the spot)
        f.stuck = Math.abs(a.x - ox) + Math.abs(a.y - oy) > step * 0.25 ? 0 : (f.stuck || 0) + delta;
        if (f.stuck > 700 || d > 700) { a.x = t.x; a.y = t.y; f.stuck = 0; }
        if (Math.abs(dx) > 0.5) a.img.setFlipX(dx < 0);
        f.walkT += delta / 1000;
      }
      // Auto walks like a spring: a bigger bounce than everyone else
      var bob = moving ? -Math.abs(Math.sin(f.walkT * 12)) * (1 + sc) * (f.id === "auto" ? 2.4 : 1) : 0;
      a.img.setPosition(a.x, a.y + bob).setDepth(a.y);
      a.shadow.setPosition(a.x, a.y - 1).setDepth(a.y - 1);
      a.tag.setPosition(a.x, a.y + bob - a.lift);
      a.tag.setVisible(Math.abs(a.x - p.x) > 24 || Math.abs(a.y - p.y) > 14);   // no two names on one spot
    });
  }

  /* ---------------- HUD ---------------- */
  refreshHud() {
    this.hudObjs.forEach(function (o) { o.destroy(); });
    this.hudObjs = [];
    var self = this;
    var add = function (o, d) { o.setDepth(d || 5001).setScrollFactor(0); self.hudObjs.push(o); return o; };
    add(UI.panel(this, 8, 6, W - 16, 44), 5000);
    var ids = this.gangIds();
    // each friend takes as much room as their name needs; a full gang of long names gets smaller letters
    var names = ids.map(function (id) {
      return add(UI.text(self, 0, 28, D.heroes[id].name.toUpperCase(), 8, "#ffffff").setOrigin(0, 0.5));
    });
    var wide = names.reduce(function (sum, t) { return sum + t.width; }, 0);
    var fit = Math.min(1, (416 + DX - ids.length * 40) / wide);     // faces and names stop before the place name
    var x = 34;
    ids.forEach(function (id, i) {
      add(self.add.image(x, 28, id + "_face").setScale(2));
      names[i].setPosition(x + 22, 28).setScale(fit);
      x += 40 + names[i].width * fit;
    });
    add(UI.text(this, 446 + DX, 28, this.cfg.label || "", 8, "#9ec5ff").setOrigin(0, 0.5));
    add(self.add.image(630 + DW, 28, "coin").setScale(2));
    add(UI.text(this, 650 + DW, 28, String(this.registry.get("gold")), 11, UI.GOLD).setOrigin(0, 0.5));
    add(UI.text(this, 782 + DW, 28, "ESC", 8, UI.DIM).setOrigin(1, 0.5));
    // inventory and phone buttons (for the mouse and for fingers)
    [["a_bag", 714 + DW, INVENTORY], ["i_phone", 742 + DW, PHONE]].forEach(function (b) {
      var im = add(self.add.image(b[1], 28, b[0]).setScale(2), 5002);
      // a finger-sized area (14 x 22 before scaling: the two buttons are 28 apart on screen)
      im.setInteractive({ hitArea: new Phaser.Geom.Rectangle((im.width - 14) / 2, (im.height - 22) / 2, 14, 22),
                          hitAreaCallback: Phaser.Geom.Rectangle.Contains, useHandCursor: true });
      im.on("pointerdown", function () {
        if (!self.dlg && !self.leaving && self.keyStack.length === 1) b[2].open(self);
      });
    });
  }

  toast(msg) {
    if (this.toastObj) this.toastObj.destroy();
    var t = UI.text(this, W - 16, 60, msg, 9, "#7be08a", { backgroundColor: "#14142bdd", padding: { x: 8, y: 6 } })
      .setOrigin(1, 0).setDepth(5200).setScrollFactor(0);
    this.toastObj = t;
    this.tweens.add({ targets: t, alpha: 0, delay: 1500, duration: 500, onComplete: function () { t.destroy(); } });
  }

  // translated only when it changes, not every frame
  setHint(text) {
    if (text === this.hintSrc) return;
    this.hintSrc = text;
    this.hint.setText(text);
  }

  flushPlay() {
    if (this.acc > 0) {
      this.registry.set("playMs", (this.registry.get("playMs") || 0) + this.acc);
      this.acc = 0;
    }
  }

  save() {
    this.flushPlay();
    if (SAVE.autosave(this.registry)) this.toast("GAME SAVED");
    SND.sfx("save");
  }

  // Talk to a friend. The first time, they join the party.
  talkRecruit(id) {
    var self = this;
    var rec = this.registry.get("recruited");
    var n = D.npcs[id];
    if (rec.indexOf(id) === -1) {
      if (rec.length >= D.maxParty) {
        this.openDialog([
          n.label + ": Your gang looks full already. Come back when there is room.",
          "The gang can have " + D.maxParty + " members at most. Open your phone (V), go to PARTY and press K to kick someone out."
        ]);
        return;
      }
      var met = this.registry.get("met") || [];
      var lines = met.indexOf(id) !== -1 && n.rejoin ? n.rejoin : n.first;
      VOICE.say(id, "hello");
      this.openDialog(lines, function () {
        SND.sfx("join");
        VOICE.say(id, "join");
        rec.push(id);
        self.registry.set("recruited", rec);
        if (met.indexOf(id) === -1) met.push(id);
        self.registry.set("met", met);
        self.syncGang();
        self.refreshHud();
        self.save();
      });
    } else {
      VOICE.say(id, "hello");
      this.openDialog(n.after);
    }
  }

  // Fade to another scene.
  goScene(key, data) {
    if (this.leaving) return;
    this.leaving = true;
    this.flushPlay();
    UI.go(this, key, data || {});
  }

  // The MEP Lab (Building 9, room 921): talk, then fight Teacher Nette.
  enterLab() {
    var self = this;
    var fight = function () { self.pickLineup(function () { self.startBattle({}); }); };
    if (this.registry.get("won")) {
      this.openDialog(D.text.labDoorWon, function () { LINEUP.ask(self, "FIGHT AGAIN?", "YES, FIGHT", fight); });
    } else {
      this.openDialog(D.text.labDoor, fight);
    }
  }

  // Phanurangsi, room 625: talk, then fight Teacher Supinij (and whoever is on her side).
  enterHistory() {
    var self = this;
    var again = !!this.registry.get("wonHistory");
    var rivals = pickRivals(this.registry.get("recruited"), D.difficulty[SETTINGS.data.difficulty] || D.difficulty.normal);
    var lines = (again ? D.text.historyDoorWon : D.text.historyDoor).slice();
    if (rivals.length) {
      rivals.forEach(function (id) { lines.push(D.historyBoss.joinLines[id]); });
      lines.push("They are not in your gang, so today they fight for her!");
    } else if (!again) {
      lines.push(D.text.historyAlone);
    }
    var fight = function () { self.pickLineup(function () { self.startBattle({ boss: "supinij", rivals: rivals }); }); };
    this.openDialog(lines, again ? function () { LINEUP.ask(self, "FIGHT AGAIN?", "YES, FIGHT", fight); } : fight);
  }

  // Building 2, room 224: talk, then fight Teacher Kongpandin.
  enterEnglish() {
    var self = this;
    var again = !!this.registry.get("wonGym");
    var fight = function () { self.pickLineup(function () { self.startBattle({ boss: "kongpandin" }); }); };
    this.openDialog((again ? D.text.englishDoorWon : D.text.englishDoor).slice(), again
      ? function () { LINEUP.ask(self, "FIGHT AGAIN?", "YES, FIGHT", fight); }
      : fight);
  }

  // before a fight: choose who acts first (nothing to choose when you are alone)
  pickLineup(go) {
    if (this.registry.get("recruited").length < 2) return go();
    LINEUP.open(this, go);
  }

  startBattle(data) {
    var self = this;
    this.leaving = true;
    this.flushPlay();
    this.cameras.main.flash(250, 255, 255, 255);
    this.time.delayedCall(220, function () { UI.go(self, "Battle", data); });
  }

  /* ---------------- dialogue box ---------------- */
  makeDialogueUi() {
    this.dlgObjs = [];
    var self = this;
    var add = function (o, d) { o.setDepth(d + 1600).setScrollFactor(0).setVisible(false); self.dlgObjs.push(o); return o; };   // above name tags
    add(UI.panel(this, 20, 446, W - 40, 142), 3000);
    this.namePanel = add(UI.panel(this, 40, 420, 150, 34), 3001);
    this.nameText = add(UI.text(this, 115, 437, "", 10, UI.GOLD).setOrigin(0.5), 3002);
    this.portPanel = add(UI.panel(this, 36, 466, 108, 104), 3001);
    this.portrait = add(this.add.image(90, 518, "pk_face").setScale(6), 3002);
    this.dlgText = add(UI.text(this, 164, 470, "", 12, "#ffffff", { wordWrap: { width: 590 + DW }, lineSpacing: 10 }), 3002);
    this.arrow = add(this.add.image(752 + DW, 566, "arrow").setScale(3), 3002);
    this.tweens.add({ targets: this.arrow, y: 572, duration: 380, yoyo: true, repeat: -1 });
    var skip = add(UI.text(this, 768 + DW, 458, TOUCH.on ? "SKIP >>  B" : "SKIP >>  ESC", 7, UI.GOLD, { backgroundColor: "#2a2a52", padding: { x: 5, y: 3 } }).setOrigin(1, 0), 3003);
    skip.setInteractive({ useHandCursor: true });
    skip.on("pointerdown", function () { self.skipDialog(); });
  }

  setDlgVisible(v) {
    this.dlgObjs.forEach(function (o) { o.setVisible(v); });
  }

  openDialog(lines, onDone) {
    var self = this;
    this.dlg = { lines: lines, i: 0, onDone: onDone || null, ctl: null };
    this.setDlgVisible(true);
    LINEUP.narrow(this, "talk", true);
    this.dlgHandler = function (k) {
      if (k === "ENTER" || k === "SPACE") self.advance();
      else if (k === "ESC") self.skipDialog();
    };
    UI.pushKeys(this, this.dlgHandler);
    this.showLine();
  }

  showLine() {
    var self = this;
    var d = this.dlg;
    var raw = d.lines[d.i].replace(/\{me\}/g, D.heroes[this.leaderId()].name);   // {me} = who you play as
    var m = /^([A-Za-z]{1,10}):\s*(.+)$/.exec(raw);
    var speaker = m ? m[1] : null;
    var text = m ? m[2] : raw;
    var faceKey = speaker && this.textures.exists(speaker.toLowerCase() + "_face") ? speaker.toLowerCase() + "_face" : null;

    this.namePanel.setVisible(!!speaker);
    this.nameText.setVisible(!!speaker).setText(speaker === "Sugus" ? "BIG BOSS SUGUS" : (speaker ? speaker.toUpperCase() : ""));
    this.nameText.setScale(Math.min(1, 132 / Math.max(1, this.nameText.width)));     // long names shrink to fit the panel
    this.portPanel.setVisible(!!faceKey);
    this.portrait.setVisible(!!faceKey);
    if (faceKey) this.portrait.setTexture(faceKey);
    this.dlgText.setX(faceKey ? 164 : 48);
    this.dlgText.setWordWrapWidth(faceKey ? 590 + DW : 700 + DW);
    this.arrow.setVisible(false);
    d.ctl = UI.typewrite(this, this.dlgText, text, { speed: 22, onDone: function () { self.arrow.setVisible(true); } });
  }

  advance() {
    var d = this.dlg;
    if (!d) return;
    if (!d.ctl.done) { d.ctl.skip(); return; }
    d.i++;
    if (d.i >= d.lines.length) this.closeDialog(); else this.showLine();
  }

  // jump past the whole talk: whatever happens after it still happens (a friend joins, a fight starts)
  skipDialog() {
    if (!this.dlg) return;
    if (this.dlg.ctl) this.dlg.ctl.cancel();
    SND.sfx("back");
    this.closeDialog();
  }

  closeDialog() {
    UI.popKeys(this, this.dlgHandler);
    this.setDlgVisible(false);
    LINEUP.narrow(this, "talk", false);
    var cb = this.dlg.onDone;
    this.dlg = null;
    if (cb) cb();
  }

  /* ---------------- input + movement ---------------- */
  onKey(k) {
    if (this.leaving) return;
    if (k === "ENTER" || k === "SPACE") {
      var near = this.nearest();
      if (near) { SND.sfx("ok"); near.act(); }
    } else if (k === "ESC" || k === "P") {
      SND.sfx("ok");
      this.openPause();
    } else if (k === "TAB") {
      INVENTORY.open(this);
    } else if ((k === "V" && !COOP.on) || k === "M") {   // in a room V is quick-chat
      PHONE.open(this);
    }
  }

  openPause(opt) {
    var self = this;
    this.flushPlay();
    this.pause = new PauseMenu(this, {
      mode: "world",
      app: opt && opt.app,
      getHeroIds: function () { return self.registry.get("recruited").slice(); },
      onClose: function () { self.pause = null; },
      onQuit: function () { self.leaving = true; UI.go(self, "Title"); }
    });
  }

  nearest() {
    var best = null;
    var bestD = this.cfg.reach || 62;
    var p = this.player;
    this.interactables.forEach(function (it) {
      var d = Phaser.Math.Distance.Between(p.x, p.y, it.x, it.y);
      if (d < bestD) { bestD = d; best = it; }
    });
    return best;
  }

  blocked(nx, ny) {
    var f = this.cfg.foot;
    var rx = nx - f.w / 2, ry = ny - f.h;
    for (var i = 0; i < this.solids.length; i++) {
      var s = this.solids[i];
      if (rx < s.x + s.w && rx + f.w > s.x && ry < s.y + s.h && ry + f.h > s.y) return true;
    }
    return false;
  }

  update(time, delta) {
    if (!this.player) return;
    if (this.zoomBack) { if (this.zoomBack !== 1) ZOOM.by(this.zoomBack); this.zoomBack = 0; }
    // (not for the automatic lowering: that would interrupt someone who is walking)
    if (GFX.q !== this.builtQ && !GFX.auto && !this.leaving && !this.dlg && this.keyStack.length === 1) return this.rebuild();
    this.acc += delta;
    if (this.acc > 5000) this.flushPlay();
    var p = this.player;
    var b = this.cfg.bounds;
    var free = this.keyStack.length === 1 && !this.leaving;

    var moving = false;
    if (free) {
      var dx = 0, dy = 0;
      if (this.cursors.left.isDown || this.keys.A.isDown) dx -= 1;
      if (this.cursors.right.isDown || this.keys.D.isDown) dx += 1;
      if (this.cursors.up.isDown || this.keys.W.isDown) dy -= 1;
      if (this.cursors.down.isDown || this.keys.S.isDown) dy += 1;
      if (dx && dy) { dx *= 0.7071; dy *= 0.7071; }
      this.running = this.cursors.shift.isDown;                  // hold SHIFT (or RUN) to run
      var sp = (this.cfg.speed || 175) * (this.running ? 1.7 : 1) * delta / 1000;
      var nx = Phaser.Math.Clamp(p.x + dx * sp, b.x1, b.x2);
      if (!this.blocked(nx, p.y)) p.x = nx;
      var ny = Phaser.Math.Clamp(p.y + dy * sp, b.y1, b.y2);
      if (!this.blocked(p.x, ny)) p.y = ny;
      moving = dx !== 0 || dy !== 0;
      if (dx < 0) p.img.setFlipX(true); else if (dx > 0) p.img.setFlipX(false);
    }
    this.walkT += moving ? delta / 1000 : 0;
    var bob = moving ? -Math.abs(Math.sin(this.walkT * 12)) * (1 + this.cfg.scale) * (p.key === "auto" ? 2.4 : 1) : 0;
    this.stepT = moving ? this.stepT + delta : 200;
    if (this.stepT > 270) { this.stepT = 0; SND.sfx("step"); }
    p.img.setPosition(p.x, p.y + bob).setDepth(p.y + 0.5);          // you are drawn in front of followers
    p.shadow.setPosition(p.x, p.y - 1).setDepth(p.y - 1);
    p.tag.setPosition(p.x, p.y + bob - p.lift);
    this.moveFollowers(delta);

    // interaction prompt
    var near = free ? this.nearest() : null;
    if (near) {
      this.setHint("SPACE: " + near.name);
      this.bubble.setVisible(true).setPosition(near.x, (near.top !== undefined ? near.top : near.y - 66) - 14 + Math.sin(time / 180) * 3);
    } else {
      this.setHint(this.cfg.idleHint || "");
      this.bubble.setVisible(false);
    }
    QUESTS.update(this, time);
  }
}
