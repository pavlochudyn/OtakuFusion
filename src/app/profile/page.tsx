import { pageMetadata } from '@/config/page-meta';
import { Visit } from '@/features/profile/ui/ProfileCache';
import { ProfileDashboard } from '@/features/profile';
import { requireProfile } from '@/lib/private-profile';
export const metadata = pageMetadata('profile');
export default async function Page() {
  const { id } = await requireProfile();
  return (
    <Visit pane="stats" owner={id}>
      <ProfileDashboard />
    </Visit>
  );
}
