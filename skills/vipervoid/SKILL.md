---
name: vipervoid
description: Run 542 local file, image, PDF, data, code, and everyday utility tools on this device via the vipervoid CLI or MCP server with zero network uploads.
license: MIT
compatibility: Node.js 20+ (local CLI or stdio/HTTP MCP server)
metadata:
  author: PriyanujBora
  version: "1.0.0"
---

# vipervoid local utilities

Built for direct local execution, vipervoid runs 542 file, PDF, image, SVG, data, developer, security, and conversion utilities on the user's machine. Nothing is uploaded to an external server.

## Progressive Disclosure Workflow

1. **Discover** with `vipervoid find "<query>"` (or MCP `find_tools`):
   - Match by task keywords, file extension (`.pdf`, `.png`, `.csv`, `.json`), or category.
2. **Inspect** with `vipervoid info <tool-id>` (or MCP `describe_tools`):
   - Confirm required input kind (`file`, `files`, `text`, or `both`), option keys, defaults, enum choices, and runtime (`both` vs `browser`).
3. **Execute** with `vipervoid run <tool-id>` (or MCP `run_tool`), or chain multi-step transforms with `vipervoid pipe` (or MCP `run_pipeline`).

## Common Commands

```bash
# Search tools
vipervoid find "pdf images" --ext .pdf --limit 10

# Inspect exact options and schema
vipervoid info slug-generator

# Pipe stdin text through a tool
echo "Hello vipervoid world!" | vipervoid run slug-generator

# Convert an SVG file to PNG on disk
vipervoid run svg-to-png --file icon.svg --out icon.png --opt scale=2

# Chain tools sequentially (each step passes files/text forward)
vipervoid pipe '[{"id":"json-formatter","text":"{\"b\":1,\"a\":2}"},{"id":"sha256","opt":{"encoding":"hex"}}]'
```

## Notes for Agents

- Prefer `--file <path>` and `--out <path>` for binary outputs (PDF, PNG, ZIP, WAV) so binary payloads stay on disk and return compact metadata + SHA-256 digests.
- Tools marked `runtime: "browser"` depend on live hardware capture, Web Audio decoding, video codecs, or interactive editors; all other ~510 tools run offline in Node.
- If an option or input fails, `vipervoid` / `run_tool` returns structured JSON (`{ ok: false, code, message, hint, expectedSchema }`) so you can correct arguments without guessing.
