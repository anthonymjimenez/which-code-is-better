// Lesson quiz progress, derived from the attempt log.
export const isLesson = a => a.kind === 'lq';

// A lesson is complete once the latest answer to each of its questions is right.
export function lessonStats(lessons, attempts) {
  const latest = new Map();
  for (const a of [...attempts].sort((x, y) => x.at - y.at)) if (isLesson(a)) latest.set(a.evalId, a);
  const each = lessons.map(l => {
    const answered = l.questions.filter(q => latest.has(q.id)).length;
    const right = l.questions.filter(q => latest.get(q.id)?.correct).length;
    return { lesson: l, answered, right, done: right === l.questions.length };
  });
  return { latest, each, done: each.filter(x => x.done).length, next: each.find(x => !x.done)?.lesson };
}

export const lessonFor = (lessons, category) => lessons.find(l => l.practice.includes(category));
