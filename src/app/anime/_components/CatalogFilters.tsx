'use client';
import Link from 'next/link';
import { RotateCcw, Search } from 'lucide-react';
import { useTranslation } from '@/i18n/useTranslation';
import { localizeGenreName } from '@/i18n/localize-genre';
import {
  MAX_GENRES,
  choices,
  genreList,
  toggleGenre,
  type CatalogParams,
} from '../filters';

const ages = [
  ['', 'browse.ageAll'],
  ['false', 'browse.ageSafe'],
  ['true', 'browse.ageOnly'],
] as const;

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
  const selected = genreList(params.genre);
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
            type="search"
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
      <div className="filter-options">
        <button
          type="button"
          role="switch"
          className="filter-switch"
          aria-checked={!!params.uk}
          onClick={() => onChange({ uk: params.uk ? '' : 'true' })}
        >
          {t('audit.uk')}
          <i aria-hidden />
        </button>
        <div role="group" aria-labelledby="filter-age">
          <span id="filter-age">{t('browse.age')}</span>
          <div className="filter-segments">
            {ages.map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={(params.adult ?? '') === value}
                onClick={() => onChange({ adult: value })}
              >
                {t(label)}
              </button>
            ))}
          </div>
        </div>
      </div>
      {(['format', 'status', 'genre'] as const).map((k) => (
        <details open key={k}>
          <summary>
            {name(k)}
            {k === 'genre' && selected.length > 0 && (
              <b className="filter-count">{selected.length}</b>
            )}
          </summary>
          {k === 'genre' && selected.length > 1 && (
            <small>{t('browse.genreHint')}</small>
          )}
          <div>
            {choices[k].map((v) => {
              const genre = k === 'genre';
              const pressed = genre ? selected.includes(v) : params[k] === v;
              return (
                <button
                  key={v}
                  type="button"
                  aria-pressed={pressed}
                  disabled={genre && !pressed && selected.length >= MAX_GENRES}
                  onClick={() =>
                    onChange({
                      [k]: genre
                        ? toggleGenre(params.genre, v)
                        : pressed
                          ? ''
                          : v,
                    })
                  }
                >
                  {genre ? localizeGenreName(v, t) : name(v)}
                </button>
              );
            })}
          </div>
        </details>
      ))}
      <Link href="/anime">
        <RotateCcw size={14} /> {t('browse.reset')}
      </Link>
    </aside>
  );
}
