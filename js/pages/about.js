import { el, text } from '../ui.js';

export function about() {
  return el('div', { className: 'center stack' },
    text('h1', '', 'About'),
    text('p', 'dim', 'A code review game. You are the last senior reviewer on Mars, and the station runs on JavaScript somebody has to approve.'),
    text('p', 'dim', 'Every piece of code is tested: the better version passes a check that the weaker one fails.'),
    text('p', 'muted', 'You can play without an account. Sign in to keep your story on every device.'),
    el('a', { className: 'button primary', href: '#/computer', textContent: 'Back to your desk' }));
}
