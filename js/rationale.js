// Rationale exercises: question order and scoring, derived from their own attempts.
export const FLAWS = {
  false: ['False claim', 'The reason itself rests on something untrue about the code or the language.'],
  beside: ['Beside the point', 'True, but not the reason this version is better.'],
  vague: ['Too vague', 'Gives nothing the author could check or act on.'],
  backwards: ['Wrong verdict', 'Argues for the weaker snippet.'],
  overstated: ['Overstated', 'The right reason, then a consequence or scope blown up beyond what really happens.'],
};
export const STAGES = { rc: 'compare', rj: 'judge' };
export const isRationale = a => a.kind === 'rc' || a.kind === 'rj';

export const choiceIsRight = (item, stage, choice) =>
  stage === 'compare' ? item.options[Number(choice)]?.flaw === null : choice === (item.flaw ?? 'sound');

// First and latest answer per question for one stage.
export function stageStats(attempts, stage) {
  const first = new Map(), latest = new Map();
  for (const a of [...attempts].sort((x, y) => x.at - y.at)) {
    if (STAGES[a.kind] !== stage) continue;
    if (!first.has(a.evalId)) first.set(a.evalId, a);
    latest.set(a.evalId, a);
  }
  return { first, latest, right: [...first.values()].filter(a => a.correct).length };
}

// Per flaw, on first tries: how often it was named when judging, and chosen when comparing.
export function flawStats(data, attempts) {
  const out = Object.fromEntries(Object.keys(FLAWS).map(k => [k, { seen: 0, caught: 0, fellFor: 0 }]));
  const judged = stageStats(attempts, 'judge').first, compared = stageStats(attempts, 'compare').first;
  for (const item of data.judge) {
    const a = judged.get(item.eval);
    if (a && item.flaw) { out[item.flaw].seen++; if (a.correct) out[item.flaw].caught++; }
  }
  for (const item of data.compare) {
    const flaw = item.options[Number(compared.get(item.eval)?.choice)]?.flaw;
    if (flaw) out[flaw].fellFor++;
  }
  return out;
}

// Missed questions first, then new ones, then the rest.
export function rationaleRound(items, attempts, stage, size = 10, rand = Math.random) {
  const { latest } = stageStats(attempts, stage);
  const mix = list => list.map(x => [rand(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1].eval);
  const missed = items.filter(i => latest.get(i.eval)?.correct === false);
  const fresh = items.filter(i => !latest.has(i.eval));
  const rest = items.filter(i => latest.get(i.eval)?.correct);
  return [...mix(missed), ...mix(fresh), ...mix(rest)].slice(0, size);
}
