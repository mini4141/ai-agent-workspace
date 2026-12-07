import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests",
  timeout: 60_000,
  workers: 1,
  reporter: [["list"], ["junit", { outputFile: process.env.PW_JUNIT ?? "test-results/junit.xml" }]],
  use: {
    baseURL: process.env.BASE_URL ?? "http://localhost:8087",
    channel: "chrome", // the installed Google Chrome: no browser download
    viewport: { width: 1280, height: 860 },
    permissions: ["camera", "microphone"],
    launchOptions: {
      args: [
        "--use-fake-device-for-media-stream",
        "--use-fake-ui-for-media-stream",
        "--disable-features=WebRtcHideLocalIpsWithMdns",
      ],
    },
  },
  projects: [
    { name: "e2e", testMatch: "e2e/*.spec.ts" },
    { name: "capture", testMatch: "capture/*.spec.ts" },
  ],
});
