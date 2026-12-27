// Editable script. Only the keys and destinations control progression.
export const beats = {
  wake: {
    line: 'Morning, {name}. Wick, HR. Priya’s replacement missed the ship.',
    mood: 'thinking', replies: [['Who’s covering?', 'badge']],
  },
  badge: {
    line: 'You’re running Operations. I got most of “INTERN” off.',
    mood: 'happy', replies: [['Take my badge', 'leave']],
  },
  leave: {
    line: 'Okafor’s through the orange door. I’ll save you a seat.',
    mood: 'happy', replies: [['Thanks, Wick.', 'free']],
  },
};
export const note = ['Hello, boss. I’m the only one here who reads everything.', 'Okafor’s behind the orange door. He’s rehearsing.'];
export const finds = {
  mars: ['The morning ship', 'A white streak curls over the ridge. By the time you find it again, the ship is gone.'],
  panel: ['Fold-down panel', 'The desk hits the mattress before it’s halfway down. Someone’s stuck a magnet on the back. At least there’s room for pictures.'],
  rocket: ['A tiny rocket', 'The fins are made of old staff badges. On the bottom, in tiny letters, “Bring this back to Earth for me. — Priya”'],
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
  okafor:'I had a speech. Then I remembered we’ve known each other for six months.', jo:'Have you eaten? That wasn’t small talk.',
  marcus:'Everything’s connected to something. I keep a list.', wick:'I keep a list of everyone on shift. I once spent a morning looking for me.',
  sana:'I’ve been up all night. Please pretend I remembered your name.', hab:'Station systems online. Breakfast classified as a developing situation.',
  pim:'Hello. I’ve fixed something. I won’t say what. You’ll notice, or you won’t. That’s the job.',
};
