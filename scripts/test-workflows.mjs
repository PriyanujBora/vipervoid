import { createServer } from "vite";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
const vite = await createServer({
  server: { host: "127.0.0.1", port: 0, hmr: false },
  logLevel: "error",
});
await vite.listen();
const base = "http://127.0.0.1:" + vite.httpServer.address().port;
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "msedge",
});
let checks = [];
try {
  const context = await browser.newContext({
    serviceWorkers: "block",
    timezoneId: "UTC",
    locale: "en-US",
  });
  const faults = [],
    offsite = [];
  const page = await context.newPage();
  page.on("pageerror", (e) => faults.push(e.message));
  await context.route("**/*", (r) => {
    const url = r.request().url();
    if (/^https?:/.test(url) && !url.startsWith(base + "/")) {
      offsite.push(url);
      return r.abort();
    }
    return r.continue();
  });
  await page.goto(base);
  checks = await page.evaluate(async () => {
    const f = await import("/scripts/workflow-fixtures.js");
    return f.run();
  });
  for (const id of [
    "stopwatch",
    "timer",
    "pomodoro-timer",
    "timezone-converter",
  ]) {
    try {
      await page.goto(base + "/?tool=" + id);
      const editor = page.locator("#custom-editor");
      await editor.waitFor();
      if (id === "timezone-converter") {
        await page
          .getByLabel("Input time zone")
          .selectOption("America/New_York");
        await page
          .getByLabel("Date and time", { exact: true })
          .fill("2025-03-09T02:30");
        assert.ok(
          await page
            .getByRole("button", { name: "Use UTC result" })
            .isDisabled(),
        );
        await page
          .getByLabel("Date and time", { exact: true })
          .fill("2025-11-02T01:30");
        const select = page.getByLabel("Occurrence of repeated time");
        assert.equal(await select.locator("option").count(), 2);
        await select.selectOption({ index: 1 });
        await page.getByRole("button", { name: "Use UTC result" }).click();
        await page.locator("#result pre").waitFor();
        assert.equal(
          await page.locator("#result pre").textContent(),
          "2025-11-02T06:30:00.000Z",
        );
      } else {
        if (id === "timer")
          await editor.getByLabel("Minutes", { exact: true }).fill("2");
        await editor
          .getByRole("button", { name: "Start", exact: true })
          .click();
        if (id === "stopwatch") {
          await page.waitForTimeout(180);
          await editor.getByRole("button", { name: "Record lap" }).click();
          assert.equal(await editor.locator("ol li").count(), 1);
        }
        await editor.getByRole("button", { name: "Pause" }).click();
        const current = await editor.locator("output").textContent();
        await page.waitForTimeout(250);
        assert.equal(await editor.locator("output").textContent(), current);
        await editor.getByRole("button", { name: "Reset" }).click();
        assert.ok(
          await editor
            .getByRole("button", { name: "Start", exact: true })
            .isVisible(),
        );
      }
      checks.push({ id, status: "passed" });
    } catch (e) {
      checks.push({ id, status: "failed", message: e.message });
    }
  }
  await fs.mkdir(".audit", { recursive: true });
  await fs.writeFile(
    ".audit/workflow-smoke.json",
    JSON.stringify({ checks, offsite, faults }, null, 2),
  );
  const failed = checks.filter((x) => x.status === "failed");
  console.log(
    checks.length - failed.length,
    "/",
    checks.length,
    "workflow checks passed",
  );
  if (failed.length) console.log(failed);
  assert.deepEqual(offsite, []);
  assert.deepEqual(faults, []);
  assert.equal(failed.length, 0);
} finally {
  await browser.close();
  await vite.close();
}
