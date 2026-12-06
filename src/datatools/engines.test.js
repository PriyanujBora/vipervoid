import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { unzipSync } from 'fflate';
import { tabularTools, parseTable, numericStats } from './tables.js';
import { mockRecords, structuredTools } from './structured.js';
import { developerTools } from './developer.js';
import { textTools } from './text.js';
import { securityTools } from './security.js';
import { networkTools } from './network-address.js';
import { workflowTools } from './developer-workflows.js';
import { playgroundTools } from './playgrounds.js';
import { fileTools } from '../filetools/files.js';

const all = [...tabularTools, ...structuredTools, ...developerTools, ...textTools, ...securityTools, ...networkTools, ...workflowTools, ...playgroundTools, ...fileTools.filter(t => ['encrypt-file', 'decrypt-file', 'file-hash', 'hex-viewer', 'mime-lookup'].includes(t.id))];
const tools = new Map(all.map(tool => [tool.id, tool]));
const run = (id, text, values, files) => tools.get(id).run({ text, values, files });
const output = async (...args) => (await run(...args)).text;

test('registry IDs match the published catalog and cover all Data routes', async () => {
  const catalog = JSON.parse(await readFile(new URL('../../docs/catalog.json', import.meta.url), 'utf8'));
  assert.equal(all.length, tools.size);
  for (const { id } of all) assert(catalog.some(entry => entry.id === id), id);
  for (const { id } of catalog.filter(entry => entry.categories.includes('data'))) assert(tools.has(id), id);
});

test('CSV reads quoted multiline values and validates ragged rows', async () => {
  const csv = 'id;message\r\n001;"Hello\r\nworld; ""again"""\r\n002;done';
  const table = parseTable(csv);
  assert.equal(table.delimiter, ';');
  assert.deepEqual(table.rows[0], ['001', 'Hello\r\nworld; "again"']);
  const converted = JSON.parse(await output('csv-to-json', csv, { convertTypes: true }));
  assert.equal(converted[0].id, '001');
  const report = JSON.parse(await output('csv-validator', 'id,name\n1,Pat,Unexpected'));
  assert.equal(report.valid, false);
  assert.match(report.issues[0], /Record 2 has 3 cells/);
});

test('CSV sorts numeric values, filters rows and escapes export formulas', async () => {
  const table = 'name,qty\nFoo,0.9\nBar,2.1\nBaz,0.4';
  const result = await output('csv-sort-filter', table, { sortColumn: 'qty', filterColumn: 'qty', filterOperator: 'less than', filterValue: '2' });
  assert.equal(result, 'name,qty\r\nBaz,0.4\r\nFoo,0.9');
  const csv = await output('json-to-csv', '[{"amount":-2,"value":"=1+2"}]');
  assert.match(csv, /-2,"'=1\+2"/);
  const stats = numericStats([2, 4, 4, 4, 5, 5, 7, 9]);
  assert.equal(stats.mean, 5);
  assert.equal(stats.populationStdDev, 2);
});

test('JSON schema, diffs, filtering and transformations preserve expected semantics', async () => {
  const input = '{"list":[{"v":1,"a":true},{"v":2.5},{"v":3,"a":false}]}';
  const schema = JSON.parse(await output('json-schema', input));
  assert.deepEqual(schema.properties.list.items.required, ['v']);
  assert.equal(schema.properties.list.items.properties.v.type, 'number');
  assert.deepEqual(JSON.parse(await output('json-path', input, { path: '$.list[?(@.v >= 2)].v' })), [2.5, 3]);
  assert.equal(await output('json-diff', '{"a":1,"b":2}', { second: '{"b":2,"a":1}' }), 'No differences.');
  const paths = await output('json-flatten', '{"a.b":{"c~d":1}}');
  assert.equal(await output('json-unflatten', paths), '{\n  "a.b": {\n    "c~d": 1\n  }\n}');
  await assert.rejects(run('json-unflatten', '{"a":1,"a.b":2}'), /Conflicting path/);
});

test('SQL export escapes SQL dialect identifiers and literals', async () => {
  const result = await output('json-to-sql', String.raw`[{"value":"O'Reilly\\journal"}]`, { table: 'a"b' });
  assert.match(result, /INSERT INTO "a""b" \("value"\)/);
  assert.match(result, /E'O''Reilly\\\\journal'/);
  const mysql = await output('json-to-sql', String.raw`[{"value":"O'Reilly\\journal"}]`, { dialect: 'MySQL' });
  assert.match(mysql, /CONVERT\(0x4f275265696c6c795c6a6f75726e616c USING utf8mb4\)/);
});

test('UTF-8, identifier, regex and text operations use their public runners', async () => {
  const input = 'A 🌊 café';
  const encoded = await output('base64', input);
  assert.equal(await output('base64-decode', encoded), input);
  const base32 = await output('base32-encoder', 'foobar');
  assert.equal(base32, 'MZXW6YTBOI======');
  assert.equal(await output('base32-encoder', base32, { direction: 'Decode' }), 'foobar');
  assert.equal(await output('regex-match-extractor', 'a1 b22', { pattern: '\\p{L}(?<digits>\\d+)', group: 'digits' }), '1\n22');
  assert.equal(await output('camel-case', 'HTTP Header tab'), 'httpHeaderTab');
  assert.equal(await output('find-replace', 'a.b a*b', { find: '.', replace: '$&' }), 'a$&b a*b');
  const uuid = await output('uuid-generator', '', { version: 'v7' });
  assert.match(uuid, /^[\da-f]{8}-[\da-f]{4}-7[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/);
});

test('AES-GCM rejects tampering and decrypts files and text exactly', async () => {
  const values = { password: 'some long test phrase' };
  const original = new File([new Uint8Array([1, 2, 255, 0])], 'sample.bin');
  const result = await run('encrypt-file', '', values, [original]);
  const encrypted = new File([result.blob], result.filename);
  const decrypted = await run('decrypt-file', '', values, [encrypted]);
  assert.equal(decrypted.filename, original.name);
  assert.deepEqual(new Uint8Array(await decrypted.blob.arrayBuffer()), new Uint8Array(await original.arrayBuffer()));
  const payload = await output('encrypt-text', 'naïve', values);
  assert.equal(await output('decrypt-text', payload, values), 'naïve');
  await assert.rejects(run('decrypt-text', payload, { password: 'wrong password' }), /Decryption failed/);
  const bytes = new Uint8Array(await result.blob.arrayBuffer());
  bytes[bytes.length - 1] ^= 1;
  await assert.rejects(run('decrypt-file', '', values, [new File([bytes], result.filename)]), /Decryption failed/);
});

test('HMAC, JWT and RFC 6238 authenticator values match expected results', async () => {
  const token = await output('jwt-generator', '{"sub":"example","exp":4000000000}', { key: 'shared' });
  const result = JSON.parse(await output('jwt-decoder', token, { secret: 'shared' }));
  assert.equal(result.signatureVerified, true);
  assert.equal(result.timing.expired, false);
  assert.equal(JSON.parse(await output('jwt-decoder', token, { secret: 'invalid' })).signatureVerified, false);
  const code = JSON.parse(await output('totp-generator', 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ', { time: '59', digits: 8 }));
  assert.equal(code.code, '94287082');
  const hash = await output('hash-generator', 'abc');
  assert.equal(hash, 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
});

test('SSH generator bundles native private key and matching public key names', async () => {
  const result = await run('ssh-key-generator', '', { algorithm: 'Ed25519', comment: 'example' });
  const zip = unzipSync(new Uint8Array(await result.blob.arrayBuffer()));
  assert.equal(result.filename, 'ssh-key-pair.zip');
  assert.match(new TextDecoder().decode(zip.id_ed25519), /^-----BEGIN OPENSSH PRIVATE KEY-----/);
  assert.match(new TextDecoder().decode(zip['id_ed25519.pub']), /^ssh-ed25519 [A-Za-z0-9+/=]+ example/);
});

test('Developer workflows calculate schedules, addresses and local request output', async () => {
  const original = await output('http-client', 'https://example.test/data', { method: 'POST', body: 'content' });
  assert.equal(JSON.parse(original).method, 'POST');
  const curl = await output('curl-converter', 'curl --request POST --header "Content-Type: text/plain" --data-raw "hello" https://example.test/', { target: 'fetch()' });
  assert.match(curl, /"body": "hello"/);
  const preview = await output('http-client', 'https://example.test/data', { operation: 'Inspect mock response', mock: 'HTTP/2 200 OK\r\nContent-Type: application/json\r\n\r\n{"ok":true}' });
  assert.equal(JSON.parse(preview).response.body.ok, true);
  const schedule = JSON.parse(await output('cron-helper', '0 12 * * MON', { zone: 'UTC', start: '2025-01-01T00:00:00Z', count: 1 }));
  assert.equal(schedule.upcoming[0], '2025-01-06T12:00:00.000Z');
  const version = JSON.parse(await output('semver-calculator', '1.2.3', { range: '^1.2.0' }));
  assert.equal(version.satisfies, true);
  assert.equal(version.next.minor, '1.3.0');
  assert.equal(await output('ip-range-to-cidr', '192.0.2.4 - 192.0.2.11'), '192.0.2.4/30\n192.0.2.8/30');
  assert.equal(JSON.parse(await output('ipv6-calculator', '2001:0db8:0:0:0:0:0:1/64')).cidr, '2001:db8::/64');
  assert.equal(JSON.parse(await output('chmod-calculator', 'rwsr-xr-x')).octal, '4755');
});

test('mock records generate deterministic columns and reroll a field independently', async () => {
  const schema = {
    id: 'sequence',
    amount: { type: 'integer', min: 100, max: 1000 },
    locale: { type: 'choice', options: ['en', 'fr'] },
    retired: { type: 'boolean', nullProbability: 1 },
  };
  const values = { seed: 812, count: 10 };
  const original = mockRecords(schema, values);
  assert.deepEqual(mockRecords(schema, values), original);
  assert.equal(original[2].id, 3);
  assert(original.every(row => Number.isInteger(row.amount) && row.amount >= 100 && row.amount <= 1000));
  assert(original.every(row => ['en', 'fr'].includes(row.locale) && row.retired === null));
  const next = mockRecords({ ...schema, amount: { ...schema.amount, seed: 42 } }, values);
  assert.notDeepEqual(original.map(row => row.amount), next.map(row => row.amount));
  assert.deepEqual(original.map(({ amount, ...row }) => row), next.map(({ amount, ...row }) => row));
  const csv = await output('mock-data-generator', JSON.stringify(schema), { ...values, format: 'CSV' });
  assert.equal(csv.split('\r\n')[0], 'id,amount,locale,retired');
  assert.equal(csv.split('\r\n').length, 11);
});
