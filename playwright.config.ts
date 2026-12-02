import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;
// Set PW_CHANNEL=chrome to use an installed Google Chrome instead of Playwright's Chromium.
const channel = process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {};

export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}/qi/`,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], ...channel } },
    { name: 'mobile', use: { ...devices['Pixel 7'], ...channel } },
  ],
  webServer: {
    // CI builds in an earlier step; locally we build first.
    command: process.env.CI ? `bun run preview` : `bun run build && bun run preview`,
    url: `http://localhost:${PORT}/qi/`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
