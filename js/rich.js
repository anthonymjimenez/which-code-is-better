import { el } from './ui.js';
// Text in which backticks mark code.
export const rich = (tag, className, s) => el(tag, { className }, s.split('`').map((part, i) => (i % 2 ? el('code', { textContent: part }) : part)));
