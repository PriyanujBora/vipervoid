import { bytes, field, num, register, requireFiles, select, sizeLabel, stem, uniqueName, zipResult } from './shared.js'

const tool = register('Files', ['*/*'])
const archive = { accept: ['.zip', 'application/zip'] }
const textInput = { accept: undefined, input: 'none' }
const hex = data => Array.from(data, value => value.toString(16).padStart(2, '0')).join('')
const digest = async (file, algorithm = 'SHA-256') => hex(new Uint8Array(await crypto.subtle.digest(algorithm, await file.arrayBuffer())))
const pathOf = file => file.webkitRelativePath || file.name
const suffix = name => name.includes('.') ? name.split('.').at(-1).toLowerCase() : ''
const mime = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml', avif: 'image/avif',
  gif: 'image/gif', bmp: 'image/bmp', tiff: 'image/tiff', ico: 'image/x-icon', pdf: 'application/pdf', zip: 'application/zip',
  gz: 'application/gzip', tar: 'application/x-tar', json: 'application/json', xml: 'application/xml', yaml: 'application/yaml',
  txt: 'text/plain', csv: 'text/csv', md: 'text/markdown', html: 'text/html', css: 'text/css', js: 'text/javascript',
  wav: 'audio/wav', ogg: 'audio/ogg', flac: 'audio/flac', mp3: 'audio/mpeg', m4a: 'audio/mp4', mp4: 'video/mp4', webm: 'video/webm',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
}
const signatures = [
  ['89504e470d0a1a0a', 'PNG'], ['ffd8ff', 'JPEG'], ['47494638', 'GIF'], ['255044462d', 'PDF'],
  ['504b0304', 'ZIP container'], ['504b0506', 'Empty ZIP'], ['1f8b08', 'GZIP'], ['377abcaf271c', '7-Zip'],
  ['526172211a07', 'RAR'], ['424d', 'BMP'], ['49492a00', 'TIFF'], ['4d4d002a', 'TIFF'], ['664c6143', 'FLAC'],
  ['494433', 'MP3 with ID3'], ['4f676753', 'Ogg'], ['1a45dfa3', 'EBML (WebM / Matroska)'],
  ['7f454c46', 'ELF executable'], ['4d5a', 'Windows executable'], ['00010000', 'TrueType'], ['4f54544f', 'OpenType'],
]
function detect(data) {
  const value = hex(data)
  if (value.startsWith('52494646')) return ({ '57454250': 'WebP', '57415645': 'WAV', '41564920': 'AVI' })[value.slice(16, 24)] || 'RIFF'
  if (value.slice(8, 16) === '66747970') return /^(61766966|61766973)/.test(value.slice(16)) ? 'AVIF' : 'ISO base media (MP4 / HEIF)'
  return signatures.find(([prefix]) => value.startsWith(prefix))?.[1] || 'Unknown signature'
}

function hexDump(data, offset = 0) {
  const lines = []
  for (let index = 0; index < data.length; index += 16) {
    const chunk = data.slice(index, index + 16)
    const left = hex(chunk).match(/../g).join(' ').padEnd(47)
    const right = Array.from(chunk, n => n >= 32 && n <= 126 ? String.fromCharCode(n) : '.').join('')
    lines.push(`${(offset + index).toString(16).padStart(8, '0')}  ${left}  |${right}|`)
  }
  return lines.join('\n')
}

export async function archiveEntries(file, selected) {
  const { unzip } = await import('fflate')
  const names = Array.isArray(selected) ? new Set(selected) : selected?.trim() ? new Set(selected.split(/\r?\n/).map(name => name.trim()).filter(Boolean)) : undefined
  const entries = []
  let expanded = 0
  const output = await new Promise((resolve, reject) => {
    bytes(file).then(data => unzip(data, {
      filter({ name, size, originalSize }) {
        entries.push({ name, size, originalSize })
        if (!selected || name.endsWith('/') || (names && !names.has(name))) return false
        expanded += originalSize
        return expanded <= 512 * 1024 ** 2
      },
    }, (error, result) => error ? reject(error) : resolve(result))).catch(reject)
  })
  if (expanded > 512 * 1024 ** 2) throw new Error('Selected entries exceed the 512 MiB extraction limit.')
  const listing = entries.map(({ name, size, originalSize }) => `${name}\t${sizeLabel(originalSize)}\t(${sizeLabel(size)} compressed)`)
  return { output, listing, entries }
}

const magic = new TextEncoder().encode('vvenc001')
const legacyMagics = [new TextEncoder().encode('VISEENC1'), new TextEncoder().encode('JELLYENC1')]
const matchesMagic = (data, header) => data.length >= header.length + 48 && header.every((v, i) => data[i] === v)
async function fileKey(password, salt, usage) {
  if (!password) throw new Error('Enter a password.')
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 600_000 }, base, { name: 'AES-GCM', length: 256 }, false, [usage])
}
const passwordField = { key: 'password', label: 'Password', type: 'password', value: '' }
const renameFields = [
  field('pattern', 'Pattern ({name}, {n}, {date}, {size}, {ext})', '{n}-{name}{ext}'),
  num('start', 'Start number', 1, 0, 1_000_000),
  num('digits', 'Digits', 1, 1, 12),
  field('find', 'Find in basename'),
  field('replacement', 'Replace with'),
  { key: 'regex', label: 'Regular expression', type: 'checkbox', value: false },
  select('case', 'Letter case', ['Keep', 'lower', 'UPPER', 'Title']),
  select('spaces', 'Spaces', ['Keep spaces', 'Replace with hyphens', 'Replace with underscores']),
  select('order', 'Order', ['As added', 'Name', 'Date', 'Size']),
]

async function renameFiles(files, values) {
  const ordered = [...requireFiles(files)]
  if (values.order === 'Name') ordered.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
  if (values.order === 'Date') ordered.sort((a, b) => a.lastModified - b.lastModified)
  if (values.order === 'Size') ordered.sort((a, b) => a.size - b.size)
  const search = values.find && values.regex ? new RegExp(values.find, 'gu') : values.find
  const used = Object.create(null)
  const changes = ordered.map((file, index) => {
    const basename = stem(file.name), ext = file.name.slice(basename.length)
    const ordinal = String(Number(values.start) + index).padStart(Number(values.digits), '0')
    let name = search ? values.regex ? basename.replace(search, values.replacement) : basename.replaceAll(search, () => values.replacement) : basename
    if (values.case === 'lower') name = name.toLocaleLowerCase()
    if (values.case === 'UPPER') name = name.toLocaleUpperCase()
    if (values.case === 'Title') name = name.toLocaleLowerCase().replace(/(^|[^\p{L}])(\p{L})/gu, (_, prefix, letter) => prefix + letter.toLocaleUpperCase())
    if (values.spaces !== 'Keep spaces') name = name.replace(/\s+/g, values.spaces === 'Replace with hyphens' ? '-' : '_')
    const replacements = { name, ext, n: ordinal, index: ordinal, date: new Date(file.lastModified).toISOString().slice(0, 10), size: file.size }
    const rendered = values.pattern.replace(/\{(name|index|n|date|size|ext)\}/g, (_, key) => replacements[key])
    const candidate = (rendered.replace(/[\\/\x00-\x1f]/g, '_').trim() || name || ordinal) + (values.pattern.includes('{ext}') ? '' : ext)
    const finalName = uniqueName(used, candidate)
    used[finalName] = true
    return [finalName, file]
  })
  return { ...await zipResult(changes, 'renamed.zip'), text: changes.map(([name, file]) => `${file.name} → ${name}`).join('\n') }
}

export const fileTools = [
  tool('file-inspector', 'File Inspector', 'Inspect file signatures, checksum, size, media type and header bytes.', [], async files => {
    const reports = await Promise.all(requireFiles(files).map(async file => {
      const data = await bytes(file.slice(0, 512))
      const checksum = file.size <= 64 * 1024 ** 2 ? `SHA-256: ${await digest(file)}` : ''
      const candidate = data.every(value => value === 9 || value === 10 || value === 13 || value >= 32) ? new TextDecoder().decode(data, { stream: data.length < file.size }) : ''
      const preview = candidate.includes('\uFFFD') ? '' : candidate
      return [pathOf(file), detect(data), sizeLabel(file.size), file.type || mime[suffix(file.name)] || 'Unknown MIME type', file.lastModified ? new Date(file.lastModified).toISOString() : '', checksum, preview ? `\nText preview\n${preview}` : '', `\nFirst ${data.length} bytes\n${hexDump(data)}`].filter(Boolean).join('\n')
    }))
    return { text: reports.join('\n\n') }
  }),
  tool('file-type-detector', 'File Type Detector', 'Match magic bytes to common file formats.', [], async files => ({ text: (await Promise.all(requireFiles(files).map(async file => `${file.name}: ${detect(await bytes(file.slice(0, 64)))}`))).join('\n') })),
  tool('zip-create', 'ZIP Creator', 'Bundle several files into a compressed ZIP.', [field('name', 'Archive name', 'archive'), num('level', 'Compression level', 6, 0, 9)], (files, values) => zipResult(requireFiles(files).map(file => [pathOf(file), file]), `${values.name.replace(/\.zip$/i, '') || 'archive'}.zip`, Number(values.level))),
  tool('zip-browser', 'Archive Browser', 'List ZIP entries and their compressed and expanded sizes.', [], async files => ({ text: (await archiveEntries(requireFiles(files)[0])).listing.join('\n') || 'Empty archive' }), archive),
  tool('zip-tool', 'ZIP Extractor', 'Unpack selected entries or all files from a ZIP.', [{ key: 'entries', label: 'Entry paths, one per line (blank extracts all)', type: 'textarea', value: '' }], async (files, values) => {
    const { output, listing } = await archiveEntries(requireFiles(files)[0], values.entries || ' ')
    const entries = Object.entries(output)
    if (!entries.length) return { text: listing.length ? `No files matched. Available entries:\n${listing.join('\n')}` : 'Empty archive' }
    if (entries.length === 1) {
      const [name, data] = entries[0]
      return { blob: new Blob([data], { type: mime[suffix(name)] || 'application/octet-stream' }), filename: name.split('/').at(-1), text: listing.join('\n') }
    }
    return { ...await zipResult(entries, 'extracted.zip', 0), text: listing.join('\n') }
  }, archive),
  tool('batch-rename', 'Batch Rename', 'Apply patterns, counters, replacement, casing and ordering before exporting a ZIP.', renameFields, renameFiles),
  tool('file-compare', 'File Compare', 'Check byte equality and report the first differing offset.', [], async files => {
    const [first, second] = requireFiles(files, 2)
    const chunk = 1024 ** 2
    for (let offset = 0; offset < Math.min(first.size, second.size); offset += chunk) {
      const [a, b] = await Promise.all([bytes(first.slice(offset, offset + chunk)), bytes(second.slice(offset, offset + chunk))])
      const index = a.slice(0, b.length).findIndex((value, i) => value !== b[i])
      if (index !== -1) return { text: `First difference at byte ${offset + index} (zero-based).\n${first.name}: 0x${hex([a[index]])}\n${second.name}: 0x${hex([b[index]])}` }
    }
    return { text: first.size === second.size ? 'The files are byte-for-byte identical.' : `The shorter file ends at byte ${Math.min(first.size, second.size)} (zero-based).\n${first.name}: ${sizeLabel(first.size)}\n${second.name}: ${sizeLabel(second.size)}` }
  }),
  tool('duplicate-files', 'Duplicate File Finder', 'Group files by SHA-256 content hashes.', [], async files => {
    const groups = new Map()
    for (const file of requireFiles(files, 2)) {
      const hash = await digest(file)
      if (!groups.has(hash)) groups.set(hash, [])
      groups.get(hash).push(pathOf(file))
    }
    return { text: [...groups.values()].filter(group => group.length > 1).map(group => group.join('\n')).join('\n\n') || 'No identical files found.' }
  }),
  tool('file-size-analyzer', 'File Size Analyzer', 'Rank files by size and share of total storage.', [], async files => {
    const total = requireFiles(files).reduce((sum, file) => sum + file.size, 0)
    const rows = [...files].sort((a, b) => b.size - a.size).map(file => `${sizeLabel(file.size)}\t${(total ? file.size / total * 100 : 0).toFixed(1)}%\t${pathOf(file)}`)
    return { text: [`${files.length} files · ${sizeLabel(total)} total`, ...rows].join('\n') }
  }),
  tool('folder-inspector', 'Folder Overview', 'Summarize selected files by extension, count and total size.', [], async files => {
    const groups = new Map()
    for (const file of requireFiles(files)) {
      const key = suffix(file.name) || '(no extension)'
      const group = groups.get(key) || { count: 0, bytes: 0 }
      group.count++
      group.bytes += file.size
      groups.set(key, group)
    }
    return { text: [...groups].sort((a, b) => b[1].bytes - a[1].bytes).map(([ext, group]) => `${ext}\t${group.count}\t${sizeLabel(group.bytes)}`).join('\n') }
  }),
  tool('hex-viewer', 'Hex Viewer', 'Inspect bytes at an offset and search the displayed window for a hex sequence.', [num('offset', 'Starting byte', 0, 0, 4294967295), num('length', 'Bytes to show', 512, 16, 65536), field('find', 'Find hex', '', '89 50 4e 47')], async (files, values, text) => {
    const offset = Number(values.offset), length = Number(values.length)
    const source = files.length ? await bytes(files[0].slice(offset, offset + length)) : new TextEncoder().encode(text || '').slice(offset, offset + length)
    if (!files.length && !text) throw new Error('Choose a file or enter text to inspect.')
    const data = source
    const needle = values.find.replace(/\s/g, '').toLowerCase()
    if (needle && !/^(?:[\da-f]{2})+$/.test(needle)) throw new Error('Enter complete hexadecimal bytes, such as 89 50 4e 47.')
    const output = [...(needle ? [(() => {
      const value = hex(data)
      for (let index = 0; index <= value.length - needle.length; index += 2) if (value.startsWith(needle, index)) return `Match at byte ${offset + index / 2}.\n`
      return 'No match in this window.\n'
    })()] : []), hexDump(data, offset)]
    return { text: output.join('\n') || 'No bytes at that offset.' }
  }, { input: 'both' }),
  tool('mime-lookup', 'MIME Type Lookup', 'Look up common filename extensions and MIME media types.', [field('query', 'Extension or MIME type', '', '.png')], async (_, values, text) => {
    const query = (values.query || text).trim().toLowerCase().replace(/^\./, '')
    const matches = Object.entries(mime).filter(([ext, type]) => ext === query || type === query)
    return { text: matches.map(([ext, type]) => `.${ext}\t${type}`).join('\n') || 'No exact match in the built-in media type list.' }
  }, textInput),
  tool('file-hash', 'File Hash / Checksum', 'Calculate a SHA digest and compare it with an expected checksum.', [select('algorithm', 'Algorithm', ['SHA-256', 'SHA-384', 'SHA-512', 'SHA-1']), field('expected', 'Expected hexadecimal checksum')], async (files, values) => {
    const reports = []
    for (const file of requireFiles(files)) {
      const hash = await digest(file, values.algorithm)
      reports.push(`${hash}  ${file.name}${values.expected.trim() ? hash === values.expected.trim().toLowerCase() ? '  (match)' : '  (mismatch)' : ''}`)
    }
    return { text: reports.join('\n') }
  }),
  tool('encrypt-file', 'Encrypt File', 'Encrypt a file with AES-256-GCM and a password-derived key.', [passwordField], async (files, values) => {
    const file = requireFiles(files)[0]
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12))
    const key = await fileKey(values.password, salt, 'encrypt')
    const metadata = new TextEncoder().encode(JSON.stringify({ name: file.name, type: file.type }))
    const size = new Uint8Array(4)
    new DataView(size.buffer).setUint32(0, metadata.length)
    const payload = await new Blob([size, metadata, file]).arrayBuffer()
    const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: magic }, key, payload)
    return { blob: new Blob([magic, salt, iv, encrypted], { type: 'application/octet-stream' }), filename: `${file.name}.enc` }
  }),
  tool('decrypt-file', 'Decrypt File', 'Authenticate and restore a file encrypted by vipervoid.', [passwordField], async (files, values) => {
    const data = await bytes(requireFiles(files)[0])
    const activeMagic = [magic, ...legacyMagics].find(header => matchesMagic(data, header)) || null
    if (!activeMagic) throw new Error('Unrecognized encrypted file format.')
    const start = activeMagic.length
    const key = await fileKey(values.password, data.slice(start, start + 16), 'decrypt')
    let plain
    try {
      plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.slice(start + 16, start + 28), additionalData: activeMagic }, key, data.slice(start + 28))
    } catch {
      throw new Error('Decryption failed. The password is incorrect or the file has been damaged.')
    }
    const size = new DataView(plain).getUint32(0)
    const { name, type } = JSON.parse(new TextDecoder().decode(plain.slice(4, 4 + size)))
    return { blob: new Blob([plain.slice(4 + size)], { type }), filename: name }
  }, { accept: ['.enc'] }),
]

