# vipervoid project handoff

Updated 6 December 2026, India time. The working project is `E:/build/jellykit3/` (repository `https://github.com/PriyanujBora/vipervoid`, branch `main`). This rebuild runs independently under the **vipervoid** brand (`https://vipervoid.com`) for both humans and AI agents. Include `.audit/` if copying local verification traces and screenshots.

## Goal and changes in direction

The original brief was to inventory every tool on jellykit.site, plan and implement a better version, compare established tools in each category, and document the design, product decisions, and tests in Markdown. Its central workflow is to drop, open, or paste material, identify it locally, offer compatible tools, edit, and save. Processing must happen in the browser. Mobile usability, predictable navigation, whitespace, and useful ways to share tools and examples were explicit requirements. The original references were Linear for interaction design, Benji Taylor’s StageShow for layout studies, and Allo for typography.

The user subsequently requested implemented technical SEO. The latest product direction uses Invoice Maker and Free PDF Editor on the `/tools/invoice-generator/` and `/tools/pdf-editor/` routes. Invoice Maker opens without account creation. The project takes its base tokens from Free PDF Editor while preserving Linear-influenced navigation and interaction patterns, with document templates retaining their typography.

The original brief also called for comparative research using community discussions, articles and design talks, written design/product/UI guidelines, and implementation through Sol agents. The report and source links below preserve the research trail. The Codex goal record for chat `01a23cf2-b374-75a3-a33f-d95a9f92b458` currently reads `usageLimited`. The working files persist independently of that status. Keep this record if continuing in the original chat. A new agent can continue directly from this handoff and the project files. The local app builds and runs. Public deployment, real-device acceptance, and search indexing are separate checkpoints.

## Current application

| Area | Where it stands |
| --- | --- |
| Catalog | **542 canonical unique tools** across 12 categories (`507` runnable in both Node CLI/MCP & Browser via `@napi-rs/canvas`, `linkedom`, and `pdfjs-dist/legacy`; `35` browser-only due to live capture, Web Audio decoding, video codecs, or WASM workers). Four legacy duplicate aliases (`exif-viewer`, `exif-remover`, `image-palette`, `gif-maker-media`) redirect via HTTP `308` + `noindex` to canonical destinations. Zero tool descriptions under 60 chars (`min = 100` chars). |
| Agents, MCP & CLI | Progressive-disclosure local CLI (`cli/bin.mjs`: `find`, `info`, `run`, `pipe`, `mcp`) and `@modelcontextprotocol/sdk` MCP server (`mcp/server.mjs`: `stdio` and stateless Streamable HTTP `--http`) exposing **4 meta-tools** (`find_tools`, `describe_tools`, `run_tool`, `run_pipeline`) totaling **`~770` tokens upfront**, `6,000`-token structural valid-JSON truncation (`mcp/truncate.mjs`), recoverable error schemas, `skills/vipervoid/SKILL.md`, RFC 8615 `/.well-known/agent-skills/index.json` (SHA-256), `server.json`, `AGENTS.md`, `/llms.txt`, `/agents/` UI guide, and progressive `navigator.modelContext` WebMCP support (`src/webmcp.js`). |
| Privacy | Files and text stay on-device (`openWorldHint: false`). The shared queue clears on reload. Recent-file history is opt-in. Invoice Maker keeps local business records (`vipervoid-invoice` IDB, migrating legacy `jellykit-invoice` data automatically), and PDF Editor keeps recovery data/signatures. `Clear all local data` erases both app stores plus `vipervoid.preferences` (and legacy `vise.preferences` / `jellykit.preferences`). |
| Frontend & Perf | Dynamic lazy-loaded Vite build: initial entry JS on `/tools/slug-generator/` stays within the `< 65 KB raw (< 22 KB gz)` budget (`src/tool-loader.js` splits 23 engines, `src/extra-pages.js` splits clustered Settings + `/agents/`, `src/locale-translations.js` lazy-loads 7 non-EN languages, `dompurify` loads on demand). |
| Appearance | Geometric brand mark for vipervoid, Geist Sans, surface & accent palette, tactile `:active` micro-transitions (`--ease-out`), mobile touch-target ergonomics, and 5-cluster Settings redesign. Invoice Maker & PDF Editor preserve their original UIs via trusted same-origin iframes (`integrations/invoice` & `public/integrations/pdf`). |
| SEO & AI Search | 560 public static routes (`/`, `/tools/`, `/agents/`, 542 tools, 12 categories, 3 recipes) with answer-first quick references, CLI snippets, `SoftwareApplication` + `BreadcrumbList` JSON-LD, `#vipervoid-bootstrap` hydration JSON, granular `robots.txt` (`Googlebot`, `OAI-SearchBot`, `ChatGPT-User`, `Claude-SearchBot`, `Claude-User`, `PerplexityBot`, `Applebot`), HTTP `308` legacy & alias redirects, and HTTP `404` handling. |
| Offline | Root service worker (`vipervoid-static-*`, cleaning legacy `vise-static-*` and `jellykit-static-*` caches) caches editor entries, assets, fonts, and PDF workers for offline use. |

## Invoice Maker

Open `/tools/invoice-generator/`. Source material is under `E:/build/invoice-maker/`. The original browser UI is `invoice-maker-fn/`; the offline billing implementation comes from `invoice-maker-mobile/`. The active integrated copy is [integrations/invoice](integrations/invoice/README.md). The original source directories are separate from the deliverable.

The integration uses the original bills, customers, settings, starter templates, template designer, previews, print and PDF flows. It opens as a local guest. Its adapter and billing engine store data in the `vipervoid-invoice` IndexedDB database (migrating legacy `jellykit-invoice` records once on load). Account screens, remote APIs, cloud sync, and hosted share links are outside the bundled flow. Each downloaded invoice retains the original renderer’s high-resolution raster page. Use a sample item with a known quantity and rate to verify the visible invoice content. PDF text search is unsuitable for checking that raster export.

Key files include [guest workspace](integrations/invoice/workspace.js), [entry and routes](integrations/invoice/src/main.jsx), and [real invoice export test](scripts/test-integrated-invoice.mjs). The nine other business document routes retain their previous selectable-text PDF generator.

## PDF Editor

Open `/tools/pdf-editor/`. The supplied source lives in `E:/build/free-pdf-editor/`. The copied source, MIT notice, independent package lock, and rebuild instructions are in [integrations/pdf](integrations/pdf/README.md). The staged browser app ships in [public/integrations/pdf](public/integrations/pdf/index.html). The source includes its original editing, forms, signatures, redaction, page tools, recovery, and export engine. The independent build preserves its own PDF.js, PDF library, workers, and fonts alongside the other vipervoid PDF tools.

Useful entry points include [file intake and theme bridge](integrations/pdf/src/lib/host-bridge.ts), [storage clearing](integrations/pdf/clear-storage.js), and the [text editing and export test](scripts/test-integrated-pdf.mjs). PDF Studio, Sign PDF, PDF Annotator and other specialized routes use the vipervoid implementations.

## Host integration and ongoing maintenance

- [Registry](src/registry.js) and [editor bridge](src/integrated-editors.js) mount the two editors. The host sends files and the effective theme after editor readiness. A child reports errors and the actual exported PDF Blob. Both ends check the message origin and the source window.
- [Application shell](src/app.js) and [workspace sizing](src/integrated-editors.css) handle navigation, accessible frame titles, host result actions, and retaining a live editor during shell refreshes. Local data deletion includes both editors.
- [Visual system](src/styles.css), [design notes](docs/design.md), and [mobile UX](docs/mobile-ux.md) cover the updated shell.
- [Root build and service worker](vite.config.js) compile the main app and Invoice Maker, copy the staged PDF editor, and package downloads for offline use. [Search build](scripts/search-build.mjs), [route metadata](src/search-pages.js), and [deployment guide](docs/search.md) cover SEO and host configuration.

## Run and rebuild on Windows

From the project root with Node 22.12 or newer and npm installed:

```powershell
npm.cmd ci
npm.cmd run dev
```

After changing the PDF child source, refresh its staged files before the root build:

```powershell
Push-Location integrations/pdf
npm.cmd ci --ignore-scripts
npm.cmd run build
Pop-Location
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 4317
```

Transfer the app sources, both package locks, and the staged PDF assets to a second machine. A normal root build already compiles the invoice child. Use the URL Vite prints if 4317 is occupied. For a public release, supply the actual owned HTTPS origin in `SITE_URL`, build with `npm.cmd run build:public`, and run `npm.cmd run test:seo -- dist $env:SITE_URL`. The host must serve the static routes, MIME types, legacy redirects, and same-origin frames. See [search deployment](docs/search.md).

## Verification history

| Check | Evidence from this integration |
| --- | --- |
| Build and calculation tests | Fresh root production build succeeded (`vite build`, 4,892 modules). All 21 unit tests passed. Logs are in `.audit/final-build.log` and `.audit/final-regression-1.log`. |
| Invoice guest flow & full lifecycle | Production Edge run (`scripts/test-integrated-invoice.mjs --production`) verified guest access without sign-up, PNG logo intake into Settings, customer creation, custom template creation and editing in Template Designer, multi-item bill creation, shell favorite and dark-theme preservation of unsaved edits, reload/reopen/edit/re-save (`375.00` → `525.00`), print layout (`@page` + `.print-area .paper` + `afterprint` cleanup), byte-identical native and JellyKit PDF downloads with decoded A4 white-paper raster ink even in dark mode, `390×844` mobile layout without horizontal overflow and `>=44px` touch targets, and complete removal of bills, customers, custom templates, and business settings via `Clear all local data`. See `.audit/final-regression-1.log`. |
| PDF editing, forms, signing, redaction & recovery | Production Edge run (`scripts/test-integrated-pdf.mjs --production`) verified `noindex, nofollow` and CSP on the child frame, replacing existing source text (`Original Contract Value 1000` → `Updated Contract Value 2500`, verified via `pdfjs-dist`), rotating page 2 (90°), byte-identical native and JellyKit downloads, all three second-file replacement choices (`Keep current PDF`, `Export current PDF and open`, `Open without exporting`), AcroForm text + checkbox fill verified with `pdf-lib`, typed signature with date and `Saved` tab persistence, redaction verified via both `pdfjs-dist` and raw/Flate-inflated PDF stream scanning, password-protected PDF unlock via `@arshad-shah/qpdf-wasm` (wrong-password rejection, unlock, edit, protection-removed export), shell favorite/dark-theme preservation of unsaved edits, encrypted draft recovery across reload (requiring password re-entry), `Clear all local data` in production wiping `free-pdf-editor` (`session`: 0) and `free-pdf-editor-signatures` (`signatures`: 0), and `390×844` mobile layout without overflow. See `.audit/integrated-pdf-smoke.json` and `.audit/final-regression-1.log`. |
| Form filling and file tools | The file smoke suite (`scripts/smoke-files.mjs`, 208 registered routes) filled an actual PDF form through the integrated editor, downloaded it, and reopened the editable field to verify its value alongside its image, GIF, PDF, audio, video, and ZIP checks. See `.audit/final-regression-1.log`. |
| Business documents | All nine companion document editors (`scripts/test-business.mjs`) passed. The proforma fixture exported three pages with 60 items, including the last item and the expected USD 60.60 total. |
| Offline production | The production harness (`scripts/test-production.mjs`) cold-opened the integrated Invoice Maker and opened/exported a PDF offline, then completed its local encryption, bill, calculator, image, and privacy checks with zero external requests or browser errors. |
| Shell, accessibility, catalog & crop | Production shell (`scripts/test-shell.mjs --production`), accessibility (`scripts/test-shell-accessibility.mjs`, Light ratios `5.49, 19.80, 3.64, 4.81`; Dark ratios `7.66, 17.18, 4.36, 6.45`), 546-route directory click-through (`scripts/test-catalog-navigation.mjs --production`), PDF redaction (`scripts/test-pdf-redaction-text.mjs`), and interactive crop (`scripts/test-crop.mjs --production`) all passed. Twenty-eight fresh visual QA captures cover Home, Directory, JSON Formatter, Invoice Maker, and PDF Editor at `390×844` and `1440×960` in light and dark themes (`overflowX: false` on all 28; `overflowY: false` on all 16 editor captures). See `.audit/final-visual/` and `.audit/final-regression-2.log`. |
| Registry and offline download | Final registry audit (`scripts/registry-check.mjs`) and coverage check (`scripts/coverage-report.mjs --require-full`) verified all 546/546 IDs. Reduced-data mode (`scripts/test-reduced-data.mjs`) deferred and resumed the offline package download. Fresh `dist/offline-assets.json` manifest reports `jellykit-static-d1e6d886ba41e8a5`, 441 entries, and `33.12 MiB` (`34,733,067` bytes uncompressed). |
| Node sweep (`npm.cmd run test:node`) | Verified all **542 tools**: `507` `runtime: 'both'` (`450` succeeded, `57` structured input/option validation rejections, `0` unexpected crashes, `0` missing browser API errors) and `35` `runtime: 'browser'` cleanly returning `BROWSER_ONLY_TOOL`; multi-step `run_pipeline` & `6,000`-token valid-JSON truncation passed. |
| MCP & CLI Agent E2E (`npm.cmd run test:agents`) | Verified MCP `stdio` (`tools/list` = 4 tools, `~770` tokens, `find_tools`, `describe_tools`, `run_tool` + PNG magic-byte verification, recoverable `UNKNOWN_OPTION` error, `run_pipeline`), MCP Streamable HTTP (`127.0.0.1:4319` `/health`, `/.well-known/mcp/server-card.json`, `run_tool`), and autonomous `opencode` CLI discovery (`find -> info -> run`, exit `0`, valid PNG `opencode-icon.png`, transcript in `.audit/agent-evals/opencode-transcript.txt`). Local `gemini` CLI exited `1` (`Code Assist login required` — unauthenticated on this machine, saved in `.audit/agent-evals/gemini-transcript.txt`). |
| AI Search & Bundle Audit (`node scripts/track-ai-search.mjs`) | Verified `/tools/slug-generator/` initial entry JS within budget (`< 65 KB raw / < 22 KB gz`), all `542` static HTML tool pages (`>= 60` char descriptions, `SoftwareApplication` JSON-LD, `#vipervoid-bootstrap`, zero legacy brand leakage), crawler directives, `/llms.txt`, and SHA-256 `/.well-known/agent-skills/index.json` digest. |
| SEO & Static Checks (`npm.cmd run test:seo`) | Passed `560` public page paths, `542` tools, `0` sitemap URLs (local noindex build), alias `308` redirects (`exif-viewer`, `exif-remover`, `image-palette`, `gif-maker-media`), `/career/` & `/contact/` HTTP `404`, and `noindex` exclusion on child editor frames. |
| Visual & Layout QA (`.audit/capture-screenshots.mjs`) | Captured 20 screenshots across `/` (Home), `/tools/` (Catalog), `/tools/slug-generator/` (Tool + CLI disclosure), `/settings/` (5-cluster redesign), and `/agents/` at `1440×900` desktop & `390×844` mobile in light & dark themes (`overflowX: false` on all 20). |
| Environment-dependent suites on this machine | `scripts/test-office.mjs --production` passed its DOCX pixel check and stopped on PPTX rasterization because Poppler `pdftoppm` is absent from `PATH` (`ENOENT`). `scripts/test-cross-browser.mjs` did not run because Playwright WebKit and Firefox binaries are not installed in `%LOCALAPPDATA%\ms-playwright` on this machine. All current-pass browser checks used Edge (`msedge`) desktop and `390×844` mobile emulation. |

## Commands for the next verification pass

Run browser checks against a fresh root build. Edge is available on this machine. These commands use synthetic documents.

```powershell
$env:BROWSER_CHANNEL = 'msedge'
npm.cmd test
node scripts/test-integrated-invoice.mjs --production
node scripts/test-integrated-pdf.mjs --production
node scripts/test-production.mjs
node scripts/test-business.mjs
node scripts/smoke-files.mjs
node scripts/test-shell.mjs --production
node scripts/test-shell-accessibility.mjs
node scripts/test-catalog-navigation.mjs --production
node scripts/test-reduced-data.mjs
node scripts/test-cross-browser.mjs
npm.cmd run test:seo
```

The media/file suite uses FFmpeg to generate fixtures. Browser-test prerequisites and binary overrides are documented in [verification](docs/verification.md). Run suites using fixed development ports one at a time. A pass in an older audit directory describes the build used for that run.

## Acceptance work worth doing on the target devices and host

**First release check:** try the two editors end-to-end on physical iOS and Android devices, and install `pdftoppm` plus Playwright WebKit/Firefox binaries if running `test-office.mjs` and `test-cross-browser.mjs` on this workstation. Automated evidence for the expanded integration workflows is Chromium/Edge (`1440×960` desktop and `390×844` mobile emulation). Earlier Firefox and WebKit checks cover selected JellyKit workflows. Run the upstream PDF corpus against the integrated build for document-specific fidelity, especially complex font embedding and mixed-script text replacement.

1. On an iPhone and an Android phone, create a customer, make and edit a custom template, save a multi-item invoice, reload, then print or share its PDF. Inspect page edges, logo, line items, totals and native share behavior.
2. On both phones, open a password-protected PDF, edit source text, fill a form, sign, export and reopen. Check zoom, soft keyboard, bottom sheets and the page shown after an orientation change. Verify any applied redactions with independent extraction and rendering.
3. Repeat the automated second-PDF and unsaved-invoice checks on physical devices. The PDF editor opens one main document at a time. Use its Add pages control to combine additional PDFs. When a replacement arrives, inspect Keep current, Open without exporting and Export current PDF and open. Use vipervoid Settings for offline package status; the child’s standalone readiness badge has its own lifecycle.
4. In a disposable browser profile, create invoice data, a PDF recovery session and a saved signature. Use Settings → Clear all local data and revisit both editors. Verify the records and signatures are gone. Exercise storage unavailable/full and interrupted offline-package downloads.
5. For wider release, compare current output on representative real-world files with the supplied standalone apps. The prior fixture ledger covers 546 tool IDs, with different depths of coverage. A fixture pass establishes only the exercised inputs and behaviors.
6. On the deployed origin, inspect the two canonical tool pages, sitemap, robots, redirects, 404 status, content security policy, PDF workers, offline launch, and real mobile page performance. Search Console submission, indexing and ranking require the deployed site and an authorized owner.

## Historical research and traces

- [Product and implementation report](docs/report.md), [inventory](docs/inventory.md), [machine-readable catalog](docs/catalog.json), [category reports](docs/features/), and [replication plan](docs/replication-plan.md) cover the original goals and feature-by-feature mapping.
- [Product principles](docs/product.md), [interaction guidelines](docs/interface-guidelines.md), [design](docs/design.md), [benchmarks](docs/benchmarks.md), [accessibility](docs/accessibility.md), [localization](docs/localization.md) and [mobile performance](docs/load-performance.md) record the rationale and prior measurements.
- [Verified tool coverage](docs/output-coverage.md), [verification guide](docs/verification.md), [shell checks](docs/verification-shell.md), [file engines](docs/file-engines.md), and [business engines](docs/everyday-engines.md) link the detailed fixtures, assumptions and older runs.
- The local `.audit/controls/`, `.audit/loaded/`, `.audit/tools/`, captured HTML, and `.audit/*-smoke.json` contain the original inventory and output observations. `.audit/seo-*/`, `.audit/seo-*-build.log`, `.audit/geist-visual/`, and `.audit/integrations-*.log` contain the search, styling and integration evidence. `dist/` is generated; rebuild it from the source when resuming.

## Resolved integration issues

- The root offline worker previously used the main page for every navigation. It now resolves the invoice and PDF entry documents individually, so a cached editor can open inside the shell while offline.
- An active PDF previously deferred host-supplied replacements until its landing screen reopened. It now offers the native keep/replace/export decision and preserves the active document when export fails or is canceled.
- The old form and invoice tests targeted controls from the superseded editors. Current tests exercise the original apps directly across their full guest, print, edit, form, signature, redaction, password, recovery, and clear-storage workflows.
- Chrome font, checkbox alignment, editor frame height, and child `noindex, nofollow` directives were tightened (`src/styles.css`, `src/datatools/studios.css`, `src/integrated-editors.css`, `vite.config.js`), and `scripts/test-shell-accessibility.mjs` now waits for the async English re-render after closing Settings before sampling dark-mode contrast.
- Some browser launches required permission to run outside the Windows sandbox. The final verification suites ran cleanly in Edge (`msedge`). Vite reports existing large-chunk and third-party module warnings; the final build completed.
