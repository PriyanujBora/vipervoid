import { unzip } from 'fflate'
import { bytes, settings, stem, zipResult } from './shared.js'
import { normalizeCorners } from './perspective.js'
import { layerMask } from './image-adjustments.js'

const FILE_LIMIT = 128 * 1024 ** 2

export async function exportProject(id, base, values) {
  const layers = (values.layers || []).map(({ file, ...layer }, index) => file ? { ...layer, asset: 'layers/' + index, name: file.name, type: file.type } : layer)
  const descriptor = { version: 1, workspace: id, name: base.name, type: base.type, settings: { ...values, layers } }
  const binaries = (values.layers || []).flatMap((layer, index) => layer.file ? [['layers/' + index, layer.file]] : [])
  const entries = [['project.json', new TextEncoder().encode(JSON.stringify(descriptor))], ['original', base], ...binaries]
  return zipResult(entries, stem(base.name) + '.vipervoid', 0)
}

export async function importProject(id, file, fields) {
  if (file.size > FILE_LIMIT) throw new Error('Project files may be up to 128 MiB.')
  let expanded = 0
  const data = await new Promise((resolve, reject) => {
    bytes(file).then(content => unzip(content, { filter(info) {
      if (!/^(?:project\.json|original|layers\/\d+)$/.test(info.name)) return false
      expanded += info.originalSize
      return expanded <= FILE_LIMIT
    } }, (error, contents) => error ? reject(error) : resolve(contents))).catch(reject)
  })
  if (expanded > FILE_LIMIT) throw new Error('The expanded project exceeds 128 MiB.')
  if (!data['project.json'] || !data.original) throw new Error('This archive does not contain a vipervoid image project.')
  const descriptor = JSON.parse(new TextDecoder().decode(data['project.json']))
  if (descriptor.version !== 1 || descriptor.workspace !== id || typeof descriptor.name !== 'string') throw new Error('This project belongs to a different workspace or version.')
  const restoreFile = (buffer, name, type) => {
    if (!(buffer instanceof Uint8Array) || typeof name !== 'string' || typeof type !== 'string' || !type.startsWith('image/')) throw new Error('A project image is missing or invalid.')
    return new File([buffer], name, { type })
  }
  const source = descriptor.settings || {}
  const values = settings(fields)
  if (source.perspective != null) values.perspective = normalizeCorners(source.perspective)
  for (const field of fields) {
    const value = source[field.key]
    if (field.type === 'number') {
      const n = Number(value)
      if (Number.isFinite(n) && n >= (field.min ?? -Infinity) && n <= (field.max ?? Infinity)) values[field.key] = n
    } else if (field.type === 'color') {
      if (/^#[0-9a-f]{6}$/i.test(value)) values[field.key] = value
    } else if (field.type === 'select') {
      if (field.options.some(option => (typeof option === 'object' ? option.value : option) === value)) values[field.key] = value
    } else if (typeof value === 'string') values[field.key] = value.slice(0, 4000)
  }
  const safeNumber = (value, fallback, high = 100) => Number.isFinite(Number(value)) ? Math.min(high, Math.max(0, Number(value))) : fallback
  values.layers = Array.isArray(source.layers) ? source.layers.slice(0, 100).map(layer => {
    if (!layer || typeof layer !== 'object') throw new Error('Invalid image layer.')
    const base = {
      x: safeNumber(layer.x, 8),
      y: safeNumber(layer.y, 8),
      opacity: safeNumber(layer.opacity, 100),
      scale: safeNumber(layer.scale, 25),
      visible: Boolean(layer.visible),
    }
    if (layer.asset) {
      const crop = typeof layer.crop === 'string' ? layer.crop.slice(0, 100) : ''
      layerMask(crop)
      return { ...base, crop, file: restoreFile(data[layer.asset], layer.name, layer.type) }
    }
    return { ...base, text: String(layer.text || '').slice(0, 4000), color: /^#[0-9a-f]{6}$/i.test(layer.color) ? layer.color : '#fff' }
  }) : []
  const known = new Set(['Rectangle', 'Box', 'Ellipse', 'Arrow', 'Text', 'Line', 'Highlight', 'Redact', 'Pixelate', 'Brush'])
  values.marks = Array.isArray(source.marks) ? source.marks.slice(0, 1000).flatMap(mark => {
    if (!mark || !known.has(mark.kind) || !Array.isArray(mark.points) || !mark.points.length) return []
    const points = mark.points.slice(0, 8192).map(point => [safeNumber(point?.[0], 0, 1), safeNumber(point?.[1], 0, 1)])
    return [{ kind: mark.kind, points, text: String(mark.text || '').slice(0, 4000), color: /^#[0-9a-f]{6}$/i.test(mark.color) ? mark.color : '#000', weight: safeNumber(mark.weight, 6, 80) }]
  }) : []
  const type = descriptor.type || ({ svg: 'image/svg+xml', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', bmp: 'image/bmp', gif: 'image/gif', avif: 'image/avif' })[descriptor.name.split('.').at(-1).toLowerCase()] || 'image/png'
  return { file: restoreFile(data.original, descriptor.name, type), values }
}

