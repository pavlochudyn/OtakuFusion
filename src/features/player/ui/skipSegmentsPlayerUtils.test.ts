import { it, expect } from 'vitest';
import { cuesFor, clock } from './skipSegmentsPlayerUtils';
const op = { kind: 'op', start: 2, end: 12, duration: 100 };
const ed = { kind: 'ed', start: 80, end: 95, duration: 100 };
it('keeps provider cues, fills missing cues and preserves post-credit footage', () => {
  expect(
    cuesFor({ intro: { start: 0, end: 10 }, outro: null }, 100, [op, ed]).map(
      (c) => c.title
    )
  ).toEqual(['00:00 – 00:10', '01:20 – 01:35']);
  expect(clock(3605)).toBe('1:00:05');
});
it('ignores different cuts and invalid intervals', () => {
  expect(
    cuesFor(
      { intro: { start: -1, end: 3 }, outro: { start: 32, end: Infinity } },
      150,
      [op, ed]
    )
  ).toEqual([]);
  expect(cuesFor(undefined, NaN, [op])).toEqual([]);
});
it('never overlaps an existing ending with a fallback opening', () => {
  expect(
    cuesFor({ intro: null, outro: ed }, 100, [{ ...op, end: 88 }]).map(
      (c) => c.kind
    )
  ).toEqual(['outro']);
});
