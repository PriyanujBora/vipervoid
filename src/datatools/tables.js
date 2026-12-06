import Papa from 'papaparse';
import { choice, check, download, enabled, field, integer, make, number, present, jsonDownload } from './shared.js';

const formats = ['.csv', '.tsv', '.txt', 'text/csv', 'text/tab-separated-values'];
export const delimiters = { comma: ',', semicolon: ';', tab: '\t', pipe: '|' };
const dialect = choice('inputDelimiter', 'Input delimiter', ['Auto', ...Object.keys(delimiters)]);
const outputDialect = choice('outputDelimiter', 'Output delimiter', Object.keys(delimiters));
const column = field('column', 'Column name or 1-based number');
const csvTool = (id, title, description, fn, settings = []) => make('Data', id, title, description, fn, settings, formats);

export function parseTable(text, requested) {
  if (!text.trim()) throw new Error('Paste or open a delimited table with a header row.');
  const result = Papa.parse(text.replace(/^\uFEFF/, ''), { delimiter: delimiters[requested] ?? '', skipEmptyLines: true });
  const [headers, ...rows] = result.data;
  const issues = result.errors.filter(error => error.code !== 'UndetectableDelimiter').map(error => error.message);
  if (new Set(headers).size < headers.length) issues.push('The header contains duplicate column names.');
  if (headers.some(c => !c.trim())) issues.push('The header contains an empty column name.');
  rows.forEach((row, i) => {
    if (row.length !== headers.length) issues.push('Record ' + (i + 2) + ' has ' + row.length + ' cells, expected ' + headers.length + '.');
  });
  return { headers, rows, issues, delimiter: result.meta.delimiter };
}

function strictTable(text, values) {
  const table = parseTable(text, values.inputDelimiter);
  if (table.issues.length) throw new Error(table.issues.slice(0, 8).join('\n'));
  return table;
}

export function csvResult(headers, rows, delimiter = ',', quote = false, newline = '\r\n', safe = true) {
  const tsv = delimiter === '\t';
  const text = Papa.unparse([headers, ...rows], { delimiter, quotes: quote, newline, escapeFormulae: safe ? /^[=+@\t\r]|^-(?!\d+(?:\.\d+)?(?:e[+-]?\d+)?$)/i : false });
  return download(text, 'table.' + (tsv ? 'tsv' : 'csv'), tsv ? 'text/tab-separated-values;charset=utf-8' : 'text/csv;charset=utf-8');
}

export function tableObjects(headers, rows, cast = x => x) {
  return rows.map(row => Object.fromEntries(headers.map((header, i) => [header, cast(row[i])])));
}

function columnIndex(headers, key) {
  const byName = headers.indexOf(key);
  if (byName >= 0) return byName;
  if (/^\d+$/.test(key)) return integer(key, 1, headers.length) - 1;
  throw new Error('Unknown column "' + key + '". Available columns: ' + headers.join(', '));
}

export function numericStats(numbers) {
  if (!numbers.length) return null;
  const sorted = [...numbers].sort((a, b) => a - b);
  const percentile = p => {
    const position = (sorted.length - 1) * p;
    const low = Math.floor(position);
    return sorted[low] + (sorted[Math.ceil(position)] - sorted[low]) * (position - low);
  };
  const frequencies = new Map();
  let count = 0, mean = 0, m2 = 0, maxFrequency = 0;
  for (const value of sorted) {
    const delta = value - mean;
    count++;
    mean += delta / count;
    m2 += delta * (value - mean);
    const frequency = (frequencies.get(value) ?? 0) + 1;
    frequencies.set(value, frequency);
    maxFrequency = Math.max(maxFrequency, frequency);
  }
  const q1 = percentile(.25), q3 = percentile(.75), iqr = q3 - q1;
  return {
    count, mean, median: percentile(.5), min: sorted[0], max: sorted.at(-1),
    mode: maxFrequency === 1 ? [] : [...frequencies].filter(([, count]) => count === maxFrequency).map(([value]) => value),
    populationVariance: m2 / count, populationStdDev: Math.sqrt(m2 / count),
    sampleVariance: count < 2 ? null : m2 / (count - 1), sampleStdDev: count < 2 ? null : Math.sqrt(m2 / (count - 1)),
    q1, q3, iqr, p10: percentile(.1), p90: percentile(.9), p95: percentile(.95), p99: percentile(.99),
    outliers: sorted.filter(value => value < q1 - 1.5 * iqr || value > q3 + 1.5 * iqr),
  };
}

const finiteNumeric = value => value.trim() && /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(value) && Number.isFinite(Number(value));
export const castCell = value => {
  if (value.trim() === '') return null;
  if (/^(true|false)$/i.test(value)) return value.toLowerCase() === 'true';
  if (finiteNumeric(value) && !/^[-+]?0\d/.test(value) && (!/^[+-]?\d+$/.test(value) || Number.isSafeInteger(Number(value)))) return Number(value);
  return value;
};

function profile({ headers, rows, delimiter }) {
  return {
    rowCount: rows.length, columnCount: headers.length, delimiter,
    columns: headers.map((name, i) => {
      const observed = rows.map(row => row[i]).filter(value => value.trim());
      const distinct = new Map();
      for (const value of observed) distinct.set(value, (distinct.get(value) ?? 0) + 1);
      const types = new Set(observed.map(value => typeof castCell(value)));
      return {
        name, type: types.size === 1 ? [...types][0] : types.size ? 'mixed' : 'empty',
        missing: rows.length - observed.length, unique: distinct.size,
        common: [...distinct].sort((a, b) => b[1] - a[1]).slice(0, 10),
        statistics: types.size === 1 && types.has('number') ? numericStats(observed.map(Number)) : undefined,
      };
    }),
  };
}

function dedupe(rows) {
  const seen = new Set();
  return rows.filter(row => {
    const key = JSON.stringify(row);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function cleanTable({ headers, rows, delimiter }, values) {
  if (enabled(values.trim)) {
    headers = headers.map(c => c.trim());
    rows = rows.map(row => row.map(c => c.trim()));
  }
  if (enabled(values.removeEmpty)) rows = rows.filter(row => row.some(cell => cell.trim()));
  if (enabled(values.dedupe)) rows = dedupe(rows);
  if (values.renameColumn) {
    if (!values.newName.trim()) throw new Error('Enter the new column name.');
    const i = columnIndex(headers, values.renameColumn);
    headers = headers.map((header, index) => index === i ? values.newName : header);
  }
  if (new Set(headers).size < headers.length || headers.some(header => !header.trim())) throw new Error('Column names must be unique and nonblank.');
  return { headers, rows, delimiter };
}

function filterTable({ headers, rows, delimiter }, values) {
  if (values.filterColumn && values.filterValue !== '') {
    const i = columnIndex(headers, values.filterColumn);
    const needle = values.filterValue.toLocaleLowerCase();
    const matches = {
      contains: cell => cell.toLocaleLowerCase().includes(needle),
      equals: cell => cell.toLocaleLowerCase() === needle,
      'starts with': cell => cell.toLocaleLowerCase().startsWith(needle),
      'greater than': cell => finiteNumeric(cell) && Number(cell) > Number(needle),
      'less than': cell => finiteNumeric(cell) && Number(cell) < Number(needle),
    };
    if (values.filterOperator.endsWith('than') && !finiteNumeric(needle)) throw new Error('Enter a number for the selected filter.');
    rows = rows.filter(row => matches[values.filterOperator](row[i]));
  }
  if (values.sortColumn) {
    const i = columnIndex(headers, values.sortColumn);
    const compare = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' }).compare;
    const order = values.sortOrder === 'Descending' ? -1 : 1;
    const numeric = rows.every(row => !row[i].trim() || finiteNumeric(row[i]));
    rows = [...rows].sort((a, b) => {
      if (!a[i].trim() || !b[i].trim()) return Number(Boolean(b[i].trim())) - Number(Boolean(a[i].trim()));
      return order * (numeric ? Number(a[i]) - Number(b[i]) : compare(a[i], b[i]));
    });
  }
  return { headers, rows, delimiter };
}

const cleanSettings = [
  check('trim', 'Trim surrounding whitespace', true), check('removeEmpty', 'Remove blank rows', true),
  check('dedupe', 'Remove duplicate rows', true), field('renameColumn', 'Rename column'), field('newName', 'New column name'),
];
const filterSettings = [
  field('filterColumn', 'Filter column'), choice('filterOperator', 'Filter comparison', ['contains', 'equals', 'starts with', 'greater than', 'less than']),
  field('filterValue', 'Filter value'), field('sortColumn', 'Sort column'), choice('sortOrder', 'Sort order', ['Ascending', 'Descending']),
];
const chartSettings = [
  choice('chart', 'Chart type', ['Bar', 'Line', 'Scatter', 'Histogram', 'Pie']),
  field('x', 'Label or X column'), field('y', 'Value or Y column'), number('bins', 'Histogram bins', 10, 2, 40),
];

function renderChart({ headers, rows }, values) {
  if (!rows.length) throw new Error('At least one row is required to chart.');
  const chart = values.chart;
  const firstNumeric = headers.findIndex((_, i) => rows.every(row => !row[i].trim() || finiteNumeric(row[i])) && rows.some(row => row[i].trim()));
  const x = values.x ? columnIndex(headers, values.x) : 0;
  const y = values.y ? columnIndex(headers, values.y) : firstNumeric;
  if (y < 0) throw new Error('Select a numeric value column.');
  let data = rows.filter(row => finiteNumeric(row[y]) && (chart !== 'Scatter' || finiteNumeric(row[x])))
    .map(row => ({ label: row[x], x: Number(row[x]), y: Number(row[y]) }));
  if (!data.length) throw new Error('There are no numeric values in the selected columns.');
  if (chart === 'Pie') {
    const grouped = new Map();
    for (const row of data) {
      if (row.y < 0) throw new Error('Pie charts require nonnegative values.');
      grouped.set(row.label, (grouped.get(row.label) ?? 0) + row.y);
    }
    data = [...grouped].map(([label, y]) => ({ label, y }));
    if (data.length > 30) throw new Error('Pie charts support at most 30 distinct categories. Filter the table first.');
  }
  if (chart === 'Histogram') {
    const stats = numericStats(data.map(row => row.y));
    const bins = integer(values.bins, 2, 40);
    const width = (stats.max - stats.min) / bins || 1;
    const groups = Array.from({ length: bins }, (_, i) => ({ label: (stats.min + i * width).toPrecision(3), y: 0 }));
    for (const datum of data) groups[Math.min(bins - 1, Math.floor((datum.y - stats.min) / width))].y++;
    data = groups;
  }
  if (data.length > 3000) throw new Error('This chart can show up to 3,000 points. Filter the table or use a histogram.');
  const chartLabel = chart + ' · ' + headers[y];
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  function draw(tag, attrs, content, parent = svg) {
    const node = document.createElementNS(svg.namespaceURI, tag);
    for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
    if (content !== undefined) node.textContent = content;
    parent.append(node);
    return node;
  }
  svg.setAttribute('viewBox', '0 0 760 430');
  svg.setAttribute('width', '760');
  svg.setAttribute('height', '430');
  svg.setAttribute('font-family', 'system-ui, sans-serif');
  draw('rect', { width: 760, height: 430, fill: '#fafafa' });
  draw('text', { x: 32, y: 33, 'font-size': 19, 'font-weight': 700, fill: '#142031' }, chartLabel);
  if (chart === 'Pie') {
    const total = data.reduce((sum, row) => sum + row.y, 0);
    if (!(total > 0)) throw new Error('A pie chart requires a positive total.');
    let angle = -Math.PI / 2;
    data.forEach((row, i) => {
      const hue = 'hsl(' + (i * 137.5 % 360) + ' 57% 45%)';
      const sweep = Math.PI * 2 * row.y / total;
      const point = a => [280 + 140 * Math.cos(a), 220 + 140 * Math.sin(a)].join(' ');
      if (row.y === total) draw('circle', { cx: 280, cy: 220, r: 140, fill: hue });
      else if (row.y > 0) draw('path', { d: ['M 280 220 L', point(angle), 'A 140 140 0', sweep > Math.PI ? 1 : 0, '1', point(angle + sweep), 'Z'].join(' '), fill: hue });
      angle += sweep;
      const legendX = i < 15 ? 450 : 605;
      const legendY = 67 + i % 15 * 22;
      draw('rect', { x: legendX, y: legendY, width: 12, height: 12, fill: hue });
      draw('text', { x: legendX + 17, y: legendY + 10, 'font-size': 10 }, row.label.slice(0, 15) + ' ' + (row.y / total * 100).toFixed(1) + '%');
    });
  } else {
    const bar = chart === 'Bar' || chart === 'Histogram';
    const bounds = numericStats(data.map(row => row.y));
    const min = bar ? Math.min(0, bounds.min) : bounds.min;
    const max = bar ? Math.max(0, bounds.max) : bounds.max;
    const spread = max - min || 1;
    const sy = y => 365 - (y - min) * 302 / spread;
    for (let i = 0; i <= 5; i++) {
      const tick = min + spread * i / 5;
      const y = sy(tick);
      draw('line', { x1: 76, y1: y, x2: 729, y2: y, stroke: '#d7dce0' });
      draw('text', { x: 67, y: y + 4, 'text-anchor': 'end', 'font-size': 11 }, Number(tick.toPrecision(5)));
    }
    const sx = (row, i) => {
      if (chart !== 'Scatter') return 76 + (i + .5) * 653 / data.length;
      return 76 + (row.x - xBounds.min) * 653 / (xBounds.max - xBounds.min || 1);
    };
    const xBounds = chart === 'Scatter' ? numericStats(data.map(row => row.x)) : null;
    if (bar) data.forEach((row, i) => draw('rect', { x: sx(row, i) - 260 / data.length, y: Math.min(sy(row.y), sy(0)), width: 520 / data.length, height: Math.abs(sy(row.y) - sy(0)), fill: '#6956c6' }));
    else if (chart === 'Scatter') data.forEach((row, i) => draw('circle', { cx: sx(row, i), cy: sy(row.y), r: 3, fill: '#6956c6', opacity: .65 }));
    else draw('polyline', { points: data.map((row, i) => sx(row, i) + ',' + sy(row.y)).join(' '), fill: 'none', stroke: '#6956c6', 'stroke-width': 2 });
    if (chart === 'Scatter') {
      for (let i = 0; i <= 5; i++) {
        const value = xBounds.min + (xBounds.max - xBounds.min) * i / 5;
        draw('text', { x: 76 + 653 * i / 5, y: 385, 'text-anchor': 'middle', 'font-size': 10 }, Number(value.toPrecision(5)));
      }
    } else {
      data.forEach((row, i) => {
        if (i % Math.ceil(data.length / 10) === 0) draw('text', { x: sx(row, i), y: 385, 'text-anchor': 'middle', 'font-size': 10 }, row.label.slice(0, 12));
      });
    }
    draw('text', { x: 400, y: 411, 'text-anchor': 'middle', 'font-size': 11 }, chart === 'Histogram' ? headers[y] : headers[x]);
  }
  const blob = new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' });
  return { text: chartLabel + ' · ' + data.length + ' plotted values', filename: 'chart.svg', blob, preview: blob };
}

const tableRun = fn => (input, values) => fn(strictTable(input, values), values);
const resultTable = ({ headers, rows, delimiter }) => csvResult(headers, rows, delimiter);
const formatSettings = [
  check('trim', 'Trim cells'), check('quote', 'Quote all cells'), choice('eol', 'Line endings', ['CRLF', 'LF']),
  check('safe', 'Escape spreadsheet formulas', true),
];
const changeFormat = tableRun((table, v) => {
  const formatted = cleanTable(table, v);
  return csvResult(formatted.headers, formatted.rows, delimiters[v.outputDelimiter] ?? table.delimiter, enabled(v.quote), v.eol === 'LF' ? '\n' : '\r\n', enabled(v.safe));
});

export const tabularTools = [
  csvTool('csv-studio', 'CSV Studio', 'Profile, clean, sort, filter, chart and export delimited tables.', tableRun((table, v) => {
    if (v.operation === 'Profile') return jsonDownload(profile(table));
    if (v.operation === 'Chart') return renderChart(filterTable(table, v), v);
    const filtered = filterTable(v.operation === 'Clean' ? cleanTable(table, v) : table, v);
    if (v.operation === 'JSON') return jsonDownload(tableObjects(filtered.headers, filtered.rows, enabled(v.convertTypes) ? castCell : undefined));
    return csvResult(filtered.headers, filtered.rows, delimiters[v.outputDelimiter]);
  }), [choice('operation', 'Operation', ['Profile', 'CSV', 'Clean', 'JSON', 'Chart']), dialect, outputDialect, check('convertTypes', 'Infer JSON value types'), ...cleanSettings, ...filterSettings, ...chartSettings]),
  csvTool('csv-analyzer', 'CSV Analyzer', 'Profile each column’s inferred type, missing values and statistics.', tableRun(table => jsonDownload(profile(table))), [dialect]),
  csvTool('csv-cleaner', 'CSV Cleaner', 'Trim, deduplicate, remove empty records and rename one column.', tableRun((t, v) => resultTable(cleanTable(t, v))), [dialect, ...cleanSettings]),
  csvTool('csv-chart', 'CSV Charts', 'Create a bar, line, scatter, histogram or pie chart.', tableRun(renderChart), [dialect, ...chartSettings]),
  csvTool('csv-duplicates', 'Duplicate Row Finder', 'Count and export with duplicate rows removed.', tableRun(t => {
    const unique = dedupe(t.rows);
    return { ...resultTable({ ...t, rows: unique }), text: (t.rows.length - unique.length) + ' duplicates removed. ' + unique.length + ' unique rows.' };
  }), [dialect]),
  csvTool('csv-missing', 'Missing Value Analyzer', 'Count empty or whitespace-only cells in every column.', tableRun(t => jsonDownload(profile(t).columns.map(({ name, missing }) => ({
    column: name, missing, percent: t.rows.length ? 100 * missing / t.rows.length : 0,
  })))), [dialect]),
  csvTool('csv-split-column', 'Column Splitter', 'Split one column by a separator and keep other columns.', tableRun((t, v) => {
    const i = columnIndex(t.headers, v.column);
    if (!v.separator) throw new Error('Enter a separator.');
    const parts = t.rows.map(row => row[i].split(v.separator));
    const width = parts.reduce((max, row) => Math.max(max, row.length), 1);
    const names = Array.from({ length: width }, (_, j) => t.headers[i] + '_' + (j + 1));
    if (names.some(name => t.headers.includes(name))) throw new Error('A generated column name already exists.');
    return csvResult([...t.headers.slice(0, i), ...names, ...t.headers.slice(i + 1)], t.rows.map((row, index) => [
      ...row.slice(0, i), ...Array.from({ length: width }, (_, j) => parts[index][j] ?? ''), ...row.slice(i + 1),
    ]), t.delimiter);
  }), [dialect, column, field('separator', 'Separator', ',')]),
  csvTool('csv-merge-columns', 'Column Merger', 'Join selected fields into a new column and optionally remove the originals.', tableRun((t, v) => {
    const ids = [...new Set(v.columns.split(',').map(key => columnIndex(t.headers, key.trim())))];
    if (!v.name.trim() || t.headers.includes(v.name)) throw new Error('Enter a unique output column name.');
    const keep = (_, i) => !enabled(v.remove) || !ids.includes(i);
    return csvResult([...t.headers.filter(keep), v.name], t.rows.map(row => [...row.filter(keep), ids.map(i => row[i]).join(v.separator)]), t.delimiter);
  }), [dialect, field('columns', 'Columns (comma-separated names or numbers)'), field('name', 'New column name', 'merged'), field('separator', 'Join separator', ' '), check('remove', 'Remove original columns')]),
  csvTool('csv-sort-filter', 'Sort & Filter Data', 'Sort by a single column and filter on a comparison.', tableRun((t, v) => resultTable(filterTable(t, v))), [dialect, ...filterSettings]),
  csvTool('tsv-to-csv', 'TSV to CSV', 'Convert tab-separated text to comma-separated CSV.', changeFormat, [{ ...dialect, value: 'tab' }, outputDialect, ...formatSettings]),
  csvTool('csv-to-tsv', 'CSV to TSV', 'Convert comma-separated input to tab-separated text.', changeFormat, [{ ...dialect, value: 'comma' }, { ...outputDialect, value: 'tab' }, ...formatSettings]),
  csvTool('csv-delimiter-converter', 'CSV Delimiter Converter', 'Convert comma, semicolon, tab and pipe delimiters while preserving quoted values.', changeFormat, [dialect, outputDialect, ...formatSettings]),
  csvTool('csv-validator', 'CSV Validator', 'Find parsing errors, ragged records and invalid headers.', (input, v) => {
    const t = parseTable(input, v.inputDelimiter);
    return present({ valid: !t.issues.length, columns: t.headers.length, rows: t.rows.length, issues: t.issues });
  }, [dialect]),
  csvTool('csv-formatter', 'CSV Formatter', 'Normalize line endings, quotes, delimiter and surrounding whitespace.', changeFormat, [
    dialect, choice('outputDelimiter', 'Output delimiter', ['Preserve', ...Object.keys(delimiters)]), ...formatSettings,
  ]),
  ...[
    ['statistics-calculator', 'Statistics Calculator', 'Summarize center, spread, percentiles and outliers.', s => s],
    ['standard-deviation', 'Standard Deviation Calculator', 'Compute sample and population standard deviations and variances.', s => Object.fromEntries(Object.entries(s).filter(([key]) => /count|Variance|StdDev|mean/.test(key)))],
    ['percentile-calculator', 'Percentile Calculator', 'Compute quartiles, IQR and selected percentiles.', s => Object.fromEntries(Object.entries(s).filter(([key]) => /^(q|p\d|iqr|median)/.test(key)))],
  ].map(([id, title, description, select]) => csvTool(id, title, description, input => {
    const values = input.trim().split(/[\s,;]+/).filter(Boolean);
    if (!values.length || values.some(value => !finiteNumeric(value))) throw new Error('Provide finite numbers separated by whitespace, commas or semicolons.');
    return present(select(numericStats(values.map(Number))));
  })),
];
