import { it, expect } from 'vitest';
import { kyivReleases } from './kyiv-releases';
it('moves late UTC releases across Kyiv midnight and year boundaries', () => {
  expect(
    kyivReleases('2027-01-01', [
      { releaseDate: '2026-12-31', time: '22:30:00' },
      { releaseDate: '2027-01-01', time: '22:00:00' },
    ])
  ).toEqual([{ releaseDate: '2027-01-01', time: '00:30:00' }]);
});
it('uses daylight saving in summer', () => {
  expect(
    kyivReleases('2026-07-01', [
      { releaseDate: '2026-06-30', time: '21:30:00' },
    ])[0].time
  ).toBe('00:30:00');
});
