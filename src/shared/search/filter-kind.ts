export function matchesKind(
  item: { teams?: string[]; tvInfo: { showType: string } },
  kind: string
) {
  if (kind === 'ua') return Boolean(item.teams?.length);
  return !['MOVIE', 'TV'].includes(kind) || item.tvInfo.showType === kind;
}
