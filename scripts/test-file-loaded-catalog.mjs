import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { families } from './file-free-fixtures.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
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
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(origin);
  const { registered, results } = await page.evaluate(async () => {
    const { runFileFixtures } = await import('/scripts/file-loaded-fixtures.js');
    return runFileFixtures();
  });
  const attempted = new Set(results.map(item => item.id));
  const failed = results.filter(item => item.status === 'failed');
  const prior = new Set(Object.values(families).flat().map(item => item.id));
  const passed = [...attempted].filter(id => !failed.some(item => item.id === id));
  const combined = new Set([...prior, ...passed]);
  const remaining = registered.filter(id => !combined.has(id));
  const report = { results, attempted: attempted.size, fileLoadedPassed: passed.length, fileFreeFixtures: prior.size, combined: combined.size, remaining, external, errors };
  for (const [family, items] of Object.entries(Object.groupBy(results, item => item.family))) {
    console.log(`${family}: ${items.filter(item => item.status === 'passed').length}/${items.length} assertions passed`);
  }
  for (const item of failed) console.error(`${item.id} (${item.expected}): ${item.reason}`);
  console.log(`${passed.length}/${attempted.size} loaded routes passed; ${results.length - failed.length}/${results.length} assertions. ${combined.size}/${registered.length} distinct routes covered with the separately measured file-free suite, ${remaining.length} outside this pair of fixture suites.`);
  await mkdir('.audit', { recursive: true });
  await writeFile(process.env.SMOKE_REPORT ?? '.audit/file-loaded-smoke.json', JSON.stringify(report, null, 2) + '\n');
  assert.deepEqual(external, [], 'Unexpected external requests');
  assert.deepEqual(errors, [], 'Uncaught browser errors');
  assert.equal(failed.length, 0);
} finally {
  await browser?.close();
  await server.close();
}
