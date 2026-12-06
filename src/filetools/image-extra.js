import { bytes, canvas, field, image, imageBlob, num, register, requireFiles, select, stem, zipResult } from './shared.js'

const imageTool = register('Images', ['image/*', '.svg'])
const generate = register('Images')
const color = (key, label, value) => ({ key, label, type: 'color', value })
const width = num('width', 'Width (px)', 1200, 1, 10000)
const height = num('height', 'Height (px)', 800, 1, 10000)
const colors = [color('one', 'First color', '#202645'), color('two', 'Second color', '#82bfe8')]
const ascii = (data, offset, size) => String.fromCharCode(...data.subarray(offset, offset + size))
const decimalColor = hex => hex.slice(1).match(/../g).map(component => parseInt(component, 16))
const formatBlob = async (surface, filename) => ({ blob: await imageBlob(surface), filename })

function jpegStrip(data) {
  const segments = [data.subarray(0, 2)]
  for (let offset = 2; offset < data.length;) {
    const markerStart = offset
    if (data[offset++] !== 255) throw new Error('Invalid JPEG marker.')
    while (data[offset] === 255) offset++
    const marker = data[offset++]
    if (marker === 218 || marker === 217) {
      segments.push(data.subarray(markerStart))
      return segments
    }
    const length = data[offset] * 256 + data[offset + 1], end = offset + length
    if (!Number.isFinite(length) || length < 2 || end > data.length) throw new Error('Invalid JPEG segment.')
    if (![225, 227, 228, 229, 230, 231, 232, 233, 234, 235, 236, 237, 238, 239, 254].includes(marker)) segments.push(data.subarray(markerStart, end))
    offset = end
  }
  throw new Error('JPEG scan data was not found.')
}
function pngStrip(data) {
  const segments = [data.subarray(0, 8)]
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength)
  for (let offset = 8; offset + 12 <= data.length;) {
    const end = offset + view.getUint32(offset) + 12
    if (end > data.length) throw new Error('Invalid PNG chunk.')
    const chunk = ascii(data, offset + 4, 4)
    if (!['eXIf', 'iTXt', 'tEXt', 'zTXt', 'tIME'].includes(chunk)) segments.push(data.subarray(offset, end))
    if (chunk === 'IEND') return segments
    offset = end
  }
  throw new Error('PNG end marker was not found.')
}
function webpStrip(data) {
  const parts = [data.slice(0, 12)]
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength)
  const limit = view.getUint32(4, true) + 8
  if (limit > data.length) throw new Error('Invalid WebP container size.')
  for (let offset = 12; offset + 8 <= limit;) {
    const length = view.getUint32(offset + 4, true), end = offset + 8 + length + length % 2
    if (end > limit) throw new Error('Invalid WebP chunk.')
    const kind = ascii(data, offset, 4)
    if (kind === 'VP8X' && length) {
      const chunk = data.slice(offset, end)
      chunk[8] &= ~12
      parts.push(chunk)
    } else if (!['EXIF', 'XMP '].includes(kind)) parts.push(data.subarray(offset, end))
    offset = end
  }
  new DataView(parts[0].buffer).setUint32(4, parts.reduce((sum, chunk) => sum + chunk.length, 0) - 8, true)
  return parts
}

const types = {
  Protanopia: [.567,.433,0,.558,.442,0,0,.242,.758],
  Deuteranopia: [.625,.375,0,.7,.3,0,0,.3,.7],
  Tritanopia: [.95,.05,0,0,.433,.567,0,.475,.525],
  Achromatopsia: [.299,.587,.114,.299,.587,.114,.299,.587,.114],
}
const simulation = select('simulation', 'Vision simulation', Object.keys(types))
function simulateColor(channels, matrix) {
  return [0, 3, 6].map(row => Math.round(matrix[row] * channels[0] + matrix[row + 1] * channels[1] + matrix[row + 2] * channels[2]))
}

async function iconSurface(file, size, values = {}) {
  const surface = canvas(size, size), ctx = surface.getContext('2d')
  if (values.background) {
    ctx.fillStyle = values.background
    ctx.fillRect(0, 0, size, size)
  }
  if (file) {
    const ratio = Math.min(size / file.naturalWidth, size / file.naturalHeight), w = file.naturalWidth * ratio, h = file.naturalHeight * ratio
    ctx.drawImage(file, (size - w) / 2, (size - h) / 2, w, h)
  } else {
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = `bold ${size * .63}px system-ui`
    ctx.fillStyle = values.ink || '#fff'
    ctx.fillText(values.label, size / 2, size * .52, size * .92)
  }
  return imageBlob(surface)
}
function ico(entries) {
  const header = new Uint8Array(6 + 16 * entries.length), data = new DataView(header.buffer)
  data.setUint16(2, 1, true)
  data.setUint16(4, entries.length, true)
  let offset = header.length
  entries.forEach(([size, blob], i) => {
    const index = 6 + i * 16
    header[index] = header[index + 1] = size === 256 ? 0 : size
    data.setUint16(index + 4, 1, true)
    data.setUint16(index + 6, 32, true)
    data.setUint32(index + 8, blob.size, true)
    data.setUint32(index + 12, offset, true)
    offset += blob.size
  })
  return new Blob([header, ...entries.map(([, blob]) => blob)], { type: 'image/x-icon' })
}

const iconTools = [
  ['favicon-generator', 'Favicon Generator', [16, 32, 48, 180, 192, 512]],
  ['text-favicon', 'Letter / Emoji Favicon', [16, 32, 48, 180, 192, 512]],
  ['image-to-ico', 'Image to ICO', [16, 32, 48, 64, 128, 256]],
  ['app-icon-generator', 'App Icon Generator', [48, 72, 96, 144, 180, 192, 256, 512, 1024]],
].map(([id, title, sizes]) => {
  const textOnly = id === 'text-favicon', icoOnly = id === 'image-to-ico'
  return (textOnly ? generate : imageTool)(id, title, 'Generate multiple standard icon sizes with preserved proportions.', textOnly ? [field('label', 'Initials or emoji', 'J'), color('ink', 'Text color', '#ffffff'), color('background', 'Background', '#3d60d3')] : [], async (files, values) => {
    const bitmap = textOnly ? null : await image(requireFiles(files)[0])
    const results = []
    for (const size of sizes) results.push([size, await iconSurface(bitmap, size, values)])
    const icon = ico(results.filter(([size]) => size <= 256))
    if (icoOnly) return { blob: icon, filename: 'favicon.ico' }
    const filename = size => size === 180 ? 'apple-touch-icon.png' : `icon-${size}.png`
    const manifest = JSON.stringify({ name: 'Application', icons: results.filter(([size]) => size >= 192).map(([size]) => ({ src: filename(size), sizes: `${size}x${size}`, type: 'image/png' })) }, null, 2)
    return zipResult([...results.map(([size, blob]) => [filename(size), blob]), ['favicon.ico', icon], ['manifest.webmanifest', new TextEncoder().encode(manifest)]], 'icons.zip', 0)
  })
})

const patternOptions = ['Dots', 'Grid', 'Diagonal stripes', 'Checkerboard']
const pattern = select('pattern', 'Pattern', patternOptions)
const gap = num('gap', 'Spacing (px)', 36, 4, 200)
function patternCSS(values) {
  const g = values.gap
  const first = values.one, second = values.two
  return {
    Dots: `background: radial-gradient(circle, ${first} 18%, transparent 20%) 0 0 / ${g}px ${g}px ${second};`,
    Grid: `background: linear-gradient(${first} 1px, transparent 1px), linear-gradient(90deg, ${first} 1px, transparent 1px) ${second};\nbackground-size: ${g}px ${g}px;`,
    'Diagonal stripes': `background: repeating-linear-gradient(45deg, ${first} 0 ${g}px, ${second} ${g}px ${g * 2}px);`,
    Checkerboard: `background: conic-gradient(${first} 25%, ${second} 0 50%, ${first} 0 75%, ${second} 0) 0 0 / ${g}px ${g}px;`,
  }[values.pattern]
}
function patternCanvas(values) {
  const surface = canvas(values.width, values.height), ctx = surface.getContext('2d'), step = Number(values.gap)
  ctx.fillStyle = values.two
  ctx.fillRect(0, 0, surface.width, surface.height)
  ctx.fillStyle = values.one
  if (values.pattern === 'Diagonal stripes') {
    ctx.translate(surface.width / 2, surface.height / 2)
    ctx.rotate(-Math.PI / 4)
    const across = Math.hypot(surface.width, surface.height)
    for (let i = -across; i < across; i += step * 2) ctx.fillRect(i, -across, step, across * 2)
  } else {
    for (let y = 0; y < surface.height; y += step) for (let x = 0; x < surface.width; x += step) {
      if (values.pattern === 'Dots') {
        ctx.beginPath()
        ctx.arc(x + step / 2, y + step / 2, step / 7, 0, Math.PI * 2)
        ctx.fill()
      }
      if (values.pattern === 'Grid') {
        ctx.fillRect(x, y, step, 1)
        ctx.fillRect(x, y, 1, step)
      }
      if (values.pattern === 'Checkerboard') {
        ctx.fillRect(x, y, step / 2, step / 2)
        ctx.fillRect(x + step / 2, y + step / 2, step / 2, step / 2)
      }
    }
  }
  return surface
}
function gradientCanvas(values) {
  const surface = canvas(values.width, values.height), ctx = surface.getContext('2d'), w = surface.width, h = surface.height
  const linear = ctx.createLinearGradient(0, 0, w, h)
  linear.addColorStop(0, values.one)
  linear.addColorStop(1, values.two)
  ctx.fillStyle = linear
  ctx.fillRect(0, 0, w, h)
  if (values.mode === 'Mesh') {
    for (const [x, y, hex] of [[w * .24, h * .66, values.three], [w * .76, h * .22, values.four]]) {
      const blend = ctx.createRadialGradient(x, y, 0, x, y, Math.hypot(w, h) / 1.45)
      blend.addColorStop(0, hex)
      blend.addColorStop(1, hex + '00')
      ctx.fillStyle = blend
      ctx.fillRect(0, 0, w, h)
    }
  }
  return surface
}

const meshColors = [...colors, color('three', 'Third color', '#f080ad'), color('four', 'Fourth color', '#dde590')]

export const imageExtra = [
  ...[['phone-mockup', 'Phone Mockup'], ['laptop-mockup', 'Laptop Mockup']].map(([id, title]) => imageTool(id, title, 'Place a screenshot into a stylized device frame.', [color('background', 'Backdrop', '#dde5f6'), color('device', 'Device color', '#22252b'), num('width', 'Output width (px)', 1200, 400, 3000)], async (files, values) => {
    const bitmap = await image(requireFiles(files)[0]), phone = id === 'phone-mockup'
    const surface = canvas(values.width, Number(values.width) * (phone ? 1.08 : .74)), ctx = surface.getContext('2d')
    const bodyWidth = surface.width * (phone ? .40 : .78), bodyHeight = surface.height * (phone ? .88 : .78)
    const screen = { x: (surface.width - bodyWidth) / 2, y: (surface.height - bodyHeight) / 2, width: bodyWidth, height: bodyHeight }
    const edge = surface.width * (phone ? .014 : .013)
    ctx.fillStyle = values.background
    ctx.fillRect(0, 0, surface.width, surface.height)
    ctx.fillStyle = values.device
    ctx.shadowColor = '#0005'
    ctx.shadowBlur = surface.width * .046
    ctx.shadowOffsetY = surface.width * .025
    ctx.beginPath()
    ctx.roundRect(screen.x, screen.y, screen.width, screen.height, phone ? bodyWidth * .12 : edge * 2)
    ctx.fill()
    ctx.shadowColor = 'transparent'
    ctx.save()
    ctx.beginPath()
    ctx.roundRect(screen.x + edge, screen.y + edge, screen.width - edge * 2, screen.height - edge * 2, phone ? bodyWidth * .09 : edge)
    ctx.clip()
    ctx.fillStyle = '#111'
    ctx.fillRect(screen.x, screen.y, screen.width, screen.height)
    const fit = Math.min((screen.width - edge * 2) / bitmap.naturalWidth, (screen.height - edge * 2) / bitmap.naturalHeight)
    const drawWidth = bitmap.naturalWidth * fit, drawHeight = bitmap.naturalHeight * fit
    ctx.drawImage(bitmap, screen.x + (screen.width - drawWidth) / 2, screen.y + (screen.height - drawHeight) / 2, drawWidth, drawHeight)
    ctx.restore()
    ctx.fillStyle = values.device
    if (phone) {
      ctx.beginPath()
      ctx.roundRect(surface.width / 2 - bodyWidth * .13, screen.y + edge * 1.4, bodyWidth * .26, edge, edge)
      ctx.fill()
    } else {
      ctx.beginPath()
      ctx.roundRect(screen.x - edge * 3.5, screen.y + bodyHeight - edge * .9, bodyWidth + edge * 7, edge * 1.7, edge)
      ctx.fill()
    }
    return formatBlob(surface, id + '.png')
  })),
  imageTool('halftone-generator', 'Halftone Generator', 'Render image luminance as an adjustable grid of printed dots.', [num('step', 'Dot spacing (px)', 10, 3, 100), color('ink', 'Ink color', '#101521'), color('paper', 'Background color', '#fff3e1')], async (files, values) => {
    const bitmap = await image(requireFiles(files)[0]), step = Number(values.step)
    const surface = canvas(bitmap.naturalWidth, bitmap.naturalHeight), ctx = surface.getContext('2d')
    const low = canvas(Math.ceil(surface.width / step), Math.ceil(surface.height / step)), tiny = low.getContext('2d')
    tiny.fillStyle = '#fff'
    tiny.fillRect(0, 0, low.width, low.height)
    tiny.drawImage(bitmap, 0, 0, low.width, low.height)
    const data = tiny.getImageData(0, 0, low.width, low.height).data
    ctx.fillStyle = values.paper
    ctx.fillRect(0, 0, surface.width, surface.height)
    ctx.fillStyle = values.ink
    for (let y = 0; y < low.height; y++) for (let x = 0; x < low.width; x++) {
      const index = (y * low.width + x) * 4, darkness = 1 - (data[index] * .2126 + data[index + 1] * .7152 + data[index + 2] * .0722) / 255
      if (darkness <= .002) continue
      ctx.beginPath()
      ctx.arc((x + .5) * step, (y + .5) * step, step * .6 * Math.sqrt(darkness), 0, Math.PI * 2)
      ctx.fill()
    }
    return formatBlob(surface, 'halftone.png')
  }),
  imageTool('photo-to-sketch', 'Photo to Pencil Sketch', 'Convert a photo to grayscale pencil-like strokes using a blurred color dodge.', [num('radius', 'Stroke radius (px)', 8, 1, 96)], async (files, values) => {
    const bitmap = await image(requireFiles(files)[0])
    const surface = canvas(bitmap.naturalWidth, bitmap.naturalHeight), blurred = canvas(surface.width, surface.height)
    const ctx = surface.getContext('2d'), soft = blurred.getContext('2d')
    ctx.filter = 'grayscale(1)'
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, surface.width, surface.height)
    ctx.drawImage(bitmap, 0, 0)
    soft.filter = `blur(${values.radius}px)`
    soft.drawImage(surface, 0, 0)
    const a = ctx.getImageData(0, 0, surface.width, surface.height), b = soft.getImageData(0, 0, surface.width, surface.height)
    for (let i = 0; i < a.data.length; i += 4) {
      const value = Math.min(255, 255 * a.data[i] / Math.max(1, b.data[i]))
      a.data[i] = a.data[i + 1] = a.data[i + 2] = value
    }
    ctx.putImageData(a, 0, 0)
    return formatBlob(surface, 'pencil-sketch.png')
  }),
  imageTool('remove-metadata', 'Remove Metadata', 'Strip common text and location metadata from JPEG, PNG and WebP without re-encoding pixels.', [], async files => {
    const [file] = requireFiles(files), data = await bytes(file)
    const [chunks, type, extension] = data[0] === 255 && data[1] === 216 ? [jpegStrip(data), 'image/jpeg', 'jpg'] : ascii(data, 1, 3) === 'PNG' ? [pngStrip(data), 'image/png', 'png'] : ascii(data, 0, 4) === 'RIFF' && ascii(data, 8, 4) === 'WEBP' ? [webpStrip(data), 'image/webp', 'webp'] : []
    if (!chunks) throw new Error('Choose a JPEG, PNG or WebP image.')
    return { blob: new Blob(chunks, { type }), filename: `${stem(file.name)}-clean.${extension}`, text: 'EXIF orientation tags are removed with other EXIF data. Check orientation before sharing.' }
  }, { accept: ['image/jpeg', 'image/png', 'image/webp'] }),
  ...iconTools,
  imageTool('image-color-blindness', 'Color Blindness Check (Image)', 'Approximate the appearance of an image under a color vision deficiency.', [simulation], async (files, values) => {
    const bitmap = await image(requireFiles(files)[0]), surface = canvas(bitmap.naturalWidth, bitmap.naturalHeight), ctx = surface.getContext('2d')
    ctx.drawImage(bitmap, 0, 0)
    const data = ctx.getImageData(0, 0, surface.width, surface.height)
    const matrix = types[values.simulation]
    for (let index = 0; index < data.data.length; index += 4) data.data.set(simulateColor(data.data.subarray(index, index + 3), matrix), index)
    ctx.putImageData(data, 0, 0)
    return formatBlob(surface, 'simulation.png')
  }),
  generate('color-blindness-simulator', 'Color Blindness Simulator', 'Compare simulated versions of color swatches.', [field('palette', 'Hex colors separated by commas', '#e74c3c, #42a567, #457ccb'), simulation], async (_, values) => {
    const palette = values.palette.split(',').map(item => item.trim())
    if (palette.length > 30 || !palette.every(hex => /^#[a-f\d]{6}$/i.test(hex))) throw new Error('Enter up to 30 six-digit hex colors separated by commas.')
    const surface = canvas(palette.length * 150, 160), ctx = surface.getContext('2d'), rows = []
    palette.forEach((hex, index) => {
      const simulated = '#' + simulateColor(decimalColor(hex), types[values.simulation]).map(value => value.toString(16).padStart(2, '0')).join('')
      rows.push(hex + ' → ' + simulated)
      ctx.fillStyle = hex
      ctx.fillRect(index * 150, 0, 150, 80)
      ctx.fillStyle = simulated
      ctx.fillRect(index * 150, 80, 150, 80)
    })
    return { ...await formatBlob(surface, 'palette-simulation.png'), text: rows.join('\n') }
  }),
  generate('pattern-generator', 'Pattern Generator', 'Render a repeating colored pattern as PNG.', [width, height, pattern, gap, ...colors], async (_, values) => formatBlob(patternCanvas(values), 'pattern.png')),
  generate('css-pattern-generator', 'CSS Pattern Generator', 'Create a repeating background using browser-native CSS gradients.', [pattern, gap, ...colors], async (_, values) => ({ text: patternCSS(values) })),
  generate('mesh-gradient-generator', 'Mesh Gradient Generator', 'Blend four colors into a full-resolution mesh gradient.', [width, height, ...meshColors], async (_, values) => formatBlob(gradientCanvas({ ...values, mode: 'Mesh' }), 'mesh.png')),
  generate('background-generator', 'Background Generator', 'Build a multi-color gradient or repeating wallpaper.', [width, height, select('mode', 'Design', ['Mesh', 'Linear', 'Pattern']), ...meshColors, pattern, gap], async (_, values) => formatBlob(values.mode === 'Pattern' ? patternCanvas(values) : gradientCanvas(values), 'background.png')),
  generate('noise-texture-generator', 'Noise Texture Generator', 'Create a randomized grayscale texture with adjustable intensity.', [width, height, num('amount', 'Contrast (%)', 38, 1, 100)], async (_, values) => {
    const surface = canvas(values.width, values.height), ctx = surface.getContext('2d'), pixels = ctx.createImageData(surface.width, surface.height)
    for (let index = 0; index < pixels.data.length; index += 4) {
      const brightness = 127 + (Math.random() - .5) * Number(values.amount) * 2.55
      pixels.data[index] = pixels.data[index + 1] = pixels.data[index + 2] = brightness
      pixels.data[index + 3] = 255
    }
    ctx.putImageData(pixels, 0, 0)
    return formatBlob(surface, 'noise.png')
  }),
]

