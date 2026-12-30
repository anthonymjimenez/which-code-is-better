# Script outline: A seat at breakfast

[Story bible](STORY-BIBLE.md) · [Workbook](WORKBOOK.csv) · [Three mornings](../FIRST-THREE-SOLS.md) · [Cast](../../creative/CAST.md)

This is the outline. The words are yours. It says what each scene is for, who wants what, and where it turns. It has no suggested dialogue on purpose.

## The story

**Premise.** The intern wakes up in charge of a Mars station, because everyone who could have replaced Priya is gone.

**What you think it's about.** Running a place.

**What it's about.** Learning to make someone welcome from the one person everybody blames.

**What's underneath.** The mission has been extended a second time, to 32 months, and for the second time key staff left just before it was announced. The crew have made Wick the reason. See the [story bible](STORY-BIBLE.md).

**In one sentence.** A little signal you can share with Wick at bedtime brings the night shift in for breakfast.

| | Sol 1 | Sol 2 | Sol 3 |
|---|---|---|---|
| You are | A guest | A neighbour | A familiar face |
| The gesture | Wick saves you a seat | You can hold the light for Sana | Wick calls her over and she stays |
| The feeling | Curiosity, then relief | Being useful to a tired friend | Recognition |
| The object | A breakfast photo | A borrowed flashlight | Two flashes across the kitchen |
| It turns when | The joke drops | Sana leaves with the cup | She sits down |
| What stays | Your wall | Pim has seen your room | The crew set the place without you |

**Two lines carry it.** Wick's admission on Sol 1 (`seat.aside.0` and `seat.aside.1`) and Sana's line on Sol 3 (`company.sit`). Write those two first. Everything else either makes room for the first or pays it off in the second.

**The voice in your pocket.** Perfect AI is mostly a gossip, playfully sinister at most. It is delighted by who sat with whom, and it is the only character who is never at the table.

## The people

| | Wants | Hides | Shows it by | Sol 1 to Sol 3 |
|---|---|---|---|---|
| **Wick** | To be remembered as the one who welcomed you | He is blamed for stranding everyone | Over-preparing | Welcomes you, then risks inviting Sana over |
| **Jo** | Everyone fed | She counts who is missing | Plates and cups | Blames Wick, then makes tea for him and Sana |
| **Sana** | To get the job done, then rest | She's carrying other people's share | Fixing the rover, being useful | Absent, then passing through, then seated |
| **Pim** | His name on his work | He doesn't think he counts as staff | Making things small | Shows you his world, then checks it against yours |
| **Okafor** | To hold the place together without Priya | He doubts you | Coffee, a late nod | Hands you the cup, then lets you be |
| **Marcus** | Things that don't wobble | He worries at night | Fixing, objecting | The table wobbles on Sol 1 and holds on Sol 3 |
| **HAB** | Someone to read what it files | | Counting | Can count the extra cup and miss what it means |
| **Perfect AI** | The gossip, first | | Delight, slightly too much | Starts on the rumours, ends on who sat where |

## Scene cards

Each card lists the job, the turn and what not to write. The ids are rows in the workbook.

### 1.1 Badge: B-07 (`wake.*`)
- **Job:** the promotion as a workplace joke, and a reason to walk through the orange door.
- **Wick wants:** to do this properly. He has rehearsed.
- **Turn:** company business becomes a personal promise: the seat.
- **Canon:** the replacement story is the official version, and false. Wick, who gets the blame, is the one reading it out.
- **Don't:** explain the station, the extension or Perfect AI. Don't let Wick wink at the lie.
- **Budget:** three lines from Wick, 14 words each.

### 1.2 Coffee: Codebase (`coffee.*`)
- **Job:** these people knew you before you had the title.
- **Okafor wants:** to treat you as the lead, and forgets for half a second.
- **Turn:** the order becomes a handoff. The cup does the acting.
- **Don't:** let him voice the doubt. It lives in his message to Sana.
- **Budget:** two lines.

### 1.3 Seat: Kitchen (`seat.*`)
- **Job:** relief. Nobody needs you to rule on anything.
- **In the room:** Jo suspects Wick broke the radio. Pim points out the timing.
- **Turn:** Wick's joke about his legs, a pause, then the truth.
- **Canon:** he is being shunned. He is the only one sitting, and you sit down beside him without knowing what that says.
- **Don't:** let Wick ask for sympathy, mention the blame, or let anyone answer him.
- **Budget:** banter under 10 words a line. The admission in two short lines.

### 1.4 Model: Crew quarters (`model.*`)
- **Job:** someone has already imagined you living here, and it gives you a reason to sleep.
- **Pim wants:** someone to look inside.
- **Turn:** a model of the station becomes a model of your room, and it's a gift.
- **Don't:** make him cute on purpose. He is serious about scale.
- **Budget:** three lines.

### 1.5 Goodnight · B-07 (`home.wick`, `home.signal`, `home.reply`)

After the model, offer a copy of the fridge picture. Pin it and the window offers a two-flash goodnight. Wick answers. Let the player go to bed whenever they like. The signal comes back in the kitchen even if they missed it here.

### 1.6 Rover bay · Sols 1 and 2 (`repair.*`, `beam.*`)
- **Job:** meet Sana as the person who works while others have theories. Optional.
- Sana lends you her flashlight. Left hub, middle, then right under the cab. The click in her teeth makes the last wheel personal. Each cue stays visible until the beam settles.
- Finishing all three earns the log entry and the keys. If you leave, Sana finishes by Sol 3.
- Keep each cue short enough to read while aiming. Direction first if the line runs long.
### First drive · Rover Zero and B-07

Pim needs a little blue glass for his windows. He points to the old rover. Let the player use the flashlight again without a second tutorial. The find can come home or travel to the next stop. Once home, the new piece goes on the sill or back into the bag. See [Fieldwork](../FIELDWORK.md).

On the next morning, use `field.visit` if the glass is on display. Gifting it changes the model on Pim’s locker. A second piece can stay in the bunker. The crew case opens on Sol 2.

### 2.1 Visit: B-07 (`visit.*`)
- **Job:** the world noticed what you chose.
- **Four versions:** house up, house stored, only the photo, nothing. They are equally warm. Storing his gift is never wrong.
- **Turn:** he looks at the object before he speaks.
- **Budget:** one line each.

### 2.1b The notice: Codebase (`news.*`)
- **Job:** the whole underneath, on the main route. Extended, 32 months, the second time, and they knew.
- **Okafor wants:** everyone to be all right, and promises it before thinking.
- **Turn:** HAB reads out a receipt. It clears Wick completely, and nobody says so.
- **Don't:** let HAB judge, or let Okafor blame anyone.
- **Budget:** four lines.

### 2.2 Late cup: Kitchen (`lateCup.*`)
- **Job:** plant who's missing, without asking you to do anything about it.
- **Already staged:** Jo lifts the cold cup, warms it at the kettle, sets it back steaming and steps away. Sana comes through, takes it and goes.
- **Canon:** she has been up fixing the rover while others had opinions about it.
- **Turn:** they miss each other by a minute, and nobody is unkind to her.
- **Canon:** the proof is an hour old, and Jo blames Wick anyway, then looks after Sana. Both are true of her.
- **Don't:** let Wick argue with the evidence.
- **Budget:** four short lines.

### 3.0 Okafor stops promising: Codebase (`honest.*`)
- **Job:** the rover works, thirty was made up, and one promise is real.
- **Turn:** "look after them" includes Wick, out loud, from the boss.
- **Don't:** make it an apology or a speech.
- **Budget:** three lines.

### 3.1 Two flashes · Kitchen (`place.*`)
- Jo spots Sana passing. Wick tries to get her attention. The player can simply watch.
- The two taps answer the first night. The cue belongs to Wick.
- Use `place.blink` if the player signalled from B-07, otherwise `place.saved` explains the old custom.
- Keep the light separate from the flashlight repair. Neither earlier action gates breakfast.
- Give Jo and Wick one line each.

### 3.2 Company: Kitchen (`company.*`)
- **Job:** the payoff.
- **Canon:** the most reliable person on the station sits beside the scapegoat, with Jo watching. She knows exactly what she's doing, or she's too tired to care. Decide which before writing the line.

![The frame the line lands on](frames/company.jpg)

- Sana stops at the signal. Use `company.beam` if she and the player checked all three wheels, otherwise `company.pause`. She sits. Wick steadies the table. The cup lands.
- She wants to see the sunrise. Wick knows which way to lean.
- Let Jo offer to move the kettle. The practical favour is her way of joining them.
- No apology speech. Nobody needs the extension explained again.
- **Budget:** one line that matters, three at most around it.

### 3.3 Habit: Kitchen, any later visit (`company.said`, `company.read`, `company.summary`)
- **Job:** it outlives you.
- **Already staged:** the card and cup are set, even in an empty room.
- **Turn:** it's the crew's idea now.
- **The last word:** Sana's private message, and Perfect AI's nearly right reading of it. This is the only epilogue, and it's optional.

## The four questions, answered

The director answered on 2026-12-26. The exact words and what they change are in the [story bible](STORY-BIBLE.md), along with what is still open.

1. **Why did nobody come to Wick's first day?** He's the scapegoat for the crew being stranded.
2. **Why doesn't Sana sit with people?** She has been fixing the rover. Overworked, helpful, reliable.
3. **What is Perfect AI?** Mostly a gossip. Playfully sinister, even when the rest gets darker.
4. **When's the ship?** 32 months from Sol 2, when the notice is read. It's the second extension.

Okafor means well and promises too much. Sana finishes as soon as you help her or by Sol 3 if you leave the repair to her.

## How we write it

The game now has a complete placeholder script that tells this story. [How to rewrite it](HOW-TO-REWRITE.md) takes a spreadsheet and nothing else.

1. **You:** read [the read-through](READ-THROUGH.md) once, top to bottom.
2. **You:** write `company.sit` and `seat.aside.0` first, then the rest of pass 1.
3. **You:** save and reload the game. Your lines are in.
4. **Together:** send me any scene for an edit. I mark problems and don't replace your line unless you ask.

Treat the placeholders as drafts until you have rewritten or adopted them.

## After the three sols (a proposal, not canon)

For a publisher conversation. Each repeats the same shape: you receive a gesture, then you give it.

| Episode | You receive | You give | Reuses |
|---|---|---|---|
| A seat at breakfast (built) | Wick’s seat | The window signal | Kitchen, B-07, Rover bay |
| Doubles | Jo and Marcus let you keep score | You give up your paddle so they play each other | Break room, the rally |
| Night shift | Sana leaves a moon under your door | You take a shift so she can sleep | Medical, the chore chart |
| His name on it | Pim repairs things unasked | You sign the log in his name | Rover Zero |
| Bring this back for me | Priya's rocket | Someone is leaving. You decide what they carry | B-07, Ship |
