'use client';
import Image from 'next/image';
import { ExternalLink } from 'lucide-react';
import { useTranslation } from '@/i18n/useTranslation';
import type { OfficialService } from '../../lib/official-services';

const LOGOS: Record<string, string> = {
  // A view box shows only the part of a logo that is readable at this size.
  Crunchyroll: '/icon/Crunchyroll_Logo.svg#svgView(viewBox(19,0,213,213))',
  Netflix: '/icon/Netflix_icon.svg',
  'Prime Video':
    '/icon/Amazon_Prime_Video_logo.svg#svgView(viewBox(186,144,430,104))',
  Hulu: '/icon/Hulu_logo_(2018).svg#svgView(viewBox(-9,0,71,71))',
};

export function TitleServices({ services }: { services: OfficialService[] }) {
  const { t } = useTranslation('common');
  return (
    <section className="av-card av-services" aria-labelledby="services-heading">
      <h2 id="services-heading" className="av-label">
        {t('watch.official')}
      </h2>
      <ul>
        {services.map(({ name, color, url }) => (
          <li key={name}>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t('watch.officialOpen', { name })}
            >
              {LOGOS[name] ? (
                <Image
                  src={LOGOS[name]}
                  alt=""
                  width={22}
                  height={name === 'Prime Video' ? 5 : 22}
                  unoptimized
                />
              ) : (
                <i style={{ background: color }} aria-hidden="true">
                  {name[0]}
                </i>
              )}
              {name}
              <ExternalLink size={13} aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
      <small>{t('watch.officialHint')}</small>
    </section>
  );
}
