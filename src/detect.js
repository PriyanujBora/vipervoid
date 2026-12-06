const extensionTypes = {
  pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg',
  gif: 'image/gif', webp: 'image/webp', avif: 'image/avif', svg: 'image/svg+xml',
  bmp: 'image/bmp', ico: 'image/x-icon', tiff: 'image/tiff', tif: 'image/tiff',
  heic: 'image/heic', heif: 'image/heif', mp3: 'audio/mpeg', mp4: 'video/mp4',
  webm: 'video/webm', mov: 'video/quicktime', wav: 'audio/wav', flac: 'audio/flac',
  ogg: 'audio/ogg', aac: 'audio/aac', m4a: 'audio/mp4', zip: 'application/zip',
  gz: 'application/gzip', tar: 'application/x-tar', txt: 'text/plain', md: 'text/markdown',
  csv: 'text/csv', json: 'application/json', xml: 'application/xml', yml: 'application/yaml',
  yaml: 'application/yaml', html: 'text/html', ics: 'text/calendar', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  epub: 'application/epub+zip'
};
const decoder = new TextDecoder();
export const fileExtension = name => name.toLowerCase().match(/\.([^.]+)$/)?.[1] ?? '';
export async function detectFile(file) {
  const bytes = new Uint8Array(await file.slice(0, 8192).arrayBuffer());
  const sample = decoder.decode(bytes);
  const text = sample.trimStart();
  const starts = (...prefix) => prefix.every((byte, index) => bytes[index] === byte);
  const at = (offset, signature) => Array.from(signature).every((letter, index) => bytes[offset + index] === letter.charCodeAt(0));
  const extension = fileExtension(file.name);
  let kind;
  if (at(0, '%PDF-')) kind = 'pdf';
  else if (starts(137, 80, 78, 71, 13, 10, 26, 10)) kind = 'png';
  else if (starts(255, 216, 255)) kind = 'jpg';
  else if (at(0, 'GIF87a') || at(0, 'GIF89a')) kind = 'gif';
  else if (at(0, 'RIFF') && at(8, 'WEBP')) kind = 'webp';
  else if (at(0, 'RIFF') && at(8, 'WAVE')) kind = 'wav';
  else if (at(0, 'ID3') || (bytes[0] === 255 && (bytes[1] & 0xe0) === 0xe0 && (bytes[1] & 0x06) !== 0 && (bytes[1] & 0x18) !== 0x08 && (bytes[2] & 0xf0) !== 0xf0)) kind = 'mp3';
  else if (at(0, 'fLaC')) kind = 'flac';
  else if (at(0, 'OggS')) kind = 'ogg';
  else if (at(0, 'BM')) kind = 'bmp';
  else if (starts(0, 0, 1, 0)) kind = 'ico';
  else if (at(0, 'II*\0') || at(0, 'MM\0*')) kind = 'tiff';
  else if (starts(31, 139)) kind = 'gz';
  else if (starts(80, 75, 3, 4) || starts(80, 75, 5, 6) || starts(80, 75, 7, 8)) {
    const tail = file.size > 8192 ? decoder.decode(await file.slice(-65557).arrayBuffer()) : sample;
    if (/application\/epub\+zip/.test(sample)) kind = 'epub';
    else if (tail.includes('[Content_Types].xml') && /word\//.test(tail)) kind = 'docx';
    else if (tail.includes('[Content_Types].xml') && /xl\//.test(tail)) kind = 'xlsx';
    else if (tail.includes('[Content_Types].xml') && /ppt\//.test(tail)) kind = 'pptx';
    else kind = 'zip';
  } else if (at(4, 'ftyp')) {
    if (/avif|avis/.test(sample.slice(8, 40))) kind = 'avif';
    else if (/heic|heix|hevc|hevx|mif1|msf1/.test(sample.slice(8, 40))) kind = 'heic';
    else if (at(8, 'qt  ')) kind = 'mov';
    else if (at(8, 'M4A ')) kind = 'm4a';
    else kind = 'mp4';
  } else if (starts(26, 69, 223, 163) && /webm/i.test(text.slice(0, 128))) kind = 'webm';
  else if (/^(?:<\?xml[^>]*>\s*)?(?:<!--[\s\S]*?-->\s*)*<svg(?:\s|>)/i.test(text)) kind = 'svg';
  else if (/^BEGIN:VCALENDAR(?:\r?\n|$)/i.test(text)) kind = 'ics';
  else if (!extension && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffd]/.test(sample) && text) {
    const type = detectText(text);
    kind = ({ json: 'json', csv: 'csv', xml: 'xml' })[type] || 'txt';
  }

  const declared = file.type.split(';', 1)[0].trim().toLowerCase();
  const mime = extensionTypes[kind] || (declared !== 'application/octet-stream' && declared) || extensionTypes[extension] || '';
  return { file, extension: kind || extension, mime, signature: Boolean(kind) };
}

const aliases = [['jpg','jpeg'], ['tif','tiff'], ['heif','heic']];
export function acceptsFile(entry, accepts = []) {
  return accepts.some(rule => {
    const value = rule.toLowerCase();
    if (value === '*' || value === '*/*') return true;
    if (value.startsWith('.')) {
      const ext = value.slice(1);
      return entry.extension === ext || aliases.some(group => group.includes(ext) && group.includes(entry.extension));
    }
    if (value.endsWith('/*')) return entry.mime.startsWith(value.slice(0, -1));
    return entry.mime === value;
  });
}

export function detectText(text) {
  const trimmed = text.slice(0, 8192).trim();
  try {
    if (/^[{[]/.test(trimmed) && JSON.parse(trimmed)) return 'json';
  } catch {
    if (/^[{[]/.test(trimmed)) return 'json';
  }
  if (/^https?:\/\/\S+$/i.test(trimmed)) return 'url';
  const rows = trimmed.split(/\r?\n/).filter(Boolean).slice(0, 5);
  if (rows.length > 1) {
    const count = line => line.replace(/"(?:[^"]|"")*"/g, '').split(',').length;
    const columns = count(rows[0]);
    if (columns > 1 && rows.every(row => count(row) === columns)) return 'csv';
  }
  if (/^\s*<\?xml/i.test(trimmed)) return 'xml';
  return 'text';
}
