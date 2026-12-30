<div align="center">

<img src="img/mars-wide.jpg" alt="Mars at dawn. A lone figure in a space suit watches the last ship leave the station behind." width="100%">

# The Last Crew on Mars

**Yesterday you were the intern. This morning you’re running a station on Mars.**

**[Creative library](creative/README.md)** · [Game design](docs/DIRECTION.md) · [First three sols](docs/FIRST-THREE-SOLS.md) · [Roadmap](docs/ROADMAP.md) · [Script guide](docs/SCRIPT-REWRITE.md)

</div>

Wick got most of “INTERN” off your badge. Okafor cleared your morning. There’s a place saved for you at breakfast.

**Take a friend outside.** Help Sana check the wheels and you can leave on the first morning. Shine the flashlight on a glint in the landscape. Take a find home, give Pim a piece of blue glass or contribute to the crew case. See [the first expedition](docs/FIELDWORK.md) for controls and all eight discoveries.

## Spend a morning on the station

Choose your badge, meet Wick and head through the orange door. Take your coffee to the kitchen, go for a walk with Pim or explore on your own. The crew have plans of their own. Listen to a whole exchange or drift away halfway through.

Tap an object for a quick illustrated look. Keep walking to move on, or linger to hear what someone nearby has to say. Watch the fridge after you sit with Wick. Take a look at the radio log in the rover bay, then visit the meeting room after the news from Earth.

Click a person to talk. At Pim’s locker, choose **Look inside**, then **To the rover bay**. After a trip, open the Field journal by your window or in Keepsakes. You can pin the miniature and the breakfast picture separately.

Choose **Sleep** in B-07 when you’re ready. Your wall will be there in the morning. You can rearrange it before you answer the door. Missed the visit? Sleep again whenever you like. A sol only passes when you choose to sleep.

Perfect AI has one suggestion at a time. Tap the suggestion or press **E** out on the station to follow it. Minimize it with **−** to wander. The phone and map pick up the thread when you’re ready.

**P** opens Perfect AI, **M** opens the map, **H** takes you home and **Escape** closes a panel. The arrow keys move between rooms. Progress saves in this browser.

If you hear a rattle in Power, inspect the meter. You can call Jo and Marcus over or leave them to it. Every room and every keepsake is available without settling a dispute.

[Play the game](https://anthonymjimenez.github.io/which-code-is-better/) · [Audition the score and room transitions](https://anthonymjimenez.github.io/which-code-is-better/sound/)

## The score

The original intro plays once at the badge. Code Room follows Okafor into Codebase, Break Room connects the kitchen and lounge, and Meeting Room accompanies Wick’s attempt to keep a surprise quiet. Ship carries the pulse from the rover bay out onto the surface. Crew quarters and Power leave space for the people. The [listening bench](sound/index.html) lets you check the four loops, speech and phone levels with the same mixer the game uses.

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
- **The crew.** Rigged models live in `img/crew3/`. Run `node render/pack_cast.mjs` after changing a GLB. Browsers can fall back to the full file.
- **Printed art.** [Portraits, souvenirs and destinations](creative/README.md#art-direction) share five sheets. Run `node render/prints.mjs` with cwebp installed after changing one. See [Delivery](creative/DELIVERY.md) for the rig and print workflows.
- **Writing.** Edit `YOUR_LINE` in the [live workbook](docs/script/WORKBOOK.csv) and reload. Run `node tools/script.mjs` to check the lines and refresh the [read-through](docs/script/READ-THROUGH.md). The [outline](docs/script/OUTLINE.md) explains the intent of each scene.
- **Saves store memories.** Shared time, finds and an optional disagreement can change trust. A separate list keeps track of your wall.

See the [direction](docs/DIRECTION.md), [roadmap](docs/ROADMAP.md), [how to rewrite a scene](docs/SCRIPT-REWRITE.md).

## Credits

A game by **Anthony Jimenez**.

## License

The game software and documentation are available under the [MIT License](LICENSE).
The separately authored music in `audio/` is excluded. Third-party components retain their own notices, including [Three.js](js/vendor/three.LICENSE) and the [typefaces](fonts/).
