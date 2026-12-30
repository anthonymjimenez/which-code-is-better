# How to rewrite the game

Every word in the game comes from one file: **`docs/script/WORKBOOK.csv`**. You never open code.

1. Open `WORKBOOK.csv` in Excel, Numbers, Google Sheets or LibreOffice.
2. Type in the **`YOUR_LINE`** column.
3. Save as CSV (choose "CSV UTF-8" if it's offered).
4. Reload the game.

## The three rules

| In YOUR_LINE | The game says |
|---|---|
| Your words | Your words |
| Nothing | The placeholder |
| `(silent)` | Nothing. The person still acts, and the scene still moves on |

- **Don't edit the `id` column or delete rows.** Everything else is safe, including sorting.
- **Keep anything in curly brackets**, like `{name}` for the player's name.
- **The speaker is fixed by the staging.** To give a line to someone else, ask me, because the animation moves with it.

## What to write, in what order

Filter the `pass` column.

| Pass | What |
|---|---|
| **1** | The story: every line on the main route. Finish this and the game is yours |
| 2 | The people: greetings, private messages, first impressions, clues |
| 3 | The world: objects, companions, Mars |
| 4 | The one optional dispute, in Power |
| 5 | Buttons, names of people and rooms, menus. Only if you want to |

`direction` says what the line is for. `canon` says what from your story it carries. `max_words` is advice, and nothing breaks if you go over.

## Write both versions of the morning

- On the first night, the photo, window action and reply use `home.wick`, `home.signal` and `home.reply`.
- Keep the directions in `beam.rear`, `beam.middle` and `beam.front` clear. Sana needs to guide someone looking at the wheels. The order is left, middle, right.
- On the third morning, Wick calls Sana over. Write `place.blink` for a player who used the window light, `place.saved` for everyone else. The old ID still works with earlier saves.
- Sana uses `company.beam` after all three wheels or `company.pause` otherwise. Both paths lead to `company.sit`. Leave space for her to choose the company herself.

## To see it in the game

In the project folder:

```bash
python3 -m http.server 8771 --bind 127.0.0.1
```

Open http://127.0.0.1:8771. To replay from the start: Perfect AI, Settings, Start over.

## Optional

```bash
node tools/script.mjs
```

Says how many lines are yours, notes long ones and lost brackets, and refreshes [READ-THROUGH.md](READ-THROUGH.md), the script as a readable page.

When the game is published this file is public, with its directions and spoilers, like the rest of `docs/`.
