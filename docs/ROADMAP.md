# Roadmap · The Last Crew on Mars

[Direction](DIRECTION.md) · [First three sols](FIRST-THREE-SOLS.md) · [Beat sheet](beats.csv) · [Writing](SCRIPT-REWRITE.md) · [Listening session](../creative/SOUND-WORKFLOW.md)

## Phase 1 · Plan the return

The original prototype put keepsakes on the wall automatically. Our question for [the first three mornings](FIRST-THREE-SOLS.md) was whether choosing what goes up could change the feeling of seeing someone the next day.

## Phase 2 · One night, one visitor

**Implemented through Pim’s first visit.** Try pinning his house, then try storing it on a fresh run. He checks the wall or the real window. If you skipped the locker, he can notice Wick’s card or measure the door. A note to Wick keeps the observation in Perfect AI. There’s no additional authored day after this yet.

| Step | Smallest change | What we learn and how to check it |
| --- | --- | --- |
| 2a · My wall | Keep the model’s “See it at home” shortcut and extend it to the place card. For new finds, let the player pin or store the item there. Reuse the current board. | Separate ownership from display. Pin, remove, leave, reload. The chosen arrangement survives. Earlier saves retain their exact walls. |
| 2b · One night | Add a voluntary sleep action at home. Wake in B-07 with the wall in view and the door available. | Save a small state transition. Reload twice, change the system date or speed up a shift. Only pressing sleep advances a sol. |
| 2c · A visitor | One tap answers Pim. Show him at the door. Stage two looks, one toward a displayed house and one toward the real window. Allow a neutral greeting without the house. | Branch on the board at the moment of answering. Try it muted, with the copy replaced and with the wall empty. Someone watching should see what caught his eye. |
| 2d · Listen together | Pim uses a light synthesized catch and tap. Compare with Wick’s knock in the [listening exercise](../creative/SOUND-WORKFLOW.md). A director’s take can replace it later. | Learn to line up a cue with contact and stop it on exit. Keep the existing sound if the change adds little. |

**Stop here and watch someone play.** Can they tell that Pim is visiting their particular room? Did they have a reason to go home? If getting home was confusing, fix the gift and route. If they got home and shrugged, make Pim’s attention more specific. More objects won’t answer either question.

## Phase 3 · One shared habit

1. Give Jo a late cup and Sana a passing moment in the kitchen. Add the card-specific visit only if players regularly bring it home first.
2. Reuse the breakfast staging to let the player save a seat. Stage Sana sitting down. Make the next kitchen visit show the crew setting out the card. Keep the player’s wall untouched.
3. Let an existing private conversation reflect one observation. Play again with the phone closed. If the scene needs the explanation, move that information into the room.
4. Try the interruptions in [the detour table](FIRST-THREE-SOLS.md#if-they-go-the-other-way). Put the cup on the table even if you cut the extra walk cycles. Keep the **visible return** if anything else has to go.

**Ready to move on** when a new player recognises the echo of Wick, acts without being assigned a task and points to a lasting change in the kitchen. A player who declines should still have a pleasant morning.

## Open question · Pastimes

Do people enjoy spending time in the rooms without needing an activity? Watch where they linger. Minigames are speculative. Leave the number, type and need for them open.

## Later · Expand only what players use

- If people rearrange the board, try one movable object or one furnishing before designing a room editor.
- If they seek someone out, give that person one more habit and a specific response to the player. Add days by varying existing routines.
- If they ask about Earth, use the [rewrite pass](SCRIPT-REWRITE.md) to add distance, history and a little sadness in the margins. Keep the actions and timing intact.
- If people enjoy wandering off, invest in room life and companion reactions. Keep new regions, restoration projects and rover progression out of the critical path.

## Implementation notes for later

Start with ordinary data and a few functions. No new quest engine, content pipeline or separate time service.

| Existing source | Boundary to preserve |
| --- | --- |
| `js/mornings.js`, `js/pages/home.js`, `js/pages/game.js` | Keep the seven existing IDs. Separate remembering a find from the automatic display in `discover`. A stored item is still owned. Repeated pickups must never re-pin it. |
| `js/sim.js`, `js/clock.js` | Keep ambient shifts and story days independent. Prefer a saved sol number starting at 1. After 3, repeat the ordinary routine. Advance once on confirmed sleep, never on elapsed time. Save that change and waking at home together. |
| `js/sim.js`, `js/trust.js` | Preserve the resident flag, original breakfast, companion, wall, impressions, older outcomes and known memory keys. Default missing fields on load. Validate new data and round-trip a pre-change save before shipping. |
| `js/pages/game.js`, `js/stage/crew-stage.js`, `js/stage/bunker.js` | Let one room own a guest at a time. Give the scene priority over incidental chatter. Restore the shift when the visitor leaves. Provide a visible still and accessible action in the fallback renderer. |
| `js/bubble.js`, `js/sfx.js`, `js/opening-audio.js` | Attach sound to actions. Cancel voice, pending taps and callbacks on room change. Preserve mute and the quieter mix for an aside. |
| `js/perfect-ai.js`, `js/shift-lines.js` | Read completed observations. Private copy can change without affecting timing, navigation or a save. |

Keep only the history you use. For the visit, remember the sol of the last offer and what Pim actually saw, initially unset. For breakfast, reuse the existing first sit and add **ordinary → place saved → shared**. A pending place survives departure. Derive the later setting from shared. A late cup needs no permanent history unless the script references it. Use the existing first-experience trust rules. Do not convert old conflicts into new daily tasks.

## The same playtest after each step

Watch the first five minutes in silence. Then let the player continue at their pace. Avoid mentioning the wall, Pim’s visit or the stool. Try a fresh save, a returning save and one run with the sound off. Use a narrow touch screen and keyboard as well as a mouse. Change one thing between sessions.

| Write down what happened | Ask afterward |
| --- | --- |
| First destination chosen without help, first pause and first wrong turn | “What did you think you could do here?” |
| Whether they went home and what they chose to keep in sight | “What were you expecting when you woke up?” |
| What they noticed about Pim, and whether they checked the kitchen again | “What’s different because you were here?” |
| Where they stopped of their own accord | “If you had another minute, where would you go?” |

Keep one quote and one observed action. If the two disagree, replay the action before revising the script. Log whether the problem was finding the action, understanding its result or wanting to repeat it. Those need different fixes.
