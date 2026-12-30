import { PrismaClient, type Prisma } from '@prisma/client';

/**
 * Runs a test against the local PostgreSQL and always rolls back.
 * Point the mocked `@/lib/prisma` at `state.db`.
 */
export async function sandbox(
  state: { db: unknown },
  run: (tx: Prisma.TransactionClient) => Promise<void>
) {
  if (new URL(process.env.DATABASE_URL!).hostname !== '127.0.0.1')
    throw Error('Local database required');
  const db = new PrismaClient();
  const rollback = new Error('rollback');
  try {
    await db
      .$transaction(
        async (tx) => {
          state.db = new Proxy(tx, {
            get: (target, key) =>
              key === '$transaction'
                ? (work: unknown) =>
                    typeof work === 'function'
                      ? work(tx)
                      : Promise.all(work as Promise<unknown>[])
                : Reflect.get(target, key),
          });
          await run(tx);
          throw rollback;
        },
        { timeout: 20000 }
      )
      .catch((e) => {
        if (e !== rollback) throw e;
      });
  } finally {
    await db.$disconnect();
  }
}
