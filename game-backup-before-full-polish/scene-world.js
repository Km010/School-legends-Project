// scene-world.js - the classroom: Building 2, floor 3, room 3 (room 233).
// This is where the game starts. The door on the left leads to the corridor.

class WorldScene extends MapScene {
  constructor() { super("World"); }

  create(data) {
    var b2 = D.building2;
    this.setup(data, {
      place: { id: "classroom", floor: b2.start.floor },
      label: "BLDG 2 - ROOM " + roomNumber(b2.start.floor, b2.start.room),
      bounds: { x1: 66, y1: 186, x2: W - 66, y2: 548 },
      scale: 3, foot: { w: 22, h: 12 }, speed: 175
    });
    this.drawRoom();
    this.makeProps();
    this.makeNpcs();
    var spawnAtDoor = data && data.spawn === "door";
    this.makePlayer(spawnAtDoor ? 100 : 110, spawnAtDoor ? 352 : 330);
    this.finish(data);
  }

  /* ---------------- room ---------------- */
  // Room 233 is the decorated room: cork board, Group 5 chart and the Radiowave poster.
  drawRoom() {
    CLASSROOM.draw(this, { number: roomNumber(D.building2.start.floor, D.building2.start.room), decorated: true });
    CLASSROOM.noteSpots(this, D.rooms[3].notes);
  }

  makeProps() {
    var self = this;
    CLASSROOM.desks(this, [[330, 270], [470, 270], [610, 270], [750, 270], [890, 270], [330, 360], [470, 360], [610, 360], [750, 360], [890, 360], [470, 450], [610, 450], [750, 450]]);
    this.interactables.push({
      x: 76, y: 356, tag: "leave", name: "LEAVE THE CLASSROOM", top: 290,
      act: function () { self.goScene("Corridor", { floor: D.building2.start.floor, spawn: "room", room: D.building2.start.room }); }
    });
  }

  makeNpcs() {
    var self = this;
    // Peach, Auto and First stand here until they join the gang (and again if they are kicked out)
    ["pk", "peach", "auto", "first"].forEach(function (id) {
      var n = D.npcs[id];
      self.registerHome(id, n.x, n.y, { spring: id === "auto" });
    });
    var y = D.npcs.yaya;
    var ya = this.makeActor("yaya", y.x, y.y, y.label, 3);
    this.solids.push({ x: y.x - 13, y: y.y - 12, w: 26, h: 12 });
    this.idle(ya, false);
    this.interactables.push({ x: y.x, y: y.y, name: "TALK TO YAYA", top: y.y - 66, act: function () { self.talkYaya(); } });
  }

  /* ---------------- talking ---------------- */
  talkYaya() {
    var withPeach = this.registry.get("recruited").indexOf("peach") !== -1;
    VOICE.say("yaya", "hello");
    var y = D.npcs.yaya;
    this.openDialog(this.leaderId() === "peach" ? y.asPeach : (withPeach ? y.withPeach : y.alone));
  }
}

// Room number: building 2, floor 3, room 3 -> "233"
function roomNumber(floor, room) { return "2" + floor + room; }
