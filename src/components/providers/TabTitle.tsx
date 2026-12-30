'use client';
import { useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { useTranslation } from '@/i18n/useTranslation';
import { WEBSITE_NAME } from '@/config/website';
import { pageKey } from '@/config/page-path';
import { genreFromSlug } from '@/shared/utils/genre-slug';
import { localizeGenreName } from '@/i18n/localize-genre';

/** Shows the title of the page in the visitor's language. */
export function TabTitle() {
  const { t } = useTranslation('common');
  const path = usePathname();
  const key = pageKey(path, new URLSearchParams(useSearchParams()));
  const [, slug, section] =
    /^\/anime\/category\/([^/]+)(?:\/browse\/([^/]+))?$/.exec(path) ?? [];
  const name = key
    ? t('pages.' + key)
    : slug &&
      [
        t('nav.anime') + ': ' + localizeGenreName(genreFromSlug(slug), t),
        section && t('genreHub.' + section, { defaultValue: '' }),
      ]
        .filter(Boolean)
        .join(' · ');
  const title = key === 'home' ? name : name && `${name} · ${WEBSITE_NAME}`;
  useEffect(() => {
    if (!title) return;
    // Next streams the title of a page after the page itself.
    const apply = () => {
      if (document.title !== title) document.title = title;
    };
    apply();
    const changes = new MutationObserver(apply);
    changes.observe(document.head, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    return () => changes.disconnect();
  }, [title]);
  return null;
}
