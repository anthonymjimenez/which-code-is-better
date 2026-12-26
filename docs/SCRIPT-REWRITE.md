# The Last Crew on Mars · Writing a morning

Start with one person doing something specific. A second person can misunderstand it. Give the player time to overhear the joke, and keep walking possible.

| Moment | Source |
| --- | --- |
| Wick and the bunker | `js/arrival-data.js` |
| Coffee, breakfast, Pim and the optional invitation in Power | `js/pages/game.js` |
| Overheard exchanges, personal messages, keepsake names and sound cues | `js/mornings.js` |
| Replies on a later visit | `js/shift-lines.js` |
| First impressions and companions | `js/crew.js` |
| Object descriptions | `js/rooms-data.js` |
| Optional Power dispute | The `slot` entry in `js/conflicts-data.js` |

Room exchanges list the speaker, line, optional mood and optional physical sound. A quiet line gets extra space. Keep it short enough to read over the speaker. The other conflicts and their reactions are preserved for old saves. Their keys are part of the save format.

Run `node tools/stamp.mjs` and `node --test` from the game directory after editing. Play once with sound, then again muted. The story should make sense either way.
