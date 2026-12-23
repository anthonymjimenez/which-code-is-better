// Editable script. Only the keys and destinations control progression.
export const beats = {
  wake: {
    line: 'Psst. {name}? I need to check something before you wake up.',
    mood: 'thinking', replies: [['Open my eyes', 'hello']],
  },
  hello: {
    line: 'Oh, good. You look much more like your photo with those open. I’m Wick. Human Resources.',
    mood: 'happy', replies: [['You’re human?', 'human'], ['Am I late?', 'late']],
  },
  human: {
    line: 'You’re the human. I’m the resource.',
    mood: 'happy', replies: [['Fair enough.', 'job']],
  },
  late: {
    line: 'No. I got here early. I live in that vent.',
    mood: 'surprised', replies: [['Good commute.', 'job']],
  },
  job: {
    line: 'Priya left on the morning ship. Her replacement missed the flight here. Until the next ship, you’re running operations.',
    mood: 'worried', replies: [['When’s the next one?', 'badge']],
  },
  badge: {
    line: 'Twenty-six months. I’ve put “acting” on your badge so it feels shorter.',
    mood: 'happy', replies: [['Take my badge', 'leave']],
  },
  leave: {
    line: 'Commander Okafor’s waiting in Codebase, right through the orange door. Your phone’s by the bed. I’ll get your private office ready.',
    mood: 'happy', replies: [['Thanks, Wick.', 'free']],
  },
};
export const welcome = 'Morning, {name}. Welcome to Codebase. We run the station from here. Did Wick say anything about a private office?';
export const note = ['Orange door. Codebase. Commander Okafor.', 'That was a reminder for me. But you can have it.'];
export const finds = {
  mars: ['The morning ship', 'A white streak curls over the ridge. By the time you find it again, the ship is gone.'],
  panel: ['Fold-down panel', 'You pull. It opens two inches, hits the mattress and shuts. Someone’s pencilled “ample legroom” on the hinge.'],
  rocket: ['A tiny rocket', 'The fins are made of old staff badges. On the bottom, in tiny letters, “Bring this back to Earth for me. — Priya”'],
};
