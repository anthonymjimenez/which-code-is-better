<div align="center">

<img src="img/mars-wide.jpg" alt="Mars at dawn. A lone figure in a space suit watches the last ship leave the station behind." width="100%">

# The Last Dev Team on Mars

**Yesterday you were the intern. This morning you’re running a station on Mars.**

[**▶ Play it in your browser**](https://anthonymjimenez.github.io/which-code-is-better/) &nbsp;·&nbsp; no install, no account

</div>

Wick from HR has a new badge for you. Jo wants bolt cutters. Marcus has locked the bread. You have until the morning briefing to find out why the station keeps ordering breakfast for someone who isn’t on the crew list.

Walk the station, hear people out and decide who gets your backing. Your new phone comes with Perfect AI, which reads everyone’s private messages and would love to tell you how you’re doing.

[Start the opening again](https://anthonymjimenez.github.io/which-code-is-better/#/arrival) for a rehearsal that leaves an existing shift intact.

---

## Classic campaign

[Play the original code-review game](https://anthonymjimenez.github.io/which-code-is-better/?classic=1). The guide below covers that campaign.

> **Sol 1 · 06:00 · −63 °C**
> Return ship departed. Aboard: every senior developer.
> Next transport: 26 months.
> Air, water and doors: still running on code.

The senior developers have gone home. The code that keeps the station alive has not. It still runs the oxygen, the pressure doors, the cold store and the coffee machine, and now every change to it lands on **your** desk.

You are the reviewer. Each change says what it is supposed to do. You decide whether it does.

Approve something broken and a piece of the station stops working. Then **Perfect AI**, the station's relentlessly confident assistant, explains exactly what went wrong. Afterwards. It is never early. It is always here.

## How it plays

Every job follows the same loop, and it is the loop of a real review:

| | |
|---|---|
| **1. Read** | A change arrives with a stated goal and a diff. What is it meant to do? |
| **2. Test** | Don't take the author's word for it. Give Perfect Testing an input and watch what actually comes out. Tests are rationed, so choose them. |
| **3. Decide** | Merge it, or send it back. Then tap the line that should have stopped you. |

A call that holds earns the crew's trust, and trust is your standing on the station. A call that doesn't fails somewhere you can walk to and look at.

Some jobs go further than approve or reject. In a **written review** you build the case step by step: the verdict, the line, an input that breaks it, what it should have given, and the fix. It is the closest thing here to doing the job for real.

### What you will actually get better at

The code is plain JavaScript, and the mistakes are the ones that ship in real projects:

```js
const n = person.portions || 1;   // portions: 0 means "none"... but 0 is falsy
```

`||` treats `0`, `""` and `false` as missing. `??` only treats `null` and `undefined` that way. Marcus's breakfast order feeds a fasting crewmate a full plate because of one character. You find it by choosing the input that breaks it, not by squinting at the diff.

Along the way: the empty case nobody tried, zero and `""` mistaken for "missing", list methods that hand back something other than you assumed, code that quietly changes the thing it was given, copies that still share state, and `parseInt` used as a `map` callback. Perfect AI keeps a tally of which ones keep catching you, and says so. Each one is something a reviewer can learn to *spot*.

## A station you can walk around

<table>
<tr>
<td width="50%"><img src="img/rooms/kitchen.jpg" alt="The galley, with crew at work."></td>
<td width="50%"><img src="img/readme/map.jpg" alt="The station and the rover tracks leading out into the dust."></td>
</tr>
<tr>
<td><b>The station.</b> Rooms are live 3D scenes with real lighting and a crew that walks, works and reacts. Click anything. Scan the room for what you missed. Not everything is marked.</td>
<td><b>All of Mars.</b> One map holds the station and everything out in the dust. Places stay fogged until the rover finds them.</td>
</tr>
</table>

- **Everything is code.** Every door, camera and pump on the station is controlled by a few lines you can read, break and fix. The *Station controls* console lets you type the fix yourself.
- **The rover.** Outside the rover you can see that something is out there, and nothing more. Get in, pick a destination, and it drives itself while you read the radio. Your charge limit grows with the tickets you have decided well and the questions you have answered right.
- **Field notes.** Wherever the rover stops, a small question about a few lines of code is waiting: what does this print? Answer right and it goes further next time.
- **Secrets.** There are more than sixty hidden things across the rooms, the roadside and the far places. Some of them are crew who would rather not be found.

## The crew

<table>
<tr>
<td align="center" width="12%"><img src="img/crew-okafor.jpg" width="72"><br><b>Okafor</b><br><sub>Commander</sub></td>
<td align="center" width="12%"><img src="img/crew-marcus.jpg" width="72"><br><b>Marcus</b><br><sub>Hardware engineer</sub></td>
<td align="center" width="12%"><img src="img/crew-jo.jpg" width="72"><br><b>Jo</b><br><sub>Junior developer</sub></td>
<td align="center" width="12%"><img src="img/crew-priya.jpg" width="72"><br><b>Priya</b><br><sub>Former lead, on the ship home</sub></td>
<td align="center" width="12%"><img src="img/crew-hab.jpg" width="72"><br><b>HAB</b><br><sub>Station system</sub></td>
<td align="center" width="12%"><img src="img/crew-wick.jpg" width="72"><br><b>Wick</b><br><sub>Lives in the walls</sub></td>
</tr>
</table>

They talk. A lot. **All hands** is the loud channel where things need you; **#galley** and **#code-corner** are where the crew are people, and sometimes post a snippet and dare you to say what it prints; **#spotted** is a photo feed of what you have found; **#off-shift** is how they react to your calls once you are out of earshot. You can message any of them, and yourself.

And there is **Perfect AI**: a scripted assistant with a straight face, a flair for the retrospective, and opinions about where you have been and how you have been slipping. It is a part of the game, not a live model, and it knows it.

## Run it yourself

It is plain ES modules and a hash router. There is no build step and no dependencies to install.

```bash
python3 -m http.server 8770 --bind 127.0.0.1
```

Then open <http://127.0.0.1:8770>. Any static file server works.

```bash
node tools/stamp.mjs && node --test
```

`stamp.mjs` fingerprints the scripts and stylesheet into `index.html` so browsers never serve a stale file; the tests fail if you forget to run it. Progress lives in your browser's `localStorage` (`wcib.*`) and syncs to Supabase if you sign in. To see the opening again, use a private window or **Start over** on the profile page.

## Under the hood

- **No framework, no bundler.** Pages are functions in `js/pages/`, routed by `PAGES` in `js/app.js`. One small `el()` helper builds the DOM.
- **The Stage.** Rooms and crew render in real time with [three.js](https://threejs.org/) (vendored in `js/vendor/`, hash-checked by a test). Anything that cannot run it, such as no WebGL2, reduced motion, or sustained slow frames, falls back to pre-rendered pictures and sprites, so the game always plays.
- **Rendered art.** The Mars map, the rooms, the props and the crew are built in [Blender](https://www.blender.org/) from scripts in `render/`, so the whole look is reproducible from source. The map is a 6400×4000 render with a fog-of-war canvas over it.
- **Code you can trust.** Every snippet whose answer the game claims is checked against what JavaScript really does, in the test suite. A game about spotting wrong code should not contain any.
- **Accessible by default.** Keyboard navigation, focus rings, `prefers-reduced-motion` respected throughout, and sound off the moment you say so.
- **Built for desktop browsers**, 11 inches and up.

```
index.html        entry point, fingerprinted by tools/stamp.mjs
js/               game logic: story, tickets, crew, comms, map, rover
js/pages/         one file per screen
js/stage/         real-time rooms and crew (three.js)
data/             the review content: mistakes, evaluations, lessons
render/           Blender scripts that make every picture
img/              rendered art
test/             node --test suite
```

## Credits

Written, designed and built by **Anthony Jimenez**, with Claude as a pair programmer along the way.

If you play it and something breaks, or a line of code in it is wrong, **that is the best possible bug report**. Open an issue.

## License

The game software and documentation are available under the [MIT License](LICENSE).
The separately authored music in `audio/` is excluded. Third-party components retain their own notices, including [Three.js](js/vendor/three.LICENSE).
