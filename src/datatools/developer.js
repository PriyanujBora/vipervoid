import { base32Decode, base32Encode, randomFrom } from './security.js';
import { executeRegex } from './regex-operations.js';
import { base64, base64Bytes, check, choice, download, enabled, escapeRegex, field, hex, integer, make, number, parsedJson, present, splitLines, utf8, utf8Text } from './shared.js';

const formats = ['.txt', '.json', '.md', '.css', '.js', '.xml', '.html', '.sql', '.yaml', '.yml'];
const tool = (id, title, description, operation, settings = [], accept = formats, input = 'both') => ({
  ...make('Developer', id, title, description, operation, settings, accept), input,
});
const pattern = field('pattern', 'Pattern');
const flags = field('flags', 'Flags', 'gu');
const operation = choice('operation', 'Operation', ['Match', 'Replace', 'Split', 'Extract']);
const replacement = field('replacement', 'Replacement');
const group = field('group', 'Capture group number or name', '0');
const regexSettings = [pattern, flags];
export function regexRun(input, values, operation) {
  const data = { input, ...values, operation };
  if (typeof Worker === 'undefined') return executeRegex(data);
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./regex-worker.js', import.meta.url), { type: 'module' });
    const timeout = setTimeout(() => {
      worker.terminate();
      reject(new Error('The expression took too long. Simplify it or reduce the input size.'));
    }, 2500);
    function complete(callback) {
      clearTimeout(timeout);
      worker.terminate();
      callback();
    }
    worker.onmessage = ({ data: result }) => complete(() => result.error ? reject(new Error(result.error)) : resolve(result.text));
    worker.onerror = () => complete(() => reject(new Error('The regular expression worker could not run.')));
    worker.postMessage(data);
  });
}

const regexLibrary = {
  Email: String.raw`[\w.!#$%&'*+/=?^{}\u007c~-]+@(?:[\w-]+\.)+[A-Za-z]{2,}`,
  URL: String.raw`https?://[^\s<>"']+`,
  'ISO date': String.raw`\b\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])\b`,
  'Hex color': String.raw`#[A-Fa-f0-9]{3}(?:[A-Fa-f0-9]{3})?\b`,
  UUID: String.raw`\b[0-9a-fA-F]{8}(?:-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}\b`,
  'IPv4 format': String.raw`\b(?:\d{1,3}\.){3}\d{1,3}\b`,
  'Postal code (US)': String.raw`\b\d{5}(?:-\d{4})?\b`,
  'SemVer format': String.raw`\b\d+\.\d+\.\d+(?:-[A-Za-z0-9.-]+)?(?:\+[A-Za-z0-9.-]+)?\b`,
  'HTML tag': String.raw`<\/?[A-Za-z][^>]*>`,
  'Blank line': String.raw`^[ \t]*$`,
  'Time (24-hour)': String.raw`\b(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?\b`,
  'Currency amount': String.raw`[$€£]\s?\d+(?:[.,]\d{2})?`,
};

const direction = choice('direction', 'Direction', ['Encode', 'Decode']);
function byteConverter(input, v, radix, width) {
  if (v.direction === 'Encode') return [...utf8(input)].map(byte => byte.toString(radix).padStart(width, '0')).join(' ');
  const split = input.trim().split(/[\s,]+/).filter(Boolean);
  const values = (split.length === 1 && (radix === 2 || radix === 16) && !/^0x/i.test(split[0])) ? split[0].match(new RegExp('.{1,' + width + '}', 'g')) : split;
  if (values && values.some(token => {
    const digits = radix === 16 ? token.replace(/^0x/i, '') : token;
    return !digits || digits.length > width || [...digits].some(char => {
      const n = Number.parseInt(char, 16);
      return !Number.isInteger(n) || n >= radix;
    }) || Number.parseInt(digits, radix) > 255;
  })) throw new Error('Enter valid byte values in base ' + radix + '.');
  if (values && values.length && split.length === 1 && (radix === 2 || radix === 16) && values.at(-1).length !== width && !/^0x/i.test(split[0])) throw new Error('The input must contain complete bytes.');
  return utf8Text(Uint8Array.from(values ?? [], token => Number.parseInt(token, radix)));
}

const htmlEntities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const htmlEncode = text => text.replace(/[&<>"']/g, char => htmlEntities[char]);
const decodedEntities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', copy: '©', reg: '®', trade: '™', ndash: '–', mdash: '—', hellip: '…', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”' };
function htmlDecode(text) {
  if (typeof document !== 'undefined') {
    const node = document.createElement('textarea');
    node.innerHTML = text.replace(/</g, '&lt;');
    return node.value;
  }
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z0-9]+);/gi, (match, code) => {
    if (/^#x/i.test(code)) return String.fromCodePoint(Number.parseInt(code.slice(2), 16));
    if (code.startsWith('#')) return String.fromCodePoint(Number.parseInt(code.slice(1), 10));
    return decodedEntities[code.toLowerCase()] ?? match;
  });
}

const morseChars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,?/-()=+@';
const morseCodes = '.- -... -.-. -.. . ..-. --. .... .. .--- -.- .-.. -- -. --- .--. --.- .-. ... - ..- ...- .-- -..- -.-- --.. ----- .---- ..--- ...-- ....- ..... -.... --... ---.. ----. .-.-.- --..-- ..--.. -..-. -....- -.--. -.--.- -...- .-.-. .--.-.'.split(' ');
const morseMap = new Map([...morseChars].map((char, index) => [char, morseCodes[index]]));
const morseReverse = new Map([...morseMap].map(([key, value]) => [value, key]));
const morse = (text, v) => v.direction === 'Encode'
  ? text.trim().toUpperCase().split(/\s+/).map(word => [...word].map(char => morseMap.get(char) ?? '?').join(' ')).join(' / ')
  : text.trim().split(/\s*\/\s*|\s{3,}/).map(word => word.split(/\s+/).map(value => morseReverse.get(value) ?? '?').join('')).join(' ');
const codePoint = char => 'U+' + char.codePointAt(0).toString(16).toUpperCase().padStart(4, '0');
function unicodeConvert(input, v) {
  if (v.direction === 'Encode') return [...input].map(char => char.length === 1
    ? '\\u' + char.charCodeAt(0).toString(16).padStart(4, '0')
    : '\\u{' + char.codePointAt(0).toString(16) + '}').join('');
  return input.replace(/\\u\{([0-9a-fA-F]{1,6})\}|\\u([0-9a-fA-F]{4})/g, (_, wide, narrow) => String.fromCodePoint(Number.parseInt(wide ?? narrow, 16)));
}

function unicodeInspect(input) {
  const type = char => Object.entries({
    Letter: /\p{L}/u, Mark: /\p{M}/u, Number: /\p{N}/u, Punctuation: /\p{P}/u, Symbol: /\p{S}/u,
    Separator: /\p{Z}/u, Control: /\p{Cc}/u, Format: /\p{Cf}/u, 'Private use': /\p{Co}/u,
  }).find(([, regex]) => regex.test(char))?.[0] ?? 'Other';
  return present([...input].map(char => ({
    char, codePoint: codePoint(char), decimal: char.codePointAt(0), type: type(char),
    utf8: hex(utf8(char)).match(/.{2}/g).join(' '), utf16: char.split('').map(unit => unit.charCodeAt(0).toString(16).padStart(4, '0')).join(' '),
  })));
}

function parseUrl(input) {
  try {
    const url = new URL(input.trim());
    if (!['http:', 'https:', 'ftp:'].includes(url.protocol)) throw new Error();
    return url;
  } catch {
    throw new Error('Enter a complete HTTP, HTTPS or FTP URL.');
  }
}
const queryEntries = params => [...params].map(([name, value]) => ({ name, value }));
const urlCleanSettings = [check('removeQuery', 'Remove all query parameters'), check('removeFragment', 'Remove fragment')];
const cleanUrl = (input, broad, values) => {
  const domains = input.trim().split(/\r?\n/);
  return domains.map(line => {
    const url = parseUrl(line);
    if (enabled(values.removeQuery)) url.search = '';
    else for (const key of [...url.searchParams.keys()]) {
      if (/^utm_/i.test(key) || (broad && /^(?:fbclid|gclid|dclid|msclkid|igshid|mc_cid|mc_eid|gbraid|wbraid|twclid|yclid|_ga|_gl|ttclid|li_fat_id)$/i.test(key))) url.searchParams.delete(key);
    }
    if (enabled(values.removeFragment)) url.hash = '';
    return url.href;
  }).join('\n');
};

async function timestamp(text, v) {
  const { DateTime } = await import('luxon');
  const source = text.trim();
  const timeZone = v.zone.trim() || 'UTC';
  let instant;
  if (!source || source.toLowerCase() === 'now') instant = DateTime.now().setZone(timeZone);
  else if (/^-?\d+(?:\.\d+)?$/.test(source)) {
    const num = Number(source);
    const magnitude = Math.abs(num);
    const inferred = magnitude >= 1e17 ? 'Nanoseconds' : magnitude >= 1e14 ? 'Microseconds' : magnitude >= 1e11 ? 'Milliseconds' : 'Seconds';
    const unit = v.unit === 'Auto' ? inferred : v.unit;
    const factor = { Seconds: 1000, Milliseconds: 1, Microseconds: .001, Nanoseconds: .000001 }[unit];
    instant = DateTime.fromMillis(Math.trunc(num * factor), { zone: timeZone });
  } else {
    instant = DateTime.fromISO(source, { zone: timeZone });
    if (!instant.isValid) instant = DateTime.fromRFC2822(source, { zone: timeZone });
  }
  if (!instant.isValid) throw new Error('The date or time zone is invalid.');
  const zones = [...new Set([timeZone, ...v.zones.split(',').map(zone => zone.trim()).filter(Boolean)])];
  if (zones.length > 24) throw new Error('Compare up to 24 time zones.');
  const compare = zones.map(zone => {
    const value = instant.setZone(zone);
    if (!value.isValid) throw new Error('Unknown time zone "' + zone + '".');
    return [zone, value.toLocaleString(DateTime.DATETIME_FULL_WITH_SECONDS)];
  });
  return present({ seconds: Math.floor(instant.toSeconds()), milliseconds: instant.toMillis(), iso: instant.toUTC().toISO(), timeZone, local: compare[0][1],
    rfc2822: instant.toRFC2822(), relative: instant.toRelative(), dayOfYear: instant.ordinal, isoWeek: instant.weekNumber, isoWeekYear: instant.weekYear, timeZones: Object.fromEntries(compare) });
}

function xmlDocument(source) {
  if (/<!DOCTYPE/i.test(source)) throw new Error('Remove the document type declaration before parsing XML.');
  const doc = new DOMParser().parseFromString(source, 'application/xml');
  if (doc.documentElement.localName === 'parsererror' && doc.documentElement.namespaceURI === 'http://www.mozilla.org/newlayout/xml/parsererror.xml') throw new Error(doc.documentElement.textContent.trim());
  if (doc.querySelector('parsererror')?.namespaceURI === 'http://www.mozilla.org/newlayout/xml/parsererror.xml') throw new Error(doc.querySelector('parsererror').textContent.trim());
  return doc;
}

function xmlFormat(input, v) {
  const doc = xmlDocument(input);
  const serializer = new XMLSerializer();
  const indent = enabled(v.tab) ? '\t' : ' '.repeat(integer(v.indent, 0, 8));
  const compact = enabled(v.compact);
  const declaration = input.match(/^\s*(<\?xml\s+[^?]*\?>)/i)?.[1];
  function format(node, depth) {
    if (node.nodeType !== 1) return serializer.serializeToString(node);
    if (node.getAttribute('xml:space') === 'preserve' || [...node.childNodes].some(child => child.nodeType === 4 || (child.nodeType === 3 && child.textContent.trim()))) return serializer.serializeToString(node);
    const inner = [...node.childNodes].filter(child => child.nodeType !== 3);
    if (!inner.length) return serializer.serializeToString(node);
    const clone = node.cloneNode(false);
    const serialized = serializer.serializeToString(clone);
    const opening = serialized.replace(/\/>$/, '>');
    if (compact) return opening + inner.map(child => format(child, depth + 1)).join('') + '</' + node.nodeName + '>';
    return opening + '\n' + inner.map(child => indent.repeat(depth + 1) + format(child, depth + 1)).join('\n') + '\n' + indent.repeat(depth) + '</' + node.nodeName + '>';
  }
  return download([declaration, ...[...doc.childNodes].map(child => format(child, 0))].filter(Boolean).join(compact ? '' : '\n'), 'formatted.xml', 'application/xml');
}

const sqlDialect = choice('language', 'Dialect', ['sql', 'postgresql', 'mysql', 'mariadb', 'sqlite', 'transactsql', 'bigquery', 'snowflake', 'plsql']);
const sqlIndent = number('indent', 'Indent spaces', 2, 1, 8);
function minifySql(text, values) {
  let quote = null, result = '', index = 0, pendingSpace = false, backslash = false;
  while (index < text.length) {
    const char = text[index], next = text[index + 1];
    if (quote) {
      result += char;
      if (char === '\\' && backslash && index + 1 < text.length) result += text[++index];
      else if (char === quote) {
        if (next === quote) result += text[++index];
        else quote = null;
      }
      index++;
      continue;
    }
    if (/\s/.test(char)) { pendingSpace = true; index++; continue; }
    if ((char === '-' && next === '-') || (char === '#' && ['mysql', 'mariadb'].includes(values.language))) {
      const end = text.indexOf('\n', index);
      index = end === -1 ? text.length : end;
      pendingSpace = true;
      continue;
    }
    if (char === '/' && next === '*') {
      let depth = 1, end = index + 2;
      for (; end < text.length && depth; end++) {
        if (text.startsWith('/*', end)) { depth++; end++; }
        else if (text.startsWith('*/', end)) { depth--; end++; }
      }
      if (depth) throw new Error('The SQL comment is unterminated.');
      if (/^\/\*[!+]/.test(text.slice(index, index + 3))) result += (pendingSpace && result ? ' ' : '') + text.slice(index, end);
      pendingSpace = true;
      index = end;
      continue;
    }
    if (pendingSpace && result) result += ' ';
    pendingSpace = false;
    const dollar = char === '$' && ['postgresql', 'snowflake'].includes(values.language) ? /^(?:\$\$|\$[a-z_]\w*\$)/i.exec(text.slice(index))?.[0] : null;
    if (dollar) {
      const end = text.indexOf(dollar, index + dollar.length);
      if (end === -1) throw new Error('The SQL dollar-quoted string is unterminated.');
      result += text.slice(index, end + dollar.length);
      index = end + dollar.length;
      continue;
    }
    if (["'", '"', String.fromCharCode(96)].includes(char)) {
      quote = char;
      const postgresEscapeString = char === "'" && values.language === 'postgresql' && /(?:^|[^\w])e$/i.test(text.slice(Math.max(0, index - 2), index));
      backslash = ['mysql', 'mariadb', 'bigquery'].includes(values.language) || postgresEscapeString;
    }
    if (char === '[' && values.language === 'transactsql') { quote = ']'; backslash = false; }
    result += char;
    index++;
  }
  if (quote) throw new Error('The SQL contains an unterminated quoted value.');
  return download(result, 'minified.sql', 'application/sql');
}

function numberBase(input, v) {
  const from = integer(v.from, 2, 36), to = integer(v.to, 2, 36);
  let value = input.trim().toLowerCase();
  const sign = value.startsWith('-');
  value = value.replace(/^[+-]/, '');
  const prefixes = { 2: /^0b/, 8: /^0o/, 16: /^0x/ };
  if (prefixes[from]) value = value.replace(prefixes[from], '');
  if (!/^[0-9a-z](?:_?[0-9a-z])*$/.test(value) || value.length > 32768) throw new Error('Enter an integer with at most 32,768 digits.');
  let total = 0n;
  for (const char of value.replaceAll('_', '')) {
    const n = Number.parseInt(char, 36);
    if (n >= from) throw new Error('Invalid digit "' + char + '" for base ' + from + '.');
    total = total * BigInt(from) + BigInt(n);
  }
  return (sign ? -total : total).toString(to);
}

const headersRef = {
  Accept: 'Client’s preferred response media types.', Authorization: 'Credentials for an authenticated request.', 'Cache-Control': 'Caching directives.',
  'Content-Type': 'Media type of the body.', 'Content-Length': 'Number of octets in the body.', 'Content-Encoding': 'Encoding applied to the content.',
  'If-None-Match': 'Condition based on cached entity tags.', ETag: 'Validator for a representation.', Location: 'Target URI for a redirect or created resource.',
  Origin: 'Origin that initiated a request.', Referer: 'URI of a referring page, subject to policy.', Cookie: 'Cookies sent to the origin.',
  'Set-Cookie': 'Cookies the browser should store.', 'Access-Control-Allow-Origin': 'Origins permitted to access a resource via CORS.',
  'Content-Security-Policy': 'Source and execution restrictions for a document.', 'Strict-Transport-Security': 'Transport security policy for a host.',
  'Retry-After': 'When a client can retry.', Vary: 'Request headers affecting representation selection.',
};
const statusRef = {
  100: 'Continue', 101: 'Switching Protocols', 102: 'Processing', 103: 'Early Hints',
  200: 'OK', 201: 'Created', 202: 'Accepted', 203: 'Non-Authoritative Information', 204: 'No Content', 205: 'Reset Content', 206: 'Partial Content', 207: 'Multi-Status', 208: 'Already Reported', 226: 'IM Used',
  300: 'Multiple Choices', 301: 'Moved Permanently', 302: 'Found', 303: 'See Other', 304: 'Not Modified', 305: 'Use Proxy', 307: 'Temporary Redirect', 308: 'Permanent Redirect',
  400: 'Bad Request', 401: 'Unauthorized', 402: 'Payment Required', 403: 'Forbidden', 404: 'Not Found', 405: 'Method Not Allowed', 406: 'Not Acceptable', 407: 'Proxy Authentication Required', 408: 'Request Timeout', 409: 'Conflict', 410: 'Gone', 411: 'Length Required', 412: 'Precondition Failed', 413: 'Content Too Large', 414: 'URI Too Long', 415: 'Unsupported Media Type', 416: 'Range Not Satisfiable', 417: 'Expectation Failed', 418: 'Unused', 421: 'Misdirected Request', 422: 'Unprocessable Content', 423: 'Locked', 424: 'Failed Dependency', 425: 'Too Early', 426: 'Upgrade Required', 428: 'Precondition Required', 429: 'Too Many Requests', 431: 'Request Header Fields Too Large', 451: 'Unavailable For Legal Reasons',
  500: 'Internal Server Error', 501: 'Not Implemented', 502: 'Bad Gateway', 503: 'Service Unavailable', 504: 'Gateway Timeout', 505: 'HTTP Version Not Supported', 506: 'Variant Also Negotiates', 507: 'Insufficient Storage', 508: 'Loop Detected', 510: 'Not Extended', 511: 'Network Authentication Required',
};
const mimeTypes = {
  txt: 'text/plain', html: 'text/html', css: 'text/css', csv: 'text/csv', tsv: 'text/tab-separated-values', js: 'text/javascript', mjs: 'text/javascript',
  json: 'application/json', xml: 'application/xml', yaml: 'application/yaml', yml: 'application/yaml', svg: 'image/svg+xml', jpg: 'image/jpeg', jpeg: 'image/jpeg',
  png: 'image/png', avif: 'image/avif', gif: 'image/gif', webp: 'image/webp', ico: 'image/vnd.microsoft.icon', bmp: 'image/bmp', tiff: 'image/tiff',
  pdf: 'application/pdf', wasm: 'application/wasm', zip: 'application/zip', gz: 'application/gzip', tar: 'application/x-tar', bin: 'application/octet-stream',
  mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg', opus: 'audio/opus', mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime',
  woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', otf: 'font/otf', md: 'text/markdown', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
};
function reference(ref, query) {
  const needle = query.trim().toLowerCase();
  return Object.entries(ref).filter(([key, value]) => (key + ' ' + value).toLowerCase().includes(needle)).map(([key, value]) => key + '  ' + value).join('\n') || 'No matches.';
}

const uaInspect = userAgent => {
  const ua = userAgent.trim() || globalThis.navigator?.userAgent || '';
  const agents = [
    ['Edge', /(?:Edg|EdgiOS|EdgA)\/([\d.]+)/], ['Opera', /(?:OPR|Opera)\/([\d.]+)/], ['Chrome', /(?:Chrome|CriOS)\/([\d.]+)/],
    ['Firefox', /(?:Firefox|FxiOS)\/([\d.]+)/], ['Safari', /Version\/([\d.]+).*Safari/],
  ];
  const match = agents.map(([name, pattern]) => ({ name, version: ua.match(pattern)?.[1] })).find(agent => agent.version);
  let os = 'Unknown';
  if (/Android/i.test(ua)) os = 'Android';
  else if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS';
  else if (/Windows/i.test(ua)) os = 'Windows';
  else if (/Macintosh|Mac OS/i.test(ua)) os = 'macOS';
  else if (/Linux/i.test(ua)) os = 'Linux';
  return present({ userAgent: ua, browser: match?.name ?? 'Unknown', version: match?.version ?? null, platform: os,
    engine: /iPhone|iPad|iPod/i.test(ua) || match?.name === 'Safari' ? 'WebKit' : ['Chrome', 'Edge', 'Opera'].includes(match?.name) ? 'Blink' : match?.name === 'Firefox' ? 'Gecko' : 'Unknown',
    device: /iPad|Tablet/i.test(ua) ? 'Tablet' : /Android|iPhone|Mobile/i.test(ua) ? 'Mobile' : 'Desktop' });
};

const base64Tool = (id, title, description, images = false) => ({
  id, category: 'Developer', title, description, input: images ? 'file' : 'both', accept: images ? ['image/*'] : ['*'],
  fields: images ? [] : [check('dataUrl', 'Return a data URL'), check('urlSafe', 'Use Base64URL alphabet')],
  async run({ files = [], text = '', values = {} }) {
    const file = files[0];
    if (images && !file) throw new Error('Choose an image.');
    const bytes = file ? new Uint8Array(await file.arrayBuffer()) : utf8(text);
    const data = base64(bytes);
    if (images || enabled(values.dataUrl)) return present('data:' + (file?.type || (file ? 'application/octet-stream' : 'text/plain;charset=utf-8')) + ';base64,' + data);
    return present(enabled(values.urlSafe) ? data.replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '') : data);
  },
});

export const developerTools = [
  tool('regex-tester', 'Regex Tester', 'Match, replace, split, or extract using JavaScript regular expressions.', (input, v) => regexRun(input, v, v.operation.toLowerCase()), [...regexSettings, operation, replacement, group]),
  tool('regex-library', 'Regex Patterns', 'Look up a reusable pattern and test it on sample text.', async (input, v) => {
    const pattern = regexLibrary[v.preset];
    return input ? pattern + '\n\n' + await regexRun(input, { pattern, flags: 'gmu' }, 'match') : pattern;
  }, [choice('preset', 'Pattern', Object.keys(regexLibrary))]),
  tool('regex-escape', 'Regex Escape', 'Escape characters that have a special meaning in regular expressions.', escapeRegex),
  tool('regex-match-extractor', 'Regex Match Extractor', 'Extract full matches or one numbered or named capture group.', (input, v) => regexRun(input, v, 'extract'), [...regexSettings, group]),
  tool('regex-splitter', 'Regex Splitter', 'Split text using a regular-expression separator.', (input, v) => regexRun(input, v, 'split'), regexSettings),
  tool('diff-checker', 'Diff Checker', 'Compare two versions and export a unified text patch.', async (input, v) => {
    if (input === v.second) return 'No differences.';
    const { createTwoFilesPatch } = await import('diff');
    return download(createTwoFilesPatch('original', 'comparison', input, v.second, '', '', { context: integer(v.context, 0, 100) }), 'comparison.diff');
  }, [field('second', 'Comparison text', '', 'textarea'), number('context', 'Context lines', 3, 0, 100)]),
  base64Tool('base64', 'Base64 Encoder', 'Encode text or binary files to Base64 or a data URL.'),
  base64Tool('image-to-base64', 'Image to Base64', 'Encode an image as a Base64 data URL.', true),
  tool('base64-decode', 'Base64 Decoder', 'Decode Base64, Base64URL or a data URL as text or a binary file.', (input, v) => {
    const bytes = base64Bytes(input);
    let text;
    try { text = utf8Text(bytes); } catch {}
    return { text, filename: v.filename || 'decoded.bin', blob: new Blob([bytes], { type: 'application/octet-stream' }) };
  }, [field('filename', 'Download filename', 'decoded.bin')]),
  tool('url-encoder', 'URL Encoder', 'Percent-encode text, URLs or form values.', (input, v) => v.mode === 'Full URL' ? encodeURI(input) : v.mode === 'Form value' ? new URLSearchParams({ value: input }).toString().slice(6) : encodeURIComponent(input), [choice('mode', 'Mode', ['Component', 'Full URL', 'Form value'])]),
  tool('url-decoder', 'URL Decoder', 'Decode percent-encoded text, full URLs or form values.', (input, v) => v.mode === 'Full URL' ? decodeURI(input) : decodeURIComponent(v.mode === 'Form value' ? input.replaceAll('+', ' ') : input), [choice('mode', 'Mode', ['Component', 'Full URL', 'Form value'])]),
  tool('html-entities', 'HTML Encoder', 'Escape HTML-sensitive characters or encode non-ASCII code points.', (input, v) => {
    const escaped = enabled(v.quotes) ? htmlEncode(input) : input.replace(/[&<>]/g, char => htmlEntities[char]);
    return enabled(v.nonAscii) ? escaped.replace(/[^\x00-\x7f]/gu, char => '&#x' + char.codePointAt(0).toString(16) + ';') : escaped;
  }, [check('quotes', 'Escape quotes', true), check('nonAscii', 'Encode non-ASCII characters')]),
  tool('html-decode', 'HTML Decoder', 'Decode named and numeric HTML entities as plain text.', htmlDecode),
  tool('nanoid-generator', 'Nano ID Generator', 'Generate secure, customizable random identifiers.', (_, v) => Array.from({ length: integer(v.count, 1, 1000) }, () => randomFrom(v.alphabet, integer(v.length, 1, 256))).join('\n'), [
    field('alphabet', 'Alphabet', '_-0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'), number('length', 'Length', 21, 1, 256), number('count', 'Quantity', 1, 1, 1000),
  ], [], 'none'),
  tool('timestamp-converter', 'Timestamp Converter', 'Convert Unix or ISO timestamps and show the time in an IANA time zone.', timestamp, [
    choice('unit', 'Numeric input', ['Auto', 'Seconds', 'Milliseconds', 'Microseconds', 'Nanoseconds']), field('zone', 'Input or primary time zone', 'UTC'),
    field('zones', 'Compare IANA time zones (comma-separated)', 'America/Los_Angeles, America/New_York, Europe/London, Europe/Berlin, Asia/Kolkata'),
  ]),
  tool('sql-formatter', 'SQL Formatter', 'Format SQL using the selected dialect and indentation.', async (input, v) => {
    const { format } = await import('sql-formatter');
    return download(format(input, { language: v.language, tabWidth: integer(v.indent, 1, 8), keywordCase: v.keywords.toLowerCase(), useTabs: enabled(v.tabs), denseOperators: enabled(v.dense) }), 'formatted.sql', 'application/sql');
  }, [sqlDialect, sqlIndent, choice('keywords', 'Keyword case', ['Preserve', 'Upper', 'Lower']), check('tabs', 'Indent with tabs'), check('dense', 'Dense operators')]),
  tool('sql-minifier', 'SQL Minifier', 'Collapse SQL whitespace while preserving quoted strings and optimizer comments.', minifySql, [sqlDialect]),
  tool('yaml-formatter', 'YAML Formatter', 'Validate and format YAML, preserving comments where possible.', async (input, v) => {
    const { default: YAML } = await import('yaml');
    const documents = YAML.parseAllDocuments(input);
    const issues = documents.flatMap(doc => doc.errors.map(error => error.message));
    if (issues.length) throw new Error(issues.join('\n'));
    const count = integer(v.indent, 1, 8);
    return download(documents.map((doc, i) => (i && !doc.directives?.docStart ? '---\n' : '') + doc.toString({ indent: count })).join(''), 'formatted.yaml', 'application/yaml');
  }, [number('indent', 'Indent spaces', 2, 1, 8)]),
  tool('xml-formatter', 'XML Formatter', 'Format or minify XML, preserving mixed text content.', xmlFormat, [number('indent', 'Indent spaces', 2, 0, 8), check('tab', 'Indent with tabs'), check('compact', 'Compact output')]),
  tool('xml-validator', 'XML Validator', 'Check XML syntax and report the parser error.', input => {
    try { return present({ valid: true, rootElement: xmlDocument(input).documentElement.nodeName }); }
    catch (error) { return present({ valid: false, error: error.message }); }
  }),
  tool('hex-encoder', 'Hex Encoder', 'Encode text into hexadecimal UTF-8 bytes.', (input, v) => {
    const value = hex(utf8(input));
    return enabled(v.spaces) ? (value.match(/.{2}/g) ?? []).join(' ') : value;
  }, [check('spaces', 'Separate bytes with spaces')]),
  tool('hex-decoder', 'Hex Decoder', 'Decode hexadecimal bytes as UTF-8 text.', input => byteConverter(input, { direction: 'Decode' }, 16, 2)),
  ...[
    ['binary-converter', 'Text ⇄ Binary', 2, 8], ['ascii-converter', 'Text ⇄ ASCII Codes', 10, 3], ['octal-converter', 'Text ⇄ Octal', 8, 3],
  ].map(([id, title, radix, width]) => tool(id, title, 'Encode or decode text using space-separated UTF-8 byte values.', (input, v) => byteConverter(input, v, radix, width), [direction])),
  tool('unicode-converter', 'Unicode Escape Converter', 'Convert Unicode characters to and from JavaScript escape notation.', unicodeConvert, [direction]),
  tool('code-point-converter', 'Text ⇄ Unicode Code Points', 'Convert between characters and U+ code point notation.', (input, v) => v.direction === 'Encode' ? [...input].map(codePoint).join(' ') : input.trim().split(/[\s,]+/).filter(Boolean).map(item => {
    if (!/^(?:U\+)?[0-9a-f]{1,6}$/i.test(item)) throw new Error('Use hexadecimal U+ notation, such as U+1F642.');
    return String.fromCodePoint(Number.parseInt(item.replace(/^U\+/i, ''), 16));
  }).join(''), [direction]),
  tool('base32-encoder', 'Base32 Encode / Decode', 'Convert between UTF-8 text and RFC 4648 Base32.', (input, v) => v.direction === 'Encode' ? base32Encode(utf8(input)) : utf8Text(base32Decode(input)), [direction]),
  tool('rot13', 'ROT13', 'Rotate each ASCII letter by 13 positions.', input => input.replace(/[A-Za-z]/g, char => String.fromCharCode((char.charCodeAt(0) - (char < 'a' ? 65 : 97) + 13) % 26 + (char < 'a' ? 65 : 97)))),
  tool('morse-code', 'Morse Code Translator', 'Translate letters, digits and common punctuation to or from Morse code.', morse, [direction]),
  tool('unicode-inspector', 'Unicode Character Inspector', 'Show code points, categories and UTF-8 and UTF-16 representations.', unicodeInspect),
  tool('url-parser', 'URL Parser', 'Break a URL into its host, path, query entries and fragment.', (input, v) => {
    const url = parseUrl(input);
    return present({ protocol: url.protocol, origin: url.origin, hostname: url.hostname, port: url.port, path: url.pathname,
      username: url.username, fragment: url.hash.slice(1), params: queryEntries(url.searchParams), cleanLink: cleanUrl(input, true, v) });
  }, urlCleanSettings),
  tool('url-cleaner', 'URL Cleaner', 'Remove tracking parameters and UTM tags from one URL per line.', (input, v) => cleanUrl(input, true, v), urlCleanSettings),
  tool('utm-cleaner', 'UTM Cleaner', 'Remove standard UTM campaign parameters from URLs.', (input, v) => cleanUrl(input, false, v), urlCleanSettings),
  tool('query-string-builder', 'Query String Builder', 'Encode key=value lines as a query string or append them to a base URL.', (input, v) => {
    const params = new URLSearchParams();
    for (const line of splitLines(input)) {
      if (!line.trim()) continue;
      const equals = line.indexOf('=');
      const key = (equals < 0 ? line : line.slice(0, equals)).trim();
      if (!key) throw new Error('Each query parameter must have a name.');
      params.append(key, equals < 0 ? '' : line.slice(equals + 1));
    }
    const base = v.base.trim() ? parseUrl(v.base) : null;
    if (base) for (const [key, value] of params) base.searchParams.append(key, value);
    if (base && !enabled(v.plus)) base.search = base.search.replaceAll('+', '%20');
    const query = enabled(v.plus) ? String(params) : String(params).replaceAll('+', '%20');
    return base ? base.href : query ? '?' + query : '';
  }, [field('base', 'Base URL (optional)'), check('plus', 'Encode spaces as +', true)]),
  tool('query-string-parser', 'Query String Parser', 'Parse query parameters from a URL or a standalone query string.', input => present(queryEntries(/^[a-z][\w+.-]*:\/\//i.test(input.trim()) ? parseUrl(input).searchParams : new URLSearchParams(input.trim().split('#')[0])))),
  tool('utm-builder', 'UTM Link Builder', 'Add source, medium, campaign, term, content and ID to a URL.', (input, v) => {
    const url = parseUrl(input);
    for (const key of ['source', 'medium', 'campaign', 'term', 'content', 'id']) if (v[key]) url.searchParams.set('utm_' + key, v[key]);
    return url.href;
  }, ['source', 'medium', 'campaign', 'term', 'content', 'id'].map(key => field(key, 'UTM ' + key))),
  tool('http-headers-reference', 'HTTP Headers Reference', 'Look up commonly used request and response headers.', input => reference(headersRef, input)),
  tool('http-status', 'HTTP Status Codes', 'Look up HTTP status codes by number or reason phrase.', input => reference(statusRef, input)),
  tool('user-agent', 'User-Agent Inspector', 'Identify common browsers, devices and operating systems from a user-agent string.', uaInspect),
  tool('browser-info', 'Browser Info', 'Inspect the current browser and supported client-side features.', () => present({
    userAgent: navigator.userAgent, language: navigator.language, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    platform: navigator.userAgentData?.platform ?? navigator.platform, hardwareConcurrency: navigator.hardwareConcurrency,
    screen: { width: screen.width, height: screen.height, pixelRatio: devicePixelRatio },
    features: { serviceWorker: 'serviceWorker' in navigator, wasm: 'WebAssembly' in globalThis, crypto: Boolean(crypto.subtle), clipboard: 'clipboard' in navigator },
  }), [], [], 'none'),
  tool('ascii-table', 'ASCII Table', 'Show the 128 ASCII entries in decimal, hex, octal and binary.', (_, v) => {
    const controls = 'NUL SOH STX ETX EOT ENQ ACK BEL BS HT LF VT FF CR SO SI DLE DC1 DC2 DC3 DC4 NAK SYN ETB CAN EM SUB ESC FS GS RS US'.split(' ');
    const result = Array.from({ length: 128 }, (_, i) => [String(i).padStart(3), i.toString(16).padStart(2, '0'), i.toString(8).padStart(3, '0'), i.toString(2).padStart(8, '0'),
      i < 32 ? controls[i] : i === 32 ? 'SPACE' : i === 127 ? 'DEL' : String.fromCharCode(i)].join('  '));
    return 'DEC  HEX OCT  BINARY    CHARACTER\n' + result.filter(line => !v.filter || line.toLowerCase().includes(v.filter.toLowerCase())).join('\n');
  }, [field('filter', 'Filter rows')], [], 'none'),
  tool('number-base-converter', 'Number Base Converter', 'Convert arbitrarily large integers between bases 2–36.', numberBase, [number('from', 'Input base', 10, 2, 36), number('to', 'Output base', 16, 2, 36)]),
  ...[['html-formatter', 'HTML Formatter', 'html'], ['css-formatter', 'CSS Formatter', 'css']].map(([id, title, kind]) => tool(id, title, 'Apply consistent indentation to ' + kind.toUpperCase() + ' source.', async (input, v) => {
    const [prettier, plugin] = await Promise.all([import('prettier/standalone'), kind === 'html' ? import('prettier/plugins/html') : import('prettier/plugins/postcss')]);
    return download(await prettier.format(input, { parser: kind, plugins: [plugin.default ?? plugin], tabWidth: integer(v.indent, 1, 8) }), 'formatted.' + kind, 'text/' + kind);
  }, [number('indent', 'Indent spaces', 2, 1, 8)])),
];
