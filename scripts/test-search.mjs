import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { resolve } from "node:path";
import { preview } from "vite";
import { chromium } from "playwright-core";

const outDir = resolve(process.argv[2] || "dist");
const site = process.argv[3] || "";
const load = (file) => readFile(resolve(outDir, file), "utf8");
const catalog = JSON.parse(
  await readFile(new URL("../docs/catalog.json", import.meta.url), "utf8"),
);
const tools = catalog.map((t) => "/tools/" + t.id + "/");
const categories = [...new Set(catalog.flatMap((t) => t.categories))].map(
  (id) => "/categories/" + id + "/",
);
const recipes = (await readdir(resolve(outDir, "recipes"))).map(
  (id) => "/recipes/" + id + "/",
);
const paths = ["/", "/tools/", "/agents/", ...tools, ...categories, ...recipes];
const privatePaths = [
  "/favorites/",
  "/recent/",
  "/settings/",
];
const content = (html, key) =>
  html.match(
    new RegExp('<meta (?:name|property)="' + key + '" content="([^"]*)"'),
  )?.[1];
const canonical = (html) =>
  html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
const titles = new Set(),
  canonicalUrls = new Set(),
  allLinks = new Set(),
  pages = new Set([...paths, ...privatePaths]);
for (const path of pages) {
  const html = await load("." + path + "index.html");
  const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
  assert.ok(title && !titles.has(title), path + " title");
  titles.add(title);
  assert.equal((html.match(/<h1\b/g) || []).length, 1, path + " heading");
  assert.ok(content(html, "description")?.length > 10, path + " description");
  assert.equal(content(html, "og:title"), title, path + " share title");
  assert.ok(content(html, "og:description"), path + " share description");
  assert.ok(
    !html.includes("https://jellykit.site/tools/"),
    path + " reference-site leak",
  );
  const indexable = site && !privatePaths.includes(path);
  assert.match(content(html, "robots"), indexable ? /^index,/ : /^noindex,/);
  const url = canonical(html);
  if (indexable) {
    assert.ok(url?.startsWith(site + "/"));
    assert.equal(content(html, "og:url"), url);
    canonicalUrls.add(url);
    const data = JSON.parse(
      html.match(/<script id="search-schema"[^>]*>([^<]*)<\/script>/)[1],
    );
    if (data["@graph"]) {
      const crumb = data["@graph"].find((n) => n["@type"] === "BreadcrumbList");
      assert.ok(crumb, path + " BreadcrumbList in @graph");
      assert.ok(
        crumb.itemListElement.every(
          (item, i) =>
            item.position === i + 1 && pages.has(new URL(item.item).pathname),
        ),
      );
    } else {
      assert.equal(data["@type"], path === "/" ? "WebSite" : "BreadcrumbList");
      if (path !== "/")
        assert.ok(
          data.itemListElement.every(
            (item, i) =>
              item.position === i + 1 && pages.has(new URL(item.item).pathname),
          ),
        );
    }
  } else assert.equal(url, undefined);
  const staticAssets = new Set(["/llms.txt", "/.well-known/agent-skills/index.json"]);
  for (const [, href] of html.matchAll(/<a href="(\/[^"]*)"/g)) {
    assert.ok(pages.has(href) || staticAssets.has(href), path + " broken link " + href);
    allLinks.add(href);
  }
}
assert.ok(
  paths.filter((p) => p !== "/").every((p) => allLinks.has(p)),
  "Public pages have internal links",
);
const robots = await load("robots.txt");
if (site) {
  const sitemap = await load("sitemap.xml");
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.deepEqual(new Set(urls), canonicalUrls);
  assert.equal(urls.length, canonicalUrls.size);
  assert.ok(robots.includes("Sitemap: " + site + "/sitemap.xml"));
} else {
  assert.doesNotMatch(robots, /Sitemap:/);
  await assert.rejects(load("sitemap.xml"), { code: "ENOENT" });
}
assert.match(await load("404.html"), /noindex/);
for (const framePath of ["integrations/invoice/index.html", "integrations/pdf/index.html"]) {
  const frameHtml = await load(framePath);
  assert.match(content(frameHtml, "robots"), /^noindex/, framePath + " robots");
  assert.equal(canonical(frameHtml), undefined, framePath + " canonical");
  if (site) assert.ok(!canonicalUrls.has(site + "/" + framePath.replace(/index\.html$/, "")), framePath + " excluded from sitemap");
}
const manifest = JSON.parse(await load("offline-assets.json"));
assert.deepEqual(
  manifest.assets.filter(([p]) => p === "./" || p.endsWith(".html")).map(([p]) => p),
  ["./", "./integrations/invoice/index.html", "./integrations/pdf/index.html"],
);

const server = await preview({
  build: { outDir },
  preview: { host: "127.0.0.1", port: 0 },
  logLevel: "error",
});
const local = "http://127.0.0.1:" + server.httpServer.address().port;
let browser;
try {
  for (const [old, expected] of [
    [
      "/?tool=json-formatter&preset=sample-json",
      "/tools/json-formatter/?preset=sample-json",
    ],
    ["/?view=tools&category=Images", "/categories/images/"],
    ["/tools/json-formatter/index.html", "/tools/json-formatter/"],
    ["/tools/pdf-merge", "/tools/pdf-merge/"],
    ["/tools/exif-viewer/", "/tools/image-metadata/"],
    ["/tools/exif-remover/", "/tools/remove-metadata/"],
    ["/tools/image-palette/", "/tools/color-extractor/"],
    ["/tools/gif-maker-media/", "/tools/gif-maker/"],
  ]) {
    const r = await fetch(local + old, { redirect: "manual" });
    assert.equal(r.status, 308, old);
    assert.equal(r.headers.get("location"), expected, old);
  }
  for (const path of [
    "/tools/missing-tool/",
    "/random.missing",
    "/?tool=missing-tool",
    "/career/",
    "/contact/",
  ])
    assert.equal((await fetch(local + path)).status, 404, path);
  browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || "msedge",
  });
  const ctx = await browser.newContext({ serviceWorkers: "block" });
  const page = await ctx.newPage(),
    errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(local + "/categories/data/");
  await page
    .getByRole("link", { name: /JSON Formatter/ })
    .first()
    .click();
  await page
    .getByRole("textbox", { name: "JSON input", exact: true })
    .fill('{"privateSearchProbe":23}');
  await page.getByRole("button", { name: "Beautify", exact: true }).click();
  assert.equal(new URL(page.url()).pathname, "/tools/json-formatter/");
  assert.equal(await page.locator("main").count(), 1);
  assert.equal(await page.locator("h1").count(), 1);
  assert.equal(await page.title(), "JSON Formatter | vipervoid");
  assert.ok(
    !(await page.locator("head").innerHTML()).includes("privateSearchProbe"),
  );
  assert.equal(await page.locator("link[rel=canonical]").count(), site ? 1 : 0);
  if (site)
    assert.equal(
      await page.locator("link[rel=canonical]").getAttribute("href"),
      site + "/tools/json-formatter/",
    );
  await page.goBack();
  await page.locator("#catalog-query").waitFor();
  assert.equal(await page.title(), "Data tools | vipervoid");
  await page.goto(local + "/recipes/tidy-json/");
  await page.locator(".recipe-bar").waitFor();
  await page.goto(local + "/settings/");
  await page.locator("#language").waitFor();
  assert.match(
    await page.locator("meta[name=robots]").getAttribute("content"),
    /^noindex/,
  );
  assert.equal(await page.locator("link[rel=canonical]").count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    paths.length +
      " public page paths, " +
      tools.length +
      " tools, " +
      canonicalUrls.size +
      " sitemap URLs; static HTML, links, directives, redirects, HTTP 404, browser history and metadata passed.",
  );
} finally {
  await browser?.close();
  await new Promise((r) => server.httpServer.close(r));
}
