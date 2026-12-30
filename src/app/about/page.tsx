'use client';
import { useTranslation } from '@/i18n/useTranslation';
import {
  Compass,
  BookOpen,
  Search,
  CirclePlay,
  Bookmark,
  Palette,
  Server,
  Smartphone,
  Code2,
} from 'lucide-react';
import { InfoHero, Contacts } from '@/components/WayInfo';
export default function AboutPage() {
  const { t } = useTranslation('common');
  const heading = (n: number) =>
    t('about.s' + n + 'Title').replace(/^\d+\.\s*/, '');
  return (
    <article className="wi-page">
      <InfoHero />
      <div className="wi-story">
        {[Compass, BookOpen].map((Icon, i) => (
          <section key={i}>
            <h2>
              <Icon size={21} />
              {heading(i + 1)}
            </h2>
            <p>{t('about.s' + (i + 1) + 'Text')}</p>
          </section>
        ))}
      </div>
      <section className="wi-features" id="features">
        <h2>{heading(3)}</h2>
        <ul>
          {[
            Search,
            CirclePlay,
            Bookmark,
            Palette,
            Server,
            Smartphone,
            Code2,
          ].map((Icon, i) => (
            <li key={i}>
              <Icon size={19} />
              {t('about.s3i' + (i + 1))}
            </li>
          ))}
        </ul>
      </section>
      <section className="wi-contact">
        <div>
          <h2>{t('about.cta')}</h2>
          <p>{t('about.outro')}</p>
        </div>
        <Contacts />
      </section>
    </article>
  );
}
