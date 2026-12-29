import { requireProfile } from '@/lib/private-profile';
import { Trophy } from 'lucide-react';
function Achievements() {
  return (
    <section className="profile-panel text-center">
      <Trophy className="mx-auto mb-4 text-violet-300" />
      <h2>Achievements</h2>
      <p>No achievements yet. Badges are coming soon.</p>
    </section>
  );
}
export default async function Page() {
  await requireProfile();
  return <Achievements />;
}
