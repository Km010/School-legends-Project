// scene-bldg6.js - inside Phanurangsi building (building 6). It looks like Building 2.
// Room 625 (floor 2, fifth door) is the history room, where Teacher Supinij works.

class Bldg6Scene extends CorridorScene {
  constructor() { super("Bldg6"); }

  building() { return { no: 6, data: D.building6, place: "bldg6" }; }

  doorInfo(room) {
    var self = this;
    var b6 = D.building6;
    var num = "6" + this.floor + room;
    var isHistory = this.floor === b6.history.floor && room === b6.history.room;
    return {
      num: num, gold: isHistory, plaque: isHistory ? "HISTORY" : "",
      name: isHistory ? "ROOM " + num + " - HISTORY (TEACHER SUPINIJ)" : "ROOM " + num,
      act: function () {
        if (isHistory) return self.enterHistory();
        self.openDialog(b6.roomNotes[self.floor + "-" + room] || ["Room " + num + " - " + b6.lockedText]);
      }
    };
  }

  leaveBuilding() { this.goScene("Campus", { spawn: "history" }); }
}
