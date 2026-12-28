// Every word the player reads comes from docs/script/WORKBOOK.csv. Edit that file and reload the game.
// YOUR_LINE wins over the placeholder. An empty YOUR_LINE keeps the placeholder, and (silent) cuts the line.
// No imports: everything else may import this.
const SOURCE = new URL('../docs/script/WORKBOOK.csv',import.meta.url);
const SILENT = /^\s*\(silent\)\s*$/i;
// A button or a name still has to be there to click.
const NEEDS_A_WORD = new Set(['reply','label','title','name']);

export function parseCsv(text) {
  text = text.replace(/^﻿/,'');
  const first = text.slice(0,(text+'\n').indexOf('\n'));
  // Spreadsheets in some countries save with semicolons.
  const comma = first.split(';').length > first.split(',').length ? ';' : ',';
  const rows = [];
  let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i+1] === '"') { cell += c; i++; }
      else quoted = false;
    } else if (c === '"' && !cell) quoted = true;
    else if (c === comma) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i+1] === '\n') i++;
      row.push(cell); cell = '';
      if (row.some(Boolean)) rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.some(Boolean)) rows.push(row);
  const head = (rows.shift() ?? []).map(h => h.trim());
  return rows.map(r => Object.fromEntries(head.map((h,i) => [h,r[i] ?? ''])));
}
// Excel's plain "CSV" is Windows-1252. "CSV UTF-8" is the one to choose, but read both.
export function decode(bytes) {
  try { return new TextDecoder('utf-8',{fatal:true}).decode(bytes); }
  catch { return new TextDecoder('windows-1252').decode(bytes); }
}
export function wordsOf(row) {
  const own = row.YOUR_LINE ?? '', line = own.trim() ? own.trim() : row.placeholder ?? '';
  return SILENT.test(line) ? (NEEDS_A_WORD.has(row.kind) ? '…' : '') : line;
}

async function read() {
  if (typeof document === 'undefined') {
    const {readFile} = await import('node:fs/promises');
    return readFile(globalThis.process.env.LAST_CREW_SCRIPT || SOURCE);
  }
  const answer = await fetch(SOURCE,{cache:'no-cache'});
  if (!answer.ok) throw new Error('HTTP '+answer.status);
  return answer.arrayBuffer();
}

let rows = [], problem = '';
try {
  rows = parseCsv(decode(await read())).filter(r => r.id);
  if (!rows.length) problem = 'The script file has no lines in it. Is the id column still there?';
} catch (error) { problem = 'The script could not be read ('+error.message+').'; }
const lines = new Map(rows.map(r => [r.id,wordsOf(r)]));

export const scriptProblem = () => problem;
export const scriptRows = () => rows;
// A missing id shows itself on screen, so a deleted row is found in the next read-through.
export const t = id => lines.get(id) ?? '[missing: '+id+']';

let player = '';
export const setPlayer = name => { player = name ?? ''; };
export const fill = line => typeof line === 'string' && line.includes('{name}') ? line.replaceAll('{name}',() => player) : line;
