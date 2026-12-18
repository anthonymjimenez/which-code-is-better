import { el, text, button } from '../ui.js';

export function login({ store, remote, configured, notify, rerender }) {
  const user = store.user();
  const box = (...children) => el('section', { className: 'panel accent-top stack narrow' }, children);
  if (!configured) return box(text('h1', '', 'Log in'),
    text('p', 'dim', 'Accounts are not set up on this copy of the site yet. Your answers are saved in this browser.'),
    el('a', { className: 'button primary', href: '#/today', textContent: 'Practise without an account' }));
  if (!remote) return box(text('h1', '', 'Log in'), text('p', 'dim', 'The sign-in service could not be reached. Check your connection and reload.'));
  if (user) return box(text('h1', '', 'Your account'), text('p', 'dim', user.email),
    text('p', 'muted', store.pending() ? `${store.pending()} answers are waiting to upload.` : 'All answers are saved to your account.'),
    button('Sync now', () => store.sync().then(() => { rerender(); notify('Synced.'); }, () => notify('Could not sync. Your answers are kept here.'))),
    button('Log out', () => remote.signOut().catch(() => notify('Could not log out. Try again.'))));

  const email = el('input', { type: 'email', id: 'email', required: true, autocomplete: 'email' });
  const send = el('button', { className: 'primary', textContent: 'Email me a sign-in link' });
  const status = el('p', { className: 'muted', role: 'status' });
  const form = el('form', { className: 'stack' }, el('label', { for: 'email', textContent: 'Email' }), email, send, status);
  form.onsubmit = async event => {
    event.preventDefault();
    send.disabled = true;
    try {
      await remote.sendLink(email.value);
      status.textContent = 'Check your email, and open the link in this same browser.';
    } catch {
      status.textContent = 'Could not send the link. Wait a minute and try again.';
      send.disabled = false;
    }
  };
  return box(text('h1', '', 'Log in'), text('p', 'muted', 'Keep your answers on every device. No password needed. Answers already in this browser move into your account.'),
    form, el('a', { href: '#/today', textContent: 'Continue without an account' }));
}
