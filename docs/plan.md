# Build Plan: Agent-First & Human-Crafted Tool Suite

**Based on:** [`docs/research.md`](./research.md) (December 5, 2026)  
**Target Repository:** [`PriyanujBora/all-tools`](https://github.com/PriyanujBora/all-tools) (`e:\build\jellykit3`)

> **Approval Gate:** No source files will be edited, cut, published, or deployed until you review and sign off on the decisions at the bottom of this plan.

---

## 1. Brand Identity, Licensing & Clean-Up (Zero JellyKit Carryover)

- **Recommended Brand:** **`AllTools`** (matches `github.com/PriyanujBora/all-tools`, package/CLI `alltools`, MCP registry ID `io.github.priyanujbora/all-tools`). *(Alternatives for your choice: `ToolBench`, `BenchKit`, `Vise`.)*
- **License:** Add root MIT `LICENSE` and `"license": "MIT"` in `package.json`.
- **De-branding:** Replace all `110` file occurrences of `JellyKit` / `jellykit` (`package.json`, `index.html`, `src/app.js`, `src/styles.css`, `src/search-head.js`, `vite.config.js` service-worker cache keys, `public/manifest.webmanifest`, `localStorage` keys with graceful one-time migration from `jellykit.preferences` so existing local preferences aren't lost).
- **Remove dead JellyKit links/pages:** Delete `/career/` and `/contact/` (currently external links to `https://jellykit.site/career/` and `https://jellykit.site/contact/`) and replace footer navigation with a clean **About / Agent Setup** modal or GitHub repository link.

---

## 2. Explicit Cut & Consolidation Proposal (Zero Slop)

We found structural duplication and bloat that inflate bundles and create Google **scaled content abuse** risk:
1. **Eliminate 8 silent code duplicates** in `src/datatools/` vs `src/filetools/` vs `src/everyday/` (`unix-timestamp`, `svg-to-png`, `image-to-base64`, `hex-viewer`, `mime-lookup`, `file-hash`, `encrypt-file`, `decrypt-file`) so every tool ID has exactly one canonical implementation + category tags.
2. **Consolidate 4 pure alias routes** (`exif-viewer -> image-metadata`, `exif-remover -> remove-metadata`, `image-palette -> color-extractor`, `gif-maker-media -> gif-maker`) into HTTP/meta redirects so search crawlers and agents never see duplicate pages.
3. **Optional (ask before doing):** Merge extreme micro-fragmented single-transform clones (e.g., 12 individual `camel-case`, `snake-case`, `kebab-case`, `constant-case`, etc. vs unified Case Converter tabs with canonical redirects) — kept configurable pending your preference in Question 2 below.
4. **Drop filler UI copy & redundant wrapper chrome:** Remove vague placeholder copy and repetitive "privacy" chrome cluttering every tiny panel while keeping the clear, verifiable offline/local badge.

---

## 3. Agent Architecture (MCP + CLI + `SKILL.md` + WebMCP)

Built directly over the **same** local deterministic engines (`src/*`) — files never leave the user's machine.

### 3.1 Runtime Classification & Unified Tool Schema Registry
- Generate a compact, typed machine-readable catalog index (`id`, `title`, `category`, `summary`, `tags`, `accept`, `usesText`, `runtime: 'node' | 'browser' | 'both'`, normalized JSON `inputSchema`, parameter aliases, defaults, and worked examples).
- Tag each tool's safety/behavior hints for MCP `2026-07-28`: `readOnlyHint: true`, `idempotentHint: true`, `destructiveHint: false`, `openWorldHint: false`.
- **Standardize recoverable error format:** Every failure returns `{ ok: false, code, message, hint, expectedSchema }` (e.g., naming valid `enum` options or expected format like ISO-8601 / valid JSON) so agents fix calls in a single turn.

### 3.2 Token-Frugal Local MCP Server (`alltools-mcp`)
Modelled after `cloudflare/mcp` + `upstash/context7` + MCP `2026-07-28`:
- **Total upfront context footprint: `< 1,200` tokens** across **4 meta-tools** (instead of `~110,000+` tokens for 546 raw schemas):
  1. `find_tools({ query?, category?, inputType?, runtime?, limit? })` — BM25 + extension/MIME + alias search returning compact top matches (`<= 8` items, ID + 1-line summary + input types).
  2. `describe_tools({ ids: string[] })` — Lazy-loads complete `inputSchema`, `enum` values, defaults, CLI usage, and worked example only for selected ID(s).
  3. `run_tool({ id, text?, inputPaths?, options?, outputPath?, maxTokens? })` — Executes locally on files or text; supports parameter aliases (Case-insensitive/snake-to-camel fallback like Context7); writes binary outputs to `outputPath` (returning clean metadata receipt `{ path, bytes, mime, dimensions?, sha256 }` instead of flooding context with base64); caps text/JSON via structural valid-JSON truncation (`6,000` tokens default, modelled on `cloudflare/mcp/src/truncate.ts`).
  4. `run_pipeline({ steps: [{ id, options? }], text?, inputPath?, outputPath? })` — Executes multi-step chains locally in 1 round-trip without passing intermediate outputs through the model's context window.
- Supports both **`stdio`** transport (for Claude Desktop, Cursor, OpenCode, Gemini CLI) and stateless **`streamable-http`** (`2026-07-28` `_meta` + `server/discover` + `outputSchema`/`structuredContent`, with full 2025 fallback).
- Add verified [`server.json`](https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json) ready for MCP Registry publishing (only published after your explicit go-ahead).

### 3.3 Local CLI (`alltools`) & AAIF Agent Discovery
- Ship `bin: { "alltools": "./cli/bin.mjs" }` supporting:
  - `alltools find <query> [--input json|pdf|png]`
  - `alltools info <id> [--json]`
  - `alltools run <id> [file...] [--in -] [--out path] [--opt key=val] [--json]`
  - `alltools pipe "<step1> | <step2>" [--in file] [--out file]`
  - `alltools mcp [--http --port ...]`
- Publish repo-level **`AGENTS.md`**, concise **`skills/all-tools/SKILL.md`** (`~80`-token frontmatter + quick command reference), and web-hosted **`public/.well-known/agent-skills/index.json`** with build-time SHA-256 integrity digests.

### 3.4 Browser WebMCP (Progressive Enhancement)
- When `'modelContext' in document` (Chrome 149+ / Edge 150+ origin trial), expose:
  - Global catalog discovery + execution helpers via `document.modelContext.registerTool(...)`
  - Declarative `toolname`, `tooldescription`, and `toolparamdescription` attributes directly on active `#tool-form` controls cleanly without touching non-supporting browsers.

---

## 4. Expanding Node/Agent Engine Coverage (`~67%` → `~85%+`)

- Fix the `77` pure-JS fixture rejections during validation/schema mapping (provide valid sample fixtures + proper option defaults in schema).
- Add Node DOMPurify/HTML sanitizer bridge (`markdown-to-pdf`, `html-to-pdf`) and `pdfjs-dist/legacy` Node worker support (`13` PDF inspection tools).
- *(Subject to Question 3)* Optionally add a fast Node image backend (`sharp` or `@napi-rs/canvas`) so the `~85` image manipulation tools run natively for local agents too.
- Mark the remaining `~25–30` browser-hardware/DOM-only tools (`webcam-photo`, `screen-recorder`, `voice-recorder`, `keyboard-tester`, etc.) explicitly as `runtime: "browser"` so agents never waste tokens calling them headless.

---

## 5. Human UI Overhaul (`shadcn` / Vercel Geist / OpenCode / Linear + Emil Kowalski Craft)

Apply concrete design engineering principles from `emilkowalski/skills` (`emil-design-eng`, `review-animations`, `mobile-native`) and OpenCode/shadcn/Geist styling:
1. **Performance & Bundle Split Budget:**
   - **Goal:** Cut initial JS payload on Home / single-tool pages like `/tools/slug-generator/` from **`725.1 KB raw (258.0 KB gz)`** down to **`< 65 KB raw (< 22 KB gz)`** (over **90% reduction**!).
   - Split `src/registry.js` into:
     - Tiny metadata manifest (`tools-meta.json` / generated chunk: IDs, titles, categories, accept rules, 1-line summary)
     - **Lazy dynamic `import()` loaders** per tool family or tool module so opening `slug-generator` loads *only* the shell + string-case helper (~5 KB), never `pdf-lib`, `ffmpeg/mediabunny`, `prettier`, or `avif` WASM bindings!
2. **Tactile Surfaces, Typography & Motion Discipline:**
   - Strict `1px` crisp neutral hairlines, subtle elevation contrast, `letter-spacing: -0.025em` headings, `max-width: 65ch` reading width, `font-variant-numeric: tabular-nums` on every counter/byte size/dimension.
   - Instant zero-animation on keyboard actions (`Ctrl+K`, list focus, Esc); `cubic-bezier(0.23, 1, 0.32, 1)` `< 220ms` on dropdowns/popovers (with trigger-side `transform-origin`); `:active { transform: scale(0.97); }` (`120ms`); explicit property transitions only (zero `transition: all`).
   - Mobile-native hardening: `@media (hover: hover)` hover scoping, `touch-action: manipulation`, `-webkit-tap-highlight-color: transparent`, clean safe-area padding, `16px+` mobile inputs.
3. **Redesigned Settings Experience:**
   - Cluster cleanly into logical sections with clear visual hierarchy:
     1. **Appearance & Language** (segmented light/dark/system control + localized UI language selector)
     2. **Agents & CLI Integration** (one-click copy snippets for Claude/Cursor/OpenCode/Gemini MCP config, CLI install command, `SKILL.md` link — no fake claims)
     3. **Workspace & Local History** (tool memory toggle, file retention mode + storage budget meter)
     4. **Offline & Device** (connection/secure-context status + offline cache installer & size)
     5. **Privacy & Data** (clear device-only guarantee + isolated dangerous actions cleanly separated)
4. **Zero Broken Existing Workflows:** Keep Invoice Maker (`/tools/invoice-generator/`) and PDF Editor (`/tools/pdf-editor/`) integrations 100% functional.

---

## 6. AI Search Visibility & Content Quality (Zero Spam)

- **Rich, answer-first pre-rendered static HTML (`vite.config.js` / `scripts/search-pages.js`):**
  - Replace all `344` thin `<60`-char descriptions with accurate `90–140` char summaries.
  - Inject above-the-fold capability specs directly in static HTML: what the tool does, exact supported input/output formats, interactive parameters table, a worked before/after example, and exact CLI / MCP command (`alltools run slug-generator --in ...`).
- **Crawler & Discovery Configuration:**
  - `public/robots.txt`: Explicitly permit `Googlebot`, `OAI-SearchBot`, `ChatGPT-User`, `Claude-SearchBot`, `Claude-User`, `PerplexityBot`, `Applebot`.
  - Auto-generate concise `/llms.txt` + `/.well-known/agent-skills/index.json` alongside `sitemap.xml` and clean `SoftwareApplication` JSON-LD.
- **AI Search Citation Tracker (`scripts/track-ai-search.mjs`):**
  - Build a repeatable prompt-benchmark suite (25 representative human + agent queries) that measures visibility, static crawlability, HTTP headers, crawler simulation, and (once you connect a public URL / search API keys) records longitudinal citation checks without fabricated scores.

---

## 7. Budgets & Acceptance Targets

| Metric | Measured Baseline (`Dec 5, 2026`) | Target After Build |
| :--- | :--- | :--- |
| Entry JS on `/tools/slug-generator/` | `725.1 KB` raw (`258.0 KB` gz) | `< 65 KB` raw (`< 22 KB` gz) |
| Upfront MCP context footprint | N/A (would be `~110k+` tokens if raw) | `< 1,200` tokens (4 meta-tools) |
| Dormant Skill (`SKILL.md`) footprint | N/A | `< 120` tokens |
| Default MCP output cap | Unbounded | `<= 6,000` tokens (valid JSON truncation) |
| Tool descriptions `< 60` chars | `344 / 546` (`63%`) | `0 / canonical tools` |
| Duplicate engine IDs | `8` silent overwrites + `4` aliases | `0` duplicates |
| Node-runnable tools verified | `294` ok / `~365` capable | `100%` of non-browser tools verified via automated suite |
| Live agent E2E verification | None | Passing runs + saved transcripts via **`opencode`** and **`gemini`** CLI |
| Browser regressions | Playwright suites | All Playwright shell, a11y, SEO, crop, Invoice, PDF + visual screenshots passing |

---

## 8. Proof & Verification Plan

1. **Automated Unit & Engine Suites:** Node runner testing every Node-capable tool across real inputs, asserting valid output, error recovery hints, JSON Schema compliance, and truncation bounds.
2. **Real Agent E2E Testing (`opencode` & `gemini` CLI):** Run real multi-tool file & text tasks using the MCP server + CLI + `SKILL.md`, capture complete transcripts, inspect output files independently (e.g., byte checks, JSON/PDF validation), measure actual tokens consumed per task, fix failures, and re-run.
3. **Browser & Visual Verification:** Run Vite build, bundle-budget assertion, `test-seo`, `test-shell`, `test-shell-accessibility`, `smoke-data`, `smoke-design`, `test-crop`, `test-integrated-invoice`, `test-integrated-pdf`, plus desktop (`1440px`) and mobile (`390px`) light/dark screenshots inspected directly.
4. **Honesty Check:** Report exact counts, bundle deltas, test logs, what worked, and anything deferred (such as Chrome hardware WebMCP if Origin Trial token isn't provisioned on localhost, or live-domain AI Search tracking awaiting public deployment).
