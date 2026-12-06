# AI Agent Tooling, AI Search Visibility, and Repo Research Report

**Checked:** December 5, 2026  
**Repository:** [`PriyanujBora/all-tools`](https://github.com/PriyanujBora/all-tools) (`e:\build\jellykit3`, commit `ae08ba7`)

This document verifies every initial lead from December 5, 2026 against primary specifications, engineering posts, empirical studies, real MCP server codebases, community discussions (Reddit, Hacker News, X/blog commentary), UI/motion engineering skills, and direct measurements on the repository.

---

## 1. Verification Matrix of Initial Leads (December 5, 2026)

| Lead | Verdict | Verified Evidence | Primary Source & Date |
| :--- | :--- | :--- | :--- |
| Ships as JellyKit; no root `LICENSE` | **Confirmed** | No root `LICENSE` file; `package.json` `name` is `"jellykit-workspace"` with no `"license"` field. `110` files still mention `jellykit` (including `src/app.js`, `docs/catalog.json`, `HANDOFF.md`, and `/career/` + `/contact/` linking out to `https://jellykit.site/...`). | Direct repo scan (`package.json`, `src/app.js`) — Dec 5, 2026 |
| `554` definitions (`546` unique IDs), all with `run()`; Node run stats | **Confirmed with correction** | Raw counts: `198` data + `148` everyday + `208` files = `554` total definitions; `src/registry.js` deduplicates by `Map` down to `546` unique IDs (**8 silent duplicates**: `unix-timestamp`, `svg-to-png`, `image-to-base64`, `hex-viewer`, `mime-lookup`, `file-hash`, `encrypt-file`, `decrypt-file`, plus 4 route aliases in `src/search-pages.js`). **Correction:** `545/546` have `run()`; `keyboard-tester` (Keyboard Inspector) has **no `run()`**. With per-category fixtures in Node 24: `294` succeeded immediately, `77` rejected the rough fixture (mostly pure-JS validation errors like missing JSON/CSV syntax or missing column names, plus `markdown-to-pdf`/`html-to-pdf` DOMPurify), `171` threw browser-API errors (`Image` 85, `document` 37, Web Audio 15, `pdfjs-dist` worker path 13, `DOMParser` 6, HTML preview 4, canvas 3, media capture 3, misc 5), and `4` timed out (`>1s`). Over `365` tools (`~67%`) can run purely in Node without DOM. | Direct Vite SSR Node audit (`src/registry.js`, `src/datatools/`, `src/everyday/`, `src/filetools/`) — Dec 5, 2026 |
| Tool pages & descriptions are thin (`slug-generator` = `"Convert text to Slug."`; ~349 `< 60` chars) | **Confirmed** | `slug-generator` description is literally `"Convert text to Slug."` (`21` chars). Across `546` unique tools, **`344` (`63%`) are under `60` chars** (`86` under `40` chars, median `53` chars, min `21`, max `134`), matching ~349 on the raw `554` list. | Direct audit of `src/registry.js` — Dec 5, 2026 |
| `slug-generator` loads a ~708 KB (`~250 KB` gz) entry script | **Confirmed & Root-Caused** | `dist/tools/slug-generator/index.html` (`2,366` bytes) loads `/assets/index-DQdahEcE.js` (**`691.3 KB` raw / `244.6 KB` gz**), plus `purify.es` (`31.3 KB` raw / `12.1 KB` gz) and module helpers (`2.5 KB` raw / `1.3 KB` gz) = **`725.1 KB` raw (`258.0 KB` gz)** JS, plus `31.6 KB` (`7.2 KB` gz) CSS. Cause: `src/app.js` statically imports `src/registry.js`, which eagerly bundles all `546` tool definitions + engines together. | Direct inspection of `dist/tools/slug-generator/index.html`, `dist/assets/`, `src/app.js`, `src/registry.js` — Dec 5, 2026 |
| Local MCP server + CLI on existing engines is the biggest win | **Plausible → Strongly Supported** | Keeps sensitive user files strictly on device (`openWorldHint: false`, zero server uploads). Matches convergence in `microsoft/playwright-mcp` (whose own README advises **CLI + `SKILL.md` for coding agents** and **MCP for persistent/non-shell hosts**). Local Node engines already exist for `~2/3` of the catalog and can reach `~85%+` with lightweight Node canvas/PDF worker support. | Primary inference backed by Playwright MCP README & `r/ClaudeCode` / HN engineering threads (2025–2026) |
| Avoid loading 546 tools; Cloudflare Code Mode (~1,000 tokens, 2 tools) | **Confirmed & Updated** | Cloudflare's Feb 20, 2026 blog (`code-mode-mcp`) documented replacing 2,500+ OpenAPI endpoints (`1.17M` naive MCP tokens) with `search()` + `execute()` in `~1,000` tokens. Current `cloudflare/mcp` repo README lists **3 tools consuming `~1,100` tokens (`0.5%` of 200k context vs `585%` for 2,594 native tools)**. | [Cloudflare Blog](https://blog.cloudflare.com/code-mode-mcp/) (Feb 20, 2026); [`cloudflare/mcp` README](https://github.com/cloudflare/mcp) (inspected Dec 5, 2026) |
| MCP stateless revision (`2026-07-28`) & Registry quickstart | **Confirmed** | MCP `2026-07-28` removes session handshakes (`initialize`/`Mcp-Session-Id`), makes requests stateless (`_meta` / `MCP-Protocol-Version`), mandates `server/discover`, adds `Mcp-Method`/`Mcp-Name` routing headers, `ttlMs`/`cacheScope`, MRTR (`input_required`), formalizes `Tasks` & `MCP Apps`, tightens OAuth (CIMD), and pairs `outputSchema`/`structuredContent`. Registry uses `server.json` (`2025-12-11` schema) + `mcp-publisher`. | [MCP 2026-07-28 Blog](https://blog.modelcontextprotocol.io/posts/2026-07-28/) (Jul 28, 2026); [MCP Registry Quickstart](https://modelcontextprotocol.io/registry/quickstart) (Nov 12, 2026) |
| Anthropic tool design guide | **Confirmed** | Recommends evaluation-driven tool optimization, clean namespacing, concise actionable responses, pagination/truncation tokens, clear error guidance, and (`nov 2025`) `defer_loading: true` + `tool_search_tool_bm25` to prevent tool-sprawl accuracy loss. | [Anthropic: Writing tools for agents](https://www.anthropic.com/research/writing-tools-for-agents) (Sep 11, 2025; updated 2026) |
| OpenAI & Claude AI search crawler controls | **Confirmed with URL update** | **Correction:** `https://help.openai.com/en/articles/12627856-publishers-and` now redirects to `20001371-chatgpt-atlas-retirement` (Dec 5, 2026). OpenAI's documented crawler split remains `OAI-SearchBot` (search), `GPTBot` (training), `ChatGPT-User` (user-triggered) with public IP JSONs. Anthropic documents `ClaudeBot` (training), `Claude-SearchBot` (search index), `Claude-User` (user fetches), and `Claude-Agent` (hosted browser). Both OpenAI/Anthropic/Perplexity search crawlers generally **do not execute client-side JS**. | [OpenAI Crawler Controls / Atlas Redirect](https://help.openai.com/en/articles/12627856-publishers-and) (Dec 5, 2026); [Claude Robots.txt Controls](https://support.claude.com/en/articles/8896518-robots-txt-controls) (Nov 4, 2026) |
| Google AI Optimization Guide (`llms.txt` ignored, warns against mass-produced fan-out pages) | **Confirmed** | Direct text confirms: *"Google Search itself doesn't use [`llms.txt`]"*, generative features ground via core Search RAG + query fan-out, and generating high-quantity pages primarily targeting fan-out queries violates Google's **scaled content abuse** spam policy. | [Google Search Central AI Optimization Guide](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) (Dec 2, 2026) |
| WebMCP is a Chrome origin trial | **Confirmed & Refined** | Active origin trial in **Chrome 149** and **Edge 150** through **March 29, 2027** (flag `#enable-webmcp-testing`). Exposes Imperative API (`document.modelContext.registerTool(...)`) and Declarative API (`<form toolname="..." tooldescription="...">` + `toolparamdescription`). Must be **progressive enhancement**, not replacement for CLI/MCP. | [Chrome WebMCP Docs](https://developer.chrome.com/docs/ai/webmcp) (May 18, 2026; updated Oct 7 & Nov 26, 2026) |
| `capitalandcompute.net` (`llms.txt` ~0 requests, schema null lift, hidden prompts = spam) | **Blocked (HTTP 403) — Claims Independently Proven** | Direct URL returned HTTP `403` (Cloudflare challenge). **Cross-verified primary evidence:** (1) Ahrefs (Jun 15, 2026, `137,000` domains): `28%` published `llms.txt`, **`97%` received zero traffic** in May 2026; (2) Ahrefs DiD controlled study (May 11, 2026, `1,885` newly-marked pages vs `4,000` controls): JSON-LD produced `-4.6%` (AIO), `+2.4%` n.s. (AI Mode), `+2.2%` n.s. (ChatGPT); (3) Hidden prompt injection text violates Google spam policy & safety filters. | [Ahrefs Schema Study](https://ahrefs.com) (May 11, 2026); [Ahrefs `llms.txt` Study](https://ahrefs.com) (Jun 15, 2026); Google Search Spam Policy |

---

## 2. Official Specs & Lab Guidance (2025–2026)

### 2.1 Model Context Protocol (`2026-07-28`) & MCP Registry (`2025-12-11` / `Nov 2026`)
- **Stateless Core:** The `2026-07-28` MCP specification drops stateful session handshakes (`initialize`/`initialized`) and `Mcp-Session-Id`. Every request carries capability/version metadata in `_meta` (`io.modelcontextprotocol/protocolVersion`) or `MCP-Protocol-Version` headers.
- **Discovery & Caching:** `server/discover` is mandatory so stateless clients inspect server capabilities upfront; `tools/list`, `resources/list`, and `prompts/list` support `ttlMs` and `cacheScope` caching hints.
- **Structured Outputs & Safety Annotations:** Tools should declare `inputSchema`, `outputSchema` (returning JSON in `structuredContent` alongside compact text), and behavior annotations (`readOnlyHint`, `idempotentHint`, `destructiveHint`, `openWorldHint`). Clients expecting 2025 compatibility still receive crisp serialized `content` text (as seen in `cloudflare/mcp/src/server.ts`).
- **Registry Publishing:** Servers publish via `server.json` (`https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json`) using `io.github.<owner>/<name>` namespace verified through `mcp-publisher` (`npm`, `pypi`, `oci`, or remote `streamable-http`).

### 2.2 Anthropic, OpenAI & Google Gemini Tool Use Guides
- **Anthropic (`Writing effective tools for agents`, Sep 2025 + Nov 2025 tool search):**
  - Consolidate related micro-operations rather than wrapping UI buttons 1:1.
  - Keep tool schemas under a strict context budget: use `defer_loading: true` paired with a search tool (`tool_search_tool_bm25`) when exposing large catalogs, because past ~30–50 loaded tools, accuracy drops noticeably.
  - Return high-signal, bounded responses (`total`, `truncated`, next cursor/action) and actionable errors telling the agent *which argument or format is invalid* so it recovers in 1 step instead of retrying blindly.
- **OpenAI (Responses API & Agents SDK, 2026):**
  - Supports `strict_mode=True`, `tool_namespace()` grouping (<10 tools per namespace), and `defer_loading=True` + `ToolSearchTool()`.
  - Recommends isolated sandbox execution and keeping schemas stripped of verbose prose filler.
- **Google Gemini Function Calling (2026):**
  - Constrains parameters with strict JSON Schema primitives + `enum` arrays to stop invalid option hallucinations; supports `streamFunctionCallArguments` in Gemini 3+.

### 2.3 WebMCP & AAIF Discovery Standards (`AGENTS.md`, `SKILL.md`, `.well-known`)
- **Chrome/Edge WebMCP (Origin Trial through March 29, 2027):**
  - **Imperative:** `document.modelContext.registerTool({ name, description, inputSchema, execute })` registers client-side JS actions with structured JSON schemas while the user stays in the tab.
  - **Declarative:** `<form toolname="..." tooldescription="...">` and `<input/select toolparamdescription="...">` expose existing forms automatically.
  - **Reality check:** HN and web-standards critiques rightly note WebMCP is browser-tab-only, requires experimental flags or origin-trial tokens, and does **not** serve headless CLI agents (Claude Code, Codex, OpenCode, Gemini CLI) working directly on files on disk. Therefore WebMCP must be layered as lightweight progressive enhancement **on top of** clean HTML forms, never relied on as the sole agent interface.
- **AAIF (`agentskills.io` & `agents.md`, Linux Foundation, 2025–2026):**
  - **`AGENTS.md`**: Repo-level instructions for coding agents.
  - **`SKILL.md`**: Progressive-disclosure skill package (`name` + concise `description` in YAML frontmatter ~50–100 tokens loaded at startup; full body + references read only when matched).
  - **`/.well-known/agent-skills/index.json`**: Standardized RFC 8615 web discovery endpoint listing skills and `sha256` integrity digests so agents and installers (`npx skills add`) can discover and verify skills directly from a domain.

---

## 3. AI Search, Crawling & "Hacky" Tactics: Proven vs. Plausible vs. LARP

| Tactic | Verdict | Evidence & Reasoning | Action for This Project |
| :--- | :--- | :--- | :--- |
| **Static pre-rendered HTML per tool** (no JS-only empty shell) | **Proven / Essential** | `OAI-SearchBot`, `Claude-SearchBot`, and `PerplexityBot` generally do static HTTP fetches without executing SPA JavaScript. Current Vite plugin already pre-renders `563` public HTML files. | Keep & expand static pre-rendered HTML with rich tool documentation. |
| **Granular `robots.txt` welcoming search bots** | **Proven** | Blocking `OAI-SearchBot` or `Claude-SearchBot` removes pages from ChatGPT/Claude live search citations (`help.openai.com`, `support.claude.com`). User-triggered fetchers (`ChatGPT-User`, `Claude-User`, `Perplexity-User`) fetch live URLs on prompt. | Explicitly allow search & user fetchers in `robots.txt` while documenting clean policy. |
| **Substantive, answer-first tool docs (first 30% of page)** | **Proven / Strongly Supported** | Google grounds AI Overviews/AI Mode via core Search RAG + fan-out queries; cross-engine tracking shows citations disproportionately extract definitions, specs, and tables from the top 30% of visible HTML. Currently `344/546` tools have `<60` char descriptions (e.g., `"Convert text to Slug."`). | Replace thin stub copy with crisp capability summaries, accepted formats, options, CLI/MCP examples, and worked input/output examples directly in static HTML. |
| **Dual-channel distribution (GitHub + npm CLI + MCP Registry + Web)** | **Proven for Agent Discovery** | Coding agents don't just Google — they search npm, GitHub, `mcp.so`/MCP Registry, and already know installed CLI flags (`--help`) and `SKILL.md` skills from training/context. | Ship `alltools` npm CLI + local MCP server + `server.json` + `SKILL.md` + `/.well-known/agent-skills/index.json`. |
| **Freshness dates (`dateModified` / visible changelog)** | **Plausible → Supported** | Industry tracking studies (e.g. AirOps/Seer analyses) report ~73% of ChatGPT citations updated within 12 months; freshness boosts query-fan-out competitiveness. | Maintain accurate build/update metadata without fake timestamps. |
| **JSON-LD Schema (`SoftwareApplication`, `FAQPage`)** | **Table stakes (Null direct AI lift)** | Ahrefs DiD study (May 11, 2026: `1,885` pages vs `4,000` controls) showed `0` meaningful citation uplift (`+2.2%` ChatGPT n.s., `+2.4%` AIO Mode n.s.). Useful for traditional Google rich results and unambiguous entity naming. | Keep clean, factual JSON-LD (`SoftwareApplication` + `BreadcrumbList`), remove junk claims. |
| **`/llms.txt` at root** | **Low-yield / Ignored by Google Search** | Google explicitly ignores it (`Dec 2, 2026`); Ahrefs (`Jun 15, 2026`, `137k` domains) measured **`97%` receiving zero traffic**. Takes <10 min to auto-generate as a tiny sitemap-style markdown index for agent CLI fetchers, with zero SEO dependency. | Auto-generate a concise, honest `/llms.txt` pointing to CLI/MCP/API & top categories; zero reliance on it for ranking. |
| **Duplicate / scaled doorway pages (fan-out farming)** | **Counterproductive / Spam Penalty** | Google (`Dec 2, 2026`) explicitly classifies mass-produced query-variant pages as **scaled content abuse**. Our repo has `8` duplicate IDs in engines and `4` identical alias routes plus micro-fragmented single-flag pages. | Deduplicate overlapping engines, canonicalize/redirect aliases, consolidate pure micro-clones. |
| **Hidden prompts / invisible white text / fake reviews** | **LARP & Harmful Spam** | Violates search spam policies, gets stripped/flagged as prompt injection by modern LLM sanitizers, and destroys human & developer trust. | **Banned completely.** Zero hidden AI-only instructions anywhere. |

---

## 4. Community Reality & Firsthand Code Study of Top MCP Servers

### 4.1 What Practitioners Report on Reddit, Hacker News & Blogs
- **`r/ClaudeCode` & `r/mcp` (2025–2026):** Configuring multiple MCP servers eats **`30k–80k+` tokens (`30–50%` of a `200k` window)** before the first user turn ("context tax"). Accuracy degrades visibly above `~40–50` loaded tools. Power users increasingly prefer **local CLIs, markdown `SKILL.md` guides, or dynamic lazy-loading proxies**.
- **Hacker News (`2025–2026`):** Strong consensus around **Code Mode** (letting LLMs compose loops/filters in code or pipelines rather than multi-turn tool ping-pong) and terminal Unix composability (Andrej Karpathy on CLI plumbing; Simon Willison on dormant ~30-token Skills pointing to CLIs; Armin Ronacher *"Code Is All You Need"* — throwaway scripts over 50 brittle endpoints).
- **`r/TechSEO` & `r/SEO` (2025–2026):** Skepticism around `llms.txt` and schema-as-magic-bullet backed by the Ahrefs May/June 2026 empirical studies; practitioners emphasize genuine utility, clear HTML copy in the first 30% of the document, third-party GitHub/community presence, and fast static HTML.

### 4.2 Real Code Study of Leading MCP Servers
1. **`cloudflare/mcp` ([`src/server.ts`](https://github.com/cloudflare/mcp/blob/main/src/server.ts), [`src/truncate.ts`](https://github.com/cloudflare/mcp/blob/main/src/truncate.ts)):**
   - **Why it wins:** Exposes a tiny fixed surface (`~1,100` tokens across `search`/`execute`/`docs`/`whoami`) instead of `2,594` endpoints (`1.17M` tokens).
   - **Critical detail in `truncate.ts`:** Caps responses at **`6,000` tokens (`24,000` chars)** using **structural JSON truncation** — shrinking longest string leaves first, slicing arrays at item boundaries (`floorSize` / `keyFloor`) so records keep valid keys and JSON parses cleanly without broken syntax, with an opt-out hint only when piping straight to disk. Also supports `2026-07-28` `outputSchema`/`structuredContent` while staying backward-compatible with `2025` MCP clients.
2. **`microsoft/playwright-mcp` ([`README.md`](https://github.com/microsoft/playwright-mcp/blob/main/README.md)):**
   - **Lesson & failure mode:** Passing uncompressed DOM/accessibility trees caused huge token blowups (issue `#889`, hitting `200k` limits after a few steps). Remarkably, Playwright MCP's own README now explicitly directs **coding agents to prefer `CLI + SKILLS`** for `>10x` token efficiency, reserving MCP for exploratory/stateful browser sessions.
3. **`github/github-mcp-server` (issue `#1286`):**
   - Registering `66+` flat tools jumped baseline session context from `~34k` to `~80k` tokens and induced exploratory loops. Fix: strict toolset scoping and consolidating granular calls.
4. **`upstash/context7` ([`packages/mcp/src/index.ts`](https://github.com/upstash/context7/blob/main/packages/mcp/src/index.ts)):**
   - Exposes concise resolution + ranked query tools; moving reranking/filtering server-side reduced per-query context bloat by `~65%` (`~9.7k -> ~3.3k` tokens). Also embeds `mcpServerCard`, explicit `server-instructions`, and parameter aliases (`tool-args.ts`) so minor parameter name slips by LLMs still succeed!

---

## 5. First-Principles Agent Architecture (Find → Trust → Call → Verify)

Answering like first-principles systems engineers:
1. **How does an agent find us?**
   - **File-system / local shell agents** (`opencode`, `claude`, `codex`, `gemini`): Discover an installed **`SKILL.md`** (~80 tokens frontmatter) or `AGENTS.md`, or find `alltools` via PATH / `npx` / MCP config.
   - **Non-shell desktop/hosted agents** (Claude Desktop, Cursor, ChatGPT Connectors): Discover via **MCP Registry (`server.json`)** + local **`stdio` MCP** (`npx alltools mcp`).
   - **Web / AI search**: Discover via **pre-rendered static HTML** (crawlable without JS by `OAI-SearchBot`/`Claude-SearchBot`/`PerplexityBot`/`Googlebot`), clear worked examples, and GitHub/npm ecosystems.
2. **Why does an agent trust us?**
   - Deterministic, **100% local execution** (`openWorldHint: false`, `destructiveHint: false` when outputting to new paths/stdout), MIT license, verifiable SHA-256 digests (`/.well-known/agent-skills/index.json`), and zero network calls during tool execution.
3. **How does it call the right of ~540 tools with the fewest tokens?**
   - **Never dump 546 JSON schemas into context (~110,000 tokens).**
   - Expose **4 progressive-disclosure MCP tools (`~850–1,100` tokens total)** — OR **1 CLI grammar (`alltools find|info|run|pipe`)**:
     1. `find_tools({ query, category, inputType, limit })` — BM25/alias search over titles, tags, MIME/extensions, returning top 5–8 compact matches (`id`, `1-line description`, `runtime`, `required inputs`) — ~120 tokens/call.
     2. `describe_tool({ id })` — returns full JSON Schema, enum options, defaults, examples, and constraints for *just* the chosen tool (or multiple IDs) — ~180 tokens/call.
     3. `run_tool({ id, inputPath | text, options, outputPath })` — validates options strictly (with helpful parameter aliases & enum suggestions on error), executes locally on files or text, writes binary artifacts directly to `outputPath` (returning path + byte size + SHA/dimensions instead of base64 blobs!), and caps text/JSON via structural truncation (`<= 6,000` tokens).
     4. `run_pipeline({ steps, inputPath | text, outputPath })` — Cloudflare Code-Mode-inspired **multi-step chaining in 1 round-trip** (e.g., `csv-clean -> sort -> json -> minify` without intermediate outputs polluting the LLM context!).
4. **How does an agent know the result is correct?**
   - Structured output (`structuredContent` + concise text summary) includes verifiable metadata: `exitStatus`, `inputSummary`, `outputSummary` (char/line/row count, PDF page count, image dimensions, MIME type, byte size, `truncated` flag), and `outputPath` when saved to disk so the agent can immediately inspect or hand off to the next step.

---

## 6. Direct Repo Audit & Baseline Metrics (`e:\build\jellykit3`)

### 6.1 Measured Baseline (Dec 5, 2026)
- **Identity & Legal:** Still named `jellykit-workspace`; no root `LICENSE`; `110` files reference `jellykit`; `/career/` and `/contact/` still link to external `https://jellykit.site/...` URLs.
- **Catalog & Code Health:**
  - `554` raw tool definitions across `src/datatools/` (`198`), `src/everyday/` (`148`), `src/filetools/` (`208`), collapsed to `546` unique IDs in `src/registry.js` (**8 duplicate definitions silently overwritten**).
  - `545/546` expose `run()`; **`1` lacks `run()`** (`keyboard-tester`).
  - `143` define custom UI `mount()`, `2` define full `workspace` iframes (`invoice-generator`, `pdf-editor`), `370` accept files, `442` define option `fields`.
  - **Node Execution Audit (with simple per-category fixtures):**
    - `294` succeeded cleanly in Node 24
    - `77` rejected the generic fixture (almost all pure-JS input/format validation, except `markdown-to-pdf` & `html-to-pdf` calling DOMPurify without DOM)
    - `171` require browser APIs (`Image`: 85, `document`: 37, Web Audio: 15, `pdfjs-dist` worker path: 13, `DOMParser`: 6, HTML preview: 4, canvas: 3, live media capture: 3, misc: 5)
    - `4` timed out (`>1s` in test harness)
    - **Net:** `~365+` tools already work in Node once valid inputs/fixtures are supplied; adding a pure-JS/WASM/Node-canvas bridge for images & `pdfjs-dist/legacy` unlocks most of the remaining file tools (`~455+` total), leaving only ~25–30 inherently interactive browser hardware/visual-UI tools (`webcam-photo`, `screen-recorder`, `voice-recorder`, `keyboard-tester`, `browser-info`, etc.) cleanly marked `runtime: "browser"`.
  - **Content & SEO Depth:** `344/546` (`63%`) descriptions `< 60` chars (`slug-generator` = `"Convert text to Slug."`). Missing rich worked examples, input/output specs, and agent usage sections in pre-rendered HTML.
  - **Bundle Footprint:** `dist/tools/slug-generator/index.html` loads **`725.1 KB` raw (`258.0 KB` gz)** JavaScript eagerly (`index-DQdahEcE.js` `691.3 KB` / `244.6 KB` gz + `purify.es` `31.3 KB` / `12.1 KB` gz + helpers) just to uppercase/hyphenate a short string! Largest lazy chunks (`avif_enc.wasm` `3.4 MB`, `qpdf.wasm` `2.76 MB`, `pdf.worker` `1.34 MB`, `svgo` `555 KB`, `jspdf` `374 KB`) are properly chunked when split, *except* root `src/registry.js` pulls in static imports from all 3 tool families (`src-DyB4M7RQ.js` `794 KB`, `index-DQdahEcE.js` `691 KB`).
- **Competitive Comparison:**
  - vs **`jellykit.site`:** Original site has generic SaaS bloat and no agent tooling; our rebuild already has client-side privacy, custom editors, and 546 tools, **but** copies JellyKit branding/links, ships a 691 KB monolithic entry bundle, has thin 1-sentence tool pages, and has **zero** MCP/CLI/Skill/WebMCP support.
  - vs **`IT-Tools` / `Transform.tools` / `CyberChef`:** IT-Tools is snappy & focused (~80 dev tools); Transform excels at schema codegen; CyberChef owns multi-step hex/crypto pipelines (`run_pipeline`). None combine 500+ broad file/data/media/PDF/dev utilities **with** a token-frugal local MCP + CLI + Skill + clean human UI in one cohesive package.
- **Local Test Agents Available on This Machine:** Verified **`opencode`** (`C:\Program Files\nodejs\opencode.ps1`) and **`gemini`** (`C:\Users\priyb\AppData\Roaming\npm\gemini.ps1`) are installed on PATH (`claude`, `codex`, `gh` are not installed here).

---

## 7. Human UI/UX & Craft Research (Emil Kowalski, shadcn, Vercel Geist, OpenCode, Linear)

Reviewed primary craft guides directly from [`emilkowalski/skills`](https://github.com/emilkowalski/skills) (`ui-cheatsheet.md`, `performance-cheatsheet.md`, `emil-design-eng/SKILL.md`, `mobile-native/SKILL.md`, `review-animations/STANDARDS.md`):
1. **Interaction & Motion Physics:**
   - **Frequency rule:** Actions triggered 100+ times/day (Cmd/Ctrl+K search, list navigation, keyboard shortcuts) must have **zero animation**. Frequent UI (`10x/day` hover/focus) minimal; occasional transitions (`dropdowns` `150–250ms`, `modals/drawers` `200–350ms`) use strong **`ease-out` (`cubic-bezier(0.23, 1, 0.32, 1)`)**, **never `ease-in`**.
   - **Tactile press feedback:** `.button:active:not(:disabled) { transform: scale(0.97); }` (`100–150ms` transition on `transform, background-color, border-color` — **never `transition: all`**).
   - **Popover geometry:** Dropdowns and small popovers animate opacity/scale from trigger-side **`transform-origin`**; centered modals keep centered origin.
   - **GPU-only animation:** Only animate `transform`, `opacity`, `clip-path`, never layout properties (`width`, `height`, `top`, `left`).
2. **Typography & Layout Discipline:**
   - Headings `letter-spacing: -0.02em` to `-0.035em`; prose `max-width: 65ch` (`line-height: 1.5–1.6`); all counts, byte sizes, durations, and numeric readouts use **`font-variant-numeric: tabular-nums`** so values never jitter.
   - Replace sloppy spacing or cluttered cards (especially `settings()`, currently 5 disparate flat stacked `.settings-panel` boxes with raw `<p>` walls of text and zero Agent/MCP integration controls) with logical grouped clusters (`Appearance`, `Workspace & History`, `Agents & CLI`, `Offline & Device`, `Privacy & Data`).
3. **Mobile-Native Layer (`mobile-native/SKILL.md`):**
   - Scope hover styles inside `@media (hover: hover) and (pointer: fine)` to eliminate sticky hover states on touchscreens.
   - Set `touch-action: manipulation` on interactive buttons/links, `-webkit-tap-highlight-color: transparent` paired with crisp `:active` scale/background feedback, `overscroll-behavior` where needed, `16px+` inputs on mobile to avoid iOS Safari auto-zoom, and safe-area insets.
   - Always test real touch layouts in browser viewports (noting physical phone hardware remains a separate check).
