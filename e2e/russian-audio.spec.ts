import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';

const ORIGIN = 'http://localhost:3001';

/** A 20-second clip made on the spot, with Japanese and Russian audio in one stream. */
test('Russian audio can be chosen, left and hidden in settings', async ({
  page,
}, info) => {
  const make = (name: string, input: string[], codec: string[]) => {
    const file = info.outputPath(name + '.mpegts');
    execFileSync('ffmpeg', [
      ...['-loglevel', 'error', '-y', '-f', 'lavfi', '-i', ...input],
      ...['-t', '20', ...codec, '-f', 'mpegts', file],
    ]);
    return file;
  };
  const files: Record<string, string> = {
    video: make(
      'video',
      ['testsrc2=s=320x180:r=24'],
      ['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-g', '48']
    ),
    ja: make('ja', ['sine=frequency=300'], ['-c:a', 'aac']),
    ru: make('ru', ['sine=frequency=700'], ['-c:a', 'aac']),
  };
  const playlist = (name: string) =>
    `${ORIGIN}/api/m3u8-proxy?url=${encodeURIComponent(`${ORIGIN}/${name}.m3u8`)}`;
  const media = (name: string) =>
    `#EXTM3U\n#EXT-X-VERSION:3\n#EXT-X-TARGETDURATION:20\n#EXTINF:20,\n${ORIGIN}/clip-${name}.ts\n#EXT-X-ENDLIST\n`;
  const track = (name: string, lang: string, main: boolean) =>
    `#EXT-X-MEDIA:TYPE=AUDIO,GROUP-ID="a",NAME="${name}",LANGUAGE="${lang}",DEFAULT=${main ? 'YES' : 'NO'},AUTOSELECT=YES,URI="${playlist('part-' + lang)}"\n`;
  const master =
    '#EXTM3U\n' +
    track('Japanese', 'ja', true) +
    track('Russian', 'ru', false) +
    '#EXT-X-STREAM-INF:BANDWIDTH=500000,RESOLUTION=320x180,CODECS="avc1.64000c,mp4a.40.2",AUDIO="a"\n' +
    playlist('part-video') +
    '\n';

  await page.route('**/api/m3u8-proxy?*', (route) => {
    const url = decodeURIComponent(route.request().url());
    const part = /part-(\w+)\.m3u8/.exec(url)?.[1];
    return route.fulfill({
      contentType: 'application/vnd.apple.mpegurl',
      body: part ? media(part) : master,
    });
  });
  const loaded: string[] = [];
  await page.route('**/clip-*.ts', (route) => {
    const name = /clip-(\w+)\.ts/.exec(route.request().url())![1];
    loaded.push(name);
    return route.fulfill({ path: files[name], contentType: 'video/mp2t' });
  });
  await page.route('**/api/stream?*', (route) =>
    route.fulfill({ status: 404, json: {} })
  );
  await page.route('**/api/anikoto/match?*', (route) =>
    route.fulfill({
      json: { success: true, hasJapanese: true, hasEnglish: false },
    })
  );
  await page.route('**/api/watch/resolve?*', (route) => {
    const audio = new URL(route.request().url()).searchParams.get(
      'playback_audio'
    );
    if (audio !== 'ja')
      return route.fulfill({
        status: 404,
        json: { success: false, error: 'no_working_source' },
      });
    return route.fulfill({
      json: {
        success: true,
        resolved_anime: {
          ani_id: '113415',
          slug: 'test',
          status: 'verified',
          resolved_by: 'direct_anilist',
        },
        episode: { number: 1, ep_token: '1', hasSub: true, hasDub: false },
        stream: {
          url: ORIGIN + '/ja.m3u8',
          lang: 'sub',
          server: 'Local',
          tracks: [],
          format: 'hls',
        },
        fallback: { applied: false, from: null, to: null, reason: null },
        debug: { latency_ms: 0 },
      },
    });
  });

  const audio = page.locator('.av-team').first();
  const russian = page.getByRole('option').filter({ hasText: 'Russian' });
  await page.goto('/watch/113415/play', { waitUntil: 'domcontentloaded' });
  await expect(audio).toContainText('Ready');
  expect(loaded).not.toContain('ru');

  await audio.click();
  await russian.click();
  await expect(audio).toContainText('Russian');
  await expect.poll(() => loaded.includes('ru')).toBe(true);

  await audio.click();
  await page.getByRole('option').filter({ hasText: 'Japanese Dub' }).click();
  await expect(audio).toContainText('Japanese Dub');
  await expect(audio).toContainText('Ready');

  await page.evaluate(() =>
    localStorage.setItem('otakufusion:russian-audio', 'off')
  );
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(audio).toContainText('Ready');
  await audio.click();
  await expect(page.getByRole('option').first()).toBeVisible();
  await expect(russian).toHaveCount(0);
});
