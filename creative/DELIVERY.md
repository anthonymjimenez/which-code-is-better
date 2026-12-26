# Sending work back

[Creative library](README.md) · [Catalog](catalog.csv) · [Pack notes](PACK.md)

Pick the nearest current example in the catalog. Keep a proposal in a separate folder and mirror the intended path beneath it. A preview and a few words about what should change are enough for an early idea. Implementation happens after review.

## Example · a new pass on Wick’s card

```text
wick-card/
  PACK.md
  img/
    prints/
      seat.webp
  previews/
    wall.png
  source/
    place-card.svg
```

Only the candidate follows the game’s exact path. The preview shows it next to an existing keepsake at wall size. Keep editable originals, larger exports and alternates separate. Copy the [pack notes](PACK.md) and send the folder as a zip. For a new item, suggest a short ID and a destination. For an existing one, preserve spelling and case, including `quietHour` and `cold-store`.

## Picture formats

Use the nearest file as the framing template. Export colour images for sRGB viewing. Check transparent edges over both dark and cream backgrounds. The catalog records pixel dimensions, colour mode and bytes for comparison.

| Family | Project path | Match |
| --- | --- | --- |
| Opening | `img/mars-wide.jpg` and `img/mars-tall.jpg` | 2560 × 1440 and 1290 × 2200, RGB. Compose each crop for its own screen. Keep the title and badge separate. |
| Room | `img/rooms/<room>.jpg` | 1600 × 900 RGB. Clear floor, same camera, no actors, controls or speech. See stage notes below. |
| Crew photo | `img/prints/<id>.webp` | 307 × 307 RGB. Check the eyes and the silhouette at a small phone size. |
| Standing and walking | `img/crew/<id>-idle.png` and `<id>-walk.png` | 360 × 450 RGBA. Slight view from above, full body, feet about 88% down. Match the pose pair at the same scale. |
| Player | `img/avatar/you1.png` through `you4.png` | 192 × 329 RGBA. Use singular `avatar`. Keep the feature mentioned in the badge messages. |
| Wall keepsake | `img/prints/<id>.webp` | Transparent 412 × 412. Keep the silhouette readable on the bunker wall. |
| Control | [Control sheet](controls.svg) | Supply a separate 24 × 24 SVG with the proposed symbol name. Live paths are inline. |
| Floor plan | `img/inside.jpg` | 2400 × 1350 RGB. Match room boxes and standing positions. |
| Surface | `img/world.jpg` | 6400 × 4000 RGB. Check positions against the [atlas](MARS.md). |
| Discovery | `img/prints/<number>.webp` | 378 × 250 RGB. The number matches a specific location. |
| Rover | `img/rover/r0.png` through `r7.png` | 307 × 307 RGBA, same centre, eight headings. |

## When the room moves

A still is useful for direction and for the flat fallback. The live room also uses a matched set under `img/rooms/<room>/stage/`. See [the kitchen layout](../img/rooms/kitchen/stage/stage.json), [proxy](../img/rooms/kitchen/stage/proxy.glb) and [one lighting pass](../img/rooms/kitchen/stage/pass-key.webp).

- Keep `stage.json`, `proxy.glb` and one `pass-<group>.webp` per listed light group together. Each group contributes light to the same frame. The proxy handles depth and shadows.
- Passes match the size in that room’s manifest. B-07 is 1280 × 720 for passes and 1600 × 900 for the still. Other room passes are 1600 × 900.
- Moving a chair, door or prop can also move a person’s mark or the spot a player taps. Flag it on a copy of the still. Supply the clean picture separately. For a concept, a marked preview is enough.
- For the production pass, the Blender sources are in `render/rooms.py`, `render/bunker.py` and `render/stagepass.py`. Packing uses `render/stage_pack.py`. Keep colour conversion and light grouping consistent across the set.

## When a character moves

Use [Wick’s GLB](../img/crew3/wick.glb) as an example. Each `img/crew3/<id>.glb` is a self-contained glTF 2.0 model with one skin. Match the existing skeleton, rest pose, vertex colours, eyes, brows, lids and facial targets on the mouth mesh (`open`, `oh`, `wide`, `smile`, `frown`, `blink`, `browUp`, `browDown`, `tilt`, `glanceL`, `glanceR`). In Blender the kit uses metres, faces −Y and has the character’s left at +X. Match the specific character’s size.

Keep the clip names exactly as shipped.

```text
carry_walk  idle  loaf  point  sip  sit  sit_sip  sit_startle
sit_talk  sit_type  sit_wave  startle  talk  walk  wave
```

For a design study, send front and three-quarter views alongside a current character. For a replacement, check the model seated and talking, then compare its silhouette with the idle sprite. Use the shipped GLBs directly. To rebuild from the original round-eight delivery, run `python3 render/field_cast.py /path/to/pack/img/crew3` with NumPy and the unmodified input rigs. After each model change, run `node render/pack_cast.mjs` to refresh the lossless downloads and `node --test` to check that they unpack byte for byte. The Blender scripts `render/crew_sprites.py` and `render/field_portraits.py` produce the flat poses and studio studies. The printed portraits come from a separate illustration pass.

Run `node render/prints.mjs` with cwebp installed to export the [sheets](plates/) to `img/prints/`. Artwork is inset slightly at each cut. The dialogue and phone share the mood mapping in `js/bubble.js`. Eight speaking or expressive characters have alternate prints. Quiet and tired lines share a downcast drawing. The live rigs also animate glances and blinks.

## Words and sound

For writing, copy the relevant rows from [dialogue](dialogue.csv), [messages](messages.csv) or [objects](objects.csv) into the pack. Preserve the header, IDs and any `{name}` marker. Add a note about when the player can hear it and what, if anything, should be different on a return visit. For recordings use the [cue and master notes](SOUND.md).

The creative sheets are snapshots. Replacing a row or adding an image to a proposal leaves the running game untouched.
