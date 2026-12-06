import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { startHttpServer } from '../mcp/server.mjs';

const rootDir = path.resolve(import.meta.dirname, '..');
const evalDir = path.join(rootDir, '.audit', 'agent-evals');

function isValidPng(filePath) {
  if (!fs.existsSync(filePath)) return false;
  const buf = fs.readFileSync(filePath);
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  return buf.length > 64 && sig.every((b, i) => buf[i] === b);
}

function runSubprocess(cmd, buildArgs, promptText, timeoutMs = 45000, useStdin = false) {
  return new Promise(resolve => {
    const start = Date.now();
    const isWin = process.platform === 'win32';
    const child = useStdin
      ? spawn(isWin ? 'powershell.exe' : cmd, isWin ? ['-NoProfile', '-Command', `${cmd} ${buildArgs('Execute')}`] : buildArgs('Execute'), {
          cwd: rootDir,
          stdio: ['pipe', 'pipe', 'pipe']
        })
      : (isWin
          ? spawn('powershell.exe', ['-NoProfile', '-Command', `${cmd} ${buildArgs('$env:AGENT_PROMPT')}`], {
              cwd: rootDir,
              env: { ...process.env, AGENT_PROMPT: promptText },
              stdio: ['ignore', 'pipe', 'pipe']
            })
          : spawn(cmd, buildArgs(promptText), {
              cwd: rootDir,
              stdio: ['ignore', 'pipe', 'pipe']
            }));

    if (useStdin) {
      child.stdin.end(promptText);
    }

    let stdout = '';
    let stderr = '';
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      if (isWin && child.pid) {
        spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
      } else {
        child.kill('SIGTERM');
      }
    }, timeoutMs);

    child.stdout.on('data', d => { stdout += d.toString('utf8'); });
    child.stderr.on('data', d => {
      stderr += d.toString('utf8');
      if (/Code Assist login required|Attempting to open authentication page/i.test(stderr)) {
        if (isWin && child.pid) {
          spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
        } else {
          child.kill('SIGTERM');
        }
      }
    });
    child.on('error', err => {
      clearTimeout(timer);
      resolve({ code: -1, stdout, stderr: `${stderr}\n${err.message}`, ms: Date.now() - start, timedOut });
    });
    child.on('close', code => {
      clearTimeout(timer);
      resolve({ code: code ?? -1, stdout, stderr, ms: Date.now() - start, timedOut });
    });
  });
}

async function testMcpStdio() {
  const client = new Client({ name: 'vipervoid-test-client', version: '1.0.0' });
  const transport = new StdioClientTransport({
    command: 'node',
    args: ['mcp/server.mjs'],
    cwd: rootDir
  });
  await client.connect(transport);

  try {
    const listed = await client.listTools();
    assert.equal(listed.tools.length, 4, `Expected 4 MCP tools, got ${listed.tools.length}`);
    const listTokens = Math.ceil(JSON.stringify(listed.tools).length / 4);
    console.log(`MCP stdio tools/list: ${listed.tools.length} tools (~${listTokens} tokens)`);
    assert.ok(listTokens < 1500, `MCP tools/list token size ${listTokens} unexpectedly high`);

    const found = await client.callTool({ name: 'find_tools', arguments: { query: 'svg png', limit: 5 } });
    const foundJson = JSON.parse(found.content[0].text);
    assert.ok(foundJson.ok && foundJson.matches.some(m => m.id === 'svg-to-png'), 'find_tools did not return svg-to-png');

    const desc = await client.callTool({ name: 'describe_tools', arguments: { ids: ['slug-generator', 'svg-to-png'] } });
    const descJson = JSON.parse(desc.content[0].text);
    assert.ok(descJson.ok && descJson.tools.length === 2, 'describe_tools failed');

    const slugRes = await client.callTool({
      name: 'run_tool',
      arguments: { id: 'slug-generator', text: 'vipervoid MCP Local Bench 2026!' }
    });
    const slugJson = JSON.parse(slugRes.content[0].text);
    assert.equal(slugJson.ok, true);
    assert.equal(slugJson.text, 'vipervoid-mcp-local-bench-2026');

    const pngOut = path.join(evalDir, 'mcp-icon.png');
    if (fs.existsSync(pngOut)) fs.unlinkSync(pngOut);
    const svgRes = await client.callTool({
      name: 'run_tool',
      arguments: {
        id: 'svg-to-png',
        files: [path.join(rootDir, 'public', 'workbench.svg')],
        outputPath: pngOut
      }
    });
    const svgJson = JSON.parse(svgRes.content[0].text);
    assert.equal(svgJson.ok, true);
    assert.ok(isValidPng(pngOut), `Invalid PNG output from MCP svg-to-png at ${pngOut}`);

    // Intentional recoverable error test
    const badRes = await client.callTool({
      name: 'run_tool',
      arguments: { id: 'slug-generator', text: 'hello', options: { nonexistentOpt: 'abc' } }
    });
    const badJson = JSON.parse(badRes.content[0].text);
    assert.equal(badRes.isError, true);
    assert.equal(badJson.ok, false);
    assert.equal(badJson.code, 'UNKNOWN_OPTION');
    assert.ok(badJson.hint && badJson.expectedSchema, 'Recoverable error missing hint/expectedSchema');

    const pipeRes = await client.callTool({
      name: 'run_pipeline',
      arguments: {
        steps: [
          { id: 'json-formatter', text: '{"b":2,"a":1}' },
          { id: 'file-hash' }
        ]
      }
    });
    const pipeJson = JSON.parse(pipeRes.content[0].text);
    assert.equal(pipeJson.ok, true);
    assert.equal(pipeJson.stepsCompleted, 2);
    assert.ok(/[0-9a-f]{64}/i.test(pipeJson.final.text), 'Pipeline file-hash did not return valid SHA-256 hex digest');
    console.log('MCP stdio E2E PASS (find, describe, run text, run PNG to disk, recoverable error, pipeline).');
  } finally {
    await client.close();
  }
}

async function testMcpHttp() {
  const port = 4319;
  const server = await startHttpServer({ host: '127.0.0.1', port });
  try {
    const health = await fetch(`http://127.0.0.1:${port}/health`).then(r => r.json());
    assert.equal(health.ok, true);
    assert.equal(health.tools, 542);

    const card = await fetch(`http://127.0.0.1:${port}/.well-known/mcp/server-card.json`).then(r => r.json());
    assert.equal(card.capabilities.tools.length, 4);

    const client = new Client({ name: 'vipervoid-http-test', version: '1.0.0' });
    const transport = new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${port}/mcp`));
    await client.connect(transport);
    try {
      const res = await client.callTool({
        name: 'run_tool',
        arguments: { id: 'word-counter', text: 'Local suite vipervoid runs 542 utilities offline today.' }
      });
      const json = JSON.parse(res.content[0].text);
      assert.equal(json.ok, true);
      assert.ok(json.text.includes('8'), `Expected 8 words in word-counter output: ${json.text}`);
    } finally {
      await client.close();
    }
    console.log('MCP Streamable HTTP E2E PASS (/health, server-card, run_tool).');
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
}

async function testLiveCodingAgents() {
  const promptFor = (outName) =>
    `You have the local vipervoid CLI at \`node cli/bin.mjs\` (run \`node cli/bin.mjs --help\` if needed). Do NOT inspect source files; discover tools using \`find\` and \`info\`, then execute them using \`run\`: (1) find the tool that rasterizes SVG to PNG and convert \`public/workbench.svg\` into \`.audit/agent-evals/${outName}\`, and (2) find the tool that generates a URL slug and turn "vipervoid Local MCP 2026" into a slug. Report the discovered tool IDs, exact slug, and output PNG file size.`;

  const agents = [
    {
      name: 'gemini',
      cmd: 'gemini',
      outFile: path.join(evalDir, 'gemini-icon.png'),
      prompt: promptFor('gemini-icon.png'),
      useStdin: true,
      buildArgs: p => process.platform === 'win32' ? `-y -p ${p}` : ['-y', '-p', p]
    },
    {
      name: 'opencode',
      cmd: 'opencode',
      outFile: path.join(evalDir, 'opencode-icon.png'),
      prompt: promptFor('opencode-icon.png'),
      useStdin: false,
      buildArgs: p => process.platform === 'win32' ? `run ${p}` : ['run', p]
    }
  ];

  const report = [];
  for (const agent of agents) {
    if (fs.existsSync(agent.outFile)) fs.unlinkSync(agent.outFile);
    const res = await runSubprocess(agent.cmd, agent.buildArgs, agent.prompt, 45000, agent.useStdin);
    const transcript = [
      `Agent: ${agent.name}`,
      `Exit code: ${res.code} (${res.ms} ms, timedOut=${res.timedOut})`,
      '',
      '=== STDOUT ===',
      res.stdout.trim(),
      '',
      '=== STDERR ===',
      res.stderr.trim()
    ].join('\n');
    const transcriptPath = path.join(evalDir, `${agent.name}-transcript.txt`);
    fs.writeFileSync(transcriptPath, transcript);

    const pngValid = isValidPng(agent.outFile);
    const summary = {
      agent: agent.name,
      exitCode: res.code,
      ms: res.ms,
      timedOut: res.timedOut,
      pngCreatedAndValid: pngValid,
      transcript: path.relative(rootDir, transcriptPath)
    };
    report.push(summary);
    console.log(`Live CLI Agent [${agent.name}]: exit=${res.code}, validPng=${pngValid}, duration=${res.ms}ms, transcript=${summary.transcript}`);
  }
  fs.writeFileSync(path.join(evalDir, 'summary.json'), JSON.stringify(report, null, 2));
}

async function main() {
  fs.mkdirSync(evalDir, { recursive: true });
  await testMcpStdio();
  await testMcpHttp();
  if (!process.argv.includes('--protocol-only')) {
    await testLiveCodingAgents();
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
