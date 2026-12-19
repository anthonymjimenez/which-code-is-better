// Runs what the player typed into a station control. Each control has a small test bench: the typed piece is dropped into the real line of
// code and the result is checked against what the goal asks for. Pure, so the tests can run every answer in Node. Loops are capped so a
// mistyped condition cannot hang the page.
const SAFE = /^[\w\s<>=!&|?%+\-*/.()[\]'"`,:{}$]*$/;
const fn = (args, body) => new Function(...args, `"use strict"; return (${body});`);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// Each bench gets the typed text and returns { ok, saw } (what the code did, in words) or throws.
const BENCH = {
  821: t => { const f = fn(['hour'], `hour ${t} 20`), got = [19, 20, 21].map(h => !!f(h)); return { ok: same(got, [false, true, true]), saw: `hour 19 → ${got[0] ? 'dims' : 'bright'}, 20 → ${got[1] ? 'dims' : 'bright'}, 21 → ${got[2] ? 'dims' : 'bright'}` }; },
  822: t => { const f = fn(['i', 'tanks'], `i ${t} tanks.length`), tanks = [0, 1, 2, 3], pumped = []; let n = 0;
    for (let i = 0; f(i, tanks) && n < 12; i++, n++) pumped.push(i); return { ok: same(pumped, [0, 1, 2, 3]), saw: `pumped tanks ${pumped.join(', ') || 'none'}${n >= 12 ? ' … and it would not stop' : ''}` }; },
  823: t => { const f = fn(['sealed', 'oxygen'], `sealed ${t} oxygen > 50`), rows = [[true, 80], [true, 10], [false, 80], [false, 10]], got = rows.map(r => !!f(...r)); return { ok: same(got, [true, false, false, false]), saw: `door opens for: ${rows.filter((r, i) => got[i]).map(r => `${r[0] ? 'sealed' : 'unsealed'} + ${r[1]}%`).join('; ') || 'nobody'}` }; },
  824: t => { const f = fn(['loads'], `loads.reduce((sum, w) => sum + w, ${t})`), a = f([3, 5, 2]), b = f([]); return { ok: a === 10 && b === 0, saw: `loads [3,5,2] → ${JSON.stringify(a)}; no loads → ${JSON.stringify(b)}` }; },
  825: t => { const crates = ['salt', 'filters', 'rope'], v = fn(['crates'], `crates[${t}]`)(crates); return { ok: v === 'rope', saw: `the scanner reads ${JSON.stringify(v) ?? 'undefined'}` }; },
  826: t => { const f = fn(['quote'], `quote.price ${t} 10`), a = f({ price: 0 }), b = f({}); return { ok: a === 0 && b === 10, saw: `free sample → ${a}; no price → ${b}` }; },
  827: t => { const f = fn(['heading'], `(heading + 45) ${t} 360`), a = f(350), b = f(0); return { ok: a === 35 && b === 45, saw: `350 turned 45 → ${a}; 0 turned 45 → ${b}` }; },
  828: t => { if (!/^[A-Za-z_]\w*$/.test(t)) throw new Error('that is not a method name'); const places = [{ id: 1 }, { id: 2 }], m = places[t]; if (typeof m !== 'function') throw new Error(`places.${t} is not a function`);
    const a = m.call(places, p => p.id === 2), b = m.call(places, p => p.id === 9); return { ok: a === places[1] && b === undefined && !Array.isArray(a), saw: `id 2 → ${JSON.stringify(a) ?? 'undefined'}; id 9 → ${JSON.stringify(b) ?? 'undefined'}` }; },
  1821: t => { const defaults = { door: 'shut', speed: 1 }, changes = { speed: 3 }, f = fn(['defaults', 'changes'], `Object.assign(${t}, defaults, changes)`), r = f(defaults, changes);
    return { ok: defaults.speed === 1 && r.speed === 3 && r !== defaults, saw: `hatch speed ${r?.speed}; the defaults now say speed ${defaults.speed}` }; },
  1822: t => { const f = new Function(`"use strict"; return function close(list = ${t}) { list.push('shutter'); return list; };`)(), a = f(), b = f();
    return { ok: a.length === 1 && b.length === 1 && a !== b, saw: `first call: ${a.length} shutter; second call: ${b.length}` }; },
};

export function runControl(c, typed) {
  const t = String(typed ?? '').trim();
  if (!t) return { ok: false, saw: '', note: 'The gap is empty. Type what belongs there.' };
  // only words the control itself uses may appear, and no strings but the empty one: what is typed is the player's own code, but it should stay in the gap
  const words = new Set(`${c.code.join(' ')} ${c.options.join(' ')} null undefined true false Object length at last assign`.match(/[A-Za-z_]\w*/g));
  const bare = t.replace(/(['"])\1/g, '');
  if (t.length > 60 || !SAFE.test(t) || /['"`]/.test(bare) && !c.options.includes(t) || (bare.match(/[A-Za-z_]\w*/g) || []).some(w => !words.has(w))) return { ok: false, saw: '', note: 'That is not something this line can take. A short piece of code only.' };
  try { const r = BENCH[c.id](t); return r.ok ? { ...r, note: t !== c.answer && c.wrong[t] ? `It passes, and it works here. ${c.wrong[t]} The intended answer is ${c.answer}.` : c.good } : { ...r, note: c.wrong[t] ?? 'It runs, but it does not do what the goal asks. Look at what it did above.' }; }
  catch (e) { return { ok: false, saw: '', note: c.wrong[t] ?? `The line does not run: ${String(e.message).replace(/^.*?: /, '')}.` }; }
}
