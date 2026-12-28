import { guideCard } from './guide-card.js';
import { t } from './script.js';
import { portraitPath } from './bubble.js';
import { el, text } from './ui.js';
import { crew, rooms, roster } from './sim.js';
import { person, yourStyle } from './trust.js';
import { icon } from './icons.js';
import { sfx } from './sfx.js';
import { now } from './clock.js';

export const orb = () => el('span',{className:'orb','aria-hidden':'true'});
const div = (name,...kids) => el('div',{className:'pai-'+name},...kids);
const strong = t => el('strong',{},t);
const tag = t => text('small','pai-tag',t);
const portrait = (who,mood) => el('img',{alt:'',src:portraitPath(who,mood)});
const name = id => crew[id][0];
const delta = n => text('span',n<0 ? 'pai-neg' : 'pai-pos',n ? (n>0 ? '+' : '−')+Math.abs(n) : '—');
const button = (cls,onclick,...kids) => el('button',{type:'button',className:'pai-'+cls,onclick},...kids);
const track = value => div('track',el('i',{style:'width:'+value+'%'}));

export function perfect(s,api,profile) {
  const node = div('app');
  const ids = Object.keys(crew);
  const people = ids.map(who => person(s,who));
  function render(children,focus) {
    node.replaceChildren(...children.filter(Boolean));
    if (!focus) return;
    node.parentElement.scrollTop = 0;
    node.querySelector('button')?.focus({preventScroll:true});
    sfx('take');
  }
  function list(focus) {
    const where = roster(s,now());
    const rows = people.map(p => button('row',() => detail(p),portrait(p.who,p.mood),
      div('caption',strong(name(p.who)),text('small','',p.stance+' · '+rooms[where[p.who][0]])),
      tag(p.who === s.companion && where[p.who][0] === s.room ? t('ui.with.you') : ''),icon('arrow',14)));
    const lead=api.suggestion?.();
    render([div('brand',orb(),div('caption',strong(t('ui.perfect.ai')),tag(t('ui.lead.eyes.only'))),icon('lock',16)),
      lead && guideCard(lead,api.follow,true),
      (yourStyle(s) ?? t('summary.default')) && div('read',el('p',{},yourStyle(s) ?? t('summary.default'))),div('rows',rows)],focus);
  }
  function detail(p) {
    const visit = () => api.go(roster(s,now())[p.who][0]);
    const cards = p.messages.map(d => div('dm',
      div('by',portrait(d.who),div('caption',strong(name(d.who)+' → '+name(d.to)),tag(d.id === 'first' ? t('ui.first.impression') : t('ui.private.message'))),d.trust !== 0 && delta(d.trust)),
      div('cc',tag(t('ui.cc.nobody')),text('span','print-stamp',t('ui.intercepted'))),el('blockquote',{},d.line),div('annotation','✦ '+d.read)));
    render([button('back',() => list(true),'←',t('ui.perfect.ai'),icon('lock',14)),
      div('profile',portrait(p.who,p.mood),div('caption',tag(crew[p.who][1]),strong(name(p.who))),strong(p.trust+' / 100')),
      track(p.trust),div('drift',t('ui.first.read')+' '+p.base,delta(p.trust-p.base),p.stance),
      div('read',tag(t('ui.what.matters')),el('p',{},p.priority)),
      button('party',visit,t('ui.go.to').replace('{who}',name(p.who)),icon('arrow',14)),
      ...cards],!!node.parentElement);
  }
  if (profile) detail(person(s,profile)); else list(false);
  return node;
}
