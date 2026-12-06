export const field = (key, label, value = '', type = 'text') => ({ key, label, type, value });
export const choice = (key, label, options, value = options[0]) => ({ key, label, type: 'select', options, value });
export const number = (key, label, value, min, max) => ({ key, label, type: 'number', value, min, max, step: 1 });
export const check = (key, label, value = false) => field(key, label, value, 'checkbox');
export const enabled = value => value === true || value === 'true' || value === 'on' || value === '1';

export const present = value => ({ text: typeof value === 'string' ? value : JSON.stringify(value, null, 2) });
export const download = (text, filename, type = 'text/plain;charset=utf-8') => ({
  text, filename, blob: new Blob([text], { type }),
});
export const jsonDownload = (value, spaces = 2) => download(JSON.stringify(value, null, spaces), 'result.json', 'application/json');
export const awaitInput = async ({ files = [], text = '' }) => files[0] ? files[0].text() : text;

export function make(category, id, title, description, process, fields = [], accept = ['.txt']) {
  return {
    id, category, title, description, fields, accept, input: 'both',
    async run(input = {}) {
      const defaults = Object.fromEntries(fields.map(item => [item.key, item.value]));
      const result = await process(await awaitInput(input), { ...defaults, ...input.values }, input.files ?? []);
      return typeof result === 'string' ? present(result) : result;
    },
  };
}

export const splitLines = text => text ? text.split(/\r\n|\n|\r/) : [];
export const utf8 = text => new TextEncoder().encode(text);
export const utf8Text = bytes => new TextDecoder('utf-8', { fatal: true }).decode(bytes);
export const hex = bytes => Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
export const escapeRegex = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function integer(value, min, max) {
  const numeric = Number(value);
  if (!Number.isInteger(numeric) || numeric < min || numeric > max) throw new Error(`Enter an integer between ${min} and ${max}.`);
  return numeric;
}

export function parsedJson(text) {
  const source = text.replace(/^\uFEFF/, '');
  try {
    return JSON.parse(source);
  } catch (error) {
    const position = /position (\d+)/i.exec(error.message);
    const end = /unexpected end/i.test(error.message);
    if (!position && !end) throw new Error('Invalid JSON. ' + error.message);
    const lines = source.slice(0, position ? Number(position[1]) : source.length).split(/\r\n|\r|\n/);
    throw new Error(`Invalid JSON at line ${lines.length}, column ${lines.at(-1).length + 1}. ${error.message}`);
  }
}

export function base64(bytes) {
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 32768) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 32768));
  }
  return btoa(binary);
}

export function base64Bytes(input) {
  const text = input.replace(/^data:[^,]*;base64,/i, '').replace(/\s/g, '').replace(/-/g, '+').replace(/_/g, '/');
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(text) || text.length % 4 === 1 || (text.includes('=') && text.length % 4 !== 0)) {
    throw new Error('Enter valid Base64 or Base64URL.');
  }
  return Uint8Array.from(atob(text), char => char.charCodeAt(0));
}

export const base64Url = bytes => base64(bytes).replace(/=+$/, '').replaceAll('+', '-').replaceAll('/', '_');
