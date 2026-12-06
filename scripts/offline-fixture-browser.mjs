import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdtemp, rm, stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const workspace = fileURLToPath(new URL('..', import.meta.url));
const dist = resolve(workspace, 'dist');
const origin = 'https://vipervoid-smoke.local';
const mime = {
  '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm',
  '.otf': 'font/otf', '.ttf': 'font/ttf', '.woff2': 'font/woff2',
};

export async function offlineBrowser(test) {
  const executablePath = [
    process.env.SMOKE_BROWSER,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/chromium',
    '/usr/bin/google-chrome',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].find(path => path && existsSync(path));
  if (!existsSync(resolve(dist, 'index.html'))) throw new Error('Run npm run build before running a smoke script.');
  if (!executablePath) throw new Error('Set SMOKE_BROWSER to the path of a Chromium-based browser.');

  const profile = await mkdtemp(resolve(workspace, '.fixture-smoke-'));
  let context;
  try {
    context = await chromium.launchPersistentContext(profile, {
      executablePath, headless: true, serviceWorkers: 'block', args: ['--disable-crashpad', '--disable-gpu'],
    });
    const outgoing = [];
    await context.route('**/*', async route => {
      const request = new URL(route.request().url());
      if (request.origin !== origin) {
        outgoing.push(request.href);
        await route.abort();
        return;
      }
      const path = resolve(dist, '.' + (request.pathname === '/' ? '/index.html' : request.pathname));
      const file = path.startsWith(dist + sep) && await stat(path).catch(() => null);
      if (!file?.isFile()) {
        await route.fulfill({ status: 404 });
        return;
      }
      await route.fulfill({ path, contentType: mime[extname(path)] });
    });

    const page = context.pages()[0];
    const errors = [];
    page.setDefaultTimeout(12000);
    page.on('pageerror', error => errors.push(error.message));
    const go = async id => {
      await page.goto(origin + '/?tool=' + id);
      await page.locator('#tool-form, #custom-editor').waitFor();
    };
    await test({ page, go, context, origin, workspace });
    assert.deepEqual(errors, []);
    assert.deepEqual(outgoing, []);
  } finally {
    await context?.close();
    if (profile.startsWith(resolve(workspace) + sep) && profile.split(sep).at(-1).startsWith('.fixture-smoke-')) {
      await rm(profile, { force: true, recursive: true, maxRetries: 3 });
    }
  }
}
