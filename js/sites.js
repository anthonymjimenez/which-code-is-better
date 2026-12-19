// The places on Mars you can get out at. Each has a picture (img/rooms/<slug>.jpg, from render/sites.py), things to press,
// and things to take. Pressing one plays an effect from js/live.js; `fx` is [effect, line, options], `take` is [icon, name].
export const SITES = {
  881: { slug: 'site-lander', amb: '210,170,130', name: 'Inside Ares-0', blurb: 'The first cockpit. Cold, dusty, and not quite asleep.', spots: {
    console: { name: 'The dead console', text: 'Three lights, all patient. When you touch it, one of them thinks about it, and then thinks better of it.', fx: ['zap', 'A light flickers. Then gives up.'], anim: { type: 'screen', lines: ['ARES-0  FLIGHT COMPUTER', 'power ........ 3%', 'nav .......... LOST', 'crew aboard .. 1 (not on manifest)', '> mind the gap_'] } },
    scratch: { name: 'The scratched leg', text: 'MIND THE GAP. Underneath, smaller: “which gap”. Underneath that, in different handwriting: “this one”.', fx: ['dust'] },
    log: { name: 'The logbook', text: 'Sol 1: landed. Sol 2: still landed. Sol 3: the toaster is not in the manifest and I have decided not to mention it.', fx: ['dust', 'Pages, mostly dust.'] },
    seat: { name: 'The pilot seat', text: 'The seat has a dent in it, small and round. Something has been sitting here, and it has been sitting very recently.', fx: ['sparkle', 'Still warm?'] },
    toy: { name: 'A plastic astronaut', text: 'A toy astronaut, taped to the window. Its helmet has been coloured in with a purple marker.', fx: ['sparkle'], take: ['🪆', 'The plastic astronaut'] },
  } },
  882: { slug: 'site-cave', amb: '190,230,255', name: 'Inside the ice cave', blurb: 'Cold, quiet, and lit from inside the ice.', spots: {
    handprint: { name: 'The handprint', text: 'A hand, frozen into the ice. Six fingers. When you hold your own up to it, the cave hums a note you almost know.', fx: ['glow', 'It hums back.'], anim: { type: 'pulse', color: '150,225,255', size: 46 } },
    crystals: { name: 'The ice crystals', text: 'They ring if you tap them, each a different note. Together they almost make a tune. Marcus would call it resonance.', fx: ['notes', 'A chime, then another.'] },
    drip: { name: 'The slow drip', text: 'Water, one drop at a time, onto the same spot. It has worn a perfect cup into the floor. It has been doing this for a very long time.', fx: ['drip', 'Plink.'] },
    footprints: { name: 'Small footprints', text: 'Tiny three-toed prints lead into the cave and, very clearly, out again. Whoever it was came to say hello and then left.', fx: ['dust'] },
    lantern: { name: 'A cold lantern', text: 'A lantern still burning with no flame. Someone left it for the next person. It is exactly as warm as a kind word.', fx: ['sparkle'], take: ['🏮', 'The lantern'], anim: { type: 'pulse', color: '255,200,110', size: 30 } },
  } },
  883: { slug: 'site-dish', amb: '130,255,190', name: 'The dish control hut', blurb: 'A hut full of listening. The floor is humming.', spots: {
    waves: { name: 'The ground-wave screen', text: 'A green waveform, rising and falling in slow breaths. Somebody has taped on a label: “NOT A HEARTBEAT (probably)”.', fx: ['beep', 'Beep, beep, beep.'], anim: { type: 'scope' } },
    speaker: { name: 'The speaker', text: 'Press it and the hut fills with a low, kind hum. Under the hum is something that could be a voice, if you did not mind it being a very big one.', fx: ['notes', 'Hmmmmmm.'] },
    cot: { name: 'The camp cot', text: 'Made up, army corners, a single folded note on the pillow: “If I am not back, the ground is friendly.”', fx: ['dust'] },
    mug: { name: 'A cold mug', text: 'The coffee went cold years ago. It is still the right colour, which is not possible.', fx: ['steam'], take: ['☕', 'The cold mug'] },
    map: { name: 'The pinned map', text: 'A map of the plain with a red thread from here to the station. The thread ends at the toaster.', fx: ['sparkle'] },
  } },
  884: { slug: 'site-ship', amb: '200,160,255', name: 'Inside the very small ship', blurb: 'A cockpit built for someone who is mostly eyes.', spots: {
    toaster: { name: 'The toaster sticker', text: 'A sticker of a toaster on the dashboard. Under it, in purple crayon: “home”.', fx: ['pop', 'Ding?', { glyph: '🍞' }] },
    window: { name: 'The big window', text: 'You can see the station from here, and it looks like a very small, very warm light. The pilot has drawn a smiley next to it.', fx: ['glow', 'Home, from outside.'], anim: { type: 'pulse', color: '255,220,150', size: 38 } },
    seat: { name: 'The pilot seat', text: 'A seat for someone small, with a cushion made from a sock. The sock is Jo’s. She has been looking for it for weeks.', fx: ['hearts'] },
    fuzz: { name: 'A purple fuzz', text: 'A plush shape, bobbled and well loved. It has big white eyes and a stitched smile, and it looks a lot like Wick.', fx: ['hearts', 'Squeak.'], take: ['🟣', 'The purple fuzz'] },
    panel: { name: 'The control panel', text: 'Every button is labelled in the same careful capitals: GO, STOP, TOAST, MAYBE, WHY.', fx: ['beep', 'Beep. Beep. MAYBE.'], anim: { type: 'leds', n: 6 } },
  } },
  1883: { slug: 'site-shelter', amb: '255,210,150', name: 'Inside the storm shelter', blurb: 'Stocked for twelve. Built by someone who expected company.', spots: {
    shelves: { name: 'The shelves', text: 'Twelve tins of everything, each labelled in the same neat hand, each with a drawing of a different face. One of them is Biscuit.', fx: ['sparkle', 'Rattle.'] },
    note: { name: 'The note', text: '“For the ones who come after. The stove works. The lamp works. The door is kind. Be kind to the cat.”', fx: ['dust', 'Paper, soft with age.'], take: ['📝', 'The shelter note'] },
    stove: { name: 'The stove', text: 'It lights on the first try. Something simmers in the pot that was not there a moment ago. It smells like a kitchen you have not been in yet.', fx: ['steam', 'Warm.'] },
    bunk: { name: 'The bunks', text: 'Twelve, stacked, each with a blanket folded the same way. One has been slept in, and the blanket is still the shape of a cat.', fx: ['hearts', 'Purr.'] },
    lamp: { name: 'The lamp', text: 'It brightens a little when you step close, and dims a little when you leave, like a lamp that is trying to be polite.', fx: ['flicker', 'It brightens.'], anim: { type: 'pulse', color: '255,214,140', size: 52 } },
  } },
};
export const siteOf = id => SITES[id] || null;
