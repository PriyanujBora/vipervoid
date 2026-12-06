#!/usr/bin/env node
import http from 'node:http';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { findTools, describeTools, runTool, runPipeline, loadAgentCatalog } from './runtime.mjs';
import { truncateJsonPayload } from './truncate.mjs';

const META_TOOLS = [
  {
    name: 'find_tools',
    description: 'Search 542 offline vipervoid tools by task keywords, category, or file extension (.pdf, .png, .csv, .json). Returns compact IDs and summaries; inspect schemas next with describe_tools.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Task keywords or tool ID fragments (e.g. "pdf png" or "slug")' },
        category: { type: 'string', description: 'Optional category filter (e.g. Images, PDF, Data, Developer)' },
        ext: { type: 'string', description: 'Optional file extension filter (e.g. .pdf, .svg, .csv)' },
        runtime: { type: 'string', enum: ['both', 'browser'], description: 'Filter by Node+Browser runnable ("both") or browser-only' },
        limit: { type: 'number', description: 'Max results (1-30, default 10)', minimum: 1, maximum: 30 }
      }
    },
    annotations: {
      title: 'Search vipervoid Tools',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false
    }
  },
  {
    name: 'describe_tools',
    description: 'Get full JSON option schemas, defaults, enums, accepted file formats, and CLI examples for 1 to 10 vipervoid tool IDs.',
    inputSchema: {
      type: 'object',
      properties: {
        ids: {
          type: 'array',
          items: { type: 'string' },
          minItems: 1,
          maxItems: 10,
          description: 'Tool IDs from find_tools'
        }
      },
      required: ['ids']
    },
    annotations: {
      title: 'Inspect Tool Schemas',
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false
    }
  },
  {
    name: 'run_tool',
    description: 'Run any Node-capable vipervoid tool locally on this device with zero network uploads. Pass local file paths and/or text plus validated options; binary outputs save to disk.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Canonical vipervoid tool ID (e.g. svg-to-png, pdf-merge, json-formatter)' },
        files: { type: 'array', items: { type: 'string' }, description: 'Local input file paths on disk' },
        text: { type: 'string', description: 'Text input payload' },
        options: { type: 'object', description: 'Key/value options matching describe_tools schema' },
        outputPath: { type: 'string', description: 'Optional path or directory where generated binary files should be written' }
      },
      required: ['id']
    },
    annotations: {
      title: 'Run Local vipervoid Tool',
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false
    }
  },
  {
    name: 'run_pipeline',
    description: 'Chain 1 to 15 vipervoid tools sequentially on-device, automatically piping generated text or output files from each step into the next.',
    inputSchema: {
      type: 'object',
      properties: {
        steps: {
          type: 'array',
          minItems: 1,
          maxItems: 15,
          items: {
            type: 'object',
            properties: {
              id: { type: 'string', description: 'Tool ID for this step' },
              files: { type: 'array', items: { type: 'string' } },
              text: { type: 'string' },
              options: { type: 'object' },
              outputPath: { type: 'string' }
            },
            required: ['id']
          }
        },
        outputPath: { type: 'string', description: 'Optional output path for final binary artifact' }
      },
      required: ['steps']
    },
    annotations: {
      title: 'Run Multi-Step vipervoid Pipeline',
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: false
    }
  }
];

export function createMcpServer() {
  loadAgentCatalog();
  const server = new Server(
    { name: 'io.github.priyanujbora/vipervoid', version: '1.0.0' },
    { capabilities: { tools: {} } }
  );

  server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: META_TOOLS
  }));

  server.setRequestHandler(CallToolRequestSchema, async request => {
    const { name, arguments: args = {} } = request.params;
    let payload;
    if (name === 'find_tools') payload = findTools(args);
    else if (name === 'describe_tools') payload = describeTools(args);
    else if (name === 'run_tool') payload = await runTool(args);
    else if (name === 'run_pipeline') payload = await runPipeline(args);
    else {
      payload = {
        ok: false,
        code: 'UNKNOWN_MCP_TOOL',
        message: `Unknown MCP tool "${name}". Available tools: find_tools, describe_tools, run_tool, run_pipeline.`
      };
    }

    const capped = truncateJsonPayload(payload, 6000);
    return {
      isError: payload.ok === false,
      content: [{ type: 'text', text: capped.text }],
      structuredContent: capped.data
    };
  });

  return server;
}

export async function startStdioServer() {
  const server = createMcpServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
  return server;
}

export async function startHttpServer({ host = '127.0.0.1', port = 4318 } = {}) {
  const catalog = loadAgentCatalog();
  const httpServer = http.createServer(async (req, res) => {
    const url = new URL(req.url || '/', `http://${req.headers.host || `${host}:${port}`}`);
    if (req.method === 'GET' && url.pathname === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, server: 'io.github.priyanujbora/vipervoid', tools: catalog.count, mcpTools: 4 }));
      return;
    }
    if (req.method === 'GET' && url.pathname === '/.well-known/mcp/server-card.json') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        serverInfo: { name: 'io.github.priyanujbora/vipervoid', version: '1.0.0' },
        transport: { type: 'streamable-http', endpoint: '/mcp' },
        capabilities: { tools: META_TOOLS.map(t => t.name) },
        catalogCount: catalog.count
      }));
      return;
    }
    if (url.pathname === '/mcp') {
      const server = createMcpServer();
      const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
      res.on('close', () => {
        transport.close().catch(() => {});
        server.close().catch(() => {});
      });
      await server.connect(transport);
      let body;
      if (req.method === 'POST') {
        const chunks = [];
        for await (const chunk of req) chunks.push(chunk);
        const raw = Buffer.concat(chunks).toString('utf8');
        body = raw ? JSON.parse(raw) : undefined;
      }
      await transport.handleRequest(req, res, body);
      return;
    }
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Not found' }));
  });

  await new Promise((resolve, reject) => {
    httpServer.once('error', reject);
    httpServer.listen(port, host, resolve);
  });
  return httpServer;
}

const isEntry = import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}` || process.argv[1]?.endsWith('server.mjs');
if (isEntry) {
  const args = process.argv.slice(2);
  if (args.includes('--http')) {
    const portIdx = args.indexOf('--port');
    const port = portIdx !== -1 ? Number(args[portIdx + 1]) || 4318 : 4318;
    const hostIdx = args.indexOf('--host');
    const host = hostIdx !== -1 ? args[hostIdx + 1] : '127.0.0.1';
    startHttpServer({ host, port }).then(() => {
      console.error(`vipervoid MCP Streamable HTTP server listening at http://${host}:${port}/mcp`);
    });
  } else {
    startStdioServer();
  }
}
