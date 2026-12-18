// wide.js - the game is 1066 x 600 (16:9, see W in scene-title.js). This file does two jobs:
//   * MENUS (pause, inventory, line-up, shop, test panel) are written for an 800 wide box: they are moved
//     to the middle of the screen here. Anything drawn at depth 5100 - 7999 counts as a menu.
//   * a screen even wider than 16:9 (a long phone) gets a wider canvas: the campus shows more map, and the
//     "Sides" scene paints a little more of the room at both sides. To change what is out there, edit PAINT.

const WIDE = { vw: 1066, ox: 0, MAX: 1600 };     // canvas width now, and where the game's middle starts

(function () {
  if (game.isBooted) start(); else game.events.once("ready", start);

  function follows(s) { return !!s.cameras.main._follow; }
  function hasCamera(s, cam) { return !!cam && s.cameras.cameras.indexOf(cam) !== -1; }

  /* ---------- two cameras: one draws the map, one draws the screen things (also used by zoom.js) ---------- */
  function unfilter(s) {
    s.children.list.forEach(function (o) { o.cameraFilter = 0; o.__zc = undefined; });
  }
  WIDE.split = function (s) {
    if (!hasCamera(s, s.__hud)) {
      unfilter(s);
      s.__hud = s.cameras.add(WIDE.ox, 0, W, 600);
    }
    return s.__hud;
  };
  WIDE.unsplit = function (s) {
    if (hasCamera(s, s.__hud)) {
      unfilter(s);
      s.cameras.remove(s.__hud);
    }
    s.__hud = null;
  };
  WIDE.sort = function (s, hudCam) {
    var main = s.cameras.main.id, ui = hudCam.id;
    var list = s.children.list;
    for (var i = 0; i < list.length; i++) {
      var o = list[i];
      var hud = zoomIsHud(s, o) ? 1 : 2;               // zoom.js says which is which
      if (o.__zc !== hud) { o.__zc = hud; o.cameraFilter = hud === 1 ? main : ui; }
    }
  };

  /* ---------- what is painted at the sides ---------- */
  // All in the game's own coordinates: the game is 0..W, x0 (below 0) and x1 (above W) are the screen edges.
  function band(g, x0, x1, y0, y1, color, alpha) {
    g.fillStyle(color, alpha === undefined ? 1 : alpha);
    g.fillRect(x0, y0, x1 - x0, y1 - y0);
  }
  // spots going outwards on both sides: fn(x, k), every `step` pixels, the first `gap` pixels outside the middle
  function sides(ox, gap, step, fn) {
    for (var k = 0; gap + k * step < ox + step; k++) {
      fn(-gap - k * step, k);
      fn(W + gap + k * step, k);
    }
  }
  // a tiled floor lined up with the 40 pixel tiles of the room
  function tiles(g, x0, x1, y0, rows, a, b) {
    var first = Math.floor((x0 - 40) / 40), last = Math.ceil((x1 - 40) / 40);
    for (var ty = 0; ty < rows; ty++) {
      for (var tx = first; tx < last; tx++) {
        g.fillStyle((((tx + ty) % 2) + 2) % 2 ? a : b, 1);
        g.fillRect(40 + tx * 40, y0 + ty * 40, 40, 40);
      }
    }
  }
  function tree(g, x, y, r) {
    g.fillStyle(0x6b4f3a, 1); g.fillRect(x - 4, y, 8, r + 8);
    g.fillStyle(0x3a8a45, 1); g.fillCircle(x, y, r);
    g.fillStyle(0x4fae5a, 1); g.fillCircle(x - r * 0.25, y - r * 0.25, r * 0.65);
  }

  var PAINT = {
    title: function (g, x0, x1, ox) {
      for (var i = 0; i < 30; i++) {                          // the same night blue as the title screen
        var t = i / 29;
        var c = (Math.round(11 + 28 * t) << 16) | (Math.round(21 + 43 * t) << 8) | Math.round(48 + 62 * t);
        band(g, x0, x1, i * 20, i * 20 + 21, c);
      }
      sides(ox, 50, 110, function (x, k) {
        g.fillStyle(0xffd866, 0.35);
        [[0, 90], [30, 250], [-20, 410], [25, 530]].forEach(function (p, j) {
          var y = p[1] + ((k * 47 + j * 13) % 50);
          g.fillRect(x + p[0] - 1, y - 6, 3, 15); g.fillRect(x + p[0] - 7, y, 15, 3);
        });
      });
    },

    classroom: function (g, x0, x1, ox) {
      tiles(g, x0, x1, 156, 10, 0xe6e0d2, 0xddd6c6);
      band(g, x0, x1, 56, 156, 0x9fcbe6);
      band(g, x0, x1, 132, 156, 0x86b7d6);
      band(g, x0, x1, 150, 156, 0x8c4a3a);
      band(g, x0, x1, 56, 78, 0xf4f6f8);
      band(g, x0, x1, 74, 78, 0xd7dce2);
      sides(ox, 80, 150, function (x) {                       // windows, and desks with chairs
        g.fillStyle(0xf2f4f6, 1); g.fillRect(x - 46, 86, 92, 52);
        g.fillStyle(0xbfe3f5, 1); g.fillRect(x - 41, 91, 39, 42); g.fillRect(x + 2, 91, 39, 42);
        g.fillStyle(0x4fae5a, 1); g.fillCircle(x - 22, 128, 9); g.fillCircle(x + 24, 130, 7);
        [280, 380, 480].forEach(function (y) {
          g.fillStyle(0x4a3326, 1); g.fillRect(x - 26, y + 8, 5, 22); g.fillRect(x + 21, y + 8, 5, 22);
          g.fillStyle(0xb98250, 1); g.fillRect(x - 32, y - 4, 64, 14);
          g.fillStyle(0x3a6ea5, 1); g.fillRect(x - 14, y + 18, 28, 12);
        });
      });
    },

    corridor: function (g, x0, x1, ox, s) {
      var c = s.theme;
      var V = CVIEW.sideKit(s);                               // sky and lawn like the picture in the middle
      V.sky.forEach(function (b) { band(g, x0, x1, b[0], b[1], b[2]); });
      band(g, x0, x1, V.hz - 16, V.hz + 1, V.hill);
      V.ground.forEach(function (b) { band(g, x0, x1, b[0], b[1], b[2]); });
      sides(ox, 90, 260, function (x) {
        g.fillStyle(V.wall, 1); g.fillRect(x - 70, 470, 140, 54);
        g.fillStyle(V.roof, 1); g.fillRect(x - 74, 466, 148, 6);
        g.fillStyle(V.glass, 1);
        for (var w = 0; w < 6; w++) g.fillRect(x - 58 + w * 22, 484, 12, 14);
        g.fillStyle(V.leaf[0], 1); g.fillCircle(x + 105, 504, 28);
        g.fillStyle(V.leaf[1], 1); g.fillCircle(x + 109, 498, 21);
        g.fillStyle(V.leaf[2], 1); g.fillCircle(x + 114, 492, 11);
      });
      tiles(g, x0, x1, 156, 6, c.floorA, c.floorB);
      band(g, x0, x1, 56, 156, c.wall);
      band(g, x0, x1, 128, 156, c.base);
      band(g, x0, x1, 150, 156, c.baseDark);
      band(g, x0, x1, 56, 78, c.beam);
      band(g, x0, x1, 56, 61, c.ceil);
      band(g, x0, x1, 74, 78, c.beamEdge);
      sides(ox, 70, 150, function (x) {                       // more classroom doors and columns
        g.fillStyle(0x2a2118, 1); g.fillRect(x - 26, 88, 52, 68);
        g.fillStyle(c.door === "brown" ? 0x8a5a3a : 0xcfd8dc, 1); g.fillRect(x - 22, 92, 44, 64);
        g.fillStyle(0xbfe3f5, 1); g.fillRect(x - 16, 98, 32, 18);
        g.fillStyle(0xffd866, 1); g.fillRect(x + 12, 128, 5, 5);
        g.fillStyle(c.column, 1); g.fillRect(x + 68, 78, 14, 78);
        g.fillStyle(c.columnDark, 1); g.fillRect(x + 78, 78, 4, 78);
      });
      band(g, x0, x1, 400, 422, c.lowWall);
      band(g, x0, x1, 390, 402, c.ledge);
      band(g, x0, x1, 400, 402, c.ledgeDark);
      band(g, x0, x1, 416, 422, c.lowWallDark);
    },

    toilet: function (g, x0, x1, ox) {
      tiles(g, x0, x1, 220, 9, 0xdde5e8, 0xd0dadd);
      band(g, x0, x1, 556, 600, 0x0b1020);
      band(g, x0, x1, 56, 220, 0xf4e8c8);
      band(g, x0, x1, 150, 220, 0xe9dbb4);
      band(g, x0, x1, 56, 72, 0xfaf3df);
      band(g, x0, x1, 216, 221, 0xb8a77a);
      sides(ox, 55, 90, function (x) {                        // more stalls
        g.fillStyle(0xb8620f, 1); g.fillRect(x - 36, 100, 72, 120);
        g.fillStyle(0xef8f2a, 1); g.fillRect(x - 32, 104, 64, 108);
        g.fillStyle(0xf7ab55, 1); g.fillRect(x - 24, 112, 48, 40);
        g.fillStyle(0x6a7380, 1); g.fillRect(x + 18, 162, 8, 8);
      });
    },

    shoeshop: function (g, x0, x1) {
      band(g, x0, x1, 0, 150, 0x3b8189);
      band(g, x0, x1, 150, 186, 0x2f6f76);
      band(g, x0, x1, 180, 186, 0xc9a05c);
      band(g, x0, x1, 186, 258, 0x6b4527);
      band(g, x0, x1, 249, 258, 0x3b2516);
      for (var j = 0; j < 13; j++) {
        band(g, x0, x1, 258 + j * 27, 285 + j * 27, j % 2 ? 0xa4713f : 0x9a6a3b);
        band(g, x0, x1, 282 + j * 27, 285 + j * 27, 0x7d5430);
      }
    },

    hall: function (g, x0, x1) {                              // the Auditorium: ceiling, white wall, wooden floor
      band(g, x0, x1, 0, 114, 0xd6d0c6);
      band(g, x0, x1, 114, 123, 0xf6f3ee);
      band(g, x0, x1, 123, 324, 0xdcd8d0);
      for (var j = 0; j * 21 < 276; j++) {
        band(g, x0, x1, 324 + j * 21, 342 + j * 21, j % 2 ? 0x8f5e3a : 0x855535);
        band(g, x0, x1, 342 + j * 21, 345 + j * 21, 0x6f4529);
      }
    },

    momocha: function (g, x0, x1) {
      band(g, x0, x1, 0, 132, 0xf8c9dc);
      band(g, x0, x1, 132, 192, 0xf3b6cf);
      band(g, x0, x1, 36, 72, 0xff6fae);
      band(g, x0, x1, 186, 195, 0xd9b48a);
      band(g, x0, x1, 195, 249, 0xfff3e6);
      band(g, x0, x1, 249, 258, 0xc99a72);
      for (var j = 0; j < 9; j++) band(g, x0, x1, 258 + j * 42, 300 + j * 42, j % 2 ? 0xf4e2cf : 0xeac9c9);
    },

    garden: function (g, x0, x1, ox) {                        // Building 9 stands on grass
      band(g, x0, x1, 0, 600, 0xa9cf8e);
      band(g, x0, x1, 520, 560, 0xdad4c4);
      sides(ox, 70, 130, function (x, k) {
        tree(g, x, 140 + (k % 2) * 40, 34);
        tree(g, x + 20, 320 + ((k + 1) % 2) * 50, 28);
        tree(g, x - 10, 450, 22);
        g.fillStyle(0xffffff, 1); g.fillRect(x + 40, 240, 5, 5); g.fillRect(x - 36, 380, 5, 5);
        g.fillStyle(0xffd866, 1); g.fillRect(x + 30, 262, 5, 5); g.fillRect(x - 48, 224, 5, 5);
      });
    },

    // ---- the fight boards ----
    "battle:nette": function (g, x0, x1, ox) {
      band(g, x0, x1, 0, 600, 0x2f5670);
      band(g, x0, x1, 0, GRID.oy - 4, 0x3f6f8f);
      band(g, x0, x1, GRID.oy - 4, GRID.oy, 0xf0b84a);
      var cols = [0xff6b9a, 0x7be08a, 0x6fb3ff, 0xffd866];
      sides(ox, 50, 100, function (x, k) {                    // more shelves of flasks
        for (var sh = 0; sh < 3; sh++) {
          var y = 92 + sh * 118;
          g.fillStyle(0x6b4f3a, 1); g.fillRect(x - 32, y, 64, 60);
          g.fillStyle(0xe8dfc8, 1); g.fillRect(x - 28, y + 4, 56, 52);
          for (var f = 0; f < 2; f++) {
            g.fillStyle(cols[(sh + f + k) % 4], 1); g.fillRect(x - 20 + f * 26, y + 30, 16, 22);
            g.fillStyle(0xffffff, 0.85); g.fillRect(x - 16 + f * 26, y + 18, 8, 12);
          }
        }
      });
    },
    "battle:thanet": function (g, x0, x1, ox) {
      band(g, x0, x1, 0, 600, 0x2f5560);
      band(g, x0, x1, 0, GRID.oy - 4, 0x37646f);
      band(g, x0, x1, GRID.oy - 4, GRID.oy, 0xd9d2b8);
      sides(ox, 50, 100, function (x) {                       // more stall doors
        for (var d = 0; d < 3; d++) {
          var y = 92 + d * 118;
          g.fillStyle(0xb8620f, 1); g.fillRect(x - 34, y, 68, 92);
          g.fillStyle(0xef8f2a, 1); g.fillRect(x - 30, y + 4, 60, 84);
          g.fillStyle(0xf7ab55, 1); g.fillRect(x - 22, y + 12, 44, 30);
          g.fillStyle(0x6a7380, 1); g.fillRect(x + 16, y + 56, 8, 8);
        }
      });
    },
    "battle:supinij": function (g, x0, x1, ox) {
      band(g, x0, x1, 0, 600, 0x4a2f28);
      band(g, x0, x1, 0, GRID.oy - 4, 0x6e3a3f);
      band(g, x0, x1, GRID.oy - 4, GRID.oy, 0xe8c98a);
      var books = [0xd9534f, 0x4fbf9f, 0xffd866, 0x6fb3ff, 0xd67fb5];
      sides(ox, 50, 100, function (x, k) {                    // more bookshelves
        for (var sh = 0; sh < 3; sh++) {
          var y = 92 + sh * 118;
          g.fillStyle(0x6b4f3a, 1); g.fillRect(x - 32, y, 64, 78);
          g.fillStyle(0x3a2a20, 1); g.fillRect(x - 27, y + 6, 54, 30); g.fillRect(x - 27, y + 42, 54, 30);
          for (var b = 0; b < 6; b++) {
            g.fillStyle(books[(b + sh + k) % 5], 1); g.fillRect(x - 25 + b * 9, y + 10, 7, 26);
            g.fillStyle(books[(b + sh + k + 2) % 5], 1); g.fillRect(x - 25 + b * 9, y + 48, 7, 24);
          }
        }
      });
    },
    "battle:kongpandin": function (g, x0, x1, ox) {
      band(g, x0, x1, 0, 600, 0x2a3040);
      band(g, x0, x1, 0, GRID.oy - 4, 0x3a5a78);
      band(g, x0, x1, GRID.oy - 8, GRID.oy - 4, 0xe8c94a);
      band(g, x0, x1, GRID.oy - 4, GRID.oy, 0x1a1a24);
      sides(ox, 50, 100, function (x, k) {                    // more dumbbells
        for (var sh = 0; sh < 3; sh++) {
          var y = 92 + sh * 118;
          g.fillStyle(0x1a1a24, 1); g.fillRect(x - 34, y, 68, 78);
          for (var n = 0; n < 6; n++) {
            var dx = x - 29 + (n % 2) * 32, dy = y + 10 + Math.floor(n / 2) * 26;
            g.fillStyle(0xb3363e, 1); g.fillRect(x - 34, dy + 12, 68, 5);
            g.fillStyle(0x9aa0a6, 1); g.fillRect(dx + 4, dy + 4, 18, 4);
            g.fillStyle([0x585874, 0x3a6ea5, 0xd9534f][(n + sh + k) % 3], 1); g.fillRect(dx, dy, 7, 12); g.fillRect(dx + 19, dy, 7, 12);
          }
        }
      });
    },
    "battle:dummy": function (g, x0, x1, ox) {
      band(g, x0, x1, 0, 600, 0x23304a);
      band(g, x0, x1, 0, GRID.oy - 4, 0x2d3d5e);
      band(g, x0, x1, GRID.oy - 12, GRID.oy - 4, 0xd9534f);
      band(g, x0, x1, GRID.oy - 4, GRID.oy, 0xffffff);
      sides(ox, 50, 110, function (x, k) {                    // more targets and sandbags
        [0, 1, 2].forEach(function (sh) {
          var cy = 126 + sh * 118;
          if (k % 2) {
            [[30, 0xffffff], [24, 0xd9534f], [17, 0xffffff], [10, 0xd9534f], [4, 0xffd866]].forEach(function (ring) {
              g.fillStyle(ring[1], 1); g.fillCircle(x, cy, ring[0]);
            });
          } else {
            g.lineStyle(3, 0x9aa0a6, 1); g.lineBetween(x, cy - 56, x, cy - 34);
            g.fillStyle(0x8c5a3c, 1); g.fillRoundedRect(x - 18, cy - 34, 36, 70, 12);
            g.fillStyle(0x6b4128, 1); g.fillRect(x - 18, cy - 10, 36, 6); g.fillRect(x - 18, cy + 12, 36, 6);
          }
        });
      });
    }
  };

  function themeOf(s) {
    var k = s.scene.key;
    if (k === "Title" || k === "Coop") return "title";
    if (k === "World" || k === "Room") return "classroom";
    if (k === "Corridor" || k === "Bldg6") return s.theme ? "corridor" : null;
    if (k === "Bldg9") return "garden";
    if (k === "Toilet") return "toilet";
    if (k === "ShoeShop") return "shoeshop";
    if (k === "Momocha") return "momocha";
    if (k === "Hall") return "hall";
    if (k === "Battle") return s.stageId ? "battle:" + s.stageId : null;
    return null;                                              // the campus draws its own
  }

  // menus are written for an 800 wide box: slide each new piece to the middle, once
  function centreMenus(s) {
    var list = s.children.list;
    for (var i = 0; i < list.length; i++) {
      var o = list[i];
      if (o.__mid || o.depth < 5100 || o.depth >= 8000 || o.depth === 5200) continue;     // 5200 = the toast
      o.__mid = true;
      if (!(o.type === "Rectangle" && o.width >= W)) o.x += DX;
    }
  }

  // a fight on a phone held sideways: the walking-stick area keeps off the board's squares
  // (it is left with the strip beside the board and everything under it)
  var clipped = "";
  function keepStickOffBoard() {
    var zone = document.getElementById("zoneL"), shape = "";
    var on = document.body.classList.contains("fight") && document.body.classList.contains("touch");
    if (on && window.matchMedia("(orientation: landscape)").matches) {
      var c = game.canvas.getBoundingClientRect(), z = zone.getBoundingClientRect();
      var k = c.width / WIDE.vw;
      var x = Math.max(0, Math.round(c.left + (WIDE.ox + GRID.ox) * k - z.left));
      var y = Math.max(0, Math.round(c.top + (GRID.oy + GRID.rows * GRID.tile) * k - z.top));
      shape = "polygon(0 0, " + x + "px 0, " + x + "px " + y + "px, 100% " + y + "px, 100% 100%, 0 100%)";
    }
    if (zone && shape !== clipped) { clipped = shape; zone.style.clipPath = shape; }
  }

  /* ---------- run it ---------- */
  function start() {
    var sidesScene = null, shadeScene = null, drawn = "", shaded = "";

    class SidesScene extends Phaser.Scene {
      constructor() { super("Sides"); }
      create() { this.g = this.add.graphics(); sidesScene = this; drawn = ""; }
    }
    // on top of everything: darkens the sides when a menu darkens the middle (pause, inventory, line-up...)
    class ShadeScene extends Phaser.Scene {
      constructor() { super("Shade"); }
      create() { this.g = this.add.graphics(); shadeScene = this; shaded = ""; }
    }
    game.scene.add("Sides", SidesScene, true);
    game.scene.sendToBack("Sides");
    game.scene.add("Shade", ShadeScene, true);

    var box = document.getElementById("game");
    function measure() {
      var w = box.clientWidth, h = box.clientHeight;
      if (!w || !h) return;
      var vw = Math.max(W, Math.min(WIDE.MAX, Math.round(300 * w / h) * 2));
      if (vw === WIDE.vw) return;
      WIDE.vw = vw;
      WIDE.ox = (vw - W) / 2;
      game.scale.setGameSize(vw, 600);
    }
    if (window.ResizeObserver) new ResizeObserver(measure).observe(box);
    window.addEventListener("resize", measure);
    measure();

    // just before every picture: put the cameras where they belong, and repaint the sides if the place changed
    game.events.on("prerender", function () {
      var theme = null, place = null, dim = 0, film = [];
      keepStickOffBoard();
      game.scene.getScenes(true).forEach(function (s) {
        var key = s.scene.key;
        if (key === "Sides" || key === "Shade" || key === "Boot" || key === "CoopHud") return;
        centreMenus(s);
        s.children.list.forEach(function (o) {      // a black sheet over the whole middle = a menu is open
          if (o.__film) { if (o.visible && o.alpha > 0) film.push(o); }     // film bars and flashes: carried on into the sides
          else if (o.type === "Rectangle" && o.visible && o.width >= W && o.height >= 600 && o.fillColor === 0) dim = Math.max(dim, o.fillAlpha * o.alpha);
        });
        var cam = s.cameras.main;
        var zooming = typeof ZOOM !== "undefined" && ZOOM.scene === s;
        if (follows(s)) {                                     // the campus: the whole width is map
          if (cam.x !== 0 || cam.width !== WIDE.vw) cam.setViewport(0, 0, WIDE.vw, 600);
          if (WIDE.ox || zooming) {
            var hud = WIDE.split(s);
            hud.setViewport(WIDE.ox, 0, W, 600);
            WIDE.sort(s, hud);
          } else WIDE.unsplit(s);
        } else {                                              // everything else: W wide, in the middle
          if (cam.x !== WIDE.ox || cam.width !== W) cam.setViewport(WIDE.ox, 0, W, 600);
          if (zooming) ZOOM.ui.setViewport(WIDE.ox, 0, W, 600);
          if (cam.backgroundColor.alpha) cam.setBackgroundColor("rgba(0,0,0,0)");   // so the room's edges show what is behind
        }
        theme = themeOf(s);
        place = s;
      });

      var key3 = (dim || film.length) && WIDE.ox ? dim + "|" + WIDE.ox + "|" + film.map(function (o) { return Math.round(o.y) + ":" + o.alpha.toFixed(2); }).join() : "";
      if (shadeScene && key3 !== shaded) {
        shaded = key3;
        shadeScene.cameras.main.setViewport(0, 0, WIDE.vw, 600);
        shadeScene.g.clear();
        if (key3) {
          game.scene.bringToTop("Shade");
          film.forEach(function (o) {
            var vig = o.__film === "vig", h = vig ? 600 : o.height * o.scaleY, y = vig ? 0 : o.y - h * o.originY;
            shadeScene.g.fillStyle(vig ? 0x08060f : o.fillColor, vig ? o.alpha * 0.75 : o.alpha * o.fillAlpha);
            shadeScene.g.fillRect(0, y, WIDE.ox, h);
            shadeScene.g.fillRect(WIDE.ox + W, y, WIDE.ox, h);
          });
          shadeScene.g.fillStyle(0x000000, dim);
          shadeScene.g.fillRect(0, 0, WIDE.ox, 600);
          shadeScene.g.fillRect(WIDE.ox + W, 0, WIDE.ox, 600);
        }
      }

      if (!sidesScene) return;
      var key2 = theme && WIDE.ox ? theme + "|" + WIDE.ox + "|" + (place.theme ? place.theme.wall : "") : "";
      if (key2 === drawn) return;
      drawn = key2;
      var g = sidesScene.g;
      g.clear();
      sidesScene.cameras.main.setViewport(0, 0, WIDE.vw, 600);
      sidesScene.cameras.main.setScroll(-WIDE.ox, 0);
      if (key2) PAINT[theme](g, -WIDE.ox, W + WIDE.ox, WIDE.ox, place);
    });
  }
})();
