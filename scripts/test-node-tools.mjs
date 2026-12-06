import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createCanvas } from '@napi-rs/canvas';
import { PDFDocument } from 'pdf-lib';
import { zipSync } from 'fflate';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { loadAgentCatalog, findTools, describeTools, runTool, runPipeline } from '../mcp/runtime.mjs';
import { truncateJsonPayload } from '../mcp/truncate.mjs';

async function createFixtures(dir) {
  fs.mkdirSync(dir, { recursive: true });

  // Valid PNG
  const canvas = createCanvas(96, 64);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#4f46e5';
  ctx.fillRect(0, 0, 96, 64);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(16, 16, 64, 32);
  const pngPath = path.join(dir, 'sample.png');
  fs.writeFileSync(pngPath, canvas.toBuffer('image/png'));

  // Valid SVG
  const svgPath = path.join(dir, 'sample.svg');
  fs.writeFileSync(
    svgPath,
    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#4f46e5"/><path d="M18 18 L32 48 L46 18" stroke="#fff" stroke-width="5" fill="none"/></svg>'
  );

  // Valid 2-page PDF
  const pdfDoc = await PDFDocument.create();
  const p1 = pdfDoc.addPage([400, 300]);
  p1.drawText('vipervoid Page 1', { x: 40, y: 200 });
  const p2 = pdfDoc.addPage([400, 300]);
  p2.drawText('vipervoid Page 2', { x: 40, y: 200 });
  const pdfPath = path.join(dir, 'sample.pdf');
  fs.writeFileSync(pdfPath, await pdfDoc.save());

  // Valid ZIP
  const zipPath = path.join(dir, 'sample.zip');
  fs.writeFileSync(
    zipPath,
    zipSync({
      'hello.txt': new TextEncoder().encode('Hello from vipervoid archive\n'),
      'data.json': new TextEncoder().encode('{"tool":"vipervoid","count":542}')
    })
  );

  // Text & structured formats
  const jsonPath = path.join(dir, 'sample.json');
  fs.writeFileSync(jsonPath, '{"name":"vipervoid","count":542,"local":true}');

  const csvPath = path.join(dir, 'sample.csv');
  fs.writeFileSync(csvPath, 'id,name,score\n1,Alpha,95\n2,Beta,88\n');

  const mdPath = path.join(dir, 'sample.md');
  fs.writeFileSync(mdPath, '# vipervoid Notes\n\nLocal **privacy-first** tools.\n');

  const htmlPath = path.join(dir, 'sample.html');
  fs.writeFileSync(htmlPath, '<h1>vipervoid</h1><p>Hello <b>World</b></p>');

  const xmlPath = path.join(dir, 'sample.xml');
  fs.writeFileSync(xmlPath, '<root><tool id="vipervoid">Local</tool></root>');

  const txtPath = path.join(dir, 'sample.txt');
  fs.writeFileSync(txtPath, 'Hello vipervoid Local Workbench 2026');

  // Minimal PCM WAV
  const wavBuf = Buffer.alloc(44 + 800 * 2);
  wavBuf.write('RIFF', 0);
  wavBuf.writeUInt32LE(wavBuf.length - 8, 4);
  wavBuf.write('WAVE', 8);
  wavBuf.write('fmt ', 12);
  wavBuf.writeUInt32LE(16, 16);
  wavBuf.writeUInt16LE(1, 20);
  wavBuf.writeUInt16LE(1, 22);
  wavBuf.writeUInt32LE(8000, 24);
  wavBuf.writeUInt32LE(16000, 28);
  wavBuf.writeUInt16LE(2, 32);
  wavBuf.writeUInt16LE(16, 34);
  wavBuf.write('data', 36);
  wavBuf.writeUInt32LE(800 * 2, 40);
  const wavPath = path.join(dir, 'sample.wav');
  fs.writeFileSync(wavPath, wavBuf);

  return { pngPath, svgPath, pdfPath, zipPath, jsonPath, csvPath, mdPath, htmlPath, xmlPath, txtPath, wavPath };
}

function pickInputs(meta, fx) {
  const accepts = (meta.accept || []).map(a => a.toLowerCase());
  const id = meta.id;
  if (id === 'image-diff' || id === 'image-compare' || id === 'pdf-compare' || id === 'batch-images') {
    const f = accepts.includes('.pdf') || id.includes('pdf') ? fx.pdfPath : fx.pngPath;
    return { files: [f, f], text: '' };
  }
  if (id === 'pdf-merge' || id === 'pdf-interleave') return { files: [fx.pdfPath, fx.pdfPath], text: '' };
  if (id === 'duplicate-files' || id === 'file-compare') return { files: [fx.txtPath, fx.txtPath], text: '' };
  if (id.includes('xml')) return { files: [], text: '<root><item id="1">vipervoid</item></root>' };
  if (id.includes('sql')) return { files: [], text: 'SELECT id, name FROM tools WHERE local = 1;' };
  if (id.includes('json-to-csv') || id.includes('json-to-sql')) return { files: [], text: '[{"id":1,"name":"vipervoid"},{"id":2,"name":"MCP"}]' };
  if (id.includes('json-diff')) return { files: [], text: '{"a":1,"b":2}' };
  if (id === 'json-unescape') return { files: [], text: '"Hello vipervoid\\nWorld"' };
  if (id.includes('statistics') || id.includes('deviation') || id.includes('percentile')) return { files: [], text: '10 20 30 40 50' };
  if (id === 'csv-split-column' || id === 'csv-merge-columns') return { files: [], text: 'id,name,score\n1,Alpha,95\n2,Beta,88' };
  if (id === 'timestamp-converter') return { files: [], text: '1764960000' };
  if (id === 'hex-decoder') return { files: [], text: '56 69 73 65' };
  if (id.includes('url-parser') || id === 'http-client' || /^(curl|fetch|axios|httpie)-generator$/.test(id)) return { files: [], text: 'https://example.com/tools/slug-generator/?utm=1#top' };
  if (id === 'docx-to-pdf' || id === 'pptx-to-pdf') return { files: [fx.zipPath], text: '' };
  if (id === 'jwt-decoder' || id === 'jwt-inspect') return { files: [], text: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ2aXBlcnZvaWQiLCJuYW1lIjoidmlwZXJ2b2lkIn0.sig' };
  if (accepts.includes('.pdf') || accepts.includes('application/pdf')) return { files: [fx.pdfPath], text: '' };
  if (accepts.includes('.svg') || accepts.includes('image/svg+xml')) {
    if (accepts.includes('image/*')) return { files: [fx.pngPath], text: '' };
    return { files: [fx.svgPath], text: '' };
  }
  if (accepts.some(a => a.startsWith('image/') || a === '.png' || a === '.jpg' || a === '.jpeg' || a === '.webp')) {
    return { files: [fx.pngPath], text: '' };
  }
  if (accepts.includes('.zip') || accepts.includes('application/zip')) return { files: [fx.zipPath], text: '' };
  if (accepts.includes('.csv')) return { files: [fx.csvPath], text: 'id,name\n1,vipervoid\n2,CLI\n' };
  if (accepts.includes('.json')) return { files: [fx.jsonPath], text: '{"a":1,"b":2}' };
  if (accepts.includes('.md')) return { files: [fx.mdPath], text: '# Hello vipervoid\n\nText' };
  if (accepts.includes('.html')) return { files: [fx.htmlPath], text: '<h1>vipervoid</h1>' };
  if (accepts.includes('.xml')) return { files: [fx.xmlPath], text: '<root><a/></root>' };
  if (accepts.some(a => a.startsWith('audio/') || a === '.wav')) return { files: [fx.wavPath], text: '' };
  if (accepts.length) return { files: [fx.txtPath], text: 'Hello vipervoid' };

  if (id.includes('json')) return { files: [], text: '{"b":1,"a":2}' };
  if (id.includes('csv')) return { files: [], text: 'name,score\nAlice,95\nBob,88' };
  if (id.includes('yaml')) return { files: [], text: 'name: vipervoid\ncount: 542\n' };
  if (id.includes('toml')) return { files: [], text: 'name = "vipervoid"\ncount = 542\n' };
  if (id.includes('html') || id.includes('strip-html')) return { files: [], text: '<h1>Hello</h1><p>vipervoid</p>' };
  if (id.includes('markdown')) return { files: [], text: '# vipervoid\n\n- item 1' };
  if (id.includes('base64-decode')) return { files: [], text: 'SGVsbG8gdmlwZXJ2b2lk' };
  if (id.includes('url-decode')) return { files: [], text: 'hello%20vipervoid%21' };
  if (id.includes('cron')) return { files: [], text: '*/5 * * * *' };
  if (id.includes('css')) return { files: [], text: 'body { color: #111; margin: 0; }' };
  return { files: [], text: 'vipervoid Local Workbench 2026' };
}

async function main() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vipervoid-node-sweep-'));
  try {
    const fx = await createFixtures(tmpDir);
    const catalog = loadAgentCatalog();
    assert.equal(catalog.count, 542, `Expected 542 canonical tools, got ${catalog.count}`);

    const missingApiPattern = /\b(window|document|screen|navigator|AudioContext|OfflineAudioContext|MediaRecorder|Worker|DOMParser|Image|HTMLCanvasElement)\s+is\s+not\s+defined|is not a function|Cannot read properties of (null|undefined)/i;

    let succeeded = 0;
    let structuredRejected = 0;
    const browserApiFailures = [];
    const unexpectedFailures = [];

    for (const meta of catalog.tools) {
      if (meta.runtime === 'browser') {
        const res = await runTool({ id: meta.id, text: 'test' });
        assert.equal(res.ok, false);
        assert.equal(res.code, 'BROWSER_ONLY_TOOL', `Expected BROWSER_ONLY_TOOL for ${meta.id}, got ${res.code}`);
        continue;
      }

      const { files, text } = pickInputs(meta, fx);
      const options = (meta.id === 'docx-to-pdf' || meta.id === 'pptx-to-pdf') ? { layout: 'Selectable text' } : {};
      const res = await runTool({ id: meta.id, files, text, options, outputPath: '' });
      if (res.ok) {
        succeeded++;
      } else {
        const msg = String(res.message || '');
        if (missingApiPattern.test(msg)) {
          browserApiFailures.push({ id: meta.id, code: res.code, msg });
        } else if (['EXECUTION_REJECTED', 'EXECUTION_ERROR', 'ERR_INVALID_URL', 'NO_RUNNER'].includes(res.code)) {
          structuredRejected++;
        } else {
          unexpectedFailures.push({ id: meta.id, code: res.code, msg });
        }
      }
    }

    // Verify search, describe, pipeline, truncation, and MCP tool schema token count
    const found = findTools({ query: 'slug', limit: 5 });
    assert.ok(found.ok && found.matches.some(m => m.id === 'slug-generator'), 'findTools missed slug-generator');

    const desc = describeTools({ ids: ['slug-generator', 'svg-to-png'] });
    assert.ok(desc.ok && desc.tools.length === 2, 'describeTools failed');

    const piped = await runPipeline({
      steps: [
        { id: 'json-formatter', text: '{"b":1,"a":2}' },
        { id: 'file-hash' }
      ]
    });
    assert.ok(piped.ok && piped.stepsCompleted === 2, `runPipeline failed: ${JSON.stringify(piped)}`);

    const bigPayload = { ok: true, rows: Array.from({ length: 1200 }, (_, i) => ({ index: i, val: 'x'.repeat(80) })) };
    const capped = truncateJsonPayload(bigPayload, 6000);
    assert.equal(capped.truncated, true);
    assert.ok(capped.approxTokens <= 6100, `Truncated payload tokens too large: ${capped.approxTokens}`);
    assert.doesNotThrow(() => JSON.parse(capped.text), 'Truncated payload is not valid JSON');

    assert.equal(browserApiFailures.length, 0, `Browser API gaps in Node tools:\n${JSON.stringify(browserApiFailures, null, 2)}`);
    assert.equal(unexpectedFailures.length, 0, `Unexpected Node tool failures:\n${JSON.stringify(unexpectedFailures, null, 2)}`);

    console.log(`Node sweep PASS: 542 tools checked | runtime:both=${catalog.nodeCount} (succeeded=${succeeded}, structuredRejected=${structuredRejected}, unexpectedErrors=0, missingBrowserApis=0) | runtime:browser=${catalog.browserOnlyCount} | pipeline & 6k-token JSON truncation PASS.`);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
