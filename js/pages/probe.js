// A field note on screen: the code, one question, and what the answer teaches. Used in room close-ups and on Mars cards.
import { el, text } from '../ui.js';
import { icon } from '../icons.js';
import { PEOPLE } from '../story-data.js';
import { face } from './shared.js';
import { helper } from '../cheats.js';
import { TAG_NUDGE } from '../perfect-lines.js';
import { probeFor, probeState, answerProbe, PROBE_BOOST } from '../probes.js';

export function probeNode(key, onChange) {
  const p = probeFor(key);
  if (!p) return null;
  const wrongNote = text('p', 'pr-miss', ''); wrongNote.hidden = true;
  const st = probeState(key);
  return el('div', { className: `probe${st.right ? ' solved' : ''}` },
    el('div', { className: 'pr-eyebrow' }, p.who ? el('span', { className: 'pr-who' }, face(p.who, 'tiny'), ` ${PEOPLE[p.who][0]} asks`) : text('span', '', 'Field note'), text('em', '', p.tag)),
    el('pre', { className: 'pr-code' }, el('code', { textContent: p.code.join('\n') })),
    text('p', 'pr-ask', p.ask),
    el('div', { className: 'pr-opts' }, p.options.map((o, i) => el('button', { type: 'button', className: `pr-opt${st.right && i === p.right ? ' right' : ''}`, disabled: st.right,
      onclick: ev => {
        const ok = answerProbe(key, i);
        if (!ok) { const b = ev.currentTarget; b.classList.add('wrong'); b.disabled = true; wrongNote.hidden = false; wrongNote.replaceChildren(icon('spark', 13), el('strong', { textContent: ` ${p.who ? PEOPLE[p.who][0] : 'Perfect AI'}: ` }), p.nudge ?? TAG_NUDGE[p.tag] ?? 'Not quite. Trace it one line at a time, with the exact values.'); return; }
        onChange?.();
      } }, o))),
    !st.right && helper('Use the answer ▸', () => { answerProbe(key, p.right); onChange?.(); }),
    st.right && p.thanks && el('p', { className: 'pr-thanks' }, el('strong', { textContent: `${PEOPLE[p.who][0]}: ` }), p.thanks),
    st.right && el('p', { className: 'pr-why' }, el('strong', { textContent: 'Why: ' }), p.why, el('span', { className: 'pr-pay', textContent: ` Rover charge limit +${PROBE_BOOST}%.` })),
    wrongNote);
}
