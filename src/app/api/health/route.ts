import { prisma } from '@/lib/prisma';
export const dynamic = 'force-dynamic';
export async function GET() {
  const results = await Promise.allSettled([
    prisma.$transaction(
      async (tx) => {
        await tx.$queryRaw`SELECT 1 FROM "User" LIMIT 1`;
        return true;
      },
      { maxWait: 2000, timeout: 3000 }
    ),
    fetch(
      new URL(
        '/health/ready',
        process.env.ANIVEY_API_URL || 'http://127.0.0.1:4000'
      ),
      { cache: 'no-store', signal: AbortSignal.timeout(3000) }
    ).then(
      async (response) => response.ok && (await response.json()).ready === true
    ),
  ]);
  const [accounts, catalog] = results.map(
    (r) => r.status === 'fulfilled' && r.value === true
  );
  const ready = accounts && catalog;
  if (!ready)
    console.error(
      JSON.stringify({ event: 'readiness_failed', accounts, catalog })
    );
  return Response.json(
    { ready, accounts, catalog },
    { status: ready ? 200 : 503, headers: { 'Cache-Control': 'no-store' } }
  );
}
