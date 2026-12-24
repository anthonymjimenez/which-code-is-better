// Keep the badge name from earlier editions.
const WHO = 'wcib.name';
export const myName = () => { try { return localStorage.getItem(WHO) ?? ''; } catch { return ''; } };
