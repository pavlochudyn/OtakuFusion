import { anilistRequest } from '@/lib/anilist/client';
import { distribution } from '@/features/watch/lib/distribution';
import { z } from 'zod';
const rows = z
  .array(
    z.object({ status: z.string(), amount: z.number().int().nonnegative() })
  )
  .min(1);
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!/^[1-9]\d{0,8}$/.test(id)) return new Response(null, { status: 400 });
  try {
    const data = await anilistRequest<{
      Media: {
        averageScore: unknown;
        stats: { statusDistribution: unknown; scoreDistribution: unknown };
      };
    }>(
      'query WayLists($id: Int!) { Media(id: $id, type: ANIME) { averageScore stats { scoreDistribution { amount } statusDistribution { status amount } } } }',
      { id: Number(id) }
    );
    return Response.json(
      {
        ...distribution(rows.parse(data.Media.stats.statusDistribution)),
        averageScore: z
          .number()
          .min(0)
          .max(100)
          .nullish()
          .parse(data.Media.averageScore),
        ratings:
          z
            .array(z.object({ amount: z.number().int().nonnegative() }))
            .nullish()
            .parse(data.Media.stats.scoreDistribution)
            ?.reduce((total, row) => total + row.amount, 0) ?? null,
      },
      { headers: { 'Cache-Control': 'public, max-age=300, s-maxage=900' } }
    );
  } catch {
    return new Response(null, { status: 503 });
  }
}
