import { openingMix } from './opening-audio.js';
import { operations } from './pages/operations.js';
import { newShift, validShift } from './shift.js';
import { avatar } from './avatar.js';
import { myName, begun } from './identity.js';
import { arrive } from './pages/arrive.js';

const main = document.getElementById('main');
const banner = document.getElementById('banner');

// The operations game has its own save and doesn't wait for legacy lesson data or sign-in.
// The original campaign is still available with ?classic=1.
function playShift() {
  const mix = openingMix();
  const key = 'wcib.operations.1';
  const replay = location.hash === '#/arrival';
  let state;
  try { state = JSON.parse(localStorage.getItem(key)); } catch {}
  if (!validShift(state)) state = null;
  const preview = replay && !!state;
  if (!state && !replay && location.hash === '#/office' && begun() && avatar() && myName().trim()) {
    state = newShift({name:myName(),who:avatar()});
  }
  const save = next => {
    try { localStorage.setItem(key,JSON.stringify(next)); }
    catch { banner.hidden = false; banner.textContent = 'Storage unavailable. Reloading will lose this shift.'; }
  };
  const enter = a => {
    state = newShift(a);
    if (preview) {
      history.replaceState(null,'','#/rehearsal');
    } else {
      try { localStorage.removeItem('wcib.wakeup.1'); } catch {}
      history.replaceState(null,'','#/office');
    }
    start();
  };
  function start() {
    const persist = location.hash === '#/rehearsal' ? next => {
      try { sessionStorage.setItem('wcib.replay',JSON.stringify(next)); } catch {}
    } : save;
    persist(state);
    main.replaceChildren(operations(state,persist,mix));
  }
  document.body.classList.add('opening');
  addEventListener('hashchange',() => { main.firstElementChild?.dispose?.(); location.reload(); });
  if (location.hash === '#/rehearsal') {
    try {
      const run = JSON.parse(sessionStorage.getItem('wcib.replay'));
      if (validShift(run)) state = run;
    } catch {}
  }
  if (state && !replay) start();
  else main.replaceChildren(arrive(replay,enter,mix));
}
if (!new URLSearchParams(location.search).has('classic')) playShift();
else import('./classic.js').catch(() => {
  main.textContent = 'Could not load the original game. Please reload to try again.';
});
