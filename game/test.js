// test.js - TEST MODE, switched on with a cheat code like in GTA:
//     UP UP DOWN DOWN LEFT RIGHT LEFT RIGHT, then press RIGHT CTRL
// It opens a panel on top of whatever you are doing: cheats, story switches, fights and warps.
// Nothing here is saved. Reload the page and test mode is off again (the game itself is not changed).
// To remove test mode from the game, delete this file and its <script> line in index.html and the
// three "TEST." lines in scene-battle.js (god mode, one hit kills, unlimited uses).

const TEST = {
  on: false,          // test mode is switched on (the red TEST MODE tag shows in the corner)
  god: false,         // friends take no damage
  oneHit: false,      // every hit on an enemy knocks it out
  infinite: false,    // skills never run out
  withGang: false,    // character tests: bring the rest of your gang too (instead of fighting alone)
  panel: null
};

(function () {
  var CODE = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "ControlRight"];
  var at = 0;

  window.addEventListener("keydown", function (e) {
    if (e.repeat) return;
    if (TEST.on && e.code === "ControlRight") { at = 0; TEST.open(); return; }      // test mode is on: Right Ctrl alone opens the panel
    if (e.code === CODE[at]) at++;
    else at = e.code === CODE[0] ? 1 : 0;
    if (at === CODE.length) {
      at = 0;
      TEST.open();
    }
  }, true);

  /* ---------- the little red tag in the corner ---------- */
  var tag = null;
  TEST.showTag = function () {
    if (!tag) {
      tag = document.createElement("div");
      tag.textContent = "TEST MODE";
      tag.style.cssText = "position:fixed;top:11px;left:48px;z-index:9999;padding:3px 8px;background:#c0262c;color:#fff;" +
        "font:bold 12px monospace;letter-spacing:1px;border:2px solid #fff;border-radius:4px;pointer-events:none;opacity:.9";
      document.body.appendChild(tag);
    }
    tag.style.display = TEST.on ? "block" : "none";
  };

  /* ---------- helpers ---------- */
  function liveScene() {
    return game.scene.getScenes(true).filter(function (s) { return s.keyStack && s.registry; })[0] || null;
  }

  // On the title screen nothing is set up yet: make a quick throw-away game (it is never saved).
  function ensureGame(reg) {
    if (!reg.get("recruited")) {
      SAVE.fresh(reg, { leader: "pk", story: "junior" });
      reg.set("slot", null);
    }
  }

  function allHeroIds() { return Object.keys(D.heroes); }

  function yesno(v) { return v ? "ON " : "OFF"; }

  var MAX_GANG = 5;      // the fight board has room for five friends

  var DIFFS = ["easy", "normal", "hard", "impossible"];

  /* ---------- the pages of the panel ---------- */
  // item: { label, act(scene), keep: true = stay on the page and redraw }
  function pages(scene) {
    var reg = scene.registry;
    var inBattle = scene.scene.key === "Battle" && !scene.ended;
    var gotGame = !!reg.get("recruited");
    var diff = SETTINGS.data.difficulty || "normal";

    function go(key, data, place) {
      return function () {
        TEST.close();
        ensureGame(reg);
        if (place) reg.set("place", place);
        UI.go(scene, key, data || {});
      };
    }
    function fight(data) {
      return function () {
        ensureGame(reg);
        var d = Object.assign({}, data);
        if (d.boss === "supinij") {
          d.rivals = pickRivals(reg.get("recruited"), D.difficulty[SETTINGS.data.difficulty] || D.difficulty.normal);
        }
        TEST.close();
        UI.go(scene, "Battle", d);
      };
    }
    var note = function (s) { TEST.msg = s; };

    // a fight that is only a test: nothing is rewarded or saved. kind: dummy | nette | supinij | thanet
    function testFight(id, kind) {
      return function () {
        ensureGame(reg);
        var team = [id];
        if (TEST.withGang) {
          reg.get("recruited").forEach(function (x) { if (team.length < MAX_GANG && team.indexOf(x) === -1) team.push(x); });
        }
        var d = { testTeam: team };
        if (kind === "supinij") {
          d.boss = "supinij";
          d.rivals = pickRivals(team, D.difficulty[SETTINGS.data.difficulty] || D.difficulty.normal);
        } else if (kind === "thanet") {
          d.boss = "thanet";
        } else if (kind === "kongpandin") {
          d.boss = "kongpandin";
        } else if (kind === "dummy") {
          d.boss = "dummy";
          d.dummy = true;
        }
        TEST.close();
        UI.go(scene, "Battle", d);
      };
    }

    // one page per friend: their numbers, their skills, and the fights to try them in
    var chars = {};
    allHeroIds().forEach(function (id) {
      var h = D.heroes[id];
      var who = h.name.toUpperCase();
      var rows = [{ label: "HP " + h.hp + "    ATTACK " + h.atk + "    WALK " + ((D.battle.walk || {})[id] || "?"), disabled: true }];
      h.skills.forEach(function (s) {
        if (s.passive) return;
        rows.push({ label: "- " + s.name.toUpperCase() + (s.uses ? "   (" + D.usesOf(s) + " USES)" : "") + (s.cost ? "   (" + s.cost + " RAGE)" : ""), disabled: true });
      });
      rows.push({ label: "TRAINING ROOM: A DUMMY THAT NEVER HITS BACK", act: testFight(id, "dummy") });
      rows.push({ label: "FIGHT TEACHER NETTE", act: testFight(id, "nette") });
      rows.push({ label: "FIGHT TEACHER SUPINIJ", act: testFight(id, "supinij") });
      rows.push({ label: "FIGHT THANET'S GANG", act: testFight(id, "thanet") });
      rows.push({ label: "FIGHT TEACHER KONGPANDIN", act: testFight(id, "kongpandin") });
      chars["char:" + id] = {
        title: who + "  (" + (h.role || "").toUpperCase() + ")",
        lineH: 25,
        sel: rows.length - 5,
        items: rows
      };
    });

    // the TRAINING ROOM (battle-dummy.js): an empty map with 1 or more Training Dummies that never hit back, with your whole gang
    function dummyFight(n) {
      return function () {
        ensureGame(reg);
        var d = { testTeam: reg.get("recruited").slice(0, MAX_GANG), boss: "dummy", dummy: true, rivals: [] };
        for (var i = 1; i < n; i++) d.rivals.push("dummy");
        TEST.close();
        UI.go(scene, "Battle", d);
      };
    }

    return Object.assign(chars, {
      dummy: {
        title: "TRAINING ROOM  (DUMMIES NEVER HIT BACK, 9999 HP)",
        items: [
          { label: "TEAM: YOUR GANG (" + (reg.get("recruited") || ["pk"]).length + ")   CHANGE IT IN CHEATS > GANG", disabled: true },
          { label: "1 DUMMY", act: dummyFight(1) },
          { label: "3 DUMMIES  (FOR SKILLS THAT HIT MANY)", act: dummyFight(3) },
          { label: "5 DUMMIES", act: dummyFight(5) }
        ],
        sel: 1
      },
      chars: {
        title: "TEST ONE CHARACTER",
        items: [{ label: "TEAM: " + (TEST.withGang ? "THE CHARACTER + MY GANG" : "THE CHARACTER ALONE") + "  (CHANGE)", keep: true, act: function () { TEST.withGang = !TEST.withGang; } }]
          .concat(allHeroIds().map(function (id) {
            var h = D.heroes[id];
            return { label: h.name.toUpperCase() + "   " + (h.role || "").toUpperCase() + "   HP " + h.hp, page: "char:" + id };
          }))
      },
      main: {
        title: "TEST MODE",
        items: [
          { label: "TRAINING ROOM (DUMMIES)  >", page: "dummy" },
          { label: "TEST ONE CHARACTER  >", page: "chars" },
          { label: "CHEATS  >", page: "cheats" },
          { label: "STORY  >", page: "story" },
          { label: "FIGHTS  >", page: "fights" },
          { label: "WARP  >", page: "warp" },
          { label: "TURN TEST MODE OFF", act: function () { TEST.off(); } },
          { label: "CLOSE", act: function () { TEST.close(); } }
        ]
      },
      cheats: {
        title: "CHEATS",
        items: [
          { label: "GOD MODE (FRIENDS TAKE NO DAMAGE)  " + yesno(TEST.god), keep: true, act: function () { TEST.god = !TEST.god; } },
          { label: "ONE HIT KILLS  " + yesno(TEST.oneHit), keep: true, act: function () { TEST.oneHit = !TEST.oneHit; } },
          { label: "UNLIMITED SKILLS AND ITEMS  " + yesno(TEST.infinite), keep: true, act: function () { TEST.infinite = !TEST.infinite; } },
          { label: "+1000 GOLD", keep: true, act: function () { ensureGame(reg); reg.set("gold", (reg.get("gold") || 0) + 1000); note("GOLD: " + reg.get("gold")); } },
          { label: "GANG: WHO IS IN YOUR TEAM  >", page: "gang" },
          { label: "ALL ITEMS (5 EACH) AND ALL GEAR", keep: true, act: function () {
            ensureGame(reg);
            var bag = Object.assign({}, reg.get("bag"));
            Object.keys(D.items).forEach(function (id) { bag[id] = Math.max(bag[id] || 0, 5); });
            reg.set("bag", bag);
            reg.set("gear", Object.keys(D.gear));
            note("BAG IS FULL. GEAR: " + Object.keys(D.gear).length);
          } },
          { label: "DIFFICULTY: " + diff.toUpperCase() + "  (CHANGE)", keep: true, act: function () {
            SETTINGS.set("difficulty", DIFFS[(DIFFS.indexOf(diff) + 1) % DIFFS.length]);
          } },
          { label: inBattle ? "HEAL EVERYONE (IN THIS FIGHT)" : "HEAL EVERYONE  (ONLY IN A FIGHT)", disabled: !inBattle, keep: true, act: function () {
            scene.heroes.forEach(function (h) { if (h.alive) { h.hp = h.maxHp; } });
            scene.refreshBars();
            note("EVERYONE ALIVE IS AT FULL HP");
          } },
          { label: inBattle ? "WIN THIS FIGHT NOW" : "WIN THIS FIGHT NOW  (ONLY IN A FIGHT)", disabled: !inBattle, act: function () {
            TEST.close();
            if (scene.mode === "none" || scene.mode === "msg") return;      // wait for a turn of yours
            scene.foes().forEach(function (e) { scene.dmgEnemy(e, 99999); });
            scene.endTurn();
            scene.nextTurn();
          } }
        ]
      },
      gang: {
        title: "GANG  (A FIGHT HOLDS " + MAX_GANG + ")  " + (reg.get("recruited") || []).length + " IN",
        items: allHeroIds().map(function (id) {
          var gang = reg.get("recruited") || [];
          var inGang = gang.indexOf(id) !== -1;
          return { label: D.heroes[id].name.toUpperCase() + "  " + (inGang ? "[IN THE GANG]" : "[NOT IN]"), keep: true, act: function () {
            ensureGame(reg);
            var now = reg.get("recruited").slice();
            if (inGang) {
              if (now.length <= 1) { note("THE GANG NEEDS AT LEAST ONE FRIEND"); return; }
              now.splice(now.indexOf(id), 1);
            } else {
              if (now.length >= MAX_GANG) { note("FULL: A FIGHT HOLDS " + MAX_GANG + ". TAKE SOMEONE OUT FIRST"); return; }
              now.push(id);
              var met = (reg.get("met") || []).slice();
              if (met.indexOf(id) === -1) { met.push(id); reg.set("met", met); }
            }
            reg.set("recruited", now);
            if (now.indexOf(reg.get("leader")) === -1) reg.set("leader", now.find(function (x) { return D.heroes[x].playable !== false; }) || now[0]);
          } };
        })
      },
      story: {
        title: "STORY",
        items: [
          { label: "FINISH THE WHOLE STORY (BOTH TEACHERS, GANGSTER, ALL JOBS)", keep: true, act: function () {
            ensureGame(reg);
            reg.set("won", true); reg.set("wonHistory", true); reg.set("wonGang", true); reg.set("wonGym", true);
            var jobs = {};
            D.quests.forEach(function (job) { jobs[job.id] = "done"; });
            QUESTS.set(reg, { met: true, gang: true, shades: true, jobs: jobs, follow: "main", dome: true, canteen: true, read: true, sapling: true, soil: true, planted: true, shined: true, teas: true });
            note("STORY FINISHED");
          } },
          { label: "RESET THE STORY (KEEP GANG, GOLD, BAG)", keep: true, act: function () {
            ensureGame(reg);
            reg.set("won", false); reg.set("wonHistory", false); reg.set("wonGang", false); reg.set("wonGym", false);
            reg.set("quests", {});
            note("STORY RESET");
          } },
          { label: "BEATEN: TEACHER NETTE  " + yesno(reg.get("won")), keep: true, act: function () { ensureGame(reg); reg.set("won", !reg.get("won")); } },
          { label: "BEATEN: TEACHER SUPINIJ  " + yesno(reg.get("wonHistory")), keep: true, act: function () { ensureGame(reg); reg.set("wonHistory", !reg.get("wonHistory")); } },
          { label: "BEATEN: THE GANGSTER  " + yesno(reg.get("wonGang")), keep: true, act: function () { ensureGame(reg); reg.set("wonGang", !reg.get("wonGang")); } },
          { label: "BEATEN: TEACHER KONGPANDIN  " + yesno(reg.get("wonGym")), keep: true, act: function () { ensureGame(reg); reg.set("wonGym", !reg.get("wonGym")); } }
        ]
      },
      fights: {
        title: "FIGHTS" + (gotGame ? "" : "  (A QUICK TEST GAME STARTS)"),
        items: [
          { label: "TEACHER NETTE (SCIENCE LAB)", act: fight({}) },
          { label: "TEACHER SUPINIJ (HISTORY)", act: fight({ boss: "supinij" }) },
          { label: "THANET'S GANG (TOILET)", act: fight({ boss: "thanet" }) },
          { label: "TEACHER KONGPANDIN (ENGLISH)", act: fight({ boss: "kongpandin" }) }
        ]
      },
      warp: {
        title: "WARP",
        items: [
          { label: "CLASSROOM (FLOOR 3)", act: go("World", { floor: 3, spawn: "stairs" }, { id: "classroom", floor: 3 }) },
          { label: "BUILDING 2, FLOOR 3 (BIG BOSS)", act: go("Corridor", { floor: 3, spawn: "stairs" }, { id: "corridor", floor: 3 }) },
          { label: "CAMPUS", act: go("Campus", { spawn: "building2" }, { id: "campus" }) },
          { label: "SCIENCE LAB (BUILDING 9)", act: go("Bldg9", {}, { id: "bldg9" }) },
          { label: "PHANURANGSI (BUILDING 6)", act: go("Bldg6", {}, { id: "bldg6" }) },
          { label: "SCHOOL TOILET", act: go("Toilet", {}, { id: "toilet" }) }
        ]
      }
    });
  }

  /* ---------- opening and closing ---------- */
  TEST.open = function () {
    if (TEST.panel) return;
    var scene = liveScene();
    if (!scene) return;
    if (!TEST.on) { TEST.on = true; TEST.showTag(); SND.sfx("join"); }
    TEST.build(scene);
  };

  TEST.off = function () {
    TEST.close();
    TEST.on = TEST.god = TEST.oneHit = TEST.infinite = TEST.withGang = false;
    TEST.showTag();
    SND.sfx("back");
  };

  TEST.build = function (scene) {
    var self = { scene: scene, layer: [], stack: [], page: "main", sel: 0, menu: null };
    TEST.panel = self;
    var dim = scene.add.rectangle(W / 2, 300, W, 600, 0x000000, 0.7).setDepth(7000).setInteractive();
    self.layer.push(dim);
    self.layer.push(UI.panel(scene, 40, 36, 720, 528, { edge: 0x6b1f2a }).setDepth(7001));
    self.title = UI.text(scene, 66, 58, "", 16, "#ff8a8a", { raw: true }).setDepth(7002);
    self.hint = UI.text(scene, 66, 528, "UP / DOWN: MOVE    ENTER: CHOOSE    ESC: BACK", 8, UI.DIM, { raw: true }).setDepth(7002);
    self.msg = UI.text(scene, 66, 500, "", 9, "#7dff7d", { raw: true, wordWrap: { width: 650 } }).setDepth(7002);
    self.layer.push(self.title, self.hint, self.msg);
    self.layer.forEach(function (o) { o.setScrollFactor(0); });
    self.handler = function (k) {
      if (!self.menu) return;
      if (k === "ESC") { TEST.back(); return; }
      if (k === "UP" || k === "W") self.menu.move(-1);
      else if (k === "DOWN" || k === "S") self.menu.move(1);
      else if (k === "ENTER" || k === "SPACE") self.menu.choose();
    };
    UI.pushKeys(scene, self.handler);
    TEST.msg = "";
    TEST.show("main", 0);
  };

  // draw one page
  TEST.show = function (name, sel) {
    var self = TEST.panel;
    if (!self) return;
    var scene = self.scene;
    var page = pages(scene)[name];
    self.page = name;
    if (self.menu) self.menu.destroy();
    self.title.setText(page.title);
    self.msg.setText(TEST.msg || "");
    var items = page.items.map(function (it) { return { label: it.label, disabled: !!it.disabled, raw: true }; });
    self.menu = new UI.Menu(scene, 62, 104, items, {
      size: 9, lineH: page.lineH || 32, depth: 7002, fixed: true, sel: Math.min(sel || (page.sel || 0), items.length - 1),
      onChoose: function (i) {
        var it = page.items[i];
        if (it.disabled) return;
        if (it.page) { self.stack.push({ name: name, sel: i }); TEST.msg = ""; TEST.show(it.page, 0); return; }
        TEST.msg = "";
        if (it.act) it.act();
        if (TEST.panel === self && it.keep) TEST.show(name, i);      // stay here, with the new values
      }
    });
    self.menu.texts.forEach(function (t) { t.setScrollFactor(0); });
  };

  TEST.back = function () {
    var self = TEST.panel;
    if (!self) return;
    SND.sfx("back");
    var prev = self.stack.pop();
    if (prev) { TEST.msg = ""; TEST.show(prev.name, prev.sel); }
    else TEST.close();
  };

  TEST.close = function () {
    var self = TEST.panel;
    if (!self) return;
    TEST.panel = null;
    UI.popKeys(self.scene, self.handler);
    if (self.menu) self.menu.destroy();
    self.layer.forEach(function (o) { o.destroy(); });
  };
})();
