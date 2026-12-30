'use client';
import { useTranslation } from '@/i18n/useTranslation';
import { Placeholders } from './_components/CatalogResults';

export default function Loading() {
  const { t } = useTranslation('common');
  return (
    <div className="av-catalog" aria-busy="true">
      Aniway　›　{t('nav.anime')}
      <h1>{t('audit.heading')}</h1>
      <button className="filter-toggle" disabled>
        {t('audit.filters')}
      </button>
      <div className="catalog-layout">
        <aside aria-hidden>
          {[216, 36, 142, 134, 265].map((height) => (
            <div
              key={height}
              className="catalog-filter-placeholder way-bone"
              style={{ height }}
            />
          ))}
        </aside>
        <section>
          <header>
            <span className="way-bone" style={{ width: 110, height: 16 }} />
            <span className="way-bone" style={{ width: 165, height: 36 }} />
          </header>
          <Placeholders />
        </section>
      </div>
    </div>
  );
}
