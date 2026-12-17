// battle-extra.js - extra fight rules, added onto BattleScene (like battle-run.js and battle-turn.js).
//
//   COMBO          friends who hit the same enemy one after the other add a little damage each
//   LAST STAND     IMPOSSIBLE mode only: the last friend standing is saved once, everyone gets up,
//                  and the gang deals more damage (the enemies deal less) for the rest of the fight
//   HAND TRAINING  Duke gets +2 damage each time on Big Right Hand, until it reaches 32
//   THROW PEN      Keano throws his pen from far away. It lands on the floor: he must walk onto it
//   BLACKPCX       PK rides his scooter at an enemy, rams it, and rides back to where he started
//   PING PONG      Duke aims, charges and whacks a bouncing table tennis ball (friends can be hit too)
//
// The numbers are in D.battle (data.js).

Object.assign(BattleScene.prototype, {

  /* ================= combo and comeback ================= */
  // Called for every hit a friend lands (dmgEnemy). Returns the new damage.
  //   comeback:  +50% for the rest of the fight after the last stand
  //   combo:     +10% for each friend who has already hit this enemy since the enemies last moved (at most +30%)
  boostHit: function (a, e, n, opt) {
    var B = D.battle;
    if (!a || !this.isHero(a) || (opt && opt.plain)) return n;
    var self = this;
    if (this.comeback) {
      var up = Math.max(1, Math.round(n * B.comebackPower));
      n += up;
      this.notes.push("DESPERATE POWER: +" + up + " damage.");
    }
    e.chain = e.chain || [];
    var before = e.chain.filter(function (id) { return id !== a.id; }).length;
    if (e.chain.indexOf(a.id) < 0) e.chain.push(a.id);
    if (before > 0) {
      var more = Math.max(1, Math.round(n * Math.min(B.comboMax, before * B.comboStep)));
      n += more;
      this.notes.push("COMBO x" + (before + 1) + "! +" + more + " damage.");
      this.time.delayedCall(this.dur(420), function () { if (e.unit && !self.ended) self.shout(e, "COMBO x" + (before + 1) + "!", "#ffd866"); });
    }
    return n;
  },

  // the enemies' turns are coming: the chain starts again
  resetCombos: function () {
    this.foes().forEach(function (x) { x.chain = []; });
  },

  /* ================= IMPOSSIBLE: the last stand ================= */
  // Would this hit knock out the last friend standing? (once per fight, IMPOSSIBLE only)
  canLastStand: function (h, dmg) {
    return !!this.diff.lastStand && !this.lastStandUsed && h.hp - dmg <= 0 &&
      this.livingHeroes().every(function (x) { return x === h; });
  },

  lastStand: function (h, lines) {
    var self = this;
    var B = D.battle;
    this.lastStandUsed = true;
    this.comeback = true;
    lines.push(h.name + " is down to 1 HP... and is still standing!");
    this.shout(h, "LAST STAND!", "#ffd866");
    this.cameras.main.flash(this.dur(450), 255, 220, 120);
    this.cameras.main.shake(this.dur(350), 0.01);
    SND.sfx("boom");
    this.heroes.forEach(function (x) {
      var hp = Math.max(x.alive ? x.hp : 0, Math.ceil(x.maxHp * B.lastStandHp));
      if (!x.alive) {
        if (self.unitAt(x.c, x.r) || self.towerAt(x.c, x.r)) {     // somebody stands where they fell
          var spot = GRID.all()
            .filter(function (t) { return !GRID.isWall(t.c, t.r) && !self.unitAt(t.c, t.r) && !self.towerAt(t.c, t.r); })
            .sort(function (a, b) { return GRID.dist(x, a) - GRID.dist(x, b); })[0];
          if (spot) self.placeUnit(x, spot.c, spot.r);
        }
        x.alive = true;
        x.unit.img.setAlpha(1);
      }
      Object.assign(x, { hp: hp, burn: 0, hw: 0, scared: false, bored: false, stuck: 0, rage: x === h ? x.rage : 0 });
      self.fxHeal(x.unit, hp);
    });
    lines.push("LAST STAND! The whole gang gets back up with " + Math.round(B.lastStandHp * 100) + "% HP.");
    lines.push("DESPERATE POWER! Everyone deals " + Math.round(B.comebackPower * 100) + "% more damage now.");
    // a burst of power hits every enemy (never enough to knock one out)
    var keep = this.actor;
    this.actor = null;
    this.foes().forEach(function (x) {
      var n = Math.min(x.hp - 1, Math.round(x.maxHp * B.lastStandBlast));
      if (n > 0) self.dmgEnemy(x, n, { plain: true, blast: true });
    });
    this.actor = keep;
    lines.push("A burst of power hits every enemy: they lose " + Math.round(B.lastStandBlast * 100) + "% of their HP!");
    if (B.comebackFoe < 1) lines.push("The enemies are shaken. They hit less hard.");
    this.refreshBars();
    this.drawStrip();
  },

  /* ================= Duke: Hand Training ================= */
  handTrain: function (h, lines) {
    var B = D.battle;
    h.atk = Math.min(B.handMax, h.atk + B.handStep);
    this.fxHop(h.unit);
    this.shout(h, "HAND TRAINING!", "#ffd866");
    lines.push("Duke does push-ups on his giant right hand until the floor shakes.");
    lines.push(h.atk >= B.handMax ? "Big Right Hand is at FULL POWER: " + B.handMax + " damage!"
                                  : "Big Right Hand now hits for " + h.atk + "+ damage!");
  },

  /* ================= PK: BlackPCX ================= */
  // The free square next to the enemy that PK can ride to along a clear road (nearest first), or null.
  rideSpot: function (h, e) {
    var best = null;
    var limit = D.battle.pcxRide;
    this.reachFor(h, limit).forEach(function (n) {
      if (n.d >= 1 && GRID.dist(n, e) === 1 && (!best || n.d < best.d)) best = n;
    });
    return best;
  },

  // Like walkUnit, but fast, with the scooter under PK.
  rideUnit: function (state, path, bike, cb) {
    var self = this;
    var u = state.unit;
    var i = 0;
    var step = function () {
      if (i >= path.length) { cb(); return; }
      var p = path[i++];
      var x0 = u.x, y0 = u.y;
      var x1 = GRID.x(p.c), y1 = GRID.y(p.r);
      if (x1 !== x0) bike.setFlipX(x1 < x0);
      var t = { v: 0 };
      self.tweens.add({
        targets: t, v: 1, duration: self.dur(75),
        onUpdate: function () {
          self.setUnitPos(u, x0 + (x1 - x0) * t.v, y0 + (y1 - y0) * t.v);
          u.img.y = u.y - 16;                                  // PK sits on the scooter
          bike.setPosition(u.x, u.y + 2).setDepth(u.img.depth + (bike.front ? 0.5 : -0.5));
        },
        onComplete: function () {
          self.placeUnit(state, p.c, p.r);
          u.img.y = u.y - 16;
          bike.setPosition(u.x, u.y + 2).setDepth(u.img.depth + (bike.front ? 0.5 : -0.5));
          step();
        }
      });
    };
    step();
  },

  pcxAttack: function (h, e, lines, pow) {
    var self = this;
    var u = h.unit;
    var from = { c: h.c, r: h.r };
    var path = GRID.path(this.rideSpot(h, e));
    var back = path.slice(0, -1).reverse().concat([from]);
    var dmg = (h.atk + rnd(D.battle.pcxDamage, D.battle.pcxDamage + 3) + Math.min(path.length, 5)) * pow;
    var bike = this.add.image(u.x, u.y + 2, "pcx").setOrigin(0.5, 1).setScale(2.4).setDepth(u.img.depth - 0.5);
    this.shout(h, "BLACK PCX!", "#ffd866");
    SND.sfx("wind");
    lines.push("PK kicks the black PCX awake and rides straight at " + e.name + "!");
    this.rideUnit(h, path, bike, function () {
      SND.sfx("boom");
      lines.push("VROOOM! BANG! " + dmg + " damage! The tyres leave black marks on the floor.");
      self.addBill("Tyre marks (BlackPCX)", 5);
      self.melee(h, e, dmg);
      self.time.delayedCall(self.dur(300), function () { u.img.y = u.y - 16; });     // the lunge put PK back on the floor
      self.time.delayedCall(self.dur(480), function () {
        lines.push("Then PK rides back to where the ride started.");
        self.rideUnit(h, back, bike, function () {
          bike.destroy();
          self.setUnitPos(u, GRID.x(from.c), GRID.y(from.r));          // PK is on his own two feet again
          if (h.hw > 0) h.hw--;
          self.actor = null;
          self.endAction(lines);
        });
      });
    });
  },

  /* ================= Duke: Ping Pong, and Manggon's BB gun ================= */
  // Duke aims an arrow, charges it, and whacks a big table tennis ball. From then on it is just physics:
  // the ball flies, slows down, bounces off the walls and tables, and goes straight through everybody it meets, hurting each one.
  // Friends too: aim badly and the gang pays for it.

  // where the ball starts: the middle of Duke's square (the floor, seen from above)
  pingOrigin: function (h) {
    return { x: GRID.x(h.c), y: GRID.oy + h.r * GRID.tile + GRID.tile / 2 };
  },

  // How the ball of a skill behaves. The numbers are in data.js (D.battle): ping... for Duke, bb... for Manggon.
  ballKind: function (id) {
    var B = D.battle, p = id === "bbgun" ? "bb" : "ping";
    var k = { id: id, small: p === "bb" };
    ["SpeedMin", "SpeedMax", "Drag", "Bounce", "Radius", "Base", "Speed", "Min", "MaxHits", "Stop", "MaxTime"].forEach(function (n) { k[n] = B[p + n]; });
    return k;
  },

  // dx, dy = which way (length 1)
  ballNew: function (kind, x, y, dx, dy, pow) {
    var v = kind.SpeedMin + (kind.SpeedMax - kind.SpeedMin) * pow;
    return { kind: kind, x: x, y: y, vx: dx * v, vy: dy * v, r: kind.Radius, bounces: 0, t: 0, hitWall: false };
  },

  // The solid furniture as rectangles on the floor, taken from the sprites that are really on screen.
  // (The ball is drawn 8 pixels below its floor position, so the shapes move up by 8 to match what you see.)
  pingMakeRects: function () {
    var out = [];
    var add = function (img) {
      if (!img || !img.active) return;
      var w = img.displayWidth, h = img.displayHeight;
      // exactly the drawn sprite, in whole pixels (the same numbers on every screen of an online fight)
      out.push({ x0: Math.round(img.x - w / 2), x1: Math.round(img.x + w / 2), y0: Math.round(img.y - h - 8), y1: Math.round(img.y - 8) });
    };
    (this.tableImgs || []).forEach(add);
    if (this.tower) add(this.tower.img);
    this.pingRects = out;
  },

  // One small step of the ball (always BALL_STEP seconds, so an online fight comes out the same on every screen):
  // drag, move, bounce off the board edge and the tables, and off people.
  // cols = the people to bump into (null = walls only, for the dotted preview); onUnit(col, speed) = a new bump.
  BALL_STEP: 1 / 120,
  ballStep: function (b, cols, onUnit) {
    var dt = this.BALL_STEP;
    var T = GRID.tile;
    var r = b.r;
    var e = b.kind.Bounce;
    var f = 1 - b.kind.Drag * dt;
    var bounced = false;
    var bounce = function (nx, ny, rest) {
      var vn = b.vx * nx + b.vy * ny;
      if (vn >= 0) return false;
      b.vx -= (1 + rest) * vn * nx;
      b.vy -= (1 + rest) * vn * ny;
      return true;
    };
    b.vx *= f; b.vy *= f;
    b.x += b.vx * dt; b.y += b.vy * dt;
    b.t += dt;
    // the edge of the room
    var left = GRID.ox + r, right = GRID.ox + GRID.cols * T - r;
    var top = GRID.oy + r, bottom = GRID.oy + GRID.rows * T - r;
    if (b.x < left) { b.x = left; bounced = bounce(1, 0, e) || bounced; }
    if (b.x > right) { b.x = right; bounced = bounce(-1, 0, e) || bounced; }
    if (b.y < top) { b.y = top; bounced = bounce(0, 1, e) || bounced; }
    if (b.y > bottom) { b.y = bottom; bounced = bounce(0, -1, e) || bounced; }
    // tables, desks and the dog shocker: the ball hits the furniture itself (its drawn shape), not the whole square
    var rects = this.pingRects || [];
    for (var q = 0; q < rects.length; q++) {
      var w = rects[q];
      var px = Math.max(w.x0, Math.min(b.x, w.x1)), py = Math.max(w.y0, Math.min(b.y, w.y1));
      var dx = b.x - px, dy = b.y - py;
      var d2 = dx * dx + dy * dy;
      if (d2 >= r * r) continue;
      var nx, ny;
      if (d2 > 0.0001) {
        var d = Math.sqrt(d2);
        nx = dx / d; ny = dy / d;
        b.x = px + nx * r; b.y = py + ny * r;
      } else {                      // the middle of the ball is inside the furniture: leave by the nearest side
        var l = b.x - w.x0, rt = w.x1 - b.x, tp = b.y - w.y0, bt = w.y1 - b.y;
        var m = Math.min(l, rt, tp, bt);
        if (m === l) { nx = -1; ny = 0; b.x = w.x0 - r; }
        else if (m === rt) { nx = 1; ny = 0; b.x = w.x1 + r; }
        else if (m === tp) { nx = 0; ny = -1; b.y = w.y0 - r; }
        else { nx = 0; ny = 1; b.y = w.y1 + r; }
      }
      bounced = bounce(nx, ny, e) || bounced;
    }
    // people
    if (cols) {
      cols.forEach(function (c) {
        if (c.s.alive === false || c.s.hp <= 0) return;      // a knocked-out person is no longer in the way
        var ux = b.x - c.x, uy = b.y - c.y;
        var dist = Math.sqrt(ux * ux + uy * uy);
        var min = r + c.R;
        if (c.inside) {                  // Duke starts inside his own circle: he only counts once the ball has left him
          if (dist > min + 2) c.inside = false;
          return;
        }
        if (dist < min) {                // the ball flies straight THROUGH people: one hit each time it crosses one
          if (!c.touch) {
            c.touch = true;
            if (onUnit) onUnit(c, Math.sqrt(b.vx * b.vx + b.vy * b.vy));
          }
        } else if (dist > min + 6) {
          c.touch = false;
        }
      });
    }
    if (bounced) b.bounces++;
    b.hitWall = bounced;
  },

  /* ---------- aiming ---------- */
  enterAim: function (h, s) {
    var o = this.pingOrigin(h);
    var near = this.foes().sort(function (a, b) { return GRID.dist(h, a) - GRID.dist(h, b); })[0];
    var ang = near ? Math.atan2(GRID.oy + near.r * GRID.tile + GRID.tile / 2 - o.y, GRID.x(near.c) - o.x) : 0;
    this.pingMakeRects();
    this.clearMenu();
    this.mode = "aim";
    this.skill = s;
    this.overlay.clear();
    this.drawCursor();
    this.aim = { h: h, kind: this.ballKind(s.id), ang: ang, pow: 0, by: "key", phase: "aim", g: this.add.graphics().setDepth(86),
                 wait: this.input.activePointer.isDown };      // the click that chose the skill must not also start the charge
    // asked for every time: the keys of an earlier fight are dead (addKeys hands back live ones)
    this.aimKeys = this.input.keyboard.addKeys("LEFT,RIGHT,A,D,SPACE,ENTER");
    this.aimHelp();
    this.drawAim();
  },

  aimHelp: function () {
    var a = this.aim;
    var fire = function (s) { return a.kind.small ? s.replace("TO THROW", "TO FIRE") : s; };       // you throw a ball, you fire a BB
    var name = a.kind.small ? "BB GUN  " + this.skill.left + " BULLETS LEFT" : "PING PONG";
    if (a.phase === "aim") {
      this.setHelp(name + fire(TOUCH.on
        ? "\nAIM: DRAG YOUR FINGER OR USE THE STICK.\nHOLD A OR YOUR FINGER: CHARGE.\nLET GO TO THROW.   B: BACK"
        : "\nAIM: A / D, ARROWS OR THE MOUSE.\nHOLD SPACE OR THE MOUSE BUTTON: CHARGE.\nLET GO TO THROW.   ESC: BACK"));
    } else {
      this.setHelp(name + fire("\nCHARGING! LONGER BAR = FASTER BALL.\nLET GO TO THROW!\n" +
        (TOUCH.on ? "DRAG YOUR FINGER OR USE THE STICK: STILL AIMS." : "A / D, ARROWS OR MOUSE: STILL AIMS.")));
    }
  },

  aimEnd: function () {
    if (this.aim) { this.aim.g.destroy(); this.aim = null; }
  },

  // mouse or finger: the arrow follows the pointer; pressing it down starts the charge (letting go throws)
  aimPoint: function (p, down) {
    var a = this.aim;
    if (!a || a.wait) return;
    var o = this.pingOrigin(a.h);
    if (Math.abs(p.x - o.x) + Math.abs(p.y - o.y) > 12) a.ang = Math.atan2(p.y - o.y, p.x - o.x);
    if (down) this.aimStart("pointer");
    else this.aimDraw();
  },

  aimDraw: function () { if (this.aim) this.drawAim(); },

  // ENTER / SPACE / the phone's A button (a key going down)
  aimConfirm: function () { this.aimStart("key"); },

  aimStart: function (by) {
    var a = this.aim;
    if (!a || a.phase === "charge") return;
    a.phase = "charge";
    a.pow = 0;
    a.at = Date.now();
    a.by = by;
    SND.sfx("ok");
    this.aimHelp();
  },

  // is the charge button still held? (the space bar / ENTER / the phone pad's A, or the mouse button / a finger)
  aimHeld: function () {
    var a = this.aim;
    var K = this.aimKeys;
    return !!(K.SPACE.isDown || K.ENTER.isDown || (a.by === "pointer" && this.input.activePointer.isDown));
  },

  aimThrow: function () {
    var a = this.aim;
    if (a.pow < 0.06) {                 // let go at once: that was a slip, not a throw
      a.phase = "aim";
      a.pow = 0;
      this.aimHelp();
      return;
    }
    // the throw in numbers that survive the trip to the other screens of an online fight (coop.js sends them)
    var cut = function (v) { return Math.round(v * 1e6) / 1e6; };
    this.aimShot = { x: cut(Math.cos(a.ang)), y: cut(Math.sin(a.ang)), p: cut(a.pow) };
    this.useSkill(a.h, this.skill, { c: a.h.c, r: a.h.r, who: a.h });
  },

  aimUpdate: function (dt) {
    var a = this.aim;
    var K = this.aimKeys;
    if (a.wait && !this.input.activePointer.isDown) a.wait = false;      // the choosing click is over
    if (this.keyStack.length === 1) {
      // A / D (or the arrows) turn the arrow round and round, with no stop at the sides
      var turn = (K.RIGHT.isDown || K.D.isDown ? 1 : 0) - (K.LEFT.isDown || K.A.isDown ? 1 : 0);
      if (turn) a.ang = Phaser.Math.Angle.Wrap(a.ang + turn * D.battle.pingTurn * dt);
      if (a.phase === "charge") {
        if (ZOOM.pinched >= a.at) {                  // two fingers: that was a zoom, not a throw
          a.phase = "aim";
          a.pow = 0;
          this.aimHelp();
        } else {
          // the first moment does not count, so an ordinary tap only aims
          if (Date.now() - a.at > 180) a.pow = Math.min(1, a.pow + dt / D.battle.pingCharge);
          if (!this.aimHeld()) { this.aimThrow(); return; }
        }
      }
    }
    this.drawAim();
  },

  // the arrow, the charge bar and a dotted line showing where the ball goes until its second bounce
  drawAim: function () {
    var a = this.aim;
    var g = a.g;
    var o = this.pingOrigin(a.h);
    var charging = a.phase === "charge";
    var pw = charging ? a.pow : 0.6;
    var col = !charging ? 0xffffff : (a.pow < 0.5 ? 0x7dff7d : (a.pow < 0.8 ? 0xffe14d : 0xff5a4d));
    g.clear();
    var ball = this.ballNew(a.kind, o.x, o.y, Math.cos(a.ang), Math.sin(a.ang), pw);
    var gap = 0, dots = 0;
    for (var i = 0; i < 360 && ball.bounces < 2; i++) {
      var px = ball.x, py = ball.y, bn = ball.bounces;
      this.ballStep(ball, null, null);
      if (ball.bounces > bn) {        // a bounce: show the whole ball there, so you see it really touching
        g.lineStyle(2, col, 0.7);
        g.strokeCircle(ball.x, ball.y + 8, ball.r);
      }
      if (Math.hypot(ball.vx, ball.vy) < 90) break;
      gap += Math.hypot(ball.x - px, ball.y - py);
      if (gap >= 18) {
        gap = 0;
        dots++;
        g.fillStyle(col, Math.max(0.25, (charging ? 0.9 : 0.5) - dots * 0.025));
        g.fillCircle(ball.x, ball.y + 8, 3);
      }
    }
    // the arrow
    var len = 52 + 96 * pw;
    var cx = Math.cos(a.ang), cy = Math.sin(a.ang);
    var x1 = o.x + cx * len, y1 = o.y + 8 + cy * len;
    g.lineStyle(9, 0x1a1a24, 1);
    g.beginPath(); g.moveTo(o.x + cx * 20, o.y + 8 + cy * 20); g.lineTo(x1, y1); g.strokePath();
    g.lineStyle(5, col, 1);
    g.beginPath(); g.moveTo(o.x + cx * 20, o.y + 8 + cy * 20); g.lineTo(x1, y1); g.strokePath();
    var tri = [x1 + cx * 14, y1 + cy * 14, x1 - cy * 11, y1 + cx * 11, x1 + cy * 11, y1 - cx * 11];
    g.fillStyle(col, 1);
    g.fillTriangle(tri[0], tri[1], tri[2], tri[3], tri[4], tri[5]);
    g.lineStyle(3, 0x1a1a24, 1);
    g.strokeTriangle(tri[0], tri[1], tri[2], tri[3], tri[4], tri[5]);
    // the ball waiting beside the one who aims
    g.fillStyle(0x1a1a24, 1); g.fillCircle(o.x, o.y + 8, a.kind.Radius + 2);
    g.fillStyle(a.kind.small ? 0xffe14d : 0xffffff, 1); g.fillCircle(o.x, o.y + 8, a.kind.Radius);
    // the charge bar above their head
    if (charging) {
      var u = a.h.unit;
      var bx = u.x - 34, by = u.y + 14;
      g.fillStyle(0x1a1a24, 1); g.fillRect(bx - 3, by - 3, 74, 16);
      g.fillStyle(0x3a3a55, 1); g.fillRect(bx, by, 68, 10);
      g.fillStyle(col, 1); g.fillRect(bx, by, Math.round(68 * a.pow), 10);
    }
  },

  /* ---------- the throw ---------- */
  // everyone the ball can bump into (people are circles on the floor, seen from above)
  pingColliders: function (h) {
    var self = this;
    var out = [];
    var add = function (s, kind) {
      out.push({ s: s, kind: kind, x: GRID.x(s.c), y: GRID.oy + s.r * GRID.tile + GRID.tile / 2, R: s === self.boss ? 30 : 24, touch: false, inside: false });
    };
    this.livingHeroes().forEach(function (x) { add(x, "friend"); });
    this.foes().forEach(function (x) { add(x, "foe"); });
    if (this.summon) add(this.summon, "summon");
    out.forEach(function (c) { if (c.s === h) c.inside = true; });
    return out;
  },

  pingPong: function (h, s, lines) {
    var shot = this.aimShot || { x: 1, y: 0, p: 0.5 };
    var pow = shot.p;
    var kind = this.ballKind(s.id);
    var o = this.pingOrigin(h);
    this.aimShot = null;
    this.pingMakeRects();
    this.aimEnd();
    this.setHelp("");
    var b = this.ballNew(kind, o.x, o.y, shot.x, shot.y, pow);
    b.h = h; b.lines = lines; b.hits = 0; b.hop = 0; b.done = false; b.lastSfx = 0; b.acc = 0;
    b.cols = this.pingColliders(h);
    b.img = this.add.image(b.x, b.y, kind.small ? "bb" : "ball").setScale(kind.small ? 3 : kind.Radius * 2 / 6).setDepth(305);
    b.shadow = this.add.ellipse(b.x, b.y + 12, kind.Radius * 2, kind.small ? 4 : 7, 0x000000, 0.3).setDepth(18);
    this.ball = b;
    if (kind.small) {
      this.bbGunShow(h.unit, shot);
      this.shout(h, "PEW!", "#ffe14d");
      SND.sfx("swing");
      lines.push("Manggon takes out a toy BB gun and fires one tiny BB. " + (s.left ? s.left + " left." : "That was the last one."));
      return;
    }
    this.fxHop(h.unit);
    this.shout(h, "PING PONG!", "#ffffff");
    SND.sfx("swing");
    lines.push(pow < 0.3 ? "Duke gives a GIANT table tennis ball a lazy little tap."
      : (pow > 0.8 ? "Duke WHACKS a GIANT table tennis ball with everything he has!" : "Duke whacks a GIANT table tennis ball."));
  },

  // the toy gun in his hand: it points where he shoots, kicks back and goes away
  bbGunShow: function (u, shot) {
    var left = shot.x < 0;
    var x = u.x + shot.x * 26, y = u.y - u.h * 0.42 + shot.y * 14;
    var gun = this.add.image(x, y, "bbgun").setScale(3).setDepth(306).setFlipY(left).setRotation(Math.atan2(shot.y, shot.x));
    this.tweens.add({ targets: gun, x: x - shot.x * 9, y: y - shot.y * 9, duration: this.dur(70), yoyo: true });
    this.tweens.add({ targets: gun, alpha: 0, delay: this.dur(620), duration: this.dur(180), onComplete: function () { gun.destroy(); } });
  },

  update: function (time, delta) {
    var dt = Math.min(delta, 50) / 1000 * (this.speed || 1);
    if (this.ball) this.ballUpdate(dt);
    else if (this.mode === "aim" && this.aim) this.aimUpdate(dt);
  },

  ballUpdate: function (dt) {
    var self = this;
    var b = this.ball;
    var K = b.kind;
    if (b.done) return;
    var onUnit = function (c, sp) { self.pingHit(b, c, sp); };
    b.acc += dt;
    while (b.acc >= this.BALL_STEP && !b.done) {
      b.acc -= this.BALL_STEP;
      this.ballStep(b, b.cols, onUnit);
      if (b.hitWall && b.t - b.lastSfx > 0.08) { b.lastSfx = b.t; SND.sfx("step"); }
      var speed = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
      if (speed < K.Stop || b.t > K.MaxTime || b.hits >= K.MaxHits || this.cleared()) b.done = true;
    }
    // drawing: the ball hops as it rolls, its shadow stays on the floor
    var sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
    b.hop += sp * dt / 120 * Math.PI;
    var z = Math.abs(Math.sin(b.hop)) * Math.min(K.small ? 8 : 26, sp * 0.035);
    b.img.setPosition(b.x, b.y + 8 - z);
    b.img.angle += sp * dt * 0.5;
    b.shadow.setPosition(b.x, b.y + 12).setScale(1 - z / 70, 1 - z / 90);
    if (b.done) this.ballEnd(b);
  },

  pingHit: function (b, c, sp) {
    var K = b.kind;
    var s = c.s;
    if (b.hits >= K.MaxHits || s.alive === false) return;
    var lines = b.lines;
    var d = Math.max(K.Min, Math.round(K.Base + sp * K.Speed)) + rnd(0, 1);
    b.vx *= 0.9; b.vy *= 0.9;          // every body it goes through slows it a little
    if (c.kind === "summon") { SND.sfx("move"); return; }      // LEK is passed through, no harm done
    b.hits++;
    SND.sfx("hit");
    if (c.kind === "foe") {
      lines.push((K.small ? "PLINK! " : "PONG! ") + d + " damage to " + s.name + ".");
      this.dmgEnemy(s, d);
    } else {
      this.shout(s, "OUCH!", "#ff9b9b");
      if (K.small) lines.push(s === b.h ? "The BB comes back and stings Manggon himself! " + d + " damage!"
                                        : "OUCH! The BB stings " + s.name + ", one of the gang! " + d + " damage!");
      else lines.push(s === b.h ? "The ball comes back and smacks Duke himself! " + d + " damage!"
                           : "OUCH! The ball smacks " + s.name + ", one of the gang! " + d + " damage!");
      this.hurt(s, d, lines, true);
    }
  },

  ballEnd: function (b) {
    var self = this;
    var h = b.h;
    var lines = b.lines;
    this.ball = null;
    if (!b.hits) lines.push(b.kind.small ? "The BB rolls under a desk. It hit nobody." : "The ball rolls to a stop. It hit nobody.");
    this.tweens.add({
      targets: [b.img, b.shadow], alpha: 0, duration: this.dur(300),
      onComplete: function () {
        b.img.destroy();
        b.shadow.destroy();
        if (h.hw > 0) h.hw--;
        self.actor = null;
        self.notes = self.notes.filter(function (x, i, all) { return all.indexOf(x) === i; });   // the same note only once
        self.endAction(lines);
      }
    });
  },

  /* ================= Keano: Throw Pen ================= */
  // The pen falls on a free square next to the enemy that was hit (or one more away), on Keano's side of it.
  dropPen: function (e, h) {
    var self = this;
    // squares Keano can really walk to (tables and enemies in the way count), nearest to him first
    var spots = this.reachFor(h, 12)
      .filter(function (t) { return t.d >= 1 && GRID.dist(e, t) >= 1 && GRID.dist(e, t) <= 2 && !self.towerAt(t.c, t.r); })
      .map(function (t) { return { t: t, k: t.d + BRNG() * 0.9 }; })
      .sort(function (a, b) { return a.k - b.k; });
    if (!spots.length) {         // the room is full: the nearest free square at all
      spots = GRID.all()
        .filter(function (t) { return !GRID.isWall(t.c, t.r) && !self.unitAt(t.c, t.r) && !self.towerAt(t.c, t.r); })
        .map(function (t) { return { t: t, k: GRID.dist(e, t) }; })
        .sort(function (a, b) { return a.k - b.k; });
    }
    if (!spots.length) return;
    var t = spots[0].t;
    var x = GRID.x(t.c), y = GRID.y(t.r) - 8;
    var glow = this.add.ellipse(x, y + 4, 40, 16, 0xffd866, 0.35).setDepth(8).setAlpha(0);
    var img = this.add.image(e.unit.x, e.unit.y - e.unit.h / 2, "pen").setScale(3).setAngle(-35).setDepth(9).setAlpha(0);
    this.pen = { c: t.c, r: t.r, img: img, glow: glow };
    this.tweens.add({
      targets: img, x: x, y: y, delay: this.dur(330), duration: this.dur(380), ease: "Quad.easeOut", angle: 300,
      onStart: function () { img.setAlpha(1); },
      onComplete: function () {
        img.setAngle(-35);
        glow.setAlpha(0.35);
        self.tweens.add({ targets: img, y: y - 5, duration: 600, yoyo: true, repeat: -1 });
        self.tweens.add({ targets: glow, alpha: 0.12, duration: 600, yoyo: true, repeat: -1 });
      }
    });
  },

  // Keano stepped on the pen's square (or walked over it): he has it again.
  pickUpPen: function (h, path) {
    var p = this.pen;
    if (!p || h.id !== "keano") return false;
    var onWay = (h.c === p.c && h.r === p.r) || (path || []).some(function (n) { return n.c === p.c && n.r === p.r; });
    if (!onWay) return false;
    this.tweens.killTweensOf(p.img);
    this.tweens.killTweensOf(p.glow);
    p.img.destroy();
    p.glow.destroy();
    this.pen = null;
    SND.sfx("ok");
    this.shout(h, "GOT IT!", "#ffd866");
    return true;
  }
});
