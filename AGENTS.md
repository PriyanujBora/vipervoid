# vipervoid — Agent & Developer Guide

Built for local execution, vipervoid (`https://github.com/PriyanujBora/vipervoid`) is a utility workbench of 542 tools covering PDF, images, SVG, archives, data formats, developer transforms, security/crypto, and everyday calculations. All processing happens on-device.

## Quick Commands for Agents

- `npm.cmd run catalog:build` — Regenerates `src/generated/tool-index.json`, `src/generated/agent-catalog.json`, `public/llms.txt`, and `public/.well-known/agent-skills/`.
- `node cli/bin.mjs find "<query>"` (or `vipervoid find "<query>"` when linked) — Progressive search across the 542 tools.
- `node cli/bin.mjs info <id> --json` — Exact JSON Schema, defaults, constraints, and runtime target (`both` vs `browser`) for one or more tools.
- `node cli/bin.mjs run <id> [--file path] [--text str] [--opt key=val] [--out path] [--json]` — Run any Node-compatible tool locally.
- `node cli/bin.mjs mcp` — Start the 4-tool Model Context Protocol (`stdio` by default, or `--http --port 4318`) server (`find_tools`, `describe_tools`, `run_tool`, `run_pipeline`).

## Architecture Rules

1. **Zero Eager Bloat**: Keep CSS imports (`src/styles.css`, `src/everyday/editors.css`) inside UI modules, never in raw engine modules (`src/datatools/*.js`, `src/everyday/*.js`, `src/filetools/*.js`), so plain Node 24 can execute every engine cleanly.
2. **Progressive MCP Exposure**: Keep MCP `tools/list` limited to the 4 meta-tools (`< 1,200` tokens total). Never register 542 top-level MCP tool definitions.
3. **Structured Errors & Truncation**: Never silently swallow invalid inputs. Always return structured, recoverable error objects and apply structural valid-JSON truncation at 6,000 tokens.
4. **Strict Verification**:
   - Unit tests: `npm.cmd test`
   - Full Node sweep: `npm.cmd run test:node`
   - Production build + SEO verification: `npm.cmd run build && npm.cmd run test:seo`
   - MCP/Agent integration: `npm.cmd run test:agents`
