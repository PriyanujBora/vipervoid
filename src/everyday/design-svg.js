import { blobText, check, field, num, pick, tool } from './core.js';
import { flag } from './design-values.js';

const svgNs = 'http://www.w3.org/2000/svg';
const editorNamespaces = /inkscape|sodipodi|illustrator|adobe|figma|sketch|serif|vectornator/i;
const previewSample = '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="260" viewBox="0 0 480 260">\n  <defs><linearGradient id="wash"><stop stop-color="#5b4c91"/><stop offset="1" stop-color="#b282b5"/></linearGradient></defs>\n  <rect width="480" height="260" rx="26" fill="url(#wash)"/>\n  <circle cx="240" cy="130" r="65" fill="#ede7fb"/>\n  <circle cx="278" cy="105" r="53" fill="url(#wash)"/>\n</svg>';

export const svgSettings = [
  flag('comments', 'Remove comments', true), flag('metadata', 'Remove metadata', true), flag('titles', 'Remove title and description'),
  flag('editorData', 'Remove editor data', true), flag('emptyGroups', 'Remove empty groups', true),
  flag('space', 'Collapse markup whitespace', true), flag('dimensions', 'Remove width and height while keeping viewBox'),
  pick('precision', 'Number precision', ['Off', '1', '2', '3', '5']), pick('scale', 'PNG scale', ['1×', '2×', '3×', '4×', '8×']),
  num('width', 'Custom PNG width (px)', 0, 0, 8192),
];
const parseSvg = source => {
  check(source.trim(), 'Choose a file or paste SVG markup.');
  check(source.length <= 4000000, 'Use SVG markup under four million characters.');
  check(!/<!DOCTYPE/i.test(source), 'Remove the document type declaration before loading this SVG.');
  const doc = new DOMParser().parseFromString(source, 'image/svg+xml');
  const root = doc.documentElement;
  check(root.localName === 'svg' && !doc.querySelector('parsererror'), 'Choose a well-formed SVG.');
  if (!root.namespaceURI) return new DOMParser().parseFromString(source.replace(/<svg(?=[\s/>])/, '<svg xmlns="' + svgNs + '"'), 'image/svg+xml');
  check(root.namespaceURI === svgNs, 'Choose a document in the SVG namespace.');
  return doc;
};

function numberInPx(value) {
  const match = /^(\+?(?:\d*\.?\d+)(?:e[+-]?\d+)?)(px|pt|pc|mm|cm|in)?$/i.exec(value?.trim() ?? '');
  const multiplier = { pt: 4 / 3, pc: 16, mm: 96 / 25.4, cm: 96 / 2.54, in: 96 };
  return match ? Number(match[1]) * (multiplier[match[2]?.toLowerCase()] ?? 1) : null;
}
function viewDimensions(root) {
  const viewBox = root.getAttribute('viewBox')?.trim().split(/[\s,]+/).map(Number);
  const valid = viewBox?.length === 4 && viewBox.every(Number.isFinite) && viewBox[2] > 0 && viewBox[3] > 0;
  const width = numberInPx(root.getAttribute('width'));
  const height = numberInPx(root.getAttribute('height'));
  return { width: width || (height && valid ? height * viewBox[2] / viewBox[3] : valid ? viewBox[2] : 300),
    height: height || (width && valid ? width * viewBox[3] / viewBox[2] : valid ? viewBox[3] : 150),
    viewBox: valid ? viewBox : null };
}
const remote = value => /^(?:data:|https?:|javascript:|vbscript:|ftp:|file:|blob:|\/\/)/i.test(value.trim());
const cssReference = value => [...value.matchAll(/url\(['"]?\s*([^)'"]+)/gi)].some(([, path]) => !/^#[\w:.-]+$/.test(path.trim()));
const blockedNames = new Set(['script', 'foreignObject', 'style', 'iframe', 'audio', 'video', 'animate', 'animateMotion', 'animateTransform', 'set', 'discard']);
const linkAttrs = new Set(['href', 'src', 'xlink:href', 'xml:base']);

function inspected(doc, sourceLength, resultLength, removed) {
  const counts = new Map();
  const references = [];
  let unsafe = 0;
  for (const node of doc.querySelectorAll('*')) {
    counts.set(node.localName, (counts.get(node.localName) ?? 0) + 1);
    const triggers = Array.from(node.attributes).filter(attr => /^on/i.test(attr.name) || cssReference(attr.value) || (linkAttrs.has(attr.name) && !attr.value.startsWith('#')));
    if (triggers.length || blockedNames.has(node.localName)) unsafe++;
    for (const attr of triggers) if (remote(attr.value) || cssReference(attr.value)) references.push(node.localName + ' ' + attr.name + ' = ' + attr.value.slice(0, 160));
  }
  const size = viewDimensions(doc.documentElement);
  return {
    width: size.width, height: size.height, viewBox: size.viewBox?.join(' ') ?? null,
    widthAttribute: doc.documentElement.getAttribute('width'), heightAttribute: doc.documentElement.getAttribute('height'),
    originalBytes: sourceLength, optimizedBytes: resultLength, removedForPreview: removed, activeOrExternalElements: unsafe,
    elements: Object.fromEntries([...counts].sort((a, b) => b[1] - a[1])), externalReferences: references.slice(0, 100),
  };
}
const bytes = value => new Blob([value]).size;
const svgSerializer = () => new XMLSerializer();

export async function processSvg(source, config, optimize = true) {
  const original = parseSvg(source);
  const dimensions = viewDimensions(original.documentElement);
  const doc = original.cloneNode(true);
  const root = doc.documentElement;
  const comments = [];
  if (!optimize || !config.comments) {
    const cursor = doc.createTreeWalker(root, 128);
    while (cursor.nextNode()) comments.push(cursor.currentNode.data);
  }
  let removed = 0;
  for (const node of [...doc.querySelectorAll('*')]) {
    if (node !== root && (blockedNames.has(node.localName) || node.namespaceURI !== svgNs)) {
      node.remove();
      removed++;
      continue;
    }
    for (const attr of [...node.attributes]) {
      const inlineUnsafe = attr.localName === 'style' && /(?:url\s*\(|\\|@import|expression\s*\()/i.test(attr.value);
      const unsafe = /^on/i.test(attr.name) || inlineUnsafe || cssReference(attr.value) ||
        (linkAttrs.has(attr.name) && !/^#[\w:.-]+$/.test(attr.value.trim()));
      const editor = optimize && config.editorData && (/^(?:data-|xmlns:)/.test(attr.name) && editorNamespaces.test(attr.name + ' ' + attr.value) ||
        editorNamespaces.test(attr.namespaceURI ?? ''));
      if (unsafe || editor) {
        node.removeAttributeNode(attr);
        removed += Number(unsafe);
      }
    }
  }
  if (optimize) {
    if (config.comments || config.space) {
      const cursor = doc.createTreeWalker(doc, (config.comments ? 128 : 0) | (config.space ? 4 : 0));
      const clear = [];
      while (cursor.nextNode()) {
        const node = cursor.currentNode;
        const textContainer = node.parentElement?.closest('text, tspan, title, desc, textPath');
        if (node.nodeType === 8 || (!textContainer && !node.textContent.trim())) clear.push(node);
      }
      clear.forEach(node => node.remove());
    }
    if (config.metadata) doc.querySelectorAll('metadata').forEach(node => node.remove());
    if (config.titles) doc.querySelectorAll('title, desc').forEach(node => node.remove());
    if (config.emptyGroups) [...doc.querySelectorAll('g')].reverse().filter(group => !group.attributes.length && !group.children.length && !group.textContent.trim()).forEach(group => group.remove());
    if (config.dimensions) {
      if (!dimensions.viewBox) root.setAttribute('viewBox', '0 0 ' + dimensions.width + ' ' + dimensions.height);
      root.removeAttribute('width');
      root.removeAttribute('height');
    }
  }
  for (const node of [...doc.childNodes]) if (node.nodeType === 7) node.remove();
  let output;
  if (globalThis.__vipervoid_node?.sanitizeHtml) {
    output = globalThis.__vipervoid_node.sanitizeHtml(svgSerializer().serializeToString(root), {
      USE_PROFILES: { svg: true, svgFilters: true },
      ADD_TAGS: ['metadata'],
      FORBID_TAGS: [...blockedNames],
    });
  } else {
    const { default: purify } = await import('dompurify');
    output = purify.sanitize(svgSerializer().serializeToString(root), {
      USE_PROFILES: { svg: true, svgFilters: true },
      ADD_TAGS: ['metadata'],
      FORBID_TAGS: [...blockedNames],
    });
  }
  if (optimize && config.precision !== 'Off') {
    const precision = Number(config.precision);
    check([1, 2, 3, 5].includes(precision), 'Choose a supported precision.');
    const { optimize: optimizeSvg } = await import('svgo/browser');
    output = optimizeSvg(output, {
      multipass: true, floatPrecision: precision, js2svg: { pretty: !config.space }, plugins: [
        { name: 'cleanupNumericValues', params: { floatPrecision: precision } },
        { name: 'convertPathData', params: { floatPrecision: precision } },
      ],
    }).data;
  }
  if (comments.length) {
    const cleanDoc = parseSvg(output);
    const cleanRoot = cleanDoc.documentElement;
    const firstChild = cleanRoot.firstChild;
    for (const comment of comments) cleanRoot.insertBefore(cleanDoc.createComment(comment), firstChild);
    output = svgSerializer().serializeToString(cleanRoot);
  }
  const report = inspected(original, bytes(source), bytes(output), removed);
  const blob = new Blob([output], { type: 'image/svg+xml' });
  return { text: output, blob, preview: blob, report, dimensions, filename: optimize ? 'optimized.svg' : 'preview.svg' };
}

export async function rasterSvg(result, config) {
  const intrinsic = result.dimensions;
  const multiplier = Number.parseInt(config.scale, 10) || 1;
  const width = Math.round(config.width || intrinsic.width * multiplier);
  const height = Math.round(width * intrinsic.height / intrinsic.width);
  check(width >= 1 && height >= 1 && width <= 8192 && height <= 8192 && width * height <= 32e6, 'Choose PNG dimensions up to 8,192 pixels and 32 megapixels.');
  if (globalThis.__vipervoid_node?.loadImage && globalThis.__vipervoid_node?.createCanvas && globalThis.__vipervoid_node?.encodeCanvas) {
    const img = await globalThis.__vipervoid_node.loadImage(result.blob);
    const surface = globalThis.__vipervoid_node.createCanvas(width, height);
    surface.getContext('2d').drawImage(img, 0, 0, width, height);
    const blob = await globalThis.__vipervoid_node.encodeCanvas(surface, 'png', 1);
    return { blob, filename: 'svg-' + width + 'x' + height + '.png' };
  }
  const url = URL.createObjectURL(result.blob);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    canvas.getContext('2d').drawImage(image, 0, 0, width, height);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    check(blob, 'This browser could not encode the PNG.');
    return { blob, filename: 'svg-' + width + 'x' + height + '.png' };
  } finally {
    URL.revokeObjectURL(url);
  }
}

const gets = ({ files, text }) => text?.trim() || files?.at(-1)?.text() || '';
function loadedSvg(id, description) {
  return tool(id, description, svgSettings, async (v, context) => {
    if (id === 'svg-to-png' && context.files?.length > 1) {
      const [{ zip }, { stem }] = await Promise.all([import('fflate'), import('../filetools/shared.js')]);
      const entries = Object.create(null);
      for (const file of context.files) {
        const res = await processSvg(await file.text(), v, true);
        const png = await rasterSvg(res, v);
        entries[stem(file.name) + '.png'] = new Uint8Array(await png.blob.arrayBuffer());
      }
      const zipped = await new Promise((resolve, reject) => zip(entries, { level: 0 }, (e, out) => e ? reject(e) : resolve(out)));
      return { blob: new Blob([zipped], { type: 'application/zip' }), filename: 'svg-to-png.zip' };
    }
    const result = await processSvg(await gets(context), v, id !== 'svg-tools' && id !== 'svg-inspector');
    if (id === 'svg-to-png') return rasterSvg(result, v);
    if (id === 'svg-inspector') return { ...result, text: JSON.stringify(result.report, null, 2) };
    return result;
  }, { accept: ['.svg', 'image/svg+xml'], input: 'both' });
}
export const svgDesign = [
  loadedSvg('svg-tools', 'Preview SVG, inspect its structure, and export SVG or a high-resolution PNG.'),
  loadedSvg('svg-inspector', 'Inspect SVG dimensions, element counts and active or external references.'),
  loadedSvg('svg-optimizer', 'Sanitize SVG and remove optional metadata, whitespace and excessive numeric precision.'),
  loadedSvg('svg-to-png', 'Rasterize local SVG at a preset scale or custom width.'),
];

const element = (parent, tag, text) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  parent.append(node);
  return node;
};
export function svgEditor(id) {
  return (section, context) => {
    const actions = element(section, 'div');
    actions.className = 'button-row';
    const grid = element(section, 'div');
    grid.className = 'field-grid';
    const sourceLabel = element(grid, 'label', 'Original SVG');
    sourceLabel.className = 'input-label';
    const source = element(sourceLabel, 'textarea');
    source.rows = 8;
    source.ariaLabel = 'Original SVG';
    source.placeholder = '<svg …>';
    source.value = context.text || '';
    const panel = element(grid, 'div');
    panel.className = 'design-svg-panel';
    const image = element(panel, 'img');
    image.alt = 'Sanitized SVG preview';
    image.hidden = true;
    const code = element(panel, 'pre');
    code.hidden = true;
    const info = element(section, 'pre');
    info.className = 'design-code';
    const controls = element(section, 'div');
    controls.className = 'field-grid';
    const settings = Object.fromEntries(svgSettings.map(spec => {
      const label = element(controls, 'label', spec.label);
      label.className = 'input-label';
      const node = element(label, spec.type === 'select' ? 'select' : 'input');
      node.ariaLabel = spec.label;
      if (spec.type === 'select') spec.options.forEach(value => { element(node, 'option', value).value = value; });
      else node.type = spec.type;
      if (spec.type === 'checkbox') node.checked = spec.value;
      else node.value = spec.value;
      if (spec.min !== undefined) node.min = spec.min;
      if (spec.max !== undefined) node.max = spec.max;
      return [spec.key, node];
    }));
    settings.precision.value = id === 'svg-optimizer' ? '3' : 'Off';
    const background = element(controls, 'label', 'Preview background');
    background.className = 'input-label';
    const backgroundChoice = element(background, 'select');
    for (const name of ['Transparent', 'Light', 'Dark']) element(backgroundChoice, 'option', name);
    backgroundChoice.onchange = () => panel.dataset.background = backgroundChoice.value.toLowerCase();
    let output, url, revision = 0, timer, active = true, mode = 'Preview';
    const exportButtons = [];
    const read = () => Object.fromEntries(Object.entries(settings).map(([key, node]) => [key, node.type === 'checkbox' ? node.checked : node.type === 'number' ? Number(node.value) : node.value]));
    function show() {
      image.hidden = mode !== 'Preview' || !output;
      code.hidden = mode !== 'Code' || !output;
      code.textContent = output?.text ?? '';
      exportButtons.forEach(node => { node.disabled = !output; });
    }
    async function refresh() {
      const pass = ++revision;
      if (url) URL.revokeObjectURL(url);
      output = url = undefined;
      image.removeAttribute('src');
      show();
      if (!source.value.trim()) {
        panel.setAttribute('aria-busy', 'false');
        info.textContent = 'Choose a local SVG or paste markup.';
        return;
      }
      panel.setAttribute('aria-busy', 'true');
      try {
        const result = await processSvg(source.value, read(), true);
        if (!active || pass !== revision) return;
        output = result;
        url = URL.createObjectURL(result.blob);
        image.src = url;
        const report = result.report;
        const dimensions = report.width + ' × ' + report.height + ' · viewBox ' + (report.viewBox ?? 'unspecified');
        info.textContent = dimensions + '\n' + report.originalBytes + ' → ' + report.optimizedBytes + ' bytes · ' + report.activeOrExternalElements + ' active or external elements\n' +
          Object.entries(report.elements).map(([tag, count]) => tag + ' ' + count).join(' · ') +
          (report.externalReferences.length ? '\n' + report.externalReferences.join('\n') : '');
        show();
        panel.setAttribute('aria-busy', 'false');
        context.setError('');
      } catch (error) {
        if (!active || pass !== revision) return;
        info.textContent = '';
        panel.setAttribute('aria-busy', 'false');
        context.setError(error.message);
      }
    }
    function schedule() {
      output = undefined;
      revision++;
      panel.setAttribute('aria-busy', 'true');
      show();
      clearTimeout(timer);
      timer = setTimeout(refresh, 150);
    }
    function button(name, run) {
      const action = element(actions, 'button', name);
      action.type = 'button';
      action.className = 'button';
      action.onclick = run;
      return action;
    }
    const viewButtons = ['Preview', 'Code'].map(view => button(view, () => {
      mode = view;
      viewButtons.forEach(btn => btn.setAttribute('aria-pressed', btn.textContent === view));
      show();
    }));
    viewButtons[0].setAttribute('aria-pressed', 'true');
    button('Open SVG', context.pickFiles);
    button('Sample SVG', () => {
      source.value = previewSample;
      source.dispatchEvent(new Event('input'));
    });
    exportButtons.push(button('Copy SVG', async () => {
      if (!output) return context.toast('Open a valid SVG first.');
      try {
        await navigator.clipboard.writeText(output.text);
        context.remember();
        context.toast('SVG copied.');
      } catch { context.setError('Clipboard access is unavailable.'); }
    }));
    exportButtons.push(button('Export SVG', () => {
      if (!output) return context.toast('Open a valid SVG first.');
      context.setResult(output);
      context.remember();
    }));
    exportButtons.push(button('Export PNG', async () => {
      if (!output) return context.toast('Open a valid SVG first.');
      try {
        context.setResult(await rasterSvg(output, read()));
        context.remember();
      } catch (error) { context.setError(error.message); }
    }));
    let edited = false;
    source.addEventListener('input', () => { edited = true; context.setText?.(source.value); schedule(); });
    controls.addEventListener('input', schedule);
    const selected = context.intake === 'text' ? undefined : context.files.at(-1);
    selected?.text().then(text => {
      if (!active || edited) return;
      source.value = text;
      refresh();
    }).catch(error => { if (active) context.setError(error.message); });
    refresh();
    return () => {
      active = false;
      clearTimeout(timer);
      if (url) URL.revokeObjectURL(url);
    };
  };
}
