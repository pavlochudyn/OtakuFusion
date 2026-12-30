import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
const browser = await chromium.launch({ channel: 'chrome' });
const source = readFileSync(
  new URL(
    '../node_modules/web-vitals/dist/web-vitals.iife.js',
    import.meta.url
  ),
  'utf8'
);
try {
  for (const path of ['/', '/anime', '/watch/113415']) {
    for (let run = 1; run <= 3; run++) {
      const page = await browser.newPage({
        viewport: { width: 1440, height: 900 },
      });
      await page.addInitScript({
        content:
          source +
          '\n;window.metrics={};for(const name of ["LCP","CLS","INP","TTFB"])webVitals["on"+name](m=>window.metrics[name]=m.value,{reportAllChanges:true})',
      });
      const response = await page.goto('http://localhost:3101' + path, {
        waitUntil: 'domcontentloaded',
      });
      if (!response.ok()) throw Error(String(response.status()));
      const search = page.locator('.av-search-trigger:visible').first();
      await search.waitFor();
      await page.waitForTimeout(3000);
      await search.click();
      await page
        .locator('.av-quick input:visible')
        .first()
        .waitFor({ timeout: 5000 });
      await page.keyboard.press('Escape');
      await page.waitForTimeout(1300);
      const values = await page.evaluate(() => window.metrics);
      console.log(JSON.stringify({ path, run, ...values }));
      await page.close();
    }
  }
} finally {
  await browser.close();
}
