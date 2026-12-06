import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { PDFDocument } from 'pdf-lib';
import { chromium } from 'playwright-core';
import { createServer, preview } from 'vite';
import localized from '../docs/catalog-translations.json' with { type: 'json' };

const root = fileURLToPath(new URL('../', import.meta.url));
const production = process.argv.includes('--production');
const hostname = '127.0.0.1';
const server = production
  ? await preview({ root, preview: { host: hostname, port: 0 }, build: { outDir: process.env.OUT_DIR ?? 'dist' } })
  : await createServer({ root, server: { host: hostname, port: 0, hmr: false } });
if (!production) await server.listen();
const origin = `http://${hostname}:${server.httpServer.address().port}`;
const upload = `sample-${Date.now()}`;
const marker = `private-${Date.now()}`;
const executablePath = process.env.BROWSER_EXECUTABLE;
const channel = process.env.BROWSER_CHANNEL ?? 'chrome';
let browser;

try {
  browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : { channel }) });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] });
  await context.addInitScript(() => {
    Object.defineProperties(navigator, {
      canShare: { value: data => data.files?.length === 1 },
      share: { value: async data => {
        window.shareProbe = { fields: Object.keys(data), name: data.files[0].name, mime: data.files[0].type };
        throw new DOMException('Canceled by the test', 'AbortError');
      } },
    });
  });
  const page = await context.newPage();
  const requests = [];
  const errors = [];
  page.on('request', request => requests.push({ url: request.url(), body: request.postData() }));
  page.on('pageerror', error => errors.push(error.message));
  const goto = query => page.goto(`${origin}/${query ?? ''}`);
  const heading = text => page.getByRole('heading', { name: text, exact: true });
  const button = text => page.getByRole('button', { name: text, exact: true });
  const clipboard = () => page.evaluate(() => navigator.clipboard.readText());
  const formatTool = () => page.getByRole('link', { name: /JSON Formatter/ }).first();
  const jsonInput = () => page.getByLabel('JSON input', { exact: true });

  await goto();
  await heading('Drop your files here').waitFor();
  await page.evaluate(() => document.fonts.ready);
  assert.ok(await page.evaluate(() => document.fonts.check('16px "Geist Variable"')));
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  }
  await button('Categories').click();
  assert.ok(await page.locator('html').evaluate(node => node.classList.contains('sidebar-collapsed')));
  await button('Categories').click();
  await page.setViewportSize({ width: 390, height: 844 });

  await goto('?tool=whitespace-visualizer');
  await page.locator('#text-input').fill('\n \t\n');
  await button('Find a tool').click();
  await page.getByRole('searchbox').fill('Whitespace Visualizer');
  await page.getByRole('link', { name: /Whitespace Visualizer/ }).first().click();
  assert.equal(await page.locator('#text-input').inputValue(), '\n \t\n');
  await button('Run tool').click();
  assert.equal(await page.locator('#result pre').textContent(), '↵\n·⇥↵\n');
  await goto();

  // A synthetic private marker travels through paste, formatter, and output.
  const originalJson = JSON.stringify({ test: marker });
  await button('Paste text').click();
  await page.locator('#text-input').fill(originalJson);
  await heading('Suggested tools').waitFor();
  await formatTool().waitFor();
  await button('Find a tool').click();
  await page.getByRole('link', { name: /Open full catalog/ }).click();
  await page.locator('#sort-order').selectOption('ascending');
  assert.ok(await page.locator('.tool-card strong').evaluateAll(cards => cards.every((card, index) => !index || cards[index - 1].textContent.localeCompare(card.textContent) <= 0)));
  await page.getByRole('searchbox').fill('json formatter');
  await page.locator('#input-filter').selectOption('none');
  assert.equal(await formatTool().count(), 0);
  await page.locator('#input-filter').selectOption('text');
  await formatTool().click();
  assert.equal(await jsonInput().inputValue(), originalJson);
  await button('Beautify').click();
  const jsonOutput = page.locator('.studio-preview pre');
  await jsonOutput.waitFor();
  assert.equal(JSON.parse(await jsonOutput.textContent()).test, marker);
  await button('Copy').click();
  assert.equal(JSON.parse(await clipboard()).test, marker);
  await button('Copy tool link').click();
  assert.equal(await clipboard(), `${origin}/tools/json-formatter/`);
  await button('Copy example link').click();
  assert.equal(await clipboard(), `${origin}/tools/json-formatter/?preset=sample-json`);
  await button('Favorite tool').click();
  await button('Open menu').click();
  await page.getByRole('link', { name: 'Favorites', exact: true }).click();
  await formatTool().waitFor();

  // Only allowlisted source IDs may load a sample or advance a recipe.
  await goto('?tool=json-formatter&preset=unlisted-example');
  assert.equal(await jsonInput().inputValue(), '');
  await goto('?tool=json-formatter&preset=sample-json');
  assert.equal(JSON.parse(await jsonInput().inputValue()).team, 'Workshop');
  const drop = await page.evaluateHandle(({ marker }) => {
    const data = new DataTransfer();
    data.items.add(new File([JSON.stringify({ file: marker })], 'formatter.json', { type: 'application/json' }));
    return data;
  }, { marker });
  await page.locator('main').dispatchEvent('drop', { dataTransfer: drop });
  await page.waitForFunction(() => document.querySelector('[aria-label="JSON input"]')?.value.includes('"file"'));
  assert.equal(JSON.parse(await jsonInput().inputValue()).file, marker);
  await drop.dispose();
  await goto('?recipe=tidy-json');
  assert.equal(await page.locator('.recipe-bar span').textContent(), 'Sort and minify JSON · Step 1 of 2');
  await page.locator('#text-input').fill(originalJson);
  await button('Copy recipe link').click();
  assert.equal(await clipboard(), `${origin}/recipes/tidy-json/`);
  await button('Run tool').click();
  await button('JSON Minifier').click();
  assert.equal(JSON.parse(await page.locator('#text-input').inputValue()).test, marker);
  await button('Run tool').click();
  await page.locator('#result').waitFor();

  await goto('?tool=csv-studio');
  await page.getByLabel('CSV input', { exact: true }).fill('item,quantity\nNotebook,2\nPencil,5');
  const editableCell = page.getByRole('textbox', { name: 'Row 1, item', exact: true });
  await editableCell.fill('Sketchbook');
  await editableCell.press('Tab');
  await button('Export').click();
  await button('Run').click();
  const csvOutput = page.locator('#result pre');
  await csvOutput.waitFor();
  assert.match(await csvOutput.textContent(), /Sketchbook,2/);

  // Private HTML previews keep useful markup while denying external resources.
  await goto('?tool=markdown-to-html');
  await page.locator('#text-input').fill(`# Preview heading\n\n![Private image](https://example.invalid/${marker}.png)`);
  await button('Run tool').click();
  const html = page.frameLocator('iframe[title="HTML result preview"]');
  await html.getByRole('heading', { name: 'Preview heading' }).waitFor();

  await goto('?view=settings');
  await page.locator('#file-retention').selectOption('copies');
  await page.locator('#language').selectOption('ar');
  await page.waitForFunction(() => document.documentElement.lang === 'ar');
  assert.equal(await page.locator('html').getAttribute('dir'), 'rtl');
  await goto();
  await heading('أسقط ملفاتك هنا').waitFor();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
  await goto('?view=tools');
  await page.getByRole('searchbox').fill(localized.ar['json-formatter']);
  const localizedFormatter = page.locator('a.tool-card[data-id="json-formatter"]').first();
  assert.equal(await localizedFormatter.locator('strong').textContent(), localized.ar['json-formatter']);
  await page.getByRole('searchbox').fill('JSON Formatter');
  await localizedFormatter.click();
  assert.equal(await page.locator('h1[data-tool-id="json-formatter"]').textContent(), localized.ar['json-formatter']);
  await goto('?view=settings');
  await page.locator('#language').selectOption('en');
  await page.waitForFunction(() => document.documentElement.lang === 'en');

  // Signature sniffing identifies PDF even with an intentionally false name and MIME.
  const fixture = await PDFDocument.create();
  fixture.addPage([300, 400]);
  const bytes = Buffer.from(await fixture.save());
  await goto('?tool=pdf-to-text');
  await page.evaluate(() => {
    const read = File.prototype.arrayBuffer;
    File.prototype.arrayBuffer = async function () {
      if (this.name === 'rapid-entry.pdf') await new Promise(resolve => { window.finishPageCount = resolve; });
      return read.call(this);
    };
  });
  await page.locator('input[type=file]').setInputFiles({ name: 'rapid-entry.pdf', mimeType: 'application/pdf', buffer: bytes });
  await page.getByText('rapid-entry.pdf', { exact: true }).waitFor();
  const password = page.getByLabel('PDF password (if required)', { exact: true });
  await password.fill(marker);
  await password.evaluate(node => { window.originalPasswordInput = node; });
  await page.waitForFunction(() => typeof window.finishPageCount === 'function');
  await page.evaluate(() => window.finishPageCount());
  await page.getByText(/PDF · .* · 1 page/).waitFor();
  assert.equal(await password.inputValue(), marker);
  assert.ok(await password.evaluate(node => window.originalPasswordInput === node));
  await goto();
  await page.locator('input[type=file]').setInputFiles([
    { name: `${upload}-a.txt`, mimeType: 'text/plain', buffer: bytes },
    { name: `${upload}-b.pdf`, mimeType: 'application/pdf', buffer: bytes },
  ]);
  await page.getByText(/PDF · .* · 1 page/).first().waitFor();
  await page.getByRole('link', { name: /Merge PDF/ }).first().click();
  await button(`Move ${upload}-b.pdf earlier`).click();
  await button('Run tool').click();
  const download = page.getByRole('link', { name: 'Download', exact: true });
  await download.waitFor();
  const resultBytes = await download.evaluate(async link => Array.from(new Uint8Array(await (await fetch(link.href)).arrayBuffer())));
  assert.equal((await PDFDocument.load(Uint8Array.from(resultBytes))).getPageCount(), 2);
  await button('Share result file').click();
  assert.deepEqual(await page.evaluate(() => window.shareProbe), { fields: ['files'], name: 'merged.pdf', mime: 'application/pdf' });
  await download.waitFor();

  await goto('?view=recent');
  await button('Reopen').first().click();
  await heading('Drop your files here').waitFor();
  assert.equal(await page.locator('.file-list strong').textContent(), `${upload}-b.pdf`);
  await goto('?view=settings');
  await page.locator('#file-retention').selectOption('metadata');
  await page.waitForFunction(() => document.querySelector('#file-retention')?.value === 'metadata' && !document.querySelector('#file-retention')?.disabled);
  await goto('?view=recent');
  await page.getByText('Name and size saved', { exact: false }).first().waitFor();
  assert.equal(await button('Reopen').count(), 0);
  await goto('?view=settings');
  await button('Clear recent files').click();
  await page.waitForFunction(() => document.querySelector('[data-action=clear-files]')?.disabled);
  await goto('?view=recent');
  await page.getByText('Files you choose will appear here.').waitFor();

  if (production) {
    await page.waitForFunction(() => navigator.serviceWorker?.controller);
    await context.setOffline(true);
    await goto('?tool=json-formatter&preset=sample-json');
    await heading('JSON Formatter').waitFor();
    await button('Beautify').click();
    await page.locator('.studio-preview pre').waitFor();
    await page.locator('.mobile-privacy, .sidebar-footer .privacy').filter({ hasText: 'Offline' }).first().waitFor({ state: 'attached' });
    await goto('?view=settings');
    await page.locator('#language').selectOption('fr');
    await heading('Paramètres').waitFor();
    await goto('?tool=json-formatter&preset=sample-json');
    await heading(localized.fr['json-formatter']).waitFor();
  }

  assert.ok(requests.every(({ url }) => url.startsWith(`${origin}/`) || url.startsWith('blob:')));
  assert.ok(requests.every(({ url, body }) => ![url, body ?? ''].some(value => value.includes(upload))));
  assert.ok(requests.every(({ url, body }) => ![url, body ?? ''].some(value => value.includes(marker))));
  assert.deepEqual(errors, []);
  console.log(`Passed vipervoid ${production ? 'production and offline' : 'development'} browser shell checks.`);
} finally {
  await browser?.close();
  if (production) await new Promise(resolve => server.httpServer.close(resolve));
  else await server.close();
}
