type Title = { title?: string | null; japanese_title?: string | null };
const normalize = (value: string) =>
  value.normalize('NFKC').trim().toLowerCase();
export function libraryItems<T extends Title>(
  items: readonly T[],
  keyword: string,
  alphabetical: boolean
) {
  const q = normalize(keyword);
  const shown = items.filter(
    (x) =>
      !q ||
      [x.title, x.japanese_title].some((v) => v && normalize(v).includes(q))
  );
  return alphabetical
    ? shown.sort((a, b) =>
        (a.title ?? '').localeCompare(b.title ?? '', 'en', { numeric: true })
      )
    : shown;
}
