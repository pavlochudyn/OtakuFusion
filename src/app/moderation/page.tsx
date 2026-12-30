import { notFound } from 'next/navigation';
import { getUserFromRequest } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { canModerate } from '@/features/community/contracts';
import { ReportQueue } from '@/features/community/ReportQueue';

export const metadata = { title: 'Reports', robots: { index: false } };
export default async function Page() {
  const user = await getUserFromRequest();
  // Everyone else gets the usual 404, so the page does not reveal itself.
  if (!canModerate(user?.role)) notFound();
  const posts = await prisma.discussion.findMany({
    where: { reports: { some: {} } },
    orderBy: [{ reports: { _count: 'desc' } }, { created: 'desc' }],
    take: 50,
    select: {
      id: true,
      animeId: true,
      author: true,
      body: true,
      created: true,
      reports: { select: { reason: true } },
    },
  });
  return (
    <ReportQueue
      posts={posts.map(({ reports, created, ...post }) => ({
        ...post,
        created: created.toISOString(),
        reasons: reports.map((x) => x.reason),
      }))}
    />
  );
}
