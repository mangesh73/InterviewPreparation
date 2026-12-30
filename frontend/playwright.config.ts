import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "e2e",
  workers: 1,
  timeout: 45000,
  expect: { timeout: 7000 },
  use: {
    launchOptions: { executablePath: process.env["CHROME_PATH"] },
    screenshot: "only-on-failure",
  },
});
