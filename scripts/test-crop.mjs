import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { createServer, preview } from 'vite';

const root = fileURLToPath(new URL('../', import.meta.url));
const production = process.argv.includes('--production');
const host = '127.0.0.1';
const server = production
  ? await preview({ root, logLevel: 'error', preview: { host, port: 0 }, build: { outDir: process.env.OUT_DIR ?? 'dist' } })
  : await createServer({ root, logLevel: 'error', server: { host, port: 0, hmr: false } });
if (!production) await server.listen();
const origin = `http://${host}:${server.httpServer.address().port}`;
const executablePath = process.env.BROWSER_EXECUTABLE;
let browser;

try {
  browser = await chromium.launch(executablePath ? { executablePath } : { channel: process.env.BROWSER_CHANNEL ?? 'chrome' });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  await context.addInitScript(() => Object.defineProperty(navigator, 'connection', { configurable: true, value: { saveData: true } }));
  const external = [];
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin === origin || ['blob:', 'data:'].includes(url.protocol)) return route.continue();
    external.push(url.href);
    return route.abort();
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(origin);
  const png = await page.evaluate(async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 160;
    canvas.height = 120;
    const ctx = canvas.getContext('2d');
    for (const [x, y, color] of [[0, 0, '#d82325'], [80, 0, '#20d035'], [0, 60, '#2333db'], [80, 60, '#e5d523']]) {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, 80, 60);
    }
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    return Array.from(new Uint8Array(await blob.arrayBuffer()));
  });
  const video = execFileSync(process.env.FFMPEG_PATH || 'ffmpeg', [
    '-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=black:s=160x120:r=20:d=1',
    '-vf', 'drawbox=x=0:y=0:w=80:h=60:c=0xd82325:t=fill,drawbox=x=80:y=0:w=80:h=60:c=0x20d035:t=fill,drawbox=x=0:y=60:w=80:h=60:c=0x2333db:t=fill,drawbox=x=80:y=60:w=80:h=60:c=0xe5d523:t=fill',
    '-c:v', 'libvpx', '-pix_fmt', 'yuv420p', '-f', 'webm', 'pipe:1',
  ]);

  const stage = page.locator('.crop-stage');
  const numeric = key => page.locator(`[name="crop-${key}"]`);
  const button = name => page.getByRole('button', { name, exact: true });
  const rect = async () => Object.fromEntries(await Promise.all(['left', 'top', 'width', 'height'].map(async key => [key, Number(await numeric(key).inputValue())])));
  const setNumber = async (key, value) => { await numeric(key).fill(String(value)); await numeric(key).press('Tab'); };
  const upload = async (id, name, mimeType, buffer) => {
    await page.goto(`${origin}/?tool=${id}`);
    await page.locator('body > input[type=file]').setInputFiles({ name, mimeType, buffer: Buffer.from(buffer) });
    await numeric('left').waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
  };

  async function drag(handle, dx, dy, touch = false, source = [160, 120]) {
    await stage.scrollIntoViewIfNeeded();
    const bounds = await stage.boundingBox();
    const box = await handle.boundingBox();
    assert.ok(bounds && box);
    const x = Math.round(box.x + box.width / 2);
    const y = Math.round(box.y + box.height / 2);
    const finalX = Math.round(x + dx / source[0] * bounds.width);
    const finalY = Math.round(y + dy / source[1] * bounds.height);
    if (touch) {
      const session = await context.newCDPSession(page);
      try {
        await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
        await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: finalX, y: finalY }] });
        await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      } finally {
        await session.detach();
      }
    } else {
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(finalX, finalY, { steps: 4 });
      await page.mouse.up();
    }
  }

  async function reopen(kind) {
    const link = page.getByRole('link', { name: 'Download', exact: true });
    await link.waitFor({ timeout: 30000 });
    return link.evaluate(async (link, kind) => {
      const blob = await (await fetch(link.href)).blob();
      const node = kind === 'video' ? document.createElement('video') : document.createElement('img');
      const url = URL.createObjectURL(blob);
      try {
        if (kind === 'video') {
          node.muted = true;
          node.preload = 'auto';
          await new Promise((resolve, reject) => {
            node.onloadeddata = resolve;
            node.onerror = () => reject(new Error('Could not reopen exported video.'));
            node.src = url;
          });
        } else {
          node.src = url;
          await node.decode();
        }
        const width = node.videoWidth ?? node.naturalWidth;
        const height = node.videoHeight ?? node.naturalHeight;
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(node, 0, 0);
        return { width, height, type: blob.type, duration: node.duration, pixel: Array.from(ctx.getImageData(Math.floor(width / 2), Math.floor(height / 2), 1, 1).data) };
      } finally {
        URL.revokeObjectURL(url);
      }
    }, kind);
  }

  async function verifyVideoCrop(fallback) {
    if (fallback) await page.addInitScript(() => Object.defineProperty(window, 'VideoEncoder', { configurable: true, value: undefined }));
    await upload('video-crop', 'colors.webm', 'video/webm', video);
    const defaultSelection = await rect();
    assert.deepEqual(defaultSelection, { left: 20, top: 0, width: 120, height: 120 });
    const positionX = page.locator('[name="positionX"]');
    await positionX.fill('75');
    await positionX.press('Tab');
    assert.equal((await rect()).left, 30);
    await button('Reset crop').click();
    assert.deepEqual(await rect(), defaultSelection);
    await page.locator('[name="ratio"]').selectOption('Free');
    if (fallback) {
      await page.locator('[name="angle"]').selectOption('90');
      await page.locator('[name="flip"]').selectOption('Horizontal');
    }
    await setNumber('width', fallback ? 40 : 64);
    await setNumber('height', fallback ? 54 : 48);
    await setNumber('left', fallback ? 66 : 96);
    await setNumber('top', fallback ? 90 : 6);
    const move = button('Move crop rectangle');
    const resize = button('Resize crop from bottom right');
    if (!fallback) {
      await drag(move, -4, 8, true);
      await drag(resize, -16, -4);
      await move.focus();
      await page.keyboard.press('Shift+ArrowLeft');
      const state = await rect();
      assert.ok(Math.abs(state.left - 82) <= 1 && Math.abs(state.top - 14) <= 1, JSON.stringify(state));
      assert.ok(Math.abs(state.width - 48) <= 1 && Math.abs(state.height - 44) <= 1, JSON.stringify(state));
      const position = await page.locator('[name="positionX"]').inputValue();
      assert.ok(Math.abs(Number(position) - state.left / (160 - state.width) * 100) <= .01);
    }
    const selected = await rect();
    await page.locator('[name="container"]').selectOption('WebM');
    await page.locator('[name="mute"]').check();
    await page.locator('[name="end"]').fill('0.6');
    await button('Export video').click();
    const reopened = await reopen('video');
    assert.equal(reopened.type.split(';')[0], 'video/webm');
    assert.deepEqual([reopened.width, reopened.height], [selected.width, selected.height]);
    assert.ok(fallback ? reopened.pixel[0] > 150 && reopened.pixel[1] > 140 && reopened.pixel[2] < 100
      : reopened.pixel[0] < 90 && reopened.pixel[1] > 150 && reopened.pixel[2] < 100, JSON.stringify(reopened));
    if (!fallback) assert.ok(reopened.duration > .4 && reopened.duration < .85);
    return { defaultSelection, selected, reopened };
  }

  const webcodecs = await verifyVideoCrop(false);
  const fallback = await verifyVideoCrop(true);
  await upload('image-crop', 'colors.png', 'image/png', png);
  await setNumber('width', 68);
  await setNumber('height', 48);
  await setNumber('left', 88);
  await setNumber('top', 8);
  await drag(button('Resize crop from bottom right'), -16, -4, true);
  await button('Move crop rectangle').focus();
  await page.keyboard.press('Shift+ArrowRight');
  const selected = await rect();
  assert.ok(Math.abs(selected.left - 98) <= 1 && Math.abs(selected.width - 52) <= 1, JSON.stringify(selected));
  await button('Export image').click();
  const image = await reopen('image');
  assert.deepEqual([image.width, image.height, image.pixel], [selected.width, selected.height, [32, 208, 53, 255]]);

  await page.goto(`${origin}/?tool=photo-editor`);
  await page.locator('body > input[type=file]').setInputFiles({ name: 'colors.png', mimeType: 'image/png', buffer: Buffer.from(png) });
  await button('Crop photo').click();
  const dialog = page.getByRole('dialog', { name: 'Crop photo' });
  await numeric('left').waitFor();
  await dialog.getByRole('combobox', { name: 'Crop aspect ratio' }).selectOption('Free');
  await setNumber('width', 62);
  await setNumber('height', 45);
  await setNumber('left', 90);
  await setNumber('top', 9);
  await drag(button('Resize crop from bottom right'), -10, -5, true);
  await button('Move crop rectangle').focus();
  await page.keyboard.press('ArrowRight');
  const photoSelection = await rect();
  const serialized = Object.values(photoSelection).join(', ');
  assert.ok(Math.abs(photoSelection.width - 52) <= 1 && Math.abs(photoSelection.height - 40) <= 1, JSON.stringify(photoSelection));
  await button('Apply crop').click();
  await dialog.waitFor({ state: 'hidden' });
  const photoRect = page.getByLabel('Selection: left, top, width, height (pixels)', { exact: true });
  assert.equal(await photoRect.inputValue(), serialized);
  await button('Undo').click();
  assert.equal(await photoRect.inputValue(), '');
  await button('Redo').click();
  assert.equal(await photoRect.inputValue(), serialized);
  await button('Crop photo').click();
  await numeric('left').waitFor();
  assert.deepEqual(await rect(), photoSelection);
  await button('Reset crop').click();
  await page.keyboard.press('Control+z');
  await button('Cancel').click();
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(await photoRect.inputValue(), serialized);
  await button('Export image').click();
  const photo = await reopen('image');
  assert.deepEqual([photo.width, photo.height, photo.pixel], [photoSelection.width, photoSelection.height, [32, 208, 53, 255]]);
  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
  await mkdir('.audit', { recursive: true });
  const checks = ['image-crop', 'video-crop', 'photo-editor'].map(id => ({ id, status: 'passed' }));
  const report = { production, browser: browser.version(), viewport: [390, 844], checks, webcodecs, fallback, image: { selected, reopened: image }, photo: { selected: photoSelection, reopened: photo }, errors, external };
  await writeFile('.audit/crop-output-smoke.json', `${JSON.stringify(report, null, 2)}\n`);
  console.log('Touch, pointer and keyboard crop controls passed. Reopened WebCodecs, MediaRecorder, standalone PNG and Photo Editor PNG results match the selections.');
} finally {
  await browser?.close();
  if (production) await new Promise(resolve => server.httpServer.close(resolve));
  else await server.close();
}
