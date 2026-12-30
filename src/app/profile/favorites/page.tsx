import { pageMetadata } from '@/config/page-meta';
import { requireProfile } from '@/lib/private-profile';
import { LibraryPanel } from '@/features/profile/ui/ViewerLibrary';
import { Visit } from '@/features/profile/ui/ProfileCache';
export const metadata = pageMetadata('favorites');
export default async function FavoritesPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  const [{ id }, params] = await Promise.all([requireProfile(), searchParams]);
  const value = Array.isArray(params.tab) ? params.tab[0] : params.tab;
  const pane = value === 'lists' || value === 'history' ? value : 'favorites';
  return (
    <Visit pane={pane} owner={id}>
      <LibraryPanel embedded path="/profile/favorites" tab={pane} />
    </Visit>
  );
}
