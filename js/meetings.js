// Every meeting leaves a channel behind: #kickoff for the first morning, then one for each later standup.
// The channel holds what was said, and what people added afterwards once a ticket was decided.
import { SHIFTS } from './acts.js';
import { OPENING } from './codebase-data.js';

const slug = name => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Follow-ups arrive in the meeting's channel once the ticket `after` is decided. They hold however the call went.
const AFTER = {
  kickoff: [
    { after: 101, who: 'jo', line: 'action item from this morning: the toaster. i am going to go and look at it. wish me luck' },
    { after: 101, who: 'marcus', line: 'for the minutes, one of those two fixes was very good and i will not be taking questions' },
    { after: 103, who: 'okafor', line: 'Adding to the board: “it worked when I tried it” is not a test. Marcus, initial here.' },
  ],
};

// how Okafor closes each standup: midday, night, arrival, census, storm
const CLOSE = ['That’s all. Desks.', 'Night faults are the quiet ones. Desks.', 'A resident in the wall and no manual. Busy day. Desks.', 'Earth wants it by noon. Desks.', 'Forty minutes of clear sky. Use them. Desks.'];
export const MEETINGS = SHIFTS.map((shift, i) => {
  const id = i === 0 ? 'kickoff' : `standup-${slug(shift.name)}`;
  return {
    id, shift: i, title: i === 0 ? 'Kickoff' : `${shift.name} standup`,
    lines: i === 0 ? OPENING : [
      ...shift.intro.map(([who, text]) => ({ who, text, screen: who === 'priya' ? 'priya' : 'title' })),
      { who: 'okafor', text: CLOSE[(i - 1) % CLOSE.length], screen: 'ticket' }],
    after: AFTER[id] ?? [],
  };
});

const HELD = 'wcib.meetings';
const load = () => { try { const v = JSON.parse(localStorage.getItem(HELD)); return Array.isArray(v) ? v : []; } catch { return []; } };
export const hold = id => { const list = load(); if (!list.includes(id)) try { localStorage.setItem(HELD, JSON.stringify([...list, id])); } catch {} };
// Channels you have: every meeting you sat through, and any from a shift already behind you (a game started before meetings existed).
export const meetingChannels = state => { const held = load(); return MEETINGS.filter(m => held.includes(m.id) || m.shift < state.shift || (m.shift === 0 && state.log.length > 0)); };
// The meeting waiting for you, if any: the one for the shift you are in.
// An act that has finished and not been seen out. It comes before the next standup.
const SEEN = 'wcib.endings';
const seen = () => { try { const v = JSON.parse(localStorage.getItem(SEEN)); return Array.isArray(v) ? v : []; } catch { return []; } };
export const sawEnding = act => { const list = seen(); if (!list.includes(act)) try { localStorage.setItem(SEEN, JSON.stringify([...list, act])); } catch {} };
export const endingDue = state => { const done = state.cleared ? state.act.id : state.act.id - 1; return done >= 1 && !seen().includes(done) ? done : null; };
export const meetingDue = state => (state.cleared || endingDue(state) ? null : MEETINGS[state.shift] && !load().includes(MEETINGS[state.shift].id) && !(state.shift === 0 && state.log.length) ? MEETINGS[state.shift] : null);
