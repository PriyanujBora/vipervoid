import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { PDFDict, PDFDocument, PDFName, PDFRawStream } from 'pdf-lib';
import { createServer, preview } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
const production = process.argv.includes('--production');
const host = { host: '127.0.0.1', port: 0 };
const server = production
  ? await preview({ root, logLevel: 'error', preview: host })
  : await createServer({ root, logLevel: 'error', server: { ...host, hmr: false } });
if (!production) await server.listen();
const origin = 'http://127.0.0.1:' + server.httpServer.address().port;
const route = origin + '/tools/invoice-generator/';

let browser;
try {
  const executablePath = process.env.BROWSER_EXECUTABLE;
  browser = await chromium.launch(executablePath ? { executablePath } : { channel: process.env.BROWSER_CHANNEL ?? 'chrome' });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true, locale: 'en-IN', serviceWorkers: 'block' });
  const external = [], errors = [];
  await context.route('**/*', request => {
    const url = new URL(request.request().url());
    if (url.origin === origin || ['blob:', 'data:'].includes(url.protocol)) return request.continue();
    external.push(url.href);
    return request.abort();
  });
  const page = await context.newPage();
  page.setDefaultTimeout(30000);
  page.on('pageerror', problem => errors.push(problem.message));
  await page.goto(route);

  const invoice = page.frameLocator('iframe[title="Invoice Maker"]');
  await invoice.getByRole('heading', { name: 'Bills', exact: true }).waitFor({ timeout: 15000 }).catch(async error => {
    const documents = await Promise.all(page.frames().map(async frame => [frame.url(), await frame.locator('body').innerText({ timeout: 1000 }).catch(() => '')]));
    throw new Error(JSON.stringify({ errors, documents: documents.map(([url, body]) => [url, body.slice(0, 400)]) }), { cause: error });
  });
  assert.equal(await invoice.getByRole('link', { name: /sign up|sign in/i }).count(), 0);
  assert.equal(new URL(page.url()).pathname, '/tools/invoice-generator/');

  // 1. Logo intake through vipervoid -> Settings -> Save business details
  const logoBytes = await page.evaluate(async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 64; canvas.height = 64;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#3f62f3';
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(16, 16, 32, 32);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    return [...new Uint8Array(await blob.arrayBuffer())];
  });
  await page.locator('body > input[type=file]').setInputFiles({
    name: 'studio-logo.png',
    mimeType: 'image/png',
    buffer: Buffer.from(logoBytes),
  });
  await invoice.getByRole('heading', { name: 'Settings', exact: true }).waitFor();
  await invoice.locator('.logo-preview img, img[alt*="logo" i]').first().waitFor({ timeout: 10000 }).catch(() => {});
  await invoice.getByRole('textbox', { name: 'Business name' }).fill('vipervoid Fixture Studio');
  await invoice.getByRole('button', { name: 'Save changes', exact: true }).click();
  await invoice.getByText('Saved. New bills will show these details.', { exact: true }).waitFor();

  // 2. Customers workflow: create and persist a customer
  await invoice.getByRole('link', { name: 'Customers', exact: true }).click();
  await invoice.getByRole('heading', { name: 'Customers', exact: true }).waitFor();
  await invoice.getByRole('button', { name: 'Add', exact: true }).click();
  await invoice.getByLabel('Name', { exact: true }).fill('Avery Example');
  await invoice.getByLabel('WhatsApp / phone', { exact: true }).fill('+91 9876543210');
  await invoice.getByLabel('Address', { exact: true }).fill('42 Studio Lane');
  await invoice.getByRole('button', { name: 'Save', exact: true }).click();
  await invoice.getByText('Avery Example', { exact: true }).waitFor();

  // 3. Template Designer workflow: inspect starters, create custom template, rename & save
  await invoice.getByRole('link', { name: 'Templates', exact: true }).click();
  await invoice.getByRole('button', { name: 'New template', exact: true }).click();
  await invoice.getByText('Payment receipt', { exact: true }).waitFor();
  await invoice.getByText('Restaurant bill', { exact: true }).waitFor();
  await invoice.getByText('Rent invoice', { exact: true }).waitFor();
  await invoice.getByRole('radio', { name: /Invoice Items, quantity and rate/i }).click();
  await invoice.getByLabel(/Give your template a unique name/i).fill('Custom Studio Invoice');
  await invoice.getByRole('button', { name: 'Create & edit', exact: true }).click();
  await invoice.getByLabel('Template name', { exact: true }).waitFor();
  await invoice.getByLabel('Template name', { exact: true }).fill('Studio Billing Layout');
  await invoice.getByRole('button', { name: 'Save', exact: true }).click();
  await invoice.getByText('Saved', { exact: true }).waitFor();
  await invoice.getByRole('button', { name: 'Back to templates', exact: true }).click();
  await invoice.getByText('Studio Billing Layout', { exact: true }).waitFor();

  // 4. Create multi-item bill from custom template, preserve edits across shell actions, save, reload, reopen & edit
  await invoice.locator('.tile--template', { hasText: 'Studio Billing Layout' }).getByRole('link', { name: 'New bill', exact: true }).click();
  await invoice.getByLabel('Customer name', { exact: true }).fill('Avery Example');
  await invoice.getByRole('button', { name: 'Add item', exact: true }).click();
  await invoice.getByLabel('Item 1', { exact: true }).fill('Fixture design service');
  await invoice.getByRole('textbox', { name: /^(qty|quantity) 1$/i }).fill('2');
  await invoice.getByRole('textbox', { name: 'Rate 1', exact: true }).fill('150');
  await invoice.getByRole('button', { name: 'Add item', exact: true }).click();
  await invoice.getByLabel('Item 2', { exact: true }).fill('Fixture QA audit');
  await invoice.getByRole('textbox', { name: /^(qty|quantity) 2$/i }).fill('1');
  await invoice.getByRole('textbox', { name: 'Rate 2', exact: true }).fill('75');
  await invoice.getByText('375.00', { exact: false }).first().waitFor();

  // Shell favorite + theme switch must preserve unsaved bill edits
  await page.locator('[data-action="favorite"]').click();
  await page.locator('[data-nav="settings"]:visible').first().click();
  await page.locator('#theme').selectOption('dark');
  await page.locator('[data-action="close-settings"]').click();
  await invoice.locator('html[data-theme="dark"]').waitFor();
  assert.equal(await invoice.getByLabel('Item 1', { exact: true }).inputValue(), 'Fixture design service');
  assert.equal(await invoice.getByLabel('Item 2', { exact: true }).inputValue(), 'Fixture QA audit');

  await invoice.getByRole('button', { name: 'Save', exact: true }).click();
  await invoice.getByText('Saved as INV-0001. Now send it.', { exact: false }).waitFor();

  // Reload, reopen from Bills, edit quantity, re-save, reload & verify updated total
  await page.reload();
  await invoice.getByText('Avery Example', { exact: true }).waitFor();
  await invoice.getByRole('link', { name: /Avery Example/ }).first().click();
  await invoice.getByText('375.00', { exact: false }).first().waitFor();
  await invoice.getByRole('link', { name: 'Edit', exact: true }).click();
  await invoice.getByRole('textbox', { name: /^(qty|quantity) 1$/i }).fill('3');
  await invoice.getByText('525.00', { exact: false }).first().waitFor();
  await invoice.getByRole('button', { name: 'Save', exact: true }).click();
  await invoice.getByText('Saved as INV-0001. Now send it.', { exact: false }).waitFor();

  await page.reload();
  await invoice.getByRole('link', { name: /Avery Example/ }).first().click();
  await invoice.getByText('525.00', { exact: false }).first().waitFor();
  await invoice.getByText('Studio Billing Layout', { exact: true }).waitFor();

  // 5. Print workflow verification
  const childFrame = page.frames().find(f => f.url().includes('/integrations/invoice/'));
  assert.ok(childFrame, 'Expected Invoice Maker child frame');
  await childFrame.evaluate(() => {
    window.__printLog = [];
    window.print = () => {
      const style = document.getElementById('invoice-print-size');
      const paper = document.querySelector('.print-area .paper');
      window.__printLog.push({
        hasStyle: Boolean(style),
        cssText: style?.textContent || '',
        hasPaper: Boolean(paper),
      });
      window.dispatchEvent(new Event('afterprint'));
    };
  });
  await invoice.getByRole('button', { name: 'Print', exact: true }).click();
  const printState = await childFrame.evaluate(() => ({
    log: window.__printLog,
    styleCleaned: !document.getElementById('invoice-print-size'),
  }));
  assert.equal(printState.log.length, 1, 'Expected window.print to be invoked once.');
  assert.equal(printState.log[0].hasStyle, true);
  assert.match(printState.log[0].cssText, /@page\s*\{\s*size:\s*\d+(?:\.\d+)?pt\s+\d+(?:\.\d+)?pt/);
  assert.equal(printState.log[0].hasPaper, true);
  assert.equal(printState.styleCleaned, true);

  // 6. PDF export & independent raster/structure inspection (while app is in dark mode!)
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    invoice.getByRole('button', { name: 'Download PDF', exact: true }).click(),
  ]);
  assert.match(download.suggestedFilename(), /^INV-0001 Avery Example\.pdf$/);
  const stream = await download.createReadStream();
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  const bytes = Buffer.concat(chunks);
  assert.equal(bytes.subarray(0, 5).toString(), '%PDF-');
  const pdf = await PDFDocument.load(bytes);
  assert.equal(pdf.getTitle(), 'INV-0001');
  assert.equal(pdf.getPageCount(), 1);
  const sheet = pdf.getPage(0);
  assert(Math.abs(sheet.getWidth() - 595) < 2 && Math.abs(sheet.getHeight() - 842) < 2, 'Expected an A4 portrait invoice.');
  const objects = sheet.node.Resources().lookup(PDFName.of('XObject'), PDFDict);
  const images = objects.entries().map(([, ref]) => pdf.context.lookup(ref)).filter(object =>
    object instanceof PDFRawStream && object.dict.get(PDFName.of('Subtype'))?.toString() === '/Image');
  assert.equal(images.length, 1);
  const ink = await page.evaluate(async jpeg => {
    const bitmap = await createImageBitmap(new Blob([new Uint8Array(jpeg)], { type: 'image/jpeg' }));
    try {
      const canvas = document.createElement('canvas'); canvas.width = 595; canvas.height = 842;
      const ctx = canvas.getContext('2d'); ctx.drawImage(bitmap, 0, 0, 595, 842);
      const inspect = (x, y, width, height) => [...ctx.getImageData(x, y, width, height).data].filter((channel, i) => i % 4 === 0 && channel < 160).length;
      return { header: inspect(0, 0, 595, 150), items: inspect(0, 150, 595, 420), background: [...ctx.getImageData(1, 1, 1, 1).data] };
    } finally { bitmap.close(); }
  }, [...images[0].getContents()]);
  assert(ink.header > 100 && ink.items > 100, 'Saved PDF needs visible header and line-item ink.');
  assert(ink.background.slice(0, 3).every(component => component > 240), 'Expected a white template background even in dark mode.');
  const parentDownload = page.locator('#result a[download]');
  await parentDownload.waitFor();
  const shellBytes = await parentDownload.evaluate(async link => [...new Uint8Array(await (await fetch(link.href)).arrayBuffer())]);
  assert.deepEqual(Buffer.from(shellBytes), bytes);

  // 7. Mobile viewport (390x844) layout & overflow check
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(route);
  await invoice.getByRole('heading', { name: 'Bills', exact: true }).waitFor();
  const mobileMetrics = await page.evaluate(() => ({
    outerOverflow: document.documentElement.scrollWidth > window.innerWidth,
    backHeight: document.querySelector('.workspace-heading .back-link')?.getBoundingClientRect().height || 0,
    favHeight: document.querySelector('[data-action="favorite"]')?.getBoundingClientRect().height || 0,
  }));
  const childFrameMobile = page.frames().find(f => f.url().includes('/integrations/invoice/'));
  const innerOverflow = await childFrameMobile.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  assert.equal(mobileMetrics.outerOverflow, false, 'Expected no outer horizontal overflow at 390px.');
  assert.equal(innerOverflow, false, 'Expected no inner horizontal overflow at 390px.');
  assert.ok(mobileMetrics.backHeight >= 44 && mobileMetrics.favHeight >= 44, 'Expected >=44px touch targets.');
  if (process.env.FINAL_VISUAL) {
    await mkdir(new URL('../.audit/final-visual/', import.meta.url), { recursive: true });
    await page.screenshot({ path: fileURLToPath(new URL('../.audit/final-visual/invoice-bills-dark-390.png', import.meta.url)) });
  }

  // 8. Clear all local data removes bills, customers, custom templates & settings
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.locator('[data-nav="settings"]:visible').first().click();
  page.once('dialog', dialog => dialog.accept());
  await page.locator('[data-action="clear-local"]').click();
  await invoice.getByRole('heading', { name: 'Bills', exact: true }).waitFor();
  await page.reload();
  await invoice.getByRole('link', { name: 'New bill', exact: true }).first().waitFor();
  assert.equal(await invoice.getByText('Avery Example', { exact: true }).count(), 0);
  await invoice.getByRole('link', { name: 'Customers', exact: true }).click();
  assert.equal(await invoice.getByText('Avery Example', { exact: true }).count(), 0);
  await invoice.getByRole('link', { name: 'Templates', exact: true }).click();
  assert.equal(await invoice.getByText('Studio Billing Layout', { exact: true }).count(), 0);
  await invoice.getByRole('link', { name: /sign up|sign in/i }).count().then(count => assert.equal(count, 0));

  assert.deepEqual(external, [], 'Unexpected off-origin request.');
  assert.deepEqual(errors, [], 'Uncaught browser error.');
  console.log('The PDF heading, page size, decoded raster ink, native download, print, edit, customers, custom templates, mobile layout, and local data clear passed.');
} finally {
  await browser?.close();
  if (production) await new Promise(resolve => server.httpServer.close(resolve));
  else await server.close();
}
