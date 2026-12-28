// Small DOM helpers. All content goes in as text, never as HTML.
import { fill } from './script.js';
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('aria-') || k.startsWith('data-') || k === 'role' || k === 'for') node.setAttribute(k, v);
    else node[k] = k === 'value' ? v : fill(v);
  }
  node.append(...children.flat().filter(c => c !== null && c !== undefined && c !== false).map(fill));
  return node;
}
export const text = (tag, className, textContent) => el(tag, { className, textContent });
export function button(label, onclick, className = '') {
  return el('button', { type: 'button', textContent: label, onclick, className });
}
export function bar(value, total, tone = '') {
  const fill = el('span');
  fill.style.width = `${total ? Math.round((100 * value) / total) : 0}%`;
  return el('div', { className: `bar ${tone}`, 'aria-hidden': 'true' }, fill);
}
export const statRow = (name, value, total, label, tone) =>
  el('div', { className: 'stat-row' }, text('span', '', name), bar(value, total, tone), text('span', 'mono', label));
