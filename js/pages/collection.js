// Everything secret, in one place: what you have, what you have not, and the titles it earns.
import { el, text, button } from '../ui.js';
import { storyState } from '../story.js';
import { groups, titles, myTitle, saveTitle } from '../eggs.js';
import { begun } from './shared.js';

export function collection({ evals, store, rerender }) {
  const state = storyState(evals, store.storyAttempts());
  if (!state.started && !begun()) { location.replace('#/'); return el('div'); }
  const all = groups(state), ts = titles(state), have = all.flatMap(g => g.items).filter(i => i.found).length, total = all.flatMap(g => g.items).length;
  const worn = myTitle();
  return el('div', { className: 'stack secrets' },
    el('div', { className: 'chat-head' }, el('div', {}, el('h1', { textContent: 'Secrets' }), text('div', 'muted', 'Everything the station is hiding. Unfound ones keep their hints.')), text('span', 'tag', `${have}/${total} found`)),
    el('section', { className: 'panel stack tight' }, el('h2', { textContent: 'Titles' }),
      el('div', { className: 'titles' }, ts.map(t => el('button', { type: 'button', disabled: !t.earned, className: `title-chip${worn === t.name ? ' on' : ''}`, 'aria-pressed': String(worn === t.name),
        onclick: () => { saveTitle(worn === t.name ? '' : t.name); rerender(); } }, text('strong', '', t.earned ? t.name : '???'), text('small', '', t.earned ? (worn === t.name ? 'Wearing' : 'Wear it') : t.how))))),
    all.map(g => el('section', { className: 'panel stack tight' },
      el('div', { className: 'row between' }, el('h2', { textContent: g.name }), text('span', 'muted', `${g.items.filter(i => i.found).length}/${g.items.length}`)),
      text('p', 'muted', g.blurb),
      el('ul', { className: 'egg-list' }, g.items.map(i => el('li', { className: i.found ? 'got' : '' }, text('strong', '', i.found ? i.name : '???'), text('span', '', i.found ? i.text : i.hint)))))));
}
