import 'server-only';
import { createHash } from 'node:crypto';
import { prisma } from '@/lib/prisma';

/** One-minute counter in PostgreSQL, shared by every server instance. */
export async function overSharedLimit(kind: string, id: string, max: number) {
  // Hash the id so emails and addresses are not stored.
  const key = createHash('sha256').update(kind + ':' + id).digest('hex');
  try {
    const [row] = await prisma.$queryRaw<{ count: number }[]>`
      INSERT INTO "RateLimit" ("key", "count", "resetAt")
      VALUES (${key}, 1, now() + interval '1 minute')
      ON CONFLICT ("key") DO UPDATE SET
        "count" = CASE WHEN "RateLimit"."resetAt" <= now() THEN 1 ELSE "RateLimit"."count" + 1 END,
        "resetAt" = CASE WHEN "RateLimit"."resetAt" <= now() THEN now() + interval '1 minute' ELSE "RateLimit"."resetAt" END
      RETURNING "count"`;
    if (Math.random() < 0.01)
      await prisma.rateLimit.deleteMany({
        where: { resetAt: { lt: new Date() } },
      });
    return row.count > max;
  } catch (err) {
    // The in-memory limit still applies while the database is unavailable.
    console.error('Shared limit unavailable', (err as Error).name);
    return false;
  }
}
