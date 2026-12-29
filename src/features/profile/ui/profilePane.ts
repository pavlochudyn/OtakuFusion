import type { Pane } from './ProfileCache';
export function profilePane(path: string, tab?: string | null): Pane | null {
  if (path === '/profile') return 'stats';
  if (path === '/profile/manage/achievements') return 'awards';
  if (path === '/profile/favorites')
    return tab === 'history' || tab === 'lists' ? tab : 'favorites';
  return null;
}
