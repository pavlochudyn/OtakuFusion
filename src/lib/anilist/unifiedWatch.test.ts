import { it, expect } from 'vitest';
import { mapAniListMediaToAnimeDetails } from './mapAniListMedia';
it('builds a watch page with season links, cast and trailer', () => {
  const { data } = mapAniListMediaToAnimeDetails({
    id: 147105,
    trailer: { site: 'youtube', id: 'rc26AwBXlUE' },
    characters: {
      nodes: [
        {
          name: { full: 'Coco' },
          image: { large: 'https://example.com/coco' },
        },
      ],
    },
    relations: {
      nodes: [
        { id: 2, type: 'ANIME' },
        { id: 3, type: 'MANGA' },
      ],
      edges: [
        { relationType: 'SEQUEL', node: { id: 2, type: 'ANIME' } },
        { relationType: 'ADAPTATION', node: { id: 3, type: 'MANGA' } },
      ],
    },
  });
  expect(data.seasonIds).toEqual([2]);
  expect(data.related_data.map((x) => x.id)).toEqual(['2']);
  expect(data.characters?.[0].name).toBe('Coco');
  expect(data.trailerId).toBe('rc26AwBXlUE');
});
it('passes the official services on to the watch page', () => {
  const { data } = mapAniListMediaToAnimeDetails({
    id: 5,
    externalLinks: [
      { type: 'STREAMING', url: 'https://www.crunchyroll.com/x' },
    ],
  });
  expect(data.services?.map((s) => s.name)).toEqual(['Crunchyroll']);
});
it('omits unsupported embeds and missing pictures', () => {
  const { data } = mapAniListMediaToAnimeDetails({
    id: 5,
    trailer: { site: 'youtube', id: '../bad' },
    characters: { nodes: [{ name: { full: 'Test' } }] },
  });
  expect(data.trailerId).toBeUndefined();
  expect(data.characters).toEqual([]);
});
