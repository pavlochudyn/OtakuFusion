import { dubKey } from '@/features/watch/lib/dub-groups';
type Team = { name: string; titles: number };
export function selectTeams(
  all: Team[],
  params: Record<string, string | string[] | undefined>
) {
  const q = typeof params.q === 'string' ? params.q.trim().slice(0, 100) : '';
  const selected =
    typeof params.team === 'string' ? params.team.slice(0, 100) : '';
  const sort = selected
    ? ['year', 'title', 'updated'].includes(String(params.sort))
      ? String(params.sort)
      : 'score'
    : params.sort === 'title'
      ? 'title'
      : 'titles';
  const page = Math.min(
    10000,
    Math.max(1, parseInt(String(params.page), 10) || 1)
  );
  const match = selected
    ? (all.find((x) => x.name === selected) ??
      all.find((x) => dubKey(x.name) === dubKey(selected)))
    : null;
  const rows = selected
    ? match
      ? [match]
      : []
    : all.filter((x) => !q || dubKey(x.name).includes(dubKey(q)));
  if (sort === 'title') rows.sort((a, b) => a.name.localeCompare(b.name, 'uk'));
  const pages = Math.max(1, Math.ceil(rows.length / 8));
  const current = selected ? page : Math.min(page, pages);
  return {
    q,
    selected,
    sort,
    page: current,
    pages,
    total: rows.length,
    rows: selected ? rows : rows.slice((current - 1) * 8, current * 8),
  };
}
