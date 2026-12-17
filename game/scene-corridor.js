// scene-corridor.js - the open corridor of Building 2 (floors 1-4, six rooms on each floor).
// Rooms are numbered from the left. Stairs are at the left end; floor 1 has the exit to the campus.
// Building 9 (scene-bldg9.js) reuses this scene with white colours and brown doors.

const CORRIDOR_THEME = {
  2: {   // maroon columns and beam, dark floor, aluminium doors
    wall: 0xe3ddd0, base: 0x8a3a42, baseDark: 0x6e2a33, beam: 0x7b2733, beamEdge: 0x5e1c27, ceil: 0xece6da,
    column: 0x8a2f3c, columnDark: 0x6e2230, floorA: 0x6b4743, floorB: 0x624039,
    ledge: 0xa87a52, ledgeLight: 0xd9b48a, ledgeDark: 0x8a5e3a, lowWall: 0xcdc6ba, lowWallDark: 0xb2ab9f,
    number: "#ffd866", door: "alu"
  },
  9: {   // white and clean, brown doors
    wall: 0xf4f6f6, base: 0xe2e7ea, baseDark: 0xc6ced3, beam: 0xffffff, beamEdge: 0xcbd3d8, ceil: 0xffffff,
    column: 0xffffff, columnDark: 0xd3dade, floorA: 0xeef0f1, floorB: 0xe4e7e9,
    ledge: 0xdde3e6, ledgeLight: 0xffffff, ledgeDark: 0xc0c8cd, lowWall: 0xf6f7f7, lowWallDark: 0xd7dcdf,
    number: "#5a3a1e", door: "brown"
  }
};

CORRIDOR_THEME[6] = CORRIDOR_THEME[2];   // Phanurangsi looks like Building 2

class CorridorScene extends MapScene {
  constructor(key) { super(key || "Corridor"); }

  // which building this is; Building 9 overrides it
  building() { return { no: 2, data: D.building2, place: "corridor" }; }

  create(data) {
    var B = this.building();
    var b2 = B.data;
    this.info = B;
    this.theme = CORRIDOR_THEME[B.no];
    this.floor = Phaser.Math.Clamp((data && data.floor) || b2.start.floor, 1, b2.floors);
    this.setup(data, {
      place: { id: B.place, floor: this.floor },
      label: "BLDG " + B.no + " - FLOOR " + this.floor,
      bounds: { x1: 52, y1: 184, x2: W - 52, y2: 384 },
      scale: 3, foot: { w: 22, h: 12 }, speed: 190,
      idleHint: "WALK TO A DOOR AND PRESS SPACE"
    });
    var gap = this.doorGap = 104 + Math.floor(DW / 6);      // the six doors spread along the longer wall
    this.doorX = function (i) { return 178 + i * gap; };
    this.drawCorridor();
    this.makeDoors();
    this.makeStairs();
    this.makeNotice();
    if (B.no === 2 && this.floor === b2.start.floor) this.makeSugus();

    var spawn = (data && data.spawn) || "stairs";
    var sx = 120, sy = 250;
    if (spawn === "room") { sx = this.doorX(((data && data.room) || b2.start.room) - 1); sy = 228; }
    else if (spawn === "exit") { sx = 130; sy = 300; }
    this.makePlayer(sx, sy);
    this.finish(data);
  }

  /* ---------------- drawing ---------------- */
  drawCorridor() {
    this.drawView();                       // the sky, trees and campus beyond the railing (scene-view.js)
    var g = this.add.graphics().setDepth(0);
    var c = this.theme;

    // back wall: pale wall, maroon columns and a maroon beam under a white ceiling (like the real corridor)
    var room = W - 80;
    g.fillStyle(c.wall, 1); g.fillRect(40, 56, room, 100);
    g.fillStyle(c.base, 1); g.fillRect(40, 128, room, 28);           // base of the wall
    g.fillStyle(c.baseDark, 1); g.fillRect(40, 150, room, 6);
    g.fillStyle(c.beam, 1); g.fillRect(40, 56, room, 22);            // beam (room numbers sit on it)
    g.fillStyle(c.ceil, 1); g.fillRect(40, 56, room, 5);             // ceiling edge
    g.fillStyle(c.beamEdge, 1); g.fillRect(40, 74, room, 4);
    // fluorescent tubes between the doors and a CCTV camera
    g.fillStyle(0xf4f6f4, 1);
    for (var ti = 0; ti < 5; ti++) g.fillRect(this.doorX(ti) + this.doorGap / 2 - 30, 62, 60, 4);
    g.fillStyle(0xf2f2f2, 1); g.fillRect(724 + DW, 60, 18, 8);
    g.fillStyle(0x3a3a46, 1); g.fillRect(740 + DW, 62, 5, 5);
    // columns between the doors (not where the notice board hangs)
    for (var ci = 2; ci <= 5; ci++) {
      var colx = this.doorX(ci) - this.doorGap / 2;
      g.fillStyle(c.column, 1); g.fillRect(colx - 7, 78, 14, 78);
      g.fillStyle(c.columnDark, 1); g.fillRect(colx + 3, 78, 4, 78);
    }

    // floor tiles
    var tile = 40;
    for (var ty = 0; ty < 6; ty++) {
      for (var tx = 0; 40 + tx * tile < W - 40; tx++) {
        g.fillStyle((tx + ty) % 2 ? c.floorA : c.floorB, 1);
        g.fillRect(40 + tx * tile, 156 + ty * tile, Math.min(tile, W - 40 - (40 + tx * tile)), tile);
      }
    }
    g.fillStyle(0x2a2118, 1); g.fillRect(40, 56, 4, 340); g.fillRect(W - 44, 56, 4, 340);

    // low wall with a tiled ledge (brown tiles with a diagonal pattern), instead of a metal rail
    g.fillStyle(c.lowWall, 1); g.fillRect(36, 400, W - 72, 22);
    g.fillStyle(c.ledge, 1); g.fillRect(34, 390, W - 68, 12);
    g.fillStyle(c.ledgeLight, 1);
    for (var lx = 40; lx < W - 60; lx += 24) { g.fillRect(lx, 392, 10, 2); g.fillRect(lx + 12, 397, 10, 2); }
    g.fillStyle(c.ledgeDark, 1); g.fillRect(34, 400, W - 68, 2);
    g.fillStyle(c.lowWallDark, 1); g.fillRect(36, 416, W - 72, 6);

    // floor sign: a little plate, with a light for each floor and the one you are on lit up
    var nf = this.info.data.floors, pl = this.add.graphics().setDepth(1);
    pl.fillStyle(0x000000, 0.25); pl.fillRoundedRect(W / 2 - 108, 435, 220, 28, 7);
    pl.fillStyle(0x14183a, 0.86); pl.fillRoundedRect(W / 2 - 110, 432, 220, 28, 7);
    pl.lineStyle(2, 0xe7c35a, 1); pl.strokeRoundedRect(W / 2 - 110, 432, 220, 28, 7);
    for (var fi = 1; fi <= nf; fi++) {
      pl.fillStyle(fi === this.floor ? 0xffd866 : 0x3a4070, 1);
      pl.fillRect(W / 2 - 98 + (fi - 1) * 11, 440 + (nf - fi) * 2, 8, 12 - (nf - fi) * 2);
    }
    var sign = UI.text(this, W / 2 + 22, 446, "FLOOR " + this.floor + " OF " + nf, 10, "#ffe9a8");
    sign.setOrigin(0.5).setDepth(2);

    // a couple of plants along the railing
    var plant = this.add.graphics().setDepth(380);
    [[330 + DX / 2, 384], [560 + DX * 1.5, 384]].forEach(function (p) {
      plant.fillStyle(0x8a5a35, 1); plant.fillRect(p[0] - 8, p[1] - 12, 16, 12);
      plant.fillStyle(0x3fae4d, 1); plant.fillCircle(p[0], p[1] - 20, 11);
      plant.fillStyle(0x2d8a3a, 1); plant.fillCircle(p[0] - 6, p[1] - 17, 7); plant.fillCircle(p[0] + 6, p[1] - 17, 7);
    });
    this.drawLight();                      // sunlight, lamps, soft shadows, dust (scene-view.js)
  }

  // what is behind door number "room" on this floor
  doorInfo(room) {
    var self = this;
    var b2 = D.building2;
    var num = roomNumber(this.floor, room);
    var isStart = this.floor === b2.start.floor && room === b2.start.room;
    // floor 3 is the MEP floor: 231 = M.1, 232 = M.2, 233 = M.3 (green class plaque, like the real sign)
    var cls = this.floor === b2.start.floor && room <= 3 ? "M." + room : "";
    if (this.floor === b2.english.floor && room === b2.english.room) {
      return { num: num, gold: true, plaque: "ENGLISH", name: "ROOM " + num + " - ENGLISH (TEACHER KONGPANDIN)", act: function () { self.enterEnglish(); } };
    }
    return {
      num: num, gold: isStart, plaque: cls,
      name: "ROOM " + num + (cls ? " (" + cls + " MEP" + (isStart ? " - YOUR CLASSROOM" : "") + ")" : ""),
      act: function () { self.openRoom(room, isStart, num); }
    };
  }

  makeDoors() {
    var self = this;
    var g = this.add.graphics().setDepth(1);
    for (var i = 0; i < this.info.data.rooms; i++) {
      var info = this.doorInfo(i + 1);
      var cx = this.doorX(i);
      if (this.theme.door === "brown") {
        // brown wooden door with a small window
        g.fillStyle(info.gold ? 0xffd866 : 0x4a2c14, 1); g.fillRect(cx - 32, 80, 64, 74);
        g.fillStyle(0x8a5a30, 1); g.fillRect(cx - 27, 85, 54, 69);
        g.fillStyle(0x4a2c14, 1); g.fillRect(cx - 13, 91, 26, 24);
        g.fillStyle(0xbfe3f5, 1); g.fillRect(cx - 10, 94, 20, 18);
        g.fillStyle(0x74481f, 1); g.fillRect(cx - 19, 122, 38, 24);
        g.fillStyle(0x9a693b, 1); g.fillRect(cx - 15, 126, 30, 16);
        g.fillStyle(0xe8c24a, 1); g.fillRect(cx + 16, 114, 6, 6);
        g.fillStyle(0x000000, 0.16); g.fillRect(cx - 27, 146, 54, 8);
      } else {
        // aluminium door with glass, like the real classrooms (your own door has a gold frame)
        g.fillStyle(info.gold ? 0xffd866 : 0x6f7782, 1);
        g.fillRect(cx - 32, 80, 64, 74);
        g.fillStyle(0xdfe6ee, 1);
        g.fillRect(cx - 28, 84, 56, 70);
        g.fillStyle(0xbfe3f5, 1); g.fillRect(cx - 22, 90, 44, 26); g.fillRect(cx - 22, 120, 44, 24);
        g.fillStyle(0xffffff, 0.45); g.fillRect(cx - 18, 93, 10, 14);
        g.fillStyle(0x8a929c, 1); g.fillRect(cx + 17, 108, 4, 14);
        g.fillStyle(0x000000, 0.16); g.fillRect(cx - 28, 146, 56, 8);
      }

      UI.text(this, cx, 66, info.num, 8, this.theme.number).setOrigin(0.5).setDepth(2);
      if (info.plaque) {
        UI.text(this, cx, 134, info.plaque, 7, "#ffffff", { backgroundColor: "#1f7a4d", padding: { x: 4, y: 2 } }).setOrigin(0.5).setDepth(2);
      }
      this.interactables.push({ x: cx, y: 188, tag: "room:" + (i + 1), name: info.name, top: 150, act: info.act });
    }
  }

  makeStairs() {
    var self = this;
    var g = this.add.graphics().setDepth(1);
    // staircase block on the left wall
    g.fillStyle(0x5d5f78, 1); g.fillRect(48, 80, 78, 74);
    for (var s = 0; s < 6; s++) {
      g.fillStyle(s % 2 ? 0x9da0bd : 0x8386a6, 1);
      g.fillRect(52 + s * 11, 150 - (s + 1) * 10, 70 - s * 11, 10);
    }
    UI.text(this, 87, 66, "STAIRS", 8, this.theme.number).setOrigin(0.5).setDepth(2);

    var key = this.sys.settings.key;
    var up = this.floor < this.info.data.floors;
    var downLabel = this.floor > 1 ? "DOWN" : "EXIT";
    if (up) {
      UI.text(this, 87, 172, "UP", 9, "#2a3350").setOrigin(0.5).setDepth(2);
      this.interactables.push({
        x: 87, y: 188, tag: "up", name: "STAIRS UP TO FLOOR " + (this.floor + 1), top: 150,
        act: function () { self.goScene(key, { floor: self.floor + 1, spawn: "stairs" }); }
      });
    }
    // floor mat for the way down / out
    var mat = this.add.graphics().setDepth(1);
    mat.fillStyle(this.floor > 1 ? 0x8386a6 : 0xffd866, 1);
    mat.fillRect(54, 290, 66, 40);
    UI.text(this, 87, 310, downLabel, 9, "#2a2118").setOrigin(0.5).setDepth(2);
    var down = this.floor > 1;
    this.interactables.push({
      x: 87, y: 312, tag: "down", name: down ? "STAIRS DOWN TO FLOOR " + (this.floor - 1) : "LEAVE THE BUILDING", top: 270,
      act: function () {
        if (down) self.goScene(key, { floor: self.floor - 1, spawn: "stairs" });
        else self.leaveBuilding();
      }
    });
  }

  leaveBuilding() { this.goScene("Campus", { spawn: "building2" }); }

  makeNotice() {
    var self = this;
    var g = this.add.graphics().setDepth(1);
    var x = this.doorX(0) + this.doorGap / 2;
    g.fillStyle(0x6b4a2b, 1); g.fillRect(x - 17, 98, 34, 50);
    g.fillStyle(0xe8c98a, 1); g.fillRect(x - 14, 102, 28, 42);
    g.fillStyle(0xffffff, 1); g.fillRect(x - 11, 106, 10, 13); g.fillRect(x + 1, 110, 10, 10); g.fillRect(x - 9, 125, 18, 11);
    this.interactables.push({
      x: x, y: 188, tag: "notice", name: "READ THE NOTICE BOARD", top: 150,
      act: function () {
        var notice = self.info.data.notice;
        var lines = (notice && notice[self.floor]) || ["NOTICE BOARD: Nothing new today. (placeholder)"];
        self.openDialog(lines, function () {
          if (self.info.no === 6 && self.floor === 1) QUESTS.visit(self, "read");
        });
      }
    });
  }

  // BIG BOSS Sugus in his big chair beside the door of room 233
  makeSugus() {
    var self = this;
    var x = this.doorX(2) + 54, y = 252;
    var rug = this.add.graphics().setDepth(2);
    rug.fillStyle(0x1a1a24, 0.35); rug.fillRect(x - 42, y - 8, 84, 14);
    this.add.image(x, y, "sugus_chair").setOrigin(0.5, 1).setScale(3).setDepth(y);
    UI.text(this, x, y - 68, "BIG BOSS SUGUS", 8, UI.GOLD, { stroke: "#1a1a24", strokeThickness: 4 }).setOrigin(0.5, 1).setDepth(4000);
    this.solids.push({ x: x - 33, y: y - 50, w: 66, h: 50 });      // the whole chair, not just its feet
    this.interactables.push({ x: x, y: y + 14, tag: "sugus", name: "TALK TO BIG BOSS SUGUS", top: y - 82, act: function () { QUESTS.talk(self); } });
  }

  /* ---------------- rooms ---------------- */
  openRoom(room, isStart, num) {
    var b2 = D.building2;
    if (isStart) {
      this.goScene("World", { spawn: "door" });
    } else if (this.floor === b2.start.floor && room <= 2) {
      this.goScene("Room", { room: room });          // rooms 231 and 232 (M.1 and M.2)
    } else {
      var lines = b2.roomNotes && b2.roomNotes[this.floor + "-" + room];
      this.openDialog(lines || ["Room " + num + " - " + b2.lockedText]);
    }
  }
}
