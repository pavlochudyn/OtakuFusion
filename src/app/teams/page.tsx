import { unstable_cache } from 'next/cache';
import { createCatalog } from '@/server/anivey/catalog';
import { Teams } from './Teams';
import { selectTeams } from './select-teams';
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Params;
}) {
  const { team } = await searchParams;
  const name = typeof team === 'string' ? team.trim().slice(0, 100) : '';
  return name
    ? { title: name, description: `Anime translated by ${name}.` }
    : {
        title: 'Translation teams',
        description: 'Ukrainian dubbing and subtitle teams and their anime.',
      };
}
// searchParams keeps the route request-specific. Cache only the public catalog rows.
const teamList = unstable_cache(
  async (base: string) => createCatalog(base).teams(),
  ['team-list-v1'],
  { revalidate: 600 }
);
const teamPreview = unstable_cache(
  async (base: string, name: string) =>
    createCatalog(base).teamTitles(name, 1, 4, 'score'),
  ['team-preview-v1'],
  { revalidate: 600 }
);
type Params = Promise<Record<string, string | string[] | undefined>>;
export default async function TeamPage({
  searchParams,
}: {
  searchParams: Params;
}) {
  const params = await searchParams;
  const base =
    process.env.ANIVEY_API_URL ||
    (process.env.NODE_ENV === 'development' ? 'http://127.0.0.1:4000' : '');
  const api = base ? createCatalog(base) : null;
  const all = base ? await teamList(base).catch(() => null) : null;
  const { rows, q, sort, page, pages, total, selected } = selectTeams(
    all ?? [],
    params
  );
  const results = await Promise.all(
    rows.map(async (row) => ({
      ...row,
      works: await (
        selected
          ? api!.teamTitles(row.name, page, 24, sort)
          : teamPreview(base, row.name)
      ).catch(() => null),
    }))
  );
  return (
    <Teams
      key={q + ':' + selected}
      rows={results}
      q={q}
      sort={sort}
      page={page}
      pages={pages}
      total={total}
      selected={selected}
      failed={!all}
    />
  );
}
