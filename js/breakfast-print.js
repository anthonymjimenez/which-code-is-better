// The same cut paper print hangs on the fridge and comes home to B-07.
// The little faces are the crew's badge portraits, including the player's own.
import {el} from './ui.js';
import {picture} from './threads.js';

export function breakfastPrint(who,phase) {
  const cutout=(id,role)=>el('img',{src:'img/prints/'+id+'.webp',alt:'',className:'cut-'+role});
  const full=phase==='together';
  return el('span',{className:'breakfast-print','data-print':phase,'aria-hidden':'true'},
    el('span',{className:'print-sky'},
      full && cutout('jo-joy','jo'),cutout(who,'you'),cutout('wick-happy','wick'),
      full && cutout('sana-joy','sana'),el('span',{className:'print-table'}),
      phase!=='pair' && el('span',{className:'print-tea'}),cutout('seat','sun')));
}

export function hangPrint(host,s) {
  const phase=picture(s);
  const old=host.querySelector('.breakfast-print');
  if (!phase || old?.dataset.print===phase) return false;
  const paper=breakfastPrint(s.who,phase);
  if (old) old.replaceWith(paper); else host.append(paper);
  return true;
}
