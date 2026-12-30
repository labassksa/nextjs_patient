import { defineConfig } from "@playwright/test";

/* Payment regression suite: runs the app locally against a fake API host, so no request can
   reach a real backend or MyFatoorah. Run: npx playwright test -c playwright.payment.config.ts */
const PORT = 3107;

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: /payment-flows\.spec\.ts/,
  outputDir: "test-results/payment",
  timeout: 120_000,
  workers: 1,
  reporter: [["list"]],
  use: { baseURL: `http://localhost:${PORT}`, headless: true, locale: "ar-SA", trace: "retain-on-failure" },
  webServer: {
    command: `npx next build && npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/login`,
    timeout: 480_000,
    reuseExistingServer: false,
    env: { NEXT_PUBLIC_API_URL: "http://api.mock.local/api_labass" },
  },
});
