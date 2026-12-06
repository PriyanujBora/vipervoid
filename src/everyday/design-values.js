import { clampChroma, clampRgb, converter, formatCss, formatHex, formatHex8, formatHsl, formatRgb, parse, wcagContrast } from 'culori';
import { blobText, check, field, fmt, num, pick, whole } from './core.js';

export const rgb = converter('rgb');
export const oklch = converter('oklch');
const hsv = converter('hsv');
export const css = code => blobText(code, 'styles.css', 'text/css;charset=utf-8');
export const decimal = value => Number(value.toFixed(4));
export const flag = (key, label, value = false) => field(key, label, value, 'checkbox');
export const colorField = (key, label, value) => field(key, label, value, 'color');
export const harmonies = ['Complementary', 'Analogous', 'Triadic', 'Split complementary', 'Tetradic', 'Monochrome', 'Tints', 'Shades'];

export function cssColor(value) {
  const parsed = typeof value === 'string' ? parse(value.replace(/^([a-f\d]{3}|[a-f\d]{6}|[a-f\d]{8})$/i, '#$1')) : value;
  check(parsed, 'Enter a valid CSS color.');
  return parsed;
}

export function colorFormats(value) {
  const c = cssColor(value);
  const v = hsv(c), h = v.h ?? 0;
  const hex = c.alpha === undefined || c.alpha === 1 ? formatHex(c) : formatHex8(c);
  return {
    HEX: hex,
    RGB: formatRgb(c),
    HSL: formatHsl(c),
    HSV: 'HSV ' + fmt(h) + '° ' + fmt(v.s * 100) + '% ' + fmt(v.v * 100) + '%' + (v.alpha === undefined ? '' : ' / ' + fmt(v.alpha * 100) + '%'),
    OKLCH: formatCss(oklch(c)),
    'CSS variable': '--color: ' + hex + ';',
  };
}

function clipped(color) {
  return clampChroma(color, 'oklch', 'rgb');
}
export function palette(value, mode, requested = 5) {
  const count = whole(requested, 2, 15);
  const base = oklch(cssColor(value));
  const offsets = {
    Complementary: [0, 180], Analogous: [-50, -25, 0, 25, 50],
    Triadic: [0, 120, 240], 'Split complementary': [0, 150, 210], Tetradic: [0, 90, 180, 270],
  }[mode] ?? [0];
  const levels = Math.max(1, Math.ceil((Math.ceil(count / offsets.length) - 1) / 2));
  return Array.from({ length: count }, (_, index) => {
    const step = index / (count - 1);
    const batch = Math.floor(index / offsets.length);
    const variant = Math.ceil(batch / 2) / levels * .24 * (batch % 2 ? 1 : -1);
    const targetLightness = mode === 'Tints' ? base.l + (.98 - base.l) * step
      : mode === 'Shades' ? base.l + (.04 - base.l) * step
        : mode === 'Monochrome' ? .12 + .78 * step
          : Math.max(.12, Math.min(.92, base.l + variant));
    const result = clipped({ ...base, alpha: undefined, h: ((base.h ?? 0) + offsets[index % offsets.length] + 360) % 360, l: targetLightness });
    return formatHex(result);
  });
}
export function colorScale(value, count = 11) {
  const base = oklch(cssColor(value));
  const width = whole(count, 3, 15);
  return Array.from({ length: width }, (_, index) => {
    const scale = index / (width - 1);
    const lightness = scale <= .5
      ? .97 + (base.l - .97) * scale * 2
      : base.l + (.16 - base.l) * (scale - .5) * 2;
    return formatHex(clipped({ ...base, alpha: undefined, l: lightness }));
  });
}
export const paletteCss = colors => css(':root {\n' + colors.map((hex, index) => '  --color-' + (index + 1) + ': ' + hex + ';').join('\n') + '\n}');

function composite(foreground, background) {
  const fg = clampRgb(rgb(cssColor(foreground))), bg = clampRgb(rgb(cssColor(background)));
  const alpha = fg.alpha ?? 1;
  return { mode: 'rgb', r: fg.r * alpha + bg.r * (1 - alpha), g: fg.g * alpha + bg.g * (1 - alpha), b: fg.b * alpha + bg.b * (1 - alpha) };
}
export function contrastData(foreground, background) {
  const backgroundSolid = composite(background, '#ffffff');
  const foregroundSolid = composite(foreground, backgroundSolid);
  const ratio = wcagContrast(foregroundSolid, backgroundSolid);
  const original = oklch(foregroundSolid);
  function closest(threshold) {
    if (ratio >= threshold) return formatHex(foregroundSolid);
    let best = null, distance = Infinity;
    for (let step = 0; step <= 512; step++) {
      const lightness = step / 512;
      const candidate = clipped({ ...original, l: lightness });
      const hex = formatHex(candidate);
      if (wcagContrast(hex, backgroundSolid) < threshold) continue;
      const diff = Math.abs(lightness - original.l);
      if (diff < distance) {
        distance = diff;
        best = hex;
      }
    }
    return best;
  }
  return {
    ratio, foreground: formatHex(foregroundSolid), background: formatHex(backgroundSolid),
    aa: closest(4.5), aaa: closest(7),
  };
}
export function contrastText(data) {
  const { ratio, aa, aaa } = data;
  return [
    ratio.toFixed(2) + ':1',
    'Normal text AA  ' + (ratio >= 4.5 ? 'Pass' : 'Fail'),
    'Large text AA  ' + (ratio >= 3 ? 'Pass' : 'Fail'),
    'Normal text AAA  ' + (ratio >= 7 ? 'Pass' : 'Fail'),
    'Large text AAA  ' + (ratio >= 4.5 ? 'Pass' : 'Fail'),
    'Closest AA text  ' + (aa ?? 'No valid text color'),
    'Closest AAA text  ' + (aaa ?? 'No valid text color'),
  ].join('\n');
}

export const defaultShadow = [
  { x: 0, y: 16, blur: 38, spread: -12, color: '#282536', opacity: 29, inset: false },
  { x: 0, y: 3, blur: 8, spread: -3, color: '#292536', opacity: 16, inset: false },
];
export const cornerKeys = [['tl', 'Top left'], ['tr', 'Top right'], ['br', 'Bottom right'], ['bl', 'Bottom left']];
export const cornerFields = cornerKeys.map(([key, name]) => num(key, name + ' (px)', 12, 0, 500));
export const shadowFields = [
  num('x', 'Offset X', 0, -500, 500), num('y', 'Offset Y', 4, -500, 500), num('blur', 'Blur', 14, 0, 500), num('spread', 'Spread', 0, -500, 500),
  colorField('color', 'Shadow color', '#263328'), num('opacity', 'Shadow opacity (%)', 24, 0, 100), flag('inset', 'Inset'),
];
export const alphaColor = (value, opacity = 100) => formatHex8({ ...rgb(cssColor(value)), alpha: Math.max(0, Math.min(1, opacity / 100)) });
export const cssUnit = (value, unit, root) => decimal(unit === 'rem' ? value / root : value) + unit;
export function shadowStyles(layers, corners, units = 'px', root = 16, text = false) {
  check(['px', 'rem'].includes(units) && root > 0, 'Choose a valid CSS unit and reference size.');
  const dimension = value => cssUnit(value, units, root);
  const pieces = layers.map(layer => {
    const values = [layer.x, layer.y, layer.blur];
    if (!text) values.push(layer.spread);
    check(values.every(value => Number.isFinite(Number(value))) && layer.blur >= 0 && layer.opacity >= 0 && layer.opacity <= 100, 'Check the offsets, blur and opacity.');
    return (!text && layer.inset ? 'inset ' : '') + values.map(dimension).join(' ') + ' ' + alphaColor(layer.color, layer.opacity);
  });
  const radius = corners?.map(dimension).join(' ');
  if (corners) check(corners.every(value => Number.isFinite(value) && value >= 0), 'Corner radii must be nonnegative.');
  return (pieces.length ? (text ? 'text-shadow' : 'box-shadow') + ': ' + pieces.join(',\n  ') + ';\n' : '') + (corners ? 'border-radius: ' + radius + ';' : '');
}

export const scaleRatios = [
  ['1.067', 'Minor second'], ['1.125', 'Major second'], ['1.2', 'Minor third'], ['1.25', 'Major third'],
  ['1.333', 'Perfect fourth'], ['1.414', 'Augmented fourth'], ['1.5', 'Perfect fifth'], ['1.618', 'Golden ratio'], ['2', 'Octave'],
];
export const presetFonts = { 'System sans': 'system-ui, sans-serif', 'System serif': 'Georgia, serif', 'System mono': 'ui-monospace, monospace', Rounded: 'ui-rounded, system-ui, sans-serif' };
export const windowFields = [
  num('small', 'From viewport (px)', 360, 1, 8000), num('large', 'To viewport (px)', 1280, 1, 8000), num('root', 'Root font size (px)', 16, 1, 96),
];
export function clampDeclaration(min, max, small, large, root) {
  check(large > small && max >= min, 'Maximum size and viewport must follow their minimums.');
  const slope = (max - min) / (large - small);
  return 'clamp(' + decimal(min / root) + 'rem, ' + decimal((min - slope * small) / root) + 'rem + ' + decimal(slope * 100) + 'vw, ' + decimal(max / root) + 'rem)';
}
export const typeFields = [
  num('base', 'Base size (px)', 16, 1, 100), {...pick('ratio', 'Ratio', scaleRatios.map(([value, label]) => value + ' · ' + label)), value: '1.25 · Major third'},
  num('steps', 'Steps above base', 5, 0, 14), num('below', 'Steps below base', 2, 0, 10), flag('fluid', 'Fluid sizes (clamp)'),
  num('growth', 'Fluid maximum (%)', 135, 100, 300), ...windowFields, pick('font', 'Font', Object.keys(presetFonts)),
  field('installed', 'Installed font name'), field('sample', 'Sample text', 'The quick brown fox jumps over the lazy dog'),
];
export function typeScale(v) {
  const ratio = Number.parseFloat(v.ratio);
  check(ratio > 1 && ratio <= 4, 'Enter a scale ratio above 1 and up to 4.');
  const above = whole(v.steps, 0, 14), below = whole(v.below, 0, 10);
  return Array.from({ length: above + below + 1 }, (_, index) => {
    const size = v.base * ratio ** (index - below);
    return { step: index - below, size, value: v.fluid ? clampDeclaration(size, size * v.growth / 100, v.small, v.large, v.root) : decimal(size) + 'px' };
  });
}

export const spacingFields = [
  num('step', 'Base unit (px)', 4, .01, 1000), num('root', 'Root font size (px)', 16, .01, 200),
  num('steps', 'Steps', 8, 1, 32), pick('unit', 'Export units', ['rem', 'px']), pick('mode', 'Scale', ['Linear', 'Geometric', 'Tailwind']),
  num('ratio', 'Geometric ratio', 1.5, 1.01, 4), field('prefix', 'Token prefix', 'space'),
];
const tailwind = [0, .5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 16, 20, 24, 28, 32, 36, 40, 44, 48, 52, 56, 60, 64, 72];
export function spacingScale(v) {
  check(/^[A-Za-z_][A-Za-z0-9_-]*$/.test(v.prefix), 'Enter a CSS token prefix such as space or layout.');
  return Array.from({ length: whole(v.steps, 1, 32) }, (_, index) => {
    const factor = v.mode === 'Tailwind' ? tailwind[index] : v.mode === 'Geometric' ? v.ratio ** index : index + 1;
    const key = v.mode === 'Tailwind' ? String(factor).replace('.', '_') : index + 1;
    return { token: '--' + v.prefix + '-' + key, size: v.step * factor, value: cssUnit(v.step * factor, v.unit, v.root) };
  });
}
