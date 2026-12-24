# Writing the first shift

Start with [the five scenes](../js/conflicts-data.js). They run in file order. The words can change while the keys stay put.

| To change | Edit |
| --- | --- |
| Wick, the badge, Okafor and ordinary greetings | [arrival-data.js](../js/arrival-data.js) |
| Arguments, outcomes, the person who hangs back and the object left in a room | [conflicts-data.js](../js/conflicts-data.js) |
| Alternate lines that depend on a past decision, including the kitchen ending | [shift-lines.js](../js/shift-lines.js) |
| Private reactions and trust changes | [reactions.js](../js/reactions.js) |
| First impressions, priorities and Pim’s trip | [crew.js](../js/crew.js) |

## One scene

- Give each person one opening line. The player might interrupt, so each hearing should still make sense on its own.
- Give Perfect AI a short initial observation, a private quote and one cost it can spot after both people speak. The player can ignore the quote.
- A resolution has a short button, two replies and an AI reaction. The witness can be someone who had no vote. Give them one sentence.
- The stamp fits on a prop. The echo describes what somebody did later. Use a physical detail a player could find by coming back.
- Write one callback in the next room. For instance, moving the party into the kitchen changes Jo’s first line at the socket. Rejoin the existing scene immediately.

## Keep saves working

Keep scene IDs, actor IDs and resolution keys. A hearing uses `locker:hear:pim` and a decision uses `locker:both`. Reactions use the same keys. Leave historical entries intact. Names, room IDs, prop IDs, requirements and keys are game data.

Run `node tools/stamp.mjs && node --test` after edits. The dialogue check counts the base argument, AI introduction, intercept, both hearings, choice labels and immediate replies across alternatives. It keeps that core under 100 words per scene. Witness lines, variants and later discoveries get a separate read aloud.
