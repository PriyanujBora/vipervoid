import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
const vite = await createServer({ root, logLevel: 'error', server: { host: '127.0.0.1', port: 0, hmr: false } });
await vite.listen();
const origin = 'http://127.0.0.1:' + vite.httpServer.address().port;
let browser;
try {
  const executablePath = process.env.BROWSER_EXECUTABLE;
  browser = await chromium.launch(executablePath ? { executablePath } : { channel: process.env.BROWSER_CHANNEL ?? 'chrome' });
  const context = await browser.newContext({ locale: 'en-US', timezoneId: 'UTC', serviceWorkers: 'block' });
  const external = [], errors = [];
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin === origin || ['blob:', 'data:'].includes(url.protocol)) return route.continue();
    external.push(url.href);
    return route.abort();
  });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(origin + '/?tool=photo-editor');

  const { source, overlay } = await page.evaluate(() => {
    const make = (width, height, paint) => {
      const surface = document.createElement('canvas');
      surface.width = width; surface.height = height;
      paint(surface.getContext('2d'));
      return surface.toDataURL().split(',')[1];
    };
    return {
      source: make(64, 48, ctx => {
        ctx.fillStyle = '#404040'; ctx.fillRect(0, 0, 64, 48);
        ctx.fillStyle = '#a0a0a0'; ctx.fillRect(32, 0, 32, 48);
        ctx.fillStyle = '#505050'; ctx.fillRect(12, 12, 1, 1);
      }),
      overlay: make(16, 12, ctx => { ctx.fillStyle = '#cd1e3c'; ctx.fillRect(0, 0, 16, 12); }),
    };
  });
  const button = title => page.getByRole('button', { name: title, exact: true });
  const choose = async (title, name, buffer) => {
    const [picker] = await Promise.all([page.waitForEvent('filechooser'), button(title).click()]);
    await picker.setFiles({ name, mimeType: name.endsWith('.png') ? 'image/png' : 'application/zip', buffer });
  };
  await choose('Choose image', 'synthetic.png', Buffer.from(source, 'base64'));
  await page.getByText('Detail', { exact: true }).click();
  await page.getByText('Effects', { exact: true }).click();
  const slider = name => page.getByRole('slider', { name, exact: true });
  const set = (name, value) => slider(name).evaluate((input, value) => {
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }, value);
  const raw = page.locator('#result a[download]');
  async function exportLink(title) {
    const prior = await raw.count() ? await raw.getAttribute('href') : null;
    await button(title).click();
    await page.waitForFunction(prior => document.querySelector('#result a[download]')?.getAttribute('href') &&
      document.querySelector('#result a[download]').getAttribute('href') !== prior, prior);
    return raw.getAttribute('href');
  }
  async function sample(points) {
    const url = await exportLink('Export image');
    return page.evaluate(async ({ url, points }) => {
      const blob = await (await fetch(url)).blob();
      if (blob.type !== 'image/png') throw new Error('Expected PNG output.');
      const bitmap = await createImageBitmap(blob);
      try {
        if (bitmap.width !== 64 || bitmap.height !== 48) throw new Error('Unexpected output dimensions.');
        const stage = document.createElement('canvas');
        stage.width = 64; stage.height = 48;
        const ctx = stage.getContext('2d');
        ctx.drawImage(bitmap, 0, 0);
        return points.map(([x, y]) => [...ctx.getImageData(x, y, 1, 1).data]);
      } finally {
        bitmap.close();
      }
    }, { url, points });
  }
  const gray = value => [value, value, value, 255];
  const base = await sample([[12,12],[2,2],[32,24]]);
  assert.deepEqual(base, [gray(80), gray(64), gray(160)]);

  await set('Sharpness', 100);
  assert.deepEqual(await sample([[12,12],[2,2]]), [gray(144), gray(64)]);
  await button('Undo').click();
  assert.equal(await slider('Sharpness').inputValue(), '0');
  await button('Redo').click();
  assert.deepEqual(await sample([[12,12]]), [gray(144)]);

  await set('Sharpness', 0);
  await set('Blur', 25);
  const [left, right, corner] = await sample([[30,24],[33,24],[0,0]]);
  assert(left[0] > 75 && left[0] < right[0] && right[0] < 150, 'Blur should soften the known step edge.');
  assert.deepEqual(corner, gray(64), 'Opaque perimeter must stay opaque.');
  await set('Blur', 0);

  await set('Vignette', 100);
  const dark = await sample([[1,1],[32,24]]);
  assert(dark[0][0] < 15, 'Positive vignette should darken the corner.');
  assert.deepEqual(dark[1], gray(160));
  await set('Vignette', -100);
  const light = await sample([[1,1],[32,24]]);
  assert(light[0][0] > 220, 'Negative vignette should lighten the corner.');
  assert.deepEqual(light[1], gray(160));
  await set('Vignette', 0);

  await set('Grain', 100);
  const grainPoints = Array.from({ length: 36 }, (_, index) => [3 + (index % 6), 21 + Math.floor(index / 6)]);
  const textured = await sample(grainPoints);
  assert(new Set(textured.map(pixel => pixel[0])).size > 8, 'Grain should create visible tonal variation.');
  assert(textured.every(([r,g,b,a]) => r === g && g === b && r >= 24 && r <= 104 && a === 255));
  assert.deepEqual(await sample(grainPoints), textured, 'Grain should produce stable exported pixels.');
  await set('Grain', 0);

  await choose('Add image layer', 'overlay.png', Buffer.from(overlay, 'base64'));
  const layer = page.locator('.file-studio-tile').filter({ hasText: 'overlay.png' });
  await layer.getByLabel('Left (%)', { exact: true }).fill('0');
  await layer.getByLabel('Top (%)', { exact: true }).fill('0');
  await layer.getByLabel('Width (%)', { exact: true }).fill('50');
  await layer.getByLabel('Crop mask (left, top, width, height %)', { exact: true }).fill('0, 0, 50, 100');
  assert.deepEqual(await sample([[5, 5],[20, 5]]), [[205,30,60,255], gray(64)]);
  await button('Undo').click();
  assert.deepEqual(await sample([[20,5]]), [[205,30,60,255]]);
  await button('Redo').click();
  assert.deepEqual(await sample([[20,5]]), [gray(64)]);

  await set('Grain', 20);
  const expected = await sample([[5,5],[20,5],[8,19],[30,20]]);
  const projectUrl = await exportLink('Save project');
  const serialized = Buffer.from(await page.evaluate(async url => [...new Uint8Array(await (await fetch(url)).arrayBuffer())], projectUrl));
  await choose('Open project', 'test.vipervoid', serialized);
  await page.getByText('Effects', { exact: true }).click();
  assert.equal(await slider('Grain').inputValue(), '20');
  assert.equal(await layer.getByLabel('Crop mask (left, top, width, height %)', { exact: true }).inputValue(), '0, 0, 50, 100');
  assert.deepEqual(await sample([[5,5],[20,5],[8,19],[30,20]]), expected);
  assert.deepEqual(external, [], 'Unexpected outbound requests.');
  assert.deepEqual(errors, [], 'Uncaught browser errors.');
  console.log('Photo Editor exported verified Sharpness, Blur, positive/negative Vignette, deterministic Grain, and layer-mask pixels. Undo/redo and project reopening preserve them.');
} finally {
  await browser?.close();
  await vite.close();
}
