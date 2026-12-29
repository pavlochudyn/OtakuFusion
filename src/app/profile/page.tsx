import { ProfileDashboard } from '@/features/profile';
import { requireProfile } from '@/lib/private-profile';
export default async function Page() {
  await requireProfile();
  return <ProfileDashboard />;
}
