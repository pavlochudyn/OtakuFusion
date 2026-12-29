import { searchQuery } from '@/server/anivey/contracts';
import { searchAniVey } from '@/server/anivey-search';
export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const parsed = searchQuery.safeParse(params.get('q'));
  if (!parsed.success || params.getAll('q').length !== 1)
    return Response.json([], {
      status: 400,
      headers: { 'Cache-Control': 'no-store' },
    });
  const query = parsed.data;
  const base =
    process.env.ANIVEY_API_URL ??
    (process.env.NODE_ENV === 'development' ? 'http://127.0.0.1:4000' : '');
  if (
    !base ||
    process.env.ANIVEY_CATALOG === 'off' ||
    process.env.ANIVEY_SEARCH === 'off'
  )
    return Response.json([]);
  try {
    return Response.json(await searchAniVey(query, base), {
      headers: { 'Cache-Control': 'private, max-age=60' },
    });
  } catch {
    return Response.json([], {
      status: 503,
      headers: { 'Cache-Control': 'no-store' },
    });
  }
}
