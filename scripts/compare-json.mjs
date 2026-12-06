import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { preview } from "vite";

const example = '{"invoice":9007199254740993,"rate":1.2300,"value":"\\u0061"}';
const server = await preview({
  preview: { host: "127.0.0.1", port: 0 },
  logLevel: "error",
});
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "msedge",
});
try {
  const local = "http://127.0.0.1:" + server.httpServer.address().port;
  for (const [site, url] of [
    ["public", "https://jellykit.site/tools/json-formatter/"],
    ["local", local + "/?tool=json-formatter"],
  ]) {
    const context = await browser.newContext({
      serviceWorkers: "block",
      viewport: { width: 390, height: 844 },
    });
    const page = await context.newPage(),
      origin = new URL(url).origin;
    await context.route("**/*", (route) => {
      const request = route.request();
      if (
        !["GET", "HEAD"].includes(request.method()) ||
        new URL(request.url()).origin !== origin
      )
        return route.abort();
      return route.continue();
    });
    await page.goto(url, { waitUntil: "domcontentloaded" });
    const input = page.getByRole("textbox", {
      name: "JSON input",
      exact: true,
    });
    await input.fill(example);
    const extraStep=!(await page.getByRole("button",{name:"Beautify",exact:true}).isVisible()); if(extraStep)await page.getByRole("button",{name:"Details",exact:true}).click();
    await page.getByRole("button", { name: "Beautify", exact: true }).click();
    await page.waitForFunction(() =>
      [...document.querySelectorAll("textarea")].some(
        (el) =>
          el.getAttribute("aria-label") === "JSON input" &&
          el.value.includes("\n"),
      ),
    );
    const pretty = await input.inputValue();
    const result = {
      largeInteger: pretty.includes("9007199254740993"),
      trailingZeroes: pretty.includes("1.2300"),
      escapeSpelling: pretty.includes("\\u0061"),
    };
    console.log(site, {extraStep, ...result});
    if (site === "local")
      assert.deepEqual(result, {
        largeInteger: true,
        trailingZeroes: true,
        escapeSpelling: true,
      });
    await context.close();
  }
} finally {
  await browser.close();
  await new Promise((r) => server.httpServer.close(r));
}

