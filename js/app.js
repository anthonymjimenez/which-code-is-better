import { t, scriptProblem, setPlayer } from './script.js';
import { openingMix } from './opening-audio.js';
import { game } from './pages/game.js';
import { arrive } from './pages/arrive.js';
import { loadGame, newGame, moveIn } from './sim.js';
import { now } from './clock.js';

const KEY = 'wcib.companions.1';
const main = document.getElementById('main');
const banner = document.getElementById('banner');
const mix = openingMix();

const saveGame = next => {
  try { localStorage.setItem(KEY,JSON.stringify(next)); }
  catch { banner.hidden = false; banner.textContent = t('ui.storage'); }
};
function startOver() {
  main.firstElementChild?.dispose?.();
  for (const key of [KEY, 'wcib.companions.wakeup.1', 'wcib.companions.clockSkew']) localStorage.removeItem(key);
  location.reload();
}
function play(state) {
  setPlayer(state.name);
  saveGame(state);
  main.replaceChildren(game(state,saveGame,mix,startOver));
}
if (scriptProblem()) { banner.hidden = false; banner.textContent = scriptProblem(); }
let saved = null;
try {
  const raw = localStorage.getItem(KEY), loaded = loadGame(raw,now());
  saved = loaded.state;
  // Starting again would overwrite it, so keep a copy of a save we could not read.
  if (loaded.rejected) localStorage.setItem(KEY+'.rejected',raw);
} catch {}
if (saved) play(moveIn(saved,now()));
else main.replaceChildren(arrive(true,a => {
  try { localStorage.removeItem('wcib.companions.wakeup.1'); } catch {}
  play(newGame(a,now()));
},mix));
