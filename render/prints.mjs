// Run from the repo root with libwebp's cwebp. The small bleed keeps neighboring tiles out.
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
mkdirSync('img/prints', {recursive:true});
function exportSheet(name, cells, w=313.5, h=w, columns=4) {
  cells.forEach((cell,i) => {
    const rect = [Math.round(i%columns*w)+3,Math.round(Math.floor(i/columns)*h)+3,Math.floor(w)-6,Math.floor(h)-6];
    execFileSync('cwebp',['-quiet','-q','89','-crop',...rect.map(String),'creative/plates/'+name+'.png','-o','img/prints/'+cell+'.webp']);
  });
}
const visitors = ['wick','pim','hab','biscuit'];
const staff = ['okafor','jo','sana','marcus'];
exportSheet('crew',['you1','you2','you3','you4',...visitors,...staff,'priya','wick-happy','pim-worried','biscuit-tired']);
for (const [name,group] of Object.entries({visitors,staff})) {
  exportSheet(name,group.flatMap(who=>['joy','annoyed','quiet','surprised'].map(face=>who+'-'+face)));
}
exportSheet('atlas',[881,884,886,887,889,890,882,885,896,895,883,898,1881,1885,1883,'station'],384,256);
exportSheet('objects',['seat','tiny','banner','duck','herbs','rally','quietHour','seal','orb'],418,418,3);
