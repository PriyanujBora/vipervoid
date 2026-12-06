import { preview } from "vite";
import { webkit, firefox } from "playwright-core";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";
const server = await preview({
  build: { outDir: process.env.OUT_DIR ?? 'dist' },
  preview: { host: "127.0.0.1", port: 0 },
  logLevel: "error",
});
const origin = "http://127.0.0.1:" + server.httpServer.address().port;
try {
  for (const [name, engine] of Object.entries({ webkit, firefox })) {
    const browser = await engine.launch({ headless: true });
    try {
      const page = await browser.newPage({
        viewport: { width: 390, height: 844 },
        isMobile: name === "webkit",
        hasTouch: true,
        deviceScaleFactor: 2,
      });
      const faults = [];
      page.on("pageerror", (e) => {
        faults.push(e.message);
        console.error(name, e.message);
      });
      await page.goto(origin);
      await page.locator("h1").waitFor();
      await page.evaluate(() => document.fonts.ready);
      for (const width of [320, 390, 768]) {
        await page.setViewportSize({ width, height: 844 });
        assert.equal(
          await page.evaluate(() => document.documentElement.scrollWidth),
          width,
        );
      }
      await page.setViewportSize({ width: 390, height: 844 });
      await page.getByRole("button", { name: "Paste text" }).click();
      await page.locator("#text-input").fill('{"alpha":1}');
      await page.goto(origin + "/?tool=json-formatter");
      const json = page.getByRole("textbox", { name: "JSON input" });
      await json.fill('{"alpha":1}');
      await page.getByRole("button", { name: "Beautify" }).click();
      assert.match(await json.inputValue(), /"alpha": 1/);
      await page.goto(origin + "/?tool=length-converter");
      await page.getByLabel("From", { exact: true }).selectOption("mi");
      await page.getByLabel("To", { exact: true }).selectOption("km");
      assert.match(await page.locator("output").textContent(), /1.609344 km/);
      await page.goto(origin + "/?tool=gradient-generator");
      await page.getByLabel("Gradient", { exact: true }).selectOption("Radial");
      await page.getByRole("button", { name: "Export PNG" }).click();
      await page.getByRole("link", { name: "Download" }).waitFor();
      let size = await page.evaluate(async () => {
        const img = new Image();
        img.src = document.querySelector("#result a[download]").href;
        await img.decode();
        return [img.naturalWidth, img.naturalHeight];
      });
      assert.deepEqual(size, [1200, 630]);
      await page.goto(origin + "/?tool=profile-picture-maker");
      await page.getByLabel("Headline", { exact: true }).fill("Hello");
      await page.getByRole("button", { name: "Export PNG" }).click();
      await page.getByRole("link", { name: "Download" }).waitFor();
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth),
        390,
      );
      assert.deepEqual(faults, []);
      await fs.mkdir(".audit", { recursive: true });
      await page.screenshot({ path: ".audit/" + name + "-social.png" });
      console.log(
        name +
          " passed handheld-width reflow, paste, JSON edit, live unit conversion, gradient PNG and social PNG controls.",
      );
    } finally {
      await browser.close();
    }
  }
} finally {
  await new Promise((resolve) => server.httpServer.close(resolve));
}
