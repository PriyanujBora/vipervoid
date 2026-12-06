import { castCell, csvResult, delimiters, parseTable, tableObjects } from './tables.js';
import { check, choice, download, enabled, field, integer, jsonDownload, make, number, parsedJson, present, utf8 } from './shared.js';

const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const jsonFormats = ['.json', 'application/json', '.txt'];
const json = (id, title, description, operation, fields = []) => make('Data', id, title, description, operation, fields, jsonFormats);
const indentation = number('indent', 'Indent spaces', 2, 0, 10);
const indent = values => integer(values.indent, 0, 10);
const second = field('second', 'Comparison JSON', '', 'textarea');
const sorted = value => Array.isArray(value) ? value.map(sorted) : object(value)
  ? Object.fromEntries(Object.keys(value).sort().map(key => [key, sorted(value[key])])) : value;

export function lexicalJson(source, indentation) {
  const tokens = source.replace(/^\uFEFF/, '').match(/"(?:\\[\s\S]|[^"\\])*"|[{}\[\],:]|[^\s{}\[\],:]+/gu) ?? [];
  if (!indentation) return tokens.join('');
  const unit = typeof indentation === 'number' ? ' '.repeat(indentation) : indentation;
  const indent = depth => '\n' + unit.repeat(depth);
  let depth = 0;
  const pieces = [];
  tokens.forEach((token, index) => {
    const opener = token === '{' || token === '[';
    const closer = token === '}' || token === ']';
    if (closer) {
      depth--;
      if (!['{', '['].includes(tokens[index - 1])) pieces.push(indent(depth));
    }
    pieces.push(token);
    if (opener) {
      depth++;
      if (!['}', ']'].includes(tokens[index + 1])) pieces.push(indent(depth));
    }
    if (token === ',') pieces.push(indent(depth));
    if (token === ':') pieces.push(' ');
  });
  return pieces.join('');
}

function formatJson(text, indent) {
  parsedJson(text);
  return download(lexicalJson(text, indent), 'result.json', 'application/json');
}

const typeOf = value => value === null ? 'null' : Array.isArray(value) ? 'array' : object(value) ? 'object' : Number.isInteger(value) ? 'integer' : typeof value;
export function inferSchema(values) {
  if (!values.length) return {};
  const groups = new Map();
  for (const value of values) {
    const type = typeOf(value);
    if (!groups.has(type)) groups.set(type, []);
    groups.get(type).push(value);
  }
  if (groups.has('number') && groups.has('integer')) groups.delete('integer');
  const schemas = [...groups].map(([type, instances]) => {
    if (type === 'array') return { type, items: inferSchema(instances.flat()) };
    if (type !== 'object') return { type };
    const keys = [...new Set(instances.flatMap(Object.keys))].sort();
    const properties = Object.fromEntries(keys.map(key => [key, inferSchema(instances.filter(item => Object.hasOwn(item, key)).map(item => item[key]))]));
    const required = keys.filter(key => instances.every(item => Object.hasOwn(item, key)));
    return { type, properties, ...(required.length && { required }) };
  });
  return schemas.length === 1 ? schemas[0] : { anyOf: schemas };
}

const schemaDocument = value => ({ $schema: 'https://json-schema.org/draft/2020-12/schema', ...inferSchema([value]) });

function tsType(schema, depth = 0) {
  if (schema.anyOf) return schema.anyOf.map(child => tsType(child, depth)).join(' | ');
  if (schema.type === 'array') return 'Array<' + tsType(schema.items, depth) + '>';
  if (schema.type === 'integer') return 'number';
  if (schema.type !== 'object') return schema.type ?? 'unknown';
  const pad = '  '.repeat(depth);
  const lines = Object.entries(schema.properties).map(([key, child]) =>
    pad + '  ' + (/^[A-Za-z_$][\w$]*$/.test(key) ? key : JSON.stringify(key)) +
    (schema.required?.includes(key) ? '' : '?') + ': ' + tsType(child, depth + 1) + ';');
  return lines.length ? '{\n' + lines.join('\n') + '\n' + pad + '}' : 'Record<string, never>';
}

function tsDocument(data, name = 'Root') {
  if (!/^[A-Za-z_$][\w$]*$/.test(name) || new Set(['type', 'interface', 'class', 'extends', 'number', 'string', 'boolean', 'null', 'unknown', 'any', 'never', 'export', 'default', 'const', 'let', 'var', 'function', 'new']).has(name)) throw new Error('Enter a valid TypeScript declaration name.');
  const schema = inferSchema([data]);
  const body = tsType(schema);
  const code = schema.type === 'object' && body.startsWith('{') ? 'export interface ' + name + ' ' + body : 'export type ' + name + ' = ' + body + ';';
  return download(code + '\n', 'types.ts');
}

const separator = choice('separator', 'Path separator', ['.', '_', '/']);
const escapedKey = (key, separator) => key.replaceAll('~', '~0').replaceAll(separator, '~1');
const unescapedKey = (key, separator) => key.replaceAll('~1', separator).replaceAll('~0', '~');

function flattened(value, arrays = false, separator = '.') {
  const result = Object.create(null);
  function visit(node, path) {
    if ((object(node) || (arrays && Array.isArray(node))) && Object.keys(node).length) {
      for (const [key, child] of Object.entries(node)) visit(child, [...path, escapedKey(key, separator)]);
    } else result[path.join(separator)] = node;
  }
  visit(value, []);
  return result;
}

function unflatten(value, arrays, separator = '.') {
  if (!object(value)) throw new Error('Provide a JSON object with dot-path keys.');
  const entries = Object.entries(value);
  if (!entries.length) return {};
  const isIndex = name => /^(0|[1-9]\d{0,5})$/.test(name);
  const root = arrays && entries.every(([key]) => isIndex(key.split(separator)[0])) ? [] : Object.create(null);
  const branches = new WeakSet([root]);
  for (const [key, item] of entries) {
    const parts = key.split(separator).map(part => unescapedKey(part, separator));
    let target = root;
    parts.forEach((part, i) => {
      if (['__proto__', 'constructor', 'prototype'].includes(part)) throw new Error('Unsupported path segment "' + part + '".');
      if (Array.isArray(target) && !isIndex(part)) throw new Error('Array indices must be between 0 and 999999.');
      const final = i === parts.length - 1;
      if (final && Object.hasOwn(target, part)) throw new Error('Conflicting path "' + key + '".');
      if (!final && !Object.hasOwn(target, part)) {
        target[part] = arrays && isIndex(parts[i + 1]) ? [] : Object.create(null);
        branches.add(target[part]);
      }
      if (final) target[part] = item;
      else if (!branches.has(target[part])) throw new Error('Conflicting path "' + key + '".');
      else target = target[part];
    });
  }
  return root;
}

function rowsOf(data, flatten = false) {
  if (!Array.isArray(data) || !data.length || !data.every(object)) throw new Error('Provide a nonempty JSON array of objects.');
  const records = flatten ? data.map(value => flattened(value)) : data;
  return { headers: [...new Set(records.flatMap(Object.keys))], records };
}

function asCsv(data, flatten, delimiter) {
  const { headers, records } = rowsOf(data, flatten);
  if (!headers.length) throw new Error('At least one field is required.');
  return csvResult(headers, records.map(record => headers.map(key => {
    const item = Object.hasOwn(record, key) ? record[key] : null;
    return item === null ? '' : typeof item === 'object' ? JSON.stringify(item) : item;
  })), delimiter);
}

async function asYaml(data, indentation = 2) {
  const { default: YAML } = await import('yaml');
  return download(YAML.stringify(data, { indent: indentation }), 'result.yaml', 'application/yaml');
}

const dialectSetting = choice('dialect', 'SQL dialect', ['PostgreSQL', 'MySQL', 'MariaDB', 'SQLite', 'SQL Server']);
const tableSetting = field('table', 'Table name', 'records');
const batchSize = number('batch', 'Rows per INSERT', 500, 1, 10000);
const emptyNull = check('emptyNull', 'Convert empty text to NULL');
const sqlCreate = check('create', 'Include CREATE TABLE');

function identifier(name, dialect) {
  if (!name.trim() || name.includes('\u0000')) throw new Error('SQL identifiers require a name with no null characters.');
  if (['MySQL', 'MariaDB'].includes(dialect)) return String.fromCharCode(96) + name.replaceAll(String.fromCharCode(96), String.fromCharCode(96).repeat(2)) + String.fromCharCode(96);
  if (dialect === 'SQL Server') return '[' + name.replaceAll(']', ']]') + ']';
  return '"' + name.replaceAll('"', '""') + '"';
}

function sqlString(text, dialect) {
  if (text.includes('\u0000')) throw new Error('SQL string data cannot contain null characters.');
  const quote = char => "'" + char.replaceAll("'", "''") + "'";
  if (['MySQL', 'MariaDB'].includes(dialect) && text.includes('\\')) {
    const bytes = [...utf8(text)].map(byte => byte.toString(16).padStart(2, '0')).join('');
    return 'CONVERT(0x' + bytes + ' USING utf8mb4)';
  }
  if (dialect === 'PostgreSQL' && text.includes('\\')) return 'E' + quote(text.replaceAll('\\', '\\\\'));
  return (dialect === 'SQL Server' ? 'N' : '') + quote(text);
}

function literal(value, dialect) {
  if (value == null) return 'NULL';
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error('SQL requires finite numeric values.');
    return String(value);
  }
  if (typeof value === 'boolean') return dialect === 'PostgreSQL' ? String(value).toUpperCase() : String(Number(value));
  return sqlString(typeof value === 'string' ? value : JSON.stringify(value), dialect);
}

function asSql({ headers, records }, values, create = false) {
  if (!headers.length) throw new Error('At least one SQL column is required.');
  const name = identifier(values.table, values.dialect);
  const names = headers.map(key => identifier(key, values.dialect));
  const chunks = [];
  const empty = enabled(values.emptyNull);
  const cell = (record, key) => Object.hasOwn(record, key) && !(empty && record[key] === '') ? record[key] : null;
  const requested = integer(values.batch ?? 500, 1, 10000);
  const batch = values.dialect === 'SQL Server' ? Math.min(1000, requested) : requested;
  if (create) {
    const columns = headers.map((key, i) => {
      const types = new Set(records.map(record => cell(record, key)).filter(value => value != null).map(typeOf));
      let type = values.dialect === 'SQL Server' ? 'NVARCHAR(MAX)' : 'TEXT';
      if (types.size && [...types].every(t => t === 'number' || t === 'integer')) {
        const decimalType = { PostgreSQL: 'DOUBLE PRECISION', MySQL: 'DOUBLE', MariaDB: 'DOUBLE', SQLite: 'REAL', 'SQL Server': 'FLOAT' };
        type = types.has('number') ? decimalType[values.dialect] : 'BIGINT';
      }
      if (types.size === 1 && types.has('boolean')) type = { PostgreSQL: 'BOOLEAN', 'SQL Server': 'BIT' }[values.dialect] ?? 'INTEGER';
      return names[i] + ' ' + type;
    });
    chunks.push('CREATE TABLE ' + name + ' (\n  ' + columns.join(',\n  ') + '\n);');
  }
  for (let index = 0; index < records.length; index += batch) {
    const rows = records.slice(index, index + batch).map(record => '(' + headers.map(key =>
      literal(cell(record, key), values.dialect)).join(', ') + ')');
    chunks.push('INSERT INTO ' + name + ' (' + names.join(', ') + ') VALUES\n  ' + rows.join(',\n  ') + ';');
  }
  return download(chunks.join('\n\n') + (chunks.length ? '\n' : ''), 'records.sql', 'application/sql');
}

function validJson(text) {
  try {
    const data = parsedJson(text);
    return { valid: true, type: typeOf(data) };
  } catch (error) {
    return { valid: false, error: error.message };
  }
}

export const defaultMockFields = { id: 'sequence', name: 'name', email: 'email', active: 'boolean', amount: 'decimal', createdAt: 'date' };
const defaultSchema = JSON.stringify(defaultMockFields, null, 2);
const mockSettings = [number('count', 'Record count', 10, 1, 10000), number('seed', 'Seed', 42, 0, 4294967295)];
function randomFor(seed) {
  let state = seed;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
function nameHash(name) {
  let hash = 2166136261;
  for (const char of name) hash = Math.imul(hash ^ char.codePointAt(0), 16777619);
  return hash >>> 0;
}
function makeBuilders(random) {
  const firstNames = ['Ari', 'Dara', 'Enzo', 'Farah', 'Inez', 'Jun', 'Lea', 'Maia', 'Noor', 'Remy', 'Sam', 'Zuri'];
  const lastNames = ['Chen', 'Diaz', 'Dubois', 'Khan', 'Kim', 'Patel', 'Rivera', 'Singh', 'Wang'];
  const pick = options => options[Math.floor(random() * options.length)];
  return {
    sequence: i => i + 1,
    name: () => pick(firstNames) + ' ' + pick(lastNames),
    email: i => 'user-' + (i + 1) + '@example.test',
    boolean: () => random() >= .5,
    integer: () => Math.floor(random() * 10000),
    decimal: () => Number((random() * 1000).toFixed(2)),
    date: () => new Date(Date.UTC(2020, 0, 1 + Math.floor(random() * 3650))).toISOString().slice(0, 10),
    timestamp: () => new Date(Date.UTC(2020, 0, 1) + Math.floor(random() * 3650 * 86400000)).toISOString(),
    city: () => pick(['Berlin', 'Cairo', 'Chicago', 'Lima', 'Oslo', 'Osaka', 'Pune', 'Valencia']),
    country: () => pick(['Brazil', 'Canada', 'Egypt', 'Germany', 'India', 'Japan', 'Kenya', 'Mexico', 'Norway', 'Spain']),
    phone: () => '+1-202-555-01' + String(Math.floor(random() * 100)).padStart(2, '0'),
    username: i => 'user_' + String(i + 1).padStart(4, '0'),
    url: i => 'https://example.test/items/' + (i + 1),
    currency: () => pick(['EUR', 'USD', 'GBP', 'INR', 'JPY']),
    status: () => pick(['pending', 'shipped', 'delivered', 'cancelled']),
    uuid: () => {
      const bytes = Array.from({ length: 16 }, () => Math.floor(random() * 256));
      bytes[6] = bytes[6] & 15 | 64;
      bytes[8] = bytes[8] & 63 | 128;
      return bytes.map((byte, i) => ([4, 6, 8, 10].includes(i) ? '-' : '') + byte.toString(16).padStart(2, '0')).join('');
    },
  };
}

export const mockFieldTypes = [...Object.keys(makeBuilders(() => 0)), 'choice', 'constant'];
export function mockRecords(schema, values) {
  if (!object(schema) || !Object.keys(schema).length) throw new Error('Enter a JSON object mapping column names to generators.');
  if (Object.keys(schema).length > 64) throw new Error('Provide up to 64 fields.');
  const seed = integer(values.seed, 0, 4294967295);
  const columns = Object.entries(schema).map(([name, generator]) => {
    if (!name.trim()) throw new Error('Name every field.');
    const override = object(generator) ? integer(generator.seed ?? 0, 0, 4294967295) : 0;
    const random = randomFor((seed ^ nameHash(name) ^ override) >>> 0);
    const pick = options => options[Math.floor(random() * options.length)];
    const builders = makeBuilders(random);
    if (Array.isArray(generator) && generator.length) return [name, () => pick(generator)];
    const config = object(generator) ? generator : { type: generator };
    const type = config.type;
    const probability = Number(config.nullProbability ?? 0);
    if (!Number.isFinite(probability) || probability < 0 || probability > 1) throw new Error('nullProbability for "' + name + '" must be between 0 and 1.');
    let generate;
    if (type === 'choice' && Array.isArray(config.options) && config.options.length) generate = () => pick(config.options);
    else if (type === 'constant' && Object.hasOwn(config, 'value')) generate = () => config.value;
    else if (['integer', 'decimal'].includes(type) && (config.min !== undefined || config.max !== undefined)) {
      const min = Number(config.min ?? 0), max = Number(config.max ?? 10000);
      if (![min, max].every(Number.isFinite) || min > max || Math.abs(min) > 1e12 || Math.abs(max) > 1e12) throw new Error('Invalid numeric range for "' + name + '".');
      if (type === 'integer' && (!Number.isInteger(min) || !Number.isInteger(max))) throw new Error('An integer field requires integer limits.');
      const precision = integer(config.decimals ?? 2, 0, 8);
      generate = type === 'integer' ? () => Math.floor(random() * (max - min + 1)) + min
        : () => Math.min(max, Math.max(min, Number((random() * (max - min) + min).toFixed(precision))));
    } else if (typeof type === 'string' && Object.hasOwn(builders, type)) generate = builders[type];
    else throw new Error('Unknown generator for "' + name + '". Use ' + Object.keys(builders).join(', ') + ' or a nonempty array of choices.');
    return [name, probability ? i => random() < probability ? null : generate(i) : generate];
  });
  return Array.from({ length: integer(values.count, 1, 10000) }, (_, i) =>
    Object.fromEntries(columns.map(([name, generate]) => [name, generate(i)])));
}

const query = async (data, path) => {
  if (!path.trim().startsWith('$')) throw new Error('Enter a JSONPath expression starting with $.');
  const { JSONPath } = await import('jsonpath-plus');
  return JSONPath({ path, json: data, eval: 'safe' });
};

function convertData(input, values) {
  if (values.direction === 'JSON → CSV') return asCsv(parsedJson(input), enabled(values.flatten), delimiters[values.delimiter]);
  const { headers, rows, issues } = parseTable(input, values.delimiter);
  if (issues.length) throw new Error(issues.slice(0, 8).join('\n'));
  const records = tableObjects(headers, rows, enabled(values.convertTypes) ? castCell : undefined);
  return jsonDownload(enabled(values.nest) ? records.map(record => unflatten(record, false)) : records);
}

const conversion = (direction, delimiter) => [
  choice('direction', 'Direction', ['CSV → JSON', 'JSON → CSV'], direction),
  choice('delimiter', 'Delimiter', ['Auto', ...Object.keys(delimiters)], delimiter),
  check('convertTypes', 'Infer numeric, Boolean and null values'), check('nest', 'Nest dotted CSV headers'),
  check('flatten', 'Flatten nested JSON objects', true),
];

export const structuredTools = [
  json('json-studio', 'JSON Studio', 'Format, validate, query, and convert JSON into schema, YAML, CSV or TypeScript.', async (input, v) => {
    if (v.operation === 'Validate') return present(validJson(input));
    const data = parsedJson(input);
    switch (v.operation) {
      case 'Minify': return download(lexicalJson(input, 0), 'result.json', 'application/json');
      case 'Tree paths': return jsonDownload(flattened(data, true));
      case 'Query': return jsonDownload(await query(data, v.path));
      case 'Schema': return jsonDownload(schemaDocument(data));
      case 'YAML': return asYaml(data);
      case 'CSV': return asCsv(data, true);
      case 'TypeScript': return tsDocument(data);
      case 'Sort keys': return jsonDownload(sorted(data), indent(v));
      default: return download(lexicalJson(input, indent(v)), 'result.json', 'application/json');
    }
  }, [choice('operation', 'Operation', ['Format', 'Validate', 'Minify', 'Tree paths', 'Query', 'Schema', 'YAML', 'CSV', 'TypeScript', 'Sort keys']), indentation, field('path', 'JSONPath', '$')]),
  json('json-formatter', 'JSON Formatter', 'Beautify or minify JSON with configurable indentation.', (input, v) => formatJson(input, indent(v)), [indentation]),
  json('json-validator', 'JSON Validator', 'Check syntax and report the parse error location where available.', input => present(validJson(input))),
  json('json-viewer', 'JSON Viewer', 'Inspect JSON using formatted data or a map of leaf paths.', (input, v) => jsonDownload(enabled(v.paths) ? flattened(parsedJson(input), true) : parsedJson(input)), [check('paths', 'Show leaf paths')]),
  json('json-schema', 'JSON Schema Generator', 'Infer object properties, array items and value types from a sample.', input => jsonDownload(schemaDocument(parsedJson(input)))),
  json('json-diff', 'JSON Diff', 'Compare JSON values independent of object key order.', async (input, v) => {
    const left = JSON.stringify(sorted(parsedJson(input)), null, 2);
    const right = JSON.stringify(sorted(parsedJson(v.second)), null, 2);
    if (left === right) return 'No differences.';
    const { createTwoFilesPatch } = await import('diff');
    return download(createTwoFilesPatch('original.json', 'comparison.json', left + '\n', right + '\n'), 'comparison.diff');
  }, [second]),
  make('Data', 'yaml-json', 'YAML ⇄ JSON', 'Convert between YAML and JSON using local parsers.', async (input, v) => {
    if (v.direction === 'JSON → YAML') return asYaml(parsedJson(input), indent(v) || 2);
    const { default: YAML } = await import('yaml');
    if (v.direction === 'YAML → JSON') return jsonDownload(YAML.parse(input), indent(v));
    const doc = YAML.parseDocument(input);
    if (doc.errors.length) throw new Error(doc.errors.map(error => error.message).join('\n'));
    return download(doc.toString({ indent: indent(v) || 2 }), 'formatted.yaml', 'application/yaml');
  }, [choice('direction', 'Direction', ['YAML → JSON', 'JSON → YAML', 'Format YAML']), indentation], ['.yml', '.yaml', '.json', '.txt']),
  json('json-minifier', 'JSON Minifier', 'Remove insignificant whitespace from a JSON document.', input => formatJson(input, 0)),
  json('json-sort-keys', 'JSON Sort Keys', 'Alphabetize keys recursively without changing array order.', (input, v) => jsonDownload(sorted(parsedJson(input)), indent(v)), [indentation]),
  json('json-flatten', 'JSON Flatten', 'Convert nested JSON to paths with a configurable separator.', (input, v) => jsonDownload(flattened(parsedJson(input), enabled(v.arrays), v.separator), indent(v)), [separator, indentation, check('arrays', 'Flatten arrays')]),
  json('json-unflatten', 'JSON Unflatten', 'Rebuild nested JSON from paths with a configurable separator.', (input, v) => jsonDownload(unflatten(parsedJson(input), enabled(v.arrays), v.separator), indent(v)), [separator, indentation, check('arrays', 'Interpret numeric path segments as array indices')]),
  json('json-escape', 'JSON Escape', 'Encode input text as an escaped JSON string literal.', input => jsonDownload(input, 0)),
  json('json-unescape', 'JSON Unescape', 'Decode a JSON string literal to plain text.', input => {
    const result = parsedJson(input);
    if (typeof result !== 'string') throw new Error('Enter a quoted JSON string literal.');
    return download(result, 'result.txt');
  }),
  json('json-path', 'JSONPath Tester', 'Select values with dot paths, filters, recursive descent or wildcards.', async (input, v) => jsonDownload(await query(parsedJson(input), v.path), indent(v)), [field('path', 'JSONPath expression', '$'), indentation]),
  json('json-to-typescript', 'JSON to TypeScript', 'Infer TypeScript types and interfaces from JSON samples.', (input, v) => tsDocument(parsedJson(input), v.name), [field('name', 'Root type name', 'Root')]),
  ...[
    ['csv-to-json', 'CSV to JSON', 'CSV → JSON', 'Auto'],
    ['json-to-csv', 'JSON to CSV', 'JSON → CSV', 'comma'],
  ].map(([id, title, direction, delimiter]) => make('Data', id, title, 'Convert between CSV and JSON with optional nesting and type detection.', convertData, conversion(direction, delimiter), ['.json', '.csv', '.tsv', '.txt'])),
  make('Data', 'csv-to-sql', 'CSV to SQL INSERT', 'Generate quoted SQL INSERT batches and an optional CREATE TABLE statement.', (input, v) => {
    const { headers, rows, issues } = parseTable(input, v.delimiter);
    if (issues.length) throw new Error(issues.slice(0, 8).join('\n'));
    const records = rows.map(row => Object.fromEntries(headers.map((key, i) => [key, row[i]])));
    return asSql({ headers, records }, v, enabled(v.create));
  }, [tableSetting, dialectSetting, choice('delimiter', 'Input delimiter', ['Auto', 'comma', 'semicolon', 'tab', 'pipe']), batchSize, emptyNull, sqlCreate], ['.csv', '.tsv', '.txt']),
  json('json-to-sql', 'JSON to SQL INSERT', 'Generate SQL INSERT batches from an array of JSON objects.', (input, v) => asSql(rowsOf(parsedJson(input)), v, enabled(v.create)), [tableSetting, dialectSetting, batchSize, emptyNull, sqlCreate]),
  make('Developer', 'sql-insert-generator', 'SQL INSERT Generator', 'Build SQL INSERT batches for five dialects from JSON records.', (input, v) => asSql(rowsOf(parsedJson(input)), v, enabled(v.create)), [tableSetting, dialectSetting, batchSize, emptyNull, sqlCreate], jsonFormats),
  make('Developer', 'sql-in-clause', 'SQL IN Clause Generator', 'Turn a line-separated list or a JSON array of values into a quoted IN clause.', (input, v) => {
    const items = input.trim().startsWith('[') ? parsedJson(input) : input.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    if (!Array.isArray(items) || !items.length || items.some(value => value !== null && typeof value === 'object')) throw new Error('Provide at least one scalar value.');
    return 'IN (' + items.map(value => literal(value, v.dialect)).join(', ') + ')';
  }, [dialectSetting], jsonFormats),
  json('mock-data-generator', 'Mock Data Generator', 'Generate reproducible synthetic records in JSON, CSV, SQL or TypeScript.', (input, v) => {
    const preset = v.preset === 'Orders' ? { orderId: 'sequence', status: 'status', total: 'decimal', currency: 'currency', orderedAt: 'date' } : parsedJson(defaultSchema);
    const data = mockRecords(input.trim() ? parsedJson(input) : preset, v);
    if (v.format === 'CSV') return asCsv(data);
    if (v.format === 'SQL') return asSql(rowsOf(data), v, true);
    if (v.format === 'TypeScript') return tsDocument(data);
    return jsonDownload(data);
  }, [choice('preset', 'Default schema', ['Users', 'Orders']), choice('format', 'Output format', ['JSON', 'CSV', 'SQL', 'TypeScript']), ...mockSettings, tableSetting, dialectSetting]),
  json('mock-csv', 'Mock CSV Generator', 'Generate seeded CSV data. Supply a JSON object of generator names or choice arrays.', (input, v) =>
    asCsv(mockRecords(parsedJson(input.trim() ? input : defaultSchema), v)), mockSettings),
  make('Developer', 'mock-json', 'Mock JSON Generator', 'Generate seeded JSON records from generator names or choice arrays.', (input, v) =>
    jsonDownload(mockRecords(parsedJson(input.trim() ? input : defaultSchema), v)), mockSettings, jsonFormats),
];
