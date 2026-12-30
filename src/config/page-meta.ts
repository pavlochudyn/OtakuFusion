import type { Metadata } from 'next';
import uk from '@/i18n/locales/uk/common.json';

export type PageKey = keyof typeof uk.pages;

export const SITE_DESCRIPTION =
  'Каталог аніме українською: пошук, календар серій, власні списки, оцінки й обговорення. Некомерційний проєкт без реклами.';

const descriptions: Partial<Record<PageKey, string>> = {
  catalog: 'Аніме за жанром, роком, форматом та оцінкою.',
  search: 'Знайди аніме за назвою в каталозі Aniway.',
  movies: 'Популярні повнометражні аніме.',
  tv: 'Популярні аніме-серіали.',
  upcoming: 'Анонсовані аніме, які ще не вийшли.',
  top: 'Аніме з найвищою оцінкою на AniList.',
  new: 'Свіжі релізи та календар серій на тиждень.',
  popular: 'Що дивляться найчастіше, за популярністю на AniList.',
  simulcast: 'Серіали, нові серії яких виходять цього сезону.',
  teams: 'Українські команди озвучення й субтитрів та їхні аніме.',
  about: 'Що таке Aniway, як він побудований і хто його робить.',
  privacy: 'Які дані зберігає Aniway, навіщо і як їх видалити.',
};

const genres: Record<string, string> = uk.genreNames;
const sections: Record<string, string> = uk.genreHub;

export function genreMetadata(genre: string, section?: string): Metadata {
  const name = genres[genre] ?? genre;
  const part = section && sections[section];
  return {
    title: `Аніме: ${name}` + (part ? ` · ${part}` : ''),
    description: `Популярні, нові та найкраще оцінені аніме в жанрі «${name}».`,
  };
}

/**
 * Search engines and link previews get Ukrainian. In the tab,
 * `TabTitle` swaps the title for the language the visitor chose.
 */
export function pageMetadata(key: PageKey): Metadata {
  return {
    title: uk.pages[key],
    ...(descriptions[key] && { description: descriptions[key] }),
  };
}
