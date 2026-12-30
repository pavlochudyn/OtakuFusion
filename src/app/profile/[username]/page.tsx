import { notFound } from 'next/navigation';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { Text } from '@/i18n/Text';
import { statuses, colors } from '@/features/watch/lib/list';
import { getAniListMediaById, mapAniListMediaToAnimeInfo } from '@/lib/anilist';
import { isBlockedAnimeInfo } from '@/lib/anime-content-policy';
import { Card } from '@/features/catalog/ui/Card/Card';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import './public.scss';
export const dynamic = 'force-dynamic';
export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  return /^[a-zA-Z0-9_]{3,30}$/.test(username)
    ? { title: username, description: `Списки аніме користувача ${username}.` }
    : {};
}
export default async function PublicProfile({
  params,
  searchParams,
}: {
  params: Promise<{ username: string }>;
  searchParams: Promise<{ status?: string; page?: string }>;
}) {
  const { username } = await params;
  if (!/^[a-zA-Z0-9_]{3,30}$/.test(username)) notFound();
  const query = await searchParams;
  const status = statuses.find((s) => s === query.status) ?? 'WATCHING';
  const page = Math.min(
    10000,
    Math.max(1, parseInt(query.page || '1', 10) || 1)
  );
  const user = await prisma.user.findUnique({
    where: { username: username.toLowerCase() },
    select: {
      username: true,
      role: true,
      avatar: true,
      bio: true,
      anilistId: true,
      statuses: {
        where: { status },
        orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
        select: { animeId: true },
        skip: (page - 1) * 12,
        take: 13,
      },
    },
  });
  if (!user) notFound();
  const cards = await Promise.all(
    user.statuses.slice(0, 12).map(async ({ animeId }) => {
      try {
        const anime = mapAniListMediaToAnimeInfo(
          await getAniListMediaById(String(animeId))
        );
        return isBlockedAnimeInfo(anime) ? null : (
          <Card key={animeId} anime={anime} />
        );
      } catch {
        return (
          <Link key={animeId} href={'/watch/' + animeId}>
            Anime #{animeId}
          </Link>
        );
      }
    })
  );
  return (
    <section className="way-public">
      <div>
        <Avatar style={{ width: 86, height: 86 }}>
          <AvatarImage src={user.avatar || undefined} alt="" />
          <AvatarFallback>{user.username[0].toUpperCase()}</AvatarFallback>
        </Avatar>
        <div>
          <h1>{user.username}</h1>
          <b>{user.role}</b>
          {user.anilistId && (
            <a href={'https://anilist.co/user/' + user.anilistId}>✓ AniList</a>
          )}
        </div>
      </div>
      {user.bio && <p>{user.bio}</p>}
      <nav>
        {statuses.map((s) => (
          <Link
            aria-current={status === s ? 'page' : undefined}
            key={s}
            style={{ borderColor: s === status ? colors[s] : 'transparent' }}
            href={'?status=' + s}
          >
            <Text k={'lists.' + s} />
          </Link>
        ))}
      </nav>
      <section>{cards}</section>
      {!cards.length && (
        <p>
          <Text k="lists.publicEmpty" />
        </p>
      )}
      <nav>
        {page > 1 && (
          <Link href={'?status=' + status + '&page=' + (page - 1)}>
            ← <Text k="actions.previous" />
          </Link>
        )}
        {user.statuses.length > 12 && (
          <Link href={'?status=' + status + '&page=' + (page + 1)}>
            <Text k="actions.next" /> →
          </Link>
        )}
      </nav>
    </section>
  );
}
