// Shared with the original edition so a returning player keeps their name.
const BEGUN = 'wcib.begun';
export const begun = () => { try { return localStorage.getItem(BEGUN) === '1'; } catch { return false; } };
export const begin = () => { try { localStorage.setItem(BEGUN, '1'); } catch {} };

// Your name, as the crew and your badge use it. Kept in this browser.
const WHO = 'wcib.name';
export const myName = () => { try { return localStorage.getItem(WHO) ?? ''; } catch { return ''; } };
export const saveName = name => { try { localStorage.setItem(WHO, name.trim()); } catch {} };
