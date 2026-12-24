<div align="center">

<img src="img/mars-wide.jpg" alt="Mars at dawn. A lone figure in a space suit watches the last ship leave the station behind." width="100%">

# The Last Crew on Mars

**Yesterday you were the intern. This morning you’re running a station on Mars.**

**First-shift prototype** · [Game design](docs/DIRECTION.md) · [Roadmap](docs/ROADMAP.md) · [Script guide](docs/SCRIPT-REWRITE.md)

</div>

The station runs itself. The people don’t.

Wick has a new badge for you. Okafor still wants coffee. Jo wants bolt cutters, and Marcus has locked the bread. Hear what each of them is protecting before you decide whose name goes on the order.

## Play the first shift

Pick a badge, meet Wick and enter Codebase. Follow Okafor to the kitchen. Hear Jo and Marcus, decide what to do about breakfast and look for the owner of the missing slice. Follow the observation at the bottom of the room or explore on your own. You can play all five scenes indoors.

**Click a person** to hear them. Use the numbered replies to decide. **Ask Perfect AI** reveals a private quote. You choose whether to repeat it. Inspect the notes left in the rooms again when a star appears.

**P** opens Perfect AI, **M** opens the map, **E** follows the current lead and **Escape** closes panels. The arrow keys move between rooms. Progress saves locally.

For an optional variation, speak to Pim after breakfast while he’s still in the kitchen. Ride with him, sign the repair log, then hear both sides at his locker.

[Play the game](https://anthonymjimenez.github.io/which-code-is-better/) · [Audition the score and room transitions](https://anthonymjimenez.github.io/which-code-is-better/sound/)

## The score

The original intro plays once at the badge. Code Room follows Okafor into Codebase, Break Room connects the kitchen and lounge, and Meeting Room plays during Sana and Wick’s disagreement. Crew quarters and Power leave space for the people. The [listening bench](sound/index.html) lets you check the three loops, speech and phone levels with the same mixer the game uses.

## The crew

<table>
<tr>
<td align="center" width="14%"><img src="img/crew-okafor.jpg" width="72"><br><b>Okafor</b><br><sub>Commander</sub></td>
<td align="center" width="14%"><img src="img/crew-marcus.jpg" width="72"><br><b>Marcus</b><br><sub>Engineering</sub></td>
<td align="center" width="14%"><img src="img/crew-jo.jpg" width="72"><br><b>Jo</b><br><sub>Kitchen &amp; supplies</sub></td>
<td align="center" width="14%"><img src="img/crew-sana.jpg" width="72"><br><b>Sana</b><br><sub>Medical</sub></td>
<td align="center" width="14%"><img src="img/crew-hab.jpg" width="72"><br><b>HAB</b><br><sub>Station system</sub></td>
<td align="center" width="14%"><img src="img/crew-wick.jpg" width="72"><br><b>Wick</b><br><sub>Lives in the walls</sub></td>
<td align="center" width="14%"><img src="img/crew-pim.jpg" width="72"><br><b>Pim</b><br><sub>Maintenance</sub></td>
</tr>
</table>

**Perfect AI** is a scripted character who takes a generous view of other people’s privacy.

## Run it yourself

It is plain ES modules. There is no build step and nothing to install.

```bash
python3 -m http.server 8771 --bind 127.0.0.1
```

Then open <http://127.0.0.1:8771>. Any static file server works. Add `?speed=30` to make time run faster.

```bash
node tools/stamp.mjs && node --test
```

`stamp.mjs` fingerprints the scripts and stylesheet into `index.html` so browsers never serve a stale file. Progress uses a separate `wcib.companions.1` browser save. Use Perfect AI → Settings → Start over to clear this prototype’s run.

## Under the hood

- **No framework, no bundler.** One small `el()` helper builds the DOM.
- **The Stage.** Rooms and crew render in real time with [three.js](https://threejs.org/) (vendored in `js/vendor/`). Anything that cannot run it falls back to pre-rendered pictures and sprites.
- **Rendered art.** The Mars map, rooms and crew are built in [Blender](https://www.blender.org/) from scripts in `render/`.
- **The script is separate.** Most dialogue lives in five files including `js/conflicts-data.js`, `js/crew.js`, `js/arrival-data.js`, `js/mars-data.js`, `js/rooms-data.js`.
- **Saves store decisions.** Trust, room details and crew locations are all worked out from what you chose and the clock.

See the [direction](docs/DIRECTION.md), [roadmap](docs/ROADMAP.md), [how to rewrite a scene](docs/SCRIPT-REWRITE.md).

## Credits

Written, designed and built by **Anthony Jimenez**, with Claude as a pair programmer along the way.

## License

The game software and documentation are available under the [MIT License](LICENSE).
The separately authored music in `audio/` is excluded. Third-party components retain their own notices, including [Three.js](js/vendor/three.LICENSE).
