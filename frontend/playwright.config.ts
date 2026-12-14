import { defineConfig } from "@playwright/test";
const baseURL = "http://127.0.0.1:3100";
export default defineConfig({
  testDir: "./e2e",
  use: { baseURL },
  webServer: [
    {
      command:
        "cd ../backend && .venv/bin/python -m uvicorn app.main:app --port 8100",
      url: "http://127.0.0.1:8100/api/v1/health",
    },
    {
      command: "npm run dev -- --hostname 127.0.0.1 --port 3100",
      url: baseURL,
      env: { API_ORIGIN: "http://127.0.0.1:8100" },
    },
  ],
});
