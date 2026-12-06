import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { createServer, preview } from 'vite';

const root = fileURLToPath(new URL('../', import.meta.url));
const catalog = JSON.parse(await readFile(new URL('../docs/catalog.json', import.meta.url), 'utf8'));
const localized = JSON.parse(await readFile(new URL('../docs/catalog-translations.json', import.meta.url), 'utf8'));
const catalogIds = catalog.map(tool => tool.id).sort();
for (const [locale, titles] of Object.entries(localized)) {
  assert.deepEqual(Object.keys(titles).sort(), catalogIds, `${locale} title coverage`);
}
const production = process.argv.includes('--production');
const server = production
  ? await preview({ root, logLevel: 'error', preview: { host: '127.0.0.1', port: 0 }, build: { outDir: process.env.OUT_DIR ?? 'dist' } })
  : await createServer({ root, logLevel: 'error', server: { host: '127.0.0.1', port: 0, hmr: false } });
if (!production) await server.listen();
const origin = `http://127.0.0.1:${server.httpServer.address().port}`;
const executablePath = process.env.BROWSER_EXECUTABLE;
const channel = process.env.BROWSER_CHANNEL ?? 'chrome';
let browser;

try {
  browser = await chromium.launch(executablePath ? { executablePath } : { channel });
  const queue = [...catalog];
  const errors = [];
  let visited = 0;
  const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1024, height: 800 } });
  await context.addInitScript(() => Object.defineProperty(navigator, 'connection', { configurable: true, value: { saveData: true } }));
  const initial = await context.newPage();
  await initial.goto(`${origin}/?view=tools`);
  await initial.getByRole('heading', { name: 'All tools', exact: true }).waitFor();
  const labels = await initial.locator('a.tool-card[data-nav=tool]').evaluateAll(cards => [...new Set(cards.map(card => card.dataset.id))].sort());
  assert.deepEqual(labels, catalogIds, 'Visible catalog must contain every inventoried ID');
  await initial.close();

  async function visit() {
    const page = await context.newPage();
    let current = '';
    page.on('pageerror', error => errors.push(`${current || 'catalog'}: ${error.message}`));
    await page.goto(`${origin}/?view=tools`);
    for (let item; (item = queue.shift());) {
      current = item.id;
      try {
        await page.getByRole('searchbox').fill(item.id);
        const link = page.locator(`a.tool-card[data-nav="tool"][data-id="${item.id}"]`).first();
        const title = await link.locator('strong').textContent({ timeout: 5000 });
        await link.click({ timeout: 5000 });
        const heading = page.locator(`h1[data-tool-id="${item.id}"]`);
        assert.equal(await heading.textContent({ timeout: 5000 }), title);
        assert.equal(new URL(page.url()).pathname, '/tools/' + item.id + '/');
        await page.locator('[data-editor-loading]').waitFor({ state: 'hidden', timeout: 10000 });
        assert.equal((await page.locator('#editor-error').allTextContents()).join(''), '', `${item.id} editor initialization error`);
        await page.locator('a.back-link[href="/tools/"]').click({ timeout: 5000 });
        visited++;
        if (visited % 100 === 0) console.log(`Verified ${visited}/${catalog.length} catalog routes.`);
      } catch (error) {
        const message = `${item.id}: ${error.message.split('\n')[0]}`;
        errors.push(message);
        console.error(message);
        await page.goto(`${origin}/?view=tools`);
      }
    }
    await page.close();
  }

  await Promise.all(Array.from({ length: 3 }, visit));
  assert.deepEqual(errors, []);
  assert.equal(visited, catalog.length);
  console.log(`Clicked ${visited} distinct public catalog tools and verified each local route and heading.`);
} finally {
  await browser?.close();
  if (production) await new Promise(resolve => server.httpServer.close(resolve));
  else await server.close();
}
