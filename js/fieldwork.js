// One patch of ground per site per sol. A shelf is a view of the bag, while
// a gift or a donation actually leaves it. Old saves have no field journal.
import { t } from './script.js';
import { remember } from './trust.js';
import { PLACES } from './mars-data.js';

export const specimens=['glass','amber','coil','shell','star','rose','key','eye'];
const sites={
  885:'glass', 882:'star', 890:'rose', 883:'coil', 895:'shell', 1885:'key', 898:'eye', 886:'amber',
  881:'coil', 884:'key', 887:'glass', 889:'shell', 896:'amber', 1881:'rose', 1883:'star',
};
// Lead with Pim’s site, then suggest a new kind from the journal.
const route=[885,890,882,883,895,1885,898,886].map(id=>PLACES.find(place=>place.id===id));
const itinerary=[...route,...PLACES.filter(p=>!route.includes(p))];
export const findAt=place=>sites[place.id];
export const specimenName=id=>t('find.'+id);
export const count=(s,id)=>s.field?.bag[id] ?? 0;
export const catalogued=(s,id)=>count(s,id)>0 || s.field?.case.includes(id) || (id==='glass' && s.memories.includes('windows'));
export const available=(s,p)=>!!findAt(p) && s.field?.picked[p.id]!==s.sol;
export function nextSite(s) {
  const options=itinerary.filter(p=>available(s,p));
  return options.find(p=>!catalogued(s,findAt(p))) ?? options[0];
}
export function collect(s,place) {
  if (!s.found?.includes(place.id) || !available(s,place)) return s;
  const id=findAt(place), f=s.field ?? {bag:{},case:[],picked:{}};
  return {...s,field:{...f,latest:id,bag:{...f.bag,[id]:count(s,id)+1},picked:{...f.picked,[place.id]:s.sol}}};
}
export function arrange(s,id,action) {
  if (!specimens.includes(id) || !count(s,id)) return s;
  const field={...s.field};
  delete field.latest;
  if (action==='stand') {
    if (field.stand===id) delete field.stand;
    else field.stand=id;
  } else {
    if (s.sol<2) return s;
    if (action==='case' && !field.case.includes(id)) field.case=[...field.case,id];
    else if (action==='gift' && id==='glass' && !s.memories.includes('windows')) s=remember(s,'windows');
    else return s;
    field.bag={...field.bag,[id]:count(s,id)-1};
    if (!field.bag[id] && field.stand===id) delete field.stand;
  }
  return {...s,field};
}
export function validField(s) {
  const f=s.field;
  if (f===undefined) return !s.memories.includes('windows');
  const record=x=>!!x && typeof x==='object' && !Array.isArray(x);
  return record(f) && record(f.bag) && record(f.picked) && Array.isArray(f.case)
    && f.case.length===new Set(f.case).size && f.case.every(id=>specimens.includes(id))
    && Object.entries(f.bag).every(([id,n])=>specimens.includes(id) && Number.isSafeInteger(n) && n>=0)
    && Object.entries(f.picked).every(([id,n])=>Object.hasOwn(sites,id) && Number.isSafeInteger(n) && n>0 && n<=s.sol)
    && [f.latest,f.stand].every(id=>id===undefined || (specimens.includes(id) && count(s,id)>0));
}
