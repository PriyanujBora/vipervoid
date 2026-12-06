import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium, firefox, webkit } from 'playwright-core';
import { preview } from 'vite';

const output = process.env.OUT_DIR ?? 'dist';
let started;
let interrupted = 0;
const server = await preview({
  build: { outDir: output }, preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error',
  plugins: [{ name: 'delay-offline-adjacent-navigation', configurePreviewServer(server) {
    server.middlewares.use((request, response, next) => {
      const path = request.url?.match(/^\/assets\/([\w.-]+\.bcmap)$/)?.[1];
      if (!path) return next();
      readFile(resolve(output, 'assets', path)).then(body => {
        const half = Math.floor(body.length / 2);
        response.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Length': body.length });
        response.write(body.subarray(0, half));
        started?.();
        const timer = setTimeout(() => response.end(body.subarray(half)), 300);
        response.once('close', () => {
          if (!response.writableFinished) {
            clearTimeout(timer);
            interrupted++;
          }
        });
      }).catch(next);
    });
  } }],
});
const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
const engines = { webkit, firefox, chromium };
const selected = process.argv.slice(2);

try {
  for (const name of selected.length ? selected : Object.keys(engines)) {
    const browser = await engines[name].launch(name === 'chromium' ? { channel: process.env.BROWSER_CHANNEL ?? 'chrome' } : {});
    try {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
      const page = await context.newPage();
      const faults = [];
      page.on('pageerror', error => faults.push(error.message));
      interrupted = 0;
      const initialAsset = new Promise(resolve => { started = resolve; });
      await page.goto(origin);
      let timeout;
      try {
        await Promise.race([initialAsset, new Promise((_, reject) => { timeout = setTimeout(() => reject(new Error('Offline asset request did not start.')), 15000); })]);
      } finally {
        clearTimeout(timeout);
        started = undefined;
      }
      await page.goto(`${origin}/?tool=json-formatter`);
      await page.getByLabel('JSON input', { exact: true }).fill('{"transition":true}');
      await page.goto(`${origin}/?view=settings`);
      await page.getByText('Offline cache is active.', { exact: true }).waitFor({ timeout: 45000 });
      await context.setOffline(true);
      await page.goto(`${origin}/?tool=json-formatter&preset=sample-json`);
      await page.getByLabel('JSON input', { exact: true }).waitFor();
      await page.getByRole('button', { name: 'Beautify', exact: true }).click();
      assert.equal(JSON.parse(await page.locator('.studio-preview pre').textContent()).team, 'Workshop');
      assert.deepEqual(faults, [], `${name} reported navigation errors`);
      assert.equal(interrupted, 0, `${name} interrupted service worker downloads during navigation`);
      console.log(`${name}: navigated during delayed offline fetches and reopened a lazy editor offline.`);
    } finally {
      await browser.close();
    }
  }
} finally {
  await new Promise(resolve => server.httpServer.close(resolve));
}
