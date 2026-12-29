import { Visit } from '@/features/profile/ui/ProfileCache';
import { requireProfile } from '@/lib/private-profile';
import { prisma } from '@/lib/prisma';
import { connectDB } from '@/lib/db';
import mongoose from 'mongoose';
import { getKyivScheduleDateString } from '@/lib/schedule/schedule-timezone';
import { evaluate, episodes, type Badge } from './levels';
import { Awards } from './Awards';

async function community(owner: string) {
  await connectDB();
  const db = mongoose.connection.db!.collection('anivey_discussion');
  const [comments, reviews] = await Promise.all([
    db.countDocuments({ owner, rating: null }),
    db.countDocuments({ owner, rating: { $ne: null } }),
  ]);
  return { comments, reviews };
}
const titles = new Map<number, string>([
  [21, 'One Piece'],
  [20, 'Naruto'],
  [1735, 'Naruto Shippuden'],
  [269, 'Bleach'],
  [223, 'Dragon Ball'],
  [16498, 'Attack on Titan'],
  [101922, 'Demon Slayer'],
  [113415, 'Jujutsu Kaisen'],
  [1535, 'Death Note'],
  [5114, 'Fullmetal Alchemist: Brotherhood'],
  [11061, 'Hunter × Hunter'],
  [11757, 'Sword Art Online'],
  [154587, 'Frieren'],
  [151807, 'Solo Leveling'],
]);
async function loadAwards() {
  const { id: userId } = await requireProfile();
  const [user, posts] = await Promise.all([
    prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: {
        createdAt: true,
        anilistId: true,
        bio: true,
        favoriteAnimeIds: true,
        _count: { select: { subscriptions: true } },
        achievements: true,
        statuses: {
          select: { animeId: true, status: true, progress: true, score: true },
        },
        progress: {
          select: { animeId: true, seconds: true, completion: true },
        },
      },
    }),
    Promise.race([
      community(userId).catch(() => null),
      new Promise<null>((r) => setTimeout(() => r(null), 1200)),
    ]),
  ]);
  const local = new Map<number, number>(),
    days = new Map<string, number>(),
    posters = new Map<number, string>();
  const names = new Map(titles);
  let seconds = 0,
    nights = 0;
  const clock = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Kyiv',
    hour: '2-digit',
    hourCycle: 'h23',
  });
  for (const row of user.progress) {
    seconds += row.seconds;
    const data = row.completion as {
      watchedAt?: number;
      title?: string;
      poster?: string;
    } | null;
    const id = Number(row.animeId);
    if (!data?.watchedAt || !Number.isSafeInteger(id) || id < 1) continue;
    local.set(id, (local.get(id) ?? 0) + 1);
    if (data.title && !names.has(id)) names.set(id, data.title);
    if (data.poster?.startsWith('https://s4.anilist.co/'))
      posters.set(id, data.poster);
    const date = new Date(data.watchedAt);
    const day = getKyivScheduleDateString(date);
    days.set(day, (days.get(day) ?? 0) + 1);
    if (Number(clock.format(date)) < 5) nights++;
  }
  const totals = episodes(user.statuses, local);
  const count = (status: string) =>
    user.statuses.filter((r) => r.status === status).length;
  const watched = [...totals.values()].filter(Boolean);
  const age =
    1 + Math.floor((Date.now() - user.createdAt.getTime()) / 86400000);
  const badges: Badge[] = [];
  function add(
    group: number,
    id: string,
    name: string,
    unit: string,
    value: number,
    steps: number[],
    poster?: string
  ) {
    badges.push({ group, id, name, unit, value, steps, poster });
  }
  add(
    0,
    'play',
    'Opening credits|Перші кадри|Vorspann',
    'Episodes|Серії|Folgen',
    watched.reduce((a, b) => a + b, 0),
    [1, 10, 25, 50, 100, 250, 500, 1000]
  );
  add(
    0,
    'finish',
    'Final credits|Фінальні титри|Abspann',
    'Completed titles|Завершені тайтли|Abgeschlossene Titel',
    count('COMPLETED'),
    [1, 5, 10, 25, 50, 100]
  );
  add(
    0,
    'time',
    'Screen time|Час перед екраном|Bildschirmzeit',
    'Minutes on Aniway|Хвилини на Aniway|Minuten auf Aniway',
    Math.floor(seconds / 60),
    [10, 60, 300, 1200, 6000]
  );
  add(
    0,
    'world',
    'New worlds|Нові світи|Neue Welten',
    'Titles started|Розпочаті тайтли|Angefangene Titel',
    watched.length,
    [1, 5, 15, 30, 100]
  );
  add(
    0,
    'marathon',
    'Marathon|Марафон|Marathon',
    'Episodes in one day|Серії за день|Folgen an einem Tag',
    Math.max(0, ...days.values()),
    [3, 5, 10, 20]
  );
  add(
    0,
    'favorite',
    'Close to heart|До серця|Herzenssache',
    'Favorites|Обрані|Favoriten',
    user.favoriteAnimeIds.length,
    [1, 5, 10, 25, 50]
  );
  add(
    0,
    'rate',
    'Critic|Критик|Kritik',
    'Rated titles|Оцінені тайтли|Bewertete Titel',
    user.statuses.filter((r) => r.score > 0).length,
    [1, 5, 25, 50, 100]
  );
  add(
    0,
    'plan',
    'Up next|На черзі|Als Nächstes',
    'Planned titles|У планах|Geplante Titel',
    count('PLANNED'),
    [1, 5, 20, 50]
  );
  add(
    1,
    'comments',
    'Join the conversation|Голос спільноти|Im Gespräch',
    'Comments|Коментарі|Kommentare',
    posts?.comments ?? 0,
    [1, 5, 25, 100]
  );
  add(
    1,
    'reviews',
    'Your verdict|Власна думка|Dein Urteil',
    'Reviews|Відгуки|Rezensionen',
    posts?.reviews ?? 0,
    [1, 5, 10, 50]
  );
  add(
    1,
    'bio',
    'Introduction|Знайомство|Vorstellung',
    'Profile bio|Опис профілю|Profiltext',
    Number(!!user.bio?.trim()),
    [1]
  );
  add(
    2,
    'age',
    'Day one|Перший день|Tag eins',
    'Days with Aniway|Дні з Aniway|Tage mit Aniway',
    age,
    [1, 7, 30, 90, 365]
  );
  add(
    2,
    'days',
    'Regular viewer|Постійний глядач|Stammgast',
    'Viewing days|Дні перегляду|Tage mit Folgen',
    days.size,
    [1, 3, 7, 30, 100]
  );
  add(
    2,
    'alerts',
    'In the loop|На зв’язку|Auf dem Laufenden',
    'Subscriptions|Підписки|Abos',
    user._count.subscriptions,
    [1, 5, 10, 25]
  );
  add(
    2,
    'link',
    'Connected|Синхронно|Verbunden',
    'Linked AniList|Прив’язаний AniList|AniList verknüpft',
    Number(!!user.anilistId),
    [1]
  );
  add(
    3,
    'night',
    'Night owl|Нічна сова|Nachteule',
    'Episodes 00–05 Kyiv|Серії з 00 до 05 за Києвом|Folgen 00–05 Uhr Kyjiw',
    nights,
    [1, 5, 20]
  );
  add(
    3,
    'perfect',
    'Perfect ten|Десяточка|Perfekte Zehn',
    '10/10 ratings|Оцінки 10/10|10/10 Bewertungen',
    user.statuses.filter((r) => r.score === 100).length,
    [1, 10]
  );
  add(
    3,
    'long',
    'Long haul|Довга дистанція|Langstrecke',
    'Episodes of one title|Серії одного тайтлу|Folgen eines Titels',
    Math.max(0, ...watched),
    [100, 250, 500]
  );
  for (const [id, title] of names)
    add(
      4,
      'title-' + id,
      title,
      'Episodes|Серії|Folgen',
      totals.get(id) ?? 0,
      [1, 3, 6, 12],
      posters.get(id)
    );
  const { items, missing } = evaluate(badges, user.achievements);
  if (missing.length) {
    const now = new Date();
    await prisma.achievementLevel.createMany({
      data: missing.map((m) => ({ ...m, userId, unlockedAt: now })),
      skipDuplicates: true,
    });
    const earned = new Set(missing.map((m) => m.badge));
    for (const item of items)
      if (earned.has(item.id)) item.date = now.getTime();
  }
  return { userId, items, offline: !posts };
}
export default async function Page() {
  const data = await loadAwards();
  return (
    <Visit pane="awards" owner={data.userId}>
      <Awards items={data.items} offline={data.offline} />
    </Visit>
  );
}
