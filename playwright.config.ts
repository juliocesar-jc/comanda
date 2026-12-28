import { existsSync } from "node:fs";
import os from "node:os";
import { defineConfig, devices } from "@playwright/test";

// Machines without the system browser libraries can keep a local copy here.
const libs = `${os.homedir()}/.local/e2e-libs/usr/lib/x86_64-linux-gnu`;
if (existsSync(libs)) process.env.LD_LIBRARY_PATH = libs;

/** Runs against the production build: npm run build && npm run test:e2e */
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 45_000,
  // One shared in-memory database, and several tests change the same store.
  workers: 1,
  reporter: "list",
  use: { baseURL: "http://localhost:3000", locale: "pt-BR", timezoneId: "America/Sao_Paulo", trace: "retain-on-failure" },
  projects: [{ name: "celular", use: { ...devices["Pixel 7"] } }],
  webServer: {
    command: "npx next start -p 3000",
    url: "http://localhost:3000/robots.txt",
    env: { COMANDA_DB: "memory" },
    timeout: 60_000,
    // A leftover server would silently test an old build.
    reuseExistingServer: false,
  },
});
