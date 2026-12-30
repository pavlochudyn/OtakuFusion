import { requireProfile } from '@/lib/private-profile';
import { Alerts } from '@/features/profile/ui/Alerts';
export const metadata = { title: 'Notifications' };
export default async function Page() {
  await requireProfile();
  return <Alerts history />;
}
