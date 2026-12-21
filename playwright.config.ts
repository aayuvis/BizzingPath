import { defineConfig } from "@playwright/test";

const PORT = 3100;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  reporter: [["list"]],
  use: { baseURL: `http://localhost:${PORT}`, trace: "off" },
  projects: [
    { name: "phone", use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 } },
    { name: "desktop", use: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 } },
  ],
  webServer: {
    // The built app. ADMIN_OPEN lets the content browser open without Supabase keys.
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/path`,
    reuseExistingServer: false,
    env: { ADMIN_OPEN: "1" },
    timeout: 60_000,
  },
});
