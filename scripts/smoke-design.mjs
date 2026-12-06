import assert from 'node:assert/strict';
import { recordOutcomes } from './outcome-evidence.mjs';
import { resolve } from 'node:path';
import { offlineBrowser } from './offline-fixture-browser.mjs';

const checked = new Set();
await offlineBrowser(async ({ page, go: open, context, origin, workspace }) => {
  const go = id => { checked.add(id); return open(id); };
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin });
  const button = name => page.getByRole('button', { name, exact: true });
  const scalar = name => page.getByRole('spinbutton', { name, exact: true });
  const toggle = name => page.getByRole('checkbox', { name, exact: true });
  const option = name => page.getByRole('combobox', { name, exact: true });
  const code = () => page.locator('.design-code').textContent();
  const result = () => page.locator('#result pre').textContent();
  const image = page.locator('#result img.preview');
  const dimensions = async () => {
    await image.waitFor();
    await page.waitForFunction(() => document.querySelector('#result img.preview')?.naturalWidth > 0);
    return image.evaluate(node => [node.naturalWidth, node.naturalHeight]);
  };
  const copied = () => page.evaluate(() => navigator.clipboard.readText());

  await go('css-shadow');
  await button('Add layer').click();
  await toggle('Inset').first().check();
  await option('Units').selectOption('rem');
  const shadow = page.locator('.design-shadow-sample');
  assert.match(await code(), /box-shadow: inset .*rem/);
  assert.match(await shadow.evaluate(node => getComputedStyle(node).boxShadow), /inset/);
  assert.equal(await page.locator('.design-shadow-layer').count(), 3);
  await button('Copy CSS').click();
  await page.waitForFunction(() => document.body.textContent.includes('CSS copied.'));
  assert.equal((await copied()).replace(/\r\n/g, '\n'), await code());
  console.log('Shadow editor layers, REM output, and clipboard output agree.');

  await go('border-radius');
  await scalar('Top left (px)').fill('30');
  await scalar('Bottom right (px)').fill('4');
  const radius = await page.locator('.design-shadow-sample').evaluate(node => {
    const style = getComputedStyle(node);
    return [style.borderTopLeftRadius, style.borderTopRightRadius, style.borderBottomRightRadius, style.borderBottomLeftRadius];
  });
  assert.deepEqual(radius, ['30px', '12px', '4px', '12px']);
  console.log('The independent corner controls update the computed radius.');

  await go('type-scale');
  await scalar('Steps above base').fill('4');
  await toggle('Fluid sizes (clamp)').check();
  await page.waitForFunction(() => document.querySelector('.design-code')?.textContent.includes('--type-4: clamp('));
  assert(await page.locator('.design-scale-row').count() >= 7);
  await go('spacing-calculator');
  await option('Scale').selectOption('Geometric');
  await scalar('Geometric ratio').fill('2');
  await page.waitForFunction(() => document.querySelector('.design-code')?.textContent.includes('--space-4: 2rem'));
  console.log('Typography and spacing previews generate the configured modular values.');

  await go('color-tools');
  await page.getByRole('textbox', { name: 'Color value', exact: true }).fill('rgb(255 0 0 / 0.5)');
  await button('Copy HEX').click();
  await page.waitForFunction(() => document.body.textContent.includes('HEX copied.'));
  assert.equal(await copied(), '#ff000080');
  await option('Color mode').selectOption('Scale');
  assert.equal(await page.locator('.design-swatch').count(), 5);
  await go('contrast-checker');
  await page.getByRole('textbox', { name: 'Text color', exact: true }).fill('#000');
  await page.getByRole('textbox', { name: 'Background color', exact: true }).fill('#fff');
  assert.match(await code(), /21\.00:1/);
  await page.getByRole('textbox', { name: 'Text color', exact: true }).fill('#00000080');
  assert.match(await code(), /4\.00:1/);
  console.log('Color clipboard and contrast calculations include alpha.');

  await go('gradient-generator');
  await option('Gradient').selectOption('Conic');
  await scalar('Export width').fill('300');
  await scalar('Export height').fill('190');
  await button('Export PNG').click();
  assert.deepEqual(await dimensions(), [300, 190]);
  console.log('Gradient PNG uses the selected render size.');

  await go('svg-optimizer');
  const document = '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="80" viewBox="0 0 120 80"><!--editor--><metadata>production test</metadata><script>globalThis.alert(1)</script><image href="https://example.invalid/asset.svg" width="120" height="80"/><rect x="1.234567" y="2" width="100" height="60" fill="#6544a1"/></svg>';
  await page.getByRole('textbox', { name: 'Original SVG', exact: true }).fill(document);
  await button('Code').click();
  await page.waitForFunction(() => document.querySelector('.design-svg-panel pre')?.textContent.includes('1.235'));
  const svg = await page.locator('.design-svg-panel pre').textContent();
  assert.doesNotMatch(svg, /<script|example\.invalid|editor--|<metadata/);
  assert.match(svg, /viewBox="0 0 120 80"/);
  await toggle('Remove width and height while keeping viewBox').check();
  await page.waitForFunction(() => !document.querySelector('.design-svg-panel pre')?.textContent.split('>')[0].includes('width='));
  await option('PNG scale').selectOption('3×');
  await page.waitForFunction(() => document.querySelector('.design-svg-panel pre')?.textContent.includes('1.235'));
  await button('Export PNG').click();
  assert.deepEqual(await dimensions(), [360, 240]);
  console.log('SVG optimization removes active and external content and exports correctly scaled pixels.');

  await go('font-inspector');
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), button('Open fonts').click()]);
  await chooser.setFiles(resolve(workspace, 'public/fonts/Allo-Regular.otf'));
  await page.waitForFunction(() => document.querySelector('.design-code')?.textContent.includes('"family": "Allo"'));
  await button('Download report').click();
  const metadata = JSON.parse(await result());
  assert(metadata[0].glyphs > 30);
  assert(metadata[0].unitsPerEm > 0);
  await button('Export PNG specimen').click();
  assert.deepEqual(await dimensions(), [1100, 510]);
  console.log('Font Inspector parses a local OpenType file and renders a real specimen.');
});
await recordOutcomes('design-output-smoke', checked);
