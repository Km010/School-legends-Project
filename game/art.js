// art.js - all pixel art is drawn from text grids, so there are no image files.
// Each letter is a colour from ART.PAL, '.' is transparent.
// To edit a character, change the letters in its grid below.

const ART = {};

ART.PAL = {
  k: "#1a1a24", w: "#ffffff", s: "#f2c9a0", S: "#d9a679",
  r: "#d9534f", R: "#a23a37", h: "#2b2118", H: "#4a3a2c",
  b: "#3a6ea5", B: "#2b4f78", g: "#4fbf9f", G: "#2f8a70",
  o: "#f0ad4e", O: "#c07f1f", p: "#d67fb5", P: "#a44f84",
  y: "#ffd866", u: "#8e6ad8", U: "#5e3fa8", n: "#6b4f3a", N: "#4a3426",
  m: "#9aa0a6", M: "#6c7278", l: "#9ec5ff", c: "#e8e0d0", x: "#b3363e",
  e: "#b8905f", z: "#fff27a", j: "#2f2f3d", J: "#585874", f: "#fdeee4", t: "#c8905f", T: "#a9744a", q: "#f4cfc8", W: "#eef1f5", V: "#c3cad4", L: "#6fa3e8",
  // shading letters: d/D skin light/deep, E tan light, F strong blush, Q red light, v green light, I pink light,
  // Z purple light, K purple deep, X maroon deep, a orange deep, A steel light, C cream
  d: "#fbdcbc", D: "#c28f66", E: "#deaa7a", F: "#ee9f98", Q: "#ee7a74", v: "#7fdcbc", I: "#eba4cf",
  Z: "#b79af0", K: "#43307f", X: "#7e2a2e", a: "#a06a1c", A: "#d6dde8", C: "#f6efe0"
};

// Make every row the same width (centre-pad short rows).
ART.norm = function (rows, w) {
  return rows.map(function (r) {
    if (r.length >= w) return r.slice(0, w);
    var total = w - r.length;
    var left = Math.floor(total / 2);
    return ".".repeat(left) + r + ".".repeat(total - left);
  });
};

// Turn a grid into a canvas, with an optional 1px dark outline.
ART.toCanvas = function (rows, outline) {
  var h = rows.length;
  var w = rows[0].length;
  var pad = outline ? 1 : 0;
  var cv = document.createElement("canvas");
  cv.width = w + pad * 2;
  cv.height = h + pad * 2;
  var ctx = cv.getContext("2d");
  function filled(x, y) {
    if (x < 0 || y < 0 || x >= w || y >= h) return false;
    var ch = rows[y][x];
    return ch !== "." && !!ART.PAL[ch];
  }
  var x, y;
  if (outline) {
    ctx.fillStyle = ART.PAL.k;
    for (y = -1; y <= h; y++) {
      for (x = -1; x <= w; x++) {
        if (!filled(x, y) && (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1))) {
          ctx.fillRect(x + pad, y + pad, 1, 1);
        }
      }
    }
  }
  for (y = 0; y < h; y++) {
    for (x = 0; x < w; x++) {
      if (filled(x, y)) {
        ctx.fillStyle = ART.PAL[rows[y][x]];
        ctx.fillRect(x + pad, y + pad, 1, 1);
      }
    }
  }
  return cv;
};

ART.sprites = {
  // ---- assembly in the Multi Dome: sitting on the floor, seen from behind ----
  sitter1: { w: 14, outline: true, rows: [
    "....hHHhhh....",
    "...hHHhhhhh...",
    "...hHhhhhhh...",
    "..shhhhhhhhS..",
    "...hhhhhhhh...",
    "....hhhhhh....",
    ".....sSSs.....",
    "...wwwwwwwV...",
    "..wwwwVwwwwV..",
    ".swwwwwwwwwVs.",
    "..wwwwwwwwwV..",
    "..bBBBBBBBBB.."
  ] },
  sitter2: { w: 14, outline: true, rows: [
    "....hHHhhh....",
    "...hHHhhhhh...",
    "..hHhhhhhhhh..",
    "..hhHhhhhhhh..",
    "..hhHhhhhhhh..",
    "..hhHhhhhhhh..",
    "..hhHhhhhhhh..",
    "..whhhhhhhhV..",
    "..wwhhhhhhwV..",
    ".fwwwwwwwwwVq.",
    "..wwwwwwwwwV..",
    "..bBBBBBBBBB.."
  ] },
  sitter3: { w: 14, outline: true, rows: [
    "....HnnHHH....",
    "...HnnHHHHH...",
    "..HnnHHHHHHH..",
    "..HnnHHHHnnH..",
    "..HnnnnnnnnH..",
    "...HHHnnHHH...",
    "....HnHHnH....",
    "..wwwHHHHwwV..",
    "..wwwwHHwwwV..",
    ".swwwwwwwwwVS.",
    "..wwwwwwwwwV..",
    "..bBBBBBBBBB.."
  ] },
  sitter4: { w: 14, outline: true, rows: [
    "....hHHhhh....",
    "...hHHhhhhh...",
    "...hHhhhhhh...",
    "..thhhhhhhhT..",
    "...hhhhhhhh...",
    "....hhhhhh....",
    ".....tTTt.....",
    "...vgggggGG...",
    "..vggggGgggG..",
    ".tgggggggggGT.",
    "..gggggggggG..",
    "..bBBBBBBBBB.."
  ] },

  // ---- students at lunch: white shirts, navy shorts or skirts. The "_face" piece is the sitting version. ----
  student1: { w: 14, outline: true, face: 12, rows: [
    "....hHHhhh....",
    "...hHHhhhhh...",
    "...hHhhhhhh...",
    "...hdsssssh...",
    "...sksssskS...",
    "...dFssssFS...",
    "...sssxxssS...",
    ".....sSSs.....",
    "..wwwVssVwww..",
    ".swwwwwwBwwVS.",
    ".swwwwwwwwwVS.",
    ".sswwwwwwwVSS.",
    "...bBBBBBBB...",
    "...bBB..BBB...",
    "...dss..ssS...",
    "...Jkk..kkJ..."
  ] },
  student2: { w: 14, outline: true, face: 12, rows: [
    "....hHHhhh....",
    "...hHHhhhhh...",
    "..hHHhhhhhhh..",
    "..hhdssssshh..",
    "..hsksssskSh..",
    "..hdFssssFSh..",
    "..hhssxxsShh..",
    ".....sSSs.....",
    "..wwwwBBwwwV..",
    ".swwwwBBwwwVS.",
    ".swwwwwwwwwVS.",
    ".sswwwwwwwVSS.",
    "..bBBbBBbBBB..",
    "..bBBbBBbBBB..",
    "....wV..wV....",
    "....Jk..kJ...."
  ] },
  student3: { w: 14, outline: true, face: 12, rows: [
    "...hHHhhhhh...",
    "...hHhhhhhh...",
    "...hhhhhhhh...",
    "...hEttttth...",
    "...kwlkkwlk...",
    "...EtttttTT...",
    "...tttxxttT...",
    ".....tTTt.....",
    "..wwwVttVwww..",
    ".twwwwwwBwwVT.",
    ".twwwwwwwwwVT.",
    ".ttwwwwwwwVTT.",
    "...bBBBBBBB...",
    "...bBB..BBB...",
    "...Ett..ttT...",
    "...Jkk..kkJ..."
  ] },
  student4: { w: 14, outline: true, face: 12, rows: [
    "....HnnHHH....",
    "...HnnHHHHHH..",
    "...HnHHHHHHHH.",
    "...HffffffH.Hh",
    "...fkffffkq.Hh",
    "...fqffffqq..H",
    "...fffppffq...",
    ".....fqqf.....",
    "..wwwwBBwwwV..",
    ".fwwwwBBwwwVq.",
    ".fwwwwwwwwwVq.",
    ".ffwwwwwwwVqq.",
    "..bBBbBBbBBB..",
    "..bBBbBBbBBB..",
    "....wV..wV....",
    "....Jk..kJ...."
  ] },

  // ---- PK: red shirt, spiky hair, angry eyes ----
  pk: { w: 14, outline: true, face: 8, rows: [
    "...h.hh.hh....",
    "...hHHhhhhh...",
    "...hHhhhhhh...",
    "...hhhssshh...",
    "...skksskkS...",
    "...dssssssS...",
    "...ssRxxRsS...",
    ".....sSSs.....",
    "..QrrRssRrrr..",
    ".sQrrrrrrrrRs.",
    ".srrrRRRRrrRs.",
    ".ssrrrrrrrRss.",
    "...rrrrrrrR...",
    "...bbbbbbbB...",
    "...bbB..bbB...",
    "...Jkk..kkJ..."
  ] },

  // ---- Peach: fair skin, black side-swept hair, green Chinese-style jacket (high collar, gold knot buttons), tea cup ----
  peach: { w: 14, outline: true, face: 8, rows: [
    "....hhhhhh....",
    "...hhHHhhhh...",
    "...hHhhhhhh...",
    "...hhhfffff...",
    "...fkffffkf...",
    "...fqffffqf...",
    "...fffxxfff...",
    ".....qqqq.....",
    "..vggGGGGggG..",
    ".fvgggyygggGf.",
    ".fggggGGgggGfz",
    ".ffgggyyggGffc",
    "...gggGGggG...",
    "...bBBBBBBB...",
    "...bBB..BBB...",
    "...Jkk..kkJ..."
  ] },

  // ---- Duke: handsome quiff, grey jacket, HUGE right arm (left of image), glowing Reio left arm, gold sneakers ----
  duke: { w: 14, outline: true, face: 8, rows: [
    "...hHHhhhh....",
    "..hHHhhhhhh...",
    "...hhsssssh...",
    "...sksssskS...",
    "...dssssssS...",
    "...sssxxssS...",
    ".....sSSs.....",
    "..mVmcwwcmmM..",
    "dssmmccccmmMl.",
    "dssSmccccmmM.l",
    "sssSSmmmmmmM.L",
    "ssSSmmmmmmmM..",
    "...bBBBBBBB...",
    "...bBBBBBBB...",
    "...bBB..bBB...",
    "...zyO..zyO..."
  ] },

  // ---- Meily: long dark hair, very fair skin, white cleric robe with pink trim and a gold cross ----
  meily: { w: 14, outline: true, face: 8, rows: [
    "....hHHhhh....",
    "...hHHhhhhh...",
    "..hhhffffhhh..",
    "..hfkffffkfh..",
    "..hfqffffqfh..",
    "..hfffppffqh..",
    "..hh.qffq.hh..",
    "..hhwppppwhh..",
    "..hwwwyywwVh..",
    ".fwwwyyyywwVf.",
    ".ffwwwyywwVff.",
    "..wwwwyywwwV..",
    "..pwwwwwwwVP..",
    "..wwwwwwwwwV..",
    "..IpppppppPP..",
    "....fq..qf...."
  ] },

  // ---- Khaohom: long dark hair with a purple streak, purple dress with a tiny skull, pink makeup pouch ----
  khaohom: { w: 14, outline: true, face: 8, rows: [
    "....hHHhhh....",
    "...hHHhhhuh...",
    "..hhhfffffuh..",
    "..hfkffffkfu..",
    "..hfqffffqfu..",
    "..hfffppffqu..",
    "..hh.qffq.uh..",
    "..hhUUffUUuh..",
    "..hUUwwwwUKh..",
    ".fuUUwkkwUUKf.",
    ".ffuUUwwUUKff.",
    "..uUUUUUUUKKpp",
    "..uUUUUUUUKKpy",
    "..uUUUUUUUKK..",
    "..ZuuuuuuuUU..",
    "....Jk..kJ...."
  ] },

  // ---- First: neat fringe, glasses, headphones round his neck, orange otaku shirt with a big heart ----
  first: { w: 16, outline: true, face: 8, rows: [
    "....hHHhhhhh....",
    "...hHHHhhhhhh...",
    "...hHhhhhhhhh...",
    "...hhhhsssshh...",
    "...skwlkkwlks...",
    "...dssssssssS...",
    "...sssRxxRssS...",
    "....ssSSSSss....",
    "..oyoMVMMMMooO..",
    ".oyoMVooooVMooO.",
    ".ooooIpooIpoooO.",
    ".oooopppppPoooO.",
    ".soooopppPooooS.",
    ".ssoooopPooooSS.",
    "...bBBBBBBBBB...",
    "...bBBB..BBBB...",
    "...wwwV..wwwV..."
  ] },

  // ---- Keano: tall, fair skin, neat black hair, big glasses, black jacket under a leather apron, hammer in hand ----
  keano: { w: 16, outline: true, face: 9, rows: [
    ".....hHHhhh.....",
    "....hHHHhhhh....",
    "....hHhhhhhh....",
    "....hhhfffff....",
    "....fkkffkkq....",
    "...kkwlkkwlkk...",
    "....fkkffkkq.Amm",
    "....fffxxffq.mMM",
    "......qffq....n.",
    "...jjnJwwJnjj.n.",
    "..jJjennnnNjJjf.",
    "..jJennnnnnN....",
    "..jJenNNNNnN....",
    "..ffennnnnnN....",
    "....ennnnnnN....",
    "....bBBBBBBB....",
    "....bBB..BBB....",
    "....bBB..BBB....",
    "....Jkk..kkJ...."
  ] },

  // ---- Manggon: the toilet tank. Very pale, very big and tall, short dark hair, calm face, grey hoodie. ----
  manggon: { w: 18, outline: true, face: 8, rows: [
    ".....hhhhhhhh.....",
    "....hHHHhhhhhh....",
    "....hHhhhhhhhh....",
    "....hhffffffhh....",
    "....fkkffffkkf....",
    "....fqffddffqf....",
    "....ffffxxffff....",
    ".....qffffffq.....",
    "..mmmmMVffVMmmmm..",
    ".mmmmmmVVVVMMMMMM.",
    ".mmmMmmwmmwmmMMMM.",
    ".mmmMmmwmmwmmMMMM.",
    ".mmmMmMMMMMMmMMMM.",
    ".mmmMmMmmmmMmMMMM.",
    ".mmmMmMmmmmMmMMMM.",
    ".fffMMMMMMMMMMfff.",
    "....jjjjjjjjjj....",
    "....jjjj..jjjj....",
    "....jjjj..jjjj....",
    "...wwwwk..kwwww..."
  ] },

  // ---- LEK, First's dog: tan fur, white muzzle, red collar ----
  lek: { w: 14, outline: true, rows: [
    "..Et......tT..",
    "..EDt....tDT..",
    "..EttttttttT..",
    "..EtkttttktT..",
    "..EttwwwwttT..",
    "...twwkkwVt...",
    "....wwxxwV....",
    "...QrrrrrrR...",
    "..EtttyOtttT..",
    "..EttwwwwttT..",
    "..Ett.wV.ttT..",
    "..wwV....wwV.."
  ] },

  // ---- DRAGO, First's bird: a red-whiskered bulbul, the southern singing bird with a black crest ----
  drago: { w: 14, outline: true, rows: [
    "......Hh......",
    ".....hHh......",
    "....hHhhh.....",
    "...hHhhwhh....",
    "...hhrwwhhmM..",
    "..nhhwwwVh....",
    ".ennnwwwwwV...",
    "ennNNNwwwwV...",
    "nn.NNNNwwwV...",
    "N...nnnwwV....",
    ".......rR.....",
    "......M..M...."
  ] },

  // ---- Yaya: pink top, long dark hair ----
  yaya: { w: 14, outline: true, face: 8, rows: [
    "....hHHhhh....",
    "...hHHhhhhh...",
    "..hhhsssssh...",
    "..hskssssksh..",
    "..hdFssssFSh..",
    "..hsssxxssSh..",
    "..hh.sSSs.hh..",
    "..hhIppppPhh..",
    "..hIppppppPh..",
    ".sIpppPPpppPS.",
    ".sspppppppPsS.",
    "...ppppppPP...",
    "..IppppppPPP..",
    "....ds..sS....",
    "....sS..sS....",
    "...Jkk..kkJ..."
  ] },

  // ---- Auto: tall and skinny, black hair, tired face, BIG ears, thin purple robe, red tie, long spring legs ----
  auto: { w: 14, outline: true, face: 8, rows: [
    "....hHHhhh....",
    "...hHHhhhhh...",
    ".dShsssssshSS.",
    "dDssksssskSsDS",
    "dDssSssssSSsDS",
    ".sSssRxxRsSSD.",
    ".....sSSs.....",
    "......sS......",
    "....ZurruU....",
    "...sZurRuUS...",
    "...suuRRuUS...",
    "...suuuuuUS...",
    "....uuuuuU....",
    "....Am..mM....",
    "....mM..Mm....",
    "....Am..mM....",
    "....mM..Mm....",
    "...Jkk..kkJ..."
  ] },

  // ---- Teacher Nette (boss): long dark hair, tanned skin, white lab coat over a green blouse, always mid-sentence ----
  nette: { w: 16, outline: true, face: 8, rows: [
    "....hHHhhhhh....",
    "...hHHHhhhhhh...",
    "..hhEttttttthh..",
    "..htEkttttktTh..",
    "..hETttttttTth..",
    "..htttRxxRttTh..",
    "..hhhtTTTTthhh..",
    "..hhhhTTTThhhh..",
    "..hwwwVggVwwwh..",
    ".wwwwwVgGVwwwwV.",
    ".wwwwwVgGVwwwwV.",
    ".twwVVVgGVwwwwT.",
    ".wwwVwwwwwwwwwV.",
    "..wwwwwwwwwwVV..",
    "...bBBBBBBBBB...",
    "...bBBB..BBBB...",
    "...Jkkk..kkkJ..."
  ] },

  // ---- Teacher Supinij (history): short messy black hair, fair skin, maroon cardigan, long skirt, a book ----
  supinij: { w: 16, outline: true, face: 8, rows: [
    "....h..Hh..h....",
    "...hHHhhhhhhh.h.",
    ".hHhhhhhhhhhhhh.",
    "..hHhffhhhfffhh.",
    ".hhdfkffffkfqh..",
    "..hfqffffffqqhh.",
    ".hhffffxxfffqh..",
    "..h.fqqqqqqq.h..",
    "...xRRVwwVRRX...",
    "..xRRRRwwRRRRX..",
    "..xRRRRwwRXLbyB.",
    "..fRRRRwwRXbccf.",
    "..RRRRRRRRXbBBB.",
    "...nNNNNNNNNN...",
    "...nNNNNNNNNN...",
    "....fq....qf....",
    "...Jkk....kkJ..."
  ] },
  histbook: { w: 10, outline: true, rows: [
    "bbbbbbbbbb",
    "bbyyyyyybb",
    "bbbbbbbbbb",
    "bbbbbbbbbb",
    "bbbbbbbbbb",
    "cccccccccc",
    "cccccccccc",
    "bbbbbbbbbb"
  ] },

  // ---- Cha-em (teacher's pet): neat black bob, glasses, school uniform, books in one arm, other hand raised ----
  chaem: { w: 14, outline: true, face: 8, rows: [
    "....hHHhhh....",
    "...hHHhhhhh.ds",
    "..hhdssssshhsS",
    "..hAkMssAkMh.s",
    "..hsFssssFSh.s",
    "..hsssxxssSh.w",
    "..hh.sSSs.hhwV",
    "..wwwVBBVwwwV.",
    ".wwwwwBBwwwV..",
    ".syoooOwwwV...",
    ".sOOOOOOwwwV..",
    "..bBBbBBbBBB..",
    "..bBBbBBbBBB..",
    "..BBBBBBBBBB..",
    "....sS..sS....",
    "...Jkk..kkJ..."
  ] },

  // ---- Sugus, "Boss": short spiky black hair, black glasses, blue shirt, green lanyard ----
  sugus: { w: 14, outline: true, face: 8, rows: [
    "....h.Hh.h....",
    "...hHHhhhhh...",
    "...hHhhhhhh...",
    "...hkksskkh...",
    "...kwlkkwlk...",
    "...skksskkS...",
    "...dssssxxS...",
    ".....sSSs.....",
    "..AlllGGllLL..",
    ".sllllGGllLLS.",
    ".sllllwwllLLS.",
    ".sslllllllLSS.",
    "...jJjjjjjj...",
    "...gJj..jjj...",
    "...Gjj..jjj...",
    "...Jkk..kkJ..."
  ] },
  // the same Boss in his big chair, chin resting on one fist
  sugus_chair: { w: 22, outline: true, rows: [
    "...yRRRRRRRRRRRRRRy...",
    "...RxxRhRhhRhhRRxxR...",
    "...RxRRhHHhhhhhRRxR...",
    "...RxRhhhhhhhhhhRxR...",
    "...RxRhskksskkshRxR...",
    "...RxRskwlkkwlksRxR...",
    "...RxRsskksskkssRxR...",
    "...RxRRsssssxxsRRxR...",
    "...RRllSsSssssllRRR...",
    "...RlllssssllGllllR...",
    "...RlllsslllGGllllR...",
    "...RllLsslllwwllLsR...",
    "yRRRlllsslllwwlllssRRy",
    "xxxRjjjsSjjjjjjjjssxxx",
    "RRRgjjjjjjjjjjssjjjRRR",
    "RRygjjjjjxxxxjjjjjjyRR",
    "RRRyjjjjRRRRRRjjjjjRRR",
    "RRRgjjjRRRRRRRRjjjjRRR",
    ".N.gjjj........jjjj.N.",
    ".N.kkkk........kkkk.N."
  ] },

  // ---- The Partimer Gangster: part-timers in black or dark jackets, orange aprons and a bandana each ----
  // Thanet (the leader): red bandana, sunglasses
  thanet: { w: 14, outline: true, face: 8, rows: [
    "....hHHhhh....",
    "...hHHhhhhh...",
    "...QrwrrwrR...",
    "...hdsssssh...",
    "...kJkkkkJk...",
    "...dsssssSS...",
    "...ssRxxRsS...",
    ".....sSSs.....",
    "..jJjjjjjjjj..",
    ".sjJjyooOjjjS.",
    ".sjJjowwOjjjS.",
    ".ssjjoooOjjSS.",
    "...jjoooOjj...",
    "...JJJJJJjj...",
    "...JJj..JJj...",
    "...Jkk..kkJ..."
  ] },
  // New: yellow bandana, spiky hair, a big grin
  new: { w: 14, outline: true, face: 8, rows: [
    "...h.hHhh.h...",
    "...hHHhhhhh...",
    "...zyyOyyyO...",
    "...hdsssssh...",
    "...skksskkS...",
    "...dFssssFS...",
    "...sRxxxxRS...",
    ".....sSSs.....",
    "..LbBBBBBBBB..",
    ".sbBByooOBBBS.",
    ".sbBBowwOBBBS.",
    ".ssBBoooOBBSS.",
    "...BBoooOBB...",
    "...JJJJJJjj...",
    "...JJj..JJj...",
    "...Jkk..kkJ..."
  ] },
  // Jo: green bandana, long hair at the sides
  jo: { w: 14, outline: true, face: 8, rows: [
    "....hHHhhh....",
    "...hHHhhhhh...",
    "...vgwggwgG...",
    "..hhdssssshh..",
    "..hskksskkSh..",
    "..hdFssssFSh..",
    "..hhssxxsShh..",
    ".....sSSs.....",
    "..ZuUUUUUUUK..",
    ".suUUyooOUUKS.",
    ".suUUowwOUUKS.",
    ".ssUUoooOUKSS.",
    "...UUoooOUK...",
    "...JJJJJJjj...",
    "...JJj..JJj...",
    "...Jkk..kkJ..."
  ] },
  // yellow WET FLOOR sign: it blocks a square in the toilet fight
  wetsign: { w: 16, outline: true, rows: [
    "yyyy",
    "yyyyyy",
    "yyykkyyy",
    "yyyykkyyyy",
    "yyyykkyyyy",
    "yyyyykkyyyyy",
    "yyyyyyyyyyyy",
    "yyyyyykkyyyyyy",
    "yyyyyyyyyyyyyy",
    "OOOOOOOOOOOOOOOO"
  ] },

  // ---- Props ----
  // lab bench with two flasks: it blocks a square in the fight
  labtable: { w: 16, outline: true, rows: [
    "....ww....ww....",
    "....ll....gg....",
    "...llll..gggg...",
    "...llll..gggg...",
    "WWWWWWWWWWWWWWWW",
    "mmmmmmmmmmmmmmmm",
    ".nnnnnnnnnnnnnn.",
    ".nnnnnnNNnnnnnn.",
    ".nnnnnnNNnnnnnn.",
    ".nn..........nn.",
    ".nn..........nn."
  ] },
  // school desk: pale pink top, white metal frame (like the real classrooms)
  desk: { w: 16, outline: true, rows: [
    "qqqqqqqqqqqqqqqq",
    "qqqqqqqqqqqqqqqq",
    "WWWWWWWWWWWWWWWW",
    ".WqqqqqqqqqqqqW.",
    ".WqqqqqqqqqqqqW.",
    ".WV..........VW.",
    ".WV..........VW.",
    ".WV..........VW."
  ] },
  // matching chair
  chair: { w: 10, outline: true, rows: [
    ".qqqqqqqq.",
    ".qqqqqqqq.",
    ".qqqqqqqq.",
    "..W....W..",
    "qqqqqqqqqq",
    "qqqqqqqqqq",
    ".W......W.",
    ".W......W.",
    ".V......V."
  ] },
  // a school bag hanging on a chair
  bag: { w: 8, outline: true, rows: [
    "..kkkk..",
    ".kMMMMk.",
    "kMMMMMMk",
    "kMGGGGMk",
    "kMMMMMMk",
    "kMMMMMMk",
    ".kkkkkk."
  ] },

  // ---- Icons ----
  coin: { w: 8, outline: true, rows: [
    "..yyyy..",
    ".yyyyyy.",
    "yyyzzyyy",
    "yyyzyyyy",
    "yyyzyyyy",
    "yyyyyyyy",
    ".yyyyyy.",
    "..yyyy.."
  ] },
  flame: { w: 8, outline: true, rows: [
    "....r...",
    "...rr.r.",
    "..rrrrr.",
    ".rroorrr",
    ".rrooorr",
    ".rrooorr",
    "..rrrrr.",
    "...rrr.."
  ] },
  star: { w: 8, outline: true, rows: [
    "...yy...",
    "...yy...",
    "yyyyyyyy",
    ".yyyyyy.",
    "..yyyy..",
    ".yyyyyy.",
    ".yy..yy.",
    "y......y"
  ] },
  tesla: { w: 12, outline: true, rows: [
    "....zzzz....",
    "...zwwzzz...",
    "...zzzzzz...",
    "....zzzz....",
    ".....mm.....",
    "...llllll...",
    ".....mm.....",
    "..llllllll..",
    ".....mm.....",
    "...nnmmnn...",
    "..nn.mm.nn..",
    ".nnnnnnnnnn.",
    ".NNNNNNNNNN."
  ] },
  bolt: { w: 8, outline: true, rows: [
    "....zz..",
    "...zz...",
    "..zz....",
    ".zzzzzz.",
    "...zz...",
    "..zz....",
    ".zz.....",
    ".z......"
  ] },
  plug: { w: 8, outline: true, rows: [
    "..m..m..",
    "..m..m..",
    ".mmmmmm.",
    ".mMMMMm.",
    ".mMMMMm.",
    "..mmmm..",
    "...kk...",
    "...kk..."
  ] },
  // Khaohom's makeup set (she throws it) and the little ghost that helps with first aid
  makeup: { w: 10, outline: true, rows: [
    "..PPPPPP..",
    ".PwwwwwwP.",
    ".PwllllwP.",
    ".PPPPPPPP.",
    "pppppppppp",
    "pxxpuupyyp",
    "pxxpuupyyp",
    ".pppppppp."
  ] },
  ghost: { w: 10, outline: true, rows: [
    "...wwww...",
    "..wwwwww..",
    ".wwwwwwww.",
    ".wkkwwkkw.",
    ".wkkwwkkw.",
    ".wwwwwwww.",
    ".wwwkkwww.",
    ".wwwwwwww.",
    ".wWwwwwWw.",
    ".w.ww.ww.w"
  ] },
  // Keano's three weapons, his pen and his anvil
  sword: { w: 9, outline: true, rows: [
    "......www",
    ".....wmww",
    "....wmww.",
    "...wmww..",
    "yy.mww...",
    ".yyww....",
    "..yy.....",
    ".nnyy....",
    "nn..yy..."
  ] },
  axe: { w: 9, outline: true, rows: [
    "..mmm.n..",
    ".mmmmmn..",
    "wmmmmmnmm",
    "wmmmmmnm.",
    ".mmmmmn..",
    "..mmm.n..",
    "......n..",
    "......n..",
    "......N.."
  ] },
  shield: { w: 10, outline: true, rows: [
    "MMMMMMMMMM",
    "MbbbyybbbM",
    "MbbbyybbbM",
    "MyyyyyyyyM",
    "MbbbyybbbM",
    "MbbbyybbbM",
    ".MbbyybbM.",
    "..MbyybM..",
    "...MyyM...",
    "....MM...."
  ] },
  // a table tennis ball (Duke's Ping Pong)
  ball: { w: 6, outline: true, rows: [
    "..ww..",
    ".wwwV.",
    "wwwwwV",
    "wwwwwV",
    ".wwVV.",
    "..VV.."
  ] },
  // PK's black PCX scooter (faces right)
  pcx: { w: 24, outline: true, rows: [
    "................mmmJ....",
    "..................JJ....",
    "...............JJJJJ....",
    ".....JJJJJJJJJ..jjjjj...",
    ".rjjjkkkkkkkkk..jjjjjy..",
    ".rjjjjjjjjjjjjjjjjjjjyy.",
    "...JkkkJJJJJJJJjjkkkj...",
    "...kkkkkjjjjjjjjkkkkk...",
    "..kkmmmkkJJJJJJkkmmmkk..",
    "..kkmwmkk......kkmwmkk..",
    "..kkmmmkk......kkmmmkk..",
    "...kkkkk........kkkkk..."
  ] },
  pen: { w: 12, outline: true, rows: [
    "...yyyy.....",
    "yykkkkykkym.",
    "yykkkkykkymm",
    "yykkkkykkym."
  ] },
  anvil: { w: 12, outline: true, rows: [
    "..wwwwwwwww.",
    "MmmmmmmmmmmM",
    ".MMmmmmmmmM.",
    "....MmmM....",
    "...MmmmmM...",
    "..MMMMMMMM..",
    "..nnnnnnnn..",
    "..nNnnnnNn.."
  ] },
  // a slice of strawberry cheesecake
  cake: { w: 10, outline: true, rows: [
    "....rr....",
    "...rrrr...",
    ".pppppppp.",
    ".cccccccc.",
    ".cccccccc.",
    ".eeeeeeee."
  ] },
  // the gold arrow that points the way to your goal
  pointer: { w: 7, outline: true, rows: [
    "..yyy..",
    "..yyy..",
    "yyyyyyy",
    ".yyyyy.",
    "..yyy..",
    "...y..."
  ] },

  // ---- inventory and phone icons ----
  i_candy: { w: 12, outline: true, rows: [
    "............",
    "pp........pp",
    "pPp.rrrr.pPp",
    ".pPPrwwrPPp.",
    "..PPrwrrPP..",
    ".pPPrrrrPPp.",
    "pPp.rrrr.pPp",
    "pp........pp"
  ] },
  i_yadom: { w: 12, outline: true, rows: [
    "....GGGG....",
    "....gggg....",
    "....gggg....",
    "...cccccc...",
    "...cwwwwc...",
    "...cwggwc...",
    "...cwggwc...",
    "...cwwwwc...",
    "...cccccc...",
    "....mmmm...."
  ] },
  i_lunch: { w: 12, outline: true, rows: [
    ".bbbbbbbbbb.",
    "bwwwwbooooob",
    "bwwwwbooOoob",
    "bwyywbGgGgGb",
    "bwyywbggGggb",
    "bwwwwbrrrrrb",
    "bwwwwbrRrRrb",
    ".bbbbbbbbbb."
  ] },
  i_drink: { w: 12, outline: true, rows: [
    ".......mm...",
    "......mm....",
    "..cccccccc..",
    "..wwwwwwww..",
    "..wttttttw..",
    "...tttttt...",
    "...tttttt...",
    "...tNtNtt...",
    "...NtNtNt...",
    "....cccc...."
  ] },
  i_goggles: { w: 12, outline: true, rows: [
    ".mmmm..mmmm.",
    "mllllmmllllm",
    "mlwllmmlwllm",
    "mllllmmllllm",
    ".mmmm..mmmm."
  ] },
  i_ruler: { w: 12, outline: true, rows: [
    "..........yy",
    ".........yyy",
    "........yky.",
    ".......yyy..",
    "......yky...",
    ".....yyy....",
    "....yky.....",
    "...yyy......",
    "..yky.......",
    ".yyy........",
    "yyy.........",
    "yy.........."
  ] },
  i_cap: { w: 12, outline: true, rows: [
    "...oooooo...",
    "..oooooooo..",
    ".ooooyyoooo.",
    ".oooooooooo.",
    "OOOOOOOOOOOO",
    "OOOOOOO....."
  ] },
  i_shades: { w: 12, outline: true, rows: [
    "mmmmmmmmmmmm",
    "mjwjjm.mjwjm",
    "mjjjjm.mjjjm",
    ".mmmm...mmm."
  ] },
  i_phone: { w: 10, outline: true, rows: [
    ".nnnnnnnn.",
    ".nnMMMMnn.",
    ".njjjjjjn.",
    ".njllljjn.",
    ".njjjjjjn.",
    ".njjjllln.",
    ".njjjjjjn.",
    ".nnnyynnn.",
    ".nnyyyynn.",
    ".nnnyynnn.",
    ".NNNNNNNN."
  ] },
  i_heart: { w: 7, outline: true, rows: [
    ".rr.rr.",
    "rrwrrrr",
    "rrrrrrr",
    ".rrrrr.",
    "..rrr..",
    "...r..."
  ] },
  i_all: { w: 12, outline: true, rows: [
    ".yyy....yyy.",
    "yy.yy..yy.yy",
    "y....yy....y",
    "y....yy....y",
    "yy.yy..yy.yy",
    ".yyy....yyy."
  ] },
  i_food: { w: 11, outline: true, rows: [
    "......G....",
    ".....Gg....",
    "..rrrGrrr..",
    ".rrrrrrrrr.",
    ".rwrrrrrrr.",
    ".rwrrrrrrr.",
    ".rrrrrrrrr.",
    "..rrrrrrr..",
    "...rr.rr..."
  ] },
  i_key: { w: 12, outline: true, rows: [
    ".yyy........",
    "yyyyy.......",
    "yy.yyyyyyyyy",
    "yyyyyyyyyyyy",
    ".yyy...yy.yy",
    ".......yy..."
  ] },
  a_music: { w: 12, outline: true, rows: [
    "....wwwwwww.",
    "....wwwwwww.",
    "....w.....w.",
    "....w.....w.",
    "....w.....w.",
    "..www...www.",
    ".wwww..wwww.",
    ".wwww..wwww.",
    "..ww....ww.."
  ] },
  a_bag: { w: 12, outline: true, rows: [
    "....nnnn....",
    "...n....n...",
    "..oooooooo..",
    ".oooooooooo.",
    ".ooyyyyyyoo.",
    ".ooyOOOOyoo.",
    ".ooyyyyyyoo.",
    ".oooooooooo.",
    "..OOOOOOOO.."
  ] },
  a_call: { w: 12, outline: true, rows: [
    "..wwwwwwww..",
    ".wwwwwwwwww.",
    "wwww....wwww",
    "www......www",
    "ww........ww",
    "ww........ww"
  ] },
  a_quest: { w: 12, outline: true, rows: [
    ".eccccccccc.",
    ".ecMMMMMMcc.",
    ".eccccccccc.",
    ".ecMMMMcccc.",
    ".eccccccccc.",
    ".ecMMMMMMcc.",
    ".eccccccccc.",
    ".ecccccxxcc.",
    ".eeeeeeeeee."
  ] },
  a_map: { w: 12, outline: true, rows: [
    "gggccccgggg.",
    "ggcccggggLLg",
    "gccggrggLLgg",
    "ccgggrgLLggg",
    "ccggggLLgggg",
    "cggggLLggccg",
    "ggggLLggccgg",
    "gggLLggccggg"
  ] },
  a_party: { w: 12, outline: true, rows: [
    "..yy....ll..",
    ".yyyy..llll.",
    ".yyyy..llll.",
    "..yy....ll..",
    ".gggg..pppp.",
    "gggggg.ppppp",
    "gggggg.ppppp"
  ] },
  a_gear: { w: 12, outline: true, rows: [
    ".....mm.....",
    "..m.mmmm.m..",
    "..mmmmmmmm..",
    ".mmmM..Mmmm.",
    "mmmM....Mmmm",
    "mmmM....Mmmm",
    ".mmmM..Mmmm.",
    "..mmmmmmmm..",
    "..m.mmmm.m..",
    ".....mm....."
  ] },

  arrow: { w: 7, outline: false, rows: [
    "wwwwwww",
    ".wwwww.",
    "..www..",
    "...w..."
  ] }
};

// Build every texture once. Call this from the Boot scene.
ART.build = function (scene) {
  if (scene.textures.exists("pk")) return;
  Object.keys(ART.sprites).forEach(function (key) {
    var s = ART.sprites[key];
    var rows = ART.norm(s.rows, s.w);
    scene.textures.addCanvas(key, ART.toCanvas(rows, s.outline));
    if (s.face) {
      scene.textures.addCanvas(key + "_face", ART.toCanvas(rows.slice(0, s.face), true));
    }
  });
};
