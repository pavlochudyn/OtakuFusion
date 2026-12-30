import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './e2e',
  workers: 1,
  timeout: 45000,
  expect: { timeout: 15000 },
  use: {
    channel: 'chrome',
    baseURL: 'http://localhost:3001',
    viewport: { width: 1440, height: 900 },
  },
});
