
export function requireFiles(files, count = 1) {
  if (files.length < count) throw new Error(`Choose at least ${count} file${count === 1 ? '' : 's'}.`)
  return files
}

export function stem(name) {
  const extension = name.lastIndexOf('.')
  const separator = Math.max(name.lastIndexOf('/'), name.lastIndexOf('\\'))
  return extension > separator + 1 ? name.slice(0, extension) : name
}
export const num = (key, label, value, min, max, step = 1) => ({ key, label, type: 'number', value, min, max, step })
export const field = (key, label, value = '', placeholder = '') => ({ key, label, type: 'text', value, placeholder })
export const select = (key, label, options, value = options[0]) => ({ key, label, type: 'select', options, value })
export function settings(fields, values) {
  return { ...Object.fromEntries((fields || []).map(item => [item.key, item.value])), ...values }
}

export const bytes = async blob => new Uint8Array(await blob.arrayBuffer())
export const sizeLabel = n => n < 1024 ? `${n} B` : n < 1024 ** 2 ? `${(n / 1024).toFixed(1)} KiB` : `${(n / 1024 ** 2).toFixed(2)} MiB`

export function canvas(width, height) {
  const w = Math.max(1, Math.round(width)), h = Math.max(1, Math.round(height))
  if (!Number.isFinite(w * h) || w > 16384 || h > 16384 || w * h > 64_000_000) throw new Error('The requested canvas exceeds 16,384 pixels per side or 64 megapixels.')
  if (globalThis.__vipervoid_node?.createCanvas) return globalThis.__vipervoid_node.createCanvas(w, h)
  const element = document.createElement('canvas')
  element.width = w
  element.height = h
  return element
}

export async function image(file) {
  if (globalThis.__vipervoid_node?.loadImage) return globalThis.__vipervoid_node.loadImage(file)
  const url = URL.createObjectURL(file)
  const bitmap = new Image()
  try {
    bitmap.src = url
    await bitmap.decode()
    if (!bitmap.naturalWidth || !bitmap.naturalHeight) throw new Error('The image has no dimensions.')
    return bitmap
  } catch {
    throw new Error(`Could not decode ${file.name || 'the image'} in this browser.`)
  } finally {
    URL.revokeObjectURL(url)
  }
}

export const formats = ['png', 'jpeg', 'webp', 'avif']
let nativeAvif
export async function imageBlob(surface, format = 'png', quality = 0.85) {
  if (!formats.includes(format)) throw new Error('Choose a supported output format.')
  const type = `image/${format}`
  if (globalThis.__vipervoid_node?.encodeCanvas) return globalThis.__vipervoid_node.encodeCanvas(surface, format, quality)
  if (format === 'avif') {
    nativeAvif ??= new Promise(resolve => canvas(1, 1).toBlob(blob => resolve(blob?.type === type), type))
    if (!await nativeAvif) {
      const { encodeAvif } = await import('./avif.js')
      return encodeAvif(surface, quality)
    }
  }
  const blob = await new Promise(resolve => surface.toBlob(resolve, type, quality))
  if (blob?.type !== type) throw new Error(`This browser cannot encode ${format.toUpperCase()} images.`)
  return blob
}

export function uniqueName(entries, name) {
  const base = stem(name)
  const ext = name.slice(base.length)
  let result = name
  for (let count = 2; Object.hasOwn(entries, result); count++) result = `${base}-${count}${ext}`
  return result
}

export async function zipResult(entries, filename = 'results.zip', level = 6) {
  const { zip } = await import('fflate')
  const data = Object.create(null)
  for (const [original, file] of entries) {
    const name = original.replaceAll('\\', '/').split('/').filter(part => part && part !== '.' && part !== '..').join('/')
    if (!name) continue
    data[uniqueName(data, name)] = file instanceof Blob ? await bytes(file) : file
  }
  const compressed = await new Promise((resolve, reject) => zip(data, { level }, (error, output) => error ? reject(error) : resolve(output)))
  return { blob: new Blob([compressed], { type: 'application/zip' }), filename }
}

export function selectPages(input, count) {
  if (!input?.trim() || input.trim() === 'all') return Array.from({ length: count }, (_, i) => i)
  return input.split(',').flatMap(term => {
    const match = term.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/)
    if (!match) throw new Error('Use page numbers and ranges, for example 1, 3-5, 2.')
    const from = Number(match[1]), to = Number(match[2] || match[1])
    if (from < 1 || from > count || to < 1 || to > count) throw new Error(`Page numbers must be between 1 and ${count}.`)
    return Array.from({ length: Math.abs(from - to) + 1 }, (_, i) => from - 1 + i * (to >= from ? 1 : -1))
  })
}

export function register(category, accept) {
  return (id, title, description, fields, run, overrides = {}) => ({
    id, title, category, description, accept, fields, ...(!accept?.length ? { input: 'none' } : {}), ...overrides,
    run: async ({ files = [], text = '', values = {} } = {}) => run(files, settings(fields, values), text),
  })
}

