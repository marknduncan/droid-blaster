import { defineConfig } from '@playwright/test';

const port = 5176;
const chrome =
  process.env.CHROME_PATH ||
  '/usr/bin/google-chrome-stable';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 30_000,
  expect: { timeout: 10_000 },
  reporter: 'list',
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    viewport: { width: 1280, height: 720 },
    launchOptions: {
      executablePath: chrome,
      args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=swiftshader'],
    },
  },
  webServer: {
    command: `npx vite --host 127.0.0.1 --port ${port} --bypass-lock`,
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
