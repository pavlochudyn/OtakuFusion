// Windows dev only. Keep the account database separate from the AniVey catalog.
import { existsSync, writeFileSync, unlinkSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import nextEnv from '@next/env';

nextEnv.loadEnvConfig(process.cwd(), true);
const url = new URL(process.env.DATABASE_URL);
if (
  process.platform !== 'win32' ||
  url.hostname !== '127.0.0.1' ||
  url.port !== '55479' ||
  url.username !== 'postgres' ||
  url.pathname !== '/postgres' ||
  !url.password
)
  throw Error('Expected the local Way PostgreSQL configuration.');
const root = resolve('.way-local');
const bin = resolve(
  root,
  'node_modules/@embedded-postgres/windows-x64/native/bin'
);
const data = resolve(root, 'accounts');
const run = (exe, args) =>
  spawnSync(resolve(bin, exe + '.exe'), ['-D', data, ...args], {
    windowsHide: true,
    stdio: 'inherit',
  }).status;
if (!existsSync(resolve(bin, 'pg_ctl.exe')))
  throw Error(
    'Install with npm install --prefix .way-local --ignore-scripts --save-exact @embedded-postgres/windows-x64@17.12.0-beta.19'
  );
const action = process.argv[2] ?? 'start';
if (action === 'start') {
  if (!existsSync(resolve(data, 'PG_VERSION'))) {
    const file = resolve(root, randomUUID());
    writeFileSync(file, decodeURIComponent(url.password), { flag: 'wx' });
    try {
      if (
        run('initdb', [
          '-U',
          'postgres',
          '--auth=scram-sha-256',
          '--pwfile=' + file,
          '--encoding=UTF8',
          '--locale=C',
        ]) !== 0
      )
        throw Error('initdb failed');
    } finally {
      unlinkSync(file);
    }
  }
  if (
    run('pg_ctl', ['status']) !== 0 &&
    run('pg_ctl', [
      'start',
      '-w',
      '-l',
      resolve(root, 'postgres.log'),
      '-o',
      '-h 127.0.0.1 -p 55479',
    ]) !== 0
  )
    throw Error('Postgres startup failed');
  if (
    spawnSync(process.execPath, ['scripts/local-backup.mjs', 'due'], {
      stdio: 'inherit',
    }).status !== 0
  )
    console.warn('Check migrations and run npm run db:backup.');
} else if (action === 'stop' || action === 'status') {
  process.exitCode = run('pg_ctl', [action]) ?? 1;
} else throw Error('Use start, stop or status');
