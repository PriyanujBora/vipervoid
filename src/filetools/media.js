import { canvas, field, image, imageBlob, num, register, requireFiles, select, stem, zipResult } from './shared.js'
import { stretchTools } from './audio-stretch.js'
import { audioSourceInfo } from './audio-info.js'
import { exportVideo } from './video-export.js'
import { checkedCrop, orientedSize } from './crop-geometry.js'
import { spectrogram, spectrumFields } from './spectrogram.js'

const audio = register('Media', ['audio/*', 'video/*'])
const video = register('Media', ['video/*'])
const imageTool = register('Media', ['image/*'])
const generator = register('Media')
const start = num('start', 'Start time (seconds)', 0, 0, 86400, .01)
const end = num('end', 'End time (0 = end of file)', 0, 0, 86400, .01)
const duration = num('seconds', 'Duration (seconds)', 5, .1, 300, .1)
const frequency = num('frequency', 'Frequency (Hz)', 440, 10, 20000, .1)
const rate = num('sampleRate', 'Sample rate (Hz)', 48000, 8000, 192000)
const fade = [num('fadeIn', 'Fade in (seconds)', 1, 0, 120, .01), num('fadeOut', 'Fade out (seconds)', 1, 0, 120, .01)]
const range = (total, values) => {
  const from = Number(values.start || 0), to = Number(values.end || 0) || total
  if (from < 0 || to <= from || to > total + .005) throw new Error(`Choose an increasing time range within ${total.toFixed(2)} seconds.`)
  return [from, Math.min(to, total)]
}

async function decode(file, target = 48000) {
  const Context = globalThis.AudioContext || globalThis.webkitAudioContext
  if (!Context) throw new Error('Web Audio is unavailable in this browser.')
  const context = new Context({ sampleRate: Number(target) })
  try {
    return await context.decodeAudioData(await file.arrayBuffer())
  } catch {
    throw new Error(`The browser could not decode the audio from ${file.name}.`)
  } finally {
    await context.close()
  }
}
const channelsOf = audio => Array.from({ length: audio.numberOfChannels }, (_, index) => audio.getChannelData(index))
function encodeWav(channels, sampleRate, depth = '16') {
  const float = depth === '32 float', byteDepth = float ? 4 : Number(depth) / 8
  const frames = channels[0].length, alignment = channels.length * byteDepth
  if (frames * alignment > 512 * 1024 ** 2) throw new Error('The WAV would exceed 512 MiB.')
  const buffer = new ArrayBuffer(44 + frames * alignment)
  const view = new DataView(buffer)
  const write = (offset, name) => [...name].forEach((letter, i) => view.setUint8(offset + i, letter.charCodeAt(0)))
  write(0, 'RIFF')
  view.setUint32(4, buffer.byteLength - 8, true)
  write(8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, float ? 3 : 1, true)
  view.setUint16(22, channels.length, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * alignment, true)
  view.setUint16(32, alignment, true)
  view.setUint16(34, byteDepth * 8, true)
  write(36, 'data')
  view.setUint32(40, frames * alignment, true)
  let offset = 44
  for (let frame = 0; frame < frames; frame++) for (const channel of channels) {
    const value = channel[frame]
    if (float) view.setFloat32(offset, value, true)
    else {
      const clipped = Math.min(1, Math.max(-1, value))
      const maximum = 2 ** (byteDepth * 8 - 1)
      const sample = Math.round(clipped * (clipped < 0 ? maximum : maximum - 1))
      if (byteDepth === 2) view.setInt16(offset, sample, true)
      else {
        view.setUint8(offset, sample & 255)
        view.setUint8(offset + 1, (sample >> 8) & 255)
        view.setUint8(offset + 2, (sample >> 16) & 255)
      }
    }
    offset += byteDepth
  }
  return new Blob([buffer], { type: 'audio/wav' })
}
function wavResult(channels, rate, filename = 'audio.wav', depth) {
  if (!channels[0]?.length) throw new Error('The result contains no audio samples.')
  return { blob: encodeWav(channels, rate, depth), filename }
}
function fadeGain(frames, sampleRate, values) {
  const inLength = Number(values.fadeIn || 0) * sampleRate
  const outLength = Number(values.fadeOut || 0) * sampleRate
  const gain = 10 ** (Number(values.gain || 0) / 20)
  return (value, index) => gain * value * Math.min(1, inLength ? index / inLength : 1, outLength ? (frames - 1 - index) / outLength : 1)
}
function editAudio(id, title, description, fields, edit) {
  return audio(id, title, description, fields, async (files, values) => {
    const [file] = requireFiles(files)
    const decoded = await decode(file, values.sampleRate)
    return wavResult(await edit(decoded, channelsOf(decoded), values), decoded.sampleRate, `${stem(file.name)}-${id}.wav`, values.depth)
  })
}
function trimAudio(decoded, channels, values) {
  const [from, to] = range(decoded.duration, values)
  const start = Math.round(from * decoded.sampleRate), end = Math.round(to * decoded.sampleRate)
  const gain = fadeGain(end - start, decoded.sampleRate, values)
  return channels.map(channel => channel.slice(start, end).map(gain))
}
function waveform(data, values = {}) {
  const surface = canvas(1100, 150 * Math.min(8, data.numberOfChannels))
  const ctx = surface.getContext('2d')
  ctx.fillStyle = values.background || '#121828'
  ctx.fillRect(0, 0, surface.width, surface.height)
  ctx.strokeStyle = values.ink || '#82ead2'
  const hop = Math.max(1, Math.ceil(data.length / surface.width))
  for (const [index, channel] of channelsOf(data).slice(0, 8).entries()) {
    ctx.beginPath()
    const midline = index * 150 + 75
    for (let x = 0; x < surface.width && x * hop < channel.length; x++) {
      let min = 0, max = 0
      for (let i = x * hop; i < Math.min(channel.length, (x + 1) * hop); i++) {
        min = Math.min(min, channel[i])
        max = Math.max(max, channel[i])
      }
      ctx.moveTo(x + .5, midline + min * 70)
      ctx.lineTo(x + .5, midline + max * 70)
    }
    ctx.stroke()
  }
  return surface
}

function signal(id, title, description, fields, evaluate, stereo = false) {
  return generator(id, title, description, [...fields, duration, rate], async (_, values) => {
    const sampleRate = Number(values.sampleRate)
    const length = Math.round(Number(values.seconds) * sampleRate)
    if (length > 30_000_000) throw new Error('Use a shorter duration or smaller sample rate.')
    const channels = Array.from({ length: stereo ? 2 : 1 }, () => new Float32Array(length))
    const state = [0, 0, 0, 0, 0, 0, 0]
    for (const [channel, samples] of channels.entries()) for (let i = 0; i < length; i++) {
      const t = i / sampleRate, ramp = Math.min(1, i / (sampleRate * .005), (length - 1 - i) / (sampleRate * .005))
      samples[i] = ramp * evaluate(t, values, channel, state)
    }
    return wavResult(channels, sampleRate, `${id}.wav`)
  })
}
const sine = (time, hz) => Math.sin(time * hz * Math.PI * 2)
function analyzePeak(decoded) {
  let peak = 0
  for (const channel of channelsOf(decoded)) for (const sample of channel) peak = Math.max(peak, Math.abs(sample))
  return peak
}

const waitEvent = (target, event) => new Promise((resolve, reject) => {
  const timer = setTimeout(() => finish(new Error(`Timed out waiting for ${event}.`)), 15000)
  const ok = () => finish()
  const failed = () => finish(new Error(`Could not read media at ${event}${target.error?.message ? `: ${target.error.message}` : '.'}`))
  function finish(error) {
    clearTimeout(timer)
    target.removeEventListener(event, ok)
    target.removeEventListener('error', failed)
    if (error) reject(error)
    else resolve()
  }
  target.addEventListener(event, ok, { once: true })
  target.addEventListener('error', failed, { once: true })
})
async function withVideo(file, operation) {
  const element = document.createElement('video'), url = URL.createObjectURL(file)
  element.muted = true
  element.playsInline = true
  element.preload = 'auto'
  try {
    const loaded = waitEvent(element, 'loadeddata')
    element.src = url
    await loaded
    if (element.duration === Infinity) {
      const end = waitEvent(element, 'seeked')
      element.currentTime = Number.MAX_SAFE_INTEGER
      await end
      if (Number.isFinite(element.duration)) await seek(element, 0)
    }
    if (!element.videoWidth || !Number.isFinite(element.duration)) throw new Error('The file has no seekable video track.')
    return await operation(element)
  } finally {
    element.pause()
    element.removeAttribute('src')
    element.load()
    URL.revokeObjectURL(url)
  }
}
async function seek(element, time) {
  if (!Number.isFinite(time) || time < 0 || time > element.duration) throw new Error(`Time must be within ${element.duration.toFixed(2)} seconds.`)
  if (Math.abs(element.currentTime - time) < .0001) return
  const ready = waitEvent(element, 'seeked')
  element.currentTime = time
  await ready
}
async function videoFrame(element, time, width) {
  await seek(element, Math.min(time, element.duration - .0001))
  const scale = Math.min(1, (Number(width) || element.videoWidth) / element.videoWidth)
  const surface = canvas(element.videoWidth * scale, element.videoHeight * scale)
  surface.getContext('2d').drawImage(element, 0, 0, surface.width, surface.height)
  return surface
}
const pictureFormat = select('format', 'Frame format', ['png', 'jpeg', 'webp'])
const frameWidth = num('width', 'Maximum frame width (0 = original)', 0, 0, 8192)
async function gifFromFrames(frames, delay, repeat = 0) {
  const gifencMod = await import('gifenc')
  const { GIFEncoder, quantize, applyPalette } = gifencMod.GIFEncoder ? gifencMod : gifencMod.default
  const output = GIFEncoder()
  for await (const frame of frames) {
    const surface = frame.surface || frame
    const ctx = surface.getContext('2d')
    ctx.globalCompositeOperation = 'destination-over'
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, surface.width, surface.height)
    ctx.globalCompositeOperation = 'source-over'
    const data = ctx.getImageData(0, 0, surface.width, surface.height).data
    const palette = quantize(data, 256)
    output.writeFrame(applyPalette(data, palette), surface.width, surface.height, { palette, delay: frame.delay ?? delay, repeat })
  }
  output.finish()
  return { blob: new Blob([output.bytes()], { type: 'image/gif' }), filename: 'animation.gif' }
}
export const gifMaker = (id, category = 'Media') => ({
  ...imageTool(id, id === 'gif-maker-media' ? 'Images to GIF' : 'GIF Maker', 'Arrange images and assign individual frame durations for an animated GIF.', [num('delay', 'Default frame duration (ms)', 150, 20, 10000, 10), { ...frameWidth, value: 600 }, select('fit', 'Frame fit', ['Fit', 'Fill']), { key: 'loop', label: 'Loop forever', type: 'checkbox', value: true }], async (files, values) => {
    const [first] = requireFiles(files)
    const reference = await image(first)
    const w = Math.min(reference.naturalWidth, Number(values.width) || reference.naturalWidth)
    const h = w * reference.naturalHeight / reference.naturalWidth
    async function* frames() {
      for (const [index, file] of files.entries()) {
        const bitmap = await image(file)
        const surface = canvas(w, h)
        const fit = values.fit === 'Fill' ? Math.max : Math.min
        const scale = fit(surface.width / bitmap.naturalWidth, surface.height / bitmap.naturalHeight)
        const width = bitmap.naturalWidth * scale, height = bitmap.naturalHeight * scale
        surface.getContext('2d').drawImage(bitmap, (surface.width - width) / 2, (surface.height - height) / 2, width, height)
        const delay = Number(values.delays?.[index] ?? values.delay)
        if (!Number.isFinite(delay) || delay < 20 || delay > 10000) throw new Error(`Frame ${index + 1} needs a duration from 20 to 10,000 ms.`)
        yield { surface, delay: Math.round(delay / 10) * 10 }
      }
    }
    return gifFromFrames(frames(), Number(values.delay), values.loop ? 0 : -1)
  }), category,
})
function gifFrames() {
  return imageTool('gif-frames', 'GIF Frame Extractor', 'Decode animated GIF frames, preserving compositing and transparency.', [], async files => {
    const [file] = requireFiles(files)
    const { parseGIF, decompressFrames } = await import('gifuct-js')
    const gif = parseGIF(await file.arrayBuffer())
    const frames = decompressFrames(gif, true)
    if (!frames.length) throw new Error('No frames found in this GIF.')
    if (frames.length * gif.lsd.width * gif.lsd.height > 160_000_000) throw new Error('The expanded animation is too large.')
    const surface = canvas(gif.lsd.width, gif.lsd.height), ctx = surface.getContext('2d'), outputs = []
    for (const [index, frame] of frames.entries()) {
      const { left, top, width, height } = frame.dims
      const previous = frame.disposalType === 3 ? ctx.getImageData(0, 0, surface.width, surface.height) : null
      const patch = canvas(width, height)
      patch.getContext('2d').putImageData(new ImageData(frame.patch, width, height), 0, 0)
      ctx.drawImage(patch, left, top)
      outputs.push([`frame-${index + 1}.png`, await imageBlob(surface)])
      if (frame.disposalType === 2) ctx.clearRect(left, top, width, height)
      if (previous) ctx.putImageData(previous, 0, 0)
    }
    return { ...await zipResult(outputs, 'gif-frames.zip', 0), text: frames.map((frame, index) => `Frame ${index + 1}: ${frame.delay} ms`).join('\n') }
  }, { accept: ['.gif', 'image/gif'] })
}

const videoWidth = num('width', 'Output width (0 = original)', 0, 0, 4096)
const bitrate = num('bitrate', 'Video bitrate (kbps)', 1800, 100, 25000)
const container = select('container', 'Container', ['Browser default', 'WebM', 'MP4'])
const videoSettings = [
  start,
  end,
  select('ratio', 'Crop aspect', ['Original', '1:1', '9:16', '4:5', '16:9', '4:3']),
  num('positionX', 'Crop horizontal position (%)', 50, 0, 100),
  num('positionY', 'Crop vertical position (%)', 50, 0, 100),
  select('angle', 'Clockwise rotation', ['0', '90', '180', '270']),
  select('flip', 'Mirror', ['None', 'Horizontal', 'Vertical', 'Both']),
  num('speed', 'Speed multiplier', 1, .25, 4, .01),
  videoWidth,
  select('qualityPreset', 'Quality preset', ['Medium', 'High', 'Small file']),
  bitrate,
  select('frameRate', 'Frame rate', ['Original', '24', '30', '60']),
  { key: 'mute', label: 'Remove audio', type: 'checkbox', value: false },
  container,
]
function recordingType(kind, requested) {
  const candidates = kind === 'audio' ? ['audio/webm;codecs=opus', 'audio/mp4'] : ['video/webm;codecs=vp8,opus', 'video/webm;codecs=vp9,opus', 'video/webm', 'video/mp4']
  const selected = candidates.find(type => (!requested || requested === 'Browser default' || type.toLowerCase().includes(requested.toLowerCase())) && MediaRecorder.isTypeSupported(type))
  if (!selected && requested && requested !== 'Browser default') throw new Error(`This browser cannot encode ${requested}.`)
  return selected
}
export function record(stream, kind, values) {
  if (typeof MediaRecorder === 'undefined') throw new Error('MediaRecorder is unavailable in this browser.')
  const mimeType = recordingType(kind, values.container)
  const recorder = new MediaRecorder(stream, { ...(mimeType ? { mimeType } : {}), ...(kind === 'video' ? { videoBitsPerSecond: Number(values.bitrate || 1800) * 1000 } : {}) })
  const chunks = []
  let stopTimer
  const done = new Promise((resolve, reject) => {
    recorder.ondataavailable = event => { if (event.data.size) chunks.push(event.data) }
    recorder.onerror = event => reject(event.error || new Error('Recording failed.'))
    recorder.onstop = () => {
      const type = recorder.mimeType || chunks[0]?.type || (kind === 'audio' ? 'audio/webm' : 'video/webm')
      const extension = type.includes('mp4') ? kind === 'audio' ? 'm4a' : 'mp4' : 'webm'
      if (!chunks.length) reject(new Error('The recorder produced no media.'))
      else resolve({ blob: new Blob(chunks, { type }), filename: `recording.${extension}` })
    }
  })
  const halt = () => { if (recorder.state !== 'inactive') recorder.stop() }
  for (const track of stream.getTracks()) track.addEventListener('ended', halt, { once: true })
  recorder.start()
  if (values.seconds) stopTimer = setTimeout(halt, Number(values.seconds) * 1000)
  return {
    done: done.finally(() => clearTimeout(stopTimer)),
    halt,
    pause: () => { if (recorder.state === 'recording') recorder.pause() },
    resume: () => { if (recorder.state === 'paused') recorder.resume() },
  }
}

async function transcode(element, values) {
  if (typeof MediaRecorder === 'undefined') throw new Error('Video encoding requires MediaRecorder.')
  const [from, end] = range(element.duration, values)
  const rate = Number(values.speed || 1), angle = Number(values.angle || 0)
  const [a, b] = values.ratio?.split(':').map(Number) || []
  const ratio = a && b ? a / b : element.videoWidth / element.videoHeight
  const oriented = orientedSize(element.videoWidth, element.videoHeight, angle)
  const crop = values.crop ? checkedCrop(oriented, values.crop) : null
  const cropWidth = crop?.width ?? Math.min(element.videoWidth, element.videoHeight * ratio)
  const cropHeight = crop?.height ?? cropWidth / ratio
  const width = Number(values.width) || cropWidth, height = width * cropHeight / cropWidth
  const turned = !crop && angle % 180 !== 0, surface = canvas(turned ? height : width, turned ? width : height)
  if (!surface.captureStream) throw new Error('This browser does not support recording a Canvas stream.')
  const ctx = surface.getContext('2d')
  const sx = ['Horizontal', 'Both'].includes(values.flip) ? -1 : 1
  const sy = ['Vertical', 'Both'].includes(values.flip) ? -1 : 1
  if (crop) {
    ctx.scale(surface.width / cropWidth, surface.height / cropHeight)
    ctx.translate(oriented.width / 2 - crop.left, oriented.height / 2 - crop.top)
    ctx.scale(sx, sy)
    ctx.rotate(angle * Math.PI / 180)
  } else {
    ctx.translate(surface.width / 2, surface.height / 2)
    ctx.rotate(angle * Math.PI / 180)
    ctx.scale(sx, sy)
  }
  surface.setAttribute('aria-hidden', 'true')
  surface.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;pointer-events:none;opacity:.01'
  document.body.append(surface)
  let videoTrack, stream, audioContext, animation, timeout, recorder
  const paint = () => {
    videoTrack?.requestFrame?.()
    if (crop) ctx.drawImage(element, -element.videoWidth / 2, -element.videoHeight / 2)
    else ctx.drawImage(element, (element.videoWidth - cropWidth) * Number(values.positionX ?? 50) / 100, (element.videoHeight - cropHeight) * Number(values.positionY ?? 50) / 100, cropWidth, cropHeight, -width / 2, -height / 2, width, height)
  }
  try {
    await seek(element, from)
    paint()
    element.playbackRate = rate
    stream = surface.captureStream(Number(values.frameRate) || 30)
    ;[videoTrack] = stream.getVideoTracks()
    if (!values.mute) {
      const Context = globalThis.AudioContext || globalThis.webkitAudioContext
      audioContext = new Context()
      const output = audioContext.createMediaStreamDestination()
      const source = audioContext.createMediaElementSource(element)
      element.muted = false
      source.connect(output)
      await audioContext.resume()
      output.stream.getAudioTracks().forEach(track => stream.addTrack(track))
    }
    recorder = record(stream, 'video', values)
    paint()
    const step = () => {
      if (element.ended || element.currentTime >= end) {
        recorder.halt()
        return
      }
      paint()
      animation = requestAnimationFrame(step)
    }
    element.addEventListener('ended', recorder.halt, { once: true })
    timeout = setTimeout(recorder.halt, 5000 + Math.ceil((end - from) / rate * 1000))
    await element.play()
    animation = requestAnimationFrame(step)
    return await recorder.done
  } finally {
    clearTimeout(timeout)
    cancelAnimationFrame(animation)
    if (recorder) {
      recorder.halt()
      await recorder.done.catch(() => {})
    }
    stream?.getTracks().forEach(track => track.stop())
    await audioContext?.close()
    surface.remove()
  }
}
function videoEdit(id, title, description, fields, forced = {}) {
  const overrides = new Map(fields.map(field => [field.key, field]))
  const controls = videoSettings.map(field => ({ ...field, ...(overrides.has(field.key) ? { value: overrides.get(field.key).value } : {}) }))
  if (id === 'video-crop') {
    const ratio = controls.find(field => field.key === 'ratio')
    ratio.options = [...ratio.options, 'Free']
    for (const field of controls) if (field.key === 'positionX' || field.key === 'positionY') field.step = .01
  }
  if (forced.mute) controls.find(field => field.key === 'mute').value = true
  return video(id, title, description, controls, (files, values) => {
    const [file] = requireFiles(files)
    const quality = { High: 1.7, Medium: 1, 'Small file': .58 }[values.qualityPreset] || 1
    const options = { ...values, bitrate: Math.round(Number(values.bitrate) * quality) }
    if (globalThis.VideoEncoder && globalThis.VideoDecoder) return exportVideo(file, options)
    return withVideo(file, element => transcode(element, options))
  })
}
function captureTool(id, title, description, source, kind) {
  return generator(id, title, description, [{ ...duration, value: 10 }], async (_, values) => {
    const devices = navigator.mediaDevices
    if (!devices) throw new Error('Capture requires a secure browser context and media device access.')
    const stream = source === 'screen' ? await devices.getDisplayMedia({ video: true, audio: true }) : await devices.getUserMedia({ video: kind === 'video', audio: true })
    try {
      return await record(stream, kind, values).done
    } finally {
      stream.getTracks().forEach(track => track.stop())
    }
  })
}
export const mediaTools = [
  ...stretchTools(editAudio),
  ...[['audio-inspector', 'Audio Inspector'], ['audio-waveform', 'Waveform Viewer']].map(([id, title]) => audio(id, title, 'Decode audio, report duration and channel layout, and render a waveform.', id === 'audio-waveform' ? [
    { key: 'ink', label: 'Waveform color', type: 'color', value: '#82ead2' },
    { key: 'background', label: 'Background', type: 'color', value: '#121828' },
  ] : [], async (files, values) => {
    const file = requireFiles(files)[0]
    const [decoded, source] = await Promise.all([decode(file), audioSourceInfo(file)])
    const sourceLines = Object.entries(source).map(([key, value]) => `${key}: ${value}`)
    const lines = [file.name, `Duration: ${decoded.duration.toFixed(3)} seconds`, `Channels: ${decoded.numberOfChannels}`, `Decoded sample rate: ${decoded.sampleRate} Hz`, `Peak: ${(20 * Math.log10(analyzePeak(decoded))).toFixed(1)} dBFS`, `Media type: ${file.type || 'Unknown'}`, ...sourceLines]
    return { blob: await imageBlob(waveform(decoded, values)), filename: 'waveform.png', text: lines.join('\n') }
  })),
  audio('audio-spectrogram', 'Audio Spectrogram', 'Render a linear or logarithmic time-frequency heatmap with configurable FFT size and noise floor.', spectrumFields, async (files, values) => spectrogram(await decode(requireFiles(files)[0]), values)),
  editAudio('audio-trimmer', 'Audio Trimmer', 'Save a selected audio interval as WAV.', [start, end], trimAudio),
  editAudio('extract-audio', 'Extract Audio from Video', 'Decode a video’s audio, with optional trim and fades.', [start, end, ...fade.map(item => ({ ...item, value: 0 }))], trimAudio),
  editAudio('audio-fade', 'Audio Fade In / Out', 'Apply volume ramps to both ends of the clip.', fade, trimAudio),
  editAudio('audio-volume', 'Change Audio Volume', 'Adjust volume in decibels and optionally apply fades.', [num('gain', 'Gain (dB)', 3, -60, 24, .1), ...fade.map(item => ({ ...item, value: 0 }))], trimAudio),
  editAudio('audio-converter', 'Audio to WAV Converter', 'Decode audio and export as PCM or floating-point WAV.', [rate, select('depth', 'Bit depth', ['16', '24', '32 float'])], (_, channels) => channels),
  editAudio('reverse-audio', 'Reverse Audio', 'Play the complete waveform backwards.', [], (_, channels) => channels.map(channel => channel.slice().reverse())),
  editAudio('normalize-audio', 'Normalize Audio', 'Scale all channels so the highest peak reaches a target level.', [num('target', 'Peak target (dBFS)', -1, -60, 0, .1)], (decoded, channels, values) => {
    const peak = analyzePeak(decoded)
    const gain = peak ? 10 ** (Number(values.target) / 20) / peak : 1
    return channels.map(channel => channel.map(value => value * gain))
  }),
  editAudio('audio-speed', 'Change Audio Speed', 'Change playback speed and pitch together.', [num('speed', 'Speed multiplier', 1.25, .25, 4, .01)], (_, channels, values) => {
    const rate = Number(values.speed)
    return channels.map(channel => Float32Array.from({ length: Math.round(channel.length / rate) }, (_, index) => {
      const from = index * rate, whole = Math.floor(from), fraction = from - whole
      return channel[whole] * (1 - fraction) + (channel[whole + 1] ?? channel[whole]) * fraction
    }))
  }),
  editAudio('stereo-to-mono', 'Stereo ↔ Mono', 'Mix all channels, duplicate mono, swap stereo or extract a side.', [select('mode', 'Channel operation', ['Mix to mono', 'Duplicate to stereo', 'Swap stereo', 'Left only', 'Right only'])], (_, channels, values) => {
    const mono = channels[0].map((_, index) => channels.reduce((sum, channel) => sum + channel[index], 0) / channels.length)
    if (values.mode === 'Duplicate to stereo') return [mono, mono]
    if (values.mode === 'Swap stereo') return channels.length > 1 ? [channels[1], channels[0], ...channels.slice(2)] : channels
    if (values.mode === 'Left only') return [channels[0]]
    if (values.mode === 'Right only') return [channels[1] || channels[0]]
    return [mono]
  }),
  editAudio('remove-silence', 'Remove Silence', 'Trim silent starts and ends and optionally remove long quiet passages within the clip.', [
    num('threshold', 'Silence threshold (dBFS)', -45, -90, -5),
    num('minimum', 'Minimum internal pause (seconds)', .35, .05, 10, .05),
    { key: 'edgesOnly', label: 'Only trim the start and end', type: 'checkbox', value: false },
  ], (decoded, channels, values) => {
    const threshold = 10 ** (Number(values.threshold) / 20), minimum = decoded.sampleRate * Number(values.minimum)
    const audible = index => channels.some(channel => Math.abs(channel[index]) > threshold)
    let start = 0, end = decoded.length
    while (start < end && !audible(start)) start++
    while (end > start && !audible(end - 1)) end--
    if (values.edgesOnly || start === end) return channels.map(channel => channel.slice(start, end))
    const segments = []
    let active = start, quiet = -1
    for (let i = start; i < end; i++) {
      if (!audible(i)) {
        if (quiet < 0) quiet = i
      } else if (quiet >= 0) {
        if (i - quiet >= minimum) {
          if (quiet > active) segments.push([active, quiet])
          active = i
        }
        quiet = -1
      }
    }
    if (active < end) segments.push([active, end])
    const length = segments.reduce((sum, [a, b]) => sum + b - a, 0)
    return channels.map(channel => {
      const result = new Float32Array(length)
      let offset = 0
      for (const [a, b] of segments) {
        result.set(channel.subarray(a, b), offset)
        offset += b - a
      }
      return result
    })
  }),
  audio('audio-joiner', 'Audio Joiner', 'Join clips in selection order with gaps or overlap crossfades.', [num('gap', 'Gap (seconds)', 0, 0, 60, .01), num('overlap', 'Crossfade (seconds)', 0, 0, 20, .01), rate], async (files, values) => {
    const target = Number(values.sampleRate), clips = []
    for (const file of requireFiles(files, 2)) clips.push(await decode(file, target))
    const count = Math.max(...clips.map(clip => clip.numberOfChannels)), mark = []
    let length = 0
    for (const [index, clip] of clips.entries()) {
      const overlap = index ? Math.min(Math.round(Number(values.overlap) * target), clips[index - 1].length, clip.length) : 0
      const offset = length + (index && !overlap ? Math.round(Number(values.gap) * target) : 0) - overlap
      mark.push({ offset, overlap })
      length = offset + clip.length
    }
    if (length * count > 100_000_000) throw new Error('The joined clip exceeds the output memory limit.')
    const output = Array.from({ length: count }, () => new Float32Array(length))
    for (const [index, clip] of clips.entries()) {
      const { offset, overlap } = mark[index]
      for (const [channel, dest] of output.entries()) {
        const source = clip.getChannelData(Math.min(channel, clip.numberOfChannels - 1))
        for (let i = 0; i < source.length; i++) {
          const weight = overlap && i < overlap ? i / overlap : 1
          dest[offset + i] = dest[offset + i] * (1 - weight) + source[i] * weight
        }
      }
    }
    return wavResult(output, target, 'joined.wav')
  }),
  signal('tone-generator', 'Tone Generator', 'Generate a sine, square, triangle or sawtooth WAV.', [frequency, select('wave', 'Waveform', ['Sine', 'Square', 'Triangle', 'Sawtooth'])], (t, values) => {
    const phase = t * Number(values.frequency), cycle = phase % 1
    return .65 * ({ Sine: Math.sin(phase * Math.PI * 2), Square: cycle < .5 ? 1 : -1, Triangle: 1 - Math.abs(cycle * 4 - 2), Sawtooth: 2 * cycle - 1 })[values.wave]
  }),
  signal('noise-generator', 'White / Pink / Brown Noise', 'Generate colored noise at a chosen duration and sample rate.', [select('color', 'Noise color', ['White', 'Pink', 'Brown'])], (_, values, __, memory) => {
    const white = Math.random() * 2 - 1
    if (values.color === 'White') return white * .55
    if (values.color === 'Brown') {
      memory[0] = (memory[0] + .02 * white) / 1.02
      return memory[0] * 3
    }
    memory[0] = .99886 * memory[0] + white * .0555179
    memory[1] = .99332 * memory[1] + white * .0750759
    memory[2] = .969 * memory[2] + white * .153852
    memory[3] = .8665 * memory[3] + white * .3104856
    memory[4] = .55 * memory[4] + white * .5329522
    memory[5] = -.7616 * memory[5] - white * .016898
    const result = memory.reduce((sum, value) => sum + value, white * .5362) * .11
    memory[6] = white * .115926
    return result
  }),
  signal('frequency-sweep', 'Frequency Sweep', 'Generate a linear sweep between two frequencies.', [{ ...frequency, key: 'low', label: 'Start frequency (Hz)', value: 100 }, { ...frequency, key: 'high', label: 'End frequency (Hz)', value: 4000 }], (t, values) => sine(t, Number(values.low) + (Number(values.high) - Number(values.low)) * t / (2 * Number(values.seconds))) * .65),
  signal('binaural-beats', 'Binaural Beats', 'Generate two nearby frequencies, one per stereo channel.', [frequency, num('beat', 'Beat difference (Hz)', 8, .5, 40, .1)], (t, values, channel) => .5 * sine(t, Number(values.frequency) + (channel ? Number(values.beat) : 0)), true),
  signal('dtmf-generator', 'DTMF Tone Generator', 'Generate keypad tones for a number string.', [field('digits', 'Digits (*, # and A–D supported)', '1234567890')], (t, values) => {
    const groups = ['123A', '456B', '789C', '*0#D']
    const digits = values.digits.toUpperCase().replace(/[^0-9*#A-D]/g, '')
    if (!digits.length) return 0
    const step = Number(values.seconds) / digits.length, letter = digits[Math.floor(t / step)], local = t % step
    const row = groups.findIndex(group => group.includes(letter))
    if (row < 0 || local > step * .8) return 0
    return .27 * (sine(local, [697, 770, 852, 941][row]) + sine(local, [1209, 1336, 1477, 1633][groups[row].indexOf(letter)])) * Math.min(1, local / .004, (step * .8 - local) / .004)
  }),
  signal('metronome', 'Metronome', 'Generate accented metronome clicks as a WAV track.', [num('bpm', 'Tempo (BPM)', 120, 30, 260), num('beats', 'Beats per bar', 4, 1, 12)], (t, values) => {
    const beatLength = 60 / Number(values.bpm), beat = Math.floor(t / beatLength), elapsed = t % beatLength
    return elapsed < .07 ? .75 * sine(elapsed, beat % Number(values.beats) ? 880 : 1320) * Math.exp(-55 * elapsed) : 0
  }),
  video('video-inspector', 'Video Metadata', 'Inspect duration, dimensions and source media type.', [], (files, values) => withVideo(requireFiles(files)[0], async element => {
    const file = files[0]
    return { blob: await imageBlob(await videoFrame(element, 0, 640)), filename: 'first-frame.png', text: `${file.name}\n${element.videoWidth} × ${element.videoHeight} px\n${element.duration.toFixed(3)} seconds\n${file.type || 'Unknown media type'}` }
  })),
  video('video-frames', 'Video Frame Extractor', 'Capture frames at a specified time or interval.', [start, end, num('interval', 'Interval (0 = one frame)', 0, 0, 3600, .01), frameWidth, pictureFormat], (files, values) => withVideo(requireFiles(files)[0], async element => {
    const interval = Number(values.interval), times = []
    if (!interval) times.push(Number(values.start))
    else {
      const [from, to] = range(element.duration, values)
      for (let at = from; at < to; at += interval) {
        if (times.length >= 200) throw new Error('Choose a larger interval or a shorter range for up to 200 frames.')
        times.push(at)
      }
    }
    const entries = []
    for (const time of times) entries.push([`frame-${time.toFixed(3)}s.${values.format === 'jpeg' ? 'jpg' : values.format}`, await imageBlob(await videoFrame(element, time, values.width), values.format)])
    if (entries.length === 1) return { filename: entries[0][0], blob: entries[0][1] }
    return zipResult(entries, 'video-frames.zip', 0)
  })),
  video('video-thumbnails', 'Video Thumbnails', 'Generate a labeled grid of evenly spaced video frames.', [num('count', 'Number of frames', 12, 1, 80), num('columns', 'Columns', 4, 1, 12), { ...frameWidth, value: 240 }], (files, values) => withVideo(requireFiles(files)[0], async element => {
    const count = Number(values.count), cols = Math.min(count, Number(values.columns)), frame = await videoFrame(element, 0, values.width)
    const surface = canvas(cols * frame.width, Math.ceil(count / cols) * (frame.height + 24)), ctx = surface.getContext('2d')
    ctx.fillStyle = '#161a22'
    ctx.fillRect(0, 0, surface.width, surface.height)
    ctx.fillStyle = '#f9faff'
    ctx.font = '12px system-ui'
    for (let i = 0; i < count; i++) {
      const at = element.duration * (i + .5) / count, x = i % cols * frame.width, y = Math.floor(i / cols) * (frame.height + 24)
      ctx.drawImage(await videoFrame(element, at, values.width), x, y)
      ctx.fillText(`${at.toFixed(2)} s`, x + 6, y + frame.height + 16)
    }
    return { filename: 'thumbnails.png', blob: await imageBlob(surface) }
  })),
  video('video-to-gif', 'Video to GIF', 'Turn a short interval into an animated GIF.', [start, { ...end, value: 2 }, { ...frameWidth, value: 360 }, num('fps', 'Frames per second', 10, 1, 30)], (files, values) => withVideo(requireFiles(files)[0], async element => {
    const [from, to] = range(element.duration, values), fps = Number(values.fps)
    if ((to - from) * fps > 250) throw new Error('Choose a shorter interval or a lower frame rate for up to 250 frames.')
    async function* frames() {
      for (let at = from; at < to; at += 1 / fps) yield videoFrame(element, at, values.width)
    }
    return gifFromFrames(frames(), 1000 / fps)
  })),
  gifMaker('gif-maker', 'Images'),
  gifFrames(),
  videoEdit('video-trim', 'Trim Video', 'Re-encode a selected segment with its audio.', [start, end, bitrate]),
  videoEdit('video-crop', 'Crop Video', 'Move and resize a selection directly on the video preview, or enter its dimensions.', [select('ratio', 'Aspect ratio', ['1:1', '9:16', '4:5', '16:9']), videoWidth]),
  videoEdit('video-compress', 'Compress Video', 'Re-encode at lower resolution and bitrate.', [{ ...videoWidth, value: 720 }, { ...bitrate, value: 900 }]),
  videoEdit('video-resize', 'Resize Video', 'Scale a video while preserving its aspect ratio.', [{ ...videoWidth, value: 720 }]),
  videoEdit('mute-video', 'Remove Audio from Video', 'Re-encode the video with no audio track.', [bitrate], { mute: true }),
  videoEdit('video-speed', 'Change Video Speed', 'Change playback speed using the browser’s pitch-preserving playback.', [num('speed', 'Speed multiplier', 1.25, .25, 4, .01), bitrate]),
  videoEdit('video-rotate', 'Rotate / Flip Video', 'Rotate or mirror a video.', [select('angle', 'Clockwise rotation', ['90', '180', '270', '0']), select('flip', 'Mirror', ['None', 'Horizontal', 'Vertical'])]),
  videoEdit('video-converter', 'Video Converter (WebM / MP4)', 'Encode video in a supported browser recording container.', [bitrate, videoWidth]),
  captureTool('screen-recorder', 'Screen Recorder', 'Preview and record a chosen display surface with pause, resume and stop controls.', 'screen', 'video'),
  captureTool('webcam-recorder', 'Webcam Recorder', 'Preview and record your camera and microphone with pause, resume and stop controls.', 'camera', 'video'),
  captureTool('voice-recorder', 'Voice Recorder', 'Record your microphone with a live level meter and pause, resume and stop controls.', 'camera', 'audio'),
  generator('webcam-photo', 'Webcam Photo', 'Take a snapshot after a countdown.', [num('countdown', 'Countdown (seconds)', 3, 0, 30)], async (_, values) => {
    if (!navigator.mediaDevices) throw new Error('Camera access requires a secure browser context.')
    const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false })
    const element = document.createElement('video')
    try {
      element.srcObject = stream
      element.muted = true
      await element.play()
      await new Promise(resolve => setTimeout(resolve, Number(values.countdown) * 1000))
      const surface = canvas(element.videoWidth, element.videoHeight)
      surface.getContext('2d').drawImage(element, 0, 0)
      return { blob: await imageBlob(surface), filename: 'webcam.png' }
    } finally {
      element.pause()
      element.srcObject = null
      stream.getTracks().forEach(track => track.stop())
    }
  }),
]

