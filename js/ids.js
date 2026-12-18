// Every saved answer is a number. These rules say what a number is, so acts cannot collide.
// Act n uses the block starting at (n - 1) * 1000; Act 1 keeps the numbers it has always had.
//   101-199 tickets    201-299 incidents (ticket + 100)    301-399 manual sections    500-599 talks
//   401-450 written reviews    451-499 second looks
//   600-799 things found on the station                    800-899 errands
export const ACT_SPAN = 1000;
export const INCIDENT = 100;

const local = id => id % ACT_SPAN;
export const isIncidentId = id => local(id) > 200 && local(id) < 300;
export const isFindId = id => local(id) >= 600 && local(id) < 900;     // finds and errands
export const isSectionId = id => local(id) > 300 && local(id) < 400;
export const isReviewId = id => local(id) > 400 && local(id) < 500;

const RANGES = { tickets: [101, 199], sections: [301, 399], reviews: [401, 499], talks: [500, 599], errands: [800, 899] };

// Everything wrong with the numbering, as sentences. Empty when the acts are safe to save.
export function idProblems(acts) {
  const problems = [], used = new Set();
  for (const act of acts) {
    const base = (act.id - 1) * ACT_SPAN;
    for (const [kind, [from, to]] of Object.entries(RANGES)) {
      for (const { id } of act[kind] ?? []) {
        if (id < base + from || id > base + to) problems.push(`Act ${act.id}: ${kind} id ${id} is outside ${base + from}-${base + to}.`);
        if (used.has(id)) problems.push(`Id ${id} is used twice.`);
        used.add(id);
      }
    }
  }
  return problems;
}
