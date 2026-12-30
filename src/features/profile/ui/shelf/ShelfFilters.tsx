'use client';
import { useTranslation } from '@/i18n/useTranslation';
import { colors, statuses } from '@/features/watch/lib/list';
import { localizeGenreName } from '@/i18n/localize-genre';
import type { LibraryRow } from './useLibraryCards';

export type ShelfFilter = { status: string; format: string; genre: string };

export function ShelfFilters({
  data,
  pending,
  filter,
  onChange,
}: {
  data: LibraryRow[];
  pending: boolean;
  filter: ShelfFilter;
  onChange: (change: Partial<ShelfFilter>) => void;
}) {
  const { t } = useTranslation('common');
  return (
    <aside>
      <div className="way-switch" role="group" aria-label={t('lists.status')}>
        {(['All', ...statuses] as const).map((s) => (
          <button
            key={s}
            aria-pressed={filter.status === s}
            onClick={() => onChange({ status: s })}
          >
            {s !== 'All' && <i style={{ background: colors[s] }} />}
            {t(s === 'All' ? 'lists.all' : 'lists.' + s)}
            <small>
              {s === 'All'
                ? data.length
                : data.filter((r) => r.status === s).length}
            </small>
          </button>
        ))}
      </div>
      {(
        [
          ['format', data.map((r) => r.anime?.tvInfo?.showType || '')],
          ['genre', data.flatMap((r) => r.anime?.genres ?? [])],
        ] as const
      ).map(([name, values]) =>
        !values.some(Boolean) && pending ? (
          <div key={name} className="facet-bone" />
        ) : (
          values.some(Boolean) && (
            <details
              open={window.matchMedia('(min-width: 801px)').matches}
              key={name}
            >
              <summary>{t('browse.' + name)}</summary>
              {[...new Set(values.filter(Boolean))].sort().map((v) => (
                <button
                  key={v}
                  aria-pressed={filter[name] === v}
                  onClick={() =>
                    onChange({ [name]: filter[name] === v ? '' : v })
                  }
                >
                  {name === 'genre' ? localizeGenreName(v, t) : v}
                </button>
              ))}
            </details>
          )
        )
      )}
    </aside>
  );
}
