import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/shared',
  timeout: 60_000,
  workers: 2,
  use: { browserName: 'chromium' },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1280, height: 900 } } },
    { name: 'mobile-viewport', use: { viewport: { width: 390, height: 844 } } },
    { name: 'narrow-mobile', use: { viewport: { width: 320, height: 720 } } },
  ],
});
