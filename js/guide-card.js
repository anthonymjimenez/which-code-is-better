import { el, text } from './ui.js';
import { t } from './script.js';
import { crew } from './crew.js';
import { icon } from './icons.js';
import { sfx } from './sfx.js';

const button = (cls,onclick,...content) => el('button',{type:'button',className:cls,onclick},...content);
export function guideCard(lead,follow,inline=false) {
  const msg=lead.message;
  const quote=msg && el('blockquote',{},
    text('small','',t('guide.intercept')+'  /  '+crew[msg.who][0]+' → '+crew[msg.to][0]),msg.line);
  const card=el('aside',{className:'ai-card','data-lead':lead.id,'aria-label':t('ui.perfect.ai')},
    !inline && el('header',{},el('i',{'aria-hidden':'true'}),text('strong','',t('ui.perfect.ai'))),
    quote,lead.line && el('p',{},lead.line),
    follow && (lead.onMap && !inline
      ? button('ai-follow ai-route',follow,icon('compass',17),t('guide.map'),icon('arrow',16))
      : button('ai-follow',follow,lead.label,icon('arrow',16))));
  return card;
}

// Keep one conversation open. Room changes and phone use never queue missed messages.
export function guideChannel(follow) {
  const dock=el('div',{className:'ai-dock','aria-live':'polite'});
  let current='', timer, fold;
  const heard=new Set();
  function hide() {
    clearTimeout(timer); clearTimeout(fold);
    current='';
    dock.replaceChildren();
  }
  function show(lead,delay=650) {
    if (!lead || lead.quiet) return hide();
    const key=lead.id+'/'+lead.action;
    if (current===key) return;
    hide();
    current=key;
    function reveal() {
      if (!dock.isConnected) return;
      if (document.hidden) { timer=setTimeout(reveal,700); return; }
      const card=guideCard(lead,lead.action==='seat' ? null : follow);
      const close=button('ai-fold',()=>collapse(true),icon('minus',16));
      close.setAttribute('aria-label',t('guide.hide'));
      card.querySelector('header').append(close);
      const compact=button('ai-peek',()=>expand(true),el('i',{'aria-hidden':'true'}),lead.label,icon('plus',14));
      compact.setAttribute('aria-label',t('guide.show')+' · '+lead.label);
      function collapse(focus) {
        clearTimeout(fold);
        if (lead.action==='seat') { dock.replaceChildren(); return; }
        dock.replaceChildren(compact);
        if (focus) compact.focus({preventScroll:true});
      }
      function expand(focus) {
        dock.replaceChildren(card);
        if (focus) close.focus({preventScroll:true});
        else fold=setTimeout(()=>{
          if (!card.matches(':hover,:focus-within')) collapse(false);
        },lead.action==='seat'?6500:lead.message?16000:12000);
      }
      if (heard.has(key)) return collapse(false);
      heard.add(key);
      expand(false);
      if (lead.action!=='seat') sfx(lead.message?'intercept':'whisper');
    }
    timer=setTimeout(reveal,delay);
  }
  return {dock,show,hide};
}
