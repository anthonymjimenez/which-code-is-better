# Rewrite the words, keep the morning

[Beat sheet](beats.csv) · [Three mornings](FIRST-THREE-SOLS.md) · [Current script samples](../creative/dialogue.csv) · [Sound cues](../creative/sound-cues.csv)

**The [workbook](script/WORKBOOK.csv) is live.** Edit `YOUR_LINE`, keep the row ID and save as UTF-8 CSV. Reload to hear the change. A blank uses the placeholder. Use `(silent)` for an optional aside. Read the [guide](script/HOW-TO-REWRITE.md) and [scene outline](script/OUTLINE.md) before a full pass.

The [beat sheet](beats.csv) records actions and outcomes. The older creative dialogue sheets are reference takes. Save keys such as `tiny` remain stable across rewrites.

## A first exercise

Try `seat` three times. The player sits voluntarily. A stool makes contact. Wick lets the joke drop for a moment. The place card belongs to the player. Leave room before Pim speaks. Now change the writing.

| Take | Wick, after the stool settles | What to watch |
| --- | --- | --- |
| No dialogue | Wick stretches one numb leg. Looks at the other chair. | Can you tell how long he waited? |
| Comic | “I’ve got feeling back in my left foot. Big morning.” | Does the movement land before the joke? |
| A little further from home | “First week here, I ate standing up. Didn’t know which seats were taken.” | Can a new player hear the kindness without knowing any history? |

Keep one take. Never stack all three. If an animation can replace the line, let it. On the last morning the player gets to answer Wick by moving a chair.

## A later writing pass

1. Play to the action first. Write in the speaker’s voice and keep the reply’s intent, the person present and the exit intact. Use `{name}` where supported. Give the player enough context to leave and return.
2. Change the surface joke, then separately try a little homesickness. One optional inscription or an old habit is plenty. Nobody needs to explain the title, announce a disaster or promise an answer about the next ship.
3. Give a private message a recipient who would care. Perfect AI may draw a ridiculous conclusion. It cannot know which gift was displayed unless the visitor actually saw it.
4. Read at two speeds. The game voices follow the letters. Test short and long names, wrapping on a narrow phone, a skipped line and a quiet aside. Leave the next action understandable when muted.
5. Give the sound director the beat ID and a note if a line got longer, the pause moved or the speaker changed. Keep the door tap, stool and cup attached to physical actions through every take.

## Writing Perfect AI

Search the workbook for `guide.`. Each aside should point to something the player can notice. Perfect AI reads the crew’s messages and sometimes gets the reason wrong. Try the missing cup on the second morning, then read `guide.update` after Sana sits down. The intercepted messages come from the crew files, so edit each message once at its source. Keep `guide.do.` labels short and literal. They’re also the player’s directions when the aside is folded.

## Writing a room

Start with something visible. The coffee pot has a mark on it. Its owner can tell you who used to stay up late. Each line should still make sense if the player walks away before the second one.

- Edit `object.` for the first look, `find.` for the bunker and `look.` for return visits and crew remarks. Start with `object.office.coffee` and `look.coffee.okafor`.
- A crew member can speak once per visit to the game if present. A new inspection or leaving the room clears the remark. Try it without the speaker, too.
- The timing, conditions and illustration coordinates live in [inspection.js](../js/inspection.js). The [object sheet](../img/prints/objects.webp) uses transparent margins. Check both the picture and text on a narrow screen.

## Rehearsal

Run `node tools/script.mjs` to check for missing IDs and refresh the [read-through](script/READ-THROUGH.md). Run `node --test` to check the scenes and their speakers. After editing JavaScript or CSS, run `node tools/stamp.mjs` before testing.

For a browser rehearsal with Playwright and Chrome installed, run the local server in the README, then use `python3 tools/playthrough.py http://127.0.0.1:8771/ chrome --out /tmp/three-sols`. Add `--guided` to take Perfect AI’s suggestions through all three mornings, or `--detour` to skip the model and miss the late cup. Use `--script path/to/copy.csv` to audition an alternate script without replacing the original.

The timing and actions live in `js/pages/game.js`, `js/story.js` and `js/stage/breakfast.js`. Check the room, next action, trust and later visit after a rewrite. Try leaving and reloading mid-gesture.

## Writing a detail across rooms

Search the [workbook](script/WORKBOOK.csv) for `trace.`. Read `trace.print.pair`, `trace.print.tea`, `trace.print.saved`, `trace.print.together` and `trace.home.copy` in sequence. Then skip the tea. Both versions should make sense. Keep the speaker’s words out of the object description when the speaker can walk away.

The [room connections](../js/threads.js) choose the lines. Each `.reply` belongs to someone nearby, and `.a` and `.b` are overheard together. The one remote voice is `trace.broadcast`, delivered over the station speakers. Keep the six-week interval consistent between the speaker text and `trace.interval` on the glass in Meeting.

For Pim, check each of `house`, `window`, `sun` and `door` across the original visit, `trace.visit`, `trace.model` and `trace.rejects`. His memory is of the room when you opened the door. He can remember a house you have since put away.
