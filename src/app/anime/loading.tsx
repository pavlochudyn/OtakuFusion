'use client';
import { useTranslation } from 'react-i18next';
import { Placeholders } from './Catalog';

export default function Loading() {
  const { t } = useTranslation('common');
  return (
    <div className="av-catalog" aria-busy="true">
      Way　›　{t('nav.anime')}
      <h1>{t('audit.heading')}</h1>
      <button className="filter-toggle" disabled>
        {t('audit.filters')}
      </button>
      <div className="catalog-layout">
        <aside aria-hidden>
          <div className="catalog-filter-placeholder" />
        </aside>
        <section>
          <header>
            <span />
          </header>
          <Placeholders />
        </section>
      </div>
    </div>
  );
}
