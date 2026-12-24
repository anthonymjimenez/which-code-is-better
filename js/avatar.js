// Who you are on the station: one of four, picked the first time you walk in. Kept in this browser.

export const AVATARS = ['you1', 'you2', 'you3', 'you4'];
const KEY = 'wcib.avatar';
export const avatar = () => { try { const v = localStorage.getItem(KEY); return AVATARS.includes(v) ? v : null; } catch { return null; } };
