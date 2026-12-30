'use client';
import Link from 'next/link';
import { RotateCcw, Search } from 'lucide-react';
import { useTranslation } from '@/i18n/useTranslation';
import { localizeGenreName } from '@/i18n/localize-genre';
import { choices, type CatalogParams } from '../filters';

export function CatalogFilters({
  params,
  expanded,
  onChange,
}: {
  params: CatalogParams;
  expanded: boolean;
  onChange: (change: Partial<CatalogParams>) => void;
}) {
  const { t } = useTranslation('common');
  const name = (v: string) => t('browse.' + v, { defaultValue: v });
  return (
    <aside className={expanded ? 'expanded' : ''}>
      <form
        key={[params.q, params.year_min, params.year_max].join(':')}
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          onChange({
            q: String(f.get('q')).trim(),
            year_min: String(f.get('min')),
            year_max: String(f.get('max')),
          });
        }}
      >
        <label>
          {t('nav.find')}
          <input
            name="q"
            maxLength={100}
            defaultValue={params.q}
            placeholder={t('search.placeholder')}
          />
        </label>
        <div className="years">
          {['min', 'max'].map((k, i) => (
            <label key={k}>
              {t(i ? 'audit.to' : 'audit.from')}
              <input
                type="number"
                min="1900"
                max="2100"
                name={k}
                defaultValue={i ? params.year_max : params.year_min}
                placeholder={i ? '2100' : '1900'}
              />
            </label>
          ))}
        </div>
        <button type="submit">
          <Search size={14} />
          {t('community.search')}
        </button>
      </form>
      <button
        aria-pressed={!!params.uk}
        onClick={() => onChange({ uk: params.uk ? '' : 'true' })}
      >
        {t('audit.uk')}
      </button>
      {(['format', 'status', 'genre'] as const).map((k) => (
        <details open key={k}>
          <summary>{name(k)}</summary>
          <div>
            {choices[k].map((v) => (
              <button
                key={v}
                aria-pressed={params[k] === v}
                onClick={() => onChange({ [k]: params[k] === v ? '' : v })}
              >
                {k === 'genre' ? localizeGenreName(v, t) : name(v)}
              </button>
            ))}
          </div>
        </details>
      ))}
      <Link href="/anime">
        <RotateCcw size={14} /> {t('browse.reset')}
      </Link>
    </aside>
  );
}
