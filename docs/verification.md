# Verification ledger

## Catalog coverage

All **542 canonical unique vipervoid catalog IDs** are generated via `npm run catalog:build` (`scripts/build-catalog.mjs`), with four deduplicated legacy aliases (`exif-viewer`, `exif-remover`, `image-palette`, `gif-maker-media`) mapped to permanent HTTP `308` + `noindex` redirects. `scripts/test-node-tools.mjs` (`npm run test:node`) sweeps all 542 tools in plain Node 24 (`507` `runtime: 'both'` with `0` missing browser API errors; `35` `runtime: 'browser'` cleanly returning `BROWSER_ONLY_TOOL`), and `scripts/test-agents.mjs` (`npm run test:agents`) verifies MCP `stdio` (`~770` tokens upfront for 4 meta-tools), MCP Streamable HTTP, and live autonomous CLI execution (`opencode` pass; `gemini` blocked on missing Code Assist login on this workstation). `node scripts/track-ai-search.mjs` enforces `< 65 KB raw / < 22 KB gz` initial entry JS on `/tools/slug-generator/`, `>= 60` char descriptions (`min = 100` chars), `SoftwareApplication` JSON-LD, crawler rules, `/llms.txt`, and `/.well-known/agent-skills/index.json` SHA-256 verification.

The initial reference crawl documented in `.audit/` had 546 URLs prior to deduplicating 4 duplicate aliases. Retain the raw JSON reports under `.audit/` when comparing future runs. [Inventory](inventory.md) · [Navigation and retention checks](verification-shell.md)

## Reproduce the functional checks

Install the project dependencies and run the build from the repository root. Most browser suites use Chromium. The shell runner accepts an installed Chrome or Edge channel. The production and Office runners default to Edge. The file suite uses FFmpeg to generate a synthetic video fixture. The Office suite uses Poppler's pdftoppm to independently inspect exported pages. None of these desktop programs are runtime requirements for the website.

| Check | Command | What is asserted |
| --- | --- | --- |
| Calculations and data engines | `npm test` | CSV and JSON handling, cryptographic reference vectors and wrong-key failures, monetary and calendar arithmetic, unit conversions and randomized contract checks. |
| Registry | `node scripts/registry-check.mjs` | Loads the actual registry inside Chromium, compares canonical IDs and writes the current registration snapshot to the development audit cache. |
| Broad file-free results | `node scripts/test-file-free-catalog.mjs` | 160 assertions exercise 150 distinct routes. Output values, rejected inputs and skipped routes are recorded separately. [Coverage and skips](file-free-smoke.md) |
| Broad file-loaded results | `node scripts/test-file-loaded-catalog.mjs` | 64 assertions across 60 additional routes check pixels, PDF page structure, ZIP member bytes and PCM samples. These two suites exercise 210 distinct processors. [Reopened outputs](file-loaded-smoke.md) |
| Data, code, text and security output | `node scripts/test-data-output-catalog.mjs` | 145 supplemental routes with exact outputs or contract checks. [Fixtures](data-output-smoke.md) |
| Images | `node scripts/test-image-output-catalog.mjs` | 72 routes with decoded pixels, dimensions, signatures, animation or archive contents. [Fixtures](image-output-smoke.md) |
| Media | `node scripts/test-media-output-catalog.mjs` | All 41 media routes including native capture from synthetic streams and FFmpeg inspection. [Fixtures](media-output-fixtures.md) |
| Workflow fixtures | `node scripts/test-workflows.mjs` | Saved PDF marks, social images, scanned QR payloads, DST choices, timers and randomized value boundaries. |
| Batch operations | `node scripts/test-batch.mjs` | At 320 CSS pixels, add three images, reorder them, remove one, scale the rest and reopen all seven tool exports to check ZIP entry names, order, dimensions and colors. |
| Additional editors | `node scripts/test-remaining-output-catalog.mjs` | Font Pairing and SVG Inspector through their visible controls. |
| Interactive crop | `node scripts/test-crop.mjs --production` | Touch, keyboard, pixel inputs, photo undo, and reopened video and PNG output. [Crop results](crop-workspaces.md) |
| Photo Detail and Effects | `node scripts/test-photo-detail-effects.mjs` | Decoded output pixels, layer masking, history and reopened photo projects. |
| Video Trim timeline | `node scripts/test-video-timeline.mjs` | Thumbnail colors, draggable range, keyboard edits and saved clip content, audio frequency and duration. |
| PDF redaction | `node scripts/test-pdf-redaction-text.mjs` | Confirms marked-page text and original attachments are absent. In the optional text mode, selectable text on the unmarked rotated page survives and rendered pixels match. |
| Coverage reconciliation | `node scripts/coverage-report.mjs --require-full` | Checks fixture outcomes against the canonical catalog and deduplicates overlapping suites. |
| Every directory link | `node scripts/test-catalog-navigation.mjs` | 546 tool destinations through real catalog clicks; heading, URL and runtime initialization. |
| Workspace | `node scripts/test-shell.mjs --production` | Picker, paste, detection, reordering, history, links, recipes, settings, retention and byte-preserving mixed-file workflow; offline reload and localized navigation. |
| Offline navigation | `node scripts/test-offline-navigation.mjs` | Starts loading a PDF character-map response, navigates before the response finishes, then reopens an editor offline. Runs in Chromium, WebKit and Firefox. [Offline installation and measurements](load-performance.md) |
| Reduced-data install | `node scripts/test-reduced-data.mjs` | The download waits for user action, reports remaining bytes, resumes after an injected interruption and opens cached Settings and JSON Formatter offline. |
| Accessibility | `node scripts/test-shell-accessibility.mjs` | Focus after validation and export, focus restoration, keyboard modal navigation, preservation of an active editor, target sizes, contrast and reflow. [Measurements and screenshots](accessibility.md) |
| Production offline and privacy | `node scripts/test-production.mjs` | Real encrypted PDF protect/change/unlock/restrict, invoice total and PDF, amortization schedule, QR decode, contrast; private input marker, request origins, request methods and bodies. |
| CSV, JSON, text and developer editors | `node scripts/smoke-data.mjs` | Editable CSV results and charts, JSON tree/query, Markdown isolation, sandboxed code, local TOTP and QR and file picker. [Coverage](data-engines.md) |
| Images, PDF, ZIP and media | `node scripts/smoke-files.mjs` | Synthetic image pixels, actual PDF forms and redaction, ZIP member bytes, archive round trips, project reopening and media duration/decoding. [Fixtures and prerequisites](file-engines.md) |
| Design editors | `node scripts/smoke-design.mjs` | Browser-computed typography and styling, SVG and raster exports, local font inspection and output privacy. [Coverage](design-engines.md) |
| Office and printable documents | `node scripts/test-office.mjs --production` | Word table colors, slide aspect ratio and order using independently rendered saved PDFs, HTML sanitization and multi-page export. |
| Integrated editors | `node scripts/test-integrated-invoice.mjs` and `node scripts/test-integrated-pdf.mjs` | Full Invoice Maker lifecycle (logo intake, customers, template designer, edit/re-save, print, raster PDF export, mobile overflow, clear storage) and PDF Editor lifecycle (source text replacement, page rotation, form fill, signing, stream-verified redaction, password unlock, second-file prompts, shell preservation, draft recovery, production storage clear, and mobile overflow). |
| Business PDFs | `node scripts/test-business.mjs` | Nine business document editors, preview versus exported totals, selectable text with PDF.js and a 60-line proforma invoice. |
| Cross-engine mobile-width checks | `node scripts/test-cross-browser.mjs` | WebKit and Firefox at 320, 390 and 768 CSS pixels, paste, editable JSON, unit conversion, gradient export, and a social PNG. Install matching Playwright WebKit and Firefox binaries first. |

The cross-engine run covers desktop browser engines configured at handheld dimensions. Device thermals, OS memory pressure, system pickers, camera quality, screen-reader speech and the real native share sheet need physical devices. A canceled share was tested with a controlled browser stub. No automated test predicts user preference, word-of-mouth growth or the absence of all bugs.

## Regenerate the source inventory

```sh
node scripts/inventory.mjs --fetch
node scripts/fetch-tools.mjs
node scripts/inspect-pages.mjs
node scripts/inspect-loaded.mjs
node scripts/registry-check.mjs
node scripts/feature-report.mjs
```

The source inventory tools read public pages and generate synthetic inputs. They are separate from the website. The reports and catalog ship in the repository; the development crawl and test fixtures under `.audit/` are excluded from the website. A refresh intentionally observes the source as it exists then and can produce different results.


