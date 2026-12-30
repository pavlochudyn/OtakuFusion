import { pageMetadata } from '@/config/page-meta';
import { Visit } from '@/features/profile/ui/ProfileCache';
import { loadAwards } from '@/features/profile/achievements/loadAwards';
import { Awards } from '@/features/profile/achievements/Awards';
export const metadata = pageMetadata('achievements');
export default async function Page() {
  const data = await loadAwards();
  return (
    <Visit pane="awards" owner={data.userId}>
      <Awards items={data.items} offline={data.offline} />
    </Visit>
  );
}
