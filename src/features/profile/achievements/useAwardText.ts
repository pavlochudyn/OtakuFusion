import { useTranslation } from '@/i18n/useTranslation';
import type { evaluate } from './levels';

export type Award = ReturnType<typeof evaluate>['items'][number];
export const groups = [
  'Watching|Перегляд|Wiedergabe',
  'Community|Спільнота|Community',
  'On Aniway|На сайті|Auf Aniway',
  'Secret|Секретні|Geheim',
  'Titles|Тайтли|Titel',
];

/** Secret awards stay hidden until the first level. */
export const isHidden = (x: Award) => x.group === 3 && !x.level;

/** Achievement texts keep three languages in one string: en|uk|de. */
export function useAwardText() {
  const { i18n } = useTranslation('common');
  const lang = i18n.language?.split('-')[0];
  const tr = (s: string) =>
    s.split('|')[lang === 'uk' ? 1 : lang === 'de' ? 2 : 0] ?? s;
  const name = (x: Award) =>
    isHidden(x) ? '???' : x.group === 4 ? x.name : tr(x.name);
  return { lang, tr, name };
}
