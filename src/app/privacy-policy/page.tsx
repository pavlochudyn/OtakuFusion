'use client';
import { useState, useEffect } from 'react';
import { useTranslation } from '@/i18n/useTranslation';
import { ArrowUp, List } from 'lucide-react';
import { InfoHero, Contacts } from '@/components/WayInfo';
const sections = Array.from({ length: 10 }, (_, i) => i + 1);
export default function PrivacyPolicyPage() {
  const { t } = useTranslation('common');
  const [active, setActive] = useState(1);
  const title = (n: number) =>
    t('privacy.s' + n + 'Title').replace(/^\d+\.\s*/, '');
  useEffect(() => {
    const nodes = sections.map((n) => document.getElementById('policy-' + n));
    let frame = 0;
    function update() {
      frame = 0;
      const bottom =
        window.scrollY + innerHeight >=
        document.documentElement.scrollHeight - 4;
      setActive(
        bottom
          ? 10
          : nodes.reduce(
              (current, node, i) =>
                node && node.getBoundingClientRect().top <= 125
                  ? i + 1
                  : current,
              1
            )
      );
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);
  return (
    <article className="wi-page">
      <InfoHero policy />
      <div className="wi-policy">
        <nav aria-label={t('privacy.title')}>
          <strong>
            <List size={16} />
            {t('privacy.title')}
          </strong>
          {sections.map((n) => (
            <a
              key={n}
              href={'#policy-' + n}
              aria-current={active === n ? 'location' : undefined}
            >
              <b>{String(n).padStart(2, '0')}</b>
              {title(n)}
            </a>
          ))}
        </nav>
        <div>
          {sections.map((n) => (
            <section key={n} id={'policy-' + n}>
              <h2>
                <b>{String(n).padStart(2, '0')}</b>
                {title(n)}
              </h2>
              {n <= 3 ? (
                <ul>
                  {[1, 2, 3].map((i) => (
                    <li key={i}>{t('privacy.s' + n + 'i' + i)}</li>
                  ))}
                </ul>
              ) : (
                <p>{t('privacy.s' + n + 'Text')}</p>
              )}
              {n === 10 && <Contacts />}
            </section>
          ))}
          <a className="wi-top" href="#overview">
            <ArrowUp size={16} />
            {t('privacy.title')}
          </a>
        </div>
      </div>
    </article>
  );
}
