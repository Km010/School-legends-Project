// scene-bldg9.js - inside Building 9.
// Floor 1 is the open space under the building, with a row of pillars along the back.
// Floors 2-4 are laid out like Building 2, but white and clean with brown doors.
// Room 921 (floor 2, first door) is the MEP Lab, where Teacher Nette waits.

class Bldg9Scene extends CorridorScene {
  constructor() { super("Bldg9"); }

  building() { return { no: 9, data: D.building9, place: "bldg9" }; }

  create(data) {
    super.create(data);
    if (this.floor !== 1) return;
    // the ground floor is open all the way to the front
    this.cfg.bounds = { x1: 52, y1: 188, x2: W - 52, y2: 540 };
    this.cfg.idleHint = "THE STAIRS ARE ON THE LEFT";
    this.hint.setText(this.cfg.idleHint);
  }

  /* ---------------- floor 1: under the building ---------------- */
  drawCorridor() {
    if (this.floor !== 1) return super.drawCorridor();
    var g = this.add.graphics().setDepth(0);
    var i, j;

    // the campus outside: grass and a paved walk around the building
    g.fillStyle(0xa9cf8e, 1); g.fillRect(0, 0, W, 600);
    g.fillStyle(0xdad4c4, 1); g.fillRect(18, 56, W - 36, 516);

    // smooth concrete floor
    for (j = 0; j < 10; j++) {
      for (i = 0; 40 + i * 60 < W - 40; i++) {
        g.fillStyle((i + j) % 2 ? 0xcfd3d4 : 0xc7cbcd, 1);
        g.fillRect(40 + i * 60, 156 + j * 40, Math.min(60, W - 40 - (40 + i * 60)), 40);
      }
    }

    // behind: you can see through to the other side (sky, hills, trees, the next building)
    CVIEW.window(this, g, 126, 78, 634 + DW, 78);

    // the underside of floor 2, and a white stair wall on the left
    g.fillStyle(0xffffff, 1); g.fillRect(18, 56, W - 36, 22);
    g.fillStyle(0xcbd3d8, 1); g.fillRect(18, 74, W - 36, 4);
    g.fillStyle(0xf4f6f6, 1); g.fillRect(40, 78, 90, 78);

    // pillars along the back
    [196, 328, 460, 592, 724, 856, 988].forEach(function (x) {
      g.fillStyle(0xffffff, 1); g.fillRect(x - 13, 78, 26, 82);
      g.fillStyle(0xd3dade, 1); g.fillRect(x + 5, 78, 8, 82);
      g.fillStyle(0x9aa4ac, 1); g.fillRect(x - 16, 156, 32, 8);
    });

    UI.text(this, W / 2, 560, "BUILDING 9  -  GROUND FLOOR", 10, "#2a3350").setOrigin(0.5).setDepth(1);
    CVIEW.init(this);
    this.drawLight({ y0: 158, y1: 556, lamps: false });
  }

  makeDoors() {
    if (this.floor !== 1) super.makeDoors();     // no rooms on the ground floor
  }

  makeNotice() {
    if (this.floor !== 1) return super.makeNotice();
    var self = this;
    UI.text(this, 196, 122, "MEP LAB\n921\nFLOOR 2", 7, "#ffffff",
      { backgroundColor: "#1f7a4d", padding: { x: 5, y: 4 }, align: "center", lineSpacing: 4 }).setOrigin(0.5).setDepth(2);
    this.interactables.push({
      x: 196, y: 188, name: "READ THE SIGN", top: 140,
      act: function () { self.openDialog(D.building9.notice[1]); }
    });
  }

  /* ---------------- rooms ---------------- */
  doorInfo(room) {
    var self = this;
    var b9 = D.building9;
    var num = "9" + this.floor + room;
    var isLab = this.floor === b9.lab.floor && room === b9.lab.room;
    return {
      num: num, gold: isLab, plaque: isLab ? "MEP LAB" : "",
      name: "ROOM " + num + (isLab ? " - MEP LAB (TEACHER NETTE)" : ""),
      act: function () {
        if (isLab) return self.enterLab();
        self.openDialog(b9.roomNotes[self.floor + "-" + room] || ["Room " + num + " - " + b9.lockedText]);
      }
    };
  }

  leaveBuilding() { this.goScene("Campus", { spawn: "lab" }); }
}
