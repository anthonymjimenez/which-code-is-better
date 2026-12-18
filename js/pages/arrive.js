// First visit: you are issued credentials, and learn just enough of the story to start.
import { el, text, button } from '../ui.js';
import { begin, face } from './shared.js';
import { stationName, saveStationName } from './sidebar.js';

const BRIEF = [
  ['Where', 'A station on Mars, where everything runs on code: air, water, doors, the toaster.'],
  ['What happened', 'The senior developers left on the return ship. The next one is 26 months away. You were promoted overnight.'],
  ['Your job', 'Review the crew’s code before it ships. Tickets land on your desk, people message you, and you decide what goes in.'],
  ['If you miss', 'Things break and the crew trusts you less. Let it pile up and the station goes down, back to your last checkpoint.'],
];

export function arrive(onAccept) {
  const station = el('input', { value: stationName(), maxLength: 32, id: 'arrive-station' });
  const accept = el('form', { className: 'pass', onsubmit: e => {
    e.preventDefault();
    saveStationName(station.value);
    begin();
    onAccept();
  } },
    el('div', { className: 'pass-id' }, face('you'),
      el('div', {}, el('strong', { textContent: 'Senior Reviewer (acting)' }), text('span', '', 'Effective 06:00 today · only you can approve'))),
    el('label', { for: 'arrive-station' }, 'Station', station),
    el('button', { type: 'submit', className: 'primary', textContent: 'Accept credentials' }));
  return el('div', { className: 'cold arrive' },
    el('div', {},
      text('p', 'eyebrow', 'Staff access · issued overnight'),
      el('h1', { textContent: 'The last dev team on Mars' }),
      el('dl', {}, BRIEF.flatMap(([term, line]) => [el('dt', { textContent: term }), el('dd', { textContent: line })]))),
    el('div', {}, accept, el('p', { className: 'arrive-back' }, 'Been here before? ', el('a', { href: '#/login', textContent: 'Log in' }))));
}
