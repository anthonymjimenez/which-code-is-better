// A person's profile: who they are, how they see you, pictures, how they write code, and what you have been through together.
import { el, text } from '../ui.js';
import { PEOPLE, STATUS } from '../story-data.js';
import { PROFILES } from '../profiles.js';
import { storyState, tierOf } from '../story.js';
import { crewIn } from '../talks.js';
import { WICK, wickHere } from '../secrets.js';
import { face, chip, begun, ticketHref, hl, answerText } from './shared.js';
import { PRESENCE, grasp } from './crew.js';

const TIER = { low: 'Wary of you', mid: 'Getting used to you', high: 'Trusts you' };

export function profile({ evals, store }) {
  const state = storyState(evals, store.storyAttempts());
  if (!state.started && !begun()) { location.replace('#/'); return el('div'); }
  const who = location.hash.split('/')[2];
  const ok = who === WICK ? wickHere(state) : crewIn(state.act.id).includes(who);
  if (!ok || !PROFILES[who]) { location.replace('#/'); return el('div'); }
  const p = PROFILES[who], [name, role, color] = PEOPLE[who];
  const tier = tierOf(state.trust);
  const c = state.crew[who];
  const mine = state.log.filter(l => !l.incident && l.ticket.from === who);
  const open = state.tickets.filter(t => t.from === who);
  const right = mine.filter(l => l.quality !== 'wrong').length;
  const slip = el('p', { className: 'prof-slip', hidden: true, textContent: p.code.slip });
  const spot = el('button', { type: 'button', className: 'prof-spot', textContent: 'Spot the slip', onclick: () => { slip.hidden = !slip.hidden; spot.textContent = slip.hidden ? 'Spot the slip' : 'Hide'; } });

  return el('div', { className: 'stack prof', style: `--c:${color}` },
    el('section', { className: 'prof-hero' },
      el('img', { className: 'prof-pic zoomable-img', src: `img/crew-${who}.jpg`, alt: name, width: 220, height: 220 }),
      el('div', { className: 'prof-id' },
        el('h1', { textContent: name }), text('p', 'prof-role', role),
        el('div', { className: 'row tight' }, chip(PRESENCE[who] === 'on' ? 'On station' : 'Away', PRESENCE[who] === 'on' ? 'good' : ''), chip(TIER[tier]), c && chip(grasp(c))),
        text('p', 'prof-now', `Right now: ${STATUS[who]?.[tier] ?? 'Around'}`),
        el('div', { className: 'row' }, el('a', { className: 'button primary', href: `#/crew/${who}`, textContent: `Message ${name}` }), el('a', { className: 'ns-link', href: '#/', textContent: 'Back to comms' })))),
    el('section', { className: 'prof-sees' }, el('blockquote', {}, `“${p.sees[tier]}”`), text('span', '', `${name}, about you`)),
    el('div', { className: 'prof-cols' },
      el('section', { className: 'panel stack tight' }, el('h2', { textContent: 'About' }), p.bio.map(t => text('p', '', t)),
        el('dl', { className: 'prof-facts' }, p.facts.map(([k, v]) => el('div', {}, text('dt', '', k), text('dd', '', v))))),
      el('section', { className: 'panel stack tight' }, el('h2', { textContent: 'Pictures' }),
        el('div', { className: 'prof-gallery' }, p.gallery.map(([src, cap]) => el('figure', { className: 'scene' }, el('img', { src, alt: cap, width: 320, height: 200, loading: 'lazy' }), el('figcaption', { textContent: cap })))))),
    el('section', { className: 'prof-code' },
      el('div', { className: 'prof-code-head' }, el('h2', { textContent: `How ${name} writes code` }), text('span', '', p.code.name), spot),
      el('pre', {}, el('code', {}, hl(p.code.src))), slip),
    el('section', { className: 'panel stack tight' }, el('h2', { textContent: `You and ${name}` }),
      el('div', { className: 'prof-stats' },
        [[mine.length ? `${right}/${mine.length}` : '—', 'of their tickets, right'], [c ? `${c.learned}/${c.total}` : '—', 'questions answered'], [state.helpers.has(who) ? 'Yes' : 'No', 'owes you a favour']]
          .map(([n, l]) => el('div', {}, text('strong', '', n), text('span', '', l)))),
      open.length > 0 && el('div', { className: 'prof-open' }, text('span', 'muted', 'Waiting on you:'), open.map(t => el('a', { href: ticketHref(t), textContent: `ARES-${t.id} ${t.title}` }))),
      mine.length ? el('ol', { className: 'history' }, [...mine].reverse().slice(0, 6).map(l => el('li', {}, face(who, 'small'),
        el('div', {}, el('a', { href: ticketHref(l.ticket), textContent: `ARES-${l.ticket.id} · ${l.ticket.title}` }), text('p', '', answerText(l.ticket, false, l.choice))),
        el('span', { className: 'me-result' }, chip(l.quality === 'full' ? 'Right call' : l.quality === 'partial' ? 'Half right' : 'Missed', l.quality === 'wrong' ? 'bad' : 'good')))))
        : text('p', 'muted', `You have not reviewed anything of ${name}'s yet.`)));
}
