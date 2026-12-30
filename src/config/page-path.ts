import type { PageKey } from './page-meta';

const paths: Record<string, PageKey> = {
  '/': 'home',
  '/anime': 'catalog',
  '/search': 'search',
  '/teams': 'teams',
  '/about': 'about',
  '/privacy-policy': 'privacy',
  '/library': 'library',
  '/notifications': 'notifications',
  '/auth/login': 'login',
  '/auth/register': 'register',
  '/auth/forgot-password': 'forgot',
  '/auth/reset-password': 'reset',
  '/auth/verification/verify-email': 'verify',
  '/profile': 'profile',
  '/profile/favorites': 'favorites',
  '/profile/manage': 'edit',
  '/profile/manage/achievements': 'achievements',
  '/profile/preferences': 'settings',
  '/discover/movies': 'movies',
  '/discover/tv': 'tv',
  '/discover/upcoming': 'upcoming',
  '/discover/top': 'top',
  '/discover/new': 'new',
  '/discover/popular': 'popular',
  '/discover/simulcast': 'simulcast',
};

/** Pages whose title names a query, a team or an anime have no entry of their own. */
export function pageKey(path: string, query: URLSearchParams) {
  if (path === '/search' && query.get('keyword')?.trim()) return undefined;
  if (path === '/teams' && query.get('team')?.trim()) return undefined;
  return Object.hasOwn(paths, path) ? paths[path] : undefined;
}
