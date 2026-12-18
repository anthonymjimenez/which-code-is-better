// First visit. You are not reading about the station, you are in it: HAB boots, Priya's note is on the
// screen, and your badge is waiting to be signed.
import { el, text } from '../ui.js';
import { begin, face, myName, saveName } from './shared.js';
import { stationName, saveStationName } from './sidebar.js';

const BOOT = [
  ['05:52', 'Return ship departed. Aboard: every senior developer.'],
  ['05:52', 'Next transport: 26 months.'],
  ['05:53', 'Systems running on code: air, water, doors, toaster.'],
  ['05:58', 'Changes waiting for a senior reviewer: many.'],
  ['05:59', 'Senior reviewers on Mars: 0. Promoting whoever is awake.', 'warn'],
];

export function arrive(onAccept) {
  const name = el('input', { value: myName(), maxLength: 24, id: 'arrive-name', required: true, placeholder: 'Sign your name', autocomplete: 'nickname' });
  const station = el('input', { value: stationName(), maxLength: 32, id: 'arrive-station' });
  const badge = el('form', { className: 'badge-card', onsubmit: e => {
    e.preventDefault();
    if (badge.classList.contains('cleared') || !name.value.trim()) return;
    saveName(name.value);
    saveStationName(station.value);
    badge.classList.add('cleared');
    const enter = () => { begin(); onAccept(); };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) enter(); else setTimeout(enter, 1100);
  } },
    el('div', { className: 'badge-top' }, text('strong', '', 'STAFF CREDENTIALS'), text('span', '', 'Mars surface · single issue')),
    el('div', { className: 'badge-photo' }, face('you'), text('span', 'stamp', 'CLEARED')),
    el('label', { for: 'arrive-name' }, 'Name', name),
    el('dl', {}, el('dt', { textContent: 'Role' }), el('dd', { textContent: 'Senior Reviewer (acting)' }),
      el('dt', { textContent: 'Authority' }), el('dd', { textContent: 'Only you can approve a change' })),
    el('label', { for: 'arrive-station' }, 'Station', station),
    el('button', { type: 'submit', className: 'primary', textContent: 'Accept credentials' }),
    el('div', { className: 'barcode', 'aria-hidden': 'true' }));

  return el('div', { className: 'cold arrive' },
    el('div', { className: 'arrive-sky', 'aria-hidden': 'true' }),
    el('div', { className: 'arrive-story' },
      text('p', 'eyebrow', 'The last dev team on Mars'),
      el('h1', { textContent: 'You’re the senior now.' }),
      el('div', { className: 'term' },
        el('div', { className: 'term-bar' }, face('hab'), text('span', '', 'HAB · station kernel')),
        el('ol', {}, BOOT.map(([at, line, tone = ''], i) => el('li', { className: tone, style: `--i:${i}` }, text('time', '', at), text('span', '', line))))),
      el('figure', { className: 'note' }, face('priya'),
        el('div', {}, el('figcaption', { textContent: 'Priya, former lead · sent from the ship' }),
          el('blockquote', { textContent: 'Sorry about the timing. Read what they give you, ask what input breaks it, and don’t ship what you can’t explain. If it all goes wrong, you can restore the last checkpoint. I did. Twice.' })))),
    el('div', { className: 'arrive-badge' }, el('div', { className: 'lanyard', 'aria-hidden': 'true' }), badge,
      el('p', { className: 'arrive-back' }, 'Badged in before? ', el('a', { href: '#/login', textContent: 'Log in' }))));
}
