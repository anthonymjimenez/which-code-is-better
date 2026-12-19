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
- **Pick up here:** `design/NEXT-STEPS.md` lists everything still open (layering the other rooms, crew v2, smaller items) with commands. Crew v2 prototype: `render/crew2.py`, preview at `design/crew-proto/preview.html`.
