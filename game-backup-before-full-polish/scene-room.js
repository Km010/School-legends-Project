// scene-room.js - the other MEP classrooms on floor 3: room 231 (M.1) and room 232 (M.2).
// Same room as 233, but these two are bare (no posters, no cork board). Texts live in data.js (D.rooms).

class RoomScene extends MapScene {
  constructor() { super("Room"); }

  create(data) {
    var n = Phaser.Math.Clamp((data && data.room) || 1, 1, 2);   // 1 -> room 231, 2 -> room 232
    var floor = D.building2.start.floor;
    var num = roomNumber(floor, n);
    this.roomNo = n;
    this.setup(data, {
      place: { id: "room", floor: floor, room: n },
      label: "BLDG 2 - ROOM " + num,
      bounds: { x1: 66, y1: 186, x2: W - 66, y2: 548 },
      scale: 3, foot: { w: 22, h: 12 }, speed: 175
    });
    var self = this;
    var info = D.rooms[n];

    CLASSROOM.draw(this, { number: num, decorated: false });
    var spots = [];
    [280, 380, 480].forEach(function (y, row) {
      for (var i = row === 2 ? 1 : 0; i < (row === 2 ? 5 : 6); i++) spots.push([250 + i * 124, y]);
    });
    CLASSROOM.desks(this, spots);

    this.interactables.push({
      x: 76, y: 356, tag: "leave", name: "LEAVE THE CLASSROOM", top: 290,
      act: function () { self.goScene("Corridor", { floor: floor, spawn: "room", room: n }); }
    });
    CLASSROOM.noteSpots(this, info.notes);

    this.makePlayer(100, 352);
    this.finish(data);
    if (!data || !data.quiet) this.time.delayedCall(250, function () { if (!self.dlg && !self.pause) self.toast(info.title); });
  }
}
