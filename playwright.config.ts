import { defineConfig } from '@playwright/test';

const channel = process.env.CI ? undefined : 'chrome';
export default defineConfig({
  testDir: 'tests/browser',
  fullyParallel: true,
  timeout: 25_000,
  forbidOnly: !!process.env.CI,
  workers: 4,
  reporter: 'line',
  use: { baseURL: 'http://localhost:4180', channel },
  webServer: { command: 'npm run serve', port: 4180, reuseExistingServer: !process.env.CI },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'phone', use: { viewport: { width: 390, height: 844 } } },
  ],
});
