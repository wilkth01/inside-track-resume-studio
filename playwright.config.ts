import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT || 3100);
export default defineConfig({
  testDir: "tests/e2e",
  globalSetup: "./tests/e2e/global-setup.ts",
  timeout: 90_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: process.env.PW_CHANNEL || undefined,
    trace: "retain-on-failure",
  },
  projects: [
    // PW_CHROMIUM_PATH points at a browser installed outside Playwright's cache (optional).
    { name: "e2e", use: { ...devices["Desktop Chrome"], channel: process.env.PW_CHANNEL || undefined, launchOptions: process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {} } },
  ],
  webServer: {
    command: `npx cross-env LLM_PROVIDER=mock ADMIN_PASSWORD=e2e-staff MOCK_STREAM_DELAY_MS=5 DATABASE_URL=file:./e2e.db NEXT_DIST_DIR=.next-e2e next dev -p ${PORT}`,
    port: PORT,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
