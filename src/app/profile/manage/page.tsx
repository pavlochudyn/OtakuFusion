import { pageMetadata } from '@/config/page-meta';
import { ProfileEditForm } from '@/features/profile';
import { requireProfile } from '@/lib/private-profile';
export const metadata = pageMetadata('edit');
export default async function ProfileManagePage() {
  await requireProfile();
  return <ProfileEditForm />;
}
