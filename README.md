# vipervoid

**Local-first utility suite for humans and AI agents.**

Across 542 local utilities, vipervoid covers PDF, images, SVG, archives, data formats, developer transforms, cryptography, and everyday calculations. Every operation executes on your device in the browser or locally in Node.js — zero files or pasted inputs are uploaded to any server.

## For Humans (Web App)

- Drop any file or paste any text on `/` to auto-detect formats and launch matching tools.
- Browse all 542 tools by category, input mode, sort order, or A–Z jump index on `/tools/`.
- Includes full **Invoice Maker** (`/tools/invoice-generator/`) and **PDF Editor** (`/tools/pdf-editor/`) workspaces with offline persistence.
- Installable offline PWA with light/dark/system themes and 8 interface languages.

```bash
npm install
npm run catalog:build
npm run dev
```

## For AI Agents (MCP Server, CLI & Skills)

Instead of loading 542 verbose tool schemas into context (`~110k+` tokens), vipervoid exposes **4 progressive-disclosure meta-tools** (`~770` tokens upfront):

| Tool | Role |
| :--- | :--- |
| `find_tools` | Search by task keywords, category, or extension (`.pdf`, `.svg`, `.csv`) |
| `describe_tools` | Inspect exact JSON schema, defaults, enums, and bounds for chosen IDs |
| `run_tool` | Execute any Node-capable tool cleanly on local files/text (`6,000`-token cap) |
| `run_pipeline` | Chain up to 15 tools sequentially, piping text/files forward |

### MCP Configuration (`stdio` or Streamable HTTP)

```json
{
  "mcpServers": {
    "vipervoid": {
      "command": "npx",
      "args": ["-y", "vipervoid", "mcp"]
    }
  }
}
```

Or run Streamable HTTP mode:

```bash
vipervoid mcp --http --port 4318
```

### Local CLI

```bash
vipervoid find "svg png" --limit 5
vipervoid info svg-to-png --json
vipervoid run svg-to-png --file icon.svg --out icon.png --opt scale=2
echo "Hello vipervoid world" | vipervoid run slug-generator --json
```

Discovery manifests: [`/.well-known/agent-skills/index.json`](./public/.well-known/agent-skills/index.json) · [`/llms.txt`](./public/llms.txt) · [`server.json`](./server.json) · [`AGENTS.md`](./AGENTS.md)

## Verification

```bash
npm run catalog:build
npm test
npm run test:node
npm run test:agents
npm run build
npm run test:seo
node scripts/track-ai-search.mjs
```

## License

[MIT](./LICENSE)
