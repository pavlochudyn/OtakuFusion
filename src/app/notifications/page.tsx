import { requireProfile } from '@/lib/private-profile';
import { Alerts } from '@/features/profile/ui/alerts/Alerts';
export const metadata = { title: 'Notifications' };
export default async function Page() {
  await requireProfile();
  return <Alerts history />;
}
