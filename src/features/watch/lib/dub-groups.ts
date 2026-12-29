import type { EpisodesTypes } from '@/shared/types/EpisodesListTypes';
type Source = NonNullable<EpisodesTypes['dubOptions']>[number];
export function dubKey(team: string) {
  const key = team
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s._-]+/gu, '');
  if (key === 'кланкайзоку') return 'clankaizoku';
  if (key === 'glassmoon(gm)') return 'glassmoon';
  return key;
}
export function groupDubs(options: Source[] = []) {
  const byTeam = new Map<
    string,
    { key: string; name: string; sources: Source[] }
  >();
  for (const option of options) {
    const key = dubKey(option.team);
    if (!key || !option.token) continue;
    const group = byTeam.get(key) ?? {
      key,
      name: option.team,
      sources: [] as Source[],
    };
    if (!group.sources.some((s) => s.token === option.token))
      group.sources.push(option);
    byTeam.set(key, group);
  }
  return [...byTeam.values()];
}
export function dubSelection(
  options: Source[] | undefined,
  preferred: string | null,
  defaultToken: string | null,
  failed: string[]
) {
  const groups = groupDubs(options);
  const group =
    groups.find((g) => g.key === preferred) ??
    groups.find((g) => g.sources.some((s) => s.token === defaultToken)) ??
    groups[0];
  const available =
    group?.sources.filter((s) => !failed.includes(s.token)) ?? [];
  return { current: available[0], backup: available[1] };
}
