// Usage: node scripts/shot.mjs <path> <out.png> [width=390] [height=844] [--full] [--login=email:senha]
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import os from "node:os";

const libs = `${os.homedir()}/.local/e2e-libs/usr/lib/x86_64-linux-gnu`;
if (existsSync(libs) && !process.env.LD_LIBRARY_PATH?.includes(libs)) {
  const run = spawnSync(process.execPath, process.argv.slice(1), {
    stdio: "inherit",
    env: { ...process.env, LD_LIBRARY_PATH: libs },
  });
  process.exit(run.status ?? 1);
}
const { chromium } = await import("@playwright/test");
const flags = process.argv.slice(2).filter((a) => a.startsWith("--"));
const [route, out, width = "390", height = "844"] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const base = process.env.BASE_URL ?? "http://localhost:3000";
const browser = await chromium.launch();
try {
  const context = await browser.newContext({ viewport: { width: +width, height: +height }, baseURL: base, locale: "pt-BR" });
  const login = flags.find((f) => f.startsWith("--login="))?.slice(8);
  if (login) {
    const [email, password] = login.split(":");
    const r = await context.request.post("/api/auth/sign-in/email", { data: { email, password }, headers: { origin: base } });
    if (!r.ok()) throw new Error(`login ${r.status()}: ${await r.text()}`);
  }
  const page = await context.newPage();
  page.on("console", (m) => m.type() === "error" && console.log("console.error:", m.text().slice(0, 500)));
  page.on("pageerror", (e) => console.log("pageerror:", e.message.slice(0, 500)));
  const response = await page.goto(route, { waitUntil: "load" });
  await page.waitForTimeout(1200);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  await page.screenshot({ path: out, fullPage: flags.includes("--full") });
  console.log(`status ${response?.status()} | horizontal overflow ${overflow}px | ${page.url()}`);
} finally {
  await browser.close();
}
