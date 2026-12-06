import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { families } from './file-free-fixtures.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const server = await createServer({ root, logLevel: 'error', server: { host: '127.0.0.1', port: 0, hmr: false } });
await server.listen();
const origin = 'http://127.0.0.1:' + server.httpServer.address().port;
const existing = [...new Set(Object.values(families).flat().map(fixture => fixture.id))];
let browser;
try {
  const executablePath = process.env.BROWSER_EXECUTABLE;
  browser = await chromium.launch(executablePath ? { executablePath } : { channel: process.env.BROWSER_CHANNEL ?? 'chrome' });
  const context = await browser.newContext({ locale: 'en-US', timezoneId: 'UTC', serviceWorkers: 'block' });
  const external = [], errors = [];
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin === origin && url.pathname.endsWith('/emscripten-module.wasm')) {
      return route.fulfill({
        path: resolve(root, 'node_modules/@jitl/quickjs-wasmfile-release-sync/dist/emscripten-module.wasm'),
        contentType: 'application/wasm',
      });
    }
    if (url.origin === origin || ['blob:', 'data:'].includes(url.protocol)) return route.continue();
    external.push(url.href);
    return route.abort();
  });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(origin);

  const checks = await page.evaluate(async existing => {
    const { tools } = await import('/src/registry.js');
    const byId = new Map(tools.map(tool => [tool.id, tool]));
    const baseline = new Set(existing);
    const rows = [];
    const fixture = (name, value, type = 'text/plain') => new File([value], name, { type, lastModified: 1672531200000 });
    function okay(condition, message) { if (!condition) throw new Error(message); }
    const same = (actual, expected) => okay(JSON.stringify(actual) === JSON.stringify(expected),
      'Expected ' + JSON.stringify(expected) + ', received ' + JSON.stringify(actual)?.slice(0, 250));
    const contains = (text, regex) => okay(regex.test(text), 'Output did not match ' + regex + ': ' + JSON.stringify(text)?.slice(0, 250));
    const text = result => result.text;
    const json = result => JSON.parse(text(result));
    const normalized = result => text(result).replace(/\r\n/g, '\n').trimEnd();
    const bytes = async result => [...new Uint8Array(await result.blob.arrayBuffer())];
    async function run(id, text = '', values = {}, files = []) {
      const processor = byId.get(id);
      okay(typeof processor?.run === 'function', 'Route has no registered processor.');
      let timer;
      try {
        return await Promise.race([
          processor.run({ text, values, files }),
          new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('Fixture timed out.')), 10000); }),
        ]);
      } finally { clearTimeout(timer); }
    }
    const cases = [];
    const add = (id, verify) => cases.push({ id, verify });
    const exact = (id, input, expected, values = {}, files = []) => add(id, async () => same(normalized(await run(id, input, values, files)), expected));
    const pattern = (id, input, expected, values = {}, files = []) => add(id, async () => contains(text(await run(id, input, values, files)), expected));
    const properties = (id, input, expected, values = {}, files = []) => add(id, async () => {
      const actual = json(await run(id, input, values, files));
      for (const [key, value] of Object.entries(expected)) same(actual[key], value);
    });
    const artifact = (id, input, mime, regex, values = {}, files = []) => add(id, async () => {
      const result = await run(id, input, values, files);
      same(result.blob.type.split(';')[0], mime);
      contains(await result.blob.text(), regex);
    });
    const table = 'label,amount\none,1\ntwo,2\nthree,3';
    const dataset = '{"rows":[{"id":1,"live":true},{"id":2}]}';
    properties('csv-studio', table, { rowCount: 3, columnCount: 2 }, { operation: 'Profile' });
    properties('json-studio', dataset, { valid: true }, { operation: 'Validate' });
    add('csv-analyzer', async () => {
      const result = json(await run('csv-analyzer', table));
      same(result.columns.map(col => [col.name, col.type]), [['label', 'string'], ['amount', 'number']]);
      same(result.columns[1].statistics.median, 2);
      same(result.columns[1].statistics.sampleVariance, 1);
    });
    exact('csv-cleaner', 'label,amount\n one ,1\none,1\n two ,2', 'label,amount\none,1\ntwo,2');
    add('csv-chart', async () => {
      const result = await run('csv-chart', table, { chart: 'Bar', x: 'label', y: 'amount' });
      same(result.blob.type, 'image/svg+xml');
      const document = new DOMParser().parseFromString(await result.blob.text(), 'image/svg+xml');
      same(document.querySelectorAll('rect').length, 4);
      okay([...document.querySelectorAll('text')].some(node => node.textContent === 'two'), 'Missing category label.');
    });
    artifact('csv-duplicates', 'label,amount\none,1\none,1\ntwo,2', 'text/csv', /^label,amount\r?\none,1\r?\ntwo,2$/);
    add('csv-missing', async () => {
      const columns = json(await run('csv-missing', 'item,value\nA,\nB,2'));
      same(columns.map(col => [col.column, col.missing, col.percent]), [['item', 0, 0], ['value', 1, 50]]);
    });
    exact('csv-split-column', 'name\nAda Lovelace', 'name_1,name_2\nAda,Lovelace', { column: 'name', separator: ' ' });
    exact('csv-merge-columns', 'first,last\nAda,Lovelace', 'name\nAda Lovelace', { columns: 'first,last', name: 'name', remove: true });
    exact('csv-sort-filter', 'item,qty\nPencil,10\nPen,2\nTape,5', 'item,qty\nPencil,10\nTape,5', { sortColumn: 'qty', sortOrder: 'Descending', filterColumn: 'qty', filterOperator: 'greater than', filterValue: '2' });
    add('csv-to-json', async () => same(json(await run('csv-to-json', 'account.amount\n12', { nest: true, convertTypes: true })), [{ account: { amount: 12 } }]));
    exact('json-to-csv', '[{"item":"Pencil","qty":2}]', 'item,qty\nPencil,2');
    properties('json-viewer', dataset, { 'rows.0.id': 1, 'rows.0.live': true }, { paths: true });
    add('json-schema', async () => {
      const output = json(await run('json-schema', dataset));
      same(output.properties.rows.items.required, ['id']);
      same(output.properties.rows.items.properties.id.type, 'integer');
    });
    exact('json-diff', '{"one":1,"two":2}', 'No differences.', { second: '{"two":2,"one":1}' });
    properties('csv-validator', 'item,qty\nPen,2,extra', { valid: false, columns: 2, rows: 1 });
    exact('csv-formatter', 'item,qty\n Pen ,2', '"item","qty"\n"Pen","2"', { trim: true, quote: true, eol: 'LF' });
    properties('statistics-calculator', '2,4,4,4,5,5,7,9', { mean: 5, median: 4.5, populationStdDev: 2 });
    properties('standard-deviation', '2,4,6', { sampleStdDev: 2, sampleVariance: 4 });
    properties('percentile-calculator', '0,10,20,30,40', { q1: 10, q3: 30, iqr: 20 });
    properties('yaml-json', 'one: true\ntwo: 5', { one: true, two: 5 });
    pattern('csv-to-sql', 'item,qty\nPencil,2', /INSERT INTO "stock" \("item", "qty"\) VALUES\s+\('Pencil', '2'\);/, { table: 'stock' });
    pattern('json-to-sql', '[{"item":"O\'Brien","available":true}]', /VALUES\s+\('O''Brien', TRUE\);/);
    pattern('sql-insert-generator', '[{"title":"note"}]', /INSERT INTO "records" \("title"\) VALUES\s+\('note'\);/);
    exact('sql-in-clause', '["O\'Brien",2,null]', "IN ('O''Brien', 2, NULL)");
    const mock = '{"id":"sequence","amount":{"type":"integer","min":3,"max":3}}';
    add('mock-data-generator', async () => same(json(await run('mock-data-generator', mock, { count: 2 })), [{ id: 1, amount: 3 }, { id: 2, amount: 3 }]));
    exact('mock-csv', mock, 'id,amount\n1,3\n2,3', { count: 2 });
    add('mock-json', async () => same(json(await run('mock-json', mock, { count: 1 })), [{ id: 1, amount: 3 }]));

    properties('regex-tester', 'm1 n22', { matches: 2 }, { pattern: '\\d+' });
    pattern('regex-library', 'Reach fixture@example.test', /"match": "fixture@example.test"/, { preset: 'Email' });
    exact('regex-escape', 'x.y(1)+', 'x\\.y\\(1\\)\\+');
    exact('regex-splitter', 'a,b; c', 'a\nb\n c', { pattern: '[,;]' });
    exact('regex-match-extractor', 'x=4 y=9', '4\n9', { pattern: '\\w=(?<n>\\d+)', group: 'n' });
    for (const id of ['diff-checker', 'text-diff', 'markdown-diff']) artifact(id, 'keep\nold\n', 'text/plain', /^-old\r?\n\+new$/m, { second: 'keep\nnew\n' });
    exact('base64', 'café', 'Y2Fmw6k=');
    exact('base64-decode', 'Y2Fmw6k=', 'café');
    exact('url-encoder', 'a b+c', 'a+b%2Bc', { mode: 'Form value' });
    exact('url-decoder', 'a+b%2Bc', 'a b+c', { mode: 'Form value' });
    exact('html-entities', '<&>é', '&lt;&amp;&gt;&#xe9;', { nonAscii: true });
    exact('html-decode', '&lt;x&gt; &#x1F642;', '<x> 🙂');
    exact('hex-encoder', 'Aé', '41 c3 a9', { spaces: true });
    exact('hex-decoder', '41 c3 a9', 'Aé');
    exact('binary-converter', 'Aé', '01000001 11000011 10101001');
    exact('ascii-converter', '065 195 169', 'Aé', { direction: 'Decode' });
    exact('octal-converter', 'Aé', '101 303 251');
    exact('unicode-converter', '\\u0041\\u{1F642}', 'A🙂', { direction: 'Decode' });
    exact('code-point-converter', 'A🙂', 'U+0041 U+1F642');
    exact('base32-encoder', 'foobar', 'MZXW6YTBOI======');
    exact('rot13', 'vipervoid!', 'ivcreibvq!');
    exact('morse-code', 'SOS HELP', '... --- ... / .... . .-.. .--.');
    add('unicode-inspector', async () => {
      const [row] = json(await run('unicode-inspector', '🙂'));
      same([row.codePoint, row.decimal, row.utf8], ['U+1F642', 128578, 'f0 9f 99 82']);
    });
    properties('timestamp-converter', '1000000000', { seconds: 1000, milliseconds: 1000000, iso: '1970-01-01T00:16:40.000Z' }, { unit: 'Microseconds', zones: '' });
    pattern('sql-formatter', 'select x from y where x=1', /SELECT\s+x\s+FROM\s+y\s+WHERE\s+x\s*=\s*1/i, { keywords: 'Upper' });
    exact('sql-minifier', "SELECT  'one  two' -- remove\n FROM    t;", "SELECT 'one  two' FROM t;");
    pattern('yaml-formatter', 'a:\n   - true\n', /^a:\n  - true/);
    artifact('xml-formatter', '<root><leaf/></root>', 'application/xml', /^<root>\n  <leaf\/>\n<\/root>$/);
    properties('xml-validator', '<root><leaf/></root>', { valid: true, rootElement: 'root' });
    add('cron-helper', async () => {
      const report = json(await run('cron-helper', '0 9 * * MON', { count: 2, start: '2024-01-01T00:00:00Z', zone: 'UTC' }));
      same(report.upcoming, ['2024-01-01T09:00:00.000Z', '2024-01-08T09:00:00.000Z']);
    });
    pattern('http-status', '418', /418\s+\S+/);
    pattern('mime-lookup', '.json', /application\/json/);
    properties('user-agent', 'Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/129.0.0.0 Safari/537.36', { browser: 'Chrome', platform: 'Windows', engine: 'Blink' });
    add('browser-info', async () => {
      const report = json(await run('browser-info'));
      same(report.userAgent, navigator.userAgent);
      same(report.screen.width, screen.width);
      same(report.features.crypto, Boolean(crypto.subtle));
    });
    properties('url-parser', 'https://example.test:8443/notes?a=1#x', { protocol: 'https:', hostname: 'example.test', port: '8443', path: '/notes', fragment: 'x' });
    exact('url-cleaner', 'https://example.test/?gclid=x&keep=y#anchor', 'https://example.test/?keep=y#anchor');
    exact('utm-cleaner', 'https://example.test/?utm_source=x&gclid=y', 'https://example.test/?gclid=y');
    exact('query-string-builder', 'q=a b\nq=3', '?q=a+b&q=3');
    add('query-string-parser', async () => same(json(await run('query-string-parser', '?q=a+b&q=3')), [{ name: 'q', value: 'a b' }, { name: 'q', value: '3' }]));
    exact('utm-builder', 'https://example.test/', 'https://example.test/?utm_source=paper&utm_medium=print&utm_campaign=open', { source: 'paper', medium: 'print', campaign: 'open' });
    add('http-client', async () => {
      const report = json(await run('http-client', 'https://example.invalid/local-only', { operation: 'Inspect mock response', mock: 'HTTP/1.1 201 Created\nContent-Type: application/json\n\n{"result":3}' }));
      same([report.request.url, report.response.status, report.response.body.result], ['https://example.invalid/local-only', 201, 3]);
    });
    pattern('curl-converter', 'curl -X POST --data-raw "hello" https://example.test/', /fetch\("https:\/\/example\.test\/", \{[\s\S]*"method": "POST"[\s\S]*"body": "hello"/);
    pattern('curl-generator', 'https://example.test/', /^curl --request 'POST' --url 'https:\/\/example\.test\/' --header 'Content-Type: text\/plain' --data-raw 'hello'$/, { method: 'POST', headers: 'Content-Type: text/plain', body: 'hello' });
    pattern('fetch-generator', 'https://example.test/', /fetch\("https:\/\/example\.test\/", \{[\s\S]*"method": "POST"[\s\S]*"body": "hello"/, { method: 'POST', body: 'hello' });
    pattern('axios-generator', 'https://example.test/', /import axios from 'axios';[\s\S]*"method": "POST"[\s\S]*"data": "hello"/, { method: 'POST', body: 'hello' });
    pattern('httpie-generator', 'https://example.test/', /^http --ignore-stdin POST 'https:\/\/example\.test\/' --raw 'hello'$/, { method: 'POST', body: 'hello' });
    pattern('http-headers-reference', 'ETag', /^ETag\s+Validator/m);
    pattern('git-commands', 'stage changes', /git add -p/);
    pattern('ascii-table', '', /65\s+41\s+101\s+01000001\s+A/);
    pattern('gitignore-generator', '/secret.txt', /node_modules\/[\s\S]*\/secret\.txt/);
    exact('conventional-commit', 'protect defaults', 'fix(core): protect defaults', { type: 'fix', scope: 'core' });
    exact('git-branch-name', 'Support café links', 'feature/ABC-2-support-cafe-links', { ticket: 'ABC-2' });
    properties('semver-parser', '1.2.3-rc.1+fixture.4', { major: 1, minor: 2, patch: 3, prerelease: ['rc', 1], build: ['fixture', '4'] });
    properties('semver-calculator', '1.2.3', { compare: -1, satisfies: true }, { compare: '1.3.0', range: '^1.2.0' });
    properties('github-url-parser', 'https://github.com/example/example/blob/main/docs/a.md', { owner: 'example', ref: 'main', raw: 'https://raw.githubusercontent.com/example/example/main/docs/a.md' });
    artifact('html-formatter', '<main>   <h1>   Hi   </h1>   </main>', 'text/html', /<main>\s*<h1>Hi<\/h1>\s*<\/main>\n$/);
    exact('html-minifier', '<pre>  keep  </pre><!-- drop --><p>body</p>', '<pre>  keep  </pre><p>body</p>');
    artifact('css-formatter', 'h1{color:red}', 'text/css', /h1 \{\s+color: red;\s+\}/);
    exact('css-minifier', 'h1 { color: red; }', 'h1{color:red}');
    artifact('html-playground', '<h1>Fixture</h1><script>console.log("removed")</script>', 'text/html', /<h1>Fixture<\/h1>$/, { css: 'h1 {color:red}', script: '' });
    artifact('css-playground', 'h1 {color: red}', 'text/html', /h1 \{color: red\}[\s\S]*<h1>Fixture<\/h1>/, { markup: '<h1>Fixture</h1>' });
    pattern('javascript-playground', 'console.log(await Promise.resolve(5)); return 11;', /log: 5\s+Result: 11/);
    properties('subnet-calculator', '192.0.2.22/28', { cidr: '192.0.2.16/28', netmask: '255.255.255.240', broadcast: '192.0.2.31' });
    exact('cidr-splitter', '192.0.2.0/24', '192.0.2.0/25\n192.0.2.128/25', { prefix: 25 });
    exact('ip-range-to-cidr', '192.0.2.4 - 192.0.2.11', '192.0.2.4/30\n192.0.2.8/30');
    properties('ipv6-calculator', '2001:db8:1::1/64', { cidr: '2001:db8:1::/64', firstAddress: '2001:db8:1::' });
    properties('ip-converter', '192.0.2.1', { decimal: '3221225985', hex: '0xc0000201', ipv6Mapped: '::ffff:192.0.2.1' });
    properties('chmod-calculator', 'rwsr-xr-x', { octal: '4755', symbolic: 'rwsr-xr-x' });
    pattern('hex-viewer', '', /00000000\s+00 41 ff\s+\|\.A\.\|/, {}, [fixture('known.bin', new Uint8Array([0,65,255]), 'application/octet-stream')]);
    exact('number-base-converter', '999999999999999999', (999999999999999999n).toString(16));

    for (const id of ['markdown-editor', 'markdown-preview']) artifact(id, '# Fixture\n\n**Bold**', 'text/html', /<h1>Fixture<\/h1>[\s\S]*<strong>Bold<\/strong>/);
    exact('line-numbers', 'first\n\nthird', '7. first\n\n8. third', { start: 7, skip: true });
    add('duplicate-word-finder', async () => {
      const r = json(await run('duplicate-word-finder', 'green green blue'));
      same(r.repeated, [{ word: 'green', count: 2 }]);
      same(r.consecutive, [{ word: 'green', wordNumber: 2 }]);
    });
    add('repeated-phrase-finder', async () => same(json(await run('repeated-phrase-finder', 'blue sky, blue sky', { words: 2 })), [{ phrase: 'blue sky', count: 2 }]));
    add('shuffle-lines', async () => same(normalized(await run('shuffle-lines', 'red\nred\nblue\ngreen')).split('\n').sort(), ['blue','green','red','red']));
    exact('fancy-text-generator', 'Ai9', '𝐀𝐢𝟗', { style: 'Bold' });
    exact('bold-text-generator', 'Ai9', '𝐀𝐢𝟗');
    exact('italic-text-generator', 'Hi', '𝐻𝑖');
    exact('cursive-text-generator', 'Help', 'ℋℯ𝓁𝓅');
    exact('strikethrough-text', 'ab', 'a\u0336b\u0336');
    exact('upside-down-text', 'abc', 'ɔqɐ');
    exact('small-caps-text', 'Abc', 'ᴀʙᴄ');
    exact('bubble-text', 'Ab9', 'Ⓐⓑ⑨');
    exact('text-redactor', 'Send fixture@example.test to Alice.', 'Send [REDACTED] to [REDACTED].', { names: 'Alice' });

    const hash = 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';
    exact('hash-generator', 'abc', hash);
    pattern('file-hash', '', new RegExp('^' + hash + '  sample\\.txt  \\(match\\)$'), { expected: hash }, [fixture('sample.txt', 'abc')]);
    pattern('file-inspector', '', new RegExp('SHA-256: ' + hash + '[\\s\\S]*Text preview\\s+abc'), {}, [fixture('sample.txt', 'abc')]);
    pattern('uuid-generator', '', /^[\da-f]{8}-[\da-f]{4}-7[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/, { version: 'v7' });
    exact('nanoid-generator', '', 'ZZZZZ', { alphabet: 'Z', length: 5 });
    exact('random-string', '', 'ZZZZZ', { preset: 'Custom', alphabet: 'Z', length: 5 });
    pattern('secret-generator', '', /^[0-9a-f]{32}$/, { bytes: 16 });
    pattern('random-hex', '', /^[0-9a-f]{10}$/, { bytes: 5 });
    add('random-base64', async () => same(atob(text(await run('random-base64', '', { bytes: 11 }))).length, 11));
    pattern('pin-generator', '', /^\d{6}\n\d{6}$/, { length: 6, count: 2 });
    pattern('password-generator', '', /^\d{12}\n\n39\.9 bits of entropy per password$/, { length: 12, uppercase: false, lowercase: false, symbols: false });
    pattern('passphrase-generator', '', /^[A-Z][a-z]+(?:-[A-Z][a-z]+){3}\d\n\n\d+\.\d bits of entropy per passphrase$/, { words: 4, digit: true, capitalize: true });
    properties('totp-generator', 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ', { code: '94287082', secondsRemaining: 1 }, { time: '59', digits: 8 });
    const decode = source => Uint8Array.from(atob(source.replace(/-/g, '+').replace(/_/g, '/')), char => char.charCodeAt(0));
    const encoder = new TextEncoder();
    const encode = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const JWT_KEY = 'fixture-key-used-only-in-test';
    const hmac = () => crypto.subtle.importKey('raw', encoder.encode(JWT_KEY), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
    const signedData = encode(encoder.encode('{"alg":"HS256","typ":"JWT"}')) + '.' + encode(encoder.encode('{"sub":"fixture","exp":1}'));
    let signedFixture;
    const knownToken = async () => signedFixture ??= signedData + '.' + encode(await crypto.subtle.sign('HMAC', await hmac(), encoder.encode(signedData)));
    for (const id of ['jwt-decoder', 'jwt-inspect']) add(id, async () => {
      const report = json(await run(id, await knownToken(), { secret: JWT_KEY }));
      same([report.claims.sub, report.signatureVerified, report.timing.expired], ['fixture', true, true]);
    });
    add('jwt-generator', async () => {
      const parts = text(await run('jwt-generator', '{"sub":"fixture","exp":1}', { key: JWT_KEY })).split('.');
      same(parts.slice(0, 2).join('.'), signedData);
      okay(await crypto.subtle.verify('HMAC', await hmac(), decode(parts[2]), encoder.encode(signedData)), 'Signature verification failed.');
    });
    const textEncrypted = () => run('encrypt-text', 'Example café🙂', { password: 'fixture passphrase' });
    add('encrypt-text', async () => {
      const a = text(await textEncrypted()), b = text(await textEncrypted());
      okay(a !== b, 'Expected independent randomization.');
      same(text(await run('decrypt-text', a, { password: 'fixture passphrase' })), 'Example café🙂');
    });
    add('decrypt-text', async () => {
      const encrypted = text(await textEncrypted());
      same(text(await run('decrypt-text', encrypted, { password: 'fixture passphrase' })), 'Example café🙂');
      try { await run('decrypt-text', encrypted, { password: 'incorrect' }); }
      catch (error) { contains(error.message, /Decryption failed|incorrect/i); return; }
      throw new Error('Wrong password was accepted.');
    });
    const original = fixture('known.bin', new Uint8Array([0, 65, 128, 255]), 'application/octet-stream');
    const lock = () => run('encrypt-file', '', { password: 'fixture passphrase' }, [original]);
    add('encrypt-file', async () => {
      const result = await lock();
      same(result.filename, 'known.bin.enc');
      okay(result.blob.size > original.size && ![...await bytes(result)].every((value, index) => value === [0,65,128,255][index]), 'File envelope was not encrypted.');
    });
    add('decrypt-file', async () => {
      const result = await lock();
      const encrypted = fixture(result.filename, result.blob, 'application/octet-stream');
      const decoded = await run('decrypt-file', '', { password: 'fixture passphrase' }, [encrypted]);
      same(decoded.filename, original.name);
      same(await bytes(decoded), [0,65,128,255]);
    });
    add('key-pair-generator', async () => {
      const result = json(await run('key-pair-generator', '', { algorithm: 'ECDSA', curve: 'P-256', format: 'JWK' }));
      const descriptor = { name: 'ECDSA', namedCurve: 'P-256' };
      const privateKey = await crypto.subtle.importKey('jwk', result.privateKey, descriptor, false, ['sign']);
      const publicKey = await crypto.subtle.importKey('jwk', result.publicKey, descriptor, false, ['verify']);
      const params = { name: 'ECDSA', hash: 'SHA-256' };
      const message = encoder.encode('independent verification');
      const signature = await crypto.subtle.sign(params, privateKey, message);
      okay(await crypto.subtle.verify(params, publicKey, signature, message), 'The JWK pair does not verify.');
    });
    add('rsa-key-generator', async () => {
      const result = json(await run('rsa-key-generator', '', { format: 'JWK', bits: 2048 }));
      same(result.privateKey.n, result.publicKey.n);
      same(decode(result.publicKey.n).length, 256);
      const descriptor = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
      const privateKey = await crypto.subtle.importKey('jwk', result.privateKey, descriptor, false, ['sign']);
      const publicKey = await crypto.subtle.importKey('jwk', result.publicKey, descriptor, false, ['verify']);
      const message = encoder.encode('known input');
      okay(await crypto.subtle.verify(descriptor, publicKey, await crypto.subtle.sign(descriptor, privateKey, message), message), 'The RSA pair does not verify.');
    });
    add('keyboard-tester', () => {
      const host = document.createElement('div');
      const detach = byId.get('keyboard-tester').mount(host);
      try {
        host.querySelector('button').dispatchEvent(new KeyboardEvent('keydown', { key: 'A', code: 'KeyA', shiftKey: true }));
        const result = JSON.parse(host.querySelector('pre').textContent);
        same([result.key, result.code, result.modifiers.shift], ['A', 'KeyA', true]);
      } finally { detach?.(); }
    });
    const half = document.createElement('canvas');
    half.width = 20;
    half.height = 10;
    const pen = half.getContext('2d');
    pen.fillRect(0, 0, 10, 10);
    pen.fillStyle = '#fff';
    pen.fillRect(10, 0, 10, 10);
    const png = fixture('swatch.png', await new Promise(resolve => half.toBlob(resolve, 'image/png')), 'image/png');
    const pngResult = (id, input, values, width, height) => add(id, async () => {
      const result = await run(id, input, values);
      same(result.blob.type, 'image/png');
      const bitmap = await createImageBitmap(result.blob);
      try { same([bitmap.width, bitmap.height], [width, height]); }
      finally { bitmap.close(); }
    });
    pngResult('placeholder-image', '', { width: 320, height: 240, format: 'png' }, 320, 240);
    pngResult('code-to-image', 'let a = 1;', { width: 480, size: 12 }, 480, 164);
    properties('image-metadata', '', { width: 20, height: 10 }, {}, [png]);
    properties('image-metadata', '', { width: 20, height: 10 }, {}, [png]);
    add('image-to-base64', async () => {
      const value = text(await run('image-to-base64', '', {}, [png]));
      okay(value.startsWith('data:image/png;base64,'), 'Missing PNG data URI.');
      same([...decode(value.split(',')[1])], [...new Uint8Array(await png.arrayBuffer())]);
    });
    exact('image-to-ascii', '', '@@@@@.....\n@@@@@.....\n@@@@@.....', { columns: 10, characters: '@.' }, [png]);
    add('ssh-key-generator', async () => {
      const result = await run('ssh-key-generator', '', { algorithm: 'Ed25519' });
      const file = new Uint8Array(await result.blob.arrayBuffer());
      const decoder = new TextDecoder();
      const zip = new DataView(file.buffer);
      const names = new Map();
      let at = 0;
      while (zip.getUint32(at, true) === 0x04034b50) {
        const method = zip.getUint16(at + 8, true);
        const size = zip.getUint32(at + 18, true);
        const nameLength = zip.getUint16(at + 26, true);
        const extraLength = zip.getUint16(at + 28, true);
        const name = decoder.decode(file.slice(at + 30, at + 30 + nameLength));
        const begin = at + 30 + nameLength + extraLength;
        const compressed = file.slice(begin, begin + size);
        const expanded = method === 8 ? await new Response(new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : decoder.decode(compressed);
        names.set(name, expanded);
        at = begin + size;
      }
      same([...names.keys()].sort(), ['id_ed25519', 'id_ed25519.pub']);
      const key = decode(names.get('id_ed25519').split(/\r?\n/).filter(line => line && !line.startsWith('---')).join(''));
      const take = (source, position = 0) => {
        const view = new DataView(source.buffer, source.byteOffset, source.byteLength);
        return {
          part() {
            const size = view.getUint32(position);
            position += 4;
            const begin = position;
            position += size;
            return source.slice(begin, position);
          },
          readInt() { const value = view.getUint32(position); position += 4; return value; },
        };
      };
      same(decoder.decode(key.slice(0, 15)), 'openssh-key-v1\u0000');
      const outer = take(key, 15);
      same(decoder.decode(outer.part()), 'none');
      same(decoder.decode(outer.part()), 'none');
      same(outer.part().length, 0);
      same(outer.readInt(), 1);
      same([...outer.part()], [...decode(names.get('id_ed25519.pub').split(' ')[1])]);
      const privateBlock = take(outer.part());
      same(privateBlock.readInt(), privateBlock.readInt());
      same(decoder.decode(privateBlock.part()), 'ssh-ed25519');
      const publicBytes = privateBlock.part(), material = privateBlock.part();
      same(material.length, 64);
      same([...material.slice(32)], [...publicBytes]);
      const prefix = new Uint8Array([48,46,2,1,0,48,5,6,3,43,101,112,4,34,4,32]);
      const pkcs8 = new Uint8Array([...prefix, ...material.slice(0, 32)]);
      const privateKey = await crypto.subtle.importKey('pkcs8', pkcs8, { name: 'Ed25519' }, false, ['sign']);
      const publicKey = await crypto.subtle.importKey('raw', publicBytes, { name: 'Ed25519' }, false, ['verify']);
      const message = encoder.encode('independent SSH-key verification');
      okay(await crypto.subtle.verify('Ed25519', publicKey, await crypto.subtle.sign('Ed25519', privateKey, message), message), 'SSH key signature did not verify.');
    });

    for (const { id, verify } of cases) {
      if (baseline.has(id)) throw new Error('Supplemental fixture overlaps the baseline: ' + id);
      if (rows.some(row => row.id === id)) throw new Error('Duplicate supplemental fixture: ' + id);
      try { await verify(); rows.push({ id, status: 'passed' }); }
      catch (error) { rows.push({ id, status: 'failed', message: error.message }); }
    }
    return rows;
  }, existing);
  const failed = checks.filter(check => check.status === 'failed');
  for (const result of failed) console.error(result.id + ': ' + result.message);
  console.log(checks.length - failed.length + '/' + checks.length + ' additional route IDs verified.');
  console.log('Confirmed IDs: ' + checks.filter(check => check.status === 'passed').map(check => check.id).join(' '));
  {
    await mkdir('.audit', { recursive: true });
    await writeFile(process.env.DATA_SMOKE_REPORT ?? '.audit/data-output-smoke.json', JSON.stringify({ checks, external, errors }, null, 2) + '\n');
  }
  assert.deepEqual(external, [], 'Unexpected outbound requests');
  assert.deepEqual(errors, [], 'Uncaught browser errors');
  assert.equal(failed.length, 0);
} finally {
  await browser?.close();
  await server.close();
}
