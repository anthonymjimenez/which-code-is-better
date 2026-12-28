// Who speaks at the shared breakfast, and how. The words are in docs/script/WORKBOOK.csv, like every other line.
import { t } from './script.js';
const row = (who,mood,id) => [id,{who,mood,line:t(id)}];
export const lines = Object.fromEntries([
  row('jo','annoyed','lateCup.blame'),
  row('wick','quiet','lateCup.defence'),
  row('jo','thinking','lateCup.warm'),
  row('sana','tired','lateCup.take'),
  row('sana','tired','lateCup.drives'),
  row('jo','thinking','place.notice'),
  row('wick','quiet','place.saved'),
  row('sana','surprised','company.pause'),
  row('sana','tired','company.sit'),
  row('wick','happy','company.steady'),
  row('jo','thinking','company.witness'),
  row('wick','happy','habit.notice'),
  row('jo','quiet','habit.tea'),
]);

// What Sana privately sends afterwards, and what Perfect AI makes of it. An unwritten message isn't shown.
export const message = { to:'wick', said:t('company.said'), read:t('company.read') };
export const summary = t('company.summary');

export const labels = { save:t('breakfast.label.save'), where:t('breakfast.label.where'), go:t('breakfast.label.go') };
// Only read aloud by screen readers.
export const status = Object.fromEntries(['cup','cupTaken','place','saved','shared','habit'].map(k => [k,t('breakfast.status.'+k)]));
