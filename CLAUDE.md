# The Last Dev Team on Mars

A browser game that teaches code review. Plain ES modules, hash routes (`PAGES` in `js/app.js`), no build
step. Live at https://anthonymjimenez.github.io/which-code-is-better/ from GitHub Pages: merging to `main`
publishes. Publish only when the owner asks, each time.

## Working on it

```bash
python3 -m http.server 8770 --bind 127.0.0.1
```

```bash
node tools/stamp.mjs && node --test
```

- Run `tools/stamp.mjs` after changing any script, `config.js` or `styles.css`. It fingerprints them in
  `index.html`; a test fails if you forget.
- Progress lives in `localStorage` (`wcib.*`) and syncs to Supabase when signed in. To see the opening
  again use a private window, or "Start over…" on the profile page (erases everything, account too).
- Art is rendered with Blender: `blender -b -P render/<file>.py`. `render/mars.py` makes the opening's wide
  and tall pictures (about 10 minutes; `--scale 40 --samples 32 --out <folder>` for a draft).

## Traps

- `styles.css` styles the bare `header` element as the sidebar, and hides it on the opening. Use a `div`.
- `.ai` is the Perfect AI page layout; the opening (`js/pages/arrive.js`, `.cold.boot`) reuses it.

## Publishing

The folder the owner works in may not be a git checkout. If so, clone the repository elsewhere and copy the
files over with `rsync -a`, excluding `.git`, `design`, `ACT2-NOTES.md`, `.claude`, `__pycache__`,
`.DS_Store` and `_seed.json`. `rsync` does not delete, so `git rm` anything removed. Then branch, pull
request, merge, and check the live site.

`design/` and `ACT2-NOTES.md` are story spoilers: never publish them. `ACT2-NOTES.md` also lists what is
still open.

## Known gaps

- `config.js` mentions `SETUP.md` and `supabase/schema.sql`; neither is in the repository.
- Start over has not been tried while signed in.
