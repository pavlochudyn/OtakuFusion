import { requireProfile } from '@/lib/private-profile';
import { ViewerLibrary } from '@/features/profile/ui/ViewerLibrary';
export default async function FavoritesPage() {
  await requireProfile();
  return <ViewerLibrary embedded />;
}
