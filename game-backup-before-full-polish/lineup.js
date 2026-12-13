// lineup.js - two small screens used on the map before a boss fight:
//   LINEUP.open  put your gang in order: who acts first ... who acts last
//   LINEUP.ask   a yes / no question ("Fight again?")

const LINEUP = { PLACES: ["1ST", "2ND", "3RD", "4TH", "5TH"] };

// Phones: while a box is open the stick and the walking buttons are hidden, so they do not cover it.
LINEUP.padBack = function () { document.body.classList.remove("picking"); };
LINEUP.pad = function (scene, open) {
  scene.events.off("shutdown", LINEUP.padBack);
  if (!open) return LINEUP.padBack();
  document.body.classList.add("picking");
  scene.events.once("shutdown", LINEUP.padBack);
};

// A menu or a talk box is open: the stick keeps only a strip at the left edge, so taps reach the screen.
LINEUP.narrowed = {};
LINEUP.narrow = function (scene, key, on) {
  var k = "narrow_" + key;
  if (scene[k]) { scene.events.off("shutdown", scene[k]); scene[k] = null; }
  delete LINEUP.narrowed[key];
  if (on) {
    LINEUP.narrowed[key] = true;
    scene[k] = function () { LINEUP.narrow(scene, key, false); };
    scene.events.once("shutdown", scene[k]);
  }
  document.body.classList.toggle("menus", Object.keys(LINEUP.narrowed).length > 0);
};

LINEUP.open = function (scene, onFight) {
  var order = scene.registry.get("recruited").slice();
  var n = order.length;
  var row = 1, sel = 0, held = false;     // row 0 = the cards, 1 = FIGHT!, 2 = BACK
  var objs = [];

  function put(o, depth) { o.setDepth(depth || 5301).setScrollFactor(0); objs.push(o); return o; }
  function clear() { objs.forEach(function (o) { o.destroy(); }); objs = []; }

  function close() {
    UI.popKeys(scene, onKey);
    clear();
    scene.lineup = null;
    LINEUP.pad(scene, false);
  }

  function fight() {
    close();
    scene.registry.set("recruited", order.slice());
    scene.syncGang();
    scene.refreshHud();
    SAVE.autosave(scene.registry);
    onFight();
  }

  function cancel() {
    SND.sfx("back");
    close();
  }

  function swap(a, b) {
    var t = order[a]; order[a] = order[b]; order[b] = t;
    SND.sfx("move");
  }

  function tapCard(i) {
    row = 0;
    if (!held) { sel = i; held = true; SND.sfx("ok"); }
    else { if (i !== sel) swap(sel, i); sel = i; held = false; }
    draw();
  }

  function draw() {
    clear();
    var dim = put(scene.add.rectangle(W / 2, 300, W, 600, 0x000000, 0.65), 5300);
    dim.setInteractive();                // clicks do not fall through to the map
    put(UI.panel(scene, 20, 96, 760, 388), 5300);
    put(UI.text(scene, 400, 122, "LINE-UP: WHO ACTS FIRST?", 14, UI.GOLD).setOrigin(0.5));

    var left = 400 - (n * 148 - 8) / 2;
    order.forEach(function (id, i) {
      var x = left + i * 148, h = D.heroes[id];
      var worn = D.gear[(scene.registry.get("equip") || {})[id]];
      var hp = h.hp + ((worn && worn.maxHp) || 0);
      var on = row === 0 && sel === i;
      var g = put(scene.add.graphics());
      g.fillStyle(on ? (held ? 0x7be08a : 0xffd866) : 0x3b3b6b, 1);
      g.fillRect(x, 150, 140, 190);
      g.fillStyle(on ? 0x2a2a52 : 0x1b1b3a, 1);
      g.fillRect(x + 4, 154, 132, 182);
      put(UI.text(scene, x + 70, 170, LINEUP.PLACES[i], 11, on ? UI.GOLD : "#9ec5ff").setOrigin(0.5));
      put(scene.add.image(x + 70, 280, id).setOrigin(0.5, 1).setScale(id === "auto" || id === "keano" ? 4 : 4.4));
      put(UI.text(scene, x + 70, 298, h.name, 9, "#ffffff").setOrigin(0.5));
      put(UI.text(scene, x + 70, 320, "HP " + hp + "  ATK " + h.atk, 8, UI.DIM).setOrigin(0.5));
      var zone = put(scene.add.rectangle(x + 70, 245, 140, 190, 0x000000, 0.001), 5302);
      zone.setInteractive({ useHandCursor: true });
      zone.on("pointerdown", function () { tapCard(i); });
    });

    var button = function (y, label, which, size, act) {
      var t = put(UI.text(scene, 400, y, label, size, row === which ? "#1a1a24" : "#ffffff",
        { backgroundColor: row === which ? "#ffd866" : "#3b3b6b", padding: { x: 16, y: 6 } }).setOrigin(0.5), 5302);
      t.setInteractive({ useHandCursor: true });
      t.on("pointerdown", act);
    };
    button(374, "FIGHT!", 1, 14, fight);
    button(414, "NOT YET", 2, 9, cancel);
    put(UI.text(scene, 400, 448, held ? "LEFT / RIGHT: MOVE THEM    ENTER: PUT DOWN"
      : "UP: PICK A FRIEND    ENTER: CHOOSE    OR TAP TWO TO SWAP", 8, UI.DIM).setOrigin(0.5));
    put(UI.text(scene, 400, 466, "THE ONE ON THE LEFT ACTS FIRST.", 8, UI.DIM).setOrigin(0.5));
  }

  function onKey(k) {
    var step = (k === "LEFT" || k === "A") ? -1 : ((k === "RIGHT" || k === "D") ? 1 : 0);
    if (k === "UP" || k === "W") { row = Math.max(0, row - 1); held = false; SND.sfx("move"); }
    else if (k === "DOWN" || k === "S") { row = Math.min(2, row + 1); held = false; SND.sfx("move"); }
    else if (step && row === 0) {
      if (held) {
        if (sel + step < 0 || sel + step >= n) return;
        swap(sel, sel + step);
        sel += step;
      } else {
        sel = (sel + step + n) % n;
        SND.sfx("move");
      }
    } else if (k === "ENTER" || k === "SPACE") {
      if (row === 1) return fight();
      if (row === 2) return cancel();
      held = !held;
      SND.sfx("ok");
    } else if (k === "ESC" || k === "P") {
      if (!held) return cancel();
      held = false;
    } else return;
    draw();
  }

  UI.pushKeys(scene, onKey);
  scene.lineup = { close: close };
  LINEUP.pad(scene, true);
  draw();
};

LINEUP.ask = function (scene, title, yes, onYes) {
  var objs = [], menu = null;
  function put(o) { o.setDepth(5301).setScrollFactor(0); objs.push(o); return o; }
  function close() {
    UI.popKeys(scene, onKey);
    LINEUP.pad(scene, false);
    menu.destroy();
    objs.forEach(function (o) { o.destroy(); });
  }
  function choose(i) {
    close();
    if (i === 0) onYes();
  }
  function onKey(k) {
    if (k === "UP" || k === "W") menu.move(-1);
    else if (k === "DOWN" || k === "S") menu.move(1);
    else if (k === "ENTER" || k === "SPACE") menu.choose();
    else if (k === "ESC" || k === "P") { SND.sfx("back"); close(); }
  }
  put(UI.panel(scene, 190, 200, 420, 150));
  put(UI.text(scene, 400, 232, title, 13, UI.GOLD).setOrigin(0.5));
  menu = new UI.Menu(scene, 250, 266, [{ label: yes }, { label: "NOT NOW" }], {
    size: 11, lineH: 32, depth: 5302, fixed: true,
    onChoose: function (i) { choose(i); }
  });
  UI.pushKeys(scene, onKey);
  LINEUP.pad(scene, true);
};
