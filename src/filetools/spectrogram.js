import { canvas, imageBlob, num, select } from './shared.js'

const sizes = { Fast: 256, Balanced: 1024, Fine: 4096 }
export const spectrumFields = [
  select('scale', 'Frequency scale', ['Logarithmic', 'Linear']),
  select('resolution', 'FFT quality', Object.keys(sizes), 'Balanced'),
  num('noiseFloor', 'Noise floor (dBFS)', -80, -120, -10),
]

function fftSetup(size) {
  const reversed = new Uint16Array(size), window = new Float64Array(size), sine = new Float64Array(size / 2), cosine = new Float64Array(size / 2)
  let sum = 0
  for (let i = 0; i < size; i++) {
    if (i) reversed[i] = (reversed[i >> 1] >> 1) | (i % 2 ? size / 2 : 0)
    window[i] = .5 - .5 * Math.cos(2 * Math.PI * i / (size - 1))
    sum += window[i]
    if (i < size / 2) {
      cosine[i] = Math.cos(2 * Math.PI * i / size)
      sine[i] = -Math.sin(2 * Math.PI * i / size)
    }
  }
  const real = new Float64Array(size), imaginary = new Float64Array(size)
  return (input, start, strength) => {
    imaginary.fill(0)
    for (let i = 0; i < size; i++) real[reversed[i]] = (input[start + i] || 0) * window[i]
    for (let length = 2; length <= size; length *= 2) {
      const half = length / 2, step = size / length
      for (let start = 0; start < size; start += length) {
        for (let offset = 0; offset < half; offset++) {
          const a = start + offset, b = a + half, j = offset * step
          const re = real[b] * cosine[j] - imaginary[b] * sine[j]
          const im = real[b] * sine[j] + imaginary[b] * cosine[j]
          real[b] = real[a] - re
          imaginary[b] = imaginary[a] - im
          real[a] += re
          imaginary[a] += im
        }
      }
    }
    for (let k = 0; k < strength.length; k++) {
      const edge = k === 0 || k === size / 2
      strength[k] = (edge ? 1 : 2) * Math.hypot(real[k], imaginary[k]) / sum
    }
  }
}

const labelHz = hz => hz >= 1000 ? (hz / 1000).toPrecision(2).replace(/\.0$/, '') + ' kHz' : Math.round(hz) + ' Hz'
export async function spectrogram(decoded, values) {
  const length = sizes[values.resolution] || sizes.Balanced, floor = Math.max(-120, Math.min(-10, Number(values.noiseFloor)))
  if (!Number.isFinite(floor)) throw new Error('Choose a valid spectrogram noise floor.')
  const logarithmic = values.scale !== 'Linear'
  const w = 760, h = 320, left = 68, top = 10, right = 14, bottom = 38
  const surface = canvas(w + left + right, h + top + bottom), ctx = surface.getContext('2d')
  const picture = ctx.createImageData(w, h), samples = decoded.getChannelData(0)
  const strength = new Float64Array(length / 2 + 1), energy = new Float64Array(strength.length)
  const nyquist = decoded.sampleRate / 2, binHz = decoded.sampleRate / length
  const minimum = logarithmic ? Math.max(10, Math.min(binHz / 2, nyquist / 2)) : 0
  const frequency = proportion => logarithmic ? minimum * (nyquist / minimum) ** proportion : nyquist * proportion
  const bins = Array.from({ length: h }, (_, row) => frequency(1 - row / (h - 1)) / binHz)
  const fft = fftSetup(length)

  for (let x = 0; x < w; x++) {
    const center = Math.round((x + .5) / w * samples.length)
    fft(samples, center - length / 2, strength)
    for (let k = 1; k < strength.length; k++) energy[k] += strength[k] ** 2
    for (let y = 0; y < h; y++) {
      const k = Math.floor(bins[y]), t = bins[y] - k
      const amplitude = strength[k] * (1 - t) + (strength[k + 1] ?? strength[k]) * t
      const db = 20 * Math.log10(Math.max(1e-9, amplitude))
      const intensity = Math.max(0, Math.min(1, (db - floor) / -floor))
      const index = (y * w + x) * 4
      picture.data[index] = 13 + 242 * intensity ** 1.2
      picture.data[index + 1] = 18 + 224 * intensity ** 2
      picture.data[index + 2] = 35 + 130 * Math.sin(intensity * Math.PI / 1.4)
      picture.data[index + 3] = 255
    }
    if (x % 64 === 0) await new Promise(resolve => setTimeout(resolve, 0))
  }

  let peak = 0
  for (let k = 1; k < strength.length; k++) if (energy[k] > energy[peak]) peak = k
  let interpolated = peak
  if (peak > 1 && peak < energy.length - 1) {
    const [a, b, c] = [energy[peak - 1], energy[peak], energy[peak + 1]].map(value => Math.log(value + 1e-30))
    const denominator = a - 2 * b + c
    if (denominator) interpolated += Math.max(-.5, Math.min(.5, .5 * (a - c) / denominator))
  }
  ctx.fillStyle = '#0d1223'
  ctx.fillRect(0, 0, surface.width, surface.height)
  ctx.putImageData(picture, left, top)
  ctx.strokeStyle = '#72829f'
  ctx.strokeRect(left - .5, top - .5, w + 1, h + 1)
  ctx.font = '12px system-ui'
  ctx.fillStyle = '#edf0fa'
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'right'
  for (let i = 0; i <= 5; i++) {
    const ratio = i / 5
    const y = top + h * (1 - ratio)
    ctx.fillText(labelHz(frequency(ratio)), left - 8, y + (i === 5 ? 3 : 0))
    ctx.fillRect(left - 5, y, 4, 1)
  }
  ctx.textBaseline = 'top'
  ctx.textAlign = 'center'
  for (let i = 0; i <= 5; i++) {
    const ratio = i / 5
    const x = left + w * ratio
    ctx.fillText((ratio * decoded.duration).toFixed(2) + ' s', Math.min(x, surface.width - 27), top + h + 8)
  }
  const summary = energy[peak] > 1e-16 ? (interpolated * binHz).toFixed(1) + ' Hz' : 'No measurable peak'
  return { blob: await imageBlob(surface), filename: 'spectrogram.png', text: `${values.scale} frequency scale · ${length}-point FFT · Noise floor ${floor} dBFS\n${minimum.toFixed(1)}–${nyquist.toFixed(0)} Hz · ${decoded.duration.toFixed(2)} s · Strongest frequency ${summary}` }
}

