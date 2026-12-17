// inventory.js - the RPG inventory (TAB, or the bag button at the top of the screen).
// It draws on top of the scene that opens it and owns the keyboard until it is closed.
//   INVENTORY.open(scene)                    on the map
//   INVENTORY.open(scene, { battle: true })  in a fight: items can be used on a friend's turn

const INVENTORY = {
  SLOTS: 25,
  CATS: [
    { id: "all",  name: "ALL ITEMS", icon: "i_all" },
    { id: "food", name: "SNACKS",    icon: "i_food" },
    { id: "gear", name: "GEAR",      icon: "shield" },
    { id: "key",  name: "KEY ITEMS", icon: "i_key" }
  ],
  // the picture and the little story of every thing you can own
  LOOKS: {
    candy:   { icon: "i_candy",   note: "Tastes like every school trip." },
    yadom:   { icon: "i_yadom",   note: "One sniff and you are awake again." },
    lunch:   { icon: "i_lunch",   note: "Somebody's mum packed far too much." },
    drink:   { icon: "i_drink",   note: "From Momocha. Cold, sweet and yours." },
    goggles: { icon: "i_goggles", note: "Borrowed from the MEP Lab. Forever." },
    ruler:   { icon: "i_ruler",   note: "One metre of pure history." },
    shades:  { icon: "i_shades",  note: "The Boss's spare pair. Look after them." },
    belt:    { icon: "i_belt",    note: "It smells like hard work. And a little like English." },
    cap:     { icon: "i_cap",     note: "Worn on a part-time job. And on a gang one." },
    phone:   { icon: "i_phone",   note: "Your songs, your playlists, your rules." }
  }
};

// everything you own, as rows for the grid
INVENTORY.entries = function (reg, cat) {
  var list = [];
  LOOT.items(reg).forEach(function (id) {
    list.push({ type: "item", id: id, cat: "food", name: D.items[id].name, desc: D.descOf(D.items[id]), n: LOOT.count(reg, id) });
  });
  var drink = reg.get("drink");
  if (drink) {
    list.push({ type: "drink", id: "drink", cat: "food", name: "Momocha Drink", n: 1,
      desc: drink === "tea" ? "One more Jasmine Tea for Peach next fight." : "Everyone gets +5 HP next fight." });
  }
  LOOT.gear(reg).forEach(function (id) {
    list.push({ type: "gear", id: id, cat: "gear", name: D.gear[id].name, desc: D.gear[id].desc, n: 1 });
  });
  list.push({ type: "key", id: "phone", cat: "key", name: "My Phone", desc: "Play your own music with it.", n: 1 });
  return cat === "all" ? list : list.filter(function (e) { return e.cat === cat; });
};

INVENTORY.open = function (scene, opt) {
  if (scene.inventory) return;
  opt = opt || {};
  var reg = scene.registry;
  var battle = !!opt.battle;
  var st = { cat: 0, slot: 0, focus: "grid", btn: 0, pick: 0, sure: false, msg: "", bad: false };
  var objs = [];
  var COLS = 5, SIZE = 68, GAP = 8, GX = 112, GY = 98;

  function put(o, d) { o.setDepth(d || 6101).setScrollFactor(0); objs.push(o); return o; }
  function clear() { objs.forEach(function (o) { o.destroy(); }); objs = []; }
  function text(x, y, s, size, color, extra) { return put(UI.text(scene, x, y, s, size, color, extra), 6103); }
  function hit(x, y, w, h, fn) {                       // an invisible button
    var z = put(scene.add.rectangle(x + w / 2, y + h / 2, w, h, 0x000000, 0.001), 6105);
    z.setInteractive({ useHandCursor: true });
    z.on("pointerdown", fn);
    return z;
  }
  function box(x, y, w, h, on, fill) {
    var g = put(scene.add.graphics(), 6102);
    g.fillStyle(on ? 0xffd866 : 0x3b3b6b, 1);
    g.fillRect(x, y, w, h);
    g.fillStyle(fill === undefined ? (on ? 0x2a2a52 : 0x1b1b3a) : fill, 1);
    g.fillRect(x + 3, y + 3, w - 6, h - 6);
    return g;
  }
  function icon(x, y, key, size) {                     // a sprite drawn to fit a square
    var im = put(scene.add.image(x, y, key), 6103);
    im.setScale(Math.floor(size / Math.max(im.width, im.height)));
    return im;
  }

  function entries() { return INVENTORY.entries(reg, INVENTORY.CATS[st.cat].id); }
  function current() { return entries()[st.slot] || null; }
  function gang() { return reg.get("recruited").slice(); }

  function say(msg, bad) { st.msg = msg; st.bad = !!bad; SND.sfx(bad ? "error" : "ok"); draw(); }

  function setCat(i) {
    st.cat = (i + INVENTORY.CATS.length) % INVENTORY.CATS.length;
    st.slot = 0; st.btn = 0; st.sure = false; st.msg = "";
    if (st.focus !== "side") st.focus = "grid";
    SND.sfx("move");
    draw();
  }
  function setSlot(i) {
    st.slot = i; st.focus = "grid"; st.btn = 0; st.sure = false; st.msg = "";
    SND.sfx("move");
    draw();
  }

  // the two buttons under the picture
  function buttons(e) {
    if (!e) return [];
    var first = e.type === "gear" ? "EQUIP" : (e.type === "key" ? "OPEN IT" : "USE");
    return [first, st.sure ? "SURE?" : "DROP"];
  }

  function press(b) {
    var e = current();
    if (!e) return;
    st.btn = b;
    if (b === 0) { st.sure = false; primary(e); } else drop(e);
  }

  function primary(e) {
    if (e.type === "key") {
      if (battle) return say("NOT IN THE MIDDLE OF A FIGHT.", true);
      close();
      PHONE.open(scene);
      return;
    }
    if (e.type === "gear") {
      if (battle) return say("CHANGE GEAR WHEN YOU ARE NOT FIGHTING.", true);
      var now = gang().indexOf(LOOT.wearer(reg, e.id));
      st.focus = "pick"; st.pick = Math.max(0, now); st.msg = "";
      SND.sfx("ok");
      draw();
      return;
    }
    if (e.type === "drink") return say("IT WORKS BY ITSELF IN YOUR NEXT FIGHT.");
    if (!battle) return say("SAVE IT FOR A FIGHT. EVERYONE IS FINE NOW.", true);
    // in a fight: go straight to choosing who gets it
    if (scene.mode !== "menu") return say(scene.mode === "move" ? "FINISH MOVING FIRST, THEN USE IT." : "WAIT FOR YOUR FRIEND'S TURN.", true);
    var h = scene.actingHero;
    var why = scene.blockedReason(h, { item: e.id, id: "item", target: D.items[e.id].team ? "self" : "ally", min: 0, max: 99 });
    if (why) return say(why, true);
    close();
    if (!scene.inBag) scene.bagMenu(h);
    var i = scene.menuOptions.findIndex(function (o) { return o.skill.item === e.id; });
    if (i >= 0) scene.pick(h, i);
  }

  function drop(e) {
    if (battle) return say("NOT IN THE MIDDLE OF A FIGHT.", true);
    if (e.type === "gear") return say("YOU WON THAT. KEEP IT.", true);
    if (e.type === "key") return say("YOU CAN'T THROW AWAY YOUR PHONE.", true);
    if (!st.sure) { st.sure = true; st.msg = "PRESS AGAIN TO THROW ONE AWAY."; st.bad = true; SND.sfx("error"); draw(); return; }
    st.sure = false;
    if (e.type === "drink") reg.set("drink", null);
    else LOOT.add(reg, e.id, -1);
    SAVE.autosave(reg);
    st.slot = Math.min(st.slot, Math.max(0, entries().length - 1));
    if (!current() || current().id !== e.id) st.focus = "grid";
    say("THROWN AWAY.");
  }

  function give(i) {                                   // i = a friend in the gang, or past the end for nobody
    var e = current();
    var who = gang()[i] || null;
    LOOT.equip(reg, e.id, who);
    SAVE.autosave(reg);
    st.focus = "buttons";
    SND.sfx("join");
    st.msg = ""; draw();
  }

  /* ---------------- drawing ---------------- */
  function draw() {
    clear();
    var dim = put(scene.add.rectangle(W / 2, 300, W, 600, 0x000000, 0.72), 6100);
    dim.setInteractive();
    put(UI.panel(scene, 16, 16, 768, 568), 6101);
    var cat = INVENTORY.CATS[st.cat];
    var all = entries();

    text(112, 32, "INVENTORY", 18, UI.GOLD);
    text(112, 68, cat.name, 9, "#9ec5ff");
    text(484, 68, "SLOTS " + INVENTORY.entries(reg, "all").length + "/" + INVENTORY.SLOTS, 9, UI.DIM).setOrigin(1, 0);

    // categories down the left side
    var side = put(scene.add.graphics(), 6102);
    side.fillStyle(0x23234a, 1);
    side.fillRect(30, 90, 66, 300);
    INVENTORY.CATS.forEach(function (c, i) {
      var y = 98 + i * 72, on = i === st.cat;
      box(34, y, 58, 58, on && st.focus === "side", on ? 0xffd866 : 0x1b1b3a);
      var im = icon(63, y + 29, c.icon, 40);
      if (on) im.setTint(0xffffff);
      else im.setAlpha(0.65);
      hit(34, y, 58, 58, function () { st.focus = "grid"; setCat(i); });
    });

    // the grid
    for (var i = 0; i < INVENTORY.SLOTS; i++) {
      var x = GX + (i % COLS) * (SIZE + GAP), y = GY + Math.floor(i / COLS) * (SIZE + GAP);
      var sel = i === st.slot;
      box(x, y, SIZE, SIZE, sel && st.focus !== "side");
      var e = all[i];
      if (e) {
        icon(x + SIZE / 2, y + SIZE / 2 - 2, INVENTORY.LOOKS[e.id].icon, 50);
        if (e.type === "item") text(x + SIZE - 5, y + SIZE - 4, "x" + e.n, 8, "#ffffff", { stroke: "#1a1a24", strokeThickness: 4, raw: true }).setOrigin(1, 1);
        var worn = e.type === "gear" && LOOT.wearer(reg, e.id);
        if (worn) put(scene.add.image(x + SIZE - 14, y + SIZE - 14, worn + "_face"), 6104).setScale(1.6);
      }
      (function (n) { hit(x, y, SIZE, SIZE, function () { setSlot(n); }); })(i);
    }

    text(112, 478, TOUCH.on ? "TAP A THING.  B: CLOSE" : "ARROWS: MOVE   ENTER: CHOOSE   Q / E: TABS", 8, UI.DIM);

    // the gang and the money
    gang().forEach(function (id, n) {
      var x = 128 + n * 74;
      var g = D.gear[(reg.get("equip") || {})[id]];
      put(scene.add.image(x, 514, id + "_face"), 6103).setScale(3);
      put(scene.add.image(x - 14, 542, "i_heart"), 6103).setScale(1.5);
      text(x - 2, 542, String(D.heroes[id].hp + ((g && g.maxHp) || 0)), 8, "#ffffff", { raw: true }).setOrigin(0, 0.5);
    });
    put(scene.add.image(124, 566, "coin"), 6103).setScale(2);
    text(142, 566, String(reg.get("gold")), 11, UI.GOLD, { raw: true }).setOrigin(0, 0.5);

    // close
    var shut = text(770, 32, TOUCH.on ? "CLOSE  X" : "CLOSE  [TAB]", 9, UI.GOLD, { backgroundColor: "#2a2a52", padding: { x: 8, y: 6 } }).setOrigin(1, 0);
    shut.setDepth(6106).setInteractive({ useHandCursor: true });
    shut.on("pointerdown", function () { SND.sfx("back"); close(); });

    detail(current());
  }

  function detail(e) {
    put(UI.panel(scene, 502, 90, 266, 480), 6101);
    var cx = 635;
    if (!e) {
      text(cx, 300, "AN EMPTY SLOT.", 9, UI.DIM).setOrigin(0.5);
      return;
    }
    var look = INVENTORY.LOOKS[e.id];
    var glow = put(scene.add.graphics(), 6102);
    glow.fillStyle(0x2a2a52, 1);
    glow.fillRect(cx - 66, 106, 132, 132);
    icon(cx, 172, look.icon, 116);
    text(cx, 252, e.name, 11, UI.GOLD, { wordWrap: { width: 240 }, align: "center" }).setOrigin(0.5, 0);
    var d = text(cx, 292, e.desc, 8, "#ffffff", { wordWrap: { width: 232 }, align: "center", lineSpacing: 6 }).setOrigin(0.5, 0);
    var note = text(cx, d.y + d.height + 14, look.note, 8, UI.DIM, { wordWrap: { width: 232 }, align: "center", lineSpacing: 6 }).setOrigin(0.5, 0);
    var worn = e.type === "gear" && LOOT.wearer(reg, e.id);
    if (worn) text(cx, note.y + note.height + 14, "WORN BY: " + D.heroes[worn].name, 8, "#7be08a").setOrigin(0.5, 0);
    if (st.msg) text(cx, 466, st.msg, 8, st.bad ? "#ff9b9b" : "#7be08a", { wordWrap: { width: 236 }, align: "center", lineSpacing: 5 }).setOrigin(0.5);

    if (st.focus === "pick") {
      var ids = gang();
      var n = ids.length + 1;                          // the last one is "nobody"
      var left = cx - (n * 38 - 4) / 2;
      text(cx, 490, "WHO WEARS IT?", 8, "#9ec5ff").setOrigin(0.5);
      for (var i = 0; i < n; i++) {
        var x = left + i * 38;
        box(x, 504, 34, 34, i === st.pick);
        if (ids[i]) put(scene.add.image(x + 17, 521, ids[i] + "_face"), 6103).setScale(2);
        else text(x + 17, 521, "X", 10, "#ff9b9b", { raw: true }).setOrigin(0.5);
        (function (k) { hit(x, 504, 34, 34, function () { give(k); }); })(i);
      }
      text(cx, 552, ids[st.pick] ? D.heroes[ids[st.pick]].name : "NOBODY", 8, "#ffffff").setOrigin(0.5);
      return;
    }

    buttons(e).forEach(function (label, b) {
      var x = 516 + b * 122, on = st.focus === "buttons" && st.btn === b;
      box(x, 510, 116, 44, on, on ? 0xffd866 : 0x1b1b3a);
      text(x + 58, 532, label, 11, on ? "#1a1a24" : (b ? "#ff9b9b" : "#ffffff")).setOrigin(0.5);
      hit(x, 510, 116, 44, function () { st.focus = "buttons"; press(b); });
    });
  }

  /* ---------------- keyboard ---------------- */
  function onKey(k) {
    var left = k === "LEFT" || k === "A", right = k === "RIGHT" || k === "D";
    var up = k === "UP" || k === "W", down = k === "DOWN" || k === "S";
    var ok = k === "ENTER" || k === "SPACE";
    if (k === "TAB") { SND.sfx("back"); close(); return; }
    if (k === "Q") { setCat(st.cat - 1); return; }
    if (k === "E") { setCat(st.cat + 1); return; }
    if (k === "ESC" || k === "P") {
      SND.sfx("back");
      if (st.focus === "pick") { st.focus = "buttons"; draw(); }
      else if (st.focus === "buttons") { st.focus = "grid"; st.sure = false; st.msg = ""; draw(); }
      else close();
      return;
    }
    if (st.focus === "side") {
      if (up) setCat(st.cat - 1);
      else if (down) setCat(st.cat + 1);
      else if (right || ok) { st.focus = "grid"; SND.sfx("move"); draw(); }
    } else if (st.focus === "grid") {
      var col = st.slot % COLS;
      if (left && col === 0) { st.focus = "side"; SND.sfx("move"); draw(); }
      else if (left) setSlot(st.slot - 1);
      else if (right && col < COLS - 1) setSlot(st.slot + 1);
      else if (up && st.slot >= COLS) setSlot(st.slot - COLS);
      else if (down && st.slot + COLS < INVENTORY.SLOTS) setSlot(st.slot + COLS);
      else if (ok && current()) { st.focus = "buttons"; st.btn = 0; SND.sfx("ok"); draw(); }
    } else if (st.focus === "buttons") {
      if (left || right) { st.btn = 1 - st.btn; st.sure = false; st.msg = ""; SND.sfx("move"); draw(); }
      else if (up) { st.focus = "grid"; st.sure = false; st.msg = ""; SND.sfx("move"); draw(); }
      else if (ok) press(st.btn);
    } else {                                           // choosing who wears it
      var n = gang().length + 1;
      if (left || right) { st.pick = (st.pick + (left ? n - 1 : 1)) % n; SND.sfx("move"); draw(); }
      else if (ok) give(st.pick);
    }
  }

  function close() {
    UI.popKeys(scene, onKey);
    clear();
    LINEUP.pad(scene, false);
    scene.inventory = null;
    if (opt.onClose) opt.onClose();
  }

  scene.inventory = { close: close, state: st };
  scene.events.once("shutdown", function () { scene.inventory = null; });
  UI.pushKeys(scene, onKey);
  LINEUP.pad(scene, true);                              // phones: keep the stick off the grid
  SND.sfx("ok");
  draw();
};
