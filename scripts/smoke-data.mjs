import assert from 'node:assert/strict';
import { offlineBrowser } from './offline-fixture-browser.mjs';

await offlineBrowser(async ({ page, go }) => {
  const clickRun = () => page.locator('#tool-form button[type=submit]').click();
  const result = () => page.locator('#result pre').textContent();

  await go('csv-studio');
  await page.getByRole('button', { name: 'Load sample' }).click();
  await page.getByRole('textbox', { name: 'Row 1, name', exact: true }).fill('Cam');
  await page.getByRole('button', { name: 'Profile', exact: true }).click();
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  assert.match(await result(), /Cam/);
  await page.getByRole('button', { name: 'Chart', exact: true }).click();
  await page.locator('select[name=chart]').selectOption('Scatter');
  await page.locator('input[name=x]').fill('units');
  await page.locator('input[name=y]').fill('price');
  await page.getByRole('button', { name: 'Run', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('#result pre')?.textContent.includes('plotted'));
  assert.equal(await page.locator('#result img').count(), 1);
  console.log('CSV Studio edits, profiles, and renders a chart.');

  await go('json-studio');
  await page.getByRole('button', { name: 'Load sample' }).click();
  await page.getByRole('button', { name: 'Tree', exact: true }).click();
  await page.getByText('0 {3}', { exact: true }).click();
  await page.getByText('name: "Ada"', { exact: true }).waitFor();
  await page.getByRole('button', { name: 'Query', exact: true }).click();
  await page.locator('input[name=path]').fill('$.records[?(@.active)].name');
  await page.waitForFunction(() => document.querySelector('.studio-output')?.textContent.includes('Ada'));
  assert.doesNotMatch(await page.locator('.studio-output').textContent(), /Lin/);
  console.log('JSON Studio expands the tree and evaluates a JSONPath filter.');

  await go('regex-tester');
  await page.locator('#text-input').fill('a1 b22');
  await page.locator('input[name=pattern]').fill('[0-9]+');
  await clickRun();
  assert.match(await result(), /"22"/);
  console.log('The regex worker returns matches through the tool form.');

  await go('javascript-playground');
  await page.locator('#text-input').fill('console.log(await Promise.resolve(5)); return true;');
  await clickRun();
  assert.match(await result(), /log: 5\s+Result: true/);
  await page.locator('#text-input').fill("try { await fetch('https://example.invalid/check') } catch { console.log('blocked') }");
  await clickRun();
  assert.match(await result(), /blocked/);
  await page.locator('#text-input').fill('while (true) {}');
  await clickRun();
  assert.match(await result(), /interrupt|timed out/i);
  console.log('QuickJS evaluates promises and logs, omits network APIs, and interrupts looping code.');

  await go('css-playground');
  await page.locator('#text-input').fill('h1 { color: rgb(31, 65, 96) }');
  await clickRun();
  const heading = page.frameLocator('iframe[title="HTML result preview"]').locator('h1');
  assert.equal(await heading.evaluate(node => getComputedStyle(node).color), 'rgb(31, 65, 96)');
  console.log('The CSS sandbox applies editable styles to the markup preview.');

  await go('markdown-editor');
  await page.getByRole('textbox', { name: 'Markdown source' }).fill('# Hi\n\n**bold** <script>window.alert(1)</script>\n\n![blocked](https://example.invalid/image.png)');
  assert.equal(await page.frameLocator('iframe[title="Markdown preview"]').locator('strong').textContent(), 'bold');
  console.log('Markdown updates the sanitized preview without loading a remote image.');

  await go('totp-generator');
  await page.getByRole('button', { name: 'New secret' }).click();
  await page.waitForFunction(() => /^\d{6}\s+·/.test(document.querySelector('#custom-editor output')?.textContent ?? ''));
  await page.getByRole('button', { name: 'Setup QR code' }).click();
  const qr = page.getByRole('img', { name: 'TOTP setup QR code' });
  await qr.waitFor();
  assert.match(await qr.getAttribute('src'), /^data:image\/png;base64,/);
  console.log('TOTP generates live codes and a local setup QR image.');

  await go('encrypt-file');
  assert(await page.getByRole('button', { name: /choose file/i }).count() > 0);

  await go('diff-checker');
  await page.getByRole('button', { name: 'Load sample' }).click();
  assert.match(await page.locator('.studio-status').textContent(), /2 added · 2 removed/);
  await page.getByRole('combobox', { name: 'View' }).selectOption('Unified');
  await page.waitForFunction(() => document.querySelector('.studio-output')?.textContent.includes('+++ modified.txt'));
  console.log('The diff editor renders side-by-side changes and the corresponding unified patch.');

  await go('mock-data-generator');
  await page.getByRole('button', { name: 'Add field', exact: true }).click();
  await page.getByRole('textbox', { name: 'Field 7 name', exact: true }).fill('lot');
  await page.getByRole('combobox', { name: 'Field 7 type', exact: true }).selectOption('integer');
  await page.getByRole('spinbutton', { name: 'Field 7 minimum', exact: true }).fill('100');
  await page.getByRole('spinbutton', { name: 'Field 7 maximum', exact: true }).fill('1000');
  await page.getByRole('spinbutton', { name: 'Seed', exact: true }).fill('812');
  await page.getByRole('spinbutton', { name: 'Record count', exact: true }).fill('3');
  await page.waitForFunction(() => document.querySelectorAll('.studio-preview tbody tr').length === 3);
  const mockRows = () => page.locator('.studio-preview tbody tr').evaluateAll(rows => rows.map(row => [...row.cells].map(cell => cell.textContent)));
  const original = await mockRows();
  await page.getByRole('button', { name: 'Reroll field 7', exact: true }).click();
  await page.waitForFunction(lots => {
    const entries = [...document.querySelectorAll('.studio-preview tbody tr td:last-child')];
    return entries.length === lots.length && entries.some((cell, index) => cell.textContent !== lots[index]);
  }, original.map(row => row[6]));
  const rerolled = await mockRows();
  assert.deepEqual(original.map(row => row.slice(0, 6)), rerolled.map(row => row.slice(0, 6)));
  assert(rerolled.every(row => Number(row[6]) >= 100 && Number(row[6]) <= 1000));
  await page.getByRole('button', { name: 'Remove field 2', exact: true }).click();
  await page.getByRole('combobox', { name: 'Export format', exact: true }).selectOption('CSV');
  await page.getByRole('button', { name: 'Export data', exact: true }).click();
  assert.match(await result(), /^id,email,active,amount,createdAt,lot\r?\n/);
  console.log('Mock data supports typed columns, seeded independent rerolls, removal, and CSV export.');
  console.log('File encryption exposes a file chooser and no fixture attempted outbound network access.');
});
