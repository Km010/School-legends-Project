# School Legends changelog

Version = `MAJOR.FIX.LITTLE` (e.g. 1.2.3)
- 1st number: a big new feature or update (resets the others to 0)
- 2nd number: a major fix or a bigger improvement (resets the last to 0)
- 3rd number: a little fix

To change it: `python3 tools/bump-version.py 1.0.1` (edits `game/version.js` and every `?v=` in `game/index.html`), then add a line here.

## 3.11.0
- You can walk into the Auditorium now. Inside, drawn from photos: the stage with its screen and curtains, the stone walls with white arches, the hanging lamps and speakers, the long green table and the wooden floor.

## 3.10.0
- Campus: the Auditorium has its real front, drawn from a photo: the dark-red gable and porch, the upstairs arches, the two white staircases and the flower beds, with the same red roof behind.

## 3.9.2
- The iced tea cut-scene plays a clip of "Shut Up Chicken" (El Capon). It starts as the glasses land, and the beat comes in on the first gulp.

## 3.9.1
- The iced tea cut-scene can play a recorded song: it plays `game/music/shut-up-chicken.mp3` when that file is there, and our own chicken tune when it is not.

## 3.9.0
- New quest board: three tabs (Story, Side jobs, Done) with counts and a mark on the tab that has something for you. Each note is a row showing what to do next; the one ready to hand in comes first. Keys: up/down choose, left/right (or Q/E) change tab. Rank and seals have their own note.
- The iced tea cut-scene has a chicken dance tune (our own): it drops on the first gulp and plays to the end of the scene.
- Continue from inside Momocha remembers which shop you came in by. In a co-op room the iced tea quest counts the players' friends, so four players can do it.

## 3.8.0
- Momocha now has an inside: both Momocha shops open onto a cafe room, and drinks are bought at its counter.
- New side quest "Four Iced Teas" from BIG BOSS: with four friends in your gang, make four glasses at the tea bar (ice, pour, stir, lemon), then the gang orders and drinks them together at the long table. Reward: 40 gold and a Lunch Box.

## 3.7.1
- Shoe Shine: the fourth shoe counts as soon as it shines. Quest board seals stay on their own note.

## 3.7.0
- Duke's Shoe Shop now has an inside: walk in from the campus.
- New side quest "Shoe Shine" from BIG BOSS: polish four shoes at the bench by moving the mouse (or a finger, or the arrow keys) left and right. Reward: 30 gold and a Fruit Candy.

## 3.6.2
- Co-op: a friend returning to their spot can no longer trap you there. Recorded voices also play for friends fighting on the teacher's side.

## 3.6.1
- Co-op fixes: changing friend keeps each friend's cooldowns (and does not get you out of a stun or a deadlift), updates the friends standing on everybody's map, works after a fight is won, and reaches a screen that was still loading. Leaving players no longer waste the second wind. Your own emote hop shows. No made-up voice over recorded ones; no hit effects on a swing that misses.
- Cut-scene fixes: the camera stays on the chase, First really runs behind Note, the slow-motion grab is visible, ESC: SKIP can be read, film bars reach the edges of wide screens, zooming is off while it plays.

## 3.6.0
- The First and Note scene is filmed properly: film bars and soft dark edges, the camera moves in and follows, slow motion for the anger and the grab, dust, a flash and a change of music. The lines are the same. ESC still skips.

## 3.5.0
- Co-op boss fights: effects for every kind of skill, a name banner for big skills, the boss drops in at the start, friends lunge and hop, and everyone has a voice (recorded clips where there are some, a made-up shout otherwise). Emotes make you hop (`arena-fx.js`).

## 3.4.1
- Co-op: the other players show on the campus mini map in their own colour (a hollow dot when they are indoors).

## 3.4.0
- Co-op: change friend or difficulty without leaving the room, even in a boss fight: the new button beside the chat button, or H. Only the host changes the difficulty.

## 3.3.0
- Real-time boss fights are much easier, most of all on EASY and NORMAL: bosses have less health and hit softer, red warnings last longer, friends have more health and longer protection, and EASY / NORMAL give a SECOND WIND (everybody stands up again) 2 / 1 times.

## 3.2.0
- New place: the school garden behind Phanurangsi, seen from the side. Walk round the back of the building to get in (`garden.js`).
- New side quest "Eco-friendly": take the sapling from the pot by the toilets, dig soil in the garden, plant it in toilet stall 2, report to BIG BOSS. Stall 2 now starts empty.

## 3.1.0
- In-game scenes: your controls stop and the characters act it out on the map (`story.js`); ESC skips.
- New character Note (placeholder look) in room 233. The first time First walks up (as you or following you), Note teases First, First chases Note round the desks, catches them, and lets them go. Not in online rooms.

## 3.0.1
- Winning a real-time boss fight gives its gold and gear again, like the turn-based fight did. The controls help now says M for the phone.

## 3.0.0
- ONLINE CO-OP: EVERY boss is now fought in real time: Teacher Nette (with Cha-em), Teacher Supinij (with the friends nobody picked), Thanet (with New and Jo) and Teacher Kongpandin.
- Fighting-game feel: a DODGE with a short moment of safety (SHIFT / K or tap), a 3-hit combo on the plain attack, shorter cooldowns, a tiny freeze, sparks and shake on big hits, a BREAK bar that staggers a boss, and bosses that chain attacks in PHASE 2 and get faster again in RAGE.
- Friends and bosses now walk, attack, cast, get hit and fall over with the same pictures they use outside.
- New things to react to: lanes across the floor, "get into the green circle", a last-moment dodge and a button-mashing lift (Kongpandin), and a protein shake you can interrupt. Stand next to a knocked-out friend to get them up.
- Harder: bosses have much more health and hit harder, and attack more often.
- The single player game is unchanged (still turn-based).
- Quick-chat moved to Z X C V B (the number keys are for skills). In a room the phone opens with M only.

## 2.0.1
- Arena: SPACE (the plain attack) no longer skips the VICTORY / DEFEATED screen. The number of players that scales a turn-based boss in a room is now sent once by the host, so every screen agrees even if somebody drops.

## 2.0.0
- ONLINE CO-OP: the fight with Teacher Nette is now REAL TIME (new `arena-data.js`, `scene-arena.js`, `arena-sim.js`). Everybody walks freely (arrows / WASD / phone stick) and uses their friend's skills with COOLDOWNS (keys 1-6, SPACE for the plain attack, or tap the buttons). Nette walks and uses her skills too: red circles and lines show where she will hit, and you have a moment to run. The host runs the fight; guests send their position and skill presses.
- Every friend you can pick has a skill list in `arena-data.js`. Skills that were turn-based tricks got a simple real-time version (Dog Shocker is a turret, LEK taunts Nette, Ping Pong flies through her, Bodyguard covers friends standing near Manggon...).
- The number of players changes the boss on every difficulty: more players = a tougher, faster boss; fewer = easier. This also applies to the other (still turn-based) bosses in a room.
- In a room nobody follows you, nobody can be recruited, and a friend that a player chose is not on the map.
- The single player game is unchanged (still turn-based).

## 1.4.0
- Kongpandin is much stronger: about 40% more health, harder hits, and even a perfect lift lets a little damage through on NORMAL, HARD and IMPOSSIBLE (`chip`).
- He drinks a PROTEIN SHAKE to heal when he is hurt (1-3 times a fight). At half health (BEAST MODE) the exercises get harder, he makes a SECOND SET on another friend, and he can SQUAT SLAM everyone within 2 squares.

## 1.3.1
- Two missing Thai words in Kongpandin's fight.

## 1.3.0
- New boss: TEACHER KONGPANDIN (English, Building 2, floor 2, room 224; battle-gym.js). He is the last fight, after BIG BOSS's reward, and drops the LIFTING BELT. His skills:
  - WEIGHT TRAINING: press SPACE / click / tap when the arrow is in the green. Every good rep takes damage away, all good = no damage.
  - DEADLIFT: press as fast as you can. Lifted in time = no damage.
  - MOTORCYCLE: he rides at a friend and back, like PK's black PCX.
  - Numbers: `gymHp` and `gym` in D.difficulty. Online, the owner of the friend does the exercise and the host tells everybody the result (COOP.mini); a player who drops out counts as not lifted.
- Manggon's Bodyguard covers only the nearest friends: 3 on EASY, 2 on NORMAL, 1 on HARD and IMPOSSIBLE (`guardMax`). A small GRD tag shows who is covered.
- Campus: the Multi Dome and the canteen have the plain sheet-metal roof of the real Multi Dome (one ridge across the middle).
- Only BIG BOSS opens the quest board: the boards in the corridor and outside Building 2 and the phone's QUESTS app are gone.
- Calling BIG BOSS again and again about the same thing makes him angry (three steps). Then he does not pick up for a minute.

## 1.2.0
- The QUEST BOARD: quests are notes pinned on a wooden board (quest-board.js). Open a note to see the picture, the words, the place, what is left to do and the reward; ACCEPT, FOLLOW (the gold arrow), DROP, HAND IN, ASK BIG BOSS. Boards stand beside BIG BOSS and outside Building 2; the phone's QUESTS app opens the same board. "!" and "?" float over BIG BOSS and the boards, and a ribbon says QUEST ACCEPTED / QUEST COMPLETE.
- Side jobs can be taken in any order and several at once. Old saves are converted (registry "quests": `jobs` and `follow` instead of `side`, `active`, `track`, `pick`).
- The drink job points at the MOMOCHA shop nearest to you (arrow, little map and phone map).
- Manggon: Ragebait is replaced by the BB GUN (7 bullets): aimed like Duke's Ping Pong, with a small, fast, weak pellet. Numbers: `bb...` in D.battle.
- The bouncing ball now moves in fixed steps, so aimed skills are the same on every screen: the BB Gun and Ping Pong work in online fights.
- Campus (campus-walls.js): red tile roofs on the Multi Dome and the canteen that fade away when you come close, and a fence around the school with two gates, a name sign and flags.

## 1.1.4
- A new GRAPHICS choice shows at once, no reload or rejoin: the map is built again where you stand as soon as the menus are closed (zoom and followers kept), the title screen redraws while you are in SETTINGS, and a fight swaps its backdrop when the menu closes.
- Character pictures a higher level needs (diagonal and back views, extra moves) are now made after the change; before, they only appeared after reloading the page. Going back down keeps them in memory, unused. (AUTO lowering the level still does not rebuild the screen you are on.)

## 1.1.3
- Side views redrawn: every friend, teacher and gang member who walks or fights now has a hand-drawn profile (ART.side in art.js) with its own walk cycle and arm, instead of the automatic one (which painted hair over half the face, gave a spike for a nose and turned Keano's hammer into a ponytail).

## 1.1.2
- Co-op: coming back into a room in the middle of a fight no longer freezes the fight (that friend sits it out until the fight ends).
- Co-op: a reload of the page can get the seat back (same code); PeerJS broker hiccups no longer close an open room; a phone left open is closed when a fight starts.

## 1.1.1
- Co-op lobby: the arrows of the difficulty and timer pickers pointed the wrong way (fixed). Test page got helpers.

## 1.1.0
Online co-op (up to 5 players, each on their own device), redesigned:
- A pixel-art lobby on the title menu (CO-OP ONLINE): host a room or join with a code or an invite link, friend picker, seat cards with READY and connection bars, difficulty and turn timer chosen by the host, kick, copy link.
- In the game: a list of players, emotes (keys 1-5 or the bubble button), toasts, a LEAVE ROOM entry in the pause menu.
- In a fight: whose turn it is, an optional turn timer, player names under the friends, a team results panel (damage dealt and taken, MVP).
- A player who drops keeps the seat for 90 seconds and can come back with the same code.
- Developer test page: tools/coop-harness.html (several games side by side on one test wire).

## 1.0.0
What is in the game now:
- Junior high campus (Building 2, 6, 9, canteen, toilet, Multi Dome...), 9 friends as heroes, BIG BOSS main quest and side quests with a guide arrow.
- Grid-based battles with skills, bosses (Nette, Thanet, Supinij), gang fights and Ping Pong.
- Skill effects and sounds for every friend; 5 graphics levels (potato, low, medium, high, DSR).
- Redrawn animation frames: walk, run, attack and more, in 5 directions. Auto's ears fixed on the back view.
- Quest arrow follows a side quest as soon as you take it.
- English and Thai text, 3 save slots, phone touch controls.
