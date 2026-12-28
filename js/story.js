// What the three mornings have to tell: the extension, the rover and what Okafor does about both.
// Pure functions of the save. The words are in docs/script/WORKBOOK.csv.
import { t } from './script.js';
import { remembers } from './trust.js';
export { repairing, roverFixed } from './story-rules.js';

// [speaker, line id, mood, the player's reply id]
export const briefings = {
  // Sol 2. The notice, the over-promise, the proof, and who it mustn't land on.
  news: [
    ['okafor','news.read','surprised','news.again'],
    ['okafor','news.promise','happy','news.sure'],
    ['hab','news.proof','neutral','news.knew'],
    ['okafor','news.care','quiet','news.go'],
  ],
  // Sol 3. The rover works, and Okafor stops promising what nobody can.
  honest: [
    ['okafor','honest.rover','happy','honest.ask'],
    ['okafor','honest.stop','surprised','honest.and'],
    ['okafor','honest.team','quiet','honest.go'],
  ],
};
// Join an exchange already in progress. A direct conversation still has the full script.
export function inProgress(key,s) {
  const step=key==='news' ? 2 : 1;
  const lines=briefings[key].slice(0,step).map(([who,id,mood],i)=>
    [who,t(id),mood,i ? null : (key==='news' ? 'rustle' : 'cup')]);
  if (key==='news') lines.splice(1,0,['hab',t('news.count'),'neutral','keys']);
  else lines.push(['hab',remembers(s,'torch') ? t('honest.torch') : t('honest.tea'),'neutral','keys']);
  return {step,lines:lines.filter(([,line])=>line)};
}
// Once the proof is out the extension is known, even if the player walks away before the end.
export const learnedAt = key => key === 'news' ? 2 : briefings[key].length-1;
export function briefing(s) {
  if (!s.resident || !s.sat || s.breakfast || s.place) return null;
  if ((s.sol ?? 1) >= 2 && !remembers(s,'news')) return 'news';
  if (s.sol > (s.noticeSol ?? 2) && remembers(s,'news') && !remembers(s,'honest')) return 'honest';
  return null;
}
