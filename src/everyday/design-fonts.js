import { blobText, check, field, num, pick, tool } from './core.js';
import { colorField, presetFonts } from './design-values.js';

const familyChoices = ['Allo', ...Object.keys(presetFonts), 'Georgia', 'Verdana', 'Trebuchet MS', 'Times New Roman'];
const fontSettings = [
  field('title', 'Heading sample', 'The quick brown fox'), field('sample', 'Body sample', 'Pack my box with five dozen liquor jugs.'),
  num('size', 'Heading size (px)', 52, 16, 128), num('bodySize', 'Body size (px)', 26, 10, 80),
  colorField('ink', 'Text color', '#292333'), colorField('paper', 'Background', '#f7f3fc'),
];
const pairSettings = [
  pick('heading', 'Heading font', familyChoices), pick('body', 'Body font', ['System sans', ...familyChoices.filter(name => name !== 'System sans')]),
  field('headingLocal', 'Installed heading font name'), field('bodyLocal', 'Installed body font name'), ...fontSettings,
];
const fontMime = ['.ttf', '.otf', '.woff', '.woff2', '.ttc', 'font/ttf', 'font/otf', 'font/woff', 'font/woff2'];
const family = (name, fallback) => Object.hasOwn(presetFonts, name) ? presetFonts[name] : '"' + String(name).replace(/["\\\r\n]/g, '') + '", ' + fallback;

function specimen(ctx, text, width, x, start, step, stop) {
  const words = text.split(/\s+/);
  let line = '', y = start;
  for (const word of words) {
    const next = line ? line + ' ' + word : word;
    if (line && ctx.measureText(next).width > width) {
      ctx.fillText(line, x, y, width);
      y += step;
      if (y > stop) return y;
      line = word;
    } else line = next;
  }
  if (line && y <= stop) ctx.fillText(line, x, y, width);
  return y;
}
async function designFontImage(values, heading, body, name = 'type-specimen.png') {
  await document.fonts.ready;
  const canvas = document.createElement('canvas');
  canvas.width = 1100;
  canvas.height = 510;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = values.paper;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = values.ink;
  ctx.font = '600 ' + values.size + 'px ' + heading;
  const y = specimen(ctx, values.title, 1000, 50, 100, values.size * 1.16, 280);
  ctx.font = '400 ' + values.bodySize + 'px ' + body;
  specimen(ctx, values.sample, 1000, 50, Math.max(y + values.bodySize * 1.8, 176), values.bodySize * 1.4, 400);
  ctx.fillText('0123456789  ·  ÅÉÑ  ·  Aa Bb Cc', 50, 462, 1000);
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  check(blob, 'This browser could not render the specimen.');
  return { blob, filename: name };
}

function readableCodePoint(cp) {
  return 'U+' + cp.toString(16).toUpperCase().padStart(4, '0');
}
function fontDescription(name, parsed) {
  const set = parsed.characterSet ?? [];
  const ranges = [];
  for (const codePoint of set) {
    const tail = ranges.at(-1);
    if (tail && tail[1] + 1 === codePoint) tail[1] = codePoint;
    else ranges.push([codePoint, codePoint]);
  }
  return {
    file: name, type: parsed.type ?? null, family: parsed.familyName ?? null, fullName: parsed.fullName ?? null,
    subfamily: parsed.subfamilyName ?? null, postscript: parsed.postscriptName ?? null, version: parsed.version ?? null,
    glyphs: parsed.numGlyphs ?? null, codePoints: set.length, unitsPerEm: parsed.unitsPerEm ?? null,
    ascent: parsed.ascent ?? null, descent: parsed.descent ?? null, lineGap: parsed.lineGap ?? null,
    capHeight: parsed.capHeight ?? null, xHeight: parsed.xHeight ?? null, variationAxes: parsed.variationAxes ?? {},
    features: parsed.availableFeatures ?? [],
    unicodeRanges: ranges.slice(0, 200).map(([from, to]) => from === to ? readableCodePoint(from) : readableCodePoint(from) + '–' + readableCodePoint(to)),
    codePointPreview: set.filter(cp => cp >= 32 && cp !== 127).slice(0, 1500),
  };
}
async function loadFont(file) {
  check(file.size <= 20 * 1024 ** 2, 'Choose a font under 20 MB.');
  const bytes = await file.arrayBuffer();
  const fontkit = await import('fontkit');
  const parsed = fontkit.create(new Uint8Array(bytes));
  const faces = parsed.fonts ?? [parsed];
  const description = faces.map(face => fontDescription(file.name, face));
  return { bytes, file, description };
}
function fontInfo(report) {
  const { codePointPreview, ...readable } = report;
  return readable;
}
async function fontReport(files, values) {
  check(files?.length > 0, 'Choose a local font file.');
  check(files.length <= 12, 'Inspect up to 12 font files at a time.');
  const items = await Promise.all(files.map(loadFont));
  const reports = items.flatMap(item => item.description.map(fontInfo));
  const json = blobText(JSON.stringify(reports, null, 2), 'font-report.json', 'application/json');
  const first = items[0];
  try {
    const face = await new FontFace('LocalSpecimen' + crypto.randomUUID().replaceAll('-', ''), first.bytes).load();
    document.fonts.add(face);
    try { return { ...json, preview: (await designFontImage(values, family(face.family, 'sans-serif'), family(face.family, 'sans-serif'))).blob }; }
    finally { document.fonts.delete(face); }
  } catch {
    return json;
  }
}
export const fonts = [
  tool('font-pairing', 'Compare installed font pairings and export a specimen image.', pairSettings, v =>
    designFontImage(v, family(v.headingLocal || v.heading, 'sans-serif'), family(v.bodyLocal || v.body, 'sans-serif'))),
  tool('font-inspector', 'Inspect font metadata, glyph coverage, variation axes, and render a specimen.', fontSettings, (v, context) => fontReport(context.files, v),
    { accept: fontMime, input: 'file' }),
];

function add(parent, tag, text) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  parent.append(node);
  return node;
}
function controls(parent, fields) {
  const panel = add(parent, 'div');
  panel.className = 'field-grid';
  return Object.fromEntries(fields.map(item => {
    const wrap = add(panel, 'label', item.label);
    wrap.className = 'input-label';
    const input = add(wrap, item.type === 'select' ? 'select' : 'input');
    input.ariaLabel = item.label;
    if (item.type === 'select') item.options.forEach(option => { add(input, 'option', option).value = option; });
    else input.type = item.type;
    if (item.min !== undefined) input.min = item.min;
    if (item.max !== undefined) input.max = item.max;
    input.value = item.value;
    return [item.key, input];
  }));
}
function readControls(nodes) {
  return Object.fromEntries(Object.entries(nodes).map(([name, node]) => [name, node.type === 'number' ? Number(node.value) : node.value]));
}
function action(panel, label, run) {
  const node = add(panel, 'button', label);
  node.type = 'button';
  node.className = 'button';
  node.onclick = run;
  return node;
}
function specimenPreview(section) {
  const preview = add(section, 'div');
  preview.className = 'design-font-preview';
  const title = add(preview, 'div'), body = add(preview, 'p');
  return (v, heading, base) => {
    preview.style.background = v.paper;
    preview.style.color = v.ink;
    title.style.fontFamily = heading;
    title.style.fontSize = 'clamp(22px, ' + v.size + 'px, 72px)';
    title.textContent = v.title;
    body.style.fontFamily = base;
    body.style.fontSize = v.bodySize + 'px';
    body.textContent = v.sample;
  };
}

export function fontPairingEditor(section, context) {
  const preview = specimenPreview(section);
  const nodes = controls(section, pairSettings);
  const actions = add(section, 'div');
  actions.className = 'button-row';
  const pairs = [['System serif', 'System sans'], ['Verdana', 'Georgia'], ['Trebuchet MS', 'System sans'], ['Times New Roman', 'System mono'], ['Allo', 'System sans']];
  const draw = () => {
    const values = readControls(nodes);
    preview(values, family(values.headingLocal || values.heading, 'sans-serif'), family(values.bodyLocal || values.body, 'sans-serif'));
  };
  action(actions, 'Swap fonts', () => {
    [nodes.heading.value, nodes.body.value] = [nodes.body.value, nodes.heading.value];
    [nodes.headingLocal.value, nodes.bodyLocal.value] = [nodes.bodyLocal.value, nodes.headingLocal.value];
    draw();
  });
  let index = 0;
  action(actions, 'Try a pairing', () => {
    [nodes.heading.value, nodes.body.value] = pairs[index++ % pairs.length];
    nodes.headingLocal.value = nodes.bodyLocal.value = '';
    draw();
  });
  action(actions, 'Copy CSS', async () => {
    const values = readControls(nodes);
    const text = ':root {\n  --heading-font: ' + family(values.headingLocal || values.heading, 'sans-serif') + ';\n  --body-font: ' + family(values.bodyLocal || values.body, 'sans-serif') + ';\n}';
    try { await navigator.clipboard.writeText(text); context.toast('CSS copied.'); context.remember(); }
    catch { context.setError('Clipboard access is unavailable.'); }
  });
  action(actions, 'Export PNG', async () => {
    try {
      context.setResult(await fonts[0].run({ values: readControls(nodes) }));
      context.remember();
    } catch (error) { context.setError(error.message); }
  });
  section.addEventListener('input', draw);
  draw();
  return () => section.removeEventListener('input', draw);
}

export function fontInspectorEditor(section, context) {
  const preview = specimenPreview(section);
  const nodes = controls(section, fontSettings);
  const actions = add(section, 'div');
  actions.className = 'button-row';
  const selectors = add(section, 'div');
  selectors.className = 'field-grid';
  const report = add(section, 'pre');
  report.className = 'design-code';
  const glyphs = add(section, 'div');
  glyphs.className = 'design-glyphs';
  const chunks = [];
  const loadedFaces = new Set();
  let active = true, selected = 0;
  action(actions, 'Open fonts', context.pickFiles);
  action(actions, 'Download report', async () => {
    if (!chunks.length) return context.toast('Choose a local font first.');
    const text = JSON.stringify(chunks.flatMap(chunk => chunk.description.map(fontInfo)), null, 2);
    context.setResult(blobText(text, 'font-report.json', 'application/json'));
    context.remember();
  });
  action(actions, 'Export PNG specimen', async () => {
    const chunk = chunks[selected];
    if (!chunk?.family) return context.toast('Choose a browser-renderable font first.');
    const values = readControls(nodes);
    try {
      const fontFamily = family(chunk.family, 'sans-serif');
      context.setResult(await designFontImage(values, fontFamily, fontFamily));
      context.remember();
    } catch (error) { context.setError(error.message); }
  });
  const redraw = () => {
    const values = readControls(nodes);
    const chunk = chunks[selected];
    const fontFamily = chunk?.family ? family(chunk.family, 'sans-serif') : 'system-ui';
    preview(values, fontFamily, fontFamily);
    if (!chunk) return;
    report.textContent = JSON.stringify(chunk.description.map(fontInfo), null, 2);
    glyphs.replaceChildren();
    glyphs.style.fontFamily = fontFamily;
    const codes = chunk.description[0]?.codePointPreview ?? [];
    codes.slice(0, 400).forEach(cp => {
      const tile = add(glyphs, 'span', String.fromCodePoint(cp));
      tile.title = readableCodePoint(cp);
    });
  };
  section.addEventListener('input', redraw);
  redraw();
  if (!context.files.length) report.textContent = 'Choose local font files to inspect metadata and glyph coverage.';
  else {
    Promise.allSettled(context.files.slice(-12).map(loadFont)).then(async results => {
      if (!active) return;
      const failed = results.filter(result => result.status === 'rejected');
      if (failed.length) context.setError(failed.length + ' fonts could not be parsed.');
      const good = results.filter(result => result.status === 'fulfilled').map(result => result.value);
      for (const chunk of good) {
        if (!active) return;
        try {
          const face = await new FontFace('LocalFont' + crypto.randomUUID().replaceAll('-', ''), chunk.bytes).load();
          if (!active) return;
          loadedFaces.add(face);
          document.fonts.add(face);
          chunk.family = face.family;
        } catch {}
        const index = chunks.push(chunk) - 1;
        action(selectors, chunk.file.name, () => { selected = index; redraw(); });
        redraw();
      }
    });
  }
  return () => {
    active = false;
    section.removeEventListener('input', redraw);
    loadedFaces.forEach(face => document.fonts.delete(face));
  };
}
