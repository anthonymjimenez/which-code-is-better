// Pieces used by both the messages and the desk.
import { el, text } from '../ui.js';
import { rich } from '../rich.js';
import { PEOPLE } from '../story-data.js';
import { AREAS, FACES, ERRANDS, CROWN } from '../explore-data.js';
import { localSource } from '../perfect.js';
import { tierOf, goodSide, badSide, isChoice, INCIDENT } from '../story.js';

export const chip = (label, tone = '') => text('span', `tag ${tone}`, label);
export const ticketHref = (t, incident) => `#/ticket/${incident ? t.id + INCIDENT : t.id}`;

const BEGUN = 'wcib.begun';
export const begun = () => { try { return localStorage.getItem(BEGUN) === '1'; } catch { return false; } };
export const begin = () => { try { localStorage.setItem(BEGUN, '1'); } catch {} };

// Your name, as the crew and your badge use it. Kept in this browser.
const WHO = 'wcib.name';
export const myName = () => { try { return localStorage.getItem(WHO) ?? ''; } catch { return ''; } };
export const saveName = name => { try { localStorage.setItem(WHO, name.trim()); } catch {} };
export const toMe = line => line.replaceAll('{you}', myName() || 'Reviewer');

// Your profile picture can be swapped for one you found on the station.
const FACE = 'wcib.face';
export const myFace = () => { try { const f = localStorage.getItem(FACE); return Object.hasOwn(FACES, f) ? f : ''; } catch { return ''; } };
export const saveFace = picture => { try { localStorage.setItem(FACE, picture); } catch {} };
export const unlockedFaces = found => new Set([...Object.values(AREAS).flatMap(a => Object.values(a.spots)).filter(s => s.face && found.has(s.id)).map(s => s.face),
  ...(ERRANDS.every(e => found.has(e.id)) ? [CROWN] : [])]);

export const face = (who, extra = '') => el('img', { className: `face ${extra}`, src: who === 'you' && myFace() ? `img/avatars/${myFace()}.jpg` : `img/crew-${who}.jpg`, alt: '', width: 36, height: 36 });

// A still from the station camera in the area the ticket is about.
export const snapshot = (t, extra = '') => el('figure', { className: `snap ${extra}` },
  el('img', { src: `img/scenes/${t.id}-${extra === 'hot' ? 'bad' : 'wait'}.jpg`, alt: `Station camera, ${t.system}: ${t.title}`, width: 320, height: 180, loading: 'lazy' }),
  el('figcaption', { textContent: `${t.system} cam` }));

// Any portrait or name of a crew member opens your chat with them.
export const profile = (who, ...children) => el('a', { className: 'profile', ...(who === 'you' ? { href: '#/me', title: 'Your profile' } : { href: `#/profile/${who}`, title: `${PEOPLE[who][0]}'s profile` }) }, children);

export function message(who, time, body, extra = '') {
  const [name, role] = who === 'you' ? [myName() || 'You', 'Acting senior reviewer'] : PEOPLE[who];
  return el('div', { className: `msg ${extra}` }, profile(who, face(who)),
    el('div', { className: 'msg-body' },
      el('div', { className: 'msg-head' }, profile(who, el('strong', { textContent: name })), text('span', 'role', role), text('time', '', time)),
      body));
}

export const authorOf = (t, side) => t.authors?.[side === 'A' ? 0 : 1];
export const sidesOf = e => (e.id % 2 ? ['A', 'B'] : ['B', 'A']);        // display order for two fixes

// The code on a ticket or message. `tap` makes lines answerable, `reveal` marks them after.
// A small highlighter, so the IDE reads like one. The text is unchanged; only the wrapping differs.
const TOKENS = /(\/\/.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)|(\b\d+(?:\.\d+)?\b)|(\b(?:function|const|let|var|return|if|else|for|while|of|in|new|throw|try|catch|await|async|class|typeof|true|false|null|undefined|NaN|Infinity)\b)|([A-Za-z_$][\w$]*(?=\())|(=>|[=!<>+\-*/%&|?:]+)/g;
const KINDS = [null, 'c', 's', 'n', 'k', 'f', 'o'];
export function hl(source) {
  const out = [];
  let at = 0;
  for (const m of source.matchAll(TOKENS)) {
    if (m.index > at) out.push(source.slice(at, m.index));
    const kind = KINDS[m.findIndex((v, i) => i > 0 && v !== undefined)];
    out.push(el('span', { className: `hl-${kind}`, textContent: m[0] }));
    at = m.index + m[0].length;
  }
  if (at < source.length) out.push(source.slice(at));
  return out;
}

export function code(e, t, incident, { tap, reveal, choice } = {}) {
  const kind = incident ? 'hunt' : t.kind;
  const file = (side, name, who) => {
    const marked = new Set(reveal ? e.notes.filter(n => n.snippet === side).flatMap(n => n.lines) : []);
    const mine = choice && (kind === 'merge' ? choice.slice(1) : kind === 'approve' ? choice.slice(2) : kind === 'hunt' ? choice : '').toUpperCase();
    const local = localSource(e, t, side);
    const lines = local.split('\n').map((source, i) => {
      const id = side + (i + 1);
      const parts = [text('span', 'no', i + 1), el('code', {}, hl(source))];
      const tone = marked.has(i + 1) ? (side === goodSide(e) ? ' mark' : ' flag') : mine === id ? ' tapped' : '';
      return tap
        ? el('button', { type: 'button', className: `ln${tone}`, id: `line-${id}`, 'aria-label': `${name}, line ${i + 1}: ${source.trim()}`, onclick: () => tap(id) }, parts)
        : el('div', { className: `ln${tone}` }, parts);
    });
    return el('section', { className: 'snippet' },
      el('div', { className: 'snippet-head' }, el('span', { className: 'row tight' }, who && el('span', { className: 'dot', style: `background:${PEOPLE[who][2]}` }), name),
        reveal && chip(side === goodSide(e) ? 'sound' : 'has the bug', side === goodSide(e) ? 'good' : 'bad')),
      el('pre', {}, lines));
  };
  if (kind === 'hunt') return el('div', { className: 'files' }, file(badSide(e), incident ? 'what-you-shipped.js' : 'running-now.js'));
  if (kind === 'merge') return el('div', { className: 'files two' }, sidesOf(e).map(s => file(s, `${PEOPLE[authorOf(t, s)][0]}’s fix`, authorOf(t, s))));
  if (kind === 'approve') return el('div', { className: 'files' }, file(t.show === 'good' ? goodSide(e) : badSide(e), `${PEOPLE[t.from][0]}’s change`, t.from));
  if (kind === 'test') return el('div', { className: 'files two' }, file(badSide(e), 'Marcus’s version', 'marcus'), file(goodSide(e), 'Jo’s version', 'jo'));
  return el('div', { className: 'files' }, file(badSide(e), t.kind === 'comment' ? 'Marcus’s code' : 'current.js'));
}

export function why(e, t, open) {
  const name = n => (t.kind === 'merge' ? `${PEOPLE[authorOf(t, n.snippet)][0]}, line ${n.lines.join(' and ')}` : `Line ${n.lines.join(' and ')}, ${n.snippet === goodSide(e) ? 'sound version' : 'faulty version'}`);
  return el('details', { className: 'thread', open }, el('summary', { textContent: 'Why' }), rich('p', '', e.takeaway),
    e.notes.map(n => el('p', { className: 'muted' }, el('strong', { textContent: `${name(n)}: ` }), n.text)));
}

// What the player did, in their words.
export function answerText(t, incident, choice) {
  if (incident || t.kind === 'hunt') return `It’s line ${choice.slice(1)}.`;
  if (isChoice(t.kind)) return t.options[Number(choice)];
  if (t.kind === 'approve') return choice === 'ok' ? 'Approved. Ship it.' : `Sending it back. Line ${choice.slice(3)}.`;
  if (choice === 'u') return 'I don’t know yet. Not merging either.';
  return `Merging ${PEOPLE[authorOf(t, choice[0].toUpperCase())][0]}’s. Line ${choice.slice(2)} decided it.`;
}

export function trustMeter(trust) {
  const [label, hint] = { low: ['Watched', 'They are double-checking you.'], mid: ['Acting senior', 'Earn more and they hand you more.'], high: ['Lead reviewer', 'They bring you the big ones.'] }[tierOf(trust)];
  return el('div', { className: `trust ${tierOf(trust)}` },
    el('div', { className: 'row between' }, el('strong', { textContent: `Crew trust ${trust}` }), text('span', 'tag', label)),
    el('div', { className: 'bar', role: 'img', 'aria-label': `Crew trust ${trust} of 100` }, el('span', { style: `width:${trust}%` })),
    text('div', 'label', trust <= 30 ? 'Much lower and the station goes down.' : hint));
}
