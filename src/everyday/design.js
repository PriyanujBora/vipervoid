import { lazyMount } from '../lazy-mount.js';
import { fontInspectorEditor, fontPairingEditor, fonts } from './design-fonts.js';
import { svgDesign, svgEditor } from './design-svg.js';
import { check, field, fmt, num, pick, tool, whole } from './core.js';
import { formatHex } from 'culori';
import {
  alphaColor, clampDeclaration, colorField, colorFormats, contrastData, contrastText, cornerFields, css, cssColor,
  flag, harmonies, palette, paletteCss, rgb, shadowFields, shadowStyles, spacingFields, spacingScale, typeFields, typeScale, windowFields,
} from './design-values.js';

const first = colorField('a', 'First color', '#516e4e');
const second = colorField('b', 'Second color', '#d8ce9d');
const mount = (entry, editor) => ({ ...entry, mount: editor });
const designEditor = select => lazyMount(() => import('./design-editors.js').then(select));
const visual = entry => mount(entry, designEditor(module => module.cssEditor(entry)));
const textShadowFields = [
  field('sample', 'Preview text', 'vipervoid'), ...shadowFields.filter(spec => !['spread', 'inset'].includes(spec.key)),
  colorField('ink', 'Text color', '#40344d'), num('size', 'Font size (px)', 46, 8, 120), num('layers', 'Layers (3D)', 1, 1, 24),
];
const corners = v => [v.tl, v.tr, v.br, v.bl];

function adjusted(value, amount) {
  const c = rgb(cssColor(value));
  const destination = amount < 0 ? 0 : 1;
  const blend = channel => channel + (destination - channel) * Math.abs(amount);
  return formatHex({ mode: 'rgb', r: blend(c.r), g: blend(c.g), b: blend(c.b) });
}

function neumorphism(v) {
  const high = adjusted(v.a, v.intensity / 100);
  const low = adjusted(v.a, -v.intensity / 100);
  const lightOffset = -v.depth;
  const shape = v.shape === 'Flat' || v.shape === 'Pressed' ? v.a : 'linear-gradient(145deg, ' +
    (v.shape === 'Concave' ? low + ', ' + high : high + ', ' + low) + ')';
  const prefix = v.shape === 'Pressed' ? 'inset ' : '';
  return css('background: ' + shape + ';\nborder-radius: ' + v.radius + 'px;\nbox-shadow: ' +
    prefix + v.depth + 'px ' + v.depth + 'px ' + v.blur + 'px ' + low + ',\n  ' +
    prefix + lightOffset + 'px ' + lightOffset + 'px ' + v.blur + 'px ' + high + ';');
}
function neoBrutalism(v) {
  const block = 'background: ' + v.a + ';\n  border: ' + v.width + 'px solid ' + v.b + ';\n  border-radius: ' + v.radius +
    'px;\n  box-shadow: ' + v.offset + 'px ' + v.offset + 'px 0 ' + v.b + ';';
  return css(v.tactile ? '.neo {\n  ' + block + '\n  transition: transform 150ms, box-shadow 150ms;\n}\n' +
    '.neo:hover { transform: translate(-2px, -2px); }\n.neo:active { transform: translate(' + v.offset + 'px, ' + v.offset + 'px); box-shadow: none; }' : block);
}
function styledButton(v) {
  const outlines = v.style === 'Outline';
  const hard = v.style === 'Neo-brutal';
  const shadow = hard ? '4px 4px 0 ' + v.fg : v.style === 'Soft shadow' ? '0 7px 18px ' + alphaColor(v.bg, 35) : 'none';
  return css('.button {\n  background: ' + (outlines ? 'transparent' : v.bg) +
    ';\n  color: ' + (outlines ? v.bg : v.fg) +
    ';\n  border: ' + (outlines || hard ? '2px solid ' + (outlines ? v.bg : v.fg) : '0') +
    ';\n  border-radius: ' + v.radius + 'px;\n  padding: ' + v.padY + 'px ' + v.pad + 'px;\n  font-size: ' + v.size + 'px;\n  font-weight: ' + v.weight + ';\n  box-shadow: ' + shadow +
    ';\n  cursor: pointer;\n}\n.button:focus-visible { outline: 2px solid currentColor; outline-offset: 3px; }\n' +
    '.button:hover { filter: brightness(0.96); }\n.button:active { transform: translateY(2px); }');
}
function blobShape(v) {
  const patterns = { Soft: [60, 40, 40, 60, 57, 52, 48, 43], Pebble: [74, 26, 55, 45, 70, 62, 38, 30], Drop: [70, 30, 67, 33, 65, 52, 48, 35], Organic: [65, 35, 62, 38, 47, 62, 38, 53] };
  const base = patterns[v.shape];
  const delta = (v.bias - 50) / 5;
  const horizontal = [base[0] + delta, base[1] - delta, base[2] + delta, base[3] - delta];
  const vertical = [base[4] - delta, base[5] + delta, base[6] - delta, base[7] + delta];
  const percentages = values => values.map(value => Math.max(0, Math.min(100, value)) + '%').join(' ');
  return css('background: ' + v.a + ';\nborder-radius: ' + percentages(horizontal) + ' / ' + percentages(vertical) + ';\ntransform: rotate(' + v.angle + 'deg);' + (v.outline ? '\noutline: 2px solid #241d2d;' : ''));
}
function grain(v) {
  const size = 192;
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '"><filter id="grain"><feTurbulence type="fractalNoise" baseFrequency="' +
    v.frequency + '" numOctaves="' + whole(v.detail, 1, 8) + '" stitchTiles="stitch"/></filter><rect width="100%" height="100%" opacity="' + v.opacity / 100 +
    '" filter="url(#grain)"/></svg>';
  return css('background-color: ' + v.a + ';\nbackground-image: url("data:image/svg+xml,' + encodeURIComponent(svg) + '");\nbackground-repeat: repeat;\nbackground-size: ' + size + 'px ' + size + 'px;');
}
const designTools = [
  mount(tool('color-tools', 'Convert a CSS color to HEX, RGB, HSL, HSV and OKLCH.', [
    field('color', 'CSS color', '#557651'),
  ], v => Object.values(colorFormats(v.color)).join('\n')), designEditor(module => module.colorEditor())),
  mount(tool('contrast-checker', 'Measure contrast and find nearby AA or AAA text colors.', [
    field('fg', 'Text color', '#263528'), field('bg', 'Background color', '#f6f5ef'),
  ], v => contrastText(contrastData(v.fg, v.bg))), designEditor(module => module.contrastEditor)),
  mount(tool('palette-generator', 'Build a color harmony or lightness scale in OKLCH.', [
    first, pick('mode', 'Palette', harmonies), num('count', 'Colors', 5, 2, 15),
  ], v => paletteCss(palette(v.a, v.mode, v.count))), designEditor(module => module.colorEditor('Palette generator'))),
  mount(tool('gradient-generator', 'Generate linear, radial or conic CSS gradients and PNGs.', [
    first, second, pick('kind', 'Gradient', ['Linear', 'Radial', 'Conic']), num('angle', 'Angle (degrees)', 90),
  ], ({ a, b, kind, angle }) => css('background: ' + ({
    Linear: 'linear-gradient(' + angle + 'deg, ', Radial: 'radial-gradient(circle, ', Conic: 'conic-gradient(from ' + angle + 'deg, ',
  }[kind]) + a + ', ' + b + ');')), designEditor(module => module.gradientEditor)),
  mount(tool('css-shadow', 'Compose multiple box shadows, corner radii and presets.', shadowFields, v => css(shadowStyles([v]))), designEditor(module => module.shadowEditor())),
  mount(tool('border-radius', 'Edit linked or independent corner radii and optional shadow layers.', cornerFields, v => css(shadowStyles([], corners(v)))), designEditor(module => module.shadowEditor(true))),
  visual(tool('text-shadow-generator', 'Stack text shadows for a 3D effect with live color and typography settings.', textShadowFields, v => {
    const count = whole(v.layers, 1, 24);
    const layers = Array.from({ length: count }, (_, index) => {
      const weight = (index + 1) / count;
      return { ...v, x: v.x * weight, y: v.y * weight, blur: v.blur * weight };
    });
    return css(shadowStyles(layers, null, 'px', 16, true) + 'color: ' + v.ink + ';\nfont-size: ' + v.size + 'px;');
  })),
  visual(tool('type-scale', 'Generate fixed or fluid type scales with local font specimens.', typeFields, v => {
    return css(':root {\n' + typeScale(v).map(item => '  --type-' + (item.step < 0 ? 'minus-' + -item.step : item.step) + ': ' + item.value + ';').join('\n') + '\n}');
  })),
  visual(tool('spacing-calculator', 'Export linear, geometric or Tailwind-style spacing scales.', spacingFields, v => {
    return css(':root {\n' + spacingScale(v).map(item => '  ' + item.token + ': ' + item.value + ';').join('\n') + '\n}');
  })),
  visual(tool('glassmorphism-generator', 'Generate translucent glass with blur, saturation, a border and radius.', [
    colorField('a', 'Tint', '#ac9ecb'), num('opacity', 'Surface opacity (%)', 36, 0, 100), num('blur', 'Blur (px)', 12, 0, 100),
    num('saturation', 'Saturation (%)', 150, 0, 400), num('border', 'Border opacity (%)', 42, 0, 100), num('radius', 'Radius (px)', 16, 0, 500),
  ], v => {
    const filter = 'blur(' + v.blur + 'px) saturate(' + v.saturation + '%)';
    return css('background: ' + alphaColor(v.a, v.opacity) + ';\nborder: 1px solid ' + alphaColor('#ffffff', v.border) + ';\nborder-radius: ' + v.radius +
      'px;\nbackdrop-filter: ' + filter + ';\n-webkit-backdrop-filter: ' + filter + ';');
  })),
  visual(tool('neumorphism-generator', 'Generate flat, concave, convex and pressed surfaces.', [
    colorField('a', 'Surface color', '#e6dded'), pick('shape', 'Shape', ['Flat', 'Concave', 'Convex', 'Pressed']), num('depth', 'Distance (px)', 9, 0, 120),
    num('blur', 'Blur (px)', 18, 0, 200), num('intensity', 'Intensity (%)', 25, 0, 100), num('radius', 'Radius (px)', 20, 0, 500),
  ], neumorphism)),
  visual(tool('neo-brutalism-generator', 'Generate hard shadows and optional tactile hover/press CSS.', [
    colorField('a', 'Background', '#d0bdf1'), colorField('b', 'Border and shadow', '#302637'), num('offset', 'Shadow offset (px)', 6, 0, 100),
    num('width', 'Border width (px)', 2, 0, 24), num('radius', 'Radius (px)', 9, 0, 300), flag('tactile', 'Tactile hover and press'),
  ], neoBrutalism)),
  visual(tool('css-button-generator', 'Build a CSS button with style, typography, spacing and focus behavior.', [
    field('label', 'Label', 'Get started'), colorField('bg', 'Background', '#684999'), colorField('fg', 'Text', '#ffffff'),
    num('radius', 'Radius (px)', 12, 0, 300), num('pad', 'Padding X (px)', 18, 0, 100), num('padY', 'Padding Y (px)', 10, 0, 100),
    num('size', 'Font size (px)', 16, 6, 80), pick('weight', 'Weight', ['600', '400', '500', '700', '800', '900']),
    pick('style', 'Style', ['Solid', 'Outline', 'Neo-brutal', 'Soft shadow']),
  ], styledButton)),
  visual(tool('css-blob-generator', 'Generate an organic CSS shape with adjustable asymmetry.', [
    colorField('a', 'Fill', '#af92da'), pick('shape', 'Shape', ['Organic', 'Soft', 'Pebble', 'Drop']),
    num('bias', 'Randomness (%)', 50, 0, 100), num('angle', 'Rotation (degrees)', 0, -360, 360), flag('outline', 'Ink outline'),
  ], blobShape)),
  visual(tool('css-noise-generator', 'Export a repeatable SVG noise texture as CSS.', [
    colorField('a', 'Base color', '#ece1fa'), num('frequency', 'Grain size', .7, .01, 2), num('detail', 'Detail', 3, 1, 8), num('opacity', 'Strength (%)', 20, 0, 100),
  ], grain)),
  ...['responsive-font-calculator', 'clamp-generator'].map(id => visual(tool(id, 'Interpolate fluid font size between two viewport widths.', [
    num('min', 'Minimum size (px)', 16, 0, 400), num('max', 'Maximum size (px)', 32, 0, 400), ...windowFields, num('preview', 'Preview viewport (px)', 720, 1, 8000),
  ], v => css('font-size: ' + clampDeclaration(v.min, v.max, v.small, v.large, v.root) + ';')))),
  tool('px-to-rem', 'Convert pixels and relative CSS units.', [
    num('n', 'Value', 24), num('root', 'Reference font size (px)', 16, .01), pick('mode', 'Convert', ['px to rem', 'rem to px', 'px to em', 'em to px']),
  ], v => v.mode.startsWith('px') ? fmt(v.n / v.root) + ' ' + v.mode.split(' ')[2] : fmt(v.n * v.root) + ' px'),
  tool('viewport-calculator', 'Convert a viewport-relative length into pixels or back to viewport units.', [
    num('w', 'Viewport width (px)', 390, 1), num('h', 'Viewport height (px)', 844, 1), num('n', 'Value', 50), pick('unit', 'Unit', ['vw', 'vh', 'vmin', 'vmax', 'px']),
  ], v => {
    const sizes = { vw: v.w, vh: v.h, vmin: Math.min(v.w, v.h), vmax: Math.max(v.w, v.h) };
    return v.unit === 'px' ? Object.entries(sizes).map(([unit, size]) => fmt(v.n * 100 / size) + ' ' + unit).join('\n') : fmt(v.n * sizes[v.unit] / 100) + ' px';
  }),
  tool('grid-calculator', 'Snap a dimension to the nearest spacing increment.', [
    num('n', 'Dimension (px)', 73), num('step', 'Grid (px)', 8, .01),
  ], v => 'Nearest  ' + fmt(Math.round(v.n / v.step) * v.step) + ' px\nBelow  ' + fmt(Math.floor(v.n / v.step) * v.step) + ' px\nAbove  ' + fmt(Math.ceil(v.n / v.step) * v.step) + ' px'),
  tool('golden-ratio', 'Divide a length into major and minor golden sections.', [
    num('n', 'Length', 1000, .001),
  ], v => {
    const phi = (1 + Math.sqrt(5)) / 2;
    return 'Major  ' + fmt(v.n / phi) + '\nMinor  ' + fmt(v.n / phi ** 2) + '\nRatio  ' + fmt(phi);
  }),
  ...fonts.map(entry => mount(entry, entry.id === 'font-pairing' ? fontPairingEditor : fontInspectorEditor)),
  ...svgDesign.map(entry => mount(entry, svgEditor(entry.id))),
];

export const design = designTools;

