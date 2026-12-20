// The side channels. #/channel/galley, #/channel/code-corner, and #/channel/off-shift (the crew's reactions, moved out of All hands).
import { el, text } from '../ui.js';
import { CHANNELS } from '../channels.js';
import { BEATS } from '../acts.js';
import { crewIn } from '../talks.js';
import { SHIFTS } from '../acts.js';
import { storyState } from '../story.js';
import { message, begun, toMe, hl } from './shared.js';
import { photos } from '../spotted.js';
import { meetingChannels } from '../meetings.js';
import { retro, unsealed } from '../habits.js';

const clock = i => (i === undefined || i > 50 ? '' : `${String(SHIFTS[Math.min(i, SHIFTS.length - 1)].time).padStart(2, '0')}:${['07', '21', '38', '44'][i % 4]}`);

// What the crew said after each call you made. All hands used to carry these; they live here now.
function offShift(state) {
  const posts = [];
  for (const entry of state.log) {
    if (entry.collapsed) continue;
    const { ticket: t, incident, quality } = entry;
    const good = quality !== 'wrong';
    if (good && !incident && t.chime) { posts.push({ at: entry.shift, who: t.chime[0], line: t.chime[1] }); continue; }
    for (const [who, line] of (good ? incident ? BEATS[t.id]?.fixed : BEATS[t.id]?.good : BEATS[t.id]?.bad) ?? []) posts.push({ at: entry.shift, who, line });
  }
  return posts;
}

import { sightsSeen } from '../world.js';

export function channel({ evals, store }) {
  const state = storyState(evals, store.storyAttempts());
  if (!state.started && !begun()) { location.replace('#/'); return el('div'); }
  const id = location.hash.split('/')[2];
  const met = meetingChannels(state).find(m => m.id === id);
  const def = met ? { name: met.id, topic: `${met.title}, as it was said` } : CHANNELS[id] ?? (id === 'off-shift' ? { name: 'off-shift', topic: 'Said after you left. Mostly about you' } : id === 'spotted' ? { name: 'spotted', topic: 'Everything you spotted. Somebody took a picture' } : null);
  if (!def) { location.replace('#/'); return el('div'); }
  const here = new Set(crewIn(state.act.id));
  const decided = n => state.answered.has(n);
  const seen = sightsSeen();
  // a meeting's channel: what was said at the table, then what was added once the work moved on
  const all = met ? [...[...retro(evals, unsealed(state), met.shift), ...met.lines].map((l, i) => ({ who: l.who, line: l.text, at: met.shift, n: i })), ...met.after.filter(p => decided(p.after)).map(p => ({ ...p, at: met.shift }))]
    : id === 'off-shift' ? offShift(state) : id === 'spotted' ? photos(state, store.storyAttempts(), here)
    : def.posts.filter(p => here.has(p.who) && (state.cleared || p.at === undefined || p.at <= state.shift) && (p.after === undefined || decided(p.after)) && (p.found === undefined || state.found.has(p.found)) && (p.sight === undefined || seen.has(p.sight)));
  const shown = met ? all : all.slice(-14);                     // the latest, never a wall

  const post = p => {
    if (p.src) return message(p.who, '', [text('p', '', toMe(p.line)), el('figure', { className: 'polaroid' },
      el('img', { className: 'zoomable-img', src: p.src, alt: p.caption, width: 640, height: 480, loading: 'lazy' }), el('figcaption', {}, text('b', '', p.caption), text('span', '', p.room))) ]);
    const body = [text('p', '', toMe(p.line))];
    if (p.code) body.push(el('pre', { className: 'chan-code' }, el('code', {}, hl(p.code))),
      el('details', { className: 'chan-answer' }, el('summary', { textContent: 'Reveal' }), text('p', '', p.answer)));
    return message(p.who, clock(p.at), body);
  };
  return el('div', { className: 'chat chan' }, el('div', { className: 'chat-main' },
    el('div', { className: 'chat-head' }, el('div', {}, el('h1', { textContent: `# ${def.name}` }), def.topic && text('div', 'muted', def.topic))),
    met && el('p', { className: 'muted' }, el('a', { href: '#/meeting', textContent: 'Back to the meeting room →' })),
    el('div', { className: 'feed' },
      all.length > shown.length && text('p', 'dm-start', `${all.length - shown.length} earlier messages`),
      shown.length ? shown.map(post) : text('p', 'dm-start', id === 'off-shift' ? 'Quiet so far. They talk once you have made a call.' : id === 'spotted' ? 'No photos yet. Look closely at things in the rooms on the map.' : 'Nothing posted yet. Give it a shift.'))));
}
