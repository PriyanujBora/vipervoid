import { chromium } from "playwright-core";
import { preview } from "vite";
const server = await preview({
  build: { outDir: process.argv[2] || "dist" },
  preview: { port: 0, host: "127.0.0.1" },
  logLevel: "error",
});
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "msedge",
});
try {
  for (const width of [390, 1440]) {
    for (const path of [
      "/",
      "/tools/json-formatter/",
      "/tools/csv-studio/",
      "/categories/pdf/",
    ]) {
      const context = await browser.newContext({
        viewport: { width, height: 844 },
        serviceWorkers: "block",
      });
      await context.addInitScript(() => {
        const observations = (window.searchLayout = { shift: 0, paint: 0 });
        let first = 0,
          last = 0,
          sum = 0;
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (entry.hadRecentInput) continue;
            if (
              entry.startTime - last > 1000 ||
              entry.startTime - first > 5000
            ) {
              first = entry.startTime;
              sum = 0;
            }
            last = entry.startTime;
            sum += entry.value;
            observations.shift = Math.max(observations.shift, sum);
          }
        }).observe({ type: "layout-shift", buffered: true });
        new PerformanceObserver((list) => {
          observations.paint = list.getEntries().at(-1).startTime;
        }).observe({ type: "largest-contentful-paint", buffered: true });
      });
      const page = await context.newPage();
      await page.route(/\/assets\/studios-[^/]+\.js$/, async (route) => {
        await new Promise((r) => setTimeout(r, 250));
        await route.continue();
      });
      await page.goto(
        "http://127.0.0.1:" + server.httpServer.address().port + path,
      );
      await page.locator(".topbar").waitFor();
      await page.locator("[data-editor-loading]").waitFor({ state: "hidden" });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(500);
      const { shift, paint } = await page.evaluate(() => window.searchLayout);
      console.log(
        width,
        path,
        "CLS",
        shift.toFixed(3),
        "LCP",
        Math.round(paint) + "ms",
      );
      await context.close();
    }
  }
} finally {
  await browser.close();
  await new Promise((r) => server.httpServer.close(r));
}
