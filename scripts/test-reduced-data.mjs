import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

let failingPath;
const server = await preview({
  preview: { host: '127.0.0.1', port: 0 }, build: { outDir: process.env.OUT_DIR ?? 'dist' }, logLevel: 'error',
  plugins: [{ name: 'interrupt-offline-test', configurePreviewServer(server) {
    server.middlewares.use((request, response, next) => {
      if (request.url !== failingPath) return next();
      failingPath = undefined;
      response.writeHead(503).end();
    });
  } }],
});
const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
const executablePath = process.env.BROWSER_EXECUTABLE;
let browser;
try {
  browser = await chromium.launch(executablePath ? { executablePath } : { channel: process.env.BROWSER_CHANNEL ?? 'chrome' });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await context.addInitScript(() => Object.defineProperty(navigator, 'connection', { configurable: true, value: { saveData: true } }));
  const page = await context.newPage();
  const errors = [];
  const requests = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => requests.push(new URL(request.url()).pathname));
  await page.goto(origin);
  await page.getByRole('heading', { name: 'Drop your files here' }).waitFor();
  assert.equal(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length), 0);
  assert.ok(!requests.some(path => path.endsWith('/offline-assets.json') || path.endsWith('.wasm')));
  await page.goto(`${origin}/?view=settings`);
  const status = page.locator('.offline-device').getByRole('status');
  await page.getByText(/Data saving is enabled · .+ remaining/).waitFor();
  assert.equal(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length), 0);
  const assetSize = await status.textContent();
  const manifest = await page.evaluate(async () => (await fetch('/offline-assets.json')).json());
  const largeAsset = manifest.assets.find(([path]) => path.endsWith('.wasm'))?.[0];
  assert.ok(largeAsset, 'Expected a WASM fixture to test a resumable interrupted download.');
  failingPath = new URL(largeAsset, `${origin}/`).pathname;
  await page.getByRole('button', { name: 'Download offline tools' }).click();
  await page.getByText(/Offline download paused/).waitFor({ timeout: 40000 });
  const partlyCached = await page.evaluate(async id => (await (await caches.open(id)).keys()).length, manifest.id);
  assert.ok(partlyCached > 0 && partlyCached < manifest.assets.length);
  assert.equal(await page.evaluate(() => Boolean(navigator.serviceWorker.controller)), false);
  await page.getByRole('button', { name: 'Retry offline download' }).click();
  await page.getByText('Offline cache is active.', { exact: true }).waitFor({ timeout: 40000 });
  assert.ok(await page.evaluate(() => navigator.serviceWorker.controller));
  await context.setOffline(true);
  await page.goto(`${origin}/?tool=json-formatter&preset=sample-json`);
  await page.getByLabel('JSON input', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Beautify', exact: true }).click();
  assert.equal(JSON.parse(await page.locator('.studio-preview pre').textContent()).team, 'Workshop');
  await page.goto(`${origin}/?view=settings`);
  await page.getByText('Offline cache is active.', { exact: true }).waitFor();
  assert.deepEqual(errors, []);
  console.log(`${assetSize}. Interrupted download resumed. Cached Settings and lazy JSON editor passed offline.`);
} finally {
  await browser?.close();
  await new Promise(resolve => server.httpServer.close(resolve));
}
