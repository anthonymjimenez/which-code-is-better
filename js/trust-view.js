import { el, text } from './ui.js';
import { crew, reached } from './shift.js';
import { crewRead, remembers, readyToSpeak } from './relationships.js';
import { icon } from './icons.js';
import { sfx } from './sfx.js';

export const available = s => reached(s,'huddle');
export const orb = () => el('span',{className:'orb','aria-hidden':'true'},el('b'),el('i',{},'✦'),el('i',{},'✧'),el('i',{},'✦'));
const div = (name,...kids) => el('div',{className:'pai-'+name},...kids);
const strong = t => el('strong',{},t);
const tag = t => text('small','pai-tag',t);
const portrait = who => el('img',{alt:'',src:'img/crew-'+who+'.jpg'});
const name = id => crew[id][0];
const delta = n => text('span',n<0?'pai-neg':'pai-pos', n ? (n>0?'+':'−')+Math.abs(n):'—');
const button = (name,onclick,...kids) => el('button',{type:'button',className:'pai-'+name,onclick},...kids);
const track = value => div('track',el('i',{style:'width:'+value+'%'}));
const score = n => div('dial',el('b',{},String(n)),el('small',{},'/ 100'));
function summary(s,p) {
  if (p.who==='marcus') {
    if (remembers(s,'quote') && !remembers(s,'apology')) return 'He thinks Jo betrayed him. A conversation with you could save their friendship.';
    if (remembers(s,'order')) return 'He’s doing what you asked. Don’t mistake his silence for agreement.';
    if (remembers(s,'bridge')) return 'He’ll back you in public. Having a second name next to his made the difference.';
  }
  if (p.who==='jo' && remembers(s,'quote') && !remembers(s,'apology')) return 'She’s worried about losing a friend over a message she never shared.';
  if (p.who==='pim' && remembers(s,'sign') && !reached(s,'minutes')) return readyToSpeak(s) ?
    'He’s rehearsing a speech. You might want to give him the floor.' : 'He trusts your signature. He’s still nervous about speaking in front of the whole crew.';
  return p.messages[0].read;
}
function report(s,read) {
  if (remembers(s,'publish')) return '183 reports reopened. My congratulations to the crew on becoming statistically worse overnight.';
  if (remembers(s,'review')) return 'You bought Okafor one lunch break. HAB has marked it as a deadline.';
  if (remembers(s,'quote') && !remembers(s,'apology')) return 'Marcus suspects Jo leaked a DM. I checked. It was us.';
  if (remembers(s,'order')) return 'Instructions clear. Objections down. For reasons of morale I have stopped there.';
  if (remembers(s,'bridge')) return 'Two signatures on the same form. I have upgraded breakfast to a team sport.';
  if (s.cover) return name(read.messages[0].who)+' just wrote to '+name(read.messages[0].to)+'. '+read.messages[0].read;
  return 'They knew you as the intern. I read their private messages so you could meet them properly.';
}

// This view never grants points or advances a job. The only gameplay knowledge
// it conveys is that the lead has actually seen a particular private exchange.
export function perfect(s,api) {
  const ids = Object.keys(crew).filter(id=>id!=='pim'||reached(s,'offer'));
  const read = crewRead(s,ids);
  const node=div('app');
  function render(children,focus=false) {
    node.replaceChildren(...children);
    if (!focus) return;
    node.parentElement.scrollTop=0;
    node.querySelector('button')?.focus({preventScroll:true});
    sfx('take');
  }
  function list(focus) {
    const hero = button('hero',()=>detail(null),score(read.trust),
      div('caption',tag('Crew trust'),strong('What they said'),div('drift',delta(read.trust-read.base),'since first read')),icon('arrow',16));
    hero.style.setProperty('--value',read.trust+'%');
    const rows = read.people.map(p=>button('row',()=>detail(p),portrait(p.who),
      div('caption',strong(name(p.who)),text('small','',p.stance),track(p.trust)),
      div('score',strong(String(p.trust)),delta(p.trust-p.base)),icon('arrow',14)));
    render([div('brand',orb(),div('caption',strong('Perfect AI'),tag('Lead eyes only')),icon('lock',16)),
      hero,el('p',{},report(s,read)),tag('Trust in you  /  '+rows.length+' profiles'),div('rows',rows),
      div('foot','Source · All Slack channels and private DMs. Consent predicted at 100%.')],focus);
  }
  function detail(p) {
    const all=!p, data=p||read;
    const messages=data.messages;
    const analysis=all?report(s,read):summary(s,p);
    const links=read.ties.filter(([a,b])=>all||a===p.who||b===p.who);
    const cards=messages.map(d=>div('dm',
      div('by',portrait(d.who),div('caption',strong(name(d.who)+' → '+name(d.to)),tag(d.id==='first'?(d.who==='pim'?'At the lockers':'First impression'):'Private DM')),d.trust!==0 && delta(d.trust)),
      el('blockquote',{},d.line), (all || d!==messages[0] || analysis!==d.read) && d.id!=='first' && div('annotation',d.read)));
    if (messages.some(d=>d.who==='marcus' && d.id==='first')) api.markRead('marcus');
    render([button('back',()=>list(true),'←','Perfect AI',icon('lock',14)),
      div('profile',all ? orb() : portrait(p.who),div('caption',tag(all?'Station average':crew[p.who][1]),strong(all?'Crew trust':name(p.who))),strong(data.trust+' / 100')),
      track(data.trust),div('drift','First read '+data.base,delta(data.trust-data.base),all?'· mean of '+read.people.length:p.stance),
      div('read',tag('Perfect AI  /  My read'),el('p',{},analysis),
        !all && tag('What matters'),!all && el('p',{},p.priority)),
      tag('Intercepted  /  '+cards.length+(cards.length===1?' message':' messages')),cards[0],
      ...links.map(([a,b,t])=>div('link',tag(name(a)+' + '+name(b)),el('p',{},t))),
      ...cards.slice(1),button('back',()=>list(true),'←','All profiles')],true);
  }
  api.markRead();
  list(false);
  return node;
}

// The first call is a live read of the two coworkers in front of you.
// The same evidence stays available in their full profiles.
export function coaching(s,api,profiles) {
  const node=div('app');
  node.classList.add('pai-coach');
  const {people}=crewRead(s,['jo','marcus']);
  const heading=div('brand',orb(),div('caption',strong('Perfect AI'),tag('Private  /  Shift lead')),icon('lock',16));
  const row=(p,act)=>button('row',act,portrait(p.who),div('caption',strong(name(p.who)),text('small','',p.stance),track(p.trust)),
    div('score',strong(p.trust),tag('Trust')),icon('arrow',14));
  function open(p) {
    sfx('type');
    if (p.who==='marcus') api.markRead('marcus');
    const msg=p.messages.at(-1);
    const reaction=p.messages.find(d=>d.id==='logFirst'||d.id==='foodFirst');
    node.replaceChildren(button('back',start,'←','Perfect AI'),
      div('profile',portrait(p.who),div('caption',tag(p.stance),strong(name(p.who))),strong(p.trust+' / 100')),
      div('dm',tag('Private  /  '+name(p.who)+' → '+name(msg.to)),el('blockquote',{},msg.line)),
      ...(reaction ? [div('dm',div('by',tag('Just now  /  '+name(p.who)+' → '+name(reaction.to)),delta(reaction.trust)),el('blockquote',{},reaction.line))] : []),
      el('p',{},p.who==='jo'?'Jo counts empty seats. Ask who’s missing before you promise breakfast.':'Marcus signed for the last shortcut. Ask him what it cost. Maybe leave out how I know.'),
      button('cta',()=>api.approachCrew(p.who),'Talk to '+name(p.who),icon('arrow',16)),
      button('back',profiles,'Full crew report'));
    node.parentElement.scrollTop=0;
    node.querySelector('.pai-cta').focus({preventScroll:true});
  }
  function start() {
    node.replaceChildren(heading,
      div('read',strong('Morning, '+s.name+'.'),el('p',{},'I read every private message on the station. I’m your promotion present.')),
      el('p',{},'Friday doubles partners. Currently at war. Tap either trust score to see what they just said about you.'),
      ...people.map(p=>row(p,()=>open(p))),button('back',profiles,'Full crew report',icon('arrow',14)));
    if (node.parentElement) node.parentElement.scrollTop=0;
  }
  start();
  return node;
}

export function fallout(s,api,profiles) {
  const {people}=crewRead(s,['jo','marcus']);
  const heading=div('brand',orb(),div('caption',strong('Perfect AI'),tag('After your call')));
  const cards=people.map(p=>{
    const d=p.messages.find(x=>x.id===s.cover);
    return div('dm',div('by',portrait(p.who),div('caption',strong(name(p.who)+' → '+name(d.to)),tag('Trust in you')),delta(d.trust)),el('blockquote',{},d.line));
  });
  const tip=remembers(s,'bridge')?'They’re talking to each other again. I give it until the next game of doubles.':
    remembers(s,'order')?'Fast work. Marcus has stopped arguing. I would hesitate to call that agreement.':
    'One decision. Two opinions. Mine is that you should see what happened.';
  return div('app',heading,el('p',{},tip),cards,
    button('cta',api.showMap,'Follow '+(s.cover==='manual'?'Jo':'Marcus')+' on the map',icon('compass',17)),
    button('back',profiles,'Full crew report'));
}
