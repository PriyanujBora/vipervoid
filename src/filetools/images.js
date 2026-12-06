import { bytes, canvas, field, formats, image, imageBlob, num, register, requireFiles, select, sizeLabel, stem, zipResult } from './shared.js'
import { renderMarks } from './image-marks.js'
import { rectifyImage } from './perspective.js'
import { adjustPhoto, convolveSurface, layerMask, photoAdjustmentFields } from './image-adjustments.js'

const tool = register('Images', ['image/*', '.svg'])
const output = select('format', 'Output format', formats)
const quality = num('quality', 'Quality (%)', 85, 1, 100)
const width = num('width', 'Width (px, 0 keeps ratio)', 0, 0, 16384)
const height = num('height', 'Height (px, 0 keeps ratio)', 0, 0, 16384)
const degrees = num('angle', 'Clockwise rotation (degrees)', 0, -360, 360)
const flip = select('flip', 'Mirror', ['None', 'Horizontal', 'Vertical', 'Both'])
const ratio = select('ratio', 'Aspect ratio', ['Original', '1:1', '4:5', '3:2', '4:3', '16:9', '9:16'])
const rect = field('rect', 'Selection: left, top, width, height (pixels)', '', '0, 0, 600, 400')
const color = (key, label, value) => ({ key, label, value, type: 'color' })
const strength = (value = 50, label = 'Strength (%)') => num('strength', label, value, 0, 100)
const noInput = { accept: undefined, input: 'none' }

function getCrop(bitmap, values) {
  const w = bitmap.naturalWidth || bitmap.width, h = bitmap.naturalHeight || bitmap.height
  if (values.rect?.trim()) {
    const entries = values.rect.split(',').map(Number)
    const [x, y, width, height] = entries
    if (entries.length !== 4 || !entries.every(Number.isFinite) || x < 0 || y < 0 || width <= 0 || height <= 0 || x + width > w || y + height > h) throw new Error('The selection must fit inside the image.')
    return entries
  }
  if (values.ratio && values.ratio !== 'Original') {
    const [a, b] = values.ratio.split(':').map(Number)
    const width = Math.min(w, h * a / b), height = width * b / a
    return [(w - width) / 2, (h - height) / 2, width, height]
  }
  return [0, 0, w, h]
}

function transform(bitmap, values) {
  const [x, y, w, h] = getCrop(bitmap, values)
  const width = Number(values.width) || (Number(values.height) ? Number(values.height) * w / h : w)
  const height = Number(values.height) || (Number(values.width) ? Number(values.width) * h / w : h)
  const theta = Number(values.angle || 0) * Math.PI / 180
  const sine = Math.abs(Math.sin(theta)), cosine = Math.abs(Math.cos(theta))
  const surface = canvas(width * cosine + height * sine, width * sine + height * cosine)
  const ctx = surface.getContext('2d')
  if (values.format === 'jpeg') {
    ctx.fillStyle = values.background || '#ffffff'
    ctx.fillRect(0, 0, surface.width, surface.height)
  }
  ctx.translate(surface.width / 2, surface.height / 2)
  ctx.rotate(theta)
  ctx.scale(['Horizontal', 'Both'].includes(values.flip) ? -1 : 1, ['Vertical', 'Both'].includes(values.flip) ? -1 : 1)
  ctx.filter = values.filter || 'none'
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(bitmap, x, y, w, h, -width / 2, -height / 2, width, height)
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.filter = 'none'
  return surface
}

async function exportImage(surface, fileName, values, suffix = '') {
  const format = values.format || 'png'
  const blob = await imageBlob(surface, format, Number(values.quality ?? 85) / 100)
  return { blob, filename: `${stem(fileName)}${suffix}.${format === 'jpeg' ? 'jpg' : format}` }
}

function effectTool(id, title, description, fields, apply) {
  return tool(id, title, description, [...fields, output], async (files, values) => {
    const [file] = requireFiles(files)
    const bitmap = await image(file)
    const surface = await apply(bitmap, values)
    return exportImage(surface, file.name, values, `-${id.replace(/^image-/, '')}`)
  })
}

function batch(id, title, description, fields, forced) {
  return tool(id, title, description, fields, async (files, values) => {
    const settings = { ...values, ...forced }
    const entries = []
    for (const file of requireFiles(files)) {
      const bitmap = await image(file)
      const perFile = { ...settings }
      if (perFile.format === 'same') {
        const type = file.type.split('/')[1]?.toLowerCase()
        perFile.format = formats.includes(type) ? type : 'png'
      }
      if (settings.resizeMode === 'none') perFile.width = perFile.height = 0
      if (settings.resizeMode === 'percent' || settings.resizeMode === 'fit') {
        const [, , cropWidth, cropHeight] = getCrop(bitmap, perFile)
        const scale = settings.resizeMode === 'percent' ? Number(settings.percent) / 100 : Math.min(1, Number(settings.longest) / Math.max(cropWidth, cropHeight))
        if (!(scale > 0)) throw new Error('Enter a positive size.')
        perFile.width = cropWidth * scale
        perFile.height = cropHeight * scale
      }
      const suffix = String(settings.suffix || '').replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_').trim()
      const result = await exportImage(transform(bitmap, perFile), file.name, perFile, suffix)
      entries.push([result.filename, result.blob])
    }
    if (entries.length === 1 && forced?.single) return { blob: entries[0][1], filename: entries[0][0] }
    return zipResult(entries, `${id}.zip`, 0)
  })
}

const presets = { Original: 'none', Noir: 'grayscale(100%) contrast(130%)', Warm: 'sepia(45%) saturate(135%)', Matte: 'contrast(75%) brightness(112%) saturate(85%)', Cool: 'hue-rotate(18deg) saturate(80%)', Fade: 'contrast(82%) brightness(112%)' }
const textFields = [field('caption', 'Text'), color('ink', 'Text color', '#ffffff'), num('textSize', 'Text size (px, 0 = automatic)', 0, 0, 500), select('position', 'Position', ['Bottom', 'Top', 'Center'])]
function drawText(surface, values, options = {}) {
  if (!values.caption?.trim()) return surface
  const ctx = surface.getContext('2d')
  const size = Number(values.textSize) || Math.max(12, surface.width / 18)
  const lines = values.caption.split('\n')
  const spacing = size * 1.18, margin = Math.max(8, size / 3)
  const top = values.position === 'Top' ? margin : values.position === 'Center' ? (surface.height - spacing * lines.length) / 2 : surface.height - spacing * lines.length - margin
  ctx.font = `700 ${size}px system-ui, sans-serif`
  ctx.textBaseline = 'top'
  ctx.textAlign = 'center'
  ctx.lineJoin = 'round'
  ctx.lineWidth = Math.max(2, size / 12)
  ctx.strokeStyle = '#191919'
  ctx.fillStyle = values.ink || '#ffffff'
  ctx.globalAlpha = options.opacity || 1
  for (const [index, line] of lines.entries()) {
    ctx.strokeText(line, surface.width / 2, top + index * spacing, surface.width - margin * 2)
    ctx.fillText(line, surface.width / 2, top + index * spacing, surface.width - margin * 2)
  }
  ctx.globalAlpha = 1
  return surface
}
async function compositeLayers(surface, layers = []) {
  const ctx = surface.getContext('2d')
  for (const layer of layers) {
    if (!layer.visible) continue
    const x = surface.width * Number(layer.x) / 100, y = surface.height * Number(layer.y) / 100
    ctx.globalAlpha = Number(layer.opacity) / 100
    if (layer.file) {
      const bitmap = await image(layer.file)
      const width = surface.width * Number(layer.scale) / 100
      const height = width * bitmap.naturalHeight / bitmap.naturalWidth
      const mask = layerMask(layer.crop)
      if (mask) {
        const [left, top, clippedWidth, clippedHeight] = mask
        ctx.save()
        ctx.beginPath()
        ctx.rect(x + width * left, y + height * top, width * clippedWidth, height * clippedHeight)
        ctx.clip()
        ctx.drawImage(bitmap, x, y, width, height)
        ctx.restore()
      } else {
        ctx.drawImage(bitmap, x, y, width, height)
      }
    } else if (layer.text) {
      ctx.fillStyle = layer.color
      ctx.font = `bold ${Math.max(8, surface.width * Number(layer.scale) / 100)}px system-ui, sans-serif`
      ctx.textBaseline = 'top'
      ctx.fillText(layer.text, x, y, Math.max(1, surface.width - x))
    }
  }
  ctx.globalAlpha = 1
  return surface
}
function frame(bitmap, values, style = 'plain') {
  const imageWidth = bitmap.naturalWidth || bitmap.width, imageHeight = bitmap.naturalHeight || bitmap.height
  const edge = Number(values.padding)
  const top = ['plain', 'Phone', 'Laptop'].includes(style) ? 0 : Math.max(28, imageWidth / 24)
  const frameEdge = ['Phone', 'Laptop'].includes(style) ? Math.max(8, imageWidth * .015) : 0
  const shellWidth = imageWidth + frameEdge * 2, shellHeight = imageHeight + frameEdge * 2 + top
  let width = shellWidth + edge * 2, height = shellHeight + edge * 2
  const [a, b] = values.aspect?.split(':').map(Number) || []
  if (a && b) {
    width = Math.max(width, height * a / b)
    height = Math.max(height, width * b / a)
  }
  const surface = canvas(width, height)
  const ctx = surface.getContext('2d')
  const x = (surface.width - shellWidth) / 2, y = (surface.height - shellHeight) / 2
  const round = Math.min(Number(values.corner ?? 0) + (style === 'Phone' ? frameEdge : 0), Math.min(shellWidth, shellHeight) / 2)
  if (values.backdrop === 'Gradient') {
    const radians = Number(values.gradientAngle) * Math.PI / 180, length = Math.abs(surface.width * Math.cos(radians)) + Math.abs(surface.height * Math.sin(radians))
    const dx = Math.cos(radians) * length / 2, dy = Math.sin(radians) * length / 2
    const gradient = ctx.createLinearGradient(surface.width / 2 - dx, surface.height / 2 - dy, surface.width / 2 + dx, surface.height / 2 + dy)
    gradient.addColorStop(0, values.background)
    gradient.addColorStop(1, values.backgroundTwo)
    ctx.fillStyle = gradient
  } else if (values.backdrop === 'Blur') {
    const scale = Math.max(surface.width / imageWidth, surface.height / imageHeight) * 1.14
    const w = imageWidth * scale, h = imageHeight * scale
    ctx.filter = 'blur(28px)'
    ctx.drawImage(bitmap, (surface.width - w) / 2, (surface.height - h) / 2, w, h)
    ctx.filter = 'none'
    ctx.fillStyle = '#1113'
  } else if (values.backdrop !== 'Transparent') {
    ctx.fillStyle = values.background
  }
  if (values.backdrop !== 'Transparent') ctx.fillRect(0, 0, surface.width, surface.height)
  ctx.fillStyle = values.theme === 'Light' ? '#f1f2f4' : '#20242d'
  ctx.shadowColor = '#0006'
  ctx.shadowBlur = Number(values.shadow)
  ctx.shadowOffsetY = Number(values.shadow) / 4
  ctx.beginPath()
  ctx.roundRect(x, y, shellWidth, shellHeight, round)
  ctx.fill()
  ctx.shadowColor = 'transparent'
  ctx.save()
  ctx.clip()
  ctx.drawImage(bitmap, x + frameEdge, y + frameEdge + top)
  if (top) {
    ctx.font = `${top / 2.7}px system-ui`
    ctx.textBaseline = 'middle'
    ctx.fillStyle = values.theme === 'Light' ? '#27292f' : '#ebedf3'
    ctx.fillText(values.title || (style === 'browser' ? 'example.com' : 'Screenshot'), x + (style === 'macOS' ? 56 : 12), y + top / 2, Math.max(1, imageWidth - 70))
    if (style === 'macOS') ['#ff6057', '#febc2e', '#28c840'].forEach((dot, index) => {
      ctx.fillStyle = dot
      ctx.beginPath()
      ctx.arc(x + 12 + index * 14, y + top / 2, 4.5, 0, Math.PI * 2)
      ctx.fill()
    })
    if (style === 'Windows') ctx.fillText('–   □   ×', x + imageWidth - 76, y + top / 2)
  }
  ctx.restore()
  if (style === 'Laptop') {
    ctx.fillStyle = values.theme === 'Light' ? '#bfc3cc' : '#32343c'
    ctx.beginPath()
    ctx.roundRect(x - frameEdge, y + shellHeight - frameEdge * .3, shellWidth + frameEdge * 2, frameEdge, frameEdge / 2)
    ctx.fill()
  }
  return surface
}
const frameFields = [num('padding', 'Padding (px)', 48, 0, 800), num('shadow', 'Shadow blur (px)', 30, 0, 100), color('background', 'Background', '#dce5f5'), field('title', 'Window title')]
const fontFilter = (preset, custom = '') => [presets[preset] === 'none' ? '' : presets[preset], custom].filter(Boolean).join(' ') || 'none'

function pixelMap(bitmap, values, map) {
  const surface = transform(bitmap, values)
  const ctx = surface.getContext('2d')
  const data = ctx.getImageData(0, 0, surface.width, surface.height)
  for (let index = 0; index < data.data.length; index += 4) {
    const channels = map(data.data[index], data.data[index + 1], data.data[index + 2], data.data[index + 3])
    for (let lane = 0; lane < channels.length; lane++) data.data[index + lane] = channels[lane]
  }
  ctx.putImageData(data, 0, 0)
  return surface
}
const light = (r, g, b) => r * .2126 + g * .7152 + b * .0722
const rgb = hex => /^#[\da-f]{6}$/i.test(hex) ? hex.slice(1).match(/../g).map(chunk => parseInt(chunk, 16)) : [0, 0, 0]
const filters = [
  ['grayscale-image', 'Grayscale Image', 'grayscale', 100, '%'],
  ['sepia-filter', 'Sepia Filter', 'sepia', 100, '%'],
  ['invert-image', 'Invert Colors', 'invert', 100, '%'],
  ['blur-image', 'Blur Image', 'blur', 12, 'px'],
  ['hue-shift', 'Hue Shift', 'hue-rotate', 45, 'deg'],
]
const effectFns = {
  Posterize: (r, g, b, _, s) => {
    const levels = Math.max(2, Math.round(2 + s * 14)) - 1
    return [r, g, b].map(channel => Math.round(channel / 255 * levels) * 255 / levels)
  },
  Threshold: (r, g, b, _, s) => Array(3).fill(light(r, g, b) >= s * 255 ? 255 : 0),
  Grain: (r, g, b, _, s) => {
    const noise = (Math.random() - .5) * s * 160
    return [r + noise, g + noise, b + noise]
  },
  Gamma: (r, g, b, _, s) => [r, g, b].map(channel => 255 * (channel / 255) ** (1 / (.25 + 2.75 * s))),
  Solarize: (r, g, b, _, s) => [r, g, b].map(channel => channel > s * 255 ? 255 - channel : channel),
}
function convolution(bitmap, values, matrix, bias = 0, grayscale = false) {
  return convolveSurface(transform(bitmap, values), matrix, bias, grayscale)
}

function processRegion(bitmap, values, blur) {
  const surface = transform(bitmap, { ...values, rect: '' })
  const ctx = surface.getContext('2d')
  const [x, y, w, h] = getCrop(bitmap, values)
  if (blur === 'Black out') {
    ctx.fillStyle = '#000'
    const left = Math.floor(x), top = Math.floor(y)
    ctx.fillRect(left, top, Math.ceil(x + w) - left, Math.ceil(y + h) - top)
  } else if (blur === 'Blur') {
    ctx.filter = `blur(${values.block}px)`
    ctx.drawImage(surface, x, y, w, h, x, y, w, h)
  } else {
    const small = canvas(w / Number(values.block), h / Number(values.block))
    small.getContext('2d').drawImage(surface, x, y, w, h, 0, 0, small.width, small.height)
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(small, x, y, w, h)
  }
  return surface
}
const block = num('block', 'Block or blur size (px)', 14, 2, 128)

async function compose(files, values, layout) {
  const images = []
  for (const file of requireFiles(files)) images.push([file.name, await image(file)])
  const gap = Number(values.gap ?? 8)
  const grid = layout === 'sheet'
  const cols = grid ? Math.min(images.length, Number(values.columns ?? 4)) : layout === 'vertical' ? 1 : images.length
  const rows = Math.ceil(images.length / cols)
  const widths = Array.from({ length: cols }, (_, col) => grid ? Number(values.cell) : Math.max(...images.filter((_, index) => index % cols === col).map(([, bitmap]) => bitmap.naturalWidth)))
  const heights = Array.from({ length: rows }, (_, row) => grid ? Number(values.cell) + 24 : Math.max(...images.slice(row * cols, (row + 1) * cols).map(([, bitmap]) => bitmap.naturalHeight)))
  const surface = canvas(widths.reduce((a, b) => a + b, 0) + gap * (cols - 1), heights.reduce((a, b) => a + b, 0) + gap * (rows - 1))
  const ctx = surface.getContext('2d')
  ctx.fillStyle = values.background
  ctx.fillRect(0, 0, surface.width, surface.height)
  const assignments = images.map(([name, bitmap], index) => {
    const col = index % cols, row = Math.floor(index / cols)
    const x = widths.slice(0, col).reduce((a, b) => a + b + gap, 0), y = heights.slice(0, row).reduce((a, b) => a + b + gap, 0)
    const scale = grid ? Math.min(widths[col] / bitmap.naturalWidth, (heights[row] - 24) / bitmap.naturalHeight) : 1
    const width = Math.round(bitmap.naturalWidth * scale), height = Math.round(bitmap.naturalHeight * scale)
    ctx.drawImage(bitmap, grid ? x + (widths[col] - width) / 2 : x, grid ? y + (heights[row] - 24 - height) / 2 : y, width, height)
    if (grid) {
      ctx.fillStyle = '#202020'
      ctx.font = '13px system-ui'
      ctx.fillText(name, x + 4, y + heights[row] - 6, widths[col] - 8)
    }
    return { name, x, y, width, height }
  })
  return { surface, assignments }
}
const composeFields = [num('gap', 'Spacing (px)', 8, 0, 100), color('background', 'Background', '#ffffff')]
function composition(id, title, layout, fields) {
  return tool(id, title, 'Arrange selected images into one downloadable image.', [...fields, ...composeFields, output], async (files, values) => exportImage((await compose(files, values, layout || values.layout)).surface, id, values))
}

const compressFields = [{ ...output, value: 'webp' }, quality, width]
const maximum = select('maximumDimension', 'Maximum dimension', ['Original', '4096', '2560', '1920', '1280', '800'])
async function compress(files, values) {
  const [file] = requireFiles(files)
  const bitmap = await image(file)
  const requested = Number(values.width) || bitmap.naturalWidth
  const longest = Math.max(bitmap.naturalWidth, bitmap.naturalHeight)
  const cap = Number(values.maximumDimension) || Infinity
  const scale = Math.min(requested / bitmap.naturalWidth, cap / longest)
  const width = Math.max(1, Math.round(bitmap.naturalWidth * scale))
  const height = Math.max(1, Math.round(bitmap.naturalHeight * scale))
  const surface = transform(bitmap, { ...values, width, height })
  const result = await exportImage(surface, file.name, values, '-compressed')
  return { ...result, text: `Input ${sizeLabel(file.size)} · Output ${sizeLabel(result.blob.size)} · ${surface.width} × ${surface.height} px · ${Math.round(100 * (1 - result.blob.size / file.size))}% size reduction` }
}

export const imageTools = [
  effectTool('photo-editor', 'Photo Editor', 'Crop, adjust, sharpen, blur, and composite text and image layers.', [rect, ratio, degrees, flip, width, height, select('preset', 'Look', Object.keys(presets)), num('brightness', 'Brightness (%)', 100, 0, 250), num('contrast', 'Contrast (%)', 100, 0, 250), num('saturation', 'Saturation (%)', 100, 0, 250), ...photoAdjustmentFields, ...textFields], async (bitmap, values) => {
    const filter = fontFilter(values.preset, `brightness(${values.brightness}%) contrast(${values.contrast}%) saturate(${values.saturation}%)`)
    const base = adjustPhoto(transform(rectifyImage(bitmap, values.perspective), { ...values, filter }), values)
    return renderMarks(await compositeLayers(drawText(base, values), values.layers), values.marks)
  }),
  effectTool('screenshot-studio', 'Screenshot Studio', 'Correct perspective, frame and mark up a screenshot.', [...frameFields, select('chrome', 'Window style', ['browser', 'macOS', 'Windows', 'Phone', 'Laptop', 'plain']), select('theme', 'Frame style', ['Dark', 'Light']), num('corner', 'Corner radius (px)', 12, 0, 300), select('aspect', 'Canvas aspect', ['Auto', '16:9', '4:3', '1:1', '4:5', '9:16']), select('backdrop', 'Backdrop', ['Solid', 'Gradient', 'Blur', 'Transparent']), color('backgroundTwo', 'Second gradient color', '#a20977'), num('gradientAngle', 'Gradient angle', 43, 0, 360), ...textFields], (bitmap, values) => renderMarks(drawText(frame(rectifyImage(bitmap, values.perspective), values, values.chrome), values), values.marks)),
  tool('image-compress', 'Image Compressor', 'Compare image compression and apply a maximum dimension.', [...compressFields, maximum], compress),
  tool('image-optimizer', 'Image Optimizer', 'Compress an image to WebP with a configurable quality.', [quality, width], (files, values) => compress(files, { ...values, format: 'webp' })),
  effectTool('image-convert', 'Image Converter', 'Encode an image as PNG, JPEG, WebP or AVIF.', [quality, color('background', 'JPEG background', '#ffffff')], transform),
  effectTool('image-resize', 'Image Resizer', 'Resize by pixels, maintaining proportions when one size is blank.', [width, height], transform),
  effectTool('image-crop', 'Image Cropper', 'Crop to a pixel rectangle or a centered aspect ratio.', [rect, ratio], transform),
  effectTool('image-rotate', 'Image Rotator', 'Rotate to any angle and optionally mirror.', [degrees, flip], transform),
  effectTool('image-flip', 'Image Flipper', 'Mirror the image horizontally or vertically.', [{ ...flip, value: 'Horizontal' }], transform),
  batch('batch-resize', 'Batch Resize', 'Resize multiple images and download them together.', [{ ...width, value: 1200 }, height, output]),
  batch('batch-convert', 'Batch Converter', 'Convert several images to one output format.', [output, quality]),
  batch('batch-compress', 'Batch Compressor', 'Compress multiple images to a ZIP.', compressFields),
  batch('batch-images', 'Batch Image Processor', 'Resize, convert and compress images to a ZIP.', [width, height, output, quality]),
  batch('image-transform', 'Rotate, Flip & Crop (Batch)', 'Apply a rotation, mirror and aspect-ratio crop to several images.', [degrees, flip, ratio, output]),
  batch('batch-rotate', 'Batch Rotate', 'Turn or mirror images together.', [{ ...degrees, value: 90 }, flip, output]),
  batch('batch-crop', 'Batch Crop to Ratio', 'Crop images to a common centered aspect ratio.', [{ ...ratio, value: '1:1' }, output]),
  ...[
    ['jpg-to-png', 'JPG to PNG', 'png'], ['png-to-jpg', 'PNG to JPG', 'jpeg'], ['jpg-to-webp', 'JPG to WebP', 'webp'], ['png-to-webp', 'PNG to WebP', 'webp'],
    ['webp-to-jpg', 'WebP to JPG', 'jpeg'], ['webp-to-png', 'WebP to PNG', 'png'], ['avif-to-jpg', 'AVIF to JPG', 'jpeg'], ['avif-to-png', 'AVIF to PNG', 'png'],
    ['bmp-to-png', 'BMP to PNG', 'png'], ['gif-to-png', 'GIF to PNG', 'png'],
  ].map(([id, title, format]) => batch(id, title, `Convert one or more images to ${format.toUpperCase()}.`, format === 'png' ? [width, height] : [quality], { format, single: true })),
  tool('image-dimensions', 'Image Dimensions', 'Read dimensions, aspect ratio and megapixel count.', [], async files => {
    const rows = []
    for (const file of requireFiles(files)) {
      const bitmap = await image(file), w = bitmap.naturalWidth, h = bitmap.naturalHeight
      let a = w, b = h
      while (b) [a, b] = [b, a % b]
      rows.push(`${file.name}: ${w} × ${h} px · ${w / a}:${h / a} · ${(w * h / 1_000_000).toFixed(2)} MP`)
    }
    return { text: rows.join('\n') }
  }),
  tool('image-metadata', 'Image Metadata', 'Inspect image dimensions and available EXIF tags.', [], async files => {
    const [file] = requireFiles(files)
    const exif = await import('exifr')
    const parseExif = exif.parse || exif.default?.parse
    const bitmap = await image(file)
    const data = parseExif ? await parseExif(await file.arrayBuffer()).catch(() => undefined) : undefined
    return { text: JSON.stringify({ width: bitmap.naturalWidth, height: bitmap.naturalHeight, size: file.size, type: file.type, ...data }, null, 2) }
  }),
  tool('image-viewer', 'Image Viewer', 'Preview an image and read its dimensions.', [], async files => {
    const [file] = requireFiles(files)
    const bitmap = await image(file)
    return { ...await exportImage(transform(bitmap, {}), file.name, {}), text: `${bitmap.naturalWidth} × ${bitmap.naturalHeight} px · ${sizeLabel(file.size)}` }
  }),
  effectTool('image-filters', 'Image Filters', 'Apply a color and contrast preset to a photo.', [select('preset', 'Look', Object.keys(presets), 'Noir')], (bitmap, values) => transform(bitmap, { ...values, filter: presets[values.preset] })),
  effectTool('image-effects', 'Image Effects', 'Apply adjustable color and texture effects.', [select('effect', 'Effect', Object.keys(effectFns)), strength()], (bitmap, values) => pixelMap(bitmap, values, (r, g, b, a) => effectFns[values.effect](r, g, b, a, Number(values.strength) / 100))),
  ...filters.map(([id, title, css, value, unit]) => effectTool(id, title, `Apply an adjustable ${title.toLowerCase()} filter.`, [num('amount', 'Amount (' + unit + ')', value, 0, unit === 'deg' ? 360 : 100)], (bitmap, values) => transform(bitmap, { ...values, filter: `${css}(${values.amount}${unit})` }))),
  ...[['posterize-image', 'Posterize Image', 'Posterize'], ['threshold-image', 'Black & White Threshold', 'Threshold'], ['film-grain', 'Film Grain', 'Grain'], ['gamma-correction', 'Gamma Correction', 'Gamma'], ['solarize-image', 'Solarize', 'Solarize']].map(([id, title, operation]) => effectTool(id, title, `Apply the ${operation.toLowerCase()} effect.`, [strength()], (bitmap, values) => pixelMap(bitmap, values, (r, g, b, a) => effectFns[operation](r, g, b, a, Number(values.strength) / 100)))),
  ...[['emboss-image', 'Emboss Effect', [-2,-1,0,-1,0,1,0,1,2], 128, true], ['edge-detection', 'Edge Detection', [-1,-1,-1,-1,8,-1,-1,-1,-1], 0, true], ['sharpen-image', 'Sharpen Image', [0,-1,0,-1,5,-1,0,-1,0], 0, false]].map(([id, title, matrix, bias, grayscale]) => effectTool(id, title, `Apply a ${title.toLowerCase()} convolution filter.`, [], (bitmap, values) => convolution(bitmap, values, matrix, bias, grayscale))),
  effectTool('duotone-generator', 'Duotone Effect', 'Map luminance to a two-color ramp.', [color('low', 'Shadows', '#181747'), color('high', 'Highlights', '#ffe2a2')], (bitmap, values) => {
    const lo = rgb(values.low), hi = rgb(values.high)
    return pixelMap(bitmap, values, (r, g, b) => lo.map((channel, i) => channel + (hi[i] - channel) * light(r, g, b) / 255))
  }),
  effectTool('colorize-image', 'Colorize Image', 'Blend a configurable tint into the image.', [color('tint', 'Tint', '#fa8945'), strength()], (bitmap, values) => {
    const target = rgb(values.tint), alpha = Number(values.strength) / 100
    return pixelMap(bitmap, values, (r, g, b) => [r, g, b].map((channel, i) => channel * (1 - alpha) + target[i] * light(r, g, b) / 255 * alpha))
  }),
  effectTool('vignette-effect', 'Vignette', 'Darken image edges with an adjustable vignette.', [strength()], (bitmap, values) => {
    const surface = transform(bitmap, values)
    const ctx = surface.getContext('2d')
    const x = surface.width / 2, y = surface.height / 2
    const gradient = ctx.createRadialGradient(x, y, Math.min(x, y) / 2, x, y, Math.hypot(x, y))
    gradient.addColorStop(0, 'transparent')
    gradient.addColorStop(1, `rgba(0,0,0,${Number(values.strength) / 100})`)
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, surface.width, surface.height)
    return surface
  }),
  effectTool('image-redact', 'Blur & Redact', 'Cover or blur a rectangular image region.', [rect, select('mode', 'Mode', ['Black out', 'Blur', 'Pixelate']), block], (bitmap, values) => {
    if (!values.rect.trim()) throw new Error('Enter the selection rectangle.')
    return processRegion(bitmap, values, values.mode)
  }),
  effectTool('image-pixelate', 'Pixelate', 'Pixelate a rectangular region of an image.', [rect, block], (bitmap, values) => {
    if (!values.rect.trim()) throw new Error('Enter the selection rectangle.')
    return processRegion(bitmap, values, 'Pixelate')
  }),
  effectTool('pixel-art-maker', 'Pixelate Image', 'Apply pixel blocks across the image.', [block], (bitmap, values) => processRegion(bitmap, values, 'Pixelate')),
  effectTool('image-border', 'Add Border & Frame', 'Add padding, a background and a drop shadow.', frameFields.slice(0, 3), (bitmap, values) => frame(bitmap, values)),
  ...[['browser-mockup', 'Browser Mockup', 'browser'], ['macos-window-frame', 'macOS Window Frame', 'macOS'], ['windows-window-frame', 'Windows Window Frame', 'Windows']].map(([id, title, style]) => effectTool(id, title, 'Place a screenshot inside a window frame.', frameFields, (bitmap, values) => frame(bitmap, values, style))),
  ...[['rounded-corners', 'Rounded Corners', false], ['circle-crop', 'Circle Crop', true]].map(([id, title, circle]) => tool(id, title, 'Export cropped corners or a circular portrait with PNG transparency.', circle ? [] : [num('radius', 'Corner radius (px)', 30, 0, 8192)], async (files, values) => {
    const [file] = requireFiles(files)
    const bitmap = await image(file), w = bitmap.naturalWidth, h = bitmap.naturalHeight
    const side = Math.min(w, h), surface = canvas(circle ? side : w, circle ? side : h)
    const ctx = surface.getContext('2d')
    ctx.beginPath()
    if (circle) ctx.arc(side / 2, side / 2, side / 2, 0, Math.PI * 2)
    else ctx.roundRect(0, 0, w, h, Math.min(Number(values.radius), side / 2))
    ctx.clip()
    ctx.drawImage(bitmap, circle ? (side - w) / 2 : 0, circle ? (side - h) / 2 : 0)
    return exportImage(surface, file.name, {}, `-${id}`)
  })),
  composition('image-combine', 'Image Combiner', null, [select('layout', 'Direction', ['horizontal', 'vertical'])]),
  composition('screenshot-stitch-vertical', 'Stitch Screenshots (Vertical)', 'vertical', []),
  composition('screenshot-stitch-horizontal', 'Stitch Images (Side by Side)', 'horizontal', []),
  composition('contact-sheet', 'Contact Sheet', 'sheet', [num('columns', 'Columns', 4, 1, 12), num('cell', 'Thumbnail size (px)', 240, 40, 1200)]),
  tool('sprite-sheet-generator', 'Sprite Sheet Generator', 'Join sprites and export coordinates as JSON and CSS.', [select('layout', 'Direction', ['horizontal', 'vertical']), ...composeFields], async (files, values) => {
    const { surface, assignments } = await compose(files, { ...values, background: 'transparent' }, values.layout)
    const css = assignments.map(({ x, y, width, height }, index) => `.sprite-${index + 1} { width: ${width}px; height: ${height}px; background: url("sprites.png") -${x}px -${y}px; }`).join('\n')
    const encoder = new TextEncoder()
    return zipResult([['sprites.png', await imageBlob(surface)], ['sprites.json', encoder.encode(JSON.stringify(assignments, null, 2))], ['sprites.css', encoder.encode(css)]], 'sprites.zip')
  }),
  tool('image-split', 'Image Splitter', 'Split an image into a grid of PNG tiles.', [num('columns', 'Columns', 2, 1, 50), num('rows', 'Rows', 2, 1, 50)], async (files, values) => {
    const bitmap = await image(requireFiles(files)[0]), columns = Number(values.columns), rows = Number(values.rows)
    if (columns > bitmap.naturalWidth || rows > bitmap.naturalHeight || columns * rows > 400) throw new Error('Choose no more than 400 nonempty tiles.')
    const entries = []
    for (let row = 0; row < rows; row++) for (let col = 0; col < columns; col++) {
      const x = Math.floor(col * bitmap.naturalWidth / columns), y = Math.floor(row * bitmap.naturalHeight / rows)
      const surface = canvas(Math.floor((col + 1) * bitmap.naturalWidth / columns) - x, Math.floor((row + 1) * bitmap.naturalHeight / rows) - y)
      surface.getContext('2d').drawImage(bitmap, -x, -y)
      entries.push([`tile-${row + 1}-${col + 1}.png`, await imageBlob(surface)])
    }
    return zipResult(entries, 'tiles.zip', 0)
  }),
  ...[['image-watermark', 'Image Watermark'], ['add-text-to-image', 'Add Text to Image'], ['meme-generator', 'Meme Generator']].map(([id, title]) => effectTool(id, title, 'Add outlined text with adjustable placement and size.', id === 'meme-generator' ? [...textFields, field('top', 'Top text')] : textFields, (bitmap, values) => {
    const surface = transform(bitmap, values)
    if (values.top) drawText(surface, { ...values, caption: values.top, position: 'Top' })
    return drawText(surface, values, { opacity: id === 'image-watermark' ? .55 : 1 })
  })),
  effectTool('add-caption', 'Add Caption to Image', 'Add a separate caption bar below the image.', [field('caption', 'Caption'), color('ink', 'Text color', '#ffffff'), color('background', 'Bar color', '#1f2534')], (bitmap, values) => {
    const bar = Math.max(50, bitmap.naturalWidth / 10), surface = canvas(bitmap.naturalWidth, bitmap.naturalHeight + bar)
    const ctx = surface.getContext('2d')
    ctx.drawImage(bitmap, 0, 0)
    ctx.fillStyle = values.background
    ctx.fillRect(0, bitmap.naturalHeight, surface.width, bar)
    ctx.fillStyle = values.ink
    ctx.font = `${bar * .42}px system-ui`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(values.caption, surface.width / 2, bitmap.naturalHeight + bar / 2, surface.width - 20)
    return surface
  }),
  ...[['remove-background', 'Remove Solid Background', '#ffffff'], ['remove-white-background', 'Remove White Background', '#ffffff'], ['signature-extractor', 'Signature Extractor', '#ffffff'], ['green-screen-remover', 'Green Screen Remover', '#00ff00']].map(([id, title, target]) => tool(id, title, 'Key out a solid background and save transparent PNG.', [color('target', 'Background color', target), num('tolerance', 'Tolerance (%)', id === 'green-screen-remover' ? 45 : 18, 0, 100)], async (files, values) => {
    const [file] = requireFiles(files), bitmap = await image(file), key = rgb(values.target)
    const distance = Number(values.tolerance) / 100 * 441
    const surface = pixelMap(bitmap, {}, (r, g, b, a) => {
      const difference = Math.hypot(r - key[0], g - key[1], b - key[2])
      if (id === 'signature-extractor') return [0, 0, 0, a * (1 - light(r, g, b) / 255)]
      return [r, id === 'green-screen-remover' ? Math.min(g, Math.max(r, b) + distance * .45) : g, b, difference <= distance ? 0 : a]
    })
    return exportImage(surface, file.name, {}, '-transparent')
  })),
  tool('image-to-ascii', 'Image to ASCII Art', 'Sample brightness and render an image as text art.', [num('columns', 'Text columns', 80, 10, 300), field('characters', 'Characters from dark to light', '@%#*+=-:. ')], async (files, values) => {
    const bitmap = await image(requireFiles(files)[0])
    const glyphs = Array.from(values.characters)
    if (!glyphs.length) throw new Error('Enter at least one character.')
    const surface = canvas(Number(values.columns), Number(values.columns) * bitmap.naturalHeight / bitmap.naturalWidth / 2)
    const ctx = surface.getContext('2d')
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, surface.width, surface.height)
    ctx.drawImage(bitmap, 0, 0, surface.width, surface.height)
    const data = ctx.getImageData(0, 0, surface.width, surface.height).data
    const lines = []
    for (let y = 0; y < surface.height; y++) {
      let line = ''
      for (let x = 0; x < surface.width; x++) {
        const index = (y * surface.width + x) * 4
        line += glyphs[Math.round(light(data[index], data[index + 1], data[index + 2]) * (glyphs.length - 1) / 255)]
      }
      lines.push(line)
    }
    return { text: lines.join('\n') }
  }),
  ...[['color-extractor', 'Color Extractor']].map(([id, title]) => tool(id, title, 'Find dominant colors and export a CSS palette.', [num('count', 'Number of colors', 6, 1, 24)], async (files, values) => {
    const bitmap = await image(requireFiles(files)[0]), scale = Math.min(1, 120 / Math.max(bitmap.naturalWidth, bitmap.naturalHeight))
    const surface = canvas(bitmap.naturalWidth * scale, bitmap.naturalHeight * scale)
    const ctx = surface.getContext('2d')
    ctx.drawImage(bitmap, 0, 0, surface.width, surface.height)
    const data = ctx.getImageData(0, 0, surface.width, surface.height).data, bins = new Map()
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 96) continue
      const key = (data[i] >> 5) * 64 + (data[i + 1] >> 5) * 8 + (data[i + 2] >> 5)
      const bin = bins.get(key) || [0, 0, 0, 0]
      for (let c = 0; c < 3; c++) bin[c] += data[i + c]
      bin[3]++
      bins.set(key, bin)
    }
    const colors = [...bins.values()].sort((a, b) => b[3] - a[3]).slice(0, Number(values.count)).map(bucket => '#' + bucket.slice(0, 3).map(channel => Math.round(channel / bucket[3]).toString(16).padStart(2, '0')).join(''))
    if (!colors.length) return { text: 'No visible colors found.' }
    const palette = canvas(colors.length * 128, 100), paint = palette.getContext('2d')
    colors.forEach((value, i) => {
      paint.fillStyle = value
      paint.fillRect(i * 128, 0, 128, 70)
      paint.fillStyle = '#222'
      paint.fillRect(i * 128, 70, 128, 30)
      paint.fillStyle = '#fff'
      paint.font = '14px monospace'
      paint.fillText(value, i * 128 + 34, 89)
    })
    return { blob: await imageBlob(palette), filename: 'palette.png', text: `:root {\n${colors.map((value, i) => `  --color-${i + 1}: ${value};`).join('\n')}\n}` }
  })),
  tool('image-compare', 'Image Compare', 'Compare dimensions and create a pixel-difference image.', [], async files => {
    const [a, b] = requireFiles(files, 2), [first, second] = await Promise.all([image(a), image(b)])
    if (first.naturalWidth !== second.naturalWidth || first.naturalHeight !== second.naturalHeight) return { text: `Different dimensions.\n${a.name}: ${first.naturalWidth} × ${first.naturalHeight}\n${b.name}: ${second.naturalWidth} × ${second.naturalHeight}` }
    const output = transform(first, {}), other = transform(second, {})
    const ctx = output.getContext('2d'), data = ctx.getImageData(0, 0, output.width, output.height)
    const comparison = other.getContext('2d').getImageData(0, 0, output.width, output.height).data
    let differences = 0
    for (let i = 0; i < data.data.length; i += 4) {
      let changed = false
      for (let j = 0; j < 4; j++) {
        const value = Math.abs(data.data[i + j] - comparison[i + j])
        changed ||= value > 0
        data.data[i + j] = j === 3 ? 255 : value
      }
      differences += Number(changed)
    }
    ctx.putImageData(data, 0, 0)
    return { blob: await imageBlob(output), filename: 'difference.png', text: `${differences.toLocaleString()} differing pixels (${(100 * differences / (output.width * output.height)).toFixed(2)}%)` }
  }),
  tool('placeholder-image', 'Placeholder Image Generator', 'Create an image at a chosen size with a colored background and label.', [{ ...width, value: 800, min: 1 }, { ...height, value: 450, min: 1 }, color('background', 'Background', '#e3e6ed'), color('ink', 'Text color', '#343b50'), field('caption', 'Custom label'), output], async (_, values) => {
    const surface = canvas(values.width, values.height), ctx = surface.getContext('2d')
    ctx.fillStyle = values.background
    ctx.fillRect(0, 0, surface.width, surface.height)
    ctx.fillStyle = values.ink
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'center'
    ctx.font = `bold ${Math.min(surface.width / 8, surface.height / 4)}px system-ui`
    ctx.fillText(values.caption || `${surface.width} × ${surface.height}`, surface.width / 2, surface.height / 2, surface.width * .9)
    return exportImage(surface, 'placeholder', values)
  }, noInput),
]

