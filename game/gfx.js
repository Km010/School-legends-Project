// gfx.js - the GRAPHICS setting: POTATO, LOW, MEDIUM, HIGH and DSR (the highest).
// Everything heavy asks GFX.p (the profile of the chosen level) how much to draw. Looks only: no rules change.
// A screen reads the level when it is built, so a new choice builds it again: the map in place once the menus are closed
// (MapScene.rebuild), the title screen at once, the battle backdrop when the menu closes. Fights are never restarted.
//
//   GFX.q            0 potato | 1 low | 2 medium | 3 high | 4 dsr
//   GFX.p.<name>     the numbers of that level (see PROFILES)
//   GFX.set(level)   the player picks a level (this also switches the automatic lowering off)
//   GFX.watch(game)  while the setting is still on "auto", steps one level down if the game keeps running under 38 fps

const GFX = {
  LEVELS: ["potato", "low", "medium", "high", "dsr"],
  NAMES: ["POTATO", "LOW", "MEDIUM", "HIGH", "DSR (HIGHEST)"],

  // one list per number: [potato, low, medium, high, dsr]
  PROFILES: {
    looks: [0, 1, 1, 1, 1],           // the cinematic layers (lights, shadows, life) of each screen: 0 = none at all
    parts: [0.25, 0.5, 0.75, 1, 1.5], // how many particles every burst makes
    maxParts: [40, 100, 170, 260, 420], // the most particles alive at once
    clouds: [0, 2, 4, 6, 9],          // cloud shadows drifting over the campus
    birds: [0, 1, 2, 3, 5],
    flies: [0, 2, 4, 6, 10],          // butterflies
    pollen: [0, 8, 16, 26, 44],       // golden specks in the air
    shafts: [0, 0, 2, 4, 6],          // light shafts over the view
    sun: [0, 0, 0, 1, 1],             // the big warm glow in the top left
    finish: [0, 1, 1, 1, 1],          // the colour grade and vignette over the view (one layer)
    shadows: [0, 1, 1, 1, 1],         // long afternoon shadows of buildings and trees
    glows: [0, 0, 1, 1, 1],           // window, door and stall lights
    water: [0, 5, 8, 12, 18],         // glints on the pool
    leaves: [0, 0.4, 0.7, 1, 1.4],    // blowing leaves (1 = normal amount)
    dust: [0, 0, 1, 1, 1],            // dust kicked up by friends
    textRes: [1, 1, 2, 2, 3],         // how sharp the letters are drawn (memory!)
    ambient: [0, 1, 2, 3, 4],         // title screen and others: stars, beams, sparks
    frames: [1, 1, 1, 1, 1],          // extra pictures for walking, running and standing (see frames.js)
    bake: [1, 1, 1, 1, 1]             // still Graphics are painted once into a picture (see GFX.bake)
  },

  q: 3,
  p: {},
  auto: true,

  // the level to start with: phones go low; computers go high, and "auto" lowers it if the game keeps running slowly
  start: function () {
    var d = SETTINGS.data;
    var saved = GFX.LEVELS.indexOf(d.gfx);
    GFX.auto = d.gfx === undefined || d.gfxAuto !== false;
    GFX.q = saved >= 0 ? saved : (window.matchMedia && window.matchMedia("(pointer: coarse)").matches ? 1 : 3);
    GFX.apply();
  },

  apply: function () {
    var p = {};
    Object.keys(GFX.PROFILES).forEach(function (k) { p[k] = GFX.PROFILES[k][GFX.q]; });
    GFX.p = p;
    // a higher level needs more pictures of everyone (frames.js): let it add the missing ones
    if (typeof FRAMES !== "undefined") FRAMES.made = {};
    if (typeof FX !== "undefined") FX.low = GFX.q <= 1;      // the old on/off switch for phones: LOW and POTATO
  },

  set: function (level) {
    var i = typeof level === "number" ? level : GFX.LEVELS.indexOf(level);
    if (i < 0 || i > 4) return;
    GFX.q = i;
    GFX.auto = false;
    SETTINGS.set("gfx", GFX.LEVELS[i]);
    SETTINGS.set("gfxAuto", false);
    GFX.apply();
  },

  // the settings menu: POTATO > LOW > MEDIUM > HIGH > DSR > POTATO ...
  next: function () { GFX.set((GFX.q + 1) % 5); },

  // one step lower (the automatic way: the choice is kept, and "auto" stays on)
  lower: function () {
    if (GFX.q <= 0) return false;
    GFX.q--;
    SETTINGS.set("gfx", GFX.LEVELS[GFX.q]);
    GFX.apply();
    return true;
  },

  // every second: under 38 fps for 5 seconds in a row on "auto" means one level down (and not again for 20 seconds)
  watch: function (game) {
    var bad = 0, quiet = 0;
    setInterval(function () {
      if (document.hidden || !GFX.auto) { bad = 0; return; }
      if (quiet > 0) { quiet--; return; }
      var fps = game.loop.actualFps;
      bad = fps && fps < 38 ? bad + 1 : 0;
      if (bad >= 5 && GFX.lower()) { bad = 0; quiet = 20; GFX.lowered = true; }
    }, 1000);
  }
};
GFX.start();

// Paint a still Graphics (many fillRect and fillPoints) once into a picture. A Graphics object is drawn again from its
// commands (and its polygons cut into triangles again) on every frame; a picture costs almost nothing.
// Use it only for a Graphics that never changes afterwards. The picture takes the Graphics' place in the draw order.
//   GFX.bake(scene, g, { x, y, w, h })   area in world pixels; the default is the whole screen (0, 0, W, H)
GFX.bake = function (scene, g, area) {
  if (!g || !g.scene || !GFX.p.bake) return g;
  var a = Object.assign({ x: 0, y: 0, w: W + 20, h: H }, area || {});
  var rt = scene.add.renderTexture(a.x, a.y, a.w, a.h).setOrigin(0, 0).setDepth(g.depth).setAlpha(g.alpha).setBlendMode(g.blendMode);
  rt.setScrollFactor(g.scrollFactorX, g.scrollFactorY);
  rt.draw(g, g.x - a.x, g.y - a.y);
  if (rt.render) rt.render();
  scene.children.moveTo(rt, scene.children.getIndex(g));          // the same place in the draw order
  g.destroy();
  return rt;
};
