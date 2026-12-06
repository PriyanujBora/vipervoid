import { canvas, num } from './shared.js'

export const photoAdjustmentGroups = [
  { title: 'Detail', fields: [num('sharpness', 'Sharpness', 0, 0, 100), num('blur', 'Blur', 0, 0, 100)] },
  { title: 'Effects', fields: [num('vignette', 'Vignette', 0, -100, 100), num('grain', 'Grain', 0, 0, 100)] },
]
export const photoAdjustmentFields = photoAdjustmentGroups.flatMap(group => group.fields)

export function convolveSurface(surface, matrix, bias = 0, grayscale = false) {
  const ctx = surface.getContext('2d')
  const { width, height } = surface
  const result = ctx.getImageData(0, 0, width, height)
  const original = result.data.slice()
  const luminance = index => original[index] * .2126 + original[index + 1] * .7152 + original[index + 2] * .0722
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const offset = (y * width + x) * 4
    for (let channel = 0; channel < (grayscale ? 1 : 3); channel++) {
      let sum = bias
      for (let ky = -1; ky <= 1; ky++) for (let kx = -1; kx <= 1; kx++) {
        const input = (Math.max(0, Math.min(height - 1, y + ky)) * width + Math.max(0, Math.min(width - 1, x + kx))) * 4
        sum += matrix[(ky + 1) * 3 + kx + 1] * (grayscale ? luminance(input) : original[input + channel])
      }
      result.data[offset + channel] = sum
      if (grayscale) result.data[offset + 1] = result.data[offset + 2] = sum
    }
  }
  ctx.putImageData(result, 0, 0)
  return surface
}

function blurSurface(surface, radius) {
  const pad = Math.ceil(radius * 3)
  const { width, height } = surface
  const extended = document.createElement('canvas')
  extended.width = width + 2 * pad
  extended.height = height + 2 * pad
  const ctx = extended.getContext('2d')
  ctx.drawImage(surface, pad, pad)
  // Extend the edges so a uniformly opaque input keeps its opacity after blurring.
  ctx.drawImage(surface, 0, 0, width, 1, pad, 0, width, pad)
  ctx.drawImage(surface, 0, height - 1, width, 1, pad, pad + height, width, pad)
  ctx.drawImage(surface, 0, 0, 1, height, 0, pad, pad, height)
  ctx.drawImage(surface, width - 1, 0, 1, height, pad + width, pad, pad, height)
  for (const [x, dx] of [[0, 0], [width - 1, pad + width]]) {
    for (const [y, dy] of [[0, 0], [height - 1, pad + height]]) ctx.drawImage(surface, x, y, 1, 1, dx, dy, pad, pad)
  }
  const output = canvas(width, height)
  const filtered = output.getContext('2d')
  filtered.save()
  filtered.filter = 'blur(' + radius + 'px)'
  filtered.drawImage(extended, -pad, -pad)
  filtered.restore()
  extended.width = extended.height = 1
  return output
}

function vignetteSurface(surface, amount) {
  if (!amount) return
  const ctx = surface.getContext('2d')
  const x = surface.width / 2, y = surface.height / 2
  const gradient = ctx.createRadialGradient(x, y, Math.min(x, y) / 2, x, y, Math.hypot(x, y))
  const channel = amount > 0 ? 0 : 255
  const color = alpha => 'rgba(' + [channel, channel, channel, alpha].join(',') + ')'
  gradient.addColorStop(0, color(0))
  gradient.addColorStop(1, color(Math.abs(amount)))
  ctx.save()
  ctx.globalCompositeOperation = 'source-atop'
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, surface.width, surface.height)
  ctx.restore()
}

function addGrain(surface, strength) {
  const ctx = surface.getContext('2d')
  const pixels = ctx.getImageData(0, 0, surface.width, surface.height)
  const { data } = pixels
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue
    // A fixed coordinate hash keeps preview, export, undo and reopened projects consistent.
    let hash = Math.imul(i / 4 + 1, 0x9e3779b1)
    hash = Math.imul(hash ^ hash >>> 16, 0x85ebca6b)
    const noise = (((hash ^ hash >>> 13) >>> 0) / 4294967295 - .5) * strength * 80
    data[i] += noise
    data[i + 1] += noise
    data[i + 2] += noise
  }
  ctx.putImageData(pixels, 0, 0)
}

export function adjustPhoto(surface, values) {
  const amount = (name, minimum = 0) => {
    const number = Number(values[name] ?? 0)
    if (!Number.isFinite(number) || number < minimum || number > 100) throw new Error('Check the ' + name + ' adjustment.')
    return number / 100
  }
  const sharpness = amount('sharpness')
  const blur = amount('blur')
  const vignette = amount('vignette', -100)
  const grain = amount('grain')
  if (sharpness) convolveSurface(surface, [0, -sharpness, 0, -sharpness, 1 + 4 * sharpness, -sharpness, 0, -sharpness, 0])
  if (blur) surface = blurSurface(surface, blur * 12)
  vignetteSurface(surface, vignette)
  if (grain) addGrain(surface, grain)
  return surface
}

export function layerMask(value) {
  if (typeof value !== 'string' || !value.trim()) return null
  const tokens = value.split(',').map(item => item.trim().replace(/%$/, ''))
  const [x, y, width, height] = tokens.map(Number)
  if (tokens.length !== 4 || tokens.some(token => !token || !Number.isFinite(Number(token))) ||
      x < 0 || y < 0 || width <= 0 || height <= 0 || x + width > 100 || y + height > 100) {
    throw new Error('The layer mask must be a rectangle within 0–100% of the image layer.')
  }
  return [x / 100, y / 100, width / 100, height / 100]
}
