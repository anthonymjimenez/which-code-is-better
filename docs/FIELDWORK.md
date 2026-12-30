# A morning outside

A small station should feel different after every trip. The first test is whether a player wants to go out again after they see what Pim did with the glass.

## One trip

1. Follow Wick to breakfast and look in Pim’s locker. The miniature has a very small problem. It needs windows.
2. Meet Sana at the rover. Leave the flashlight steady over each hub. Completing the check gets you the keys immediately. You can leave and come back. Sana finishes by Sol 3 on her own.
3. Take Pim to Rover Zero. He marks the route. Move the light over the glint in the landscape and hold it there for a second. Touch, drag or use the arrow keys. Enter centres the beam. Leaving the site without a sample costs nothing.
4. Bring the glass back or keep exploring. Stops clear the fog and the journal records finds. Each site yields one piece per sol. Only sleeping refreshes the sites.
5. At B-07, set one find on the sill. The model and the picture still have their own spots on the board. Open the journal at the sill or in Keepsakes. From there you can head straight to the bay on a later morning.
6. From Sol 2, give a piece of blue glass to Pim or keep it. If you give it to him, visit the model on his locker. His note to Wick appears in Perfect AI. The miniature, shelf and repair log all have different outcomes.
7. Put a piece in the crew case on the rover bay wall. The journal remembers each discovery after you part with it. A donation takes one piece and each kind can go in the case once. Collect another for your window.

## Where to look

| Find | Sites |
| --- | --- |
| Blue glass | Rover Zero, turbine |
| Honey stone | Balancing rock, lighthouse |
| Sun coil | Listening dish, lander |
| Spiral fossil | Dig site, lake |
| Frost star | Ice cave, storm shelter |
| Stone rose | Arch, green patch |
| Key No. 4 | Ruined observatory, small ship |
| Blink stone | Black slab |

## Building on it

- [Field rules](../js/fieldwork.js) hold the site list, daily limit, shelf, gifts and case. The journal is optional in older saves. A player who already drove keeps the rover.
- [Search and journal](../js/pages/fieldwork.js) share the [eight illustrations](../img/finds/). Each scene uses the existing print for that landmark. Keep the glint clear of the torch and the main subject.
- [Words](script/WORKBOOK.csv) live under `field.*`, `guide.*`, `find.*`, `notes.*` and `trace.glass*`. Keep a clue about where each missing piece can be found.
- [The automated route](../tools/playthrough.py) with `--guided` follows the first outing, the gift, a second find, a donation and the kitchen return. Test leaving the search without a find separately.

## What to learn

Watch a second trip without suggesting one. Does the player pick a destination for a reason? Are they curious enough to return to the locker? Would they rather keep the glass, find another or give it to somebody? The next iteration should test a different way of finding something at one existing site before expanding the map.
