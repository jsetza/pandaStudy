import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 300_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    channel: 'chrome',
    baseURL: 'http://localhost:5181',
    viewport: { width: 1440, height: 900 },
  },
  webServer: {
    command: 'npm run preview',
    port: 5181,
    reuseExistingServer: true,
    timeout: 60_000,
  },
})