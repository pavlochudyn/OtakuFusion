export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const id = Number(params.get('mal')),
    episode = Number(params.get('episode'));
  if (
    ![id, episode].every(
      (n) => Number.isSafeInteger(n) && n > 0 && n <= 1000000
    )
  )
    return Response.json([], { status: 400 });
  try {
    const res = await fetch(
      'https://api.aniskip.com/v2/skip-times/' +
        id +
        '/' +
        episode +
        '?types=op&types=ed&episodeLength=0',
      { next: { revalidate: 21600 }, signal: AbortSignal.timeout(3500) }
    );
    if (!res.ok && res.status !== 404) return Response.json([]);
    const body = res.ok ? await res.json() : null;
    const rows = Array.isArray(body?.results) ? body.results : [];
    return Response.json(
      rows.map(
        (row: {
          skipType: string;
          episodeLength: number;
          interval?: { startTime: number; endTime: number };
        }) => ({
          kind: row.skipType,
          duration: row.episodeLength,
          start: row.interval?.startTime,
          end: row.interval?.endTime,
        })
      ),
      { headers: { 'Cache-Control': 'public, max-age=900' } }
    );
  } catch {
    return Response.json([]);
  }
}
