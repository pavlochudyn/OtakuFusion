import { pageMetadata } from '@/config/page-meta';
import { prisma } from '@/lib/prisma';
import { requireProfile } from '@/lib/private-profile';
import { ProfileSettings } from '@/features/profile';

export const metadata = pageMetadata('settings');
export default async function SettingsProfilePage() {
  const user = await requireProfile();
  const hasPassword = await prisma.user.count({
    where: { id: user.id, passwordHash: { not: null } },
  });
  return <ProfileSettings hasPassword={Boolean(hasPassword)} />;
}
