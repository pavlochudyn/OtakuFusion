'use client';
import { useTranslation } from '@/i18n/useTranslation';
import { Slots } from './RankedCards';
import '../Special.scss';

export function RankingPlaceholder({ top }: { top: boolean }) {
  const { t } = useTranslation('common');
  return (
    <>
      {top && (
        <section aria-hidden className="av-podium">
          <div>
            <article className="rank-bones">
              <i className="way-bone" />
              <i className="way-bone" />
              <i className="way-bone" />
              <i className="way-bone" />
            </article>
            <div className="way-poster way-bone" />
          </div>
          <nav>
            <i style={{ height: 40 }} />
          </nav>
        </section>
      )}
      <section className="av-ranking" aria-busy="true">
        <header>
          <h2>{t(top ? 'nav.top' : 'home.topAiring')}</h2>
        </header>
        <div>
          <Slots />
        </div>
      </section>
    </>
  );
}
