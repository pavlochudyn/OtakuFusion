'use client';
import { WaySelect } from '@/components/ui/WaySelect';
import { ErrorState } from '@/components/ui/states/ErrorState';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, use, useOptimistic, useState, useTransition } from 'react';
import { useTranslation } from '@/i18n/useTranslation';
import {
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  SlidersHorizontal,
  ArrowDownWideNarrow,
  Search,
  LayoutGrid,
  List,
  Rows3,
} from 'lucide-react';
import { Card } from '@/features/catalog/ui/Card/Card';
import type { AnimeInfo } from '@/shared/types/GlobalAnimeTypes';
import { localizeGenreName } from '@/i18n/localize-genre';
import { choices, catalogUrl, parseCatalog, localOnly } from './filters';
import './Catalog.scss';
type Params = ReturnType<typeof parseCatalog>;
type Results = Promise<{
  items: AnimeInfo[];
  failed: boolean;
  more: boolean;
  total?: number;
}>;
type CatalogProps = { params: Params; results: Results };

export function Catalog({ params: current, results }: CatalogProps) {
  const { t } = useTranslation('common'),
    router = useRouter();
  const [pending, start] = useTransition();
  const [visible, show] = useState(false);
  const layout = useSearchParams().get('mode');
  const [params, select] = useOptimistic<Params>({
    ...current,
    mode: layout === 'list' || layout === 'compact' ? layout : undefined,
  });
  const { page, mode } = params;
  const key = catalogUrl({ ...params, mode: undefined });
  function update(p: Partial<Params>) {
    const next = parseCatalog({ ...params, ...p, page: String(p.page ?? 1) });
    const url = catalogUrl(next);
    if (url === catalogUrl(params)) return;
    if (p.mode && !pending) {
      window.history.replaceState(null, '', url);
      return;
    }
    start(() => {
      select(next);
      router.push(url, { scroll: false });
    });
  }
  const name = (v: string) => t('browse.' + v, { defaultValue: v });
  return (
    <div className="av-catalog">
      <Link href="/">Aniway</Link>　›　{t('nav.anime')}
      <h1>{t('audit.heading')}</h1>
      <button
        className="filter-toggle"
        aria-expanded={visible}
        onClick={() => show(!visible)}
      >
        <SlidersHorizontal size={16} /> {t('audit.filters')}
      </button>
      <div className="catalog-layout">
        <aside className={visible ? 'expanded' : ''}>
          <form
            key={[params.q, params.year_min, params.year_max].join(':')}
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              update({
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
            onClick={() => update({ uk: params.uk ? '' : 'true' })}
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
                    onClick={() => update({ [k]: params[k] === v ? '' : v })}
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
        <section>
          <header>
            <span>
              {!pending && (
                <Suspense key={key} fallback={null}>
                  <Count results={results} />
                </Suspense>
              )}
            </span>
            <WaySelect
              icon={<ArrowDownWideNarrow size={15} />}
              optionsClassName="catalog-sort-options"
              label={name('sort')}
              value={params.sort ?? choices.sort[0]}
              onChange={(sort) => update({ sort })}
              options={choices.sort
                .filter(
                  (v) =>
                    !localOnly(params) ||
                    ['updated', 'year', 'title', 'SCORE_DESC'].includes(v)
                )
                .map((v) => ({ value: v, label: name(v) }))}
            />
            <div className="catalog-views">
              {(
                [
                  ['compact', Rows3],
                  ['list', List],
                  ['grid', LayoutGrid],
                ] as const
              ).map(([v, Icon]) => (
                <button
                  key={v}
                  aria-label={t('audit.' + v)}
                  aria-pressed={(mode ?? 'grid') === v}
                  onClick={() => update({ page, mode: v })}
                >
                  <Icon size={16} />
                </button>
              ))}
            </div>
          </header>
          {pending ? (
            <Placeholders mode={mode} />
          ) : (
            <Suspense key={key} fallback={<Placeholders mode={mode} />}>
              <Cards params={params} results={results} />
            </Suspense>
          )}
        </section>
      </div>
    </div>
  );
}

function Count({ results }: { results: Results }) {
  const { t } = useTranslation('common');
  const { items, total, failed } = use(results);
  return failed ? null : (total ?? items.length) + ' ' + t('nav.anime');
}

export function Placeholders({ mode }: { mode?: string }) {
  const { t } = useTranslation('common');
  return (
    <div
      className={'av-grid ' + (mode ?? 'grid')}
      aria-busy="true"
      role="status"
      aria-label={t('actions.loading')}
    >
      {Array.from({ length: 15 }, (_, i) => (
        <div key={i} aria-hidden className="catalog-reserve">
          <i />
          <span />
          <span />
        </div>
      ))}
    </div>
  );
}

function Cards({ params, results }: CatalogProps) {
  const { t } = useTranslation('common'),
    router = useRouter();
  const { page, mode } = params;
  const { items, more, failed } = use(results);
  return (
    <>
      <h2 className="sr-only">{t('nav.catalog')}</h2>
      <div className={'av-grid ' + (mode ?? 'grid')}>
        {items.map((anime, i) => (
          <Card
            key={anime.id}
            anime={anime}
            priority={i < 2}
            posterEager={i < 6}
          />
        ))}
      </div>
      {failed ? (
        <ErrorState
          message={t('search.unavailable')}
          onRetry={() => router.refresh()}
        />
      ) : (
        !items.length && (
          <p role="status">
            {t('search.noMatches')}{' '}
            <button onClick={() => router.push('/anime')}>
              {t('browse.reset')}
            </button>
          </p>
        )
      )}
      {!failed && (page > 1 || more) && (
        <nav>
          {page > 1 && (
            <Link
              href={catalogUrl({ ...params, page: page - 1 })}
              aria-label={t('actions.previous')}
            >
              <ChevronLeft />
            </Link>
          )}
          <b>{page}</b>
          {more && (
            <Link
              href={catalogUrl({ ...params, page: page + 1 })}
              aria-label={t('actions.next')}
            >
              <ChevronRight />
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
