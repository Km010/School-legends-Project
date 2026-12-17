// lang.js - English / Thai.
// The game is written in English. When the player picks Thai, every piece of text is looked up
// in lang-th.js just before it is shown. A new line of English with no Thai simply stays English.
//
// In lang-th.js:  "Hello": "สวัสดี"
//                 "{a} attacks {b}! {n} damage.": "{a} โจมตี {b}! ดาเมจ {n}"    (names and numbers)
// {n...} matches a number, {w...} matches a friend's name, any other {name} matches any words.

const LANG = {
  th: SETTINGS.data.lang === "th",
  FONT: '"Unifont Thai", "Chakra Petch", "Press Start 2P", sans-serif',      // a pixel font that has Thai letters
  skip: false,        // true while text that must not be translated is being set
  exact: {},
  patterns: [],
  missed: {},         // English shown without a translation (handy when adding new content)
  speakers: /^(PK|Peach|Auto|Duke|Meily|First|Keano|Khaohom|Manggon|Nette|Cha-em|Yaya|Supinij|Kongpandin|Sugus|Thanet|New|Jo|Teacher Nette|Teacher Supinij|Teacher Kongpandin):\s+([\s\S]+)$/,

  init: function () {
    if (!LANG.th) return;
    Object.keys(window.TH_TEXT).forEach(function (en) {
      if (en.indexOf("{") === -1) LANG.exact[en.toLowerCase()] = TH_TEXT[en];
      else LANG.patterns.push(LANG.compile(en, TH_TEXT[en]));
    });
    LANG.patterns.sort(function (a, b) { return b.weight - a.weight; });   // the most specific first
    document.documentElement.lang = "th";
    // the buttons of the phone pad
    ["btnK", "btnF", "btnR", "tip"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.textContent = LANG.tr(el.textContent.trim());
    });

    var setText = Phaser.GameObjects.Text.prototype.setText;
    Phaser.GameObjects.Text.prototype.setText = function (value) {
      return setText.call(this, LANG.skip || this.raw ? value : LANG.tr(value));
    };
  },

  compile: function (en, th) {
    var names = [];
    var source = en.replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/\{(\w+)\}/g, function (all, name) {
      names.push(name);
      if (name.charAt(0) === "n") return "(-?\\d+)";
      if (name.charAt(0) === "w") return "(PK|Peach|Auto|Duke|Meily|First|Keano|Khaohom|Manggon|Yaya|Nette|Cha-em|Supinij|Kongpandin|Sugus|LEK)";
      return "(.+?)";
    });
    return {
      re: new RegExp("^" + source + "$", "i"),
      weight: en.replace(/\{\w+\}/g, "").length,
      out: function (m) {
        return th.replace(/\{(\w+)\}/g, function (all, name) {
          var i = names.indexOf(name);
          return i < 0 ? all : LANG.tr(m[i + 1]);
        });
      }
    };
  },

  lookup: function (s) {
    var e = LANG.exact[s.toLowerCase()];
    if (e !== undefined) return e.toLowerCase() === s.toLowerCase() ? s : e;   // kept as it is: keep its capitals
    for (var i = 0; i < LANG.patterns.length; i++) {
      var m = LANG.patterns[i].re.exec(s);
      if (m) return LANG.patterns[i].out(m);
    }
    return null;
  },

  tr: function (value) {
    if (!LANG.th) return value;
    if (Array.isArray(value)) return value.map(LANG.tr);
    if (typeof value !== "string" || !/[A-Za-z]/.test(value)) return value;

    var edges = /^(\s*(?:>\s+)?)([\s\S]*?)(\s*)$/.exec(value);     // keep a menu's "> " and spacing
    var s = edges[2];
    var wrap = function (out) { return edges[1] + out + edges[3]; };

    var hit = LANG.lookup(s);
    if (hit !== null) return wrap(hit);
    if (s.indexOf("\n") !== -1) return wrap(s.split("\n").map(LANG.tr).join("\n"));
    var who = LANG.speakers.exec(s);
    if (who) return wrap(LANG.tr(who[1]) + ": " + LANG.tr(who[2]));
    if (/\S\s{2,}\S/.test(s)) return wrap(s.split(/(\s{2,})/).map(LANG.tr).join(""));
    if (s.indexOf(", ") !== -1) {
      var parts = s.split(", ").map(function (p) { return LANG.lookup(p); });
      if (parts.every(function (p) { return p !== null; })) return wrap(parts.join(", "));
    }
    LANG.missed[s] = true;
    return value;
  },

  // Thai has no spaces between words, so lines have to be broken word by word.
  wrap: function (text, obj) {
    var width = obj.style.wordWrapWidth;
    var ctx = obj.context;
    if (LANG.segmenter === undefined) {
      LANG.segmenter = window.Intl && Intl.Segmenter ? new Intl.Segmenter("th", { granularity: "word" }) : null;
    }
    var lines = [];
    text.split("\n").forEach(function (para) {
      var words = LANG.segmenter
        ? Array.from(LANG.segmenter.segment(para), function (p) { return p.segment; })
        : para.split(/(\s+)/);
      var line = "";
      words.forEach(function (w) {
        if (line && w.trim() && ctx.measureText(line + w).width > width) {
          lines.push(line.replace(/\s+$/, ""));
          line = "";
        }
        line += w;
      });
      lines.push(line);
    });
    return lines.join("\n");
  }
};
// On a phone the keys are the pad's A and B buttons, so say that wherever a text names a keyboard key.
// (Works on the English and the Thai.)
LANG.padKeys = function (s) {
  if (typeof s !== "string" || typeof TOUCH === "undefined" || !TOUCH.on) return s;
  return s.replace(/ESC \/ ENTER:/g, "A / B:")
    .replace(/(?:ESC \/ P|B \/ ESC|ESC):/g, "B:")
    .replace(/(?:SPACE \/ ENTER|A \/ ENTER|ENTER|SPACE):/g, "A:")
    .replace(/(PRESS |\u0e01\u0e14 )SPACE/g, "$1A");
};
(function () {
  var set = Phaser.GameObjects.Text.prototype.setText;     // sits under the Thai one, so it sees the finished text
  Phaser.GameObjects.Text.prototype.setText = function (value) {
    return set.call(this, this.raw ? value : LANG.padKeys(value));
  };
})();
LANG.init();
