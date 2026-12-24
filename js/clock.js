// The game's one clock. `?speed=30` makes time run 30 times faster, for testing, and the lead it gains stays in the save's time.
const KEY = 'wcib.companions.clockSkew';
const speed = Math.max(1,Number(new URLSearchParams(globalThis.location?.search ?? '').get('speed')) || 1);
const began = Date.now();
const saved = () => { try { return Number(globalThis.localStorage?.getItem(KEY)) || 0; } catch { return 0; } };
const skew = saved();
export const now = () => { const t = Date.now(); return t + skew + (t-began)*(speed-1); };
if (speed > 1) globalThis.addEventListener?.('pagehide',() => { try { localStorage.setItem(KEY,String(now()-Date.now())); } catch {} });
