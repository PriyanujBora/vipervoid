import assert from 'node:assert/strict';
import { test } from 'node:test';
import { wcagContrast } from 'culori';
import { design } from '../src/everyday/design.js';
import { clampDeclaration, colorFormats, contrastData, defaultShadow, palette, shadowStyles } from '../src/everyday/design-values.js';

test('color normalization preserves alpha and contrast suggestions meet their target', () => {
  assert.equal(colorFormats('rgb(255 0 0 / 0.5)').HEX, '#ff000080');
  assert.equal(contrastData('#000', '#fff').ratio, 21);
  const translucent = contrastData('#00000080', '#fff');
  assert.equal(translucent.foreground, '#7f7f7f');
  assert(translucent.ratio < 4.5);
  assert(wcagContrast(translucent.aa, '#fff') >= 4.5);
  assert(wcagContrast(translucent.aaa, '#fff') >= 7);
  assert.equal(new Set(palette('#6e60ac', 'Complementary', 9)).size, 9);
});

test('layered shadows render through valid CSS with distinct linked geometry', () => {
  const output = shadowStyles([defaultShadow[0], { ...defaultShadow[1], inset: true }], [32, 16, 4, 0], 'rem');
  assert.match(output, /box-shadow: 0rem 1rem 2\.375rem -0\.75rem #2825364a,\n  inset /);
  assert.match(output, /border-radius: 2rem 1rem 0\.25rem 0rem;/);
  assert.throws(() => shadowStyles([{ ...defaultShadow[0], blur: -1 }]), /blur/);
});

test('type settings and spacing derive stable CSS values from current controls', async () => {
  assert.equal(clampDeclaration(16, 32, 360, 1280, 16), 'clamp(1rem, 0.6087rem + 1.7391vw, 2rem)');
  const tool = design.find(tool => tool.id === 'type-scale');
  const result = await tool.run({ values: { ratio: '1.5 · Perfect fifth', base: 12, steps: 2, below: 1 } });
  assert.match(result.text, /--type-minus-1: 8px;/);
  assert.match(result.text, /--type-2: 27px;/);
});
