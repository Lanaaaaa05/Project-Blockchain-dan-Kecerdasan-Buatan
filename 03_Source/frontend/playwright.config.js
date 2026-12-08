import { defineConfig } from "@playwright/test";

/**
 * Konfigurasi Playwright untuk Black-Box E2E Testing Frontend KonservaBorneo.
 * Menggunakan Microsoft Edge yang terpasang di Windows agar tidak perlu mengunduh browser tambahan.
 */
export default defineConfig({
  testDir: "./e2e",
  timeout: 30000,
  fullyParallel: false,
  retries: 0,
  reporter: [
    ["list"],
    ["json", { outputFile: "../../05_Test_dan_Deployment/integrasi/e2e_blackbox_results.json" }],
  ],
  use: {
    baseURL: "http://127.0.0.1:5173",
    channel: "msedge",
    headless: true,
    viewport: { width: 1280, height: 800 },
    screenshot: "only-on-failure",
  },
  webServer: {
    command: "npm run dev -- --host 127.0.0.1 --port 5173 --strictPort",
    url: "http://127.0.0.1:5173",
    reuseExistingServer: !process.env.CI,
    timeout: 30000,
    stdout: "pipe",
    stderr: "pipe",
  },
});
