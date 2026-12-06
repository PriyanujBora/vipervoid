#!/usr/bin/env node
import fs from 'node:fs';
import { findTools, describeTools, runTool, runPipeline } from '../mcp/runtime.mjs';
import { startStdioServer, startHttpServer } from '../mcp/server.mjs';
import { truncateJsonPayload } from '../mcp/truncate.mjs';

function printHelp() {
  console.log(`vipervoid — 542 local file, PDF, image, SVG, data, code & unit tools (on-device)

Usage:
  vipervoid find [query] [--category C] [--ext .pdf] [--limit 10] [--json]
  vipervoid info <id...> [--json]
  vipervoid run <id> [--file path]... [--text str] [--opt key=val]... [--out path] [--json]
  vipervoid pipe <json-steps | -> [--out path] [--json]
  vipervoid mcp [--http --port 4318 --host 127.0.0.1]

Examples:
  echo "Hello vipervoid world" | vipervoid run slug-generator
  vipervoid find "svg png" --limit 5
  vipervoid info svg-to-png --json
  vipervoid run svg-to-png --file icon.svg --out icon.png --opt scale=2
`);
}

function parseFlags(args) {
  const positionals = [];
  const opts = {};
  const files = [];
  const rawOpts = {};
  let i = 0;
  while (i < args.length) {
    const a = args[i];
    if (a === '--json') opts.json = true;
    else if (a === '--stdin') opts.stdin = true;
    else if (a === '--help' || a === '-h') opts.help = true;
    else if (a === '--http') opts.http = true;
    else if ((a === '--file' || a === '-f') && i + 1 < args.length) files.push(args[++i]);
    else if ((a === '--text' || a === '-t') && i + 1 < args.length) opts.text = args[++i];
    else if ((a === '--out' || a === '-o') && i + 1 < args.length) opts.out = args[++i];
    else if ((a === '--category' || a === '-c') && i + 1 < args.length) opts.category = args[++i];
    else if ((a === '--ext' || a === '-e') && i + 1 < args.length) opts.ext = args[++i];
    else if ((a === '--limit' || a === '-n') && i + 1 < args.length) opts.limit = Number(args[++i]);
    else if (a === '--port' && i + 1 < args.length) opts.port = Number(args[++i]);
    else if (a === '--host' && i + 1 < args.length) opts.host = args[++i];
    else if (a === '--opt' && i + 1 < args.length) {
      const pair = args[++i];
      const eq = pair.indexOf('=');
      if (eq === -1) rawOpts[pair] = true;
      else rawOpts[pair.slice(0, eq)] = pair.slice(eq + 1);
    } else if (a.startsWith('--') && a.includes('=')) {
      const [k, ...rest] = a.slice(2).split('=');
      rawOpts[k] = rest.join('=');
    } else if (!a.startsWith('-')) {
      positionals.push(a);
    } else {
      console.error(`Unknown flag: ${a}`);
      process.exit(2);
    }
    i++;
  }
  return { positionals, opts, files, rawOpts };
}

async function readStdinSafe(explicit = false) {
  if (process.stdin.isTTY) return '';
  try {
    const stat = fs.fstatSync(0);
    if (stat.isFile()) return fs.readFileSync(0, 'utf8');
  } catch {}
  if (explicit) return fs.readFileSync(0, 'utf8');
  return new Promise(resolve => {
    const chunks = [];
    let resolved = false;
    let timer = null;
    const finish = () => {
      if (resolved) return;
      resolved = true;
      if (timer) clearTimeout(timer);
      process.stdin.removeListener('data', onData);
      process.stdin.removeListener('end', finish);
      process.stdin.pause();
      resolve(Buffer.concat(chunks).toString('utf8'));
    };
    const onData = chunk => {
      chunks.push(chunk);
      if (timer) clearTimeout(timer);
      timer = setTimeout(finish, 40);
    };
    timer = setTimeout(finish, 25);
    process.stdin.on('data', onData);
    process.stdin.once('end', finish);
    process.stdin.resume();
  });
}

function emit(payload, asJson) {
  const capped = truncateJsonPayload(payload, 6000);
  if (asJson) {
    console.log(capped.text);
    return;
  }
  if (!payload.ok) {
    console.error(`Error [${payload.code}]: ${payload.message}`);
    if (payload.hint) console.error(`Hint: ${payload.hint}`);
    return;
  }
  if (Array.isArray(payload.matches)) {
    for (const m of payload.matches) {
      console.log(`${m.id.padEnd(28)} [${m.category} | ${m.runtime}] ${m.title} — ${m.description}`);
    }
    if (!payload.matches.length) console.log('No matching tools found.');
    return;
  }
  if (Array.isArray(payload.tools)) {
    console.log(capped.text);
    return;
  }
  if (payload.text !== undefined) {
    process.stdout.write(String(payload.text));
    if (!String(payload.text).endsWith('\n')) process.stdout.write('\n');
  }
  if (payload.summary) console.log(payload.summary);
  if (Array.isArray(payload.files)) {
    for (const f of payload.files) {
      console.log(`Saved ${f.outputPath} (${f.bytes} bytes, ${f.mime}, sha256:${f.sha256.slice(0, 12)})`);
    }
  }
  if (payload.final) {
    console.log(JSON.stringify(payload, null, 2));
  }
}

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  if (!cmd || cmd === '--help' || cmd === '-h' || cmd === 'help') {
    printHelp();
    process.exit(0);
  }

  const { positionals, opts, files, rawOpts } = parseFlags(rest);
  if (opts.help) {
    printHelp();
    process.exit(0);
  }

  if (cmd === 'find') {
    const res = findTools({
      query: positionals.join(' '),
      category: opts.category,
      ext: opts.ext,
      limit: opts.limit
    });
    emit(res, opts.json);
    process.exit(res.ok ? 0 : 1);
  }

  if (cmd === 'info') {
    const res = describeTools({ ids: positionals });
    emit(res, opts.json || true);
    process.exit(res.ok ? 0 : 1);
  }

  if (cmd === 'run') {
    const id = positionals[0];
    if (!id) {
      console.error('Usage: vipervoid run <tool-id> [--file path] [--text str] [--opt key=val] [--out path]');
      process.exit(2);
    }
    const explicitStdin = opts.stdin || opts.text === '-';
    const text = explicitStdin
      ? await readStdinSafe(true)
      : (opts.text !== undefined ? opts.text : (positionals.slice(1).join(' ') || (!files.length ? await readStdinSafe(false) : '')));
    const res = await runTool({
      id,
      files,
      text,
      options: rawOpts,
      outputPath: opts.out || ''
    });
    emit(res, opts.json);
    process.exit(res.ok ? 0 : 1);
  }

  if (cmd === 'pipe') {
    const raw = positionals[0] && positionals[0] !== '-' ? positionals[0] : await readStdinSafe(true);
    if (!raw.trim()) {
      console.error('Usage: vipervoid pipe \'[{"id":"json-formatter","text":"..."}]\'');
      process.exit(2);
    }
    let steps;
    try {
      steps = JSON.parse(raw);
    } catch (err) {
      console.error(`Invalid pipeline JSON: ${err.message}`);
      process.exit(2);
    }
    const res = await runPipeline({ steps, outputPath: opts.out || '' });
    emit(res, opts.json || true);
    process.exit(res.ok ? 0 : 1);
  }

  if (cmd === 'mcp') {
    if (opts.http) {
      const host = opts.host || '127.0.0.1';
      const port = opts.port || 4318;
      await startHttpServer({ host, port });
      console.error(`vipervoid MCP HTTP listening on http://${host}:${port}/mcp`);
      return;
    }
    await startStdioServer();
    return;
  }

  console.error(`Unknown subcommand "${cmd}". Run "vipervoid --help".`);
  process.exit(2);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
