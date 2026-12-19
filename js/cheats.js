// Notes to yourself (the "you" chat), and the one thing that can quietly happen in them: typing a code unlocks a
// helper for testing or for friends who do not code. Nothing in the chat says so. It looks like any other thread.
import { el } from './ui.js';
import { badSide, isChoice } from './story.js';
import { acceptedLines } from './path.js';

const NOTES = 'wcib.self', CHEATS = 'wcib.cheats';
const read = (key, or) => { try { return JSON.parse(localStorage.getItem(key)) ?? or; } catch { return or; } };
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };

export const notes = () => read(NOTES, []);
export const cheatOn = code => read(CHEATS, []).includes(code);

const CODES = [['EASY1', /\beasy1\b/i]];
export function post(textOf) {
  const line = textOf.trim();
  if (!line) return;
  write(NOTES, [...notes(), { at: Date.now(), text: line }]);
  const on = read(CHEATS, []);
  for (const [code, re] of CODES) if (re.test(line) && !on.includes(code)) on.push(code);
  write(CHEATS, on);
}

// The encoded answer the story would accept (see judge() in story.js).
export function rightChoice(ticket, e, incident = false) {
  const pickLine = side => [...acceptedLines(e)].find(id => id[0] === side) ?? [...acceptedLines(e)][0];
  if (incident || ticket.kind === 'hunt') return pickLine(badSide(e)).toLowerCase();
  if (isChoice(ticket.kind)) return String(ticket.answer);
  if (ticket.kind === 'approve') return ticket.show === 'good' ? 'ok' : `no${pickLine(badSide(e)).toLowerCase()}`;
  return `${e.better.toLowerCase()}${pickLine(e.better).toLowerCase()}`;
}

// A small button that sits with the answers while the helper is on.
export const helper = (label, onclick) => cheatOn('EASY1') && el('button', { type: 'button', className: 'easy-btn', textContent: label, onclick });
