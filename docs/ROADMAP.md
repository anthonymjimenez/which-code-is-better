# Roadmap · The Last Crew on Mars

[Direction](DIRECTION.md) · [First three sols](FIRST-THREE-SOLS.md) · [Beat sheet](beats.csv) · [Writing](SCRIPT-REWRITE.md) · [Listening session](../creative/SOUND-WORKFLOW.md)

## Current build · A reason to go outside

[Fieldwork](FIELDWORK.md) is playable across the three mornings. First check whether players go out again of their own accord. The next experiment is one different search at a single landmark. Keep new story chapters and extra systems on hold until we learn from the second trip.

The sections below record the station work behind this loop. See [the earlier playtest](PLAYTEST.md).

## Phase 1 · Plan the return

The original prototype put keepsakes on the wall automatically. Our question for [the first three mornings](FIRST-THREE-SOLS.md) was whether choosing what goes up could change the feeling of seeing someone the next day.

## Phase 2 · One night, one visitor

**Implemented through Pim’s first visit.** Try pinning his house, then try storing it on a fresh run. He checks the wall or the real window. If you skipped the locker, he can notice Wick’s photo or measure the door. A note to Wick keeps the observation in Perfect AI.

| Step | Smallest change | What we learn and how to check it |
| --- | --- | --- |
| 2a · My wall | Keep the model’s “See it at home” shortcut and extend it to the breakfast picture. For new finds, let the player pin or store the item there. Reuse the current board. | Separate ownership from display. Pin, remove, leave, reload. The chosen arrangement survives. Earlier saves retain their exact walls. |
| 2b · One night | Add a voluntary sleep action at home. Wake in B-07 with the wall in view and the door available. | Save a small state transition. Reload twice, change the system date or speed up a shift. Only pressing sleep advances a sol. |
| 2c · A visitor | One tap answers Pim. Show him at the door. Stage two looks, one toward a displayed house and one toward the real window. Allow a neutral greeting without the house. | Branch on the board at the moment of answering. Try it muted, with the copy replaced and with the wall empty. Someone watching should see what caught his eye. |
| 2d · Listen together | Pim uses a light synthesized catch and tap. Compare with Wick’s knock in the [listening exercise](../creative/SOUND-WORKFLOW.md). A director’s take can replace it later. | Learn to line up a cue with contact and stop it on exit. Keep the existing sound if the change adds little. |

**Playtest the visit.** Can they tell that Pim is visiting their particular room? Did they have a reason to go home? If getting home was confusing, fix the gift and route. If they got home and shrugged, make Pim’s attention more specific. More objects won’t answer either question.

## Phase 3 · One shared habit

**Implemented through the next visit to the kitchen.** The [script outline](script/OUTLINE.md) covers the second extension, the receipt, Sana’s repair and the way Jo treats Wick.

- Check the ordinary route with the phone closed. Notice who leaves with their cup, who sits later and what the crew set out on their own.
- Skip the locker, sleep early or leave while Wick calls Sana. The invitation survives leaving. The extension and follow-up still land on different mornings.
- Check Sana’s message in Perfect AI after breakfast. Ask what changed before opening the phone.

**Ready to move on** when a new player recognises the echo of Wick, acts without being assigned a task and points to a lasting change in the kitchen. A player who declines should still have a pleasant morning.

## Perfect AI · Three mornings of guidance

**Playable.** One lead follows the player between the room, phone and map. Close the card to wander. The repair invitation opens the map with Sana’s room selected. A player who already knows the way can use the room exits or press E. In Codebase, walk in halfway through Okafor and HAB talking. The first time you come back after Sana joins breakfast, watch Jo while Wick talks.

## Phase B · Pim’s family album (proposal)

**Try one walk after breakfast.** The question is whether someone will choose to spend another five minutes with Pim once the guide has finished its job. Use the existing Ship room, album, model and companion invitation. The family ship docked here belongs to Pim’s family. Wick’s own little ship is out on Mars.

1. **A reason to find him.** After the crew have set the place themselves, let Pim mention that he needs help with a family picture the next time you meet him. He has drawn the station in miniature. He’s trying to work out how to fit himself in it. Keep it possible to walk away and come back.
2. **One quiet room.** Walk together to Ship. Perfect AI offers to wait outside. Keep the map, settings and exit usable. The guide and private commentary go quiet inside. Opening the album alone still reveals the pencilled badge. With Pim beside you, you learn he drew it himself and that the label on the work he does still says Priya.
3. **One change to notice.** At the next visit to Crew quarters, a small handwritten “Pim” sits beside Priya’s name. Leave both names legible. Give the player time to spot it before any remark. On the next pass through the phone, let Perfect AI report an inventory correction. It never quotes the conversation in the ship.

**Keep the useful parts of B.** A companion changes what you can understand. The assistant can be accurate about a record and completely miss the person. The gap matters most when the player discovers it. Preserve the 32 months remaining, the second extension and the fact that Wick never caused the fault. Keep HAB 2000 and the 26-month equipment label in reserve for a later writing pass.
**Hold the rest.** Keep the family album optional. Later trips already work independently of the kitchen storyline. Watch how often players pick their own route after finding the glass.

## Open question · Pastimes

Do people enjoy spending time in the rooms without needing an activity? Watch where they linger. Try the flashlight once without explaining it. Ask which wheel had the crack and how they knew. Other minigames are speculative. Leave the number, type and need for them open.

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

The home scene remembers the photo offer and the window reply. Only the third steady beam earns the existing `torch` memory. For compatibility, `place: saved` means Wick started calling Sana. Resume at that signal on return. The shared breakfast still leads to the habitual setting.

## The same playtest after each step

Watch the first five minutes in silence. Then let the player continue at their pace. Avoid mentioning the wall, Pim’s visit or the window light. Try a fresh save, a returning save and one run with the sound off. Use a narrow touch screen and keyboard as well as a mouse. Change one thing between sessions.

| Write down what happened | Ask afterward |
| --- | --- |
| First destination chosen without help, first pause and first wrong turn | “What did you think you could do here?” |
| Whether they went home and what they chose to keep in sight | “What were you expecting when you woke up?” |
| What they noticed about Pim, and whether they checked the kitchen again | “What’s different because you were here?” |
| Where they stopped of their own accord | “If you had another minute, where would you go?” |

Keep one quote and one observed action. If the two disagree, replay the action before revising the script. Log whether the problem was finding the action, understanding its result or wanting to repeat it. Those need different fixes.
