import { el, text, button, statRow } from '../ui.js';
import { group } from '../stats.js';
import { lessonStats } from '../lesson.js';
import { dayKey, practiceDay, LATE_HOURS } from '../review.js';

export function progress({ evals, lessons, summary, store, notify }) {
  const levels = group(evals, summary, e => e.level).sort((a, b) => a.key - b.key);
  const names = new Map(evals.map(e => [e.level, e.levelName]));
  const tried = levels.reduce((s, g) => s + g.tried, 0);
  const right = levels.reduce((s, g) => s + g.right, 0);
  const stat = (n, label) => el('div', { className: 'panel' }, text('div', 'big', n), text('div', 'muted', label));

  const perDay = new Map();
  for (const a of [...store.attempts(), ...store.rationaleAttempts(), ...store.lessonAttempts()]) {
    const k = practiceDay(a.at);
    perDay.set(k, (perDay.get(k) ?? 0) + 1);
  }
  const cells = Array.from({ length: 42 }, (_, i) => {
    const d = new Date(Date.now() - LATE_HOURS * 3600000);
    d.setDate(d.getDate() - (41 - i));
    const count = perDay.get(dayKey(d)) ?? 0;
    return el('span', { className: count ? `d${count < 5 ? 1 : count < 15 ? 2 : 3}` : '', title: `${d.toLocaleDateString()}: ${count} answers` });
  });
  const active = cells.filter(c => c.className).length;

  const file = el('input', { type: 'file', accept: 'application/json', id: 'import', hidden: true });
  file.onchange = async () => {
    try { notify(`Imported ${store.importText(await file.files[0].text())} answers.`); }
    catch (err) { notify(err instanceof SyntaxError ? 'That file is not valid JSON.' : err.message); }
  };
  const save = button('Export my answers', () => {
    const url = URL.createObjectURL(new Blob([store.exportText()], { type: 'application/json' }));
    el('a', { href: url, download: `code-answers-${dayKey(new Date())}.json` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  const erase = button('Delete my answers', async () => {
    if (!erase.dataset.armed) {
      erase.dataset.armed = '1';
      erase.textContent = store.user() ? 'Click again to delete from your account' : 'Click again to delete';
      return;
    }
    try { await store.erase(); notify('Your answers were deleted.'); }
    catch { notify('Could not delete. Check your connection and try again.'); }
  });

  return el('div', { className: 'stack' },
    text('h1', '', 'Your progress'),
    el('div', { className: 'grid' },
      stat(`${tried} / ${evals.length}`, 'questions answered'),
      stat(tried ? `${Math.round((100 * right) / tried)}%` : '–', 'correct on first try'),
      stat(summary.due.length, 'reviews due now'),
      stat(summary.streak, 'day streak'),
      stat(`${lessonStats(lessons, store.lessonAttempts()).done} / ${lessons.length}`, 'lessons complete')),
    el('div', { className: 'cols' },
      el('section', { className: 'panel wide stack' }, text('h2', '', 'Answered by level'),
        el('div', {}, levels.map(g => statRow(`${g.key}. ${names.get(g.key)}`, g.tried, g.total, `${g.tried}/${g.total}`)))),
      el('section', { className: 'panel side stack' }, text('h2', '', 'Last six weeks'),
        el('div', { className: 'calendar', role: 'img', 'aria-label': `You practised on ${active} of the last 42 days` }, cells),
        text('p', 'muted', `Practised on ${active} of 42 days.`))),
    el('div', { className: 'stack rule' }, text('h2', '', 'Your data'),
      text('p', 'muted', store.user() ? 'Your answers are saved to your account.' : 'Your answers are saved in this browser only. Export them to keep a backup.'),
      el('div', { className: 'row' }, save, button('Import answers', () => file.click()), erase, file)));
}
