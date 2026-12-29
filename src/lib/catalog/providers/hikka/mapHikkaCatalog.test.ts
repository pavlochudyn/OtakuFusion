import { it, expect } from 'vitest';
import { pickDefaultHikkaCatalog } from './mapHikkaCatalog';
import type { HikkaWatchV2Response } from './hikkaTypes';
const episodes = [{ episode: 1, video_url: 'https://example.com/1' }];
const catalog = (names: string[]): HikkaWatchV2Response => ({
  ashdi: {
    lang: 'uk',
    type: 'team-iframe',
    teams: Object.fromEntries(names.map((name) => [name, { episodes }])),
  },
});
it('does not present subtitles as dubs', () => {
  const pick = pickDefaultHikkaCatalog(
    catalog([
      'Glass Moon SUB',
      'InariSUB',
      'Team | Cубтитри',
      'Клан Кайзоку',
      'Subaru',
    ])
  );
  expect(pick?.availableTeams.map((t) => t.team)).toEqual([
    'Клан Кайзоку',
    'Subaru',
  ]);
});
it('skips subtitle-only sources when another offers a dub', () => {
  const sub = catalog(['Team SUB']);
  expect(pickDefaultHikkaCatalog(sub)).toBeNull();
  expect(
    pickDefaultHikkaCatalog({ ...sub, moon: catalog(['Voice']).ashdi })?.source
  ).toBe('moon');
});
