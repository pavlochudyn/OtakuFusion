'use client';
import { useTranslation } from './useTranslation';

/** Translated text for server components. */
export function Text({ k }: { k: string }) {
  const { t } = useTranslation('common');
  return t(k);
}
