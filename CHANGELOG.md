# School Legends changelog

Version = `MAJOR.FIX.LITTLE` (e.g. 1.2.3)
- 1st number: a big new feature or update (resets the others to 0)
- 2nd number: a major fix or a bigger improvement (resets the last to 0)
- 3rd number: a little fix

To change it: `python3 tools/bump-version.py 1.0.1` (edits `game/version.js` and every `?v=` in `game/index.html`), then add a line here.

## 1.1.0
- Online co-op for up to 5 players, each on their own device (title menu: CO-OP ONLINE). Host a room, share the code, pick a friend, walk the campus together and fight as one gang; every player chooses for their own friend.
- Co-op safety: no saving inside a room, no late joiners, quitting to the title leaves the room.

## 1.0.0
What is in the game now:
- Junior high campus (Building 2, 6, 9, canteen, toilet, Multi Dome...), 9 friends as heroes, BIG BOSS main quest and side quests with a guide arrow.
- Grid-based battles with skills, bosses (Nette, Thanet, Supinij), gang fights and Ping Pong.
- Skill effects and sounds for every friend; 5 graphics levels (potato, low, medium, high, DSR).
- Redrawn animation frames: walk, run, attack and more, in 5 directions. Auto's ears fixed on the back view.
- Quest arrow follows a side quest as soon as you take it.
- English and Thai text, 3 save slots, phone touch controls.
