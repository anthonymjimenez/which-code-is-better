# The Last Crew on Mars · Creative library

[Cast](CAST.md) · [Station](ROOMS.md) · [Mars](MARS.md) · [Story](STORY.md) · [Sound](SOUND.md) · [Asset catalog](catalog.csv) · [Delivery](DELIVERY.md)

![The kitchen before breakfast](../img/rooms/kitchen.jpg)

**Look at the three plates, the two stools and the sign about washing your own mug.** You can tell someone was expecting company. That’s the feeling to keep when adding anything to Ares.

Yesterday you were the intern. Today you’re running Operations. The crew already knows you, the kitchen table wobbles and someone has gone to extraordinary lengths to save you a seat. Spend a morning getting to know the people you thought you knew.

[Play the current build](https://anthonymjimenez.github.io/which-code-is-better/) · [Read the design](../docs/DIRECTION.md) · [What’s playable and what’s planned](../docs/ROADMAP.md)

[Follow the first three mornings](../docs/FIRST-THREE-SOLS.md) · [Draft a scene](../docs/beats.csv) · [First sound session](SOUND-WORKFLOW.md)

## Find a reference

| Making | Start here | Match against |
| --- | --- | --- |
| A face, costume or pose | [Cast and voice](CAST.md) · [Colours](palette.csv) | [Wick’s photo](../img/prints/wick.webp), [silhouette](../img/crew/wick-idle.png) and [rig](../img/crew3/wick.glb) |
| A room or a prop | [17 interiors](ROOMS.md) | [Object text and placement](objects.csv) and the room’s full-size still |
| A souvenir | [Bunker wall](ROOMS.md#seven-things-to-take-home) | [Pim’s paper house](../img/prints/tiny.webp) and the [locker scene](STORY.md) |
| A place outside | [Surface atlas](MARS.md) | [World map](../img/world.jpg) and [Rover Zero](../img/prints/885.webp) |
| An exchange or a phone note | [Story and continuity](STORY.md) | [Dialogue](dialogue.csv) and [private messages](messages.csv) |
| A room cue or a character sound | [Sound direction](SOUND.md) | [Listening bench](https://anthonymjimenez.github.io/which-code-is-better/sound/) |
| A title image or control | [Wide opening](../img/mars-wide.jpg) and [tall opening](../img/mars-tall.jpg) | [Interface sheet](controls.svg) and palette below |

## Art direction

[Character sheet](plates/crew.png) · [Mars prints](plates/atlas.png) · [Objects and insignia](plates/objects.png) · [Launch art](keyart/)

The rooms feel like lit miniatures. Anything a crew member might print or keep has a second life on paper. Match the silhouettes across the two. Use the character sheet for faces and the room models for movement. The five launch images use the same portraits. Run `python3 render/launch.py` with Playwright and Chrome to refresh them.

<img src="../img/rooms/bunker.jpg" alt="B-07 and its orange door" width="49%"> <img src="../img/rooms/quarters.jpg" alt="Crew quarters and lockers" width="49%">

**Build a place someone has used.** Start with the practical shape. Round the corners, keep the material easy to read, then add the one thing its owner would insist on. A repaired handle tells us more about Marcus than a shelf of perfect tools. Keep the clutter in small clusters around a job. Leave floor space for short bodies, a clear line around their heads and room for speech.

**Keep the light soft.** Warm clay, enamel, brushed metal, pale plastic, paper and an occasional glossy highlight. Use contact shadows to give objects weight. Save hard reflections for a kettle, an eye or a porthole. Let a window or a pool of light draw the eye before adding another colour.

**Change scale with purpose.** Outside, a whole station can feel small. Inside, a stool, a knife and a few millimetres of table leg can hold a scene. Keep the front of the room open like a dollhouse. Give a returning player something familiar to spot.

<img src="../img/mars-wide.jpg" alt="Landscape composition of the opening" width="73%"> <img src="../img/mars-tall.jpg" alt="Portrait composition of the opening" width="24%">

### Labels, paper and controls

| Paper | Night | Fire | Amber | Ink | Jade |
| --- | --- | --- | --- | --- | --- |
| `#fff5de` | `#292033` | `#bc3d27` | `#ffce77` | `#432d39` | `#11675e` |

The badge, field unit and notes belong to the same station. Use **Fraunces** for headlines and speech, **Archivo Expanded** for name tabs, **Inter** for reading and **JetBrains Mono** for little institutional labels. Keep instructions and speech out of scenery. A short label that belongs to a physical object, like “BUTTER?”, can stay.

![Map and control symbols, labeled by name](controls.svg)

Use **Caveat** for marginal notes. Reserve **Yellowtail** for advertising. Font licenses are in [fonts](../fonts/).

Controls use a 24-unit grid, rounded ends and a 1.8-unit stroke tinted by the interface. The [keepsake studies](plates/objects.png) show the paper, stitching and small signs of wear to match. The sheet above reproduces the paths in `js/icons.js` for drawing reference.

## Using this library

The [catalog](catalog.csv) lists files under `img/`, `audio/`, `fonts/`, `creative/plates/` and `creative/keyart/` plus the three placement sheets in `render/`. Paths start at the project root. Filter **use** first, then **family** or **subject**.

- **current** covers the opening, room stills, portraits, stand-ins, maps, keepsakes and score.
- **stage** covers the live lighting, geometry and actors. A room’s passes belong together.
- **layout** gives object positions from the art pipeline.
- **reference** includes alternate poses, supporting models, earlier profile art, close-ups and scenes from the code-review game. Use these for context. The current cast and room guides take precedence.

The game reads its existing files directly. When an asset or scene lands, update its catalog entry, related reference rows and preview links together. See [Delivery](DELIVERY.md) for how to send a proposed change separately.

[License](../LICENSE) · The original recordings in `audio/` are separately authored and excluded from the software license.
