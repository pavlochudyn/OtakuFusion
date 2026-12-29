import { it, expect } from 'vitest';
import { groupDubs, dubSelection } from './dub-groups';
const options = [
  { team: 'Glass Moon', source: 'ashdi', token: 'a' },
  { team: 'Other', source: 'moon', token: 'b' },
  { team: 'GlassMoon', source: 'moon', token: 'c' },
];
it('combines spelling variants and removes repeated tokens', () => {
  const groups = groupDubs([...options, options[0]]);
  expect(groups.map((g) => g.name)).toEqual(['Glass Moon', 'Other']);
  expect(groups[0].sources.map((s) => s.token)).toEqual(['a', 'c']);
});
it('matches only known translated aliases', () => {
  expect(
    groupDubs(
      ['Clan Kaizoku', 'Клан Кайзоку', 'Kaizoku'].map((team, i) => ({
        team,
        source: 'moon',
        token: String(i),
      }))
    )
  ).toHaveLength(2);
});
it('uses a backup only within the selected team and stops when exhausted', () => {
  expect(dubSelection(options, null, 'a', []).backup?.token).toBe('c');
  const result = dubSelection(options, 'glassmoon', 'b', ['a']);
  expect(result.current?.token).toBe('c');
  expect(result.backup).toBeUndefined();
  expect(dubSelection(options, 'other', 'a', []).backup).toBeUndefined();
});
it('does not reuse episode tokens when switching episodes', () => {
  expect(
    dubSelection([{ ...options[2], token: 'next' }], 'glassmoon', null, ['a'])
      .current?.token
  ).toBe('next');
});
