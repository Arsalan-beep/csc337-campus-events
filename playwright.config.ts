import { defineConfig, devices } from "@playwright/test";

// Own ports, own build folder and a throw-away database: a test run never touches real data.
const WEB = "http://localhost:3100";
const API = "http://localhost:4100";

export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  reporter: "list",
  use: { baseURL: WEB, trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: devices["Desktop Chrome"] }],
  webServer: [
    {
      command: "node server.js",
      cwd: "backend",
      url: `${API}/api/v1/resources`,
      timeout: 300_000, // the first run downloads MongoDB
      env: {
        PORT: "4100",
        MONGO_URI: process.env.TEST_MONGO_URI ?? "",
        MONGODB_URI: "",
        JWT_SECRET: "e2e-secret",
        LOG_LEVEL: "warn",
      },
    },
    {
      command: "npx next build && npx next start -p 3100",
      url: `${WEB}/login`,
      timeout: 300_000,
      env: {
        NEXT_DIST_DIR: ".next-e2e",
        API_BASE_URL: API,
        NEXTAUTH_URL: WEB,
        NEXTAUTH_SECRET: "e2e-secret",
        LOG_LEVEL: "warn",
      },
    },
  ],
});
