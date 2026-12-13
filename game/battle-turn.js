// battle-turn.js - the choices at the start of a friend's turn: FIGHT, MOVE, ITEM, WAIT.
//   Fight = the skills.   Move = walk to a blue square.   Item = the bag.   Wait = end the turn.
// Each one opens its own menu. B / ESC goes back one step. On this first menu, ESC opens the
// ESC menu (party info, bag, settings and RUN AWAY LIKE A FAILURE).
// A friend can Move, change their mind and Move again, then Fight. Moving is always from where the turn began.

Object.assign(BattleScene.prototype, {
  showTurnMenu: function (h) {
    var self = this;
    this.clearMenu();
    this.mode = "menu";
    this.menuKind = "turn";
    this.inBag = false;
    this.moveFrom = null;
    this.overlay.clear();
    this.showArrow(h);
    this.drawCursor();
    this.infoText.setText("");
    this.menuOptions = [
      { skill: { id: "fight", name: "Fight", desc: "Use a skill on an enemy." }, reason: null },
      { skill: { id: "movemenu", name: "Move", desc: "Walk to a blue square. You can still fight after." },
        reason: h.stuck > 0 ? "STUCK IN SLIME! NO WALKING" : (h.gold > 0 ? "GOLDEN BODY: TOO HEAVY TO WALK" : null) },
      { skill: { id: "itemmenu", name: "Item", desc: "Use something from your bag. It takes this turn." },
        reason: this.itemsUsed >= this.rule("itemCap", Infinity) ? "NO MORE ITEMS THIS FIGHT"
          : (LOOT.items(this.registry).length ? null : "YOUR BAG IS EMPTY") },
      { skill: { id: "waitturn", name: "Wait", desc: "End the turn here without using a skill." }, reason: null }
    ];
    var rows = this.menuOptions.map(function (o) { return { label: o.skill.name, disabled: !!o.reason }; });
    this.menuTitle.setText(h.name.toUpperCase() + "'S TURN");
    this.menu = new UI.Menu(this, 492 + DW, 482, rows, {
      size: 11, lineH: 25, depth: 120, sel: this.turnSel || 0,
      hitW: 270, confirm: function (i) { return self.menuOptions[i].skill.id === "waitturn"; },   // a slip would end the turn
      onMove: function () { self.describe(); },
      onChoose: function (i) { self.pick(h, i); }
    });
    this.describe();
  },

  describeTurn: function () {
    var o = this.menuOptions[this.menu.sel];
    var txt = o.skill.name.toUpperCase() + "\n" + D.descOf(o.skill);
    if (o.reason) txt += "\n[ " + o.reason + " ]";
    if (TOUCH.on && o.skill.id === "waitturn") txt += "\nTAP TWICE TO WAIT.";
    txt += this.diff.noRun && !this.testFight ? "\nESC: MENU (PARTY)" : "\nESC: MENU (PARTY, RUN AWAY)";
    this.setHelp(txt);
    this.overlay.clear();
  },

  pickTurn: function (h, i) {
    var o = this.menuOptions[i];
    if (o.reason) {
      this.describeTurn();
      this.cameras.main.shake(100, 0.003);
      return;
    }
    this.turnSel = i;
    if (o.skill.id === "fight") this.showMenu(h);
    else if (o.skill.id === "itemmenu") this.bagMenu(h);
    else if (o.skill.id === "waitturn") { this.endTurn(); this.nextTurn(); }
    else this.beginMove(h);
  },

  // Move: always from the square the turn began on, so a friend can change their mind
  beginMove: function (h) {
    this.moveFrom = { c: h.c, r: h.r };
    if (h.c !== this.startSquare.c || h.r !== this.startSquare.r) this.placeUnit(h, this.startSquare.c, this.startSquare.r);
    this.enterMove();
  },

  // B in Move: stay where the friend was before choosing Move
  cancelMove: function () {
    var h = this.actingHero;
    var from = this.moveFrom;
    this.overlay.clear();
    if (from && (h.c !== from.c || h.r !== from.r)) this.placeUnit(h, from.c, from.r);
    this.showTurnMenu(h);
  }
});
