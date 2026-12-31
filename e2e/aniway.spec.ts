import { test, expect } from '@playwright/test';
import { PrismaClient } from '@prisma/client';
import { loadEnvConfig } from '@next/env';
import { randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import bcrypt from 'bcrypt';

test('login establishes an isolated session and survives reload', async ({
  page,
}) => {
  loadEnvConfig(process.cwd(), true);
  expect(new URL(process.env.DATABASE_URL!).hostname).toBe('127.0.0.1');
  const db = new PrismaClient();
  const username = 'e2e_' + randomBytes(8).toString('hex');
  const password = randomBytes(20).toString('hex');
  let id: string | undefined;
  try {
    id = (
      await db.user.create({
        data: { username, passwordHash: await bcrypt.hash(password, 12) },
      })
    ).id;
    expect((await page.request.get('/api/progress')).status()).toBe(401);
    await page.goto('/auth/login?next=%2Fprofile', {
      waitUntil: 'domcontentloaded',
    });
    await page.locator('[name=identifier]').fill(username);
    await page.locator('[name=password]').fill(password);
    await page.locator('.way-submit').click();
    await expect(page).toHaveURL(/\/profile(?:\?.*)?$/);
    await page.reload({ waitUntil: 'domcontentloaded' });
    expect(
      (await (await page.request.get('/api/auth/me')).json()).user?.id
    ).toBe(id);
    expect((await page.request.get('/api/progress')).status()).toBe(200);
  } finally {
    if (id) await db.user.deleteMany({ where: { id, username } });
    await db.$disconnect();
  }
});

test('player resolves, plays and pauses a local episode', async ({
  page,
}, info) => {
  const hd = process.env.WAY_GPU_HD;
  const [w, h] = hd === '1080' ? [1920, 1080] : hd ? [1280, 720] : [320, 180];
  if (hd) await page.setViewportSize({ width: 2560, height: 1440 });
  const file = info.outputPath('sample.mpegts');
  execFileSync('ffmpeg', [
    '-loglevel',
    'error',
    '-y',
    '-f',
    'lavfi',
    '-i',
    hd
      ? 'testsrc2=s=' +
        w +
        'x' +
        h +
        ':r=24,drawgrid=width=40:height=40:thickness=1:color=white@0.55'
      : 'testsrc2=s=320x180:r=24',
    '-t',
    '40',
    '-c:v',
    'libx264',
    '-pix_fmt',
    'yuv420p',
    '-f',
    'mpegts',
    file,
  ]);
  await page.route('**/api/stream?*', (r) =>
    r.fulfill({ status: 404, json: {} })
  );
  await page.route('**/api/m3u8-proxy?*', (r) =>
    r.fulfill({
      contentType: 'application/vnd.apple.mpegurl',
      body: '#EXTM3U\n#EXT-X-VERSION:3\n#EXT-X-TARGETDURATION:40\n#EXTINF:40,\nhttp://localhost:3001/sample.ts\n#EXT-X-ENDLIST\n',
    })
  );
  await page.route('**/sample.ts', (r) =>
    r.fulfill({ path: file, contentType: 'video/mp2t' })
  );
  await page.route('**/api/anikoto/match?*', (r) =>
    r.fulfill({ json: { success: true, hasJapanese: true, hasEnglish: true } })
  );
  let englishChecks = 0,
    japaneseChecks = 0;
  await page.route('**/api/watch/resolve?*', (r) => {
    const audio = new URL(r.request().url()).searchParams.get('playback_audio');
    if (audio === 'en') englishChecks++;
    if (audio === 'ja') japaneseChecks++;
    return r.fulfill({
      json: {
        success: true,
        resolved_anime: {
          ani_id: '113415',
          slug: 'test',
          status: 'verified',
          resolved_by: 'direct_anilist',
        },
        segments: {
          intro: { start: 3, end: 8 },
          outro: { start: 25, end: 33 },
        },
        episode: { number: 1, ep_token: '1', hasSub: true, hasDub: true },
        stream: {
          url: 'http://localhost:3001/' + audio + '.m3u8',
          lang: audio === 'en' ? 'dub' : 'sub',
          server: 'Local',
          tracks: [],
          format: 'hls',
        },
        fallback: { applied: !audio, from: null, to: null, reason: null },
        debug: { latency_ms: 0 },
      },
    });
  });
  if (!process.env.WAY_GPU_TEST)
    await page.addInitScript(() =>
      Object.defineProperty(navigator, 'gpu', { value: undefined })
    );
  await page.goto('/watch/113415/play', { waitUntil: 'domcontentloaded' });
  const video = page.locator('.of-player video').first();
  await expect(video).toBeVisible();
  await expect
    .poll(() => video.evaluate((v) => (v as HTMLVideoElement).duration))
    .toBeCloseTo(40, 0);
  // A click can pause an autoplay that started between checking paused and clicking.
  await video.evaluate((v) => (v as HTMLVideoElement).play());
  await expect
    .poll(() => video.evaluate((v) => (v as HTMLVideoElement).currentTime))
    .toBeGreaterThan(0.3);
  const audio = page.locator('.av-team').first();
  const original = await video.elementHandle();
  const episodes = page
    .locator('.av-bar-row .way-select:not(.av-team)')
    .first();
  for (const trigger of [episodes, audio]) {
    await trigger.hover();
    await page.waitForTimeout(220);
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await page.mouse.down();
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect(trigger).toHaveCSS('transform', 'none');
    await page.mouse.up();
    await expect(trigger.locator('svg:last-child')).toHaveCSS(
      'transform',
      'matrix(-1, 0, 0, -1, 0, 0)'
    );
    if (trigger === episodes) await page.keyboard.press('Escape');
  }
  await expect(
    page.getByRole('option').filter({ hasText: 'English Dub' })
  ).toBeVisible();
  await expect(page.locator('.way-audio')).not.toContainText(
    /checking|unverified|failed/i
  );
  await page.keyboard.press('Escape');
  expect(await original?.evaluate((v) => v.isConnected)).toBe(true);
  await expect(page.locator('.way-audio')).toBeHidden();
  await video.hover({ force: true });
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await expect(video).toHaveJSProperty('paused', true);
  const skip = page.locator('[data-skip-segment]');
  const markers = page.locator('.art-chapter[data-segment]');
  await expect(markers).toHaveCount(2);
  await video.hover({ force: true });
  await markers.first().hover({ force: true });
  await expect(page.locator('.art-chapter-title')).toBeVisible({
    timeout: 3000,
  });
  await expect(page.locator('.art-chapter-title')).toContainText(
    '00:03 – 00:08'
  );
  for (const [start, end] of [
    [3, 8],
    [25, 33],
  ]) {
    await video.evaluate((el, n) => {
      (el as HTMLVideoElement).currentTime = n;
    }, start + 1);
    await expect(skip).toBeVisible();
    await expect(skip).toContainText(
      '00:' +
        String(start).padStart(2, '0') +
        ' – 00:' +
        String(end).padStart(2, '0')
    );
    const ring = skip.locator('[data-progress]');
    await expect
      .poll(() =>
        ring.evaluate((el) =>
          Number((el as SVGCircleElement).style.strokeDashoffset)
        )
      )
      .toBeCloseTo(1 - 1 / (end - start), 2);
    await skip.click();
    await expect
      .poll(() => video.evaluate((el) => (el as HTMLVideoElement).currentTime))
      .toBeCloseTo(end, 1);
    await expect(skip).toBeHidden();
    await expect(video).toHaveJSProperty('paused', true);
  }
  await video.evaluate((el) => {
    (el as HTMLVideoElement).currentTime = 1;
  });
  await video.hover({ force: true });
  await page.locator('[data-way-menu="quality"]').click();
  const upscale = page.locator('[data-upscale]');
  await expect(upscale).toHaveCount(0);
  if (process.env.WAY_GPU_TEST) {
    const factor = w <= 960 ? 4 : 2;
    await expect(page.locator('[data-upscale-note]')).toContainText(
      w * factor + ' × ' + h * factor
    );
    const canvas = page.locator('canvas.way-upscale');
    await expect(canvas).toBeVisible();
    await expect(canvas).toHaveAttribute('width', String(w * factor));
    await expect(canvas).toHaveAttribute('height', String(h * factor));
    expect(
      await canvas.evaluate((el) => {
        const rect = el.getBoundingClientRect();
        el.style.pointerEvents = 'auto';
        const elements = document.elementsFromPoint(
          rect.x + rect.width / 2,
          rect.y + rect.height / 2
        );
        el.style.pointerEvents = '';
        return (
          elements.includes(el) &&
          elements.indexOf(el) <
            elements.indexOf(document.querySelector('.of-player video')!)
        );
      })
    ).toBe(true);
    if (hd) {
      const style = await page.addStyleTag({
        content:
          'html{scrollbar-gutter:auto!important}.art-video-player{position:fixed!important;inset:0!important;width:2560px!important;height:1440px!important;z-index:9999!important}.art-video-player > :not(video,canvas){visibility:hidden!important}',
      });
      await canvas.scrollIntoViewIfNeeded();
      const capture = async () =>
        execFileSync(
          'ffmpeg',
          [
            '-loglevel',
            'error',
            '-i',
            'pipe:0',
            '-pix_fmt',
            'rgb24',
            '-f',
            'rawvideo',
            'pipe:1',
          ],
          { input: await page.screenshot(), maxBuffer: 20000000 }
        );
      const enhanced = await capture();
      await canvas.evaluate((el) => (el.style.visibility = 'hidden'));
      const raw = await capture();
      let changed = 0,
        delta = 0;
      for (let i = 0; i < raw.length; i++) {
        const d = Math.abs(raw[i] - enhanced[i]);
        if (d > 4) changed++;
        delta += d;
      }
      console.log(
        'QHD',
        await canvas.boundingBox(),
        changed / raw.length,
        delta / raw.length
      );
      expect(changed / raw.length).toBeGreaterThan(0.001);
      await canvas.evaluate((el) => (el.style.visibility = ''));
      await style.evaluate((el) => el.parentNode?.removeChild(el));
    }
    const compare = page.locator('[data-compare]');
    await compare.click();
    await expect(canvas).toHaveCSS('clip-path', 'inset(0px 0px 0px 50%)');
    await expect(page.locator('.way-compare')).toBeVisible();
    const handle = page.locator('.way-compare button');
    const box = (await handle.boundingBox())!;
    await page.mouse.move(box.x + 19, box.y + 19);
    await page.mouse.down();
    await page.mouse.move(box.x - 110, box.y + 19, { steps: 5 });
    await page.mouse.up();
    expect(Number(await handle.getAttribute('aria-valuenow'))).toBeLessThan(50);
    await expect(video).toHaveJSProperty('paused', true);
    await expect(compare).toBeHidden({ timeout: 2000 });

    await page.locator('[data-way-menu="quality"]').click();
    await compare.click();
    await expect(canvas).toHaveCSS('clip-path', 'none');
    await video.evaluate(async (el) => {
      const v = el as HTMLVideoElement;
      v.currentTime = 5;
      await v.play();
    });
    await expect
      .poll(() => video.evaluate((el) => (el as HTMLVideoElement).currentTime))
      .toBeGreaterThan(6);
    await video.evaluate((el) => (el as HTMLVideoElement).pause());
    await expect(canvas).toBeVisible();
    await video.hover({ force: true });
  } else {
    await expect(page.locator('canvas.way-upscale')).toHaveCount(0);
    await expect(page.locator('[data-compare]')).toBeHidden();
    await expect(page.locator('[data-upscale-note]')).toBeVisible();
  }
  await page.keyboard.press('Escape');
  await audio.click();
  await page.getByRole('option').filter({ hasText: 'English Dub' }).click();
  await expect(audio).toContainText('English Dub');
  if (process.env.WAY_GPU_TEST)
    await expect(page.locator('canvas.way-upscale')).toBeVisible();
  await expect
    .poll(() => video.evaluate((v) => (v as HTMLVideoElement).duration))
    .toBeCloseTo(40, 0);
  await audio.click();
  await expect(
    page.getByRole('option').filter({ hasText: 'Japanese Dub' })
  ).toBeVisible();
  await expect(page.locator('.way-audio')).not.toContainText(
    /checking|unverified|failed/i
  );
  expect(englishChecks).toBe(1);
  await page.getByRole('option').filter({ hasText: 'Japanese Dub' }).click();
  await expect(audio).toContainText('Japanese Dub');
  await expect
    .poll(() => video.evaluate((v) => (v as HTMLVideoElement).duration))
    .toBeCloseTo(40, 0);
  expect(japaneseChecks).toBe(1);
});

test('catalog bookmarks hydrate and respond to guest input', async ({
  page,
}) => {
  const issues: string[] = [];
  page.on('pageerror', (err) => issues.push(err.message));
  page.on('console', (msg) => {
    if (
      ['warning', 'error'].includes(msg.type()) &&
      /hydrat|server rendered HTML/i.test(msg.text())
    )
      issues.push(msg.text());
  });
  await page.goto('/anime', { waitUntil: 'domcontentloaded' });
  const bookmark = page.locator('.av-tile button.av-save').first();
  await expect(bookmark).toBeEnabled();
  await bookmark.click();
  await expect(page.locator('.of-auth-toast')).toBeVisible();
  expect(issues).toEqual([]);
});

test('cards rise in and motion has no menu switch', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() =>
    localStorage.setItem('way:hero-motion', 'off')
  );
  await page.goto('/anime', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.av-tile button.av-save').first()).toBeEnabled();
  await expect(page.locator('.av-tile').first()).toHaveCSS(
    'animation-name',
    'way-card-in'
  );
  // A card below the fold waits, then becomes fully visible once reached.
  const last = page.locator('.av-tile').last();
  await expect(last).toHaveAttribute('data-wait', '');
  await last.scrollIntoViewIfNeeded();
  await expect(last).not.toHaveAttribute('data-wait');
  await expect(last).toHaveCSS('opacity', '1');
  await expect(page.locator('.av-tile img').first()).toHaveCSS(
    'animation-name',
    'none'
  );
  await expect(page.locator('.av-catalog > h1')).toHaveCSS(
    'animation-name',
    'way-slide-in'
  );
  await page.locator('.av-drop.av-more > button').first().click();
  await expect(page.locator('.way-motion-toggle')).toHaveCount(0);
});
test('hero replaces previous artwork and title together', async ({ page }) => {
  await page.goto('/discover/top', { waitUntil: 'domcontentloaded' });
  const hero = page.locator('.av-podium');
  const buttons = hero.locator('nav button');
  await expect(buttons.nth(1)).toBeVisible();
  for (const n of [1, 2, 0]) {
    const state = await buttons.nth(n).evaluate(async (button) => {
      (button as HTMLButtonElement).click();
      await new Promise(requestAnimationFrame);
      const section = button.closest('section')!;
      return [
        section.querySelector('strong')?.textContent,
        section.querySelectorAll(':scope > img').length,
      ];
    });
    expect(state).toEqual(['#' + (n + 1), 1]);
  }
});

test('library reserves the grid and displays the first batch independently', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const rows = Array.from({ length: 424 }, (_, i) => ({
    animeId: i + 1,
    status: 'COMPLETED',
    score: 100,
    progress: 24,
  }));
  await page.route('**/api/auth/me', (route) =>
    route.fulfill({ json: { user: { id: 'test', username: 'test' } } })
  );
  let release!: () => void;
  const waiting = new Promise<void>((resolve) => {
    release = resolve;
  });
  let finish!: () => void;
  const remaining = new Promise<void>((resolve) => {
    finish = resolve;
  });
  await page.route('**/api/library*', async (route) => {
    const ids = new URL(route.request().url()).searchParams.get('ids');
    if (!ids) return route.fulfill({ json: rows });
    await (ids.startsWith('1,') ? waiting : remaining);
    await route.fulfill({
      json: ids.split(',').map((id) => ({
        ...rows[Number(id) - 1],
        anime: {
          id,
          title: 'Anime ' + id,
          genres: ['Action'],
          tvInfo: { showType: 'TV' },
        },
      })),
    });
  });
  try {
    await page.goto('/library?tab=lists', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.shelf-grid .card-bone')).toHaveCount(30);
    await page.evaluate(() => document.fonts.ready.then(() => true));
    const box = await page.locator('.shelf-grid .card-bone').nth(6).boundingBox();
    release();
    const items = page.locator('.shelf-item');
    await expect(items).toHaveCount(30);
    expect(await items.nth(6).boundingBox()).toEqual(box);
    finish();
    await items.last().scrollIntoViewIfNeeded();
    await expect(items.nth(30)).toBeAttached();
  } finally {
    release();
    finish();
  }
});

test('guest header controls stay centered at desktop and mobile widths', async ({
  page,
}) => {
  await page.goto('/discover/new');
  const login = page.locator('.av-login');
  await expect(login).toBeVisible();
  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 800 });
    const search = await page.locator('.av-search-trigger').boundingBox();
    const sign = await login.boundingBox();
    expect(search!.height).toBe(sign!.height);
    expect(search!.y).toBeCloseTo(sign!.y, 0);
    expect(sign!.x + sign!.width).toBeLessThanOrEqual(width);
    expect(search!.x + search!.width).toBeLessThan(sign!.x);
    const icon = await page.locator('.av-search-trigger svg').boundingBox();
    expect(icon!.y + icon!.height / 2).toBeCloseTo(
      search!.y + search!.height / 2,
      0
    );
  }
});
