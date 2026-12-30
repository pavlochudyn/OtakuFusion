import nextEnv from '@next/env';
import pg from 'pg';
import { randomBytes, createCipheriv, createDecipheriv } from 'node:crypto';
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  readdirSync,
  existsSync,
  renameSync,
} from 'node:fs';
nextEnv.loadEnvConfig(process.cwd(), true);
const dir = '.way-local/backups',
  keyPath = '.way-local/accounts.key';
const tables =
  'User Account Session VerificationToken UserAnimeStatus AnimeSubscription EpisodeNotice EpisodeProgress AchievementLevel ProgressReceipt Discussion DiscussionReport'.split(
    ' '
  );
const migrations = readdirSync('prisma/migrations')
  .filter((x) => /^\d+_/.test(x))
  .sort();
const watch = process.argv[2] === 'watch';
const mode = watch ? 'due' : process.argv[2] || 'create';
async function run() {
  const url = new URL(process.env.DATABASE_URL);
  if (
    url.host !== '127.0.0.1:55479' ||
    url.pathname !== '/postgres' ||
    url.username !== 'postgres' ||
    !url.password ||
    !['create', 'verify', 'due'].includes(mode)
  )
    throw Error('Invalid local configuration');
  mkdirSync(dir, { recursive: true });
  const latest = readdirSync(dir)
    .filter((x) => /^\d{13}\.enc$/.test(x))
    .sort()
    .at(-1);
  if (
    mode === 'due' &&
    latest &&
    Date.now() - Number(latest.slice(0, 13)) < 86400000
  )
    return;
  if (!latest && mode !== 'verify' && !existsSync(keyPath))
    writeFileSync(keyPath, randomBytes(32), { flag: 'wx', mode: 0o600 });
  const key = readFileSync(keyPath);
  const client = new pg.Client({
    host: url.hostname,
    port: 55479,
    database: 'postgres',
    user: 'postgres',
    password: decodeURIComponent(url.password),
    connectionTimeoutMillis: 5000,
  });
  await client.connect();
  const dump = async (table) =>
    (
      await client.query(
        "SELECT coalesce(jsonb_agg(to_jsonb(t) ORDER BY to_jsonb(t)::text),'[]'::jsonb)::text AS data FROM \"" +
          table +
          '" t'
      )
    ).rows[0].data;
  try {
    await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ');
    let path = dir + '/' + latest;
    if (mode !== 'verify') {
      const applied = (
        await client.query(
          'SELECT migration_name FROM public._prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL ORDER BY migration_name'
        )
      ).rows.map((r) => r.migration_name);
      if (applied.join() !== migrations.join())
        throw Error('Migrations pending');
      await client.query('SET LOCAL search_path TO public');
      const data = {};
      for (const table of tables) data[table] = await dump(table);
      const iv = randomBytes(12),
        cipher = createCipheriv('aes-256-gcm', key, iv);
      path = dir + '/' + Date.now() + '.enc.pending';
      writeFileSync(
        path,
        Buffer.concat([
          iv,
          cipher.update(JSON.stringify({ migrations, data })),
          cipher.final(),
          cipher.getAuthTag(),
        ]),
        { flag: 'wx', mode: 0o600 }
      );
    }
    const file = readFileSync(path);
    const decoder = createDecipheriv('aes-256-gcm', key, file.subarray(0, 12));
    decoder.setAuthTag(file.subarray(-16));
    const snapshot = JSON.parse(
      Buffer.concat([
        decoder.update(file.subarray(12, -16)),
        decoder.final(),
      ]).toString()
    );
    const schema = 'verify_' + randomBytes(10).toString('hex');
    await client.query(
      'CREATE SCHEMA ' + schema + '; SET LOCAL search_path TO ' + schema
    );
    for (const [i, id] of snapshot.migrations.entries()) {
      if (migrations[i] !== id) throw Error('Migration mismatch');
      await client.query(
        readFileSync(
          'prisma/migrations/' + id + '/migration.sql',
          'utf8'
        ).replace('CREATE SCHEMA IF NOT EXISTS "public";', '')
      );
    }
    // A snapshot made before a table was added has no rows for it.
    const saved = tables.filter((table) => table in snapshot.data);
    for (const table of saved) {
      const rows = snapshot.data[table];
      await client.query(
        'INSERT INTO "' +
          table +
          '" SELECT * FROM jsonb_populate_recordset(NULL::"' +
          table +
          '",$1::jsonb)',
        [rows]
      );
      if ((await dump(table)) !== rows) throw Error('Backup mismatch');
    }
    await client.query('ROLLBACK');
    if (mode !== 'verify') renameSync(path, path.replace(/\.pending$/, ''));
    console.log('Verified isolated restore of ' + saved.length + ' tables');
  } finally {
    await client.end();
  }
}
async function tick() {
  await run().catch((e) => {
    console.error('Account backup failed', e.code || e.name);
    process.exitCode = 1;
  });

  if (watch) setTimeout(tick, 3600000);
}
await tick();
