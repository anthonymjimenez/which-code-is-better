// The saved choices of someone writing a review correctly first time.
import { stepsOf } from '../js/reviews.js';
export const written = r => stepsOf(r).map(step => ({ verdict: `v${r.verdict === 'approve' ? 0 : 1}`, line: `l${r.line}`, input: 'i1', expected: 'e1', fix: `f${r.fix}` })[step]);
