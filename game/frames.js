// frames.js - more pictures for every friend: facing directions, walking, running, attacking, casting, getting hit,
// winning and falling over, with a few variants of each. The game's art is one front-facing grid per friend (art.js),
// so these are made from that grid when the game starts: the grid is cut into head, body, arms and legs, and the
// parts are moved a pixel or two (the way a pixel artist would for a quick animation) or redrawn for the back and side.
//
//   FRAMES.ensure(scene, key)                 makes all the textures of one friend (only once)
//   FRAMES.name(key, dir, action, n)          the texture name, e.g. "pk~l_walk2"   (or "" if there is none)
//   FRAMES.dir8(dx, dy)                       { d: "dl", flip: false }  the picture to use for walking that way
//   FRAMES.COUNT.walk                         how many pictures an action has
//
// Directions: d (towards you), dl (towards you, turned left), l (side), ul (away, turned left), u (away).
// The right-hand ones are the left-hand ones mirrored (flip: true), so 8 directions from 5 sets of pictures.
// Actions: idle idle2 walk run attack attack2 attack3 cast cast2 hit hit2 victory victory2 ko
// How many get made depends on GFX (POTATO: front and side, walk and the basics only; DSR: everything).
// Looks only: no rule changes.

const FRAMES = {
  COUNT: { idle: 3, idle2: 3, walk: 4, run: 4, attack: 3, attack2: 3, attack3: 3, cast: 3, cast2: 3, hit: 2, hit2: 2, victory: 3, victory2: 3, ko: 2 },
  ACTIONS: ["idle", "idle2", "walk", "run", "attack", "attack2", "attack3", "cast", "cast2", "hit", "hit2", "victory", "victory2", "ko"],
  PAD_TOP: 3,        // empty rows above, so a jump or a raised arm has room
  PAD_SIDE: 2,       // empty columns on each side, so an arm can reach out
  made: {},

  /* ---------------------------------------------------------------- the grid as a table of letters */
  grid: function (rows, w) {
    return ART.norm(rows, w).map(function (r) { return r.split(""); });
  },
  blank: function (w, h) {
    var g = [];
    for (var y = 0; y < h; y++) { g.push([]); for (var x = 0; x < w; x++) g[y].push("."); }
    return g;
  },
  copy: function (g) { return g.map(function (r) { return r.slice(); }); },
  at: function (g, x, y) { return g[y] && g[y][x] !== undefined ? g[y][x] : "."; },
  solid: function (c) { return c !== "." && c !== undefined; },

  // Move a box of the picture by (dx, dy). The box is cleared first, then painted again in the new place on top of the rest.
  move: function (g, x0, y0, x1, y1, dx, dy) {
    var h = g.length, w = g[0].length, box = [], x, y;
    for (y = y0; y <= y1; y++) for (x = x0; x <= x1; x++) {
      var c = FRAMES.at(g, x, y);
      if (FRAMES.solid(c)) { box.push([x, y, c]); g[y][x] = "."; }
    }
    box.forEach(function (p) {
      var nx = p[0] + dx, ny = p[1] + dy;
      if (nx >= 0 && ny >= 0 && nx < w && ny < h) g[ny][nx] = p[2];
    });
  },

  // find the parts of a friend: where the head ends, where the legs start, the middle, and the hair letter
  rig: function (rows, face, w) {
    var g = FRAMES.grid(rows, w), n = g.length, mid = w / 2, i, x;
    var legs = 0;
    for (i = n - 1; i >= face + 3; i--) {                                     // rows at the bottom with a gap in the middle
      var gap = !FRAMES.solid(g[i][Math.floor(mid) - 1]) || !FRAMES.solid(g[i][Math.floor(mid)]);
      if (gap) legs++; else break;
    }
    legs = Math.max(1, Math.min(3, legs));
    var count = {};
    for (i = 0; i < Math.min(3, n); i++) for (x = 0; x < w; x++) { var c = g[i][x]; if (FRAMES.solid(c)) count[c] = (count[c] || 0) + 1; }
    var hair = Object.keys(count).sort(function (a, b) { return count[b] - count[a]; })[0] || "h";
    var skin = {};
    for (i = face - 4; i < face; i++) for (x = 0; x < w; x++) { var c2 = FRAMES.at(g, x, i); if (c2 !== hair && FRAMES.solid(c2)) skin[c2] = (skin[c2] || 0) + 1; }
    var skinL = Object.keys(skin).sort(function (a, b) { return skin[b] - skin[a]; })[0] || "s";
    var top = 0;
    while (top < n && !g[top].some(FRAMES.solid)) top++;
    return { g: g, w: w, n: n, face: face, mid: mid, legs: legs, legTop: n - legs, torso: [face, n - legs - 1], hair: hair, skin: skinL, top: top };
  },

  /* ---------------------------------------------------------------- directions */
  // away from you: the face turns into hair
  back: function (R) {
    var g = FRAMES.copy(R.g), w = R.w, y, x;
    var face = {};
    for (y = 0; y < R.face; y++) for (x = 0; x < w; x++) {
      var c = g[y][x];
      if (!FRAMES.solid(c)) continue;
      if (c === R.hair || c === "H") continue;
      // anything between the hair and the neck that is not the hair: skin, eyes, mouth, cheeks, glasses
      var lower = y >= Math.max(2, R.face - 6);
      var edge = x < 3 || x > w - 4;
      if (lower && !edge) g[y][x] = R.hair;
      else if (lower) g[y][x] = R.hair;
    }
    // the neck stays a small patch of skin
    for (x = Math.floor(w / 2) - 1; x <= Math.floor(w / 2); x++) if (FRAMES.solid(g[R.face - 1][x])) g[R.face - 1][x] = R.skin;
    // little details on the front of the clothes (buttons, badges, logos) go away
    for (y = R.face; y < R.legTop; y++) for (x = 3; x < w - 3; x++) {
      var d = g[y][x];
      if ("yzxwcWCIpPFQ".indexOf(d) >= 0 && d !== R.hair) g[y][x] = FRAMES.body(g, x, y);
    }
    return g;
  },
  // the colour of the clothes next to this spot
  body: function (g, x, y) {
    var around = [FRAMES.at(g, x - 1, y), FRAMES.at(g, x + 1, y), FRAMES.at(g, x, y - 1), FRAMES.at(g, x, y + 1)];
    var seen = {}, best = null;
    around.forEach(function (c) { if (FRAMES.solid(c) && "yzxwcWC".indexOf(c) < 0) { seen[c] = (seen[c] || 0) + 1; if (!best || seen[c] > seen[best]) best = c; } });
    return best || FRAMES.at(g, x, y);
  },
  // from the side: one eye, the face pushed to the front, the back of the head in hair, a narrower body
  side: function (R) {
    var g = FRAMES.copy(R.g), w = R.w, n = R.n, y, x;
    // 1. the face: both eyes become one, nose side to the left, the right third of the head is hair
    for (y = 0; y < R.face; y++) {
      var row = g[y], first = -1, last = -1;
      for (x = 0; x < w; x++) if (FRAMES.solid(row[x])) { if (first < 0) first = x; last = x; }
      if (first < 0) continue;
      var span = last - first + 1;
      if (y >= 2 && y < R.face - 1) {
        var cut = first + Math.round(span * 0.62);
        for (x = cut; x <= last; x++) if (row[x] !== R.hair && row[x] !== "H") row[x] = R.hair;     // the back of the head
        // the eyes: the one on the right goes (it is behind the nose), the left one moves to the front edge
        var eyes = [];
        for (x = first; x <= last; x++) if (row[x] === "k") eyes.push(x);
        if (eyes.length >= 2) { row[eyes[eyes.length - 1]] = R.skin; if (eyes.length > 2) row[eyes[eyes.length - 2]] = R.skin; }
        if (eyes.length >= 1) {
          var e = eyes[0];
          if (e > first + 1) { row[e] = R.skin; row[e - 1] = "k"; }
        }
        // a nose: one skin pixel sticking out at the front on the mouth row
        if (y === R.face - 3 && FRAMES.solid(row[first])) row[first - 1] = R.skin;
      }
    }
    // 2. the body: two columns narrower (the far arm hides behind the body), the near arm in the middle
    var cols = [1, w - 2];
    for (y = R.face; y < R.legTop; y++) {
      var r2 = g[y];
      var lo = -1, hi = -1;
      for (x = 0; x < w; x++) if (FRAMES.solid(r2[x])) { if (lo < 0) lo = x; hi = x; }
      if (lo < 0) continue;
      // squeeze: drop the outer pixel on each side
      if (hi - lo > 6) { r2[lo] = "."; r2[hi] = "."; }
    }
    // 3. the feet point forward (left)
    for (y = R.legTop; y < n; y++) {
      var r3 = g[y];
      for (x = 1; x < w; x++) if (FRAMES.solid(r3[x]) && !FRAMES.solid(r3[x - 1]) && y === n - 1) { r3[x - 1] = r3[x]; break; }
    }
    return g;
  },
  // turned half-way towards you or away from you: the side picture's face, the front picture's body
  diagonal: function (R, away) {
    var s = FRAMES.side(R), f = away ? FRAMES.back(R) : R.g;
    var g = FRAMES.copy(f), w = R.w, y, x;
    for (y = 0; y < R.face; y++) {
      for (x = 0; x < Math.floor(w * 0.6); x++) {
        var c = s[y][x];
        if (!away && FRAMES.solid(c) && c !== R.hair && y >= 2) g[y][x] = c;
      }
    }
    if (!away) {
      // the face sits to the left: the right cheek becomes hair
      for (y = 2; y < R.face - 1; y++) for (x = w - 5; x < w - 2; x++) if (FRAMES.solid(g[y][x]) && g[y][x] !== "k") g[y][x] = R.hair;
    } else {
      // an ear of skin on the left
      var ey = Math.max(2, R.face - 4);
      for (x = 2; x < 5; x++) if (FRAMES.solid(g[ey][x]) && g[ey][x] === R.hair) { g[ey][x] = R.skin; break; }
    }
    return g;
  },

  /* ---------------------------------------------------------------- the parts */
  upper: function (R) { return [0, 0, R.w - 1, R.legTop - 1]; },
  // the arms are the outer 3 columns of the body rows
  arms: function (R, g, side) {
    var rows = [R.face, R.legTop - 1];
    var cols = side < 0 ? [0, 2] : [R.w - 3, R.w - 1];
    return [cols[0], rows[0], cols[1], rows[1]];
  },
  // the legs, left and right halves
  legsBox: function (R, side) {
    var mid = Math.floor(R.mid);
    return side < 0 ? [0, R.legTop, mid - 1, R.n - 1] : [mid, R.legTop, R.w - 1, R.n - 1];
  },
  go: function (g, box, dx, dy) { if (dx || dy) FRAMES.move(g, box[0], box[1], box[2], box[3], dx, dy); },

  // a copy of the base picture with parts moved: p = { body: [dx,dy] (everything above the legs), head: [dx,dy] (only the head),
  //   al: [dx,dy] (the left arm), ar: ..., ll: [dx,dy] (left leg), lr: ..., all: [dx,dy] (the whole picture) }
  pose: function (R, base, p) {
    var g = FRAMES.copy(base), b;
    if (p.ll) FRAMES.go(g, FRAMES.legsBox(R, -1), p.ll[0], p.ll[1]);
    if (p.lr) FRAMES.go(g, FRAMES.legsBox(R, 1), p.lr[0], p.lr[1]);
    if (p.al) FRAMES.go(g, FRAMES.arms(R, g, -1), p.al[0], p.al[1]);
    if (p.ar) FRAMES.go(g, FRAMES.arms(R, g, 1), p.ar[0], p.ar[1]);
    if (p.head) FRAMES.go(g, [0, 0, R.w - 1, R.face - 1], p.head[0], p.head[1]);
    if (p.body) { b = FRAMES.upper(R); FRAMES.go(g, [b[0], R.face, b[2], b[3]], p.body[0], p.body[1]); FRAMES.go(g, [0, 0, R.w - 1, R.face - 1], p.body[0], p.body[1]); }
    if (p.all) FRAMES.go(g, [0, 0, R.w - 1, R.n - 1], p.all[0], p.all[1]);
    if (p.flash) {
      for (var y = 0; y < g.length; y++) for (var x = 0; x < g[y].length; x++) if (FRAMES.solid(g[y][x])) g[y][x] = "w";
    }
    return g;
  },
  // lying down: the picture turned a quarter, feet to the right
  lie: function (R, base, flat) {
    var h = R.n, w = R.w, out = FRAMES.blank(h, w), y, x;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) out[x][h - 1 - y] = base[y][x];        // a quarter turn
    var g = FRAMES.blank(w, h);
    for (y = 0; y < w; y++) for (x = 0; x < h; x++) {
      var nx = Math.floor(x * (w / h)), ny = h - w + y;                                    // put it back into the same size, on the floor
      if (ny >= 0 && ny < h && nx < w) g[ny][nx] = out[y][x];
    }
    if (flat) FRAMES.move(g, 0, 0, w - 1, h - 1, 1, 0);
    return g;
  },

  /* ---------------------------------------------------------------- every picture of an action */
  // returns a list of tables. view: "front" (d, u), "side" (l and the half-turns)
  action: function (R, base, name, view) {
    var side = view === "side", out = [];
    var P = function (p) { out.push(FRAMES.pose(R, base, p)); };
    var spread = side ? 1 : 0;
    switch (name) {
      case "idle":
        P({}); P({ body: [0, 1], head: [0, 0] }); P({ all: [0, 0] });
        out[2] = FRAMES.blinkTable(R, base);
        break;
      case "idle2":                          // weight on one foot, one shoulder down, then a glance
        P({ body: [side ? -1 : 1, 0], al: [0, 1] });
        P({ body: [side ? -1 : 1, 0], al: [0, 1], head: [side ? -1 : 0, 0] });
        P({ ar: [0, -1] });
        break;
      case "walk":
        if (side) {
          P({ ll: [-1, 0], lr: [1, -1], al: [0, -1], ar: [0, 1] });
          P({ body: [0, -1], ll: [0, 0], lr: [0, 0] });
          P({ ll: [1, -1], lr: [-1, 0], al: [0, 1], ar: [0, -1] });
          P({ body: [0, -1] });
        } else {
          P({ ll: [0, -1], al: [0, 1], ar: [0, -1] });
          P({ body: [0, -1] });
          P({ lr: [0, -1], al: [0, -1], ar: [0, 1] });
          P({ body: [0, -1] });
        }
        break;
      case "run":
        if (side) {
          P({ body: [-1, 1], ll: [-2, 0], lr: [2, -2], al: [0, -2], ar: [0, 2] });
          P({ body: [-1, -1], ll: [0, -1], lr: [0, -1] });
          P({ body: [-1, 1], ll: [2, -2], lr: [-2, 0], al: [0, 2], ar: [0, -2] });
          P({ body: [-1, -1], ll: [0, -1], lr: [0, -1] });
        } else {
          P({ body: [0, 1], ll: [0, -2], al: [0, 2], ar: [0, -2] });
          P({ body: [0, -1] });
          P({ body: [0, 1], lr: [0, -2], al: [0, -2], ar: [0, 2] });
          P({ body: [0, -1] });
        }
        break;
      case "attack":                         // wind up, strike, recover
        P({ body: [side ? 1 : 0, 0], al: [0, -3], ar: [0, -1], head: [0, 0] });
        P({ body: [side ? -1 : 0, 1], al: [side ? -2 : 0, 1], ar: [0, 1], head: [0, 0] });
        P({ body: [0, 0], al: [0, 0] });
        break;
      case "attack2":                        // overhead: both arms up, then down hard
        P({ al: [0, -4], ar: [0, -4], body: [0, 0] });
        P({ al: [0, -5], ar: [0, -5], body: [0, -1], ll: [0, 0], lr: [0, 0] });
        P({ al: [0, 2], ar: [0, 2], body: [0, 2], head: [0, 1] });
        break;
      case "attack3":                        // a kick
        P({ body: [side ? 1 : 0, 0], lr: [side ? 1 : 0, 0], ll: [0, 0] });
        P({ body: [side ? 1 : 0, 0], ll: [side ? -2 : -1, -2], al: [0, -1], ar: [0, 1] });
        P({ body: [0, 0], ll: [side ? -1 : 0, -1] });
        break;
      case "cast":                           // hands up
        P({ al: [0, -2], ar: [0, -2], body: [0, 1] });
        P({ al: [0, -4], ar: [0, -4], body: [0, -1] });
        P({ al: [0, -3], ar: [0, -3], body: [0, 0] });
        break;
      case "cast2":                          // arms out to the sides, shaking
        P({ al: [-1, -1], ar: [1, -1], body: [0, 1] });
        P({ al: [-1, -2], ar: [1, -2], body: [0, 0], head: [0, -1] });
        P({ al: [-1, -2], ar: [1, -2], body: [1, 0] });
        break;
      case "hit":
        P({ body: [side ? 1 : 0, 1], head: [side ? 1 : 0, 1], al: [0, 1], ar: [0, 1] });
        P({ body: [0, 0], flash: true });
        break;
      case "hit2":                           // thrown back
        P({ body: [side ? 2 : 0, 0], head: [side ? 1 : 0, 0], al: [0, -3], ar: [0, -3], ll: [1, -1], lr: [1, -1] });
        P({ all: [0, -1], al: [0, -2], ar: [0, -2], flash: true });
        break;
      case "victory":                        // jump with both arms up
        P({ body: [0, 1], ll: [0, 0], lr: [0, 0] });
        P({ all: [0, -2], al: [0, -3], ar: [0, -3] });
        P({ all: [0, 0], al: [0, -2], ar: [0, -2], body: [0, 1] });
        break;
      case "victory2":                       // a fist in the air, a little hop
        P({ ar: [0, -4], body: [0, 0] });
        P({ all: [0, -1], ar: [0, -5] });
        P({ ar: [0, -4], al: [0, 1] });
        break;
      case "ko":
        out.push(FRAMES.lie(R, base, false)); out.push(FRAMES.lie(R, base, true));
        break;
    }
    return out;
  },
  // eyes shut for a moment
  blinkTable: function (R, base) {
    var g = FRAMES.copy(base);
    for (var y = 0; y < R.face; y++) for (var x = 0; x < R.w; x++) if (g[y][x] === "k" && y >= 2 && y <= R.face - 3) g[y][x] = R.skin;
    // a thin line where the eyes were
    for (var y2 = 0; y2 < R.face; y2++) {
      var first = -1, last = -1;
      for (var x2 = 0; x2 < R.w; x2++) if (base[y2][x2] === "k" && y2 >= 2 && y2 <= R.face - 3) { if (first < 0) first = x2; last = x2; }
      if (first >= 0) { g[y2][first] = "k"; g[y2][last] = "k"; }
    }
    return g;
  },

  /* ---------------------------------------------------------------- the textures */
  canvas: function (g, w, n) {
    // padded: PAD_TOP empty rows on top, PAD_SIDE empty columns left and right
    var rows = [], y, x, pad = ".".repeat(FRAMES.PAD_SIDE);
    for (y = 0; y < FRAMES.PAD_TOP; y++) rows.push(".".repeat(w + 2 * FRAMES.PAD_SIDE));
    for (y = 0; y < n; y++) rows.push(pad + g[y].join("") + pad);
    return ART.toCanvas(rows, true);
  },

  key: function (key, dir, action, n) { return key + "~" + dir + "_" + action + n; },

  // which of the five sets of pictures to make: POTATO makes the front and the side, LOW also the back
  dirsFor: function () { return GFX.q >= 2 ? ["d", "dl", "l", "ul", "u"] : (GFX.q >= 1 ? ["d", "l", "u"] : ["d", "l"]); },
  actionsFor: function () {
    var all = FRAMES.ACTIONS, q = GFX.q;
    if (q >= 3) return all;
    if (q === 2) return all.filter(function (a) { return a !== "idle2" && a !== "victory2" && a !== "cast2"; });
    return ["idle", "walk", "run", "attack", "cast", "hit", "victory", "ko"];
  },

  ensure: function (scene, key) {
    var sp = ART.sprites[key];
    if (!sp || !sp.face || FRAMES.made[key]) return !!FRAMES.made[key];
    FRAMES.made[key] = true;
    var R = FRAMES.rig(sp.rows, sp.face, sp.w);
    var bases = {
      d: R.g,
      u: FRAMES.back(R),
      l: FRAMES.side(R),
      dl: FRAMES.diagonal(R, false),
      ul: FRAMES.diagonal(R, true)
    };
    var views = { d: "front", u: "front", l: "side", dl: "side", ul: "side" };
    var dirs = FRAMES.dirsFor(), actions = FRAMES.actionsFor();
    dirs.forEach(function (dir) {
      var base = bases[dir], view = views[dir];
      actions.forEach(function (name) {
        var list = FRAMES.action(R, base, name, view);
        list.forEach(function (g, i) {
          var k = FRAMES.key(key, dir, name, i);
          if (!scene.textures.exists(k)) scene.textures.addCanvas(k, FRAMES.canvas(g, R.w, R.n));
        });
      });
    });
    return true;
  },

  // is there a picture for this? (a lower graphics level has fewer)
  has: function (scene, key, dir, action, n) { return scene.textures.exists(FRAMES.key(key, dir, action, n)); },

  // the texture name for a direction and action; falls back to the nearest picture that exists, or "" for none
  name: function (scene, key, dir, action, n) {
    var order = {
      d: ["d", "dl", "l"], dl: ["dl", "d", "l"], l: ["l", "dl", "d"], ul: ["ul", "u", "l"], u: ["u", "ul", "l", "d"]
    }[dir] || ["d"];
    var count = FRAMES.COUNT[action] || 1;
    var i = ((n % count) + count) % count;
    for (var j = 0; j < order.length; j++) {
      var k = FRAMES.key(key, order[j], action, i);
      if (scene.textures.exists(k)) return k;
    }
    return "";
  },

  // walking dx, dy on the screen -> which set of pictures, and whether to mirror it (the right-hand directions)
  dir8: function (dx, dy) {
    var ax = Math.abs(dx), ay = Math.abs(dy);
    var flip = dx > 0;            // the sets face left; walking right mirrors them
    if (ax < 0.05 && ay < 0.05) return { d: "d", flip: false };
    if (ay > ax * 2.4) return { d: dy > 0 ? "d" : "u", flip: false };
    if (ax > ay * 2.4) return { d: "l", flip: flip };
    return { d: dy > 0 ? "dl" : "ul", flip: flip };
  }
};
