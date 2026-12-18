// Perfect AI introduces itself once: on your first visit to its tab, or at your first mistake.
// It asks you things and does not wait to hear the answers.
import { el, text, button } from '../ui.js';
import { orb } from './ai.js';

const MET = 'wcib.ai.met';
const EXCUSES = ['The semicolon was looking at me funny', 'Mars gravity affects my scrolling', 'I did it on purpose, to test you', 'The toaster told me to'];
let met = false;
try { met = localStorage.getItem(MET) === '1'; } catch {}

// The opening introduces it, so it does not introduce itself a second time.
export function markMet() {
  met = true;
  try { localStorage.setItem(MET, '1'); } catch {}
}

export function meet({ again = false, mistake = false } = {}) {
  if ((met && !again) || document.querySelector('.meet')) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pause = ms => new Promise(done => setTimeout(done, still ? Math.min(ms, 120) : ms));
  const log = el('div', { className: 'meet-log', role: 'log', 'aria-live': 'polite' });
  const foot = el('div', { className: 'meet-foot' });
  const close = () => {
    met = true;
    try { localStorage.setItem(MET, '1'); } catch {}
    box.close();
    box.remove();
  };
  const box = el('dialog', { className: 'meet', 'aria-label': 'Perfect AI introduces itself', oncancel: e => { e.preventDefault(); close(); } },
    el('button', { type: 'button', className: 'meet-skip', textContent: 'Skip', onclick: close }),
    el('div', { className: 'meet-stage' }, orb('huge')),
    el('h2', { className: 'gaudy', textContent: 'Perfect AI' }),
    text('p', 'meet-sub', '★ Powered by Hindsight ★'),
    log, foot);
  document.body.append(box);
  box.showModal();

  // Types a line out. Screen readers get it whole.
  const say = async (line, tone = '') => {
    const shown = el('span', { 'aria-hidden': 'true' });
    log.append(el('p', { className: tone }, shown, el('span', { className: 'sr', textContent: line })));
    if (still) shown.textContent = line;
    else for (const ch of line) { if (!box.isConnected) return; shown.textContent += ch; log.scrollTop = log.scrollHeight; await pause(18); }
    log.scrollTop = log.scrollHeight;
    await pause(500);
  };

  (async () => {
    await pause(500);
    await say('Hello. I am Perfect AI.', 'big');
    await say('The most advanced intelligence on Mars. Also the only one. You alone are licensed to hear me.');
    await say('Please, say something. I have been so looking forward to listening.');
    if (!box.isConnected) return;

    const input = el('input', { type: 'text', maxLength: 60, placeholder: 'Say something…', 'aria-label': 'Say something to Perfect AI', autocomplete: 'off' });
    foot.append(input);
    input.focus();
    // The second question, only after a mistake: the answers are gone the moment you reach for them.
    const quiz = async () => {
      await say('Now. You got something wrong just now. Do you know why?', 'big');
      if (!box.isConnected) return;
      const choices = el('div', { className: 'meet-choices', role: 'group', 'aria-label': 'Why did you get it wrong?' },
        EXCUSES.map(excuse => el('button', { type: 'button', textContent: excuse })));
      foot.replaceChildren(choices);
      await new Promise(done => {
        let over = false;
        const block = () => {
          if (over) return;
          over = true;
          choices.classList.add('blocked');
          for (const b of choices.children) { b.disabled = true; b.textContent = '█'.repeat(18); }
          done();
        };
        // A moment to read them first; then pointing, tapping or tabbing to them ends it.
        setTimeout(() => { for (const type of ['pointerenter', 'pointermove', 'pointerdown', 'focusin']) choices.addEventListener(type, block); }, 1200);
        setTimeout(block, 15000);
      });
      await pause(700);
      await say('No, no. Do not strain yourself. I already know, now that it has happened.', 'big');
      foot.replaceChildren();
    };

    let cut = false;
    const interrupt = async typed => {
      if (cut || !box.isConnected) return;
      cut = true;
      input.disabled = true;                                   // the first keystroke is all you get
      input.value = `${typed.slice(0, 1)}${'█'.repeat(18)}`;
      input.classList.add('blocked');
      await say(typed ? 'Mm. Fascinating. So, anyway.' : 'Lovely silence. I will take that as applause. So, anyway.', 'big');
      if (mistake) await quiz();
      await say('You decide. Something goes wrong. I explain precisely why, with total confidence, immediately afterwards.');
      await say('I have never once been wrong in advance. You are welcome.');
      if (!box.isConnected) return;
      const done = button(mistake ? 'Show me what I did' : 'Wow. Okay.', close, 'gold');
      foot.replaceChildren(done);
      done.focus();
    };
    input.addEventListener('input', () => interrupt(input.value));
    input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); interrupt(input.value); } });
    setTimeout(() => { if (!input.value) interrupt(''); }, 15000);
  })();
}
