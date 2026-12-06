import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
const destination = process.env.REMAINING_SMOKE_REPORT ?? resolve(root, '.audit/remaining-output-smoke.json');
const server = await createServer({ root, logLevel: 'error', server: { host: '127.0.0.1', port: 0, hmr: false } });
await server.listen();
const origin = 'http://127.0.0.1:' + server.httpServer.address().port;
let browser;
try {
  const executablePath = process.env.BROWSER_EXECUTABLE;
  browser = await chromium.launch(executablePath ? { executablePath } : { channel: process.env.BROWSER_CHANNEL ?? 'chrome' });
  const context = await browser.newContext({ locale: 'en-US', timezoneId: 'UTC', serviceWorkers: 'block' });
  const external = [], errors = [];
  await context.route('**/*', route => {
    const target = new URL(route.request().url());
    if (target.origin === origin || ['blob:', 'data:'].includes(target.protocol)) return route.continue();
    external.push(target.href);
    return route.abort();
  });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(origin);
  const checks = await page.evaluate(async () => {
    const { tools } = await import('/src/registry.js');
    const processors = new Map(tools.map(tool => [tool.id, tool]));
    const require = (condition, message) => { if (!condition) throw new Error(message); };
    const same = (actual, expected) => require(JSON.stringify(actual) === JSON.stringify(expected),
      JSON.stringify(actual) + ' did not match ' + JSON.stringify(expected));
    const checks = [];
    async function inspect(id, evidence, verify) {
      const tool = processors.get(id);
      try {
        require(typeof tool?.run === 'function', 'Missing output processor for ' + id);
        await verify(tool);
        checks.push({ id, status: 'passed', evidence });
      } catch (error) {
        checks.push({ id, status: 'failed', evidence, message: error.message });
      }
    }
    async function readImage(result) {
      same(result.blob.type, 'image/png');
      const signature = new Uint8Array(await result.blob.slice(0, 8).arrayBuffer());
      same([...signature], [137,80,78,71,13,10,26,10]);
      const bitmap = await createImageBitmap(result.blob);
      const canvas = document.createElement('canvas');
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const ctx = canvas.getContext('2d');
      try { ctx.drawImage(bitmap, 0, 0); }
      finally { bitmap.close(); }
      return { width: canvas.width, height: canvas.height, ctx };
    }
    await inspect('font-pairing', 'Decoded PNG has the specified paper and visible ink in both text bands; changing only heading family changes only the upper band.', async tool => {
      const values = { heading: 'System serif', body: 'System mono', title: 'Fixture heading', sample: 'Fixture body text',
        size: 42, bodySize: 24, ink: '#142536', paper: '#f4f5f8' };
      const typography = await readImage(await tool.run({ values }));
      same([typography.width, typography.height], [1100, 510]);
      same([...typography.ctx.getImageData(0, 0, 1, 1).data], [244, 245, 248, 255]);
      const band = (img, y) => img.ctx.getImageData(35, y, 600, 70).data;
      const hasInk = data => data.filter((red, index) => index % 4 === 0 && red < 80 && data[index + 1] < 100).length > 100;
      const heading = band(typography, 42), body = band(typography, 130);
      require(hasInk(heading) && hasInk(body), 'Expected painted title and body text.');
      const changed = await readImage(await tool.run({ values: { ...values, heading: 'System sans' } }));
      const newHeading = band(changed, 42);
      require(heading.some((value, index) => value !== newHeading[index]), 'Changing the heading font did not alter title pixels.');
      const newBody = band(changed, 130);
      require(body.every((value, index) => value === newBody[index]), 'Changing the heading font also changed the body pixels.');
    });
    await inspect('svg-inspector', 'A local fixture distinguishes source element metadata from a sanitized XML preview and verifies physical dimensions and reference handling.', async tool => {
      const source = '<svg xmlns="http://www.w3.org/2000/svg" width="1in" height="48" viewBox="0 0 96 48">'
        + '<defs><linearGradient id="paint"><stop stop-color="#79369b"/></linearGradient></defs>'
        + '<rect width="96" height="48" fill="url(#paint)"/>'
        + '<image width="4" height="4" href="https://example.invalid/never"/>'
        + '<script type="application/json">{"fixture":true}</script></svg>';
      const file = new File([source], 'inspect.svg', { type: 'image/svg+xml' });
      const result = await tool.run({ files: [file] });
      const report = JSON.parse(result.text);
      same([report.width, report.height, report.viewBox], [96, 48, '0 0 96 48']);
      same([report.elements.svg, report.elements.rect, report.elements.script, report.elements.image], [1, 1, 1, 1]);
      same(report.activeOrExternalElements, 2);
      same(report.originalBytes, file.size);
      require(report.externalReferences.some(value => value.includes('https://example.invalid/never')), 'Source reference was not reported.');
      same(result.preview.type, 'image/svg+xml');
      const clean = new DOMParser().parseFromString(await result.preview.text(), 'image/svg+xml');
      require(!clean.querySelector('parsererror, script, [href]'), 'The preview retained active markup or a resource reference.');
      same(clean.querySelector('rect').getAttribute('fill'), 'url(#paint)');
      require(clean.getElementById('paint'), 'The preview lost its internal gradient.');
    });
    return checks;
  });
  const failed = checks.filter(check => check.status === 'failed');
  for (const failure of failed) console.error(failure.id + ': ' + failure.message);
  console.log(checks.length - failed.length + '/' + checks.length + ' additional routes passed: ' + checks.filter(check => check.status === 'passed').map(check => check.id).join(', '));
  await mkdir(resolve(root, '.audit'), { recursive: true });
  await writeFile(destination, JSON.stringify({ checks, external, errors }, null, 2) + '\n');
  assert.deepEqual(external, [], 'Unexpected outbound requests');
  assert.deepEqual(errors, [], 'Uncaught browser errors');
  assert.equal(failed.length, 0);
} finally {
  await browser?.close();
  await server.close();
}
