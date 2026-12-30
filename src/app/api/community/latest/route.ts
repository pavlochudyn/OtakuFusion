import { prisma } from '@/lib/prisma';
export async function GET() {
  try {
    const rows = await prisma.discussion.findMany({
      where: { spoiler: false },
      select: {
        id: true,
        author: true,
        body: true,
        animeId: true,
        created: true,
        rating: true,
      },
      orderBy: [{ created: 'desc' }, { id: 'desc' }],
      take: 8,
    });
    return Response.json(
      rows.map((x) => ({
        id: x.id,
        author: x.author,
        animeId: x.animeId,
        excerpt: String(x.body).slice(0, 200),
        created: x.created,
        rating: x.rating,
      })),
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch {
    return Response.json([], { status: 503 });
  }
}
