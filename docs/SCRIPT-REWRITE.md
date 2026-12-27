# Rewrite the words, keep the morning

[Beat sheet](beats.csv) · [Three mornings](FIRST-THREE-SOLS.md) · [Current script samples](../creative/dialogue.csv) · [Sound cues](../creative/sound-cues.csv)

Use the editable sheet as a rehearsal copy. One row describes a moment. The first columns hold its identity, situation, action, outcome and an alternative if interrupted. Edit the last three columns freely. Keep alternate takes in separate copies of the sheet. Only approved copy moves into the game later.

**Today these CSVs are references. They are never loaded by the game.** The sheet IDs describe encounters, not new save keys. For example, `model` refers to a scene that awards the existing `tiny` memory. Keep `tiny` even if you rename the house.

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

## Where the current words live

| Material | Live source |
| --- | --- |
| Wick’s wake-up and badge | `js/arrival-data.js` · preserve the reply destinations |
| Coffee, sitting with Wick, locker, companion actions, optional Power invitation | `js/pages/game.js` · some lines are embedded in action handlers |
| Room conversations, memories, direct messages, wall labels and cues | `js/mornings.js` |
| Later greetings, impressions and companions | `js/shift-lines.js`, `js/crew.js` |
| Objects, bunker and outdoor copy | `js/rooms-data.js`, `js/pages/home.js`, `js/mars-data.js` |
| Optional dispute | `slot` in `js/conflicts-data.js` · preserve old resolution keys |
| Voice rhythm, mix and actions | `js/bubble.js`, `js/opening-audio.js`, `js/sfx.js` |

## Before a wholesale rewrite

As each scene gets touched in a future build, give its individual lines stable keys such as `seat.aside`. Move the words out of click handlers into a small data table. Keep the trigger, pose, pause, contact sound and save effects in the scene. The current ambient speaker in `js/pages/game.js` remembers literal words in `spoken`. Switch it to line IDs so two people can both say “Morning.” without silencing each other. Check any tests and `tools/playthrough.py` that locate actions by their captions. Preserve accessible names when adding stable selectors.

For each changed beat, try the original and a deliberately different take. The room, next available action, ownership, trust and later visit should match. Then test walking away and reloading. After a future code edit, run `node tools/stamp.mjs` and `node --test` from the game directory. Editing this sheet alone needs neither command.
