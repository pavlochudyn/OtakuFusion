import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const { routes } = JSON.parse(
  readFileSync('.next/prerender-manifest.json', 'utf8')
);
const sections = [
  'movies',
  'new',
  'popular',
  'simulcast',
  'top',
  'tv',
  'upcoming',
];

for (const path of [
  '/privacy-policy',
  '/about',
  '/',
  ...sections.map((s) => '/discover/' + s),
]) {
  const info = path === '/about' || path === '/privacy-policy';
  assert.equal(
    routes[path]?.initialRevalidateSeconds,
    info ? false : 300,
    path
  );
  const file = path === '/' ? '/index' : path;
  const html = readFileSync(`.next/server/app${file}.html`, 'utf8').replace(
    /<script[\s\S]*?<\/script>/gi,
    ''
  );
  assert.match(html, info ? /<h1\b/ : /class="av-tile\b/, path);
  if (path === '/privacy-policy') assert.match(html, /id="policy-/, path);
  console.log('OK', path);
}
