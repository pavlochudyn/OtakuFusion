import { genres } from '@/shared/data/genres';
export const choices = {
  sort: [
    'POPULARITY_DESC',
    'TRENDING_DESC',
    'SCORE_DESC',
    'START_DATE_DESC',
    'FAVOURITES_DESC',
    'END_DATE_DESC',
    'updated',
    'title',
    'year',
  ],
  genre: genres,
  format: ['TV', 'MOVIE', 'TV_SHORT', 'OVA', 'ONA', 'SPECIAL', 'MUSIC'],
  status: ['RELEASING', 'FINISHED', 'NOT_YET_RELEASED', 'HIATUS', 'CANCELLED'],
};
/** A title must have every chosen genre, so a long list only finds nothing. */
export const MAX_GENRES = 5;
export type Field = keyof typeof choices;
export const fields = Object.keys(choices) as Field[];
export function parseCatalog(
  raw: Record<string, string | string[] | undefined>
) {
  const result: Partial<
    Record<
      Field | 'q' | 'uk' | 'adult' | 'year_min' | 'year_max' | 'mode',
      string
    >
  > = {};
  for (const key of fields) {
    const v = raw[key];
    if (typeof v !== 'string') continue;
    if (key === 'genre') {
      const list = genreList(v).filter((g) => choices.genre.includes(g));
      if (list.length)
        result.genre = [...new Set(list)].slice(0, MAX_GENRES).join(',');
    } else if (choices[key].includes(v)) result[key] = v;
  }
  if (typeof raw.q === 'string' && raw.q.trim())
    result.q = raw.q.trim().slice(0, 100);
  if (raw.uk === 'true') result.uk = 'true';
  if (raw.adult === 'true' || raw.adult === 'false') result.adult = raw.adult;
  if (raw.mode === 'list' || raw.mode === 'compact') result.mode = raw.mode;
  for (const key of ['year_min', 'year_max'] as const) {
    const y = raw[key];
    if (
      typeof y === 'string' &&
      /^\d{4}$/.test(y) &&
      Number(y) >= 1900 &&
      Number(y) <= 2100
    )
      result[key] = y;
  }
  if (result.year_min && result.year_max && result.year_min > result.year_max)
    [result.year_min, result.year_max] = [result.year_max, result.year_min];
  if (
    localOnly(result) &&
    !['updated', 'year', 'title', 'SCORE_DESC'].includes(result.sort ?? '')
  )
    result.sort = 'updated';
  const page = typeof raw.page === 'string' ? Number(raw.page) : 1;
  return {
    ...result,
    page: Number.isInteger(page) && page >= 1 && page <= 10000 ? page : 1,
  };
}
export function catalogUrl(params: ReturnType<typeof parseCatalog>) {
  const query = new URLSearchParams();
  for (const [key, v] of Object.entries(params))
    if (key !== 'page' && v) query.set(key, String(v));
  if (params.page > 1) query.set('page', String(params.page));
  return '/anime' + (query.size ? '?' + query : '');
}

export function localOnly(p: {
  q?: string;
  uk?: string;
  year_min?: string;
  year_max?: string;
}) {
  return Boolean(p.q || p.uk || p.year_min || p.year_max);
}

export function genreList(value?: string) {
  return value ? value.split(',').filter(Boolean) : [];
}

export function toggleGenre(value: string | undefined, genre: string) {
  const list = genreList(value);
  return (
    list.includes(genre) ? list.filter((g) => g !== genre) : [...list, genre]
  ).join(',');
}

export type ActiveFilter = {
  key: 'q' | 'uk' | 'adult' | 'year' | 'format' | 'status' | 'genre';
  value: string;
  /** Applying this change removes the filter. */ clear: Partial<CatalogParams>;
};

/** Everything that narrows the list, one entry per removable chip. */
export function activeFilters(p: CatalogParams): ActiveFilter[] {
  const list: ActiveFilter[] = [];
  if (p.q) list.push({ key: 'q', value: p.q, clear: { q: '' } });
  if (p.year_min || p.year_max)
    list.push({
      key: 'year',
      value: (p.year_min ?? '…') + '–' + (p.year_max ?? '…'),
      clear: { year_min: '', year_max: '' },
    });
  if (p.uk) list.push({ key: 'uk', value: p.uk, clear: { uk: '' } });
  if (p.adult)
    list.push({ key: 'adult', value: p.adult, clear: { adult: '' } });
  for (const key of ['format', 'status'] as const)
    if (p[key]) list.push({ key, value: p[key], clear: { [key]: '' } });
  for (const value of genreList(p.genre))
    list.push({
      key: 'genre',
      value,
      clear: { genre: toggleGenre(p.genre, value) },
    });
  return list;
}

export type CatalogParams = ReturnType<typeof parseCatalog>;
