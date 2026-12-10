import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/browser",
  use: {
    channel: "chrome",
    baseURL: "http://127.0.0.1:5197",
    colorScheme: "light",
  },
  workers: 1,
  webServer: {
    command: "npm run dev -- --host 127.0.0.1 --port 5197 --strictPort",
    url: "http://127.0.0.1:5197",
  },
});
