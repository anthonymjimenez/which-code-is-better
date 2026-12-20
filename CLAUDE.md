# The Last Dev Team on Mars

A browser game that teaches code review. Plain ES modules, hash routes (`PAGES` in `js/app.js`), no build
step. Live at https://anthonymjimenez.github.io/which-code-is-better/ from GitHub Pages: merging to `main`
publishes. Publish only when the owner asks, each time.

## Working on it

```bash
python3 -m http.server 8770 --bind 127.0.0.1
```

```bash
node tools/stamp.mjs && node --test
```

- Run `tools/stamp.mjs` after changing any script, `config.js` or `styles.css`. It fingerprints them in
  `index.html`; a test fails if you forget.
- Progress lives in `localStorage` (`wcib.*`) and syncs to Supabase when signed in. To see the opening
  again use a private window, or "Start over…" on the profile page (erases everything, account too).
- The station screen is HAB's hub (`js/pages/habhub.js`). The `img/home-*.jpg` backdrops from `render/home.py` are no longer shown there but a test still checks them.
- `js/secrets.js`: the first errand (805, Okafor, from the start) teaches the map and adds Wick (`img/crew-wick.jpg`, `render/portraits.py --only wick`). After it, crew wander onto the map (`visitorsNow`) and hand out secret missions (ids 861-866, met 871-876).
- Art is rendered with Blender: `blender -b -P render/<file>.py`. `render/mars.py` makes the opening's wide
  and tall pictures (about 10 minutes; `--scale 40 --samples 32 --out <folder>` for a draft).
- Station controls (`js/controls.js`, ids 821-826 and 1821-1822) teach code and open doors (`GATES`: Airlocks, Ship). Cameras show `js/activity.js`: who is where, worked out from the clock. `js/eggs.js` is the Secrets page: every find id, with hints and titles. New secrets need an id in 600-899 (local) that nothing else uses; a test checks.
- The map is alive (`js/living.js`): crew, errand givers (with a ? bubble), wanderers (!) and the rover are sprites placed from the story and the clock. Errand and mission lists live only on the Station page; on the map you meet the people.

## Traps

- `styles.css` styles the bare `header` element as the sidebar, and hides it on the opening. Use a `div`.
- `.ai` is the Perfect AI page layout; the opening (`js/pages/arrive.js`, `.cold.boot`) reuses it.

## Publishing

The folder the owner works in may not be a git checkout. If so, clone the repository elsewhere and copy the
files over with `rsync -a`, excluding `.git`, `design`, `ACT2-NOTES.md`, `.claude`, `__pycache__`,
`.DS_Store` and `_seed.json`. `rsync` does not delete, so `git rm` anything removed. Then branch, pull
request, merge, and check the live site.

`design/` and `ACT2-NOTES.md` are story spoilers: never publish them. `ACT2-NOTES.md` also lists what is
still open.

## Known gaps

- Start over has not been tried while signed in.

## Comms and profiles

- Channels (`js/channels.js`, `js/pages/channel.js`): `#galley` and `#code-corner` are authored posts gated by shift (`at`) and by a decided ticket (`after`). `#spotted` is built in `js/spotted.js` from your finds and from how your calls ended, using `img/spotted/*.jpg` (close crops of each hidden thing, made by `python3 render/spotted.py`, Pillow only; rerun it if `render/rooms.py` moves a spot). `#off-shift` is the crew's reactions after each call (they used to be in All hands). Keep All hands to what the player must act on.
- Profiles (`js/profiles.js`, `js/pages/profile.js`): every face or name in comms opens `#/profile/<who>`. Add a person there when you add one to `PEOPLE`.

## World map, rover and live rooms

- Explorable Mars (`#/station/world`, `js/pages/world.js`, data in `js/world.js`): a 6400x4000 pan/zoom canvas over `img/world.jpg`, a fog canvas that clears where the rover drives (`wcib.world2`), 27 places (`PLACES`, ids 881-898 and 1881-1889, on the Secrets page), Power/Air/Water pipe layers, and a clock-driven event each minute. Leads (crew rumours) point at places; to visit one you take the rover (WASD/arrows, on-screen pad, or click the map to drive there), watch the battery (recharges at the bay), and get out when you arrive. Rover position and battery persist.
- Five places can be entered (`visit` in `PLACES`): `js/sites.js` has their text, `js/pages/site.js` the page (`#/station/site/<id>`), `img/rooms/site-*.jpg` and `js/site-spots.js` come from `render/sites.py` (rerun it after changing props or positions).
- `img/world.jpg` is `render/world.py`: the station is built under station.py's camera, then the map is drawn with an orthographic camera from the same angle (6400 px = 91 units, so the station keeps its 1000x620 box at (2700, 1690) and `spots.js` still fits). About 14 minutes at `--width 6400 --samples 24`; `--width 1600 --samples 12` is a draft. Add a landmark: write a builder, add it to `POIS`, add a `PLACES` entry at the same x, y.
- `render/rover.py` makes `img/rover/r0..r7.png` (8 headings, 0 faces right, counter-clockwise). `render/crew.py` makes `img/crew/<who>-idle|walk.png` (feet 88% down the frame).
- Live rooms (`js/live.js`, hooked into `room()` in `js/pages/explore.js`): one node per person for as long as the room is open, moved by CSS transitions (walk in from a door, out again), never rebuilt on a clock tick. Reactions are in `R`, pick-up items in `wcib.room`.
- `svg()` in `station.js` attaches function props as listeners.
- v3 polish: `js/fx.js` (canvas particles, no emoji), `js/sfx.js` (WebAudio, `wcib.sound`), `js/inspect.js` (room close-up: push-in, note card, Escape or background to close), `js/icons.js` (line icons for the map). `PLACES` has 15 interactive entries; the other landmarks in `img/world.jpg` are scenery only.
- Map v4: one fixed zoom (`ZOOM` in `js/pages/world.js`, no wheel or buttons). Landmarks are built in `render/world_poi.py` (15 places plus 18 roadside `SIGHTS`, scaled 2.1x); `SIGHTS` in `js/world.js` must match its list (a test checks). Driving past one saves it (`wcib.world2.sights`) and shows a toast.
- Content tied to the map: `#spotted` shows place and sight photos (`render/spotted_world.py`, Pillow only, rerun it after `render/world.py`); channel posts can carry `found: <id>` or `sight: <index>`; controls 827 (steering, `%`) and 828 (rover log, `find` vs `filter`; fixing it adds a Rover log to the Leads panel); `reply()` in `js/perfect.js` has map topics.
- Next up (not built): crew redesign, either pre-rendered 8-direction walk cycles with swappable face frames, or rigged 3D in the browser. Start with one character.
- Layered rooms: `render/rooms.py --layers <room>` writes `img/rooms/<room>/bg.jpg` + `<key>.png` per prop and `js/room-layers.js`; only `water` is layered so far. `js/room-anim.js` has one motion per prop. A plain `rooms.py` run rewrites `js/room-spots.js` from `render/room-spots.json`, so keep that file complete. Full plan in `design/CREW-AND-INTERIORS.md`.
- Room close-ups zoom only 1.2x to 1.42x (`framing` in `js/inspect.js`); the note card scrolls inside the picture.
- `el()` in `js/ui.js` now sets `data-*` props as attributes.
- **Pick up here:** `design/next-steps/README.md` (latest audit). `design/NEXT-STEPS.md` is the older list for room layering and crew v2.

## The Stage (real-time rooms and crew)

- Plan and status: `design/STAGE-PLAN.md`. Code in `js/stage/` (`stage.js` core, `bridge.js` hooks into `js/live.js`, `nav.js`, `speech.js`, `motions.js`); the lists of what is on are in `js/stage/rooms.js` (`STAGE_ROOMS`, `STAGE_CREW`). Anything not listed keeps the old picture and sprites. No WebGL2, reduced motion, a load failure or sustained slow frames also fall back to the sprites.
- three.js is vendored in `js/vendor/three.js` (0.187.0, one bundled file, hash checked by `test/stage.test.mjs`). No build step for the game.
- Room: `blender -b -P render/rooms.py -- <room> --stage --width 1600 --samples 48`, then `python3 render/stage_pack.py img/rooms/<room>`; writes `img/rooms/<room>/stage/` (light-group passes, `proxy.glb`, `stage.json`). Add the slug to `STAGE_ROOMS`.
- Crew: `blender -b -P render/crew3.py -- <who>` (add `--preview <dir>` for contact shots) writes `img/crew3/<who>.glb`. All bodies share bone names and clips. Add the id to `STAGE_CREW`.
- Run `node tools/stamp.mjs` after editing `js/stage/rooms.js` (importmap cache).

## Field notes (code on every thing out on Mars)

- `js/probes.js` holds `PROBES`: one question about a few lines of code, keyed `sight:<index>` (the 18 things you drive past) or `place:<id>` (the Mars places). They exist on the map only, not in station rooms. `js/pages/probe.js` draws one. In `world.js` the rover "radio" (`.w-radio`) offers a note as you pass a sight or reach a place, so it reads while the rover drives itself; notes you skip wait in the Leads panel under Field notes. Answers live in `wcib.probes` (browser only). `test/probes.test.mjs` checks keys and that the claimed answers are what JavaScript really does: add a line there for each new note.
- Payoff: a right answer lifts the rover's charge limit by `PROBE_BOOST`; the rest of the limit comes from tickets decided and reviews or manual sections merged (`capNow` in `world.js`). The desk points at the map when its queue is empty (`fieldNotes` in `desk.js`). Plan and what is still open: `design/CONTENT-ALIGNMENT.md`.

## Perfect AI and All hands

- Perfect AI's corner panel (`js/pages/buddy.js`) no longer carries HAB. Off code it says where you are (`ROOM_LINES`, `WORLD_LINES`, `PAGE_MORE`, `CREW_LINES` in `js/perfect-lines.js`), how you have been slipping (`TAG_ADVICE`, from tickets, drills and the manual), and one next step. The typed chat (`reply()` in `js/perfect.js`) answers about rooms, habits, people and "what should I work on".
- All hands (`js/pages/chat.js`): small talk is flagged `data-kind="chatter"`, is not typed in, and folds into one "N crew lines" row. Questions, alarms, errands, reviews and results stay in the open.

## Notes to yourself and the testing helper

- `#/crew/you` (sidebar: "<name> (you)", top of the direct messages) is a plain Slack-style thread with yourself (`self()` in `js/pages/crew.js`, storage in `js/cheats.js`, `wcib.self`). Typing `EASY1` anywhere in a note quietly turns on a helper (`wcib.cheats`); nothing in the chat says so. Add codes to `CODES` in `js/cheats.js`.
- While it is on, a dashed "Use the answer ▸" button (`helper()`) sits with the answers on: tickets (`rightChoice()` encodes the accepted answer, hunts and incidents included), All hands questions, crew DM questions, station controls and field notes. Written reviews too, a step at a time. Not covered: manual sections.

## Mars map: zoom, scan, view

- Zoom buttons and the wheel (`ZMIN`..`ZMAX` in `js/pages/world.js`, default `ZOOM`). `focus()` keeps the rover in the clear band between the top bar and whatever is stacked at the bottom (`anchorY`/`anchorX`). A radio note or place card hides the drive bar (`.has-radio`, `.has-card`); the scan list hides too.
- Scan (Space) lists up to 3 finds (`.w-scanres`) with a Drive button: caches go to `goTo`, places set `target`. It is disabled with "Too far" when the charge cannot reach it, and says "one way" when it cannot get you back.

## Main map = all of Mars

- `#/station` (and any unknown station path) renders `world()` in `js/pages/world.js`: the station, its rooms and everything on Mars in one map. Unfound places stay fogged until the rover reveals them; found ones can be entered from their card without driving. `overview()`/`stationMap()` in `js/pages/map.js`/`explore.js` are no longer routed; `roomStates` and `STATE` are still used.
- Station buildings have hit polygons: a quiet one opens its room directly, one with something going on opens a card (`chooseRoom`, `showCard`); crew sprites open `peopleCard`.
- Rover is its own mode on the map (`driving` in `js/pages/world.js`, `startDrive`/`stopDrive`, `mode()`): out of it you see the station, found places and vague "?" hints (`drawHints`, rumours in the fog) but can only read cards; "Get in rover" (or the parked rover, a place card, a lead) switches to the cockpit (`.w-stage.driving`: rover HUD, drive bar, scan, fog clearing, radio notes, entering places). "Get out" returns to the station view and leaves the rover parked.
- Crew sprites on the map and in non-Stage rooms (`img/crew/<who>-idle|walk.png`) now come from the v3 models: `blender -b -P render/crew_sprites.py -- [--only jo]` (the old `render/crew.py` chibi set is retired). Feet sit near the bottom of the frame; Biscuit and HAB are special-cased in the script.
- All hands banter (`js/banter.js`): `OPEN[shift]` and `AFTER[ticketId]` lines, some with a snippet and a folded "What prints?" answer; not folded away. Chatter (`say`) only folds in runs of 5+. `#galley` and `#code-corner` in `js/channels.js` now have a post per most tickets; add a snippet there only after running it in node.
- Mars art pass: `render/world.py` has `better_ground()` (rust/ochre fields, dust drifts, dark sand, wind ripples, in world units). Render at `--width 6400 --samples 24` (~15 min), then re-save the JPEG with Pillow (quality 80, progressive) to keep it near 5 MB. The fog canvas in `js/pages/world.js` is drawn with survey contours, a grid and grain. `tracks()` in `render/world.py` joins every place to the bay with wheel lines (a spanning tree) and adds scuffed pads. The landmark models in `render/world_poi.py` were already detailed and are unchanged. Pins and labels got a CSS finish. The next audit's brief, status and project assessment are in `design/COHESION-AUDIT-2.md`.
- Crew look (current): the people are built in the same simple style as Pim and Wick (`chibi_regions` in `render/crew3.py`: big round head, soft little suit, crisp colour regions, `--tall` for the old proportions). A bug fixed on the way: face and prop meshes lost their vertex colours on export (white irises, lids and glasses), so `part()` now marks `Col` as the active colour. Rebuild with `blender -b -P render/crew3.py -- <who>` then `render/crew_sprites.py`. HAB and Wick now wander (`WHO` in `js/activity.js`; Wick once the tour is done); Pim from act 2.

## Crew behaviour, roamers, talking (latest)

- Director (`js/stage/director.js`): everything is a plan of steps (walk, face, hold, pose, say). People wave at newcomers and at someone walking past, walk over to talk in pairs, gather in rings of three or four now and then, look closely at a prop (`ROOM_SPOTS`), and use the room: `SITES` has coffee and stools in the Kitchen, a lower bunk and a trunk seat in Quarters (percent of the picture; `lift` is bed height). `Actor.setPose` does `sit`/`lie`; `Actor.mug`/`sip` hold a mug. Nobody ends a walk inside a prop (`nav.snap`), and `Room.separate` keeps people apart. A person who turns up while you watch always walks in from a door.
- Roamers (Scrub, Trundle, Pip; `render/roamers.py`, `img/roamers/`) are `Prop`s in the Stage (`js/stage/stage.js`): flat pictures standing on the floor in the same scene as the crew, so people pass in front and behind. Sprites are framed with feet 88% down the frame and a baked contact shadow; `LAMPS` places the blinking lights. They glide slowly, face one way per move, and pick a new spot about every 48 s. Without the Stage they fall back to the 2D sprites in `live.js`.
- Talking (`js/focus.js`): clicking a person pushes the picture in on them and they face you; the rest dims. Only Wick talks: `js/wick-talk.js` is a menu conversation (no typing) whose answers come from what is true now (who is in the room and what they do, the shift, storm, the fridge, who is out on the map) and he remembers what he has said. Everyone else gets the close-up and a Step back button; an errand giver says their errand aloud over their head. Step back with the button, Escape or the picture. Wick is on the crew from the start (`wickHere` is always true). Name tags show on hover only.
- Biscuit: sprite is rendered from three-quarters on (`crew_sprites.py`), head reshaped in `cat_regions`.
- Stage camera: `stage.json` `cam.fov` is for a 36x24 sensor; `stage.js` converts it for the 16:9 picture (true vertical fov about 33.2 degrees). Before this, props sat about 18% off from their drawing. `HUMAN` is .8 and `floorOf` in `live.js` uses 66-79%.
- Fridge (`js/stage/fridge.js`, kitchen only): the player opens it from the fridge spot and takes items (`.fr-item` buttons, `room.onTake`, restocks after 40 s). The crew use it too: a Director routine (`routine()` in `js/stage/director.js`) walks to `stand()`, opens it, takes something (`Actor.carry`), closes it and eats on a stool. Crew now change room on their own beat (`own` in `crewAt`, `js/activity.js`).
- Null and the snowman are live roamers now (`BOTS` in `js/living.js`, each with the only rooms it can be in: Null in Power, the snowman in Cold store, Scrub/Trundle/Pip in rooms that suit them). Their sprites are `render/roamers.py --only null|snowman`; the rooms are rendered without the baked hamster and snowman (`SKIP=hamster|snowman blender -b -P render/rooms.py -- power|cold-store [--stage]`, then `render/stage_pack.py`). Their clickable find follows them (`FOLLOW` in `js/stage/stage.js` moves the `ROOM_SPOTS` entry and button); clicking one opens the find. The old in-room rover sprite is gone (the Mars map rover is separate).
- Biscuit: a quadruped model, 1.3x size, `loaf` pose (rug, bunk, stool, else floor; `catRoutine` and `SITES.*.cat` in the Director). Focus on her is `js/cat-talk.js`: tap to pet, scratch, offer a crumb; bond grows, hearts, she settles. Posed people (sitting, lying, loafing) count as obstacles in `Room.separate`, and anyone in front of a focused person steps aside.

## Review 3 changes

- Sidebar: `#/home` is "Desk", `#/station` is "Station map". The top bar is the one "next thing" prompt.
- A ticket result links to its room (`system`), and the room lists your calls there (`callsIn` in `js/pages/explore.js`). Acts end on `#/ending/<act>` (`js/pages/ending.js`).
- The first shift's fourth ticket follows how 101 went (`opening` from `storyState`); the job that would close a shift waits for the ticket that opens its handover chat.
- `design/REVIEW-3.md` is the full review.

## Codebase (the middle of the game)

- **Read `design/REIMAGINING.md` first.** It is the owner's target and the order of work.
- Routes (`js/pages/codebase.js`): `#/office` (home; `#/home` redirects), `#/meeting`, `#/lounge`, `#/inside` (the station map: every room, Codebase in the middle). `frame()` draws the bar, the arrows and the small map; `body.cb-full` makes it full width.
- The station is one map. `PLACES` in `render/inside.py` and `PLAN` in `js/codebase-data.js` are the same grid (a test checks); rerun `render/inside.py` after moving a room.
- Desk work (`ticket`, `pr`, `controls`, `cameras`, `round`, `notebook`) opens in a monitor window (`atDesk`).
- Habits (`js/habits.js`): the debrief offers three pairs on the habit, training pays one token a shift (story ids 790-799), `#/notebook` lists them, and each standup opens with a retro of the last shift. Do not name the habit of an open incident (`unsealed`).
- Crew arms are meshed apart from the torso (`build_figure` in `render/crew3.py`); gestures are baked clips (`sit_talk`, `sit_type`, `sit_wave`, `sit_sip`, `sit_startle`, `sip`).
- Meetings (`js/meetings.js`): one per shift, told as messages; finishing one stores it in `wcib.meetings` and creates `#/channel/<id>` with follow-ups gated by decided tickets.
- Rooms are `meeting()`, `office()`, `lounge()` in `render/rooms.py`; desk and seat numbers there and in `POSTS` (`js/codebase-data.js`) must match, and the office has its own camera (`CAMS`). After changing them: render plain and `--stage`, then `render/stage_pack.py`.
- `render/inside.py` builds every room cut down into one picture (`img/inside.jpg`, `js/inside-spots.js`). Rerun it after changing any room.
- `whereabouts()` decides who is at a desk, out with a job, or on a break. The station rooms still use `js/activity.js`, so the two can disagree.
- Class names in `styles.css` are global: `home`, `errand` and `cb-screen` have all collided before.
- Code is never drawn in 3D: monitors, doors and wall screens are HTML over the picture (`ROOM_SPOTS`).
- An actor with `post` stays there (`atPost` in `js/stage/director.js`). `acting()` in `js/stage/stage.js` picks the clip.
- The shell (`frame()` in `js/pages/codebase.js`): the room fills the window and there is no side panel. Station rooms (`stationRoom`) and desk work, messages included (`atDesk`), are wrapped in it by `js/app.js`. Arrow keys step to the next room over. Desktop only: the owner does not want effort spent on phones.
- Models: bone names keep the underscore (`upper_armL`), and a test checks the ones `stage.js` bends. Biscuit has her own `loaf` clip (`render/crew3.py`). Seat and bed heights are `seatLift` / `lift` in `SITES` (`js/stage/director.js`); nav cells outside the picture are blocked (`keep` in `makeNav`).
- **You are on the map** (first slice of "menus only at your desk"): `js/avatar.js` picks one of four bodies (`render/crew3.py` `LOOKS` you1..you4, `wcib.avatar`); `js/walk.js` walks you (click floor, person, door or thing; `D` sits you down). Outside `#/computer` and the desk windows the page has `.cb-away`: no tabs, drawer or side panel, and ticket links go to the computer. People speak (`talk()`/`brief()` in `js/pages/codebase.js`, `wcib.briefed`), and a `!` marks the thing a job is about (`JOB_SPOTS`, only 103 has its own spot; others sit mid-room).
- **Layout:** `design/LAYOUT.md`. The Slack sidebar (`#rail`) is moved into the monitor by `js/app.js`; no top tabs or drawer in game. The phone shows only tasks, map, one question (`#/phoneask`) and tickets.
- **Work phone** (`js/phone.js`, `P`): those pages in a phone over the room (the hash is the screen, `back` the room). `waitingOnYou()` in `js/pages/codebase.js` drives the badge and the buzz. Room edges are doorways you walk through (`WAYS` in `js/walk.js`), and crew look up and wave as you pass.
- **Room code tasks** (`js/room-tasks.js`, ids 720-779 and 1720-1724): one per newer object, asked by a crew member; added to `AREAS` in `explore-data.js` and to `PROBES` as `room:<slug>:<key>`. `test/room-tasks.test.mjs` runs the snippets. A spot without a position in `room-spots.js` is not shown.
- **Nothing sits beside the game.** A conversation is a Slack-style window inside the picture: `chat()` / `dm()` in `js/pages/codebase.js` (the standup is game dialogue: `.cb-talk` over the speaker's head, camera leaning in, click or Space to go on, log behind "What was said"; other speech is `.cb-brief`). Do not add side panels.
- Voices: `js/voices.js` (spoken lines) and `js/coach.js` (Okafor's tips). Write every crew line to the character in `js/profiles.js`.
- Act endings: `endingDue` in `js/meetings.js` puts "See how the day went" in the bar and has Okafor offer it in the office; it holds the next standup until seen (`wcib.endings`).
- Station rooms show recent calls (`aftermath` in `js/pages/codebase.js`): a red glow and card for broken; a holding call shows no card (CSS). Station down and act endings are full screen (`.cb-ending`).
- The computer is a screen on your desk with three apps: Work, Messages, Notes (`atDesk`). The old sidebar is not shown in it. Do not add menu items without a reason.
- Station controls are physical panels in their rooms (`js/panels.js`); locked doors carry their own console. `#/controls` still exists but nothing leads to it from the sidebar.
- Whatever you stand beside offers itself and `E` uses it (end of `js/walk.js`).
- Codebase is warm (plum bar), the station cold (blue bar, "Back to Codebase").
- **No bars or side panels in game** (`body.cb-full` hides the old header and `#hud` at every desktop width; `.cb-bar` floats as a HUD). Station rooms list nothing over the picture: `inWorld()` in `js/pages/codebase.js` turns Scan into a scanner on the wall (`.cb-scanner`) and errands and visitors into a note over the person (`.cb-note`). Test layouts at the app's own pane size (about 830x680) as well as 1440x900.
- **The desk is one job:** the ticket is the crewmate's ask in their words, what it should do, the code, one decision. No chips, trust bar or step list. It should still read as a work tool, never a wall of stuff.
- **Where you are:** Codebase is the warm middle, the station rooms are cold, and both stand on Mars. The corner map (`miniMap`) names the side you are on; `#/inside` shows the station plan on Mars; `boardRover()` (rover bay, `#/inside`) opens the Mars map already driving. The office wall screen opens `#/hub` (HAB's list and the old station map). Your desk screen shows no notifications: news lives on the wall and the phone.
- **Codebase is round and central on both maps.** Outside: `codebase()` in `render/station.py` (also called by `render/world.py`), `HOME` in `js/pages/spots.js`, `homeMark()` in `js/pages/station.js`. Inside: `render/inside.py` draws a round floor with a way out to every room (`RING` in `js/inside-spots.js`); the picture is 16:9 and no longer follows the walking grid's spacing, only its order.
- **The loop** (`loopNow` in `js/pages/codebase.js`): stand up, take a job, read and decide, see what changed. The office wall screen, the hub, the desk and the top pill all read it. Visiting a call's room ticks step four (`wcib.looked`; `wcib.seen` belongs to `js/deliver.js`).
- **The wall screen and hub show the top task's scene** (`topTask` / `taskPicture` in `js/pages/codebase.js`), not the map; the map is `M` and the phone.
- **The desk shows one thing** (`deskHome`): the next job as a single card, the rest folded under "Also waiting". Conversations on the monitor fold to their last few lines.
- **Very few indicators** (end of `styles.css`): a thing shows its dot only when you are beside it, point at it or scan; map pins only for what cannot wait.
- **Messages are spoken** (`js/overheard.js`): unheard crew lines are said in the room you are in (over their head, else over the radio), a few at a time, then count as read. Jobs, questions and alarms are left to the speaker, the phone and HAB. All hands is the record and no longer types lines in.
- **The work phone is a station handset** (`js/phone.js`, "The work phone" in `styles.css`): `#/phone` is home (next job, "Take me to…", tiles), `#/phonetasks`, `#/phonemsgs`, `#/phonemap`. Its own screens are dim amber (no `paper`); tickets and conversations show on a light page. A new phone route goes in `PAGES`, the `pocket` list and the redirect list in `js/app.js`, and the dim list in `js/phone.js`. It is the only menu out in the world: the top bar is just the room's name (`M` opens the map), and there is no corner map.
- Conversations are one box, `js/converse.js`, used in the room, on the phone and on the monitor.
- The meeting room is empty until a standup is called there ("Call it"); only the first day starts by itself. There is no Scan room button.
