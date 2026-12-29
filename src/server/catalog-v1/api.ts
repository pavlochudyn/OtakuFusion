import { z } from 'zod';
export type Database = {
  query: (
    sql: string,
    args?: unknown[]
  ) => Promise<{ rows: Record<string, unknown>[] }>;
};
const num = z
  .string()
  .regex(/^[1-9]\d{0,9}$/)
  .transform(Number)
  .pipe(z.number().max(2147483647));
const word = z.string().trim().min(1).max(100);
const paging = {
  page: num.pipe(z.number().max(10000)).optional(),
  limit: num.pipe(z.number().max(50)).optional(),
};
const filters = z
  .object({
    ...paging,
    q: word.optional(),
    genre: word.optional(),
    team: word.optional(),
    year: num.optional(),
    anilist_id: num.optional(),
    mal_id: num.optional(),
    anihub_id: num.optional(),
    uk: z.enum(['true', 'false']).optional(),
    sort: z.enum(['title', 'score', 'updated']).optional(),
  })
  .strict();
const error = (status: number, error: string) =>
  Response.json({ error }, { status });
export async function catalogResponse(
  db: Database,
  path: string[],
  params: URLSearchParams
) {
  const [section, id, sub] = path;
  const input = Object.fromEntries(params);
  const ok = (body: unknown) =>
    Response.json(body, { headers: { 'Cache-Control': 'public, max-age=30' } });
  const invalid = () => error(400, 'invalid_parameters');
  const missing = () => error(404, 'not_found');
  if (Object.keys(input).length !== params.size) return invalid();
  if (path.length === 1 && (section === 'genres' || section === 'teams')) {
    if (params.size) return invalid();
    const { rows } = await db.query(
      'SELECT name,count(*)::int AS titles FROM of_anime CROSS JOIN LATERAL unnest(' +
        section +
        ') AS name GROUP BY name ORDER BY titles DESC,name'
    );
    return ok({ items: rows });
  }
  if (section !== 'anime' && section !== 'schedule') return missing();
  if (id) {
    if (section !== 'anime' || path.length > 3 || (sub && sub !== 'tracks'))
      return missing();
    if (!num.safeParse(id).success) return invalid();
    const episode = params.get('episode');
    if (
      params.size &&
      (!sub || params.size !== 1 || !num.safeParse(episode).success)
    )
      return invalid();
    const { rows } = await db.query('SELECT * FROM of_anime WHERE id=$1', [id]);
    if (!rows.length) return missing();
    if (!sub) return ok(rows[0]);
    const result = await db.query(
      'SELECT episode,lang,kind,provider,team,state,checked_at FROM of_episode_tracks WHERE anime_id=$1' +
        (episode ? ' AND episode=$2' : '') +
        ' ORDER BY episode,lang,kind,provider,team',
      episode ? [id, episode] : [id]
    );
    return ok({ items: result.rows });
  }
  const parsed = filters.safeParse(input);
  if (!parsed.success) return invalid();
  const f = parsed.data;
  const args: unknown[] = [];
  const bind = (v: unknown) => '$' + args.push(v);
  const where: string[] = [];
  if (f.q)
    where.push(
      "strpos(lower(concat_ws(' ',title_en,title_uk,title_romaji,title_native)),lower(" +
        bind(f.q) +
        '))>0'
    );
  for (const key of ['year', 'anilist_id', 'mal_id', 'anihub_id'] as const)
    if (f[key]) where.push(key + '=' + bind(f[key]));
  if (f.uk) where.push('has_ukrainian_content=' + bind(f.uk === 'true'));
  if (f.genre) where.push(bind(f.genre) + '=ANY(genres)');
  if (f.team) where.push(bind(f.team) + '=ANY(teams)');
  if (section === 'schedule') where.push('next_airing>=now()');
  const order =
    section === 'schedule'
      ? 'next_airing'
      : f.sort === 'score'
        ? 'score DESC NULLS LAST'
        : f.sort === 'updated'
          ? 'synced_at DESC'
          : 'title_en';
  const page = f.page ?? 1,
    limit = f.limit ?? 20;
  const cond = where.length ? ' WHERE ' + where.join(' AND ') : '';
  const { rows } = await db.query(
    'SELECT count(*)::int AS total FROM of_anime' + cond,
    [...args]
  );
  const items = await db.query(
    'SELECT * FROM of_anime' +
      cond +
      ' ORDER BY ' +
      order +
      ',id LIMIT ' +
      bind(limit) +
      ' OFFSET ' +
      bind((page - 1) * limit),
    args
  );
  return ok({ total: rows[0].total, page, limit, items: items.rows });
}
