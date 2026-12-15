# School Legends

A browser game: Phaser 4 from a CDN, plain script files, no build step. Everything the game needs is in `game/`.
The website is updated by uploading the whole `game/` folder to Netlify, then pressing Ctrl+F5.

## Keep both copies the same (this computer and cloud sessions)

- Before changing anything: `git pull --ff-only` on `main`.
- When the work is finished and checked: commit it and push to `main`.
- If the pull or push is refused, stop and say so. Never force-push.

## Rules for the game

- Heroes are real friends: do not change their names, dialogue or personalities.
- Keep the text-grid pixel-art style.
- Add Thai text in `game/lang-th.js` for every new on-screen English string.
- After changing any script, bump the version (`python3 tools/bump-version.py X.Y.Z`; rules in `CHANGELOG.md`) and add a line to the changelog. Never edit the `?v=` tags by hand.

## Preview

`python -m http.server 8765 -d game`, then open http://localhost:8765. (`serve.py` exists only on the home computer.)
