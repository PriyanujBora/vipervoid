import { createTwoFilesPatch, diffLines } from 'diff';
import { csvResult, parseTable, tabularTools } from './tables.js';
import { defaultMockFields, lexicalJson, mockFieldTypes, mockRecords, structuredTools } from './structured.js';
import { textTools } from './text.js';
import { download, parsedJson, splitLines } from './shared.js';
import './studios.css';

const csv = tabularTools.find(tool => tool.id === 'csv-studio');
const json = structuredTools.find(tool => tool.id === 'json-studio');
const markdown = textTools.find(tool => tool.id === 'markdown-editor');
const mock = structuredTools.find(tool => tool.id === 'mock-data-generator');
const pageSize = 50;

function el(tag, classes, text) {
  const node = document.createElement(tag);
  if (classes) node.className = classes;
  if (text !== undefined) node.textContent = text;
  return node;
}
function button(label, fn, className = '') {
  const node = el('button', 'studio-button ' + className, label);
  node.type = 'button';
  node.addEventListener('click', () => fn(node));
  return node;
}

function inputFor(setting) {
  const control = document.createElement(setting.type === 'select' ? 'select' : setting.type === 'textarea' ? 'textarea' : 'input');
  control.name = setting.key;
  if (control.nodeName === 'SELECT') {
    for (const choice of setting.options) {
      const option = el('option', '', typeof choice === 'string' ? choice : choice.label);
      option.value = typeof choice === 'string' ? choice : choice.value;
      control.append(option);
    }
  } else if (control.nodeName === 'INPUT') {
    control.type = setting.type;
    if (setting.min !== undefined) control.min = setting.min;
    if (setting.max !== undefined) control.max = setting.max;
    if (setting.step !== undefined) control.step = setting.step;
  }
  if (setting.type === 'checkbox') control.checked = setting.value;
  else control.value = setting.value;
  const item = el('label', 'studio-setting');
  item.append(el('span', '', setting.label), control);
  return [item, control];
}

function workerJob(tool, active) {
  return (id, text, values = {}) => new Promise((resolve, reject) => {
    if (typeof Worker === 'undefined' || values.operation === 'Chart') {
      Promise.resolve().then(() => id === 'parse-csv' ? parseTable(text, values.inputDelimiter) : tool.run({ text, values })).then(resolve, reject);
      return;
    }
    const worker = new Worker(new URL('./studio-worker.js', import.meta.url), { type: 'module' });
    active.add(worker);
    const finish = callback => {
      active.delete(worker);
      worker.terminate();
      callback();
    };
    worker.onmessage = ({ data }) => finish(() => data.error ? reject(new Error(data.error)) : resolve(data.result));
    worker.onerror = () => finish(() => reject(new Error('The local data worker stopped unexpectedly.')));
    worker.postMessage({ id, text, values });
  });
}

function base(container, context, tool, sample, label) {
  container.classList.add('data-studio');
  const workers = new Set();
  const source = el('textarea', 'studio-source');
  source.spellcheck = false;
  source.ariaLabel = label;
  source.placeholder = 'Paste ' + label + ' or open a file';
  source.value = context.text || '';
  const sourceLabel = el('div', 'studio-source-panel');
  sourceLabel.append(el('h3', '', label), source);
  const toolbar = el('div', 'studio-toolbar');
  const status = el('div', 'studio-status');
  status.setAttribute('role', 'status');
  toolbar.append(button('Open file', context.pickFiles), button('Load sample', () => {
    source.value = sample;
    source.dispatchEvent(new Event('input'));
  }));
  let loadingFile = false, edited = false;
  source.addEventListener('input', () => {
    if (!loadingFile) {
      edited = true;
      context.setText?.(source.value);
    }
  });
  container.append(toolbar);
  let finished = false;
  const selected = context.intake === 'text' ? undefined : context.files.at(-1);
  const ready = selected?.text().then(text => {
    if (!finished && !edited) {
      loadingFile = true;
      source.value = text;
      source.dispatchEvent(new Event('input'));
      loadingFile = false;
    }
  }).catch(error => context.setError(error.message));
  return {
    source, sourceLabel, toolbar, status, ready, run: workerJob(tool, workers),
    cleanup: () => {
      finished = true;
      workers.forEach(worker => worker.terminate());
    },
  };
}

function downloadDirect(result, context) {
  if (!result?.blob) return context.toast('Run an operation before downloading.');
  const url = URL.createObjectURL(result.blob);
  const link = el('a');
  link.href = url;
  link.download = result.filename || 'result.txt';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  context.remember();
}

function readOnlyTable(headers, rows, preview) {
  const scroll = el('div', 'studio-table-scroll');
  const table = el('table', 'studio-table');
  const head = el('thead');
  const row = el('tr');
  headers.forEach(label => row.append(el('th', '', label)));
  head.append(row);
  const body = el('tbody');
  for (const cells of rows) {
    const row = el('tr');
    cells.forEach(value => row.append(el('td', '', value === null ? 'null' : typeof value === 'object' ? JSON.stringify(value) : String(value ?? ''))));
    body.append(row);
  }
  table.append(head, body);
  scroll.append(table);
  preview.append(scroll);
}

export function mountCsvStudio(container, context) {
  const sample = 'name,city,units,price\nAda,Paris,12,4.5\nLin,Oslo,8,8.25\nMo,Rome,21,3.25\nAda,Paris,12,4.5\nZuri,Nairobi,13,5.5\n';
  const ui = base(container, context, csv, sample, 'CSV input');
  const actions = el('div', 'studio-toolbar');
  const grid = el('div', 'studio-grid');
  const preview = el('section', 'studio-preview');
  preview.ariaLabel = 'CSV preview';
  const settings = el('form', 'studio-settings');
  settings.addEventListener('submit', event => event.preventDefault());
  grid.append(ui.sourceLabel, preview);
  container.append(grid, ui.status, actions, settings);
  let operation = 'Preview', current, lastExport, page = 0, pass = 0, timer, dirty = false;
  const controls = new Map();
  const relevant = {
    Preview: ['inputDelimiter'],
    Profile: ['inputDelimiter'],
    Clean: ['inputDelimiter', 'outputDelimiter', 'trim', 'removeEmpty', 'dedupe', 'renameColumn', 'newName'],
    Filter: ['inputDelimiter', 'outputDelimiter', 'filterColumn', 'filterOperator', 'filterValue', 'sortColumn', 'sortOrder'],
    Chart: ['inputDelimiter', 'chart', 'x', 'y', 'bins', 'filterColumn', 'filterOperator', 'filterValue'],
    Export: ['inputDelimiter', 'outputDelimiter', 'convertTypes'],
  };
  for (const setting of csv.fields) {
    const [item, input] = inputFor(setting);
    controls.set(setting.key, { item, input });
    if (setting.key === 'inputDelimiter') input.addEventListener('change', schedule);
  }
  const [exportSetting, exportFormat] = inputFor({ key: 'format', label: 'Export format', type: 'select', options: ['CSV', 'JSON'], value: 'CSV' });
  function drawSettings() {
    settings.replaceChildren(...relevant[operation].map(key => controls.get(key).item));
    if (operation === 'Export') settings.prepend(exportSetting);
  }
  const readValues = () => Object.fromEntries([...controls].map(([key, { input }]) => [key, input.type === 'checkbox' ? input.checked : input.value]));

  function drawPreview() {
    preview.replaceChildren(el('h3', '', 'Data preview'));
    if (!current) {
      preview.append(el('p', 'studio-empty', 'Open a CSV or paste data to see an editable table.'));
      return;
    }
    const { headers, rows, issues } = current;
    const pager = el('div', 'studio-toolbar');
    const pages = Math.max(1, Math.ceil(rows.length / pageSize));
    const previous = button('Previous', () => { page--; drawPreview(); });
    previous.disabled = page === 0;
    const next = button('Next', () => { page++; drawPreview(); });
    next.disabled = page + 1 >= pages;
    pager.append(previous, el('span', '', 'Page ' + (page + 1) + ' of ' + pages), next);
    preview.append(pager);
    if (issues.length) preview.append(el('p', 'studio-warning', issues.slice(0, 3).join(' ')));
    const scroll = el('div', 'studio-table-scroll');
    const table = el('table', 'studio-table');
    const head = el('thead'), headRow = el('tr');
    headRow.append(el('th', '', '#'));
    headers.forEach(label => headRow.append(el('th', '', label)));
    head.append(headRow);
    const body = el('tbody');
    const start = page * pageSize;
    rows.slice(start, start + pageSize).forEach((row, rowIndex) => {
      const tr = el('tr');
      tr.append(el('th', '', String(start + rowIndex + 1)));
      const maxColumns = Math.max(headers.length, row.length);
      for (let index = 0; index < maxColumns; index++) {
        const cell = el('td');
        const editor = el('textarea', 'studio-cell');
        editor.rows = 1;
        editor.value = row[index] ?? '';
        editor.ariaLabel = 'Row ' + (start + rowIndex + 1) + ', ' + (headers[index] ?? 'column ' + (index + 1));
        editor.disabled = issues.length > 0;
        editor.addEventListener('change', () => {
          current.rows[start + rowIndex][index] = editor.value;
          dirty = true;
          lastExport = undefined;
          ui.status.textContent = 'Cell edited. Export or run an operation to create an updated result.';
        });
        cell.append(editor);
        tr.append(cell);
      }
      body.append(tr);
    });
    table.append(head, body);
    scroll.append(table);
    preview.append(scroll);
  }
  async function load() {
    const generation = ++pass;
    try {
      const table = ui.source.value.trim() ? await ui.run('parse-csv', ui.source.value, readValues()) : null;
      if (pass !== generation) return;
      current = table;
      page = 0;
      dirty = false;
      lastExport = undefined;
      drawPreview();
      ui.status.textContent = table ? table.rows.length + ' records · ' + table.headers.length + ' columns' : '';
      context.setError('');
    } catch (error) {
      if (pass === generation) context.setError(error.message);
    }
  }
  function schedule() {
    pass++;
    current = null;
    lastExport = undefined;
    dirty = false;
    clearTimeout(timer);
    timer = setTimeout(load, 130);
  }
  const navigation = Object.keys(relevant).map(name => button(name, () => {
    operation = name;
    navigation.forEach(btn => btn.setAttribute('aria-pressed', btn.textContent === name));
    drawSettings();
  }));
  navigation[0].setAttribute('aria-pressed', 'true');
  actions.append(...navigation, button('Run', async () => {
    if (operation === 'Preview') return load();
    const values = readValues();
    const text = dirty && current ? csvResult(current.headers, current.rows, current.delimiter, false, '\r\n', false).text : ui.source.value;
    values.operation = operation === 'Filter' ? 'CSV' : operation === 'Export' ? exportFormat.value : operation;
    if (operation === 'Chart') {
      values.sortColumn = '';
    } else if (operation !== 'Filter') {
      values.filterColumn = '';
      values.sortColumn = '';
    }
    try {
      lastExport = await ui.run(csv.id, text, values);
      context.setResult(lastExport);
      context.remember();
    } catch (error) {
      context.setError(error.message);
    }
  }, 'studio-primary'));
  ui.toolbar.append(button('Download', () => downloadDirect(lastExport, context)));
  drawSettings();
  drawPreview();
  ui.source.addEventListener('input', schedule);
  if (ui.source.value && !ui.ready) load();
  return () => { clearTimeout(timer); ui.cleanup(); };
}

function treeView(value, parent, key = '$', depth = 0, expanded = false, budget = { nodes: 4000 }) {
  budget.nodes--;
  if (value && typeof value === 'object') {
    const details = el('details', 'studio-tree-node');
    details.open = expanded ? budget.nodes > 0 && depth < 20 : expanded === null ? false : depth < 2;
    const entries = Object.entries(value);
    details.append(el('summary', '', key + ' ' + (Array.isArray(value) ? '[' + entries.length + ']' : '{' + entries.length + '}')));
    let opened = false;
    function show() {
      if (opened || !details.open) return;
      opened = true;
      let index = 0;
      let more;
      function next() {
        more?.remove();
        for (const [child, val] of entries.slice(index, index + 100)) treeView(val, details, child, depth + 1, expanded, budget);
        index += 100;
        if (index < entries.length) {
          more = button('Show next ' + Math.min(100, entries.length - index), next);
          details.append(more);
        }
      }
      next();
    }
    details.addEventListener('toggle', show);
    parent.append(details);
    show();
  } else {
    parent.append(el('div', 'studio-leaf', key + ': ' + JSON.stringify(value)));
  }
}

export function mountJsonStudio(container, context, defaultView = 'Raw') {
  const ui = base(container, context, json, '{\n  "records": [\n    {"id": 1, "name": "Ada", "active": true},\n    {"id": 2, "name": "Lin", "active": false}\n  ]\n}', 'JSON input');
  const controls = el('div', 'studio-toolbar');
  const results = el('div', 'studio-grid');
  const preview = el('section', 'studio-preview');
  preview.ariaLabel = 'JSON output';
  results.append(ui.sourceLabel, preview);
  container.append(controls, results, ui.status);
  const [indentSetting, indent] = inputFor({ key: 'indent', label: 'Indentation', type: 'select', options: ['2 spaces', '4 spaces', 'Tab'], value: '2 spaces' });
  const [sortSetting, sort] = inputFor({ key: 'sort', label: 'Sort keys', type: 'checkbox', value: false });
  const [ndSetting, nd] = inputFor({ key: 'nd', label: 'JSON Lines', type: 'checkbox', value: false });
  const [pathSetting, path] = inputFor({ key: 'path', label: 'JSONPath', type: 'text', value: '$' });
  let mode = defaultView, last, generation = 0, timer, expanded;
  const modes = ['Raw', 'Tree', 'Table', 'Schema', 'YAML', 'CSV', 'Query', 'Validate'];
  const tabs = modes.map(tab => button(tab, () => {
    mode = tab;
    tabs.forEach(btn => btn.setAttribute('aria-pressed', btn.textContent === tab));
    pathSetting.hidden = mode !== 'Query';
    expand.hidden = collapse.hidden = mode !== 'Tree';
    refresh();
  }));
  tabs[modes.indexOf(defaultView)].setAttribute('aria-pressed', 'true');
  pathSetting.hidden = mode !== 'Query';
  const expand = button('Expand all', () => { expanded = true; refresh(); });
  const collapse = button('Collapse all', () => { expanded = null; refresh(); });
  expand.hidden = collapse.hidden = mode !== 'Tree';
  controls.append(...tabs, expand, collapse, indentSetting, sortSetting, ndSetting, pathSetting);
  const sortKeys = data => Array.isArray(data) ? data.map(sortKeys) : data && typeof data === 'object'
    ? Object.fromEntries(Object.keys(data).sort().map(key => [key, sortKeys(data[key])])) : data;
  const spacing = () => indent.value === 'Tab' ? '\t' : Number.parseInt(indent.value, 10);
  function parse() {
    if (nd.checked) {
      return ui.source.value.split(/\r?\n/).flatMap((line, i) => {
        if (!line.trim()) return [];
        try { return [parsedJson(line)]; }
        catch (error) { throw new Error('Line ' + (i + 1) + ': ' + error.message); }
      });
    }
    return parsedJson(ui.source.value);
  }
  async function refresh(minify = false, replaceSource = false) {
    clearTimeout(timer);
    const revision = ++generation;
    last = undefined;
    if (!ui.source.value.trim()) {
      preview.replaceChildren(el('h3', '', 'Output'), el('p', 'studio-empty', 'Paste JSON or open a file to inspect the document.'));
      ui.status.textContent = '';
      context.setError('');
      return;
    }
    try {
      const data = parse();
      const document = sort.checked ? sortKeys(data) : data;
      const rendered = !nd.checked && !sort.checked ? lexicalJson(ui.source.value, minify ? 0 : spacing())
        : JSON.stringify(document, null, minify ? 0 : spacing());
      const simple = ['Raw', 'Tree', 'Table'].includes(mode) || replaceSource;
      const result = simple ? download(rendered, 'document.json', 'application/json')
        : mode === 'Validate' ? download(JSON.stringify({ valid: true, type: Array.isArray(document) ? 'array' : document === null ? 'null' : typeof document }, null, 2), 'validation.json', 'application/json')
        : await ui.run(json.id, JSON.stringify(document), { operation: mode, path: path.value });
      if (revision !== generation) return;
      if (replaceSource) {
        ui.source.value = nd.checked ? document.map(item => JSON.stringify(item)).join('\n') : rendered;
        context.setText?.(ui.source.value);
        context.remember();
      }
      last = result;
      preview.replaceChildren(el('h3', '', mode + ' output'));
      if (replaceSource) preview.append(el('pre', 'studio-output', rendered));
      else if (mode === 'Tree') treeView(document, preview, '$', 0, expanded);
      else if (mode === 'Table') {
        const source = Array.isArray(document) ? document : [document];
        const rows = source.slice(0, 200).map(item => item && typeof item === 'object' ? item : { value: item });
        const keys = [...new Set(rows.flatMap(Object.keys))];
        readOnlyTable(keys, rows.map(row => keys.map(key => Object.hasOwn(row, key) ? row[key] : '')), preview);
        if (source.length > rows.length) preview.append(el('p', '', 'Showing the first 200 records.'));
      } else preview.append(el('pre', 'studio-output', result.text));
      ui.status.textContent = 'Valid ' + (nd.checked ? 'JSON Lines' : 'JSON') + ' · ' + new Blob([ui.source.value]).size + ' input bytes';
      context.setError('');
    } catch (error) {
      if (revision !== generation) return;
      preview.replaceChildren(el('h3', '', 'Output'));
      ui.status.textContent = 'Invalid input';
      context.setError(error.message);
    }
  }
  ui.toolbar.append(
    button('Beautify', () => refresh(false, true)),
    button('Minify', () => refresh(true, true)),
    button('Copy', async () => {
      if (!last) return context.toast('No result to copy.');
      try { await navigator.clipboard.writeText(last.text); context.remember(); context.toast('Copied.'); }
      catch { context.setError('Clipboard permission is unavailable.'); }
    }),
    button('Export', () => downloadDirect(last, context), 'studio-primary'),
  );
  function schedule() {
    generation++;
    clearTimeout(timer);
    timer = setTimeout(refresh, 130);
  }
  ui.source.addEventListener('input', schedule);
  [indent, nd, sort, path].forEach(control => control.addEventListener('input', schedule));
  refresh();
  return () => { clearTimeout(timer); ui.cleanup(); };
}

export function mountMarkdownEditor(container, context) {
  const sample = '# Markdown preview\n\nWrite **bold text**, create lists, or add a code block.\n\n- First item\n- Second item';
  const ui = base(container, context, markdown, sample, 'Markdown source');
  const controls = el('div', 'studio-toolbar');
  const grid = el('div', 'studio-grid');
  const preview = el('section', 'studio-preview');
  const iframe = el('iframe', 'studio-markdown-preview');
  iframe.title = 'Markdown preview';
  iframe.setAttribute('sandbox', '');
  preview.append(el('h3', '', 'Preview'), iframe);
  grid.append(ui.sourceLabel, preview);
  container.append(controls, grid, ui.status);
  let mode = 'Split', last, timer, revision = 0;
  const tabs = ['Editor', 'Split', 'Preview'].map(value => button(value, () => {
    mode = value;
    tabs.forEach(btn => btn.setAttribute('aria-pressed', btn.textContent === mode));
    ui.sourceLabel.hidden = mode === 'Preview';
    preview.hidden = mode === 'Editor';
    grid.classList.toggle('studio-single', mode !== 'Split');
  }));
  tabs[1].setAttribute('aria-pressed', 'true');
  controls.append(...tabs);
  ui.toolbar.append(
    button('Clear', () => {
      ui.source.value = '';
      ui.source.dispatchEvent(new Event('input'));
      ui.source.focus();
    }),
    button('Copy HTML', async () => {
      if (!last) return context.toast('No HTML to copy.');
      try { await navigator.clipboard.writeText(last.text); context.toast('Copied.'); }
      catch { context.setError('Clipboard permission is unavailable.'); }
    }),
    button('Export HTML', () => downloadDirect(last, context)),
    button('Export Markdown', () => downloadDirect(download(ui.source.value, 'document.md', 'text/markdown'), context), 'studio-primary'),
  );
  async function refresh() {
    const id = ++revision;
    try {
      const result = await markdown.run({ text: ui.source.value });
      if (id !== revision) return;
      last = result;
      iframe.srcdoc = "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; style-src 'unsafe-inline'\">" +
        '<style>body{font:16px/1.55 system-ui;margin:1rem;overflow-wrap:anywhere}pre{overflow:auto;padding:.65rem;background:#f5f1fa}th,td{border:1px solid #aaa;padding:.3rem .5rem}table{border-collapse:collapse}</style>' + result.html;
      ui.status.textContent = new Blob([ui.source.value]).size + ' Markdown bytes';
      context.setError('');
    } catch (error) {
      if (id === revision) context.setError(error.message);
    }
  }
  ui.source.addEventListener('input', () => {
    last = undefined;
    revision++;
    clearTimeout(timer);
    timer = setTimeout(refresh, 100);
  });
  refresh();
  return () => {
    revision++;
    clearTimeout(timer);
    ui.cleanup();
  };
}

function normalizeDiff(value) {
  if (Array.isArray(value)) return value.map(normalizeDiff);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.keys(value).sort().map(key => [key, normalizeDiff(value[key])]));
}

function renderSideBySide(changes, target, limit = 1500) {
  const row = (left, right, lnum, rnum, status) => {
    const node = el('tr');
    const append = (content, number, side) => {
      node.append(el('th', '', number === null ? '' : String(number)));
      const cell = el('td', side, content);
      node.append(cell);
    };
    append(left, lnum, status === 'change' && lnum !== null ? 'studio-removed' : '');
    append(right, rnum, status === 'change' && rnum !== null ? 'studio-added' : '');
    target.append(node);
  };
  const offsets = { left: 1, right: 1 };
  let count = 0;
  const lines = chunk => splitLines(chunk.value.replace(/\r?\n$/, ''));
  const group = (left, right, status) => {
    for (let i = 0; i < Math.max(left.length, right.length) && count < limit; i++, count++) {
      const a = left[i], b = right[i];
      row(a ?? '', b ?? '', a === undefined ? null : offsets.left++, b === undefined ? null : offsets.right++, status);
    }
  };
  for (let index = 0; index < changes.length && count < limit; index++) {
    const part = changes[index];
    const next = changes[index + 1];
    if (part.removed && next?.added) {
      group(lines(part), lines(next), 'change');
      index++;
    } else if (part.removed) group(lines(part), [], 'change');
    else if (part.added) group([], lines(part), 'change');
    else {
      const same = lines(part);
      group(same, same, '');
    }
  }
  return count;
}

export function mountDiff(container, context, defaultKind = 'Text / code') {
  const ui = base(container, context, { id: 'diff-checker' }, 'Alpha\nBeta\nGamma\n', 'Original text');
  const comparison = el('textarea', 'studio-source');
  comparison.spellcheck = false;
  comparison.ariaLabel = 'Modified text';
  const updated = el('div', 'studio-source-panel');
  updated.append(el('h3', '', 'Modified text'), comparison);
  const originals = el('div', 'studio-grid');
  originals.append(ui.sourceLabel, updated);
  const options = el('div', 'studio-toolbar');
  const [modeLabel, mode] = inputFor({ key: 'mode', type: 'select', label: 'Compare as', options: ['Text / code', 'JSON (semantic)'], value: defaultKind });
  const [viewLabel, view] = inputFor({ key: 'view', type: 'select', label: 'View', options: ['Side by side', 'Unified'], value: 'Side by side' });
  const [spaceLabel, space] = inputFor({ key: 'space', type: 'checkbox', label: 'Ignore whitespace', value: false });
  const [caseLabel, letterCase] = inputFor({ key: 'casing', type: 'checkbox', label: 'Ignore case', value: false });
  options.append(modeLabel, viewLabel, spaceLabel, caseLabel);
  const output = el('section', 'studio-preview');
  output.ariaLabel = 'Comparison output';
  container.append(originals, options, ui.status, output);
  let timer, last;
  function refresh() {
    clearTimeout(timer);
    last = undefined;
    output.replaceChildren();
    ui.status.textContent = '';
    if (!ui.source.value && !comparison.value) {
      output.append(el('p', 'studio-empty', 'Enter the original and modified text to compare.'));
      context.setError('');
      return;
    }
    try {
      const semantic = mode.value === 'JSON (semantic)';
      const canonical = text => semantic ? JSON.stringify(normalizeDiff(parsedJson(text)), null, 2) + '\n' : text;
      const original = canonical(ui.source.value);
      const modified = canonical(comparison.value);
      if (original.length + modified.length > 4000000) throw new Error('Compare up to four million characters at a time.');
      const diffOptions = { ignoreWhitespace: space.checked, ignoreCase: letterCase.checked, timeout: 250, maxEditLength: 5000 };
      const changes = diffLines(original, modified, diffOptions);
      if (!changes) throw new Error('This comparison is too large or has too many changes to display.');
      const patch = createTwoFilesPatch(semantic ? 'original.json' : 'original.txt', semantic ? 'modified.json' : 'modified.txt', original, modified, '', '', diffOptions);
      if (!patch) throw new Error('Could not create a patch for this comparison.');
      const additions = changes.filter(change => change.added).reduce((sum, change) => sum + change.count, 0);
      const deletions = changes.filter(change => change.removed).reduce((sum, change) => sum + change.count, 0);
      ui.status.textContent = additions || deletions ? additions + ' added · ' + deletions + ' removed' : 'No differences.';
      last = download(patch, 'comparison.diff');
      if (view.value === 'Unified') output.append(el('pre', 'studio-output', patch));
      else {
        const scroll = el('div', 'studio-table-scroll');
        const table = el('table', 'studio-table studio-diff');
        const head = el('thead'), row = el('tr'), body = el('tbody');
        ['Line', 'Original', 'Line', 'Modified'].forEach(title => row.append(el('th', '', title)));
        head.append(row);
        table.append(head, body);
        scroll.append(table);
        output.append(scroll);
        if (renderSideBySide(changes, body) >= 1500) output.append(el('p', '', 'Showing the first 1,500 comparison rows. Export the patch for all changes.'));
      }
      context.setError('');
    } catch (error) {
      context.setError(error.message);
    }
  }
  function schedule() {
    last = undefined;
    clearTimeout(timer);
    timer = setTimeout(refresh, 120);
  }
  const file = el('input');
  file.type = 'file';
  file.accept = '.txt,.js,.ts,.css,.json,.md,.html,.xml,.yaml,.yml,.csv';
  file.hidden = true;
  let comparisonRevision = 0;
  file.addEventListener('change', async () => {
    const pick = file.files[0];
    if (!pick) return;
    const revision = ++comparisonRevision;
    try {
      const source = await pick.text();
      if (revision === comparisonRevision) {
        comparison.value = source;
        refresh();
      }
    } catch (error) { context.setError(error.message); }
    file.value = '';
  });
  ui.toolbar.append(
    button('Open modified file', () => file.click()), file,
    button('Swap', () => {
      [ui.source.value, comparison.value] = [comparison.value, ui.source.value];
      ui.source.dispatchEvent(new Event('input'));
      comparisonRevision++;
      refresh();
    }),
    button('Export patch', () => downloadDirect(last, context), 'studio-primary'),
  );
  const example = ui.toolbar.querySelectorAll('button')[1];
  example.addEventListener('click', () => {
    if (mode.value === 'JSON (semantic)') {
      ui.source.value = '{"name":"Ada","active":false}';
      ui.source.dispatchEvent(new Event('input'));
      comparison.value = '{"active":true,"name":"Ada"}';
    } else comparison.value = 'Alpha\nBeta updated\nDelta\n';
    refresh();
  });
  [ui.source, comparison, mode, view, space, letterCase].forEach(control => control.addEventListener('input', schedule));
  comparison.addEventListener('input', () => comparisonRevision++);
  refresh();
  return () => {
    comparisonRevision++;
    clearTimeout(timer);
    ui.cleanup();
  };
}

const mockNumber = (key, label, value, min, max, step = 1) => ({ key, label, type: 'number', value, min, max, step });
const mockFieldLabel = {
  sequence: 'Row number', name: 'Full name', email: 'Test email address', boolean: 'Boolean', integer: 'Integer',
  decimal: 'Decimal', date: 'Date', timestamp: 'Timestamp', city: 'City', country: 'Country', phone: 'Test phone',
  username: 'Username', url: 'Example URL', currency: 'Currency code', status: 'Order status', uuid: 'UUID',
  choice: 'Choose from options', constant: 'Constant value',
};
const seedValue = () => crypto.getRandomValues(new Uint32Array(1))[0];
const optionalValue = source => {
  try { return JSON.parse(source); }
  catch { return source; }
};

export function mountMockData(container, context, startingFormat = 'JSON') {
  container.classList.add('data-studio');
  const toolbar = el('div', 'studio-toolbar');
  const fieldset = el('fieldset', 'studio-mock-fields');
  fieldset.append(el('legend', '', 'Fields'));
  const fieldRows = el('div', 'studio-mock-list');
  fieldset.append(fieldRows);
  const settings = el('div', 'studio-toolbar');
  const formatTools = el('div', 'studio-toolbar');
  const actions = el('div', 'studio-toolbar');
  const preview = el('section', 'studio-preview');
  preview.ariaLabel = 'Generated table preview';
  preview.append(el('h3', '', 'Generated preview'));
  const summary = el('div', 'studio-status');
  summary.setAttribute('role', 'status');
  container.append(toolbar, fieldset, settings, formatTools, preview, summary, actions);

  const [countLabel, count] = inputFor(mockNumber('count', 'Record count', 10, 1, 10000));
  const [seedLabel, seed] = inputFor(mockNumber('seed', 'Seed', 42, 0, 4294967295));
  const [formatLabel, format] = inputFor({ key: 'format', label: 'Export format', type: 'select', value: startingFormat, options: ['JSON', 'CSV', 'SQL', 'TypeScript'] });
  const [dialectLabel, dialect] = inputFor(mock.fields.find(item => item.key === 'dialect'));
  const [tableLabel, name] = inputFor(mock.fields.find(item => item.key === 'table'));
  const workers = new Set();
  const execute = workerJob(mock, workers);
  let rows = [], changed = false, disposed = false, revision = 0, timer;

  function activeOptions(entry) {
    const type = entry.type.value;
    const numeric = ['integer', 'decimal'].includes(type);
    entry.minimumLabel.hidden = entry.maximumLabel.hidden = !numeric;
    entry.precisionLabel.hidden = type !== 'decimal';
    entry.optionsLabel.hidden = type !== 'choice';
    entry.constantLabel.hidden = type !== 'constant';
  }

  function renumber() {
    rows.forEach((entry, index) => {
      entry.block.setAttribute('aria-label', 'Field ' + (index + 1));
      const rename = (control, label) => {
        control.setAttribute('aria-label', 'Field ' + (index + 1) + ' ' + label);
      };
      rename(entry.title, 'name'); rename(entry.type, 'type'); rename(entry.nulls, 'empty values (%)');
      rename(entry.minimum, 'minimum'); rename(entry.maximum, 'maximum'); rename(entry.precision, 'decimal places');
      rename(entry.options, 'choice options'); rename(entry.constant, 'constant value');
      entry.remove.setAttribute('aria-label', 'Remove field ' + (index + 1));
      entry.reroll.setAttribute('aria-label', 'Reroll field ' + (index + 1));
    });
  }

  function addField(title, generator = 'name') {
    const schema = typeof generator === 'string' ? { type: generator }
      : Array.isArray(generator) ? { type: 'choice', options: generator }
        : generator ?? {};
    const type = mockFieldTypes.includes(schema.type) ? schema.type : 'constant';
    const block = el('div', 'studio-mock-row');
    block.setAttribute('role', 'group');
    const input = (key, label, value, type = 'text') => inputFor({ key, label, value, type });
    const [titleLabel, titleInput] = input('name', 'Name', title);
    const [typeLabel, typeInput] = inputFor({
      key: 'type', label: 'Type', value: type, type: 'select',
      options: mockFieldTypes.map(value => ({ value, label: mockFieldLabel[value] })),
    });
    const [nullLabel, nulls] = inputFor(mockNumber('empty', 'Empty values (%)', (schema.nullProbability ?? 0) * 100, 0, 100, .1));
    const [minimumLabel, minimum] = inputFor(mockNumber('minimum', 'Minimum', schema.min ?? 0, -1e12, 1e12, 'any'));
    const [maximumLabel, maximum] = inputFor(mockNumber('maximum', 'Maximum', schema.max ?? (type === 'decimal' ? 1000 : 10000), -1e12, 1e12, 'any'));
    const [precisionLabel, precision] = inputFor(mockNumber('precision', 'Decimal places', schema.decimals ?? 2, 0, 8));
    const optionsValue = Array.isArray(schema.options) ? schema.options.map(option => JSON.stringify(option)).join('\n') : 'First\nSecond';
    const [optionsLabel, options] = input('options', 'Options, one per line', optionsValue, 'textarea');
    const [constantLabel, constant] = input('constant', 'Constant value', Object.hasOwn(schema, 'value') ? JSON.stringify(schema.value) : '');
    const remove = button('Remove', () => {
      rows = rows.filter(item => item !== entry);
      block.remove();
      renumber();
      schedule();
    });
    const reroll = button('Reroll', () => {
      entry.seed = seedValue();
      schedule();
    });
    const entry = {
      block, title: titleInput, type: typeInput, nulls, minimum, maximum, options, constant, precision,
      minimumLabel, maximumLabel, optionsLabel, constantLabel, precisionLabel, remove, reroll, seed: schema.seed ?? 0,
    };
    block.append(titleLabel, typeLabel, nullLabel, minimumLabel, maximumLabel, precisionLabel, optionsLabel, constantLabel, reroll, remove);
    typeInput.addEventListener('input', () => activeOptions(entry));
    rows.push(entry);
    fieldRows.append(block);
    activeOptions(entry);
    renumber();
  }

  function loadFields(schema) {
    if (!schema || typeof schema !== 'object' || Array.isArray(schema) || !Object.keys(schema).length || Object.keys(schema).length > 64) {
      throw new Error('Use a nonempty JSON object with up to 64 fields.');
    }
    mockRecords(schema, { count: 1, seed: 0 });
    fieldRows.replaceChildren();
    rows = [];
    for (const [title, generator] of Object.entries(schema)) addField(title, generator);
  }

  function readSchema() {
    const defined = new Set();
    return Object.fromEntries(rows.map(entry => {
      const title = entry.title.value.trim();
      if (!title || defined.has(title)) throw new Error('Field names must be unique and nonblank.');
      if (!entry.nulls.value || !entry.nulls.checkValidity()) throw new Error('Empty value percentages must be between 0 and 100.');
      defined.add(title);
      const type = entry.type.value;
      const spec = { type, nullProbability: Number(entry.nulls.value) / 100, seed: entry.seed };
      if (['integer', 'decimal'].includes(type)) {
        if (!entry.minimum.value || !entry.maximum.value || !entry.minimum.checkValidity() || !entry.maximum.checkValidity()) throw new Error('Enter valid minimum and maximum bounds for "' + title + '".');
        spec.min = Number(entry.minimum.value);
        spec.max = Number(entry.maximum.value);
        if (type === 'decimal') {
          if (!entry.precision.value || !entry.precision.checkValidity()) throw new Error('Decimal places must be between 0 and 8.');
          spec.decimals = Number(entry.precision.value);
        }
      }
      if (type === 'choice') spec.options = splitLines(entry.options.value).map(option => option.trim()).filter(Boolean).map(optionalValue);
      if (type === 'constant') spec.value = optionalValue(entry.constant.value);
      return [title, spec];
    }));
  }

  function values() {
    if (!count.value || !count.checkValidity() || !seed.value || !seed.checkValidity()) throw new Error('Enter a count from 1 to 10,000 and an unsigned integer seed.');
    return { count: Number(count.value), seed: Number(seed.value), format: format.value, dialect: dialect.value, table: name.value };
  }

  function refresh() {
    clearTimeout(timer);
    preview.replaceChildren(el('h3', '', 'Generated preview'));
    dialectLabel.hidden = tableLabel.hidden = format.value !== 'SQL';
    try {
      const current = values();
      const schema = readSchema();
      const data = mockRecords(schema, { ...current, count: Math.min(50, current.count) });
      const names = Object.keys(schema);
      readOnlyTable(names, data.map(row => names.map(key => row[key])), preview);
      summary.textContent = data.length + ' of ' + current.count.toLocaleString() + ' records · ' + names.length + ' fields';
      context.setError('');
    } catch (error) {
      summary.textContent = '';
      context.setError(error.message);
    }
  }
  function schedule() {
    changed = true;
    revision++;
    clearTimeout(timer);
    timer = setTimeout(refresh, 100);
  }
  async function exportData(copy) {
    const generation = revision;
    try {
      const result = await execute(mock.id, JSON.stringify(readSchema()), values());
      if (disposed || generation !== revision) return;
      if (copy) {
        await navigator.clipboard.writeText(result.text);
        context.toast('Output copied.');
      } else context.setResult(result);
      context.remember();
      context.setError('');
    } catch (error) {
      if (!disposed && generation === revision) context.setError(error.message);
    }
  }

  toolbar.append(
    button('Import field schema', context.pickFiles),
    button('Add field', () => {
      if (rows.length >= 64) return context.setError('Use up to 64 fields.');
      const names = new Set(rows.map(row => row.title.value));
      let next = rows.length + 1;
      while (names.has('field_' + next)) next++;
      addField('field_' + next);
      schedule();
    }),
    button('New random values', () => {
      seed.value = seedValue();
      rows.forEach(row => { row.seed = 0; });
      schedule();
    }),
  );
  [10, 100, 1000, 10000].forEach(preset => settings.append(button(preset.toLocaleString(), () => {
    count.value = preset;
    schedule();
  })));
  settings.append(countLabel, seedLabel);
  formatTools.append(formatLabel, dialectLabel, tableLabel);
  actions.append(button('Copy output', () => exportData(true)), button('Export data', () => exportData(false), 'studio-primary'));
  [fieldRows, settings, formatTools].forEach(group => group.addEventListener('input', schedule));
  loadFields(defaultMockFields);
  const file = context.intake === 'text' ? undefined : context.files.at(-1);
  const incoming = file ? file.text() : Promise.resolve(context.text || '');
  incoming.then(source => {
    if (disposed || changed || !source.trim()) return;
    try { loadFields(parsedJson(source)); refresh(); }
    catch (error) { context.setError(error.message); }
  }).catch(error => { if (!disposed) context.setError(error.message); });
  refresh();
  return () => {
    disposed = true;
    clearTimeout(timer);
    workers.forEach(worker => worker.terminate());
  };
}
