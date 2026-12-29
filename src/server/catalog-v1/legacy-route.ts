import { existsSync } from 'node:fs';
import { Pool } from 'pg';
import { catalogResponse, type Database } from '@/server/catalog-v1/api';
export const runtime = 'nodejs';
const store = globalThis as typeof globalThis & {
  otakuCatalog?: Promise<Database>;
};
async function connect(): Promise<Database> {
  if (
    process.env.NODE_ENV === 'development' &&
    (process.env.CATALOG_LOCAL === '1' ||
      (!process.env.CATALOG_DATABASE_URL &&
        existsSync('./.catalog-local/PG_VERSION')))
  ) {
    const { PGlite } = await import('@electric-sql/pglite');
    return new PGlite('./.catalog-local');
  }
  const connectionString = process.env.CATALOG_DATABASE_URL;
  if (!connectionString) throw Error('Missing catalog configuration');
  return new Pool({
    connectionString,
    max: 4,
    connectionTimeoutMillis: 5000,
    statement_timeout: 8000,
  });
}
export async function GET(
  req: Request,
  context: { params: Promise<{ path: string[] }> }
) {
  try {
    const { path } = await context.params;
    const db = await (store.otakuCatalog ??= connect().catch((e) => {
      delete store.otakuCatalog;
      throw e;
    }));
    return await catalogResponse(db, path, new URL(req.url).searchParams);
  } catch {
    return Response.json(
      { error: 'catalog_unavailable' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
