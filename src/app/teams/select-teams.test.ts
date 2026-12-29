import { expect, it } from 'vitest';
import { selectTeams } from './select-teams';
const data = [
  { name: 'Glass Moon', titles: 739 },
  { name: 'Клан Кайзоку', titles: 336 },
];
it('resolves known aliases to the API spelling', () =>
  expect(selectTeams(data, { team: 'Clan Kaizoku' }).rows).toEqual([data[1]]));
it('normalizes search and clamps directory pages', () =>
  expect(selectTeams(data, { q: 'glassMOON', page: '22' })).toMatchObject({
    page: 1,
    rows: [data[0]],
  }));
it('never loads arbitrary unknown teams', () =>
  expect(selectTeams(data, { team: 'unknown' }).rows).toHaveLength(0));
