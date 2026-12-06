import { base64, base64Bytes, base64Url, check, choice, download, enabled, field, hex, integer, make, number, parsedJson, present, utf8, utf8Text } from './shared.js';

const security = (id, title, description, operation, fields = [], input = 'both', accept) => ({
  ...make('Security', id, title, description, operation, fields, input === 'none' || input === 'text' ? [] : accept), input,
});
const raw = (id, title, description, operation, fields = [], accept = ['*']) => ({
  id, title, category: 'Security', description, fields, input: 'file', accept,
  async run({ files = [], values = {} } = {}) {
    if (!files[0]) throw new Error('Choose a file to continue.');
    const defaults = Object.fromEntries(fields.map(f => [f.key, f.value]));
    return operation(new Uint8Array(await files[0].arrayBuffer()), { ...defaults, ...values }, files[0]);
  },
});
const random = count => crypto.getRandomValues(new Uint8Array(count));
const upper = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const lower = upper.toLowerCase();
const digits = '0123456789';
const symbols = '!@#$%^&*()-_=+[]{}:,.?';
const formats = choice('format', 'Encoding', ['Hex', 'Base64', 'Base64URL']);
const encoding = (bytes, format) => format === 'Hex' ? hex(bytes) : format === 'Base64' ? base64(bytes) : base64Url(bytes);
const bool = (label, value) => check(label.toLowerCase(), label, value);

function randomIndex(size) {
  if (size < 1 || size > 0x100000000) throw new Error('Provide a valid character set.');
  const limit = 0x100000000 - 0x100000000 % size;
  const buffer = new Uint32Array(1);
  do crypto.getRandomValues(buffer); while (buffer[0] >= limit);
  return buffer[0] % size;
}

export function randomFrom(alphabet, length) {
  const chars = [...new Set(alphabet)];
  if (!chars.length) throw new Error('Enter at least one character.');
  return Array.from({ length }, () => chars[randomIndex(chars.length)]).join('');
}

function password(v) {
  const groups = [['uppercase', upper], ['lowercase', lower], ['numbers', digits], ['symbols', symbols]]
    .filter(([key]) => enabled(v[key])).map(([, chars]) => enabled(v.unambiguous) ? chars.replace(/[Il1O0o]/g, '') : chars);
  if (!groups.length) throw new Error('Select at least one character group.');
  const length = integer(v.length, Math.max(4, groups.length), 256);
  const alphabet = groups.join('');
  function one() {
    let result;
    do result = randomFrom(alphabet, length); while (!groups.every(group => [...result].some(c => group.includes(c))));
    return result;
  }
  const fractions = groups.map(group => group.length / alphabet.length);
  let valid = 0;
  for (let mask = 0; mask < 2 ** groups.length; mask++) {
    const omitted = fractions.filter((_, i) => mask & (1 << i));
    valid += (-1) ** omitted.length * (1 - omitted.reduce((a, b) => a + b, 0)) ** length;
  }
  return Array.from({ length: integer(v.count, 1, 30) }, one).join('\n') + '\n\n' +
    (length * Math.log2(alphabet.length) + Math.log2(valid)).toFixed(1) + ' bits of entropy per password';
}

const adjectives = 'amber ancient autumn blazing blue brisk calm clever cool crisp dawn dusty early emerald gentle gold green hazy ivory late lemon lunar mellow misty pale quiet rapid red silver tiny vast wild'.split(' ');
const nouns = 'anchor ant apple arch acorn aurora badger basin beach bear beetle birch brook cactus cedar cliff cloud cobalt comet coral crane creek crow daisy dawn deer dolphin dune eagle echo elm fern field finch fjord fox frost garden glade grove hawk heron hill ivy jade lake lark leaf maple marsh meadow moon moss oak ocean olive orchard otter owl peak pine pond quartz rain raven reed ridge river rock rose sage sand shore sky sparrow spring stone storm stream sun swan teal tide trail valley vine wave whale willow wind wolf wren'.split(' ');
function phrase(v) {
  const count = integer(v.words, 4, 16);
  const addDigit = enabled(v.digit);
  const phrase = () => {
    const words = Array.from({ length: count }, () => adjectives[randomIndex(adjectives.length)] + nouns[randomIndex(nouns.length)])
      .map(word => enabled(v.capitalize) ? word[0].toUpperCase() + word.slice(1) : word);
    return words.join(v.separator) + (addDigit ? randomFrom(digits, 1) : '');
  };
  const entropy = count * Math.log2(adjectives.length * nouns.length) + (addDigit ? Math.log2(10) : 0);
  return Array.from({ length: integer(v.count, 1, 30) }, phrase).join('\n') + '\n\n' + entropy.toFixed(1) + ' bits of entropy per passphrase';
}

const pass = field('password', 'Password', '', 'password');
const marker = utf8('vvenc0001');
const legacyMarker = utf8('JELLYENC1');
const rounds = 600000;
function join(...arrays) {
  const result = new Uint8Array(arrays.reduce((size, bytes) => size + bytes.length, 0));
  let offset = 0;
  for (const bytes of arrays) {
    result.set(bytes, offset);
    offset += bytes.length;
  }
  return result;
}

async function passwordKey(password, salt) {
  if (!password) throw new Error('Enter a password.');
  const material = await crypto.subtle.importKey('raw', utf8(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: rounds, hash: 'SHA-256' }, material, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

export async function encryptBytes(bytes, password) {
  const salt = random(16), iv = random(12);
  const header = join(marker, salt, iv);
  const key = await passwordKey(password, salt);
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: header }, key, bytes);
  return join(header, new Uint8Array(encrypted));
}

export async function decryptBytes(bytes, password) {
  const matched = [marker, legacyMarker].find(hdr => bytes.length >= hdr.length + 44 && hdr.every((byte, i) => bytes[i] === byte));
  if (!matched) throw new Error('This is not a supported vipervoid encrypted payload.');
  const headerSize = matched.length + 28;
  const salt = bytes.slice(matched.length, matched.length + 16);
  const iv = bytes.slice(matched.length + 16, headerSize);
  const key = await passwordKey(password, salt);
  try {
    return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv, additionalData: bytes.slice(0, headerSize) }, key, bytes.slice(headerSize)));
  } catch {
    throw new Error('Decryption failed. Check the password and the encrypted input.');
  }
}

const hashSetting = choice('algorithm', 'Hash algorithm', ['SHA-256', 'SHA-384', 'SHA-512', 'SHA-1']);
async function hmac(bytes, secret, hash, sign = true) {
  if (!secret.length) throw new Error('Enter a nonempty secret.');
  const key = await crypto.subtle.importKey('raw', secret, { name: 'HMAC', hash }, false, [sign ? 'sign' : 'verify']);
  return sign ? new Uint8Array(await crypto.subtle.sign('HMAC', key, bytes)) : key;
}

async function digest(data, values) {
  const value = values.secret
    ? await hmac(data, utf8(values.secret), values.algorithm)
    : new Uint8Array(await crypto.subtle.digest(values.algorithm, data));
  const formatted = encoding(value, values.format ?? 'Hex');
  return enabled(values.uppercase) && (!values.format || values.format === 'Hex') ? formatted.toUpperCase() : formatted;
}
const same = (a, b) => a.length === b.length && a.every((value, index) => value === b[index]);
const hashNames = { HS256: 'SHA-256', HS384: 'SHA-384', HS512: 'SHA-512' };
const jwtAlgorithms = ['HS256', 'HS384', 'HS512', 'RS256', 'PS256', 'ES256', 'EdDSA'];
const jwtAlgorithm = {
  RS256: { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
  PS256: { name: 'RSA-PSS', hash: 'SHA-256', saltLength: 32 },
  ES256: { name: 'ECDSA', namedCurve: 'P-256', hash: 'SHA-256' },
  EdDSA: { name: 'Ed25519' },
};

function jwtSegments(input) {
  const parts = input.trim().replace(/^Bearer\s+/i, '').split('.');
  if (parts.length !== 3 || !parts.every(part => /^[\w-]*$/.test(part))) throw new Error('Enter a compact JWT with three Base64URL segments.');
  const [header, claims] = parts.slice(0, 2).map(part => parsedJson(utf8Text(base64Bytes(part))));
  if (!header || !claims || typeof header !== 'object' || typeof claims !== 'object' || Array.isArray(header) || Array.isArray(claims)) throw new Error('The JWT header and claims must be JSON objects.');
  return { header, claims, signature: base64Bytes(parts[2]), message: utf8(parts.slice(0, 2).join('.')) };
}

async function jwtInfo(input, v) {
  const { header, claims, signature, message } = jwtSegments(input);
  const now = Math.floor(Date.now() / 1000);
  const timestamp = value => typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= 8640000000000 ? new Date(value * 1000).toISOString() : null;
  let validSignature = null;
  if (v.secret) {
    const hash = hashNames[header.alg];
    if (!Object.hasOwn(hashNames, header.alg)) throw new Error('The supplied shared secret can verify HS256, HS384 or HS512.');
    const key = await hmac(message, utf8(v.secret), hash, false);
    validSignature = await crypto.subtle.verify('HMAC', key, signature, message);
  }
  return present({
    header, claims, signatureVerified: validSignature,
    timing: {
      expiration: timestamp(claims.exp), expired: typeof claims.exp === 'number' ? now >= claims.exp : null,
      notBefore: timestamp(claims.nbf), active: typeof claims.nbf === 'number' ? now >= claims.nbf : null,
      issuedAt: timestamp(claims.iat),
    },
  });
}

const pem = (label, bytes) => '-----BEGIN ' + label + '-----\n' + base64(new Uint8Array(bytes)).match(/.{1,64}/g).join('\n') + '\n-----END ' + label + '-----\n';
const pemBytes = (source, label) => {
  const body = source.trim();
  if (!(body.startsWith('-----BEGIN ' + label + '-----') && body.endsWith('-----END ' + label + '-----'))) throw new Error('Enter a ' + label + ' PEM or a JWK.');
  return base64Bytes(body.replace(/^-----BEGIN [^-]+-----\s*|\s*-----END [^-]+-----$/g, ''));
};

async function signJwt(input, v) {
  const claims = parsedJson(input);
  if (!claims || typeof claims !== 'object' || Array.isArray(claims)) throw new Error('Provide a JSON claims object.');
  if (!v.key.trim()) throw new Error('Enter a signing secret or PKCS#8/JWK private key.');
  const message = [JSON.stringify({ alg: v.algorithm, typ: 'JWT' }), JSON.stringify(claims)].map(value => base64Url(utf8(value))).join('.');
  let signature;
  if (Object.hasOwn(hashNames, v.algorithm)) {
    signature = await hmac(utf8(message), utf8(v.key), hashNames[v.algorithm]);
  } else {
    const algorithm = jwtAlgorithm[v.algorithm];
    const jwk = v.key.trim().startsWith('{');
    const key = await crypto.subtle.importKey(jwk ? 'jwk' : 'pkcs8', jwk ? parsedJson(v.key) : pemBytes(v.key, 'PRIVATE KEY'), algorithm, false, ['sign']);
    signature = new Uint8Array(await crypto.subtle.sign(algorithm, key, utf8(message)));
  }
  return download(message + '.' + base64Url(signature), 'token.jwt');
}

const base32Alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export function base32Decode(input) {
  const value = input.replace(/[\s-]/g, '').toUpperCase();
  const clean = value.replace(/=+$/, '');
  const expectedPadding = { 0: 0, 2: 6, 4: 4, 5: 3, 7: 1 }[clean.length % 8];
  if (!/^[A-Z2-7]*$/.test(clean) || expectedPadding === undefined || (value.includes('=') && value.length - clean.length !== expectedPadding)) throw new Error('Enter valid RFC 4648 Base32.');
  const result = [];
  let count = 0, acc = 0;
  for (const char of clean) {
    acc = (acc << 5) | base32Alphabet.indexOf(char);
    count += 5;
    if (count >= 8) {
      count -= 8;
      result.push((acc >> count) & 255);
      acc &= (1 << count) - 1;
    }
  }
  if (acc) throw new Error('Invalid Base32 padding bits.');
  return Uint8Array.from(result);
}

export function base32Encode(bytes) {
  let count = 0, acc = 0, result = '';
  for (const byte of bytes) {
    acc = (acc << 8) | byte;
    count += 8;
    while (count >= 5) {
      count -= 5;
      result += base32Alphabet[(acc >> count) & 31];
    }
    acc &= (1 << count) - 1;
  }
  if (count) result += base32Alphabet[(acc << (5 - count)) & 31];
  return result.padEnd(Math.ceil(result.length / 8) * 8, '=');
}

async function totp(input, v) {
  const value = input.trim();
  const config = /^otpauth:/i.test(value) ? new URL(value) : null;
  if (config && config.hostname !== 'totp') throw new Error('Enter a TOTP provisioning URI.');
  const param = key => config?.searchParams.get(key);
  const secret = base32Decode(param('secret') ?? value);
  const digitsCount = integer(param('digits') ?? v.digits, 6, 8);
  const period = integer(param('period') ?? v.period, 1, 3600);
  const hash = (param('algorithm') ?? v.algorithm).toUpperCase().replace(/^SHA-?/, 'SHA-');
  if (!['SHA-1', 'SHA-256', 'SHA-512'].includes(hash)) throw new Error('Choose SHA-1, SHA-256 or SHA-512.');
  const time = v.time.trim() ? Number(v.time) : Math.floor(Date.now() / 1000);
  if (!Number.isSafeInteger(time) || time < 0) throw new Error('Enter a Unix timestamp in seconds.');
  const message = new Uint8Array(8);
  new DataView(message.buffer).setBigUint64(0, BigInt(Math.floor(time / period)));
  const digest = await hmac(message, secret, hash);
  const offset = digest.at(-1) & 15;
  const value32 = new DataView(digest.buffer).getUint32(offset) & 0x7fffffff;
  return present({ code: String(value32 % 10 ** digitsCount).padStart(digitsCount, '0'), secondsRemaining: period - time % period, algorithm: hash, period });
}

function mountTotp(container, context) {
  const add = (tag, parent, text) => {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    parent.append(node);
    return node;
  };
  const createInput = (labelText, parent, options, value) => {
    const label = add('label', parent, labelText);
    label.className = 'studio-setting';
    const control = add(options ? 'select' : 'input', label);
    options?.forEach(option => {
      const item = add('option', control, option);
      item.value = option;
    });
    control.value = value;
    return control;
  };
  const settings = add('div', container);
  settings.className = 'studio-toolbar';
  const secret = createInput('Base32 secret or otpauth URI', settings, null, context.text || '');
  secret.type = 'password';
  secret.autocomplete = 'off';
  const digits = createInput('Digits', settings, ['6', '8'], '6');
  const period = createInput('Time step (seconds)', settings, ['30', '60'], '30');
  const algorithm = createInput('Algorithm', settings, ['SHA-1', 'SHA-256', 'SHA-512'], 'SHA-1');
  const toolbar = add('div', container);
  toolbar.className = 'studio-toolbar';
  const makeButton = (text, fn) => {
    const btn = add('button', toolbar, text);
    btn.type = 'button';
    btn.className = 'studio-button';
    btn.addEventListener('click', fn);
  };
  const output = add('output', container, 'Enter a secret to generate codes.');
  output.className = 'studio-output';
  const qr = add('img', container);
  qr.hidden = true;
  qr.width = qr.height = 220;
  qr.alt = 'TOTP setup QR code';
  let active = true, generation = 0, latest = '';
  const config = () => ({ digits: digits.value, period: period.value, algorithm: algorithm.value, time: '' });
  async function refresh() {
    const revision = ++generation;
    if (!secret.value.trim()) {
      latest = '';
      output.textContent = 'Enter a secret to generate codes.';
      context.setError('');
      return;
    }
    try {
      const result = JSON.parse((await totp(secret.value, config())).text);
      if (!active || revision !== generation) return;
      latest = result.code;
      output.textContent = result.code + '  ·  ' + result.secondsRemaining + ' seconds remaining';
      context.setError('');
    } catch (error) {
      if (!active || revision !== generation) return;
      latest = '';
      output.textContent = 'No current code';
      context.setError(error.message);
    }
  }
  makeButton('Show or hide secret', () => { secret.type = secret.type === 'password' ? 'text' : 'password'; });
  makeButton('New secret', () => {
    secret.value = base32Encode(random(20));
    secret.dispatchEvent(new Event('input'));
  });
  makeButton('Copy code', async () => {
    if (!latest) return context.toast('Generate a code first.');
    try { await navigator.clipboard.writeText(latest); context.toast('Copied.'); }
    catch { context.setError('Clipboard permission is unavailable.'); }
  });
  makeButton('Setup QR code', async () => {
    try {
      const source = secret.value.trim();
      if (!source) throw new Error('Enter a secret first.');
      await totp(source, config());
      const path = new URL(/^otpauth:/i.test(source) ? source : 'otpauth://totp/vipervoid');
      if (!path.searchParams.has('secret')) {
        path.search = new URLSearchParams({ secret: source.replace(/[\s=-]/g, ''), algorithm: algorithm.value.replace('-', ''), digits: digits.value, period: period.value });
      }
      const { default: QRCode } = await import('qrcode');
      const data = await QRCode.toDataURL(path.href, { width: 220, errorCorrectionLevel: 'M' });
      if (!active || source !== secret.value.trim()) return;
      qr.src = data;
      qr.hidden = false;
      context.remember();
    } catch (error) { context.setError(error.message); }
  });
  [secret, digits, period, algorithm].forEach(control => control.addEventListener('input', () => {
    qr.hidden = true;
    qr.removeAttribute('src');
    refresh();
  }));
  refresh();
  const interval = setInterval(refresh, 1000);
  return () => {
    active = false;
    clearInterval(interval);
  };
}

const sizeSetting = number('bits', 'RSA key size', 2048, 2048, 4096);
const keyFormat = choice('format', 'Output format', ['PEM', 'JWK', 'OpenSSH']);
const rsaMint = bits => ({ name: 'RSASSA-PKCS1-v1_5', modulusLength: integer(bits, 2048, 4096), publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' });
const sshUint32 = value => {
  const length = new Uint8Array(4);
  new DataView(length.buffer).setUint32(0, value);
  return length;
};
const sshPart = bytes => join(sshUint32(bytes.length), bytes);
const sshInt = source => {
  const start = source.findIndex(value => value !== 0);
  const bytes = start < 0 ? new Uint8Array() : source.subarray(start);
  return sshPart(bytes[0] & 128 ? join(new Uint8Array(1), bytes) : bytes);
};

async function openSshPair(pair, options) {
  const { zipSync } = await import('fflate');
  const key = await crypto.subtle.exportKey('jwk', pair.privateKey);
  const comment = (options.comment || 'vipervoid-local').replace(/[\r\n\x00]/g, '').slice(0, 128);
  const curve = { 'P-256': 'nistp256', 'P-384': 'nistp384', 'P-521': 'nistp521' }[key.crv];
  const type = key.kty === 'RSA' ? 'ssh-rsa' : key.crv === 'Ed25519' ? 'ssh-ed25519' : 'ecdsa-sha2-' + curve;
  const name = key.kty === 'RSA' ? 'id_rsa' : key.crv === 'Ed25519' ? 'id_ed25519' : 'id_ecdsa';
  const str = value => sshPart(utf8(value));
  const mpi = value => sshInt(base64Bytes(value));
  const publicFields = type === 'ssh-rsa' ? join(mpi(key.e), mpi(key.n)) : type === 'ssh-ed25519'
    ? sshPart(base64Bytes(key.x))
    : join(str(curve), sshPart(join(new Uint8Array([4]), base64Bytes(key.x), base64Bytes(key.y))));
  const publicBlob = join(str(type), publicFields);
  const publicKey = type + ' ' + base64(publicBlob) + ' ' + comment + '\n';
  const material = type === 'ssh-rsa'
    ? join(mpi(key.n), mpi(key.e), mpi(key.d), mpi(key.qi), mpi(key.p), mpi(key.q))
    : type === 'ssh-ed25519' ? join(publicFields, sshPart(join(base64Bytes(key.d), base64Bytes(key.x))))
      : join(publicFields, mpi(key.d));
  const check = random(4);
  const details = join(check, check, str(type), material, str(comment));
  const padding = Uint8Array.from({ length: (8 - details.length % 8) % 8 }, (_, i) => i + 1);
  const privateKey = pem('OPENSSH PRIVATE KEY', join(utf8('openssh-key-v1\0'), str('none'), str('none'), sshUint32(0), sshUint32(1), sshPart(publicBlob), sshPart(join(details, padding))));
  const bundle = zipSync({ [name]: utf8(privateKey), [name + '.pub']: utf8(publicKey) });
  return { text: publicKey, filename: 'ssh-key-pair.zip', blob: new Blob([bundle], { type: 'application/zip' }) };
}

async function keyPair(v) {
  const algorithm = v.algorithm === 'RSA' ? rsaMint(v.bits) : v.algorithm === 'Ed25519' ? { name: 'Ed25519' }
    : { name: 'ECDSA', namedCurve: v.curve ?? 'P-256' };
  const pair = await crypto.subtle.generateKey(algorithm, true, ['sign', 'verify']);
  if (v.format === 'OpenSSH') return openSshPair(pair, v);
  if (v.format === 'JWK') {
    const publicKey = await crypto.subtle.exportKey('jwk', pair.publicKey);
    const privateKey = await crypto.subtle.exportKey('jwk', pair.privateKey);
    return download(JSON.stringify({ publicKey, privateKey }, null, 2) + '\n', 'key-pair.json', 'application/json');
  }
  const privateKey = pem('PRIVATE KEY', await crypto.subtle.exportKey('pkcs8', pair.privateKey));
  const publicKey = pem('PUBLIC KEY', await crypto.subtle.exportKey('spki', pair.publicKey));
  return download(privateKey + '\n' + publicKey, 'key-pair.txt');
}

export function uuid7() {
  const bytes = random(16);
  let timestamp = BigInt(Date.now());
  for (let i = 5; i >= 0; i--) {
    bytes[i] = Number(timestamp & 255n);
    timestamp >>= 8n;
  }
  bytes[6] = (bytes[6] & 15) | 112;
  bytes[8] = (bytes[8] & 63) | 128;
  const string = hex(bytes);
  return [string.slice(0, 8), string.slice(8, 12), string.slice(12, 16), string.slice(16, 20), string.slice(20)].join('-');
}

const redactSettings = [
  bool('Emails', true), bool('Phones', true), bool('Cards', true), field('names', 'Literal names or terms, one per line', '', 'textarea'),
  check('iban', 'IBANs'), check('ip', 'IPv4 addresses'), check('url', 'URLs'), check('ssn', 'US Social Security numbers'),
  choice('style', 'Replacement style', ['Custom', 'Blocks', 'Category label', 'Last four']), field('replacement', 'Replacement text', '[REDACTED]'),
];

function redact(input, v) {
  const mask = type => raw => v.style === 'Category label' ? '[' + type + ']'
    : v.style === 'Blocks' ? '█'.repeat([...raw].length)
      : v.style === 'Last four' && ['CARD', 'IBAN', 'PHONE'].includes(type) ? '•••• ' + raw.replace(/[\s-]/g, '').slice(-4)
        : v.replacement;
  if (enabled(v.url)) input = input.replace(/https?:\/\/[^\s<>"']+(?<![.,;:!?)}\]])/gi, mask('URL'));
  if (enabled(v.emails)) input = input.replace(/[\p{L}\w.!#$%&'*+/=?^{}|~-]+@(?:[\p{L}\d-]+\.)+[\p{L}]{2,}/gu, mask('EMAIL'));
  if (enabled(v.iban)) input = input.replace(/\b[A-Z]{2}\d{2}(?:[A-Z0-9]{4} ?){2,7}[A-Z0-9]{0,4}\b/gi, raw => {
    const data = raw.replace(/\s/g, '').toUpperCase();
    if (data.length < 15 || data.length > 34) return raw;
    const reordered = data.slice(4) + data.slice(0, 4);
    const valid = [...reordered].reduce((acc, char) => {
      const letter = /^[A-Z]$/.test(char);
      return (acc * (letter ? 100 : 10) + (letter ? char.charCodeAt(0) - 55 : Number(char))) % 97;
    }, 0) === 1;
    return valid ? mask('IBAN')(raw) : raw;
  });
  if (enabled(v.cards)) input = input.replace(/(?<!\d)(?:\d[ -]?){12,18}\d(?!\d)/g, raw => {
    const list = raw.replace(/\D/g, '').split('').reverse().map(Number);
    const sum = list.reduce((total, digit, i) => {
      const doubled = digit * (i % 2 + 1);
      return total + (doubled > 9 ? doubled - 9 : doubled);
    }, 0);
    return sum % 10 === 0 ? mask('CARD')(raw) : raw;
  });
  if (enabled(v.ssn)) input = input.replace(/\b(?!000|666|9\d\d)\d{3}[- ](?!00)\d{2}[- ](?!0000)\d{4}\b/g, mask('SSN'));
  if (enabled(v.ip)) input = input.replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, raw => raw.split('.').every(part => Number(part) <= 255) ? mask('IP')(raw) : raw);
  if (enabled(v.phones)) input = input.replace(/(?<![\w\d])(?:\+\d{1,3}[ .-]?)?(?:\(\d{2,4}\)|\d{2,4})[ .-]?\d{3,4}[ .-]?\d{3,4}(?![\w\d])/g, mask('PHONE'));
  for (const name of v.names.split(/\r?\n/).map(value => value.trim()).filter(Boolean).sort((a, b) => b.length - a.length)) {
    const literal = name.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&');
    input = input.replace(new RegExp('(?<![\\p{L}\\p{N}])' + literal + '(?![\\p{L}\\p{N}])', 'giu'), mask('TEXT'));
  }
  return download(input, 'redacted.txt');
}

export const securityTools = [
  security('password-generator', 'Password Generator', 'Generate uniform random passwords with configurable character groups and entropy.', (_, v) => password(v), [
    number('length', 'Length', 20, 4, 256), number('count', 'Quantity', 1, 1, 30), bool('Uppercase', true), bool('Lowercase', true),
    bool('Numbers', true), bool('Symbols', true), check('unambiguous', 'Exclude lookalike characters'),
  ], 'none'),
  security('passphrase-generator', 'Passphrase Generator', 'Generate random, pronounceable adjective–noun passphrase segments.', (_, v) => phrase(v), [
    number('words', 'Segments', 6, 4, 16), field('separator', 'Separator', '-'), check('capitalize', 'Capitalize segments'), check('digit', 'Add a random digit'), number('count', 'Quantity', 1, 1, 30),
  ], 'none'),
  security('random-string', 'Random String Generator', 'Generate secure random strings from a preset or editable character set.', (_, v) => {
    const alphabet = { Alphabetic: upper + lower, Alphanumeric: upper + lower + digits, Lowercase: lower + digits, Hexadecimal: digits + 'abcdef',
      Digits: digits, Base58: '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz', Custom: v.alphabet }[v.preset];
    return Array.from({ length: integer(v.count, 1, 100) }, () => randomFrom(alphabet, integer(v.length, 1, 4096))).join('\n');
  }, [
    choice('preset', 'Alphabet', ['Custom', 'Alphanumeric', 'Alphabetic', 'Lowercase', 'Hexadecimal', 'Digits', 'Base58']), field('alphabet', 'Custom characters', upper + lower + digits),
    number('length', 'Length', 24, 1, 4096), number('count', 'Quantity', 1, 1, 100),
  ], 'none'),
  security('secret-generator', 'Secret Key Generator', 'Generate secret random key material in hex, Base64 or Base64URL.', (_, v) => encoding(random(integer(v.bytes, 16, 128)), v.format), [
    number('bytes', 'Bytes', 32, 16, 128), formats,
  ], 'none'),
  security('random-hex', 'Random Hex Generator', 'Generate securely randomized hexadecimal bytes.', (_, v) => hex(random(integer(v.bytes, 1, 4096))), [number('bytes', 'Bytes', 32, 1, 4096)], 'none'),
  security('random-base64', 'Random Base64 / Key Generator', 'Generate random bytes in Base64, Base64URL or hex.', (_, v) => encoding(random(integer(v.bytes, 1, 4096)), v.format), [number('bytes', 'Bytes', 32, 1, 4096), { ...formats, value: 'Base64' }], 'none'),
  security('pin-generator', 'PIN Generator', 'Generate secure decimal PINs with leading zeros allowed.', (_, v) => Array.from({ length: integer(v.count, 1, 100) }, () => randomFrom(digits, integer(v.length, 3, 32))).join('\n'), [number('length', 'Digits', 6, 3, 32), number('count', 'Quantity', 1, 1, 100)], 'none'),
  security('uuid-generator', 'UUID Generator', 'Generate random UUID v4 or time-ordered UUID v7 values.', (_, v) => Array.from({ length: integer(v.count, 1, 1000) }, () => v.version === 'v7' ? uuid7() : crypto.randomUUID()).join('\n'), [choice('version', 'Version', ['v4', 'v7']), number('count', 'Quantity', 1, 1, 1000)], 'none'),
  security('text-redactor', 'Text Redactor', 'Replace detected emails, phone numbers, card numbers and literal names or terms.', redact, redactSettings),
  security('encrypt-text', 'Encrypt Text', 'Produce an authenticated AES-256-GCM message protected with a password.', async (input, v) => download(base64(await encryptBytes(utf8(input), v.password)), 'encrypted.txt'), [pass]),
  security('decrypt-text', 'Decrypt Text', 'Open a password-protected message created with Encrypt Text.', async (input, v) => download(utf8Text(await decryptBytes(base64Bytes(input), v.password)), 'decrypted.txt'), [pass]),
  security('hash-generator', 'Hash Generator', 'Compute or verify SHA-family digests and HMACs in three encodings.', async (input, v) => {
    const hash = await digest(utf8(input), v);
    if (!v.expected.trim()) return hash;
    const expected = v.format === 'Hex' ? v.expected.trim().toLowerCase() : v.expected.trim();
    return present({ hash, algorithm: v.algorithm, matches: same(utf8(v.format === 'Hex' ? hash.toLowerCase() : hash), utf8(expected)) });
  }, [hashSetting, formats, check('uppercase', 'Uppercase hexadecimal'), field('secret', 'HMAC secret (optional)', '', 'password'), field('expected', 'Expected digest (optional)')]),
  security('jwt-decoder', 'JWT Decoder', 'Decode claims and optionally verify an HMAC signature.', jwtInfo, [field('secret', 'Optional HMAC secret', '', 'password')]),
  security('jwt-inspect', 'Token Inspector', 'Inspect a JWT’s claims, validity times and optional HMAC signature.', jwtInfo, [field('secret', 'Optional HMAC secret', '', 'password')]),
  security('jwt-generator', 'JWT Generator / Signer', 'Sign a JSON claims object with an HMAC secret or a supplied asymmetric private key.', signJwt, [choice('algorithm', 'Signing algorithm', jwtAlgorithms), field('key', 'Signing secret or private key', '', 'textarea')]),
  { ...security('totp-generator', '2FA Code Generator (TOTP)', 'Show live authenticator codes and create setup QR codes from a Base32 secret or otpauth URI.', totp, [
    choice('algorithm', 'Algorithm', ['SHA-1', 'SHA-256', 'SHA-512']), number('digits', 'Code length', 6, 6, 8),
    number('period', 'Time step (seconds)', 30, 1, 3600), field('time', 'Unix time in seconds (optional)'),
  ], 'text'), mount: mountTotp },
  security('key-pair-generator', 'Key Pair Generator', 'Generate Ed25519, RSA or ECDSA key pairs in PEM, JWK or SSH public format.', (_, v) => keyPair(v), [
    choice('algorithm', 'Algorithm', ['Ed25519', 'RSA', 'ECDSA']), choice('curve', 'ECDSA curve', ['P-256', 'P-384', 'P-521']), sizeSetting, keyFormat,
  ], 'none'),
  security('ssh-key-generator', 'SSH Key Generator', 'Generate native OpenSSH public and private keys in a ZIP.', (_, v) => keyPair({ ...v, format: 'OpenSSH' }), [
    choice('algorithm', 'Algorithm', ['Ed25519', 'RSA', 'ECDSA']), choice('curve', 'ECDSA curve', ['P-256', 'P-384', 'P-521']), sizeSetting, field('comment', 'Public key comment', 'vipervoid-local'),
  ], 'none'),
  security('rsa-key-generator', 'RSA Key Generator', 'Generate RSA public and private keys in PEM or JWK.', (_, v) => keyPair({ ...v, algorithm: 'RSA' }), [sizeSetting, keyFormat], 'none'),
];
