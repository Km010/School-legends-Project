// save.js - three save slots stored in the browser (localStorage).
// Every call is wrapped in try/catch so the game still plays if saving is blocked.

const SAVE = {
  KEY: "schoollegends.slot.",
  COUNT: 3,
  available: false,

  init: function () {
    try {
      localStorage.setItem("schoollegends.test", "1");
      localStorage.removeItem("schoollegends.test");
      this.available = true;
    } catch (e) {
      this.available = false;
    }
    return this.available;
  },

  read: function (n) {
    try {
      var raw = localStorage.getItem(this.KEY + n);
      if (!raw) return null;
      var d = JSON.parse(raw);
      if (!d || d.v !== 1) return null;
      d.recruited = (d.recruited || []).filter(function (id) { return !!D.heroes[id]; });
      // older saves did not list PK, who was always in the gang
      if (!d.pkOptional && d.recruited.indexOf("pk") === -1) d.recruited.unshift("pk");
      d.gold = typeof d.gold === "number" ? d.gold : D.startGold;
      return d;
    } catch (e) {
      return null;
    }
  },

  write: function (n, state) {
    try {
      var data = Object.assign({ v: 1, savedAt: Date.now() }, state);
      localStorage.setItem(this.KEY + n, JSON.stringify(data));
      return true;
    } catch (e) {
      return false;
    }
  },

  remove: function (n) {
    try { localStorage.removeItem(this.KEY + n); return true; } catch (e) { return false; }
  },

  list: function () {
    var out = [];
    for (var i = 1; i <= this.COUNT; i++) out.push(this.available ? this.read(i) : null);
    return out;
  },

  hasAny: function () {
    return this.list().some(function (d) { return !!d; });
  },

  snapshot: function (reg) {
    return {
      recruited: reg.get("recruited").slice(),
      pkOptional: true,
      gold: reg.get("gold"),
      won: !!reg.get("won"),
      wonHistory: !!reg.get("wonHistory"),
      wonGang: !!reg.get("wonGang"),
      wonGym: !!reg.get("wonGym"),
      playMs: reg.get("playMs") | 0,
      met: (reg.get("met") || []).slice(),
      place: reg.get("place") || DEFAULT_PLACE,
      drink: reg.get("drink") || null,
      leader: reg.get("leader") || "pk",
      story: reg.get("story") || "junior",
      bag: Object.assign({}, reg.get("bag")),
      gear: (reg.get("gear") || []).slice(),
      equip: Object.assign({}, reg.get("equip")),
      quests: Object.assign({}, reg.get("quests"))
    };
  },

  apply: function (reg, d) {
    reg.set("recruited", d.recruited.slice());
    reg.set("gold", d.gold);
    reg.set("won", !!d.won);
    reg.set("wonHistory", !!d.wonHistory);
    reg.set("wonGang", !!d.wonGang);
    reg.set("wonGym", !!d.wonGym);
    reg.set("playMs", d.playMs || 0);
    // everyone who has ever joined (older saves: whoever is in the gang now)
    reg.set("met", (d.met || d.recruited).slice());
    reg.set("drink", d.drink || null);
    reg.set("leader", d.recruited.indexOf(d.leader) !== -1 ? d.leader : d.recruited[0]);
    reg.set("story", d.story || "junior");
    reg.set("bag", Object.assign({}, d.bag));
    reg.set("gear", (d.gear || []).filter(function (id) { return !!D.gear[id]; }));
    reg.set("equip", Object.assign({}, d.equip));
    reg.set("quests", Object.assign({}, d.quests));
    var p = d.place;
    var place = p && PLACE_SCENE[p.id] ? { id: p.id, floor: p.floor | 0, room: p.room | 0 } : DEFAULT_PLACE;
    if (place.id === "momocha") place.door = p.door === "momocha2" ? "momocha2" : "momocha";    // two shops, one room: which door you used
    reg.set("place", place);
  },

  // pick = { leader, story }. A friend you play as starts in the gang (only that one).
  fresh: function (reg, pick) {
    var leader = (pick && pick.leader) || "pk";
    var gang = [leader];
    reg.set("leader", leader);
    reg.set("story", (pick && pick.story) || "junior");
    reg.set("recruited", gang.slice());
    reg.set("gold", D.startGold);
    reg.set("won", false);
    reg.set("wonHistory", false);
    reg.set("wonGang", false);
    reg.set("wonGym", false);
    reg.set("playMs", 0);
    reg.set("met", gang.slice());
    reg.set("place", DEFAULT_PLACE);
    reg.set("drink", null);
    reg.set("bag", {});
    reg.set("gear", []);
    reg.set("equip", {});
    reg.set("quests", {});
  },

  // Save to the slot the player is using. Returns true if it worked.
  autosave: function (reg) {
    var n = reg.get("slot");
    if (!n || !this.available) return false;
    return this.write(n, this.snapshot(reg));
  }
};
