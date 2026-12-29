import { z } from 'zod';
const positive = z.number().int().positive();
const optional = z.string().nullish();
const media = z.object({
  id: positive,
  idMal: positive.nullish(),
  title: z.object({
    english: optional,
    romaji: z.string().min(1),
    native: optional,
  }),
  seasonYear: positive.nullish(),
  format: optional,
  status: optional,
  episodes: z.number().int().nonnegative().nullish(),
  genres: z.array(z.string()),
  coverImage: z.object({ large: optional }).nullish(),
  averageScore: z.number().int().nullish(),
  nextAiringEpisode: z
    .object({ airingAt: positive, episode: positive })
    .nullish(),
});
const local = z.object({
  id: positive,
  anilist_id: positive,
  title_ukrainian: optional,
  has_ukrainian_dub: z.boolean().nullish(),
  dubbing_studios: z.array(z.object({ name: z.string() })).nullish(),
});
async function get(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok)
    throw Error(
      'HTTP ' +
        res.status +
        ' retry-after ' +
        (res.headers.get('retry-after') ?? 'unknown')
    );
  return res.json();
}
export async function syncTitle(db, id, request = get) {
  positive.parse(id);
  const result = await request('https://graphql.anilist.co', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query:
        'query($id:Int!){Media(id:$id,type:ANIME){id idMal title{english romaji native} seasonYear format status episodes genres averageScore coverImage{large} nextAiringEpisode{airingAt episode}}}',
      variables: { id },
    }),
  });
  const m = media.parse(result.data?.Media);
  if (m.id !== id) throw Error('AniList ID mismatch');
  let uk;
  try {
    const { items } = await request(
      'https://api.anihub.in.ua/anime?anilist_id=' + id
    );
    const matches = items.filter((x) => x.anilist_id === id);
    if (matches.length === 1) uk = local.parse(matches[0]);
  } catch (e) {
    console.warn(
      'AniHub unavailable for',
      id,
      e instanceof z.ZodError ? 'invalid schema' : e.message
    );
  }
  // Never overwrite a good localization with an outage or an ambiguous match.
  const { rows } = await db.query(
    `INSERT INTO of_anime
 (anilist_id,mal_id,title_en,title_romaji,title_native,year,format,status,episodes,genres,poster,score,next_airing,next_episode,anihub_id,title_uk,teams,has_ukrainian_content,uk_synced_at)
 VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,to_timestamp($13),$14,$15,$16,$17,$18,CASE WHEN $15::int IS NOT NULL THEN now() END)
 ON CONFLICT(anilist_id) DO UPDATE SET
 (mal_id,title_en,title_romaji,title_native,year,format,status,episodes,genres,poster,score,next_airing,next_episode,synced_at)=
 (excluded.mal_id,excluded.title_en,excluded.title_romaji,excluded.title_native,excluded.year,excluded.format,excluded.status,excluded.episodes,excluded.genres,excluded.poster,excluded.score,excluded.next_airing,excluded.next_episode,now()),
 anihub_id=coalesce(excluded.anihub_id,of_anime.anihub_id),
 title_uk=coalesce(excluded.title_uk,of_anime.title_uk),
 teams=CASE WHEN excluded.anihub_id IS NULL THEN of_anime.teams ELSE excluded.teams END,
 has_ukrainian_content=coalesce(excluded.has_ukrainian_content,of_anime.has_ukrainian_content),
 uk_synced_at=coalesce(excluded.uk_synced_at,of_anime.uk_synced_at)
 RETURNING id,title_en,anilist_id,anihub_id`,
    [
      id,
      m.idMal,
      m.title.english || m.title.romaji,
      m.title.romaji,
      m.title.native,
      m.seasonYear,
      m.format,
      m.status,
      m.episodes,
      m.genres,
      m.coverImage?.large,
      m.averageScore,
      m.nextAiringEpisode?.airingAt,
      m.nextAiringEpisode?.episode,
      uk?.id,
      uk?.title_ukrainian,
      uk?.dubbing_studios?.map((s) => s.name) ?? [],
      uk?.has_ukrainian_dub,
    ].map((v) => v ?? null)
  );
  return { ...rows[0], localized: !!uk };
}
