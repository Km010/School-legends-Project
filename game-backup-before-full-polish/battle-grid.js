// battle-grid.js - the grid of squares the fight happens on. Only maths here, no drawing.
// A square is { c: column, r: row }. Column 0 is on the left, row 0 is at the top.

const GRID = { cols: 14, rows: 6, tile: 64, ox: 85, oy: 62, walls: {} };   // ox: (1066 - 14 * 64) / 2

GRID.setup = function (cfg) {
  GRID.cols = cfg.cols;
  GRID.rows = cfg.rows;
  GRID.walls = {};
  cfg.tables.forEach(function (t) { GRID.walls[GRID.key(t[0], t[1])] = true; });
};

GRID.key = function (c, r) { return c + "," + r; };
GRID.inside = function (c, r) { return c >= 0 && r >= 0 && c < GRID.cols && r < GRID.rows; };
GRID.isWall = function (c, r) { return !!GRID.walls[GRID.key(c, r)]; };
GRID.dist = function (a, b) { return Math.abs(a.c - b.c) + Math.abs(a.r - b.r); };
GRID.straight = function (a, b) { return a.c === b.c || a.r === b.r; };
GRID.find = function (list, t) { return list.find(function (x) { return x.c === t.c && x.r === t.r; }); };

// Screen position of a square: its middle (x) and where a character's feet stand (y).
GRID.x = function (c) { return GRID.ox + c * GRID.tile + GRID.tile / 2; };
GRID.y = function (r) { return GRID.oy + r * GRID.tile + GRID.tile - 8; };
GRID.tileAt = function (px, py) {
  var c = Math.floor((px - GRID.ox) / GRID.tile);
  var r = Math.floor((py - GRID.oy) / GRID.tile);
  return GRID.inside(c, r) ? { c: c, r: r } : null;
};

GRID.all = function () {
  var out = [];
  for (var r = 0; r < GRID.rows; r++) {
    for (var c = 0; c < GRID.cols; c++) out.push({ c: c, r: r });
  }
  return out;
};

// Every floor square (not a table) between min and max steps away.
GRID.within = function (from, min, max) {
  return GRID.all().filter(function (t) {
    var d = GRID.dist(from, t);
    return d >= min && d <= max && !GRID.isWall(t.c, t.r);
  });
};

// Where can someone walk to? (breadth-first search)
//   opt.blocked(c, r): someone you cannot walk past
//   opt.taken(c, r):   you may walk past but cannot stop there
//   opt.hop:           can jump over tables
// Returns the squares you can stop on, the starting square first.
GRID.reach = function (start, steps, opt) {
  opt = opt || {};
  var first = { c: start.c, r: start.r, d: 0, prev: null };
  var seen = {};
  seen[GRID.key(first.c, first.r)] = true;
  var queue = [first];
  var out = [first];
  var sides = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (queue.length) {
    var cur = queue.shift();
    if (cur.d >= steps) continue;
    for (var i = 0; i < sides.length; i++) {
      var c = cur.c + sides[i][0];
      var r = cur.r + sides[i][1];
      var k = GRID.key(c, r);
      if (!GRID.inside(c, r) || seen[k]) continue;
      if (GRID.isWall(c, r) && !opt.hop) continue;
      if (opt.blocked && opt.blocked(c, r)) continue;
      var node = { c: c, r: r, d: cur.d + 1, prev: cur };
      seen[k] = true;
      queue.push(node);
      if (!GRID.isWall(c, r) && !(opt.taken && opt.taken(c, r))) out.push(node);
    }
  }
  return out;
};

// The squares to walk through to get to a node returned by GRID.reach.
GRID.path = function (node) {
  var p = [];
  while (node && node.prev) { p.unshift({ c: node.c, r: node.r }); node = node.prev; }
  return p;
};
