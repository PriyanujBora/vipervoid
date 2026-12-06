import { choice, field, integer, make, number, present } from './shared.js';

function ipv4(input) {
  const chunks = input.trim().split('.');
  if (chunks.length !== 4 || chunks.some(value => !/^(?:0|[1-9]\d{0,2})$/.test(value) || Number(value) > 255)) throw new Error('Enter a valid dotted IPv4 address.');
  return chunks.reduce((value, part) => (value << 8n) | BigInt(part), 0n);
}

function ipv4Text(value) {
  if (value < 0n || value > 0xffffffffn) throw new Error('IPv4 values must fit in 32 bits.');
  return [24n, 16n, 8n, 0n].map(bits => String((value >> bits) & 255n)).join('.');
}

export function subnet(input) {
  const [address, bits, extra] = input.split('/');
  if (!/^\d{1,2}$/.test(bits ?? '') || extra !== undefined) throw new Error('Enter IPv4 CIDR notation, for example 192.0.2.12/24.');
  const prefix = integer(bits, 0, 32);
  const count = 1n << BigInt(32 - prefix);
  const mask = 0x100000000n - count;
  const value = ipv4(address);
  const start = value & mask, end = start + count - 1n;
  return { prefix, count, mask, start, end };
}

function subnetInfo({ prefix, count, mask, start, end }) {
  const reserve = prefix <= 30 ? 1n : 0n;
  return {
    cidr: ipv4Text(start) + '/' + prefix, netmask: ipv4Text(mask), wildcard: ipv4Text(mask ^ 0xffffffffn), network: ipv4Text(start), broadcast: prefix <= 30 ? ipv4Text(end) : null,
    size: Number(count), usableHosts: Number(count - 2n * reserve), firstHost: ipv4Text(start + reserve), lastHost: ipv4Text(end - reserve),
  };
}

function splitSubnet(input, values) {
  const parent = subnet(input);
  const prefix = integer(values.prefix, parent.prefix, 32);
  const count = 2 ** (prefix - parent.prefix);
  if (count > 8192) throw new Error('Choose a prefix that produces at most 8,192 subnets.');
  const size = 1n << BigInt(32 - prefix);
  return Array.from({ length: count }, (_, i) => ipv4Text(parent.start + BigInt(i) * size) + '/' + prefix).join('\n');
}

function rangeCidrs(input, values) {
  const endpoints = input.trim().split(/\s*[-,\s]\s*/).filter(Boolean);
  let left = ipv4(endpoints[0] ?? '');
  const right = ipv4(values.end || endpoints[1] || '');
  if (left > right) throw new Error('The start must be less than or equal to the end.');
  const blocks = [];
  while (left <= right) {
    let bits = 0;
    while (bits < 32) {
      const next = 1n << BigInt(bits + 1);
      if ((left & (next - 1n)) !== 0n || left + next - 1n > right) break;
      bits++;
    }
    blocks.push(ipv4Text(left) + '/' + (32 - bits));
    left += 1n << BigInt(bits);
  }
  return blocks.join('\n');
}

function ipv6(input) {
  let val = input.toLowerCase();
  if (val.includes('.')) {
    const lastColon = val.lastIndexOf(':');
    if (lastColon < 0) throw new Error('Enter a valid IPv6 address.');
    const tail = ipv4(val.slice(lastColon + 1));
    val = val.slice(0, lastColon + 1) + (tail >> 16n).toString(16) + ':' + (tail & 65535n).toString(16);
  }
  const halves = val.split('::');
  if (halves.length > 2) throw new Error('IPv6 may contain one compressed zero run.');
  const [left, right = []] = halves.map(part => part ? part.split(':') : []);
  const count = left.length + right.length;
  if (left.concat(right).some(chunk => !/^[0-9a-f]{1,4}$/.test(chunk)) || (halves.length === 1 ? count !== 8 : count >= 8)) {
    throw new Error('Enter a valid IPv6 address.');
  }
  const parts = halves.length === 1 ? left : [...left, ...new Array(8 - count).fill('0'), ...right];
  return parts.reduce((n, part) => (n << 16n) | BigInt('0x' + part), 0n);
}

function ipv6Text(value, compressed = false) {
  const parts = Array.from({ length: 8 }, (_, i) => Number(value >> BigInt(16 * (7 - i)) & 65535n));
  if (!compressed) return parts.map(part => part.toString(16).padStart(4, '0')).join(':');
  let best = [0, 1];
  for (let start = 0; start < parts.length;) {
    if (parts[start]) { start++; continue; }
    let end = start + 1;
    while (end < parts.length && parts[end] === 0) end++;
    if (end - start > best[1]) best = [start, end - start];
    start = end;
  }
  const strings = parts.map(part => part.toString(16));
  return best[1] < 2 ? strings.join(':') : strings.slice(0, best[0]).join(':') + '::' + strings.slice(best[0] + best[1]).join(':');
}

function ipv6Info(input) {
  const [address, prefix = '128', extra] = input.trim().split('/');
  if (extra !== undefined || !/^\d{1,3}$/.test(prefix)) throw new Error('Enter an IPv6 address with an optional /prefix.');
  const value = ipv6(address);
  const length = integer(prefix, 0, 128);
  const size = 1n << BigInt(128 - length);
  const network = value / size * size;
  const family = value === 0n ? 'Unspecified' : value === 1n ? 'Loopback' : value >> 32n === 0xffffn ? 'IPv4-mapped'
    : value >> 120n === 255n ? 'Multicast' : value >> 118n === 1018n ? 'Link-local' : value >> 121n === 126n ? 'Unique local' : 'Unicast';
  return present({ address: ipv6Text(value, true), expanded: ipv6Text(value), prefixLength: length, family,
    cidr: ipv6Text(network, true) + '/' + length, firstAddress: ipv6Text(network, true), lastAddress: ipv6Text(network + size - 1n, true), addressCount: String(size), decimal: String(value) });
}

function convertIP(input, values) {
  let value;
  const raw = input.trim();
  const rules = { Decimal: /^\d+$/, Hex: /^(?:0x)?[a-f0-9]{1,8}$/i, Binary: /^(?:0b)?[01]{1,32}$/i };
  if (values.from === 'IPv4') value = ipv4(raw);
  else {
    if (!rules[values.from].test(raw)) throw new Error('Enter a valid ' + values.from.toLowerCase() + ' IPv4 value.');
    if (values.from === 'Hex') value = BigInt(raw.toLowerCase().startsWith('0x') ? raw : '0x' + raw);
    else if (values.from === 'Binary') value = BigInt(raw.toLowerCase().startsWith('0b') ? raw : '0b' + raw);
    else value = BigInt(raw);
  }
  const dotted = ipv4Text(value);
  return present({ ipv4: dotted, decimal: String(value), hex: '0x' + value.toString(16).padStart(8, '0'),
    binary: value.toString(2).padStart(32, '0'), ipv6Mapped: '::ffff:' + dotted });
}

function symbolsMode(input) {
  const value = input.trim();
  if (/^[0-7]{3,4}$/.test(value)) return Number.parseInt(value, 8);
  const match = /^[dlcbps-]?([r-][w-][xsS-])([r-][w-][xsS-])([r-][w-][xtT-])$/.exec(value);
  if (!match) throw new Error('Enter 3–4 octal digits or an ls-style mode such as rwxr-xr-x.');
  let flags = 0;
  for (let i = 1; i <= 3; i++) {
    const [read, write, execute] = match[i];
    const normal = (read === 'r' ? 4 : 0) | (write === 'w' ? 2 : 0) | ('xst'.includes(execute) ? 1 : 0);
    flags |= normal << 3 * (3 - i);
    if ('sStT'.includes(execute)) flags |= 1 << (12 - i);
  }
  return flags;
}

function chmod(input, values) {
  let flags = symbolsMode(input);
  if (values.umask.trim()) flags &= ~symbolsMode(values.umask) & 0xfff;
  const octal = flags.toString(8).padStart(values.special || flags > 511 ? 4 : 3, '0');
  const specials = ['sS', 'sS', 'tT'];
  const symbols = ['u', 'g', 'o'].map((_, index) => {
    const mode = (flags >> (6 - 3 * index)) & 7;
    const special = Boolean(flags & (1 << (11 - index)));
    return (mode & 4 ? 'r' : '-') + (mode & 2 ? 'w' : '-') + (special ? specials[index][mode & 1 ? 0 : 1] : mode & 1 ? 'x' : '-');
  });
  return present({ octal, symbolic: symbols.join(''), command: 'chmod ' + octal + ' <file>', owner: symbols[0], group: symbols[1], other: symbols[2] });
}

const dev = (id, title, description, run, fields) => ({ ...make('Developer', id, title, description, run, fields, []), input: 'text' });
export const networkTools = [
  dev('subnet-calculator', 'Subnet / CIDR Calculator', 'Calculate IPv4 subnet boundaries, masks and usable addresses.', input => present(subnetInfo(subnet(input.trim())))),
  dev('cidr-splitter', 'Subnet Splitter', 'Split a parent IPv4 CIDR into equal subnet blocks.', splitSubnet, [number('prefix', 'Child prefix length', 24, 0, 32)]),
  dev('ip-range-to-cidr', 'IP Range to CIDR', 'Compute the smallest list of CIDR blocks for an inclusive IPv4 range.', rangeCidrs, [field('end', 'Ending address (optional if included in input)')]),
  dev('ipv6-calculator', 'IPv6 Calculator', 'Expand, compress and calculate IPv6 network ranges.', ipv6Info),
  dev('ip-converter', 'IP Address Converter', 'Convert IPv4 addresses to dotted, decimal, hex, binary and mapped IPv6 notation.', convertIP, [choice('from', 'Input format', ['IPv4', 'Decimal', 'Hex', 'Binary'])]),
  dev('chmod-calculator', 'chmod Calculator', 'Convert Unix permission modes and optionally apply a umask.', chmod, [field('umask', 'Optional umask')]),
];
