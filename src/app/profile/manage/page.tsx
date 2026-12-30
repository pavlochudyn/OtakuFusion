import { ProfileEditForm } from '@/features/profile';
import { requireProfile } from '@/lib/private-profile';
export const metadata = { title: 'Edit profile' };
export default async function ProfileManagePage() {
  await requireProfile();
  return <ProfileEditForm />;
}
