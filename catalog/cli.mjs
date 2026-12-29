import { readFile } from 'node:fs/promises';
import { setTimeout as wait } from 'node:timers/promises';
import pg from 'pg';
import { syncTitle } from './import.mjs';
const ids = process.argv.slice(2).map(Number);
if (ids.some((id) => !Number.isSafeInteger(id) || id < 1 || id > 2147483647))
  throw Error('Expected positive AniList IDs');
const local = process.env.CATALOG_LOCAL === '1';
if (!local && !process.env.CATALOG_DATABASE_URL)
  throw Error('Set CATALOG_DATABASE_URL or CATALOG_LOCAL=1');
const db = local
  ? new (await import('@electric-sql/pglite')).PGlite('./.catalog-local')
  : new pg.Pool({ connectionString: process.env.CATALOG_DATABASE_URL });
try {
  const schema = await readFile(
    new URL('./schema.sql', import.meta.url),
    'utf8'
  );
  if (local) await db.exec(schema);
  else await db.query(schema);
  for (const id of new Set(ids)) {
    console.log(await syncTitle(db, id));
    await wait(1600);
  }
} finally {
  if (local) await db.close();
  else await db.end();
}
