// momocha.js - inside Momocha, the bubble tea cafe: order at the counter, make the four iced teas at the tea
// bar, and the long table where the gang drinks them. Both Momochas on the campus open onto this same room.
// Loads after icedtea.js, before main.js.
//   place = { id: "momocha", door: "momocha" | "momocha2" }   (door: the one you came in by)

const CAFE = {
  TABLE: { x: 533, y: 486 },          // the long table: middle and bottom edge (the gang stands behind it)

  /* ---------------- the room (painted once, 1 painted pixel = 3 screen pixels) ---------------- */
  room: function (scene) {
    var key = GARDEN.paint(scene, "cafe_room", 356, 200, function (r, rand) {
      // the wall: pink paint, a white dado and the striped awning from outside
      r("#f3b6cf", 0, 0, 356, 86); r("#f8c9dc", 0, 0, 356, 44);
      for (var s = 0; s < 380; s++) r(rand() < 0.5 ? "#f0a9c5" : "#fbd8e6", rand() * 356, rand() * 62, 2, 1);
      for (var i = 0; i * 12 < 356; i++) { r(i % 2 ? "#ffffff" : "#ff6fae", i * 12, 14, 12, 10); r.blob(i % 2 ? "#ffffff" : "#ff6fae", i * 12 + 6, 24, 6, 3); }
      r("#b82d6a", 0, 12, 356, 2);
      r("#fff3e6", 0, 64, 356, 22); r("#d9b48a", 0, 62, 356, 3); r("#c99a72", 0, 83, 356, 3);
      for (var x = 8; x < 356; x += 22) r("#efdcc6", x, 68, 1, 14);
      // the menu board over the counter, and shelves of cups
      r("#5a3a22", 250, 28, 82, 33); r("#2a2320", 253, 31, 76, 27);
      for (var m = 0; m < 4; m++) { r("#e8e2d4", 258, 36 + m * 6, 34 + (m % 2) * 8, 1); r("#ffd866", 316, 36 + m * 6, 8, 1); }
      [34, 52].forEach(function (y) {
        r("#8a5a35", 56, y, 62, 2); r("#5a3a22", 56, y + 2, 62, 1);
        for (var c = 0; c < 6; c++) {
          var tea = ["#c98c4a", "#8fbf6a", "#b98ac9", "#e89a3c", "#f0d9b5", "#7a4a28"][(c + (y > 40 ? 3 : 0)) % 6];
          r("#ffffff", 60 + c * 10, y - 8, 7, 8); r(tea, 61 + c * 10, y - 6, 5, 6); r("#ff6fae", 60 + c * 10, y - 9, 7, 1); r("#5a3a22", 64 + c * 10, y - 11, 1, 3);
        }
      });
      // the sign: the rule of the house
      r("#2a1810", 144, 34, 72, 26); r("#fff3e6", 146, 36, 68, 22);
      // the door you came in by
      r("#7a2a50", 6, 24, 32, 64); r("#ff8fc0", 8, 26, 28, 60); r("#bfe3f5", 12, 30, 20, 24); r("#e4f6fa", 14, 32, 3, 16);
      r("#ffffff", 21, 30, 2, 24); r("#ffd866", 30, 58, 3, 3);
      // the floor: cream and pink tiles
      for (var ty = 86; ty < 200; ty += 14) for (var tx = 0; tx < 356; tx += 14) {
        r(((tx + ty - 86) / 14) % 2 ? "#f4e2cf" : "#eac9c9", tx, ty, 14, 14);
        r("#d9b7b0", tx, ty + 13, 14, 1); r("#d9b7b0", tx + 13, ty, 1, 14);
      }
      // a round rug under the long table
      r.blob("#c4527f", 178, 156, 74, 17); r.blob("#e87fa8", 178, 156, 70, 15); r.blob("#f6a9c6", 178, 156, 58, 11);
    });
    scene.add.image(0, 0, key).setOrigin(0, 0).setScale(3).setDepth(-10);
    UI.text(scene, 540, 124, "ORDER FIRST.", 10, "#b82d6a").setOrigin(0.5).setDepth(-5);
    UI.text(scene, 540, 156, "TALK LATER.", 10, "#5a3a1e").setOrigin(0.5).setDepth(-5);
    UI.text(scene, 874, 70, "MOMOCHA", 14, "#ffffff", { stroke: "#b82d6a", strokeThickness: 6 }).setOrigin(0.5).setDepth(-5);
  },

  // the things that stand on the floor: [painted width, painted height, painter]
  props: {
    counter: [66, 40, function (r) {
      r("#7a2a50", 0, 12, 66, 28); r("#ff8fc0", 2, 15, 62, 23); r("#d9b48a", 0, 10, 66, 5); r("#f0d3b0", 0, 10, 66, 1);
      for (var x = 6; x < 60; x += 14) { r("#e86fa4", x, 19, 10, 16); r("#ffb3d2", x + 1, 20, 8, 1); }
      r("#2a2a34", 44, 0, 16, 11); r("#55596a", 45, 1, 14, 5); r("#9ad8a0", 47, 2, 8, 2); r("#e8c46a", 46, 8, 12, 1);     // the cash box
      r("#ffffff", 8, 0, 9, 11); r("#c98c4a", 9, 3, 7, 7); r("#3a2416", 10, 7, 1, 2); r("#3a2416", 13, 8, 1, 2); r("#ff6fae", 8, 0, 9, 2);   // a boba cup
      r("#ffd866", 24, 6, 12, 5); r("#2a1810", 26, 8, 8, 1);                                                               // the sticky note
    }],
    teabar: [56, 38, function (r) {
      r("#3b2516", 0, 14, 56, 24); r("#a8713f", 2, 17, 52, 19); r("#d9b48a", 0, 12, 56, 4); r("#f0d3b0", 0, 12, 56, 1);
      for (var x = 6; x < 48; x += 16) { r("#8a5c34", x, 21, 12, 12); r("#c99058", x + 1, 22, 10, 1); }
      r("#3b2516", 5, 0, 12, 13); r("#e8f4fa", 6, 1, 10, 11); r("#d98a32", 7, 4, 8, 7);                                     // the jug of tea
      r("#2a2e3a", 22, 4, 13, 9); r("#9aa4b4", 23, 5, 11, 7); r("#cfeefa", 24, 2, 4, 4); r("#dff6ff", 29, 3, 4, 3);          // the ice bucket
      r.blob("#ffe24a", 45, 9, 4, 4); r.blob("#fff6b8", 45, 9, 2, 2); r.blob("#ffe24a", 51, 11, 3, 2);                       // lemons
    }],
    table: [124, 22, function (r) {
      r("#2a1810", 0, 0, 124, 22); r("#c99058", 1, 1, 122, 4); r("#e0ae74", 1, 1, 122, 1); r("#8a5c34", 1, 5, 122, 16);
      for (var x = 4; x < 120; x += 20) { r("#6b4527", x, 8, 16, 11); r("#80542f", x + 1, 9, 14, 1); }
    }],
    plant: [20, 34, function (r) {
      r("#7a2a50", 4, 22, 12, 12); r("#ff8fc0", 5, 23, 10, 10);
      r.blob("#3f8f4a", 10, 14, 8, 9); r.blob("#6cbc52", 8, 10, 5, 5); r.blob("#6cbc52", 13, 16, 4, 4); r.blob("#2f6f3a", 12, 8, 3, 3);
    }]
  },

  put: function (scene, name, x, y) {
    var p = CAFE.props[name];
    var key = GARDEN.paint(scene, "cafe_" + name, p[0], p[1], p[2]);
    return scene.add.image(x, y, key).setOrigin(0.5, 1).setScale(3).setDepth(y);
  }
};

class MomochaScene extends MapScene {
  constructor() { super("Momocha"); }

  create(data) {
    this.tea = null; this.story = null; this.shop = null;
    SND.preload("chicken");                     // the iced tea cut-scene's song
    var was = this.registry.get("place") || {};
    this.door = (data && data.from) || (was.id === "momocha" && was.door) || "momocha";
    this.setup(data, {
      place: { id: "momocha", floor: 0, door: this.door },
      label: "MOMOCHA",
      bounds: { x1: 60, y1: 300, x2: W - 60, y2: 548 },
      scale: 3, foot: { w: 22, h: 12 }, speed: 175, music: "cafe"
    });
    var self = this;
    CAFE.room(this);
    CAFE.put(this, "counter", 876, 378);
    CAFE.put(this, "teabar", 300, 390);
    this.table = CAFE.put(this, "table", CAFE.TABLE.x, CAFE.TABLE.y);
    CAFE.put(this, "plant", 1008, 500);
    CAFE.put(this, "plant", 70, 520);
    this.solids.push({ x: 778, y: 340, w: 196, h: 40 });
    this.solids.push({ x: 216, y: 354, w: 168, h: 38 });
    this.solids.push({ x: CAFE.TABLE.x - 186, y: CAFE.TABLE.y - 34, w: 372, h: 32 });
    this.solids.push({ x: 980, y: 470, w: 56, h: 30 });
    this.solids.push({ x: 42, y: 492, w: 56, h: 28 });

    var spot = function (tag, name, x, y, top, act) {
      var it = { x: x, y: y, tag: tag, name: name, top: top, act: act };
      self.interactables.push(it);
      return it;
    };
    spot("leave", "LEAVE MOMOCHA", 66, 312, 70, function () { self.goScene("Campus", { spawn: self.door }); });
    spot("counter", "BUY A DRINK AT MOMOCHA", 876, 408, 250, function () { self.openShop(); });
    this.teaSpot = spot("teabar", TEA.active(this.registry) ? "MAKE FOUR ICED TEAS" : "LOOK AT THE TEA BAR", 300, 418, 262, function () {
      if (TEA.active(self.registry)) return TEA.begin(self);
      self.openDialog(["The tea bar: a jug of tea, a bucket of ice and three lemons.", "The long table next to it has room for exactly four."]);
    });

    var back = data && data.spawn === "stairs";          // CONTINUE from the title screen
    this.makePlayer(back ? 400 : 150, back ? 400 : 360);
    this.finish(data);
    if (!data || !data.quiet) this.time.delayedCall(250, function () { if (!self.dlg && !self.pause && !self.tea && !self.shop) self.toast("MOMOCHA"); });
  }

  /* ---------------- the menu at the counter ---------------- */
  openShop() {
    var self = this;
    var M = D.momocha;
    var withPeach = this.registry.get("recruited").indexOf("peach") !== -1;
    var s = this.shop = { objs: [], menu: null, msg: null };
    LINEUP.narrow(this, "shop", true);
    var put = function (o, depth) { o.setDepth(depth || 5101).setScrollFactor(0); s.objs.push(o); return o; };

    put(UI.panel(this, 60, 70, 680, 420, { border: 0xff9fc6, edge: 0xb82d6a }), 5100);
    put(UI.text(this, 400, 100, "MOMOCHA  BOBA MILK TEA", 16, "#ff9fc6").setOrigin(0.5));
    put(UI.text(this, 400, 134, withPeach ? M.greetPeach : M.greet, 8, "#ffffff").setOrigin(0.5));
    s.note = put(UI.text(this, 400, 400, "", 8, "#9ec5ff", { wordWrap: { width: 620 }, align: "center", lineSpacing: 5 }).setOrigin(0.5, 0));
    s.msg = put(UI.text(this, 400, 436, "", 9, "#7be08a").setOrigin(0.5));
    put(UI.text(this, 400, 466, "UP / DOWN: CHOOSE   ENTER: BUY   ESC: LEAVE", 8, UI.DIM).setOrigin(0.5));

    var items = M.drinks.map(function (d) { return { label: d.name }; }).concat([{ label: "Leave" }]);
    M.drinks.forEach(function (d, i) {
      put(UI.text(this, 650, 172 + i * 36, this.drinkPrice(d) + " G", 12, UI.GOLD).setOrigin(1, 0), 5102);
    }, this);
    var describe = function (i) {
      s.note.setText(M.drinks[i] ? M.drinks[i].note : "Maybe later.");
      s.msg.setText(self.carrying());
    };
    s.menu = new UI.Menu(this, 120, 172, items, {
      size: 12, lineH: 36, depth: 5102, fixed: true,
      onMove: describe,
      onChoose: function (i) { self.buy(i); }
    });
    describe(0);

    s.handler = function (k) {
      if (k === "UP" || k === "W") s.menu.move(-1);
      else if (k === "DOWN" || k === "S") s.menu.move(1);
      else if (k === "ENTER" || k === "SPACE") s.menu.choose();
      else if (k === "ESC" || k === "P") self.closeShop();
    };
    UI.pushKeys(this, s.handler);
  }

  // IMPOSSIBLE: Momocha charges more
  drinkPrice(d) { return d.price * ((D.difficulty[SETTINGS.data.difficulty] || D.difficulty.normal).priceMult || 1); }

  carrying() {
    var kind = this.registry.get("drink");
    if (!kind) return "";
    return kind === "tea" ? "YOU ARE CARRYING: PEACH'S JASMINE TEA" : "YOU ARE CARRYING: MILK TEA (+" + D.momocha.hpBonus + " HP NEXT FIGHT)";
  }

  buy(i) {
    var s = this.shop;
    var d = D.momocha.drinks[i];
    if (!d) { this.closeShop(); return; }
    var gold = this.registry.get("gold");
    if (this.registry.get("drink") === d.effect) {
      SND.sfx("error");
      s.msg.setColor("#ffd866").setText("YOU ALREADY HAVE ONE OF THOSE FOR THE NEXT FIGHT.");
      return;
    }
    var price = this.drinkPrice(d);
    if (gold < price) {
      SND.sfx("error");
      s.msg.setColor("#ff9b9b").setText("NOT ENOUGH GOLD.");
      return;
    }
    this.registry.set("gold", gold - price);
    this.registry.set("drink", d.effect);
    SND.sfx("coin");
    this.refreshHud();
    this.save();
    s.msg.setColor("#7be08a").setText("YOU BOUGHT " + d.name.toUpperCase() + "!");
  }

  closeShop() {
    var s = this.shop;
    if (!s) return;
    UI.popKeys(this, s.handler);
    SND.sfx("back");
    s.menu.destroy();
    s.objs.forEach(function (o) { o.destroy(); });
    this.shop = null;
    LINEUP.narrow(this, "shop", false);
  }
}
