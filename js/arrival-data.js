// Editable script. Only the keys and destinations control progression.
import { t } from './script.js';
export const beats = {
  wake: {
    line: t('wake.wake'),
    mood: 'thinking', replies: [[t('wake.wake.reply0'), 'badge']],
  },
  badge: {
    line: t('wake.badge'),
    mood: 'happy', replies: [[t('wake.badge.reply0'), 'leave']],
  },
  leave: {
    line: t('wake.leave'),
    mood: 'happy', replies: [[t('wake.leave.reply0'), 'free']],
  },
};
export const note = [t('wake.phone0'), t('wake.phone1')];
export const finds = {
  mars: [t('find.mars.title'), t('find.mars')],
  panel: [t('find.panel.title'), t('find.panel')],
  rocket: [t('find.rocket.title'), t('find.rocket')],
};

// Meeting Okafor in Codebase. This is the whole briefing.
export const okafor = {
  first: name => 'Two sugars, '+name+'— sorry. You’re the boss now.',
  replies: [['What happened?', 'direct'], ['Get your own coffee.', 'joke']],
  kitchen: 'Wick’s in the kitchen defending a chair with his life.',
  kitchenReply: 'Go to the Kitchen',
};

// What people say if you walk up to them with nothing going on.
export const HELLO = {
  okafor:t('hello.okafor'), jo:t('hello.jo'),
  marcus:t('hello.marcus'), wick:t('hello.wick'),
  sana:t('hello.sana'), hab:t('hello.hab'),
  pim:t('hello.pim'),
};
