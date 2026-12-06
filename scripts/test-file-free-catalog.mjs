import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { families } from './file-free-fixtures.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const server = await createServer({ root, logLevel: 'error', server: { host: '127.0.0.1', port: 0, hmr: false } });
await server.listen();
const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
const executablePath = process.env.BROWSER_EXECUTABLE;
let browser;

try {
  browser = await chromium.launch(executablePath ? { executablePath } : { channel: process.env.BROWSER_CHANNEL ?? 'chrome' });
  const context = await browser.newContext({ locale: 'en-US', timezoneId: 'UTC', serviceWorkers: 'block' });
  const external = [];
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin === origin || url.protocol === 'blob:' || url.protocol === 'data:') return route.continue();
    external.push(url.href);
    return route.abort();
  });
  const page = await context.newPage();
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto(origin);

  const report = await page.evaluate(async families => {
    const { tools } = await import('/src/registry.js');
    const byId = new Map(tools.map(tool => [tool.id, tool]));
    const tested = new Set();
    const checks = [];
    const match = (text, pattern) => new RegExp(pattern, 'iu').test(text);
    const check = (condition, message) => { if (!condition) throw new Error(message); };

    async function verify(result, expected) {
      check(result && typeof result === 'object', 'Expected a result object.');
      if (typeof expected === 'string') {
        check(result.text === expected, `Text ${JSON.stringify(result.text)} did not equal ${JSON.stringify(expected)}.`);
        return;
      }
      if (expected.pattern) check(match(result.text ?? '', expected.pattern), `Text ${JSON.stringify(result.text?.slice(0, 220))} did not match ${expected.pattern}.`);
      if (expected.properties) {
        const actual = JSON.parse(result.text);
        for (const [key, value] of Object.entries(expected.properties)) check(Object.is(actual[key], value), `Unexpected ${key}: ${JSON.stringify(actual[key])}.`);
      }
      if (expected.blobType) {
        check(result.blob instanceof Blob && result.blob.size > 0, 'Expected a non-empty Blob.');
        check(result.blob.type.split(';')[0] === expected.blobType, `MIME type was ${result.blob.type || '(empty)'}.`);
        check(typeof result.filename === 'string' && /\.[a-z0-9]+$/i.test(result.filename), 'Expected a filename with an extension.');
        if (expected.artifact) check(match(await result.blob.text(), expected.artifact), `Artifact did not match ${expected.artifact}.`);
        if (expected.dimensions) {
          if (expected.blobType === 'image/png') {
            const signature = new Uint8Array(await result.blob.slice(0, 8).arrayBuffer());
            check([137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => signature[index] === byte), 'Missing PNG signature.');
          }
          const bitmap = await createImageBitmap(result.blob);
          try {
            check(bitmap.width === expected.dimensions[0] && bitmap.height === expected.dimensions[1], `Image size ${bitmap.width}×${bitmap.height} was unexpected.`);
          } finally {
            bitmap.close();
          }
        }
      }
    }

    for (const [family, fixtures] of Object.entries(families)) {
      for (const { id, text = '', values = {}, expected, variant } of fixtures) {
        const tool = byId.get(id);
        const row = { family, id, variant: variant || (expected?.error ? 'reject' : 'valid') };
        tested.add(id);
        try {
          check(typeof tool?.run === 'function', 'No registered processor for fixture.');
          check(!tool.accept?.length || ['text', 'both'].includes(tool.input) || tool.filesOptional, 'This route requires a file.');
          let timer;
          let output;
          let rejected = false;
          try {
            output = await Promise.race([
              tool.run({ files: [], text, values }),
              new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Fixture timed out after 8 seconds.')), 8000); }),
            ]);
          } catch (error) {
            if (!expected?.error || !match(error.message, expected.error)) throw error;
            rejected = true;
          } finally {
            clearTimeout(timer);
          }
          if (expected?.error) check(rejected, 'Expected rejection.');
          else await verify(output, expected);
          checks.push({ ...row, status: 'passed' });
        } catch (error) {
          checks.push({ ...row, status: 'failed', message: error.message });
        }
      }
    }

    function skipReason(tool) {
      if (/camera|microphone|screen-recorder|webcam|voice-recorder|speech-to|text-to-speech|network-speed|gps|geolocation|display-size|system-info/.test(tool.id)) return 'Hardware, OS capability, permission or external context';
      if (tool.category === 'Security' || tool.categories?.includes('Security')) return 'Security and credential workflows have separate checks';
      if (tool.accept?.length && !['text', 'both'].includes(tool.input) && !tool.filesOptional) return 'Requires a file fixture';
      if (/clock|countdown|timer|random|shuffle|current-time|relative-time/.test(tool.id)) return 'Live, time-dependent or random behavior';
      if (tool.mount) return 'Interactive editor or no stable standalone fixture selected';
      return 'No assertion fixture selected in this smoke suite';
    }

    return {
      registered: tools.length,
      tested: tested.size,
      checks,
      skipped: tools.filter(tool => !tested.has(tool.id)).map(tool => ({ id: tool.id, reason: skipReason(tool) })),
    };
  }, families);

  const skipped = Object.groupBy(report.skipped, row => row.reason);
  const checks = Object.groupBy(report.checks, row => row.family);
  const failed = report.checks.filter(row => row.status === 'failed');
  for (const [family, rows] of Object.entries(checks)) console.log(`${family}: ${rows.filter(row => row.status === 'passed').length}/${rows.length} assertions passed`);
  for (const [reason, rows] of Object.entries(skipped)) console.log(`Skipped (${rows.length}): ${reason}`);
  for (const row of failed) console.error(`${row.id} (${row.variant}): ${row.message}`);
  console.log(`${report.tested}/${report.registered} routes checked; ${report.checks.length - failed.length} passed, ${failed.length} failed, ${report.skipped.length} routes skipped.`);
  await mkdir('.audit', { recursive: true });
  await writeFile(process.env.SMOKE_REPORT ?? '.audit/file-free-smoke.json', JSON.stringify({ ...report, external, pageErrors }, null, 2) + '\n');
  assert.deepEqual(external, [], 'Unexpected external requests');
  assert.deepEqual(pageErrors, [], 'Uncaught browser errors');
  assert.equal(failed.length, 0);
} finally {
  await browser?.close();
  await server.close();
}
