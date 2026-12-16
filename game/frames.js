// frames.js - more pictures for every friend: facing directions, walking, running, attacking, casting, getting hit,
// winning and falling over, with a few variants of each. The game's art is one front-facing grid per friend (art.js),
// so these are made from that grid when the game starts: the grid is cut into head, body, arms and legs, and the
// parts are moved a pixel or two (the way a pixel artist would for a quick animation) or redrawn for the back and side.
// The side view (l) of the friends and teachers is drawn by hand instead: ART.side in art.js (see the notes there).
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
    // the hair's own width (the widest hair row near the top): the face inside it turns into hair, ears and anything
    // sticking out beyond it stay as they are
    var lo = w, hi = -1;
    for (y = 0; y < Math.min(4, R.face); y++) for (x = 0; x < w; x++) if (g[y][x] === R.hair || g[y][x] === "H") { if (x < lo) lo = x; if (x > hi) hi = x; }
    if (hi < 0) { lo = 0; hi = w - 1; }
    for (y = 2; y < R.face - 1; y++) for (x = lo; x <= hi; x++) {
      var c = g[y][x];
      if (FRAMES.solid(c) && c !== R.hair && c !== "H") g[y][x] = R.hair;
    }
    // the neck stays a small patch of skin
    for (x = Math.floor(w / 2) - 1; x <= Math.floor(w / 2); x++) if (FRAMES.solid(g[R.face - 1][x])) g[R.face - 1][x] = R.skin;
    FRAMES.plain(R, g);
    return g;
  },
  // front-only details of the clothes (stripes, buttons, badges, logos) go away: the middle of the body is one colour
  plain: function (R, g) {
    var count = {}, best = null, x, y;
    for (y = R.face; y < R.legTop; y++) for (x = 4; x <= R.w - 5; x++) {
      var c = g[y][x];
      if (FRAMES.solid(c)) { count[c.toLowerCase()] = (count[c.toLowerCase()] || 0) + 1; }
    }
    Object.keys(count).forEach(function (k) { if (!best || count[k] > count[best]) best = k; });
    if (!best) return;
    for (y = R.face; y < R.legTop; y++) for (x = 4; x <= R.w - 5; x++) if (FRAMES.solid(g[y][x])) g[y][x] = best;
  },
  // the face of the front picture slid sideways: the eyes, mouth and cheeks move by `by` pixels; with `drop`, the ones on
  // the far side are left out (they are hidden behind the nose)
  turnFace: function (R, g, by, drop) {
    var y, x, feats, skin = R.skin;
    for (y = 3; y < R.face; y++) {
      feats = [];
      for (x = 0; x < R.w; x++) {
        var c = g[y][x];
        if (FRAMES.solid(c) && c !== R.hair && c !== "H" && c.toLowerCase() !== skin.toLowerCase()) feats.push([x, c]);
      }
      feats.forEach(function (f) { g[y][f[0]] = skin; });
      feats.forEach(function (f) {
        if (drop && f[0] > R.mid) return;
        var nx = f[0] - by;
        if (nx >= 0 && FRAMES.solid(g[y][nx]) && g[y][nx] !== R.hair && g[y][nx] !== "H") g[y][nx] = f[1];
        else if (FRAMES.solid(g[y][nx + 1]) && g[y][nx + 1] !== R.hair) g[y][nx + 1] = f[1];
      });
    }
  },
  // from the side: one eye at the front edge, the back of the head in hair, a nose, no logo on the chest
  side: function (R) {
    var g = FRAMES.copy(R.g), w = R.w, y, x;
    FRAMES.turnFace(R, g, 1, true);
    for (y = 3; y < R.face - 1; y++) {
      var first = -1, last = -1;
      for (x = 0; x < w; x++) if (FRAMES.solid(g[y][x])) { if (first < 0) first = x; last = x; }
      if (first < 0) continue;
      var cut = first + Math.round((last - first + 1) * 0.66);
      for (x = cut; x <= last; x++) if (g[y][x] !== "H") g[y][x] = R.hair;
    }
    var ny = R.face - 3;                                          // the nose sticks out at the front
    for (x = 0; x < w; x++) if (FRAMES.solid(g[ny][x])) { if (x > 0 && !FRAMES.solid(g[ny][x - 1])) g[ny][x - 1] = R.skin; break; }
    FRAMES.plain(R, g);
    return g;
  },
  // turned half-way: the face slid to the front side, the clothes as they are
  diagonal: function (R, away) {
    if (away) {                                                  // the back of the head turned a little: the head slides to the front side, a cheek shows
      var b = FRAMES.back(R), y, x;
      FRAMES.move(b, 0, 0, R.w - 1, R.face - 2, -1, 0);
      for (y = R.face - 4; y < R.face - 1; y++) {
        for (x = 0; x < R.w; x++) if (FRAMES.solid(b[y][x])) { if (b[y][x] === R.hair) b[y][x] = R.skin; break; }
      }
      return b;
    }
    var g = FRAMES.copy(R.g);
    FRAMES.turnFace(R, g, 1, false);
    return g;
  },

  /* ---------------------------------------------------------------- the parts */
  // the arms are the outer 3 columns of the body rows
  armBox: function (R, side) {
    var cols = side < 0 ? [0, 2] : [R.w - 3, R.w - 1];
    return [cols[0], R.face, cols[1], R.legTop - 1];
  },
  // the legs, left and right halves
  legsBox: function (R, side) {
    var mid = Math.floor(R.mid);
    return side < 0 ? [0, R.legTop, mid - 1, R.n - 1] : [mid, R.legTop, R.w - 1, R.n - 1];
  },
  // an arm lifted or swung: it is painted only where there is nothing yet (beside the head, never over the face)
  arm: function (g, box, dx, dy) {
    var h = g.length, w = g[0].length, cells = [], x, y;
    for (y = box[1]; y <= box[3]; y++) for (x = box[0]; x <= box[2]; x++) if (FRAMES.solid(g[y][x])) { cells.push([x, y, g[y][x]]); g[y][x] = "."; }
    var keep = [];
    cells.forEach(function (c) {
      var nx = c[0] + dx, ny = c[1] + dy;
      if (nx >= 0 && ny >= 0 && nx < w && ny < h && !FRAMES.solid(g[ny][nx])) g[ny][nx] = c[2];
      else if (dx === 0 && dy === 0) g[c[1]][c[0]] = c[2];
    });
  },

  // a copy of the base picture with parts moved: p = { ll, lr: [dx,dy] the legs, al, ar: [dx,dy] the arms,
  //   body: [dx,dy] head, chest and arms together, all: [dx,dy] everything, flash: true (white) }
  pose: function (R, base, p) {
    var g = FRAMES.copy(base), x, y;
    if (p.ll) FRAMES.move(g, FRAMES.legsBox(R, -1)[0], R.legTop, FRAMES.legsBox(R, -1)[2], R.n - 1, p.ll[0], p.ll[1]);
    if (p.lr) FRAMES.move(g, FRAMES.legsBox(R, 1)[0], R.legTop, FRAMES.legsBox(R, 1)[2], R.n - 1, p.lr[0], p.lr[1]);
    if (p.al) FRAMES.arm(g, FRAMES.armBox(R, -1), p.al[0], p.al[1]);
    if (p.ar) FRAMES.arm(g, FRAMES.armBox(R, 1), p.ar[0], p.ar[1]);
    if (p.body) {
      var top = FRAMES.copy(g);
      FRAMES.move(g, 0, 0, R.w - 1, R.legTop - 1, p.body[0], p.body[1]);
      if (p.body[1] < 0) {                                       // the belt stretches down so the body stays on the legs
        for (x = 0; x < R.w; x++) for (y = R.legTop + p.body[1]; y < R.legTop; y++) if (!FRAMES.solid(g[y][x]) && FRAMES.solid(top[R.legTop - 1][x])) g[y][x] = top[R.legTop - 1][x];
      }
    }
    if (p.all) FRAMES.move(g, 0, 0, R.w - 1, R.n - 1, p.all[0], p.all[1]);
    if (p.flash) {
      for (y = 0; y < g.length; y++) for (x = 0; x < g[y].length; x++) if (FRAMES.solid(g[y][x]) && g[y][x] !== "k") g[y][x] = "w";
    }
    return g;
  },
  // lying down: the picture turned a quarter (head to the left, feet to the right), same size, on the floor
  lie: function (R, base, up) {
    var n = R.n, w = R.w, cw = Math.max(n, w), g = FRAMES.blank(cw, n), y, x;
    for (y = 0; y < n; y++) for (x = 0; x < w; x++) {
      var c = base[y][x];
      if (FRAMES.solid(c)) { var ny = n - w + x - (up ? 1 : 0); if (ny >= 0) g[ny][y] = c; }
    }
    return g;
  },

  /* ---------------------------------------------------------------- every picture of an action */
  // returns a list of tables. view: "front" (d, u), "side" (l and the half-turns)
  action: function (R, base, name, view) {
    var side = view === "side", out = [], s = side ? 1 : 0;
    var P = function (p) { out.push(FRAMES.pose(R, base, p)); };
    switch (name) {
      case "idle":
        P({}); P({ body: [0, 1] });
        out[2] = FRAMES.blinkTable(R, base);
        break;
      case "idle2":                          // weight on one foot, one shoulder down, then a glance
        P({ al: [0, 1] });
        P({ al: [0, 1], body: [side ? -1 : 1, 0] });
        P({ ar: [0, -1] });
        break;
      case "walk":
        if (side) {
          P({ ll: [-1, 0], lr: [1, -1], al: [0, 1], ar: [0, -1] });
          P({ body: [0, 1] });
          P({ ll: [1, -1], lr: [-1, 0], al: [0, -1], ar: [0, 1] });
          P({ body: [0, 1] });
        } else {
          P({ ll: [0, -1], al: [0, 1], ar: [0, -1] });
          P({ body: [0, 1], ll: [-1, 0], lr: [1, 0] });
          P({ lr: [0, -1], al: [0, -1], ar: [0, 1] });
          P({ body: [0, 1], ll: [-1, 0], lr: [1, 0] });
        }
        break;
      case "run":
        if (side) {
          P({ body: [-1, 1], ll: [-2, 0], lr: [2, -1], al: [0, 2], ar: [0, -2] });
          P({ body: [-1, 0], ll: [0, -1], lr: [0, -1] });
          P({ body: [-1, 1], ll: [2, -1], lr: [-2, 0], al: [0, -2], ar: [0, 2] });
          P({ body: [-1, 0], ll: [0, -1], lr: [0, -1] });
        } else {
          P({ body: [0, 1], ll: [0, -1], al: [0, 2], ar: [0, -2] });
          P({ ll: [-1, -1], lr: [1, -1] });
          P({ body: [0, 1], lr: [0, -1], al: [0, -2], ar: [0, 2] });
          P({ ll: [-1, -1], lr: [1, -1] });
        }
        break;
      case "attack":                         // wind up, strike, recover
        P({ body: [s, 0], ar: [0, -2] });
        P({ body: [-s, 1], al: [side ? -2 : 0, -1], ar: [0, 1] });
        P({});
        break;
      case "attack2":                        // overhead: both arms up, then down hard
        P({ al: [0, -3], ar: [0, -3] });
        P({ al: [0, -5], ar: [0, -5], body: [0, -1] });
        P({ body: [0, 1] });
        break;
      case "attack3":                        // a kick
        P({ body: [s, 0] });
        P({ body: [s, 0], ll: [side ? -2 : -1, -1], al: [0, -1], ar: [0, 1] });
        P({ ll: [side ? -1 : 0, -1] });
        break;
      case "cast":                           // hands up
        P({ al: [0, -2], ar: [0, -2], body: [0, 1] });
        P({ al: [0, -4], ar: [0, -4] });
        P({ al: [0, -3], ar: [0, -3] });
        break;
      case "cast2":                          // arms out to the sides, shaking
        P({ al: [-1, -1], ar: [1, -1] });
        P({ al: [-1, -2], ar: [1, -2] });
        P({ al: [-1, -2], ar: [1, -2], body: [1, 0] });
        break;
      case "hit":
        P({ body: [s, 1] });
        P({ flash: true });
        break;
      case "hit2":                           // thrown back
        P({ body: [side ? 2 : 0, 0], al: [0, -2], ar: [0, -2], ll: [1, 0], lr: [1, 0] });
        P({ body: [side ? 2 : 0, 0], al: [0, -2], ar: [0, -2], flash: true });
        break;
      case "victory":                        // jump with both arms up
        P({ body: [0, 1] });
        P({ all: [0, -2], al: [0, -3], ar: [0, -3] });
        P({ al: [0, -2], ar: [0, -2] });
        break;
      case "victory2":                       // a fist in the air, a little hop
        P({ ar: [0, -4] });
        P({ all: [0, -1], ar: [0, -5] });
        P({ ar: [0, -4], al: [0, 1] });
        break;
      case "ko":
        out.push(FRAMES.lie(R, base, true)); out.push(FRAMES.lie(R, base, false));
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

  /* ---------------------------------------------------------------- the side view drawn by hand (ART.side in art.js) */
  // Which way the near arm points (the picture faces left): [x step, y step] for every pixel along it, and where it starts
  // from the shoulder [x, y]. A raised arm goes up and BACK: in front of the face it would look like a long nose.
  // (upf = raised, up = further back, for winding up.)
  ARM: { down: [0, 1, 0, 0], fwd: [-0.5, 1, 0, 0], back: [0.5, 1, 0, 0], out: [-1, 0, -1, 0], upf: [0.7, -1, 1, 0], up: [1, -1, 2, 0] },
  // the far arm swings the other way
  OTHER: { down: "down", fwd: "back", back: "fwd", out: "back", upf: "down", up: "down" },

  // The hand-drawn side picture of one friend, checked against the front picture. null = none (or a wrong size).
  sideRig: function (R, key) {
    var d = ART.side && ART.side[key];
    if (!d) return null;
    var fits = function (rows, n) { return rows.length === n && rows.every(function (r) { return r.length === R.w; }); };
    var ok = fits(d.rows, R.n) && Object.keys(d.legs || {}).every(function (k) { return fits(d.legs[k], R.n - R.legTop); });
    if (!ok) { if (window.console) console.warn("frames: the side picture of " + key + " is not " + R.w + " x " + R.n); return null; }
    return { R: R, d: d, g: d.rows.map(function (r) { return r.split(""); }) };
  },

  // one arm: `behind` = the far one, in shade, and only where nothing else is painted
  paintArm: function (g, a, pose, dx, dy, behind) {
    var step = FRAMES.ARM[pose] || FRAMES.ARM.down, flat = step[1] === 0, wide = a.w || 2;
    var sleeve = a.sleeve === undefined ? a.len - 1 : a.sleeve, mine = {}, edge = [], end = [a.x + dx, a.y + dy];
    var sx = a.x + dx + step[2], sy = a.y + dy + step[3];
    var len = a.len + (step[1] < 0 ? 1 : 0);                        // a raised arm reaches one pixel further
    for (var i = 0; i < len; i++) {
      var bare = i === len - 1 || i >= sleeve;                        // the last pixel is always the hand
      var cx = sx + Math.round(step[0] * i), cy = sy + Math.round(step[1] * i) + (flat ? 1 : 0);
      for (var j = 0; j < wide; j++) {
        var x = flat ? cx : cx + j, y = flat ? cy + j : cy;
        var shade = behind || (wide > 1 && j === wide - 1);
        var c = bare ? (shade ? a.S || "S" : a.s || "s") : (shade ? a.d || a.c : a.c);
        if (!g[y] || g[y][x] === undefined) continue;
        if (behind && FRAMES.solid(g[y][x])) continue;
        g[y][x] = c; mine[x + "," + y] = 1;
        if (j === 0) edge.push(flat ? [x, y - 1] : [x - 1, y]);
      }
      end = [cx, cy];
    }
    // `line`: a colour drawn along the front of the arm wherever there is something behind it (for an arm that would
    // otherwise melt into clothes or a face of the same colour)
    if (!behind && a.line) edge.forEach(function (p) {
      if (!mine[p[0] + "," + p[1]] && g[p[1]] && FRAMES.solid(g[p[1]][p[0]])) g[p[1]][p[0]] = a.line;
    });
    // a raised or stretched-out arm crosses the face or the body: a darker line around it keeps it readable (deeper
    // skin where it crosses a face, the sleeve's shade where it crosses clothes)
    if (!behind && step[1] <= 0) Object.keys(mine).forEach(function (k) {
      var x = +k.split(",")[0], y = +k.split(",")[1];
      (flat ? [[x, y - 1], [x, y + 1]] : [[x - 1, y], [x + 1, y]]).forEach(function (q) {
        if (mine[q[0] + "," + q[1]] || !g[q[1]] || !FRAMES.solid(g[q[1]][q[0]])) return;
        var under = g[q[1]][q[0]], skin = under === (a.s || "s") || under === (a.S || "S");
        g[q[1]][q[0]] = skin ? "D" : (a.d || "k");
      });
    });
    return end;
  },

  // p = { legs: "stride" | "stride2" | "lift" | "kick", arm: a name in ARM, body, all: [dx,dy], flash, blink }
  // The result already has the empty room around it (PAD_TOP rows above, PAD_SIDE columns each side), so a raised arm,
  // a jump or a knock backwards is not cut off.
  sidePose: function (S, p) {
    var R = S.R, d = S.d, x, y, L = FRAMES.PAD_SIDE, T = FRAMES.PAD_TOP, W = R.w + 2 * L, H = R.n + T;
    var g = FRAMES.blank(W, H), legTop = R.legTop + T, face = R.face + T;
    var legs = (p.legs && d.legs && (d.legs[p.legs] || (p.legs === "stride2" ? d.legs.stride : null))) ||
               d.rows.slice(R.legTop);
    var put = function (row, gy, skip) { for (var i = 0; i < row.length; i++) if (row[i] !== skip) g[gy][i + L] = row[i]; };
    for (y = 0; y < R.legTop; y++) put(S.g[y], y + T, ".");
    if (p.blink && d.eyes) d.eyes.forEach(function (e) { if (g[e[1] + T]) g[e[1] + T][e[0] + L] = d.lid || "S"; });
    var bx = p.body ? p.body[0] : 0, by = p.body ? p.body[1] : 0;
    if (bx || by) {
      var before = FRAMES.copy(g);
      FRAMES.move(g, 0, 0, W - 1, legTop - 1, bx, by);
      for (x = 0; x < W; x++) for (y = legTop + by; y < legTop; y++) {       // lifted: the belt stretches down
        if (!FRAMES.solid(g[y][x]) && FRAMES.solid(before[legTop - 1][x])) g[y][x] = before[legTop - 1][x];
      }
    }
    legs.forEach(function (row, i) { put(row, legTop + i, "."); });             // the legs stay in front of a ducking body
    var pose = p.arm || "down";
    var at = function (a) {                                                      // an arm spec moved into the roomy grid
      var o = {}, k; for (k in a) o[k] = a[k]; o.x = a.x + L; o.y = a.y + T; return o;
    };
    if (d.far !== false && d.arm) {
      var far = d.far || { x: d.arm.x + 1, y: d.arm.y, len: d.arm.len, w: d.arm.w, sleeve: d.arm.sleeve, c: d.arm.c, d: d.arm.d, s: d.arm.s, S: d.arm.S };
      FRAMES.paintArm(g, at(far), FRAMES.OTHER[pose], bx, by, true);
    }
    var hand = d.arm ? FRAMES.paintArm(g, at(d.arm), pose, bx, by, false) : null;
    if (d.item && hand) {
      var raised = (FRAMES.ARM[pose] || FRAMES.ARM.down)[1] < 0;
      d.item.rows.forEach(function (row, iy) {
        for (var ix = 0; ix < row.length; ix++) {
          var tx = hand[0] + (d.item.dx || 0) + ix, ty = hand[1] + (d.item.dy || 0) + iy;
          if (row[ix] === "." || !g[ty] || g[ty][tx] === undefined) continue;
          if (raised && ty < face + by && FRAMES.solid(g[ty][tx])) continue;     // held up: never in front of the face
          g[ty][tx] = row[ix];
        }
      });
    }
    FRAMES.tidy(g);
    if (p.all) FRAMES.move(g, 0, 0, W - 1, H - 1, p.all[0], p.all[1]);
    if (p.flash) for (y = 0; y < H; y++) for (x = 0; x < W; x++) if (FRAMES.solid(g[y][x]) && g[y][x] !== "k") g[y][x] = "w";
    return g;
  },

  // small bits that touch nothing (the far hand showing past the head, say) are rubbed out
  tidy: function (g) {
    var H = g.length, W = g[0].length, seen = {}, parts = [], x, y;
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      if (!FRAMES.solid(g[y][x]) || seen[y * W + x]) continue;
      var cells = [], todo = [[x, y]];
      seen[y * W + x] = 1;
      while (todo.length) {
        var c = todo.pop();
        cells.push(c);
        for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
          var u = c[0] + dx, v = c[1] + dy;
          if (u >= 0 && v >= 0 && u < W && v < H && FRAMES.solid(g[v][u]) && !seen[v * W + u]) { seen[v * W + u] = 1; todo.push([u, v]); }
        }
      }
      parts.push(cells);
    }
    parts.forEach(function (cells) { if (cells.length < 10) cells.forEach(function (c) { g[c[1]][c[0]] = "."; }); });
  },

  // every picture of an action, seen from the side (same counts as COUNT)
  SIDE: {
    idle: [{}, { body: [0, 1] }, { blink: true }],
    idle2: [{ arm: "fwd" }, { arm: "fwd", body: [-1, 0] }, { arm: "back" }],
    walk: [{ legs: "stride", arm: "back", body: [0, 1] }, {}, { legs: "stride2", arm: "fwd", body: [0, 1] }, {}],
    run: [{ legs: "stride", arm: "back", body: [-1, 1] }, { legs: "lift", body: [-1, 0] },
          { legs: "stride2", arm: "fwd", body: [-1, 1] }, { legs: "lift", body: [-1, 0] }],
    attack: [{ arm: "back", body: [1, 0] }, { arm: "out", body: [-1, 1], legs: "stride" }, {}],
    attack2: [{ arm: "up" }, { arm: "upf", body: [0, -1] }, { arm: "fwd", body: [0, 1], legs: "stride" }],
    attack3: [{ arm: "back", body: [1, 0] }, { arm: "back", body: [1, 0], legs: "kick" }, { legs: "stride" }],
    cast: [{ arm: "fwd", body: [0, 1] }, { arm: "upf" }, { arm: "upf", body: [0, 1] }],
    cast2: [{ arm: "out" }, { arm: "out", body: [0, 1] }, { arm: "out", body: [1, 0] }],
    hit: [{ body: [1, 1] }, { flash: true }],
    hit2: [{ body: [2, 0], arm: "upf", legs: "stride" }, { body: [2, 0], arm: "upf", legs: "stride", flash: true }],
    victory: [{ body: [0, 1] }, { all: [0, -2], arm: "upf", legs: "lift" }, { arm: "upf" }],
    victory2: [{ arm: "up" }, { arm: "up", all: [0, -1] }, { arm: "upf" }]
  },
  sideAction: function (S, name) {
    if (name === "ko") {
      var L = FRAMES.PAD_SIDE, flat = FRAMES.sidePose(S, {}).slice(FRAMES.PAD_TOP).map(function (r) { return r.slice(L, L + S.R.w); });
      return [FRAMES.lie(S.R, flat, true), FRAMES.lie(S.R, flat, false)];
    }
    return (FRAMES.SIDE[name] || []).map(function (p) { return FRAMES.sidePose(S, p); });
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
    var hand = FRAMES.sideRig(R, key);                      // a hand-drawn side view wins over the made one
    dirs.forEach(function (dir) {
      var base = bases[dir], view = views[dir];
      actions.forEach(function (name) {
        var list = dir === "l" && hand ? FRAMES.sideAction(hand, name) : FRAMES.action(R, base, name, view);
        list.forEach(function (g, i) {
          var k = FRAMES.key(key, dir, name, i);
          if (scene.textures.exists(k)) return;
          var full = g.length === R.n + FRAMES.PAD_TOP;                  // a hand-drawn side picture has its room already
          scene.textures.addCanvas(k, full ? ART.toCanvas(g.map(function (r) { return r.join(""); }), true) : FRAMES.canvas(g, g[0].length, R.n));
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
    var dirs = FRAMES.dirsFor();                            // pictures left over from a higher level are not used
    for (var j = 0; j < order.length; j++) {
      if (dirs.indexOf(order[j]) < 0) continue;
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
