import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  testMatch: '**/*.e2e.ts',
  outputDir: 'test-results',
  workers: 1,
  // CI's runners sometimes stall for many seconds.
  timeout: process.env.CI ? 60_000 : 30_000,
  reporter: process.env.CI ? 'github' : 'list',
});
