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
    // The static export (npm run e2e builds it with ADMIN_BUILD=1), served as GitHub Pages serves it.
    command: `node tests/e2e/serve.mjs`,
    url: `http://localhost:${PORT}/path/`,
    reuseExistingServer: false,
    env: { PORT: String(PORT) },
    timeout: 60_000,
  },
});
