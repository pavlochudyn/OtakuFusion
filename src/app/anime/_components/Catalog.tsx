'use client';
import {
  Suspense,
  useOptimistic,
  useRef,
  useState,
  useTransition,
} from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowDownWideNarrow,
  LayoutGrid,
  List,
  Rows3,
  SlidersHorizontal,
} from 'lucide-react';
import { useTranslation } from '@/i18n/useTranslation';
import { WaySelect } from '@/components/ui/WaySelect';
import {
  catalogUrl,
  activeFilters,
  choices,
  localOnly,
  parseCatalog,
  type CatalogParams,
} from '../filters';
import { ActiveFilters } from './ActiveFilters';
import { CatalogFilters } from './CatalogFilters';
import {
  Cards,
  Count,
  Placeholders,
  type CatalogProps,
} from './CatalogResults';
import './Catalog.scss';

export function Catalog({ params: current, results }: CatalogProps) {
  const { t } = useTranslation('common'),
    router = useRouter();
  const [pending, start] = useTransition();
  const [visible, show] = useState(false);
  const layout = useSearchParams().get('mode');
  const [params, select] = useOptimistic<CatalogParams>({
    ...current,
    mode: layout === 'list' || layout === 'compact' ? layout : undefined,
  });
  const { page, mode } = params;
  const key = catalogUrl({ ...params, mode: undefined });
  function update(p: Partial<CatalogParams>) {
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
  const top = useRef<HTMLElement>(null);
  function turnPage(page: number) {
    update({ page });
    top.current?.scrollIntoView();
  }
  const active = activeFilters(params);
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
        {active.length > 0 && <b className="filter-count">{active.length}</b>}
      </button>
      <div className="catalog-layout">
        <CatalogFilters params={params} expanded={visible} onChange={update} />
        <section ref={top}>
          <header>
            <span>
              {!pending && (
                <Suspense key={key} fallback={null}>
                  <Count results={results} narrowed={active.length > 0} />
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
          <ActiveFilters filters={active} onChange={update} />
          {pending ? (
            <Placeholders mode={mode} />
          ) : (
            <Suspense key={key} fallback={<Placeholders mode={mode} />}>
              <Cards params={params} results={results} onPage={turnPage} />
            </Suspense>
          )}
        </section>
      </div>
    </div>
  );
}
