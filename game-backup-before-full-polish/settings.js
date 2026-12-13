// settings.js - the player's choices, kept in this browser: language, music, sounds, friend voices.

const SETTINGS = {
  KEY: "schoollegends.settings",
  data: { lang: "en", music: 2, sfx: true, voice: true, difficulty: "normal" },   // music: 2 = normal, 1 = quiet, 0 = off

  load: function () {
    try {
      Object.assign(this.data, JSON.parse(localStorage.getItem(this.KEY) || "{}"));
    } catch (e) { /* storage blocked: keep the defaults */ }
    this.look();
    return this.data;
  },

  // IMPOSSIBLE: the whole page turns red (see body.hell in index.html)
  look: function () {
    if (document.body) document.body.classList.toggle("hell", this.data.difficulty === "impossible");
  },

  set: function (key, value) {
    this.data[key] = value;
    this.look();
    try { localStorage.setItem(this.KEY, JSON.stringify(this.data)); } catch (e) { /* not kept */ }
  }
};
SETTINGS.load();
