import nextEnv from '@next/env';
const prod = process.argv.includes('--production');
nextEnv.loadEnvConfig(process.cwd(), !prod);
const env = process.env;
function check(name, fn, required = true) {
  let ok = false;
  try {
    ok = Boolean(fn());
  } catch {
    ok = false;
  }
  console.log(ok ? 'OK' : required ? 'FAIL' : 'OPTIONAL', name);
  if (!ok && required) process.exitCode = 1;
}
const local = (u) => ['127.0.0.1', 'localhost', '[::1]'].includes(u.hostname);
check('AUTH_SECRET', () => env.AUTH_SECRET?.trim().length >= 32);
check('AUTH_URL', () => {
  const url = new URL(env.AUTH_URL);
  return prod ? url.protocol === 'https:' && !local(url) : local(url);
});
check(
  'NEXT_PUBLIC_SITE_URL matches AUTH_URL',
  () =>
    new URL(env.NEXT_PUBLIC_SITE_URL).origin === new URL(env.AUTH_URL).origin,
  prod
);
for (const provider of ['GOOGLE', 'ANILIST']) {
  const id = env[provider + '_CLIENT_ID'],
    secret = env[provider + '_CLIENT_SECRET'];
  check(
    provider + ' credentials',
    () => id?.trim() && secret?.trim(),
    prod || Boolean(id || secret)
  );
}
const mail = env.EMAIL_VERIFICATION === 'on';
check(
  'Email for password recovery (EMAIL_VERIFICATION=on and SMTP_*)',
  () => mail && ['HOST', 'USER', 'PASS'].every((k) => env['SMTP_' + k]?.trim()),
  mail
);
check(
  'Avatar upload (CLOUDINARY_*)',
  () =>
    ['CLOUD_NAME', 'API_KEY', 'API_SECRET'].every((k) =>
      env['CLOUDINARY_' + k]?.trim()
    ),
  false
);
for (const key of ['DATABASE_URL', 'CATALOG_DATABASE_URL']) {
  if (!prod && key === 'CATALOG_DATABASE_URL') continue;
  check(key, () => {
    const u = new URL(env[key]);
    return (
      ['postgres:', 'postgresql:'].includes(u.protocol) &&
      u.password &&
      (prod
        ? !local(u) && u.searchParams.get('sslmode') === 'verify-full'
        : local(u))
    );
  });
}
check('ANIVEY_API_URL', () => {
  const u = new URL(
    env.ANIVEY_API_URL || (!prod ? 'http://127.0.0.1:4000' : '')
  );
  return local(u)
    ? u.protocol === 'http:' || u.protocol === 'https:'
    : prod && u.protocol === 'https:';
});
if (!prod) {
  const ready = await fetch('http://127.0.0.1:3001/api/health', {
    signal: AbortSignal.timeout(6000),
  })
    .then(async (r) => r.ok && (await r.json()).ready)
    .catch(() => false);
  check('Private services ready', () => ready);
}
