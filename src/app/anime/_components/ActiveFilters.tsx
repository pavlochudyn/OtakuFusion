'use client';
import { X } from 'lucide-react';
import { useTranslation } from '@/i18n/useTranslation';
import { localizeGenreName } from '@/i18n/localize-genre';
import type { ActiveFilter, CatalogParams } from '../filters';

/** What narrows the list right now. Each chip removes its own filter. */
export function ActiveFilters({
  filters,
  onChange,
}: {
  filters: ActiveFilter[];
  onChange: (change: Partial<CatalogParams>) => void;
}) {
  const { t } = useTranslation('common');
  if (!filters.length) return null;
  function label({ key, value }: ActiveFilter) {
    if (key === 'uk') return t('audit.uk');
    if (key === 'adult')
      return t(value === 'true' ? 'browse.ageOnly' : 'browse.ageSafe');
    if (key === 'genre') return localizeGenreName(value, t);
    if (key === 'q') return '«' + value + '»';
    if (key === 'year') return value;
    return t('browse.' + value, { defaultValue: value });
  }
  return (
    <div className="active-filters">
      {filters.map((filter) => {
        const name = label(filter);
        return (
          <button
            key={filter.key + filter.value}
            type="button"
            aria-label={t('browse.removeFilter', { name })}
            onClick={() => onChange(filter.clear)}
          >
            <span>{name}</span>
            <X size={14} aria-hidden />
          </button>
        );
      })}
      {filters.length > 1 && (
        <button
          type="button"
          className="clear-filters"
          onClick={() =>
            onChange(
              Object.assign({}, ...filters.map((f) => f.clear), { genre: '' })
            )
          }
        >
          {t('browse.clearAll')}
        </button>
      )}
    </div>
  );
}
