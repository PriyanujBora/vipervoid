import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

const root = process.cwd();
const directories = process.argv.slice(2);
assert.ok(directories.length, 'Pass one or more existing Vite build directories.');
const executablePath = process.env.BROWSER_EXECUTABLE;
const browser = await chromium.launch(executablePath ? { executablePath } : { channel: process.env.BROWSER_CHANNEL ?? 'chrome' });
const reports = [];
try {
  for (const outDir of directories) {
    const server = await preview({ root, preview: { host: '127.0.0.1', port: 0 }, build: { outDir }, logLevel: 'error' });
    const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, serviceWorkers: 'block' });
    try {
      await context.addInitScript(() => Object.defineProperty(navigator, 'connection', { configurable: true, value: { saveData: true } }));
      const page = await context.newPage();
      const requests = new Map();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('response', response => {
        const url = new URL(response.url());
        if (url.origin === origin && /\.(?:m?js|css|woff2)$/i.test(url.pathname) && response.ok()) requests.set(url.pathname, response.body());
      });
      const tally = async paths => {
        const assets = [];
        for (const path of paths) {
          const body = await requests.get(path);
          assets.push({ path, bytes: body.length, gzipBytes: gzipSync(body).length });
        }
        const js = assets.filter(asset => /\.m?js$/i.test(asset.path));
        return { jsFiles: js.length, jsBytes: js.reduce((sum, entry) => sum + entry.bytes, 0), jsGzipBytes: js.reduce((sum, entry) => sum + entry.gzipBytes, 0), assets };
      };
      await page.goto(origin, { waitUntil: 'load' });
      await page.getByRole('heading', { name: 'Drop your files here' }).waitFor();
      await page.evaluate(() => document.fonts.ready);
      const homePaths = new Set(requests.keys());
      const home = await tally(homePaths);
      await page.locator('a.tool-card[data-id="json-formatter"]').first().click();
      await page.getByLabel('JSON input', { exact: true }).waitFor();
      const jsonEditor = await tally([...requests.keys()].filter(path => !homePaths.has(path)));
      assert.deepEqual(errors, []);
      const report = { outDir, home, firstJsonEditor: jsonEditor };
      reports.push(report);
      console.log(`${outDir}: Home ${home.jsBytes} JS bytes (${home.jsGzipBytes} gzip; ${home.jsFiles} files). First JSON editor adds ${jsonEditor.jsBytes} JS bytes (${jsonEditor.jsGzipBytes} gzip; ${jsonEditor.jsFiles} files).`);
    } finally {
      await context.close();
      await new Promise(resolve => server.httpServer.close(resolve));
    }
  }
} finally {
  await browser.close();
}
if (process.env.PERFORMANCE_REPORT) await writeFile(process.env.PERFORMANCE_REPORT, JSON.stringify(reports, null, 2) + '\n');
