# Search visibility and deployment

## Publish on the domain you control

Set `SITE_URL` to the final HTTPS origin in the deployment environment or in a local `.env.production.local` file. Use the preferred apex or www hostname consistently. The app is built for the root of that origin. The reference site’s hostname does not configure the rebuild.

```sh
npm ci
npm run build:public
```

The public build requires the origin. A regular build with the same setting also produces publication-ready pages. Without the setting, the regular build produces a preview with noindex metadata and omits the sitemap and canonical URLs. Keep staging behind authentication when confidentiality matters. Robots directives are public indexing controls.

Serve `dist/` as a static directory over HTTPS, resolving trailing-slash paths to their own `index.html`. Configure the host's error handler to return `404.html` with HTTP status 404. A rewrite of every request to the home page discards the route-specific HTML. Redirect alternate hostnames and HTTP to the chosen HTTPS host with permanent redirects. Give HTML, `robots.txt`, `sitemap.xml`, `offline-assets.json` and `sw.js` a revalidation policy. Hashed assets can use immutable caching.

## What search engines receive

The build reads the same registry as the app. Every tool has an HTML document with a unique title, a heading, a description, real navigation links and relevant controls or guidance before JavaScript runs. The directory links to all tools. Category pages link to their members. Recipe pages link to their constituent tools. Client-side navigation updates the address, title, canonical, indexing directives, social metadata and structured data. Uploaded files, pasted text, filters, clipboard contents and generated results are excluded from this metadata.

The release has **542 canonical tool pages**, 12 categories, a directory (`/tools/`), the home page (`/`), an AI agent guide (`/agents/`), and three recipes (`/recipes/.../`). Four legacy tool aliases (`exif-viewer`, `exif-remover`, `image-palette`, `gif-maker-media`) permanently redirect (`308` + `noindex`) to their primary URLs. Static HTML pre-renders rich `>= 100` char descriptions, answer-first quick references, CLI commands, `#vipervoid-bootstrap` hydration JSON, and `SoftwareApplication` + `BreadcrumbList` JSON-LD, alongside `/llms.txt`, `/.well-known/agent-skills/index.json`, and granular `robots.txt` rules (`Googlebot`, `OAI-SearchBot`, `ChatGPT-User`, `Claude-SearchBot`, `Claude-User`, `PerplexityBot`, `Applebot`). Personal activity, favorites, and settings pages carry `noindex` and stay out of `sitemap.xml`. The current translations are interface preferences on shared URLs. Only the English pages are published as search destinations.

The home page supplies WebSite structured data for the site name. Inside the directory, BreadcrumbList markup describes the navigation path. Page-specific Open Graph titles and descriptions use the bundled brand icon for link previews. The same content is available to browsers and crawlers. The interactive tools continue to process data locally. [Google on JavaScript sites](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics) · [Canonical URLs](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls) · [Breadcrumbs](https://developers.google.com/search/docs/appearance/structured-data/breadcrumb) · [Site names](https://developers.google.com/search/docs/appearance/site-names)

## Existing shared links and hosting

The Vite preview serves permanent redirects for recognized legacy tool, category, recipe and private-view query links. It also normalizes missing trailing slashes and explicit index.html paths. The browser handles old links on plain static hosts. To provide the same HTTP migration signals on a different production host, configure equivalent redirects there. Preserve the allowlisted preset or recipe step when translating those links. Keep arbitrarily entered text and file data out of URLs. [Google on redirects](https://developers.google.com/search/docs/crawling-indexing/301-redirects)

| Incoming address | Preferred address |
| --- | --- |
| `/?tool=json-formatter` | `/tools/json-formatter/` |
| `/?tool=json-formatter&preset=sample-json` | `/tools/json-formatter/?preset=sample-json` |
| `/?view=tools&category=PDF` | `/categories/pdf/` |
| `/?recipe=tidy-json` | `/recipes/tidy-json/` |
| `/tools/pdf-merge/index.html` | `/tools/pdf-merge/` |

## Verify and measure

The release audit checked 563 public page paths and 559 sitemap entries on an isolated HTTPS-origin build, plus `noindex` and non-canonical verification on both child editor frames (`integrations/invoice/index.html` and `integrations/pdf/index.html`). A separate browser sweep clicked all 546 tool links. The local preview returned 200 for the JSON Formatter, 308 for its old query URL and 404 for an unknown tool. Offline file exports and the handheld-width WebKit and Firefox editor checks passed.

A local cold-load check at 390 CSS pixels identified layout shifts of roughly 0.26–0.30 in CSV Studio and JSON Formatter as their editors loaded. The app now reserves space during that load and preloads the local font. In a subsequent Chromium run both editors recorded 0.000 CLS at that width with a 250 ms delay on the studio module. Run `node scripts/measure-search-layout.mjs` to repeat the synthetic check. Published-site field data will reflect real devices and connections.

Run `npm run test:seo -- dist YOUR_HTTPS_ORIGIN` after a public build, substituting the exact configured origin without a trailing slash (`https://vipervoid.com`). For an origin-free preview run `npm run test:seo`. The audit inspects the HTML for every route, reconciles sitemap entries with canonical URLs, checks internal links, tests redirects and HTTP errors, and opens a live editor through the category directory. It also checks browser Back and private-input isolation. The browser check uses Edge by default. Set `BROWSER_CHANNEL` to select another installed Chromium channel.

After publishing, verify the actual domain in Google Search Console and Bing Webmaster Tools and submit `/sitemap.xml`. Inspect the live HTML and rendered HTML for the home page, a category and a tool. Check that the selected canonical matches the preferred URL. Monitor indexing, search impressions, clicks and real-user Core Web Vitals by page type. Use relevant search queries to prioritize better workflows and clearer page descriptions. No search analytics or tracking script is bundled in the app. [Google Search Console](https://search.google.com/search-console/about) · [Bing Webmaster Tools](https://www.bing.com/webmasters/) · [Google sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap) · [Core Web Vitals](https://web.dev/articles/vitals)

