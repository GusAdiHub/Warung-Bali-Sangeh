import { randomBytes } from "node:crypto";
import { defineConfig } from "@playwright/test";
const baseURL = "http://127.0.0.1:3100";
process.env.WBS_E2E_PASSWORD ??= randomBytes(24).toString("hex");
export default defineConfig({
  testDir: "./e2e",
  use: { baseURL },
  webServer: [
    {
      command: "cd ../backend && .venv/bin/python -m tests.e2e_server",
      url: "http://127.0.0.1:8100/api/v1/health",
      env: { APP_ORIGIN: baseURL },
      gracefulShutdown: { signal: "SIGINT", timeout: 10000 },
    },
    {
      command: "npm run dev -- --hostname 127.0.0.1 --port 3100",
      url: baseURL,
      env: { API_ORIGIN: "http://127.0.0.1:8100" },
    },
  ],
});
