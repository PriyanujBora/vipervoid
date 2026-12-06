import { createServer } from "vite";
import { chromium } from "playwright-core";
import { writeFile, readFile, mkdir } from "node:fs/promises";
const vite = await createServer({
  server: { host: "127.0.0.1", port: 0, strictPort: false },
  logLevel: "error",
});
await vite.listen();
const base = "http://127.0.0.1:" + vite.httpServer.address().port;
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "msedge",
  headless: true,
});
try {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.error("Browser:", e.message));
  await page.goto(base, { waitUntil: "networkidle" });
  const result = await page.evaluate(async () => {
    const { tools } = await import("/src/registry.js");
    return tools.map((t) => ({
      id: t.id,
      title: t.title,
      description: t.description,
      category: t.category,
      mount: typeof t.mount === "function",
      fields: (t.fields || []).map((f) => f.label),
    }));
  });
  const catalog = JSON.parse(await readFile("docs/catalog.json", "utf8"));
  const ids = new Set(result.map((t) => t.id));
  await mkdir(".audit", { recursive: true });
  await writeFile(".audit/registered.json", JSON.stringify(result));
  console.log("Total registered", result.length, "of", catalog.length);
  for (const c of new Set(catalog.flatMap((t) => t.categories))) {
    const missing = catalog.filter(
      (t) => t.categories.includes(c) && !ids.has(t.id),
    );
    if (missing.length)
      console.log(c, missing.length, missing.map((x) => x.id).join(" "));
  }
  if (
    ids.size !== catalog.length ||
    ids.size !== result.length ||
    catalog.some((entry) => !ids.has(entry.id))
  )
    throw Error("The local registry diverges from the published catalog.");
} finally {
  await browser.close();
  await vite.close();
}
