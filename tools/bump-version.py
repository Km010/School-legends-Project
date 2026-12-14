#!/usr/bin/env python3
"""Copy GAME_VERSION from game/version.js into every ?v= on the script tags of game/index.html.
Usage: python3 tools/bump-version.py        (sync only)
       python3 tools/bump-version.py 1.2.3  (set the version, then sync)"""
import re, sys, pathlib
root = pathlib.Path(__file__).resolve().parent.parent / "game"
vf = root / "version.js"
if len(sys.argv) > 1:
    if not re.fullmatch(r"\d+\.\d+\.\d+", sys.argv[1]): sys.exit("version must look like 1.2.3")
    vf.write_text(re.sub(r'"[^"]*"', '"%s"' % sys.argv[1], vf.read_text(), count=1))
v = re.search(r'GAME_VERSION = "([^"]+)"', vf.read_text()).group(1)
ix = root / "index.html"
s = ix.read_text()
s2 = re.sub(r'(src="[^":]+\.js)\?v=[^"]*"', r'\1?v=%s"' % v, s)
ix.write_text(s2)
print("version", v, "->", len(re.findall(r"\?v=" + re.escape(v), s2)), "script tags")
