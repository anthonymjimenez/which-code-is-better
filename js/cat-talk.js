// Biscuit does not talk. You tap what to do, she answers in what a cat does, and it adds up: the more you earn her, the warmer she gets, until she
// settles down in front of you. Pure: `catAct(choice, ctx, mem)` returns { line, hearts, purr, settle }; mem keeps her bond with you (this visit).
const pick = (mem, key, list) => { const n = mem.used[key] = (mem.used[key] || 0) + 1; return list[(n - 1) % list.length]; };
export const catMem = () => ({ bond: 0, used: {}, asked: new Set() });

export function catOpen(ctx, mem) {
  const other = ctx.others[0];
  if (mem.bond >= 3) return '*She is already looking at you. She has been waiting.*';
  if (other) return `*Biscuit looks at you, then very deliberately at ${other.name}, then back. You have been picked.*`;
  return ctx.storm ? '*She is pressed against the wall, ears flat, offended by the weather.*' : '*She regards you with one eye. The other is, technically, still asleep.*';
}

const OPTIONS = [['pet her', 1], ['scratch behind her ears', 1], ['offer a crumb', 1], ['say her name', 1], ['look her in the eye', 0], ['ask if she is a good cat', 0], ['pick her up', 0]];
export function catChips(mem) {
  const left = OPTIONS.filter(([q]) => !mem.asked.has(q)); const pool = left.length >= 3 ? left : OPTIONS;
  if (left.length < 3) mem.asked.clear();
  return pool.slice(0, 3).map(([q]) => q);
}

export function catAct(q, ctx, mem) {
  mem.asked.add(q);
  const warm = mem.bond;
  const up = () => { mem.bond++; };
  if (q === 'pet her') { up(); return { hearts: true, purr: warm >= 1, settle: mem.bond >= 3, line: warm < 1 ? '*A cautious sniff. Then her head pushes into your hand, once, as if by accident.*' : warm < 3 ? '*She leans her whole weight on you. The purr starts somewhere low and builds.*' : '*She melts. The purr is now structural.*' }; }
  if (q === 'scratch behind her ears') { up(); return { hearts: true, purr: true, settle: mem.bond >= 3, line: pick(mem, 'ears', ['*Her eyes close. Her chin lifts to show you exactly where.*', '*One ear flicks, then tilts into your fingers. This is a good spot, and she lets you know by being very still.*']) }; }
  if (q === 'offer a crumb') { up(); return { hearts: true, purr: false, settle: false, line: pick(mem, 'crumb', ['*She inspects the crumb as if it might be evidence, then accepts it with great dignity.*', '*She eats it. She looks at your hand for another. There is not another. She forgives you slowly.*']) }; }
  if (q === 'say her name') { up(); return { hearts: false, purr: false, settle: false, line: warm < 2 ? '*Her ears turn towards you. She does not, technically, respond. But she heard.*' : '*“Mrrp.” A short one. It means yes, and also, further.*' }; }
  if (q === 'look her in the eye') return { hearts: false, purr: false, settle: false, line: warm < 2 ? '*She stares back. Neither of you blinks. You lose.*' : '*A slow, slow blink. You have been approved.*' };
  if (q === 'ask if she is a good cat') return { hearts: warm >= 1, purr: false, settle: false, line: pick(mem, 'good', ['*She looks at you as though the answer is obvious and the question is a little rude.*', '*Her tail curls once, like a full stop.*']) };
  if (q === 'pick her up') return { hearts: false, purr: false, settle: false, line: pick(mem, 'up', ['*She goes entirely liquid and is, somehow, no longer in your hands.*', '*A look. A look that will be remembered.*']) };
  return { hearts: false, purr: false, settle: false, line: '*Mrrp.*' };
}
