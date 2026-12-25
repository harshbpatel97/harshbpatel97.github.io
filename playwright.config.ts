import { defineConfig } from '@playwright/test';

const channel = process.env.CI ? undefined : 'chrome';
export default defineConfig({
  testDir: 'tests/browser',
  fullyParallel: true,
  // GitHub's machines have no graphics card, so starting the 3D drawing alone can take seconds.
  timeout: process.env.CI ? 60_000 : 25_000,
  expect: { timeout: process.env.CI ? 15_000 : 5_000 },
  forbidOnly: !!process.env.CI,
  workers: process.env.CI ? 2 : 4,
  reporter: 'line',
  use: { baseURL: 'http://localhost:4180', channel },
  webServer: { command: 'npm run serve', port: 4180, reuseExistingServer: false },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'phone', use: { viewport: { width: 390, height: 844 } } },
  ],
});
