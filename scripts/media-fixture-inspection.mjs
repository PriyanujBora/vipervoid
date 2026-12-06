import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'

const ffmpegPath = process.env.FFMPEG_PATH || 'ffmpeg'
const ffprobePath = process.env.FFPROBE_PATH || 'ffprobe'

export function ffmpeg(args, input) {
  return execFileSync(ffmpegPath, ['-hide_banner', '-loglevel', 'error', '-threads', '1', ...args], { input, maxBuffer: 48 * 1024 ** 2 })
}

export function probe(bytes, extra = []) {
  return JSON.parse(execFileSync(ffprobePath, ['-v', 'error', ...extra, '-of', 'json', '-i', 'pipe:0'], { input: bytes, maxBuffer: 8 * 1024 ** 2 }).toString())
}

export function pcmWav(seconds, evaluate, { channels = 1, rate = 48000 } = {}) {
  const frames = Math.round(seconds * rate), bytes = Buffer.alloc(44 + frames * channels * 2)
  bytes.write('RIFF', 0)
  bytes.writeUInt32LE(bytes.length - 8, 4)
  bytes.write('WAVEfmt ', 8)
  bytes.writeUInt32LE(16, 16)
  bytes.writeUInt16LE(1, 20)
  bytes.writeUInt16LE(channels, 22)
  bytes.writeUInt32LE(rate, 24)
  bytes.writeUInt32LE(rate * 2 * channels, 28)
  bytes.writeUInt16LE(2 * channels, 32)
  bytes.writeUInt16LE(16, 34)
  bytes.write('data', 36)
  bytes.writeUInt32LE(bytes.length - 44, 40)
  for (let frame = 0; frame < frames; frame++) for (let channel = 0; channel < channels; channel++) {
    const sample = Math.max(-1, Math.min(1, evaluate(frame / rate, channel)))
    bytes.writeInt16LE(Math.round(sample * 32767), 44 + (frame * channels + channel) * 2)
  }
  return bytes
}

export const tone = (time, frequency, level = .22) => level * Math.sin(2 * Math.PI * frequency * time)

export function makeVideo() {
  const markers = [
    'drawbox=x=0:y=0:w=60:h=45:color=red:t=fill',
    'drawbox=x=100:y=0:w=60:h=45:color=lime:t=fill',
    'drawbox=x=0:y=75:w=60:h=45:color=yellow:t=fill',
    'drawbox=x=100:y=75:w=60:h=45:color=blue:t=fill',
  ].join(',')
  return ffmpeg(['-f', 'lavfi', '-i', 'testsrc2=size=160x120:rate=12:duration=2', '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000:duration=2', '-vf', markers, '-c:v', 'libvpx', '-deadline', 'realtime', '-cpu-used', '8', '-crf', '12', '-b:v', '500k', '-c:a', 'libopus', '-shortest', '-f', 'webm', 'pipe:1'])
}

export function audioData(bytes) {
  const { streams } = probe(bytes, ['-show_streams'])
  const stream = streams.find(info => info.codec_type === 'audio')
  assert.ok(stream, 'Expected a decodable audio stream')
  const decoded = ffmpeg(['-i', 'pipe:0', '-map', '0:a:0', '-c:a', 'pcm_f32le', '-f', 'f32le', 'pipe:1'], bytes)
  const channels = stream.channels, rate = Number(stream.sample_rate)
  const frames = decoded.length / (channels * 4)
  const samples = Array.from({ length: channels }, () => new Float32Array(frames))
  for (let i = 0; i < frames; i++) for (let channel = 0; channel < channels; channel++) samples[channel][i] = decoded.readFloatLE((i * channels + channel) * 4)
  return { stream, rate, channels, frames, samples, duration: frames / rate }
}

export function videoData(bytes) {
  const { streams, format } = probe(bytes, ['-show_streams', '-show_format'])
  const video = streams.find(item => item.codec_type === 'video')
  assert.ok(video, 'Expected a decodable video stream')
  const { packets } = probe(bytes, ['-select_streams', 'v:0', '-show_packets', '-show_entries', 'packet=pts_time,duration_time'])
  const first = Math.min(...packets.map(packet => Number(packet.pts_time)))
  const last = Math.max(...packets.map(packet => Number(packet.pts_time) + (Number(packet.duration_time) || 0)))
  const image = rgbFrame(bytes)
  return { video, audio: streams.find(item => item.codec_type === 'audio'), format: format.format_name, duration: last - first, frames: packets.length, image }
}

export function rgbFrame(bytes) {
  const video = probe(bytes, ['-show_streams']).streams.find(stream => stream.codec_type === 'video')
  assert.ok(video, 'Expected a decodable image')
  const { width, height } = video
  const pixels = ffmpeg(['-i', 'pipe:0', '-map', '0:v:0', '-frames:v', '1', '-threads', '1', '-pix_fmt', 'rgb24', '-f', 'rawvideo', 'pipe:1'], bytes)
  assert.equal(pixels.length, width * height * 3)
  return { width, height, pixels, pixel(x, y) { return Array.from(pixels.subarray((y * width + x) * 3, (y * width + x) * 3 + 3)) } }
}

export function near(actual, expected, tolerance, label) {
  assert.ok(Number.isFinite(actual) && Math.abs(actual - expected) <= tolerance, `${label}: expected ${expected} ±${tolerance}, got ${actual}`)
}

export function frequency(audio, start = .15, end = .55, channel = 0) {
  const samples = audio.samples[channel], rate = audio.rate
  const from = Math.max(1, Math.floor(start * rate)), to = Math.min(samples.length, Math.floor(end * rate))
  const crossings = []
  for (let i = from; i < to; i++) {
    if (samples[i - 1] <= 0 && samples[i] > 0) crossings.push(i - samples[i] / (samples[i] - samples[i - 1]))
  }
  return crossings.length > 1 ? (crossings.length - 1) * rate / (crossings.at(-1) - crossings[0]) : 0
}

export function rms(audio, start = 0, end = audio.duration, channel = 0) {
  const samples = audio.samples[channel].subarray(start * audio.rate, end * audio.rate)
  return Math.sqrt(samples.reduce((sum, item) => sum + item * item, 0) / Math.max(1, samples.length))
}

export function peak(audio, channel = 0) {
  return audio.samples[channel].reduce((max, value) => Math.max(max, Math.abs(value)), 0)
}

export function band(audio, hz, start, end, channel = 0) {
  const wave = audio.samples[channel], from = Math.floor(start * audio.rate), until = Math.min(wave.length, Math.floor(end * audio.rate))
  let real = 0, imaginary = 0
  for (let i = from; i < until; i++) {
    const angle = 2 * Math.PI * hz * i / audio.rate
    real += wave[i] * Math.cos(angle)
    imaginary += wave[i] * Math.sin(angle)
  }
  return 2 * Math.hypot(real, imaginary) / (until - from)
}

