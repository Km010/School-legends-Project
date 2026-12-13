// loot.js - the bag (items you use up), gear (things a friend wears) and boss drops.
// The lists of items and gear are in data.js.
//   registry "bag"   = { itemId: how many }
//   registry "gear"  = [gear ids you own]
//   registry "equip" = { heroId: gearId }   (one gear per friend)

const LOOT = {
  count: function (reg, id) { return (reg.get("bag") || {})[id] || 0; },

  // item ids you have at least one of
  items: function (reg) {
    return Object.keys(D.items).filter(function (id) { return LOOT.count(reg, id) > 0; });
  },

  add: function (reg, id, n) {
    var bag = Object.assign({}, reg.get("bag"));
    bag[id] = Math.max(0, (bag[id] || 0) + n);
    if (!bag[id]) delete bag[id];
    reg.set("bag", bag);
  },

  gear: function (reg) { return reg.get("gear") || []; },

  // false = you already had it
  giveGear: function (reg, id) {
    var list = LOOT.gear(reg).slice();
    if (list.indexOf(id) !== -1) return false;
    list.push(id);
    reg.set("gear", list);
    return true;
  },

  wearer: function (reg, gearId) {
    var eq = reg.get("equip") || {};
    return Object.keys(eq).find(function (id) { return eq[id] === gearId; }) || null;
  },

  // heroId null = nobody wears it
  equip: function (reg, gearId, heroId) {
    var eq = Object.assign({}, reg.get("equip"));
    Object.keys(eq).forEach(function (id) { if (eq[id] === gearId) delete eq[id]; });
    if (heroId) eq[heroId] = gearId;
    reg.set("equip", eq);
  },

  // A boss was beaten. Items and gear go into the bag; the caller adds the gold.
  // repeat = this boss was beaten before: on IMPOSSIBLE a rematch gives gold but no items
  drop: function (reg, stageId, diff, repeat) {
    var d = D.drops[stageId];
    var out = { gold: diff.loot, items: [], gear: null };
    Object.keys(repeat && diff.noRepeatItems ? {} : d.items).forEach(function (id) {
      LOOT.add(reg, id, d.items[id]);
      out.items.push({ id: id, n: d.items[id] });
    });
    if (LOOT.giveGear(reg, d.gear)) out.gear = d.gear;
    return out;
  }
};

/* ================= the bag inside a fight ================= */
Object.assign(BattleScene.prototype, {
  applyGear: function () {
    var reg = this.registry;
    var eq = reg.get("equip") || {};
    this.heroes.forEach(function (h) {
      var id = eq[h.id];
      var g = D.gear[id];
      if (!g || LOOT.gear(reg).indexOf(id) === -1) return;
      if (g.maxHp) { h.hp += g.maxHp; h.maxHp += g.maxHp; }
      h.dmgUp = g.dmgUp || 0;
      h.gearName = g.name;
      h.armor = g.armor || 0;
    });
  },

  bagMenu: function (h) {
    var self = this;
    var reg = this.registry;
    this.clearMenu();
    this.mode = "menu";
    this.inBag = true;
    this.menuKind = "bag";
    this.drawCursor();
    this.menuOptions = LOOT.items(reg).map(function (id) {
      var it = D.items[id];
      var s = { id: "item", item: id, name: it.name, desc: D.descOf(it), target: it.team ? "self" : "ally", min: 0, max: 99 };
      return { skill: s, reason: self.blockedReason(h, s) };
    });
    this.menuOptions.push({ skill: { id: "bagback", name: "Go back", desc: "Back to the skills." }, reason: null });
    var rows = this.menuOptions.map(function (o) {
      return { label: o.skill.name + (o.skill.item ? " x" + LOOT.count(reg, o.skill.item) : ""), disabled: !!o.reason };
    });
    this.menuTitle.setText("BAG");
    this.menu = new UI.Menu(this, 492 + DW, 480, rows, {
      size: 9, lineH: 17, depth: 120, sel: Math.max(0, this.menuOptions.findIndex(function (o) { return !o.reason; })),
      hitW: 270, confirm: function (i) { return self.menuOptions[i].skill.id !== "bagback"; },
      onMove: function () { self.describe(); },
      onChoose: function (i) { self.pick(h, i); }
    });
    this.describe();
  },

  itemReason: function (s) {
    if (this.itemsUsed >= this.rule("itemCap", Infinity)) return "NO MORE ITEMS THIS FIGHT";
    if (s.item === "yadom") return this.sickFriends().length ? null : "NOBODY HAS A BAD EFFECT";
    return this.livingHeroes().some(function (x) { return x.hp < x.maxHp; }) ? null : "NOBODY IS HURT";
  },

  useItem: function (h, s, t) {
    var self = this;
    var it = D.items[s.item];
    var lines = [];
    this.mode = "none";
    this.inBag = false;
    this.clearMenu();
    this.overlay.clear();
    this.drawCursor();
    this.actor = h;
    if (!(TEST.on && TEST.infinite)) {      // TEST MODE: items never run out
      LOOT.add(this.registry, s.item, -1);
      this.itemsUsed++;
    }
    SND.sfx("heal");

    if (it.team) {
      var share = this.healAmount(it.heal);
      lines.push(h.name + " opens the Lunch Box. Everyone gets +" + share + " HP.");
      this.livingHeroes().forEach(function (x) {
        var n = Math.min(share, x.maxHp - x.hp);
        if (n > 0) self.heal(x, n);
      });
    } else if (it.heal) {
      var x = t.who;
      var n = Math.min(this.healAmount(it.heal), x.maxHp - x.hp);
      lines.push(x === h ? h.name + " eats a Fruit Candy. +" + n + " HP."
        : h.name + " shares a Fruit Candy with " + x.name + ". +" + n + " HP.");
      this.heal(x, n);
    } else {
      var y = t.who;
      lines.push(y === h ? h.name + " takes a deep sniff of Ya Dom."
        : h.name + " waves Ya Dom under " + y.name + "'s nose.");
      this.shout(y, "AHHH!", "#7fffd4");
      this.badEffects(y).forEach(function (k) {
        y[k[0]] = typeof y[k[0]] === "boolean" ? false : 0;
        lines.push(y.name + k[1]);
      });
    }
    if (h.hw > 0) h.hw--;
    this.actor = null;
    this.endAction(lines);
  },

  /* ---------- the second panel after a win ---------- */
  showDrops: function () {
    var loot = this.loot;
    var depth = 520;
    var top = this.billTop;
    var h = Math.max(this.billHeight, 244);
    this.dropsShown = true;
    SND.sfx("coin");
    UI.panel(this, 180 + DX, top, 440, h).setDepth(depth);
    UI.text(this, W / 2, top + 18, "BOSS DROPS", 14, UI.GOLD).setOrigin(0.5, 0).setDepth(depth + 1);

    var y = top + 52;
    var line = (text, color, size) => {
      UI.text(this, W / 2, y, text, size || 10, color).setOrigin(0.5, 0).setDepth(depth + 1);
      y += 22;
    };
    line("+" + loot.gold + " GOLD", UI.GOLD);
    loot.items.forEach(function (i) { line(D.items[i.id].name + " x" + i.n, "#ffffff"); });
    if (loot.gear) {
      y += 8;
      line("NEW GEAR: " + D.gear[loot.gear].name, "#7be08a");
      line(D.gear[loot.gear].desc, "#ffffff", 8);
      line("WEAR IT IN YOUR INVENTORY (TAB)", UI.DIM, 8);
    }
    line("GOLD  " + this.registry.get("gold"), UI.GOLD);

    var hint = UI.text(this, W / 2, top + h - 22, "ENTER: CONTINUE", 9, UI.GOLD).setOrigin(0.5).setDepth(depth + 1);
    this.tweens.add({ targets: hint, alpha: 0.3, duration: 500, yoyo: true, repeat: -1 });
  }
});
