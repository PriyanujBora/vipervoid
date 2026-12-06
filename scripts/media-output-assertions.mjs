import assert from 'node:assert/strict'
import { unzipSync } from 'fflate'
import { parseGIF, decompressFrames } from 'gifuct-js'
import { audioData, band, frequency, near, peak, rgbFrame, rms, videoData } from './media-fixture-inspection.mjs'

function dimensions(image, width, height) {
  assert.equal(image.width, width)
  assert.equal(image.height, height)
}

function verifyPrimaryColors(image, color, x, y) {
  const [r, g, b] = image.pixel(x, y)
  if (color === 'red') assert.ok(r > 150 && g < 80 && b < 85, `Expected red, decoded ${r}/${g}/${b}`)
  if (color === 'green') assert.ok(g > 150 && r < 90 && b < 100, `Expected green, decoded ${r}/${g}/${b}`)
  if (color === 'yellow') assert.ok(r > 145 && g > 145 && b < 110, `Expected yellow, decoded ${r}/${g}/${b}`)
  if (color === 'blue') assert.ok(b > 145 && r < 95 && g < 105, `Expected blue, decoded ${r}/${g}/${b}`)
}

function animated(bytes) {
  const gif = parseGIF(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength))
  return { gif, frames: decompressFrames(gif, true) }
}

export async function verifyMediaEngines(run, check, videoSource) {
  const wav = async (id, input, options) => audioData((await run(id, input, options)).bytes)
  const route = async (id, input = ['video'], values = {}) => videoData((await run(id, input, { container: 'WebM', ...values })).bytes)
  const dimensionsOf = item => `${item.video.width}×${item.video.height}`
  const videoSummary = (item, extra = {}) => ({ dimensions: dimensionsOf(item), durationSeconds: Number(item.duration.toFixed(3)), videoCodec: item.video.codec_name, audioCodec: item.audio?.codec_name || null, ...extra })
  const waveSummary = (audio, extra = {}) => ({ samples: audio.frames, sampleRate: audio.rate, channels: audio.channels, ...extra })
  const exactFrequency = (data, expected, start = .15, end = .55, channel = 0, tolerance = 3) => {
    const hz = frequency(data, start, end, channel)
    near(hz, expected, tolerance, 'Decoded frequency')
    return Number(hz.toFixed(1))
  }

  await check('video-inspector', async () => {
    const outcome = await run('video-inspector', ['video'])
    assert.match(outcome.text, /160 × 120 px/)
    assert.match(outcome.text, /2\.\d+ seconds/)
    const image = rgbFrame(outcome.bytes)
    dimensions(image, 160, 120)
    verifyPrimaryColors(image, 'red', 12, 10)
    return { preview: '160×120 PNG', metadata: outcome.text.split('\n').slice(1) }
  })
  await check('video-frames', async () => {
    const result = await run('video-frames', ['video'], { start: .25, end: 1.25, interval: .25, width: 80 })
    const entries = unzipSync(result.bytes)
    assert.deepEqual(Object.keys(entries), ['frame-0.250s.png', 'frame-0.500s.png', 'frame-0.750s.png', 'frame-1.000s.png'])
    const images = Object.values(entries).map(rgbFrame)
    for (const image of images) dimensions(image, 80, 60)
    assert.notDeepEqual(images[0].pixels, images[3].pixels)
    return { frames: 4, dimensions: '80×60', timestamps: Object.keys(entries) }
  })
  await check('video-thumbnails', async () => {
    const grid = rgbFrame((await run('video-thumbnails', ['video'], { count: 4, columns: 2, width: 80 })).bytes)
    dimensions(grid, 160, 168)
    verifyPrimaryColors(grid, 'red', 12, 10)
    verifyPrimaryColors(grid, 'red', 92, 94)
    assert.notDeepEqual(grid.pixel(12, 64), grid.pixel(12, 10))
    return { grid: '2×2', dimensions: '160×168' }
  })
  await check('video-to-gif', async () => {
    const { gif, frames } = animated((await run('video-to-gif', ['video'], { width: 80, start: .25, end: 1.25, fps: 4 })).bytes)
    assert.equal(gif.lsd.width, 80)
    assert.equal(gif.lsd.height, 60)
    assert.deepEqual(frames.map(frame => frame.delay), [250, 250, 250, 250])
    assert.notDeepEqual(frames[0].patch, frames[3].patch)
    return { frames: frames.length, frameMilliseconds: 250, dimensions: '80×60' }
  })
  await check('video-trim', async () => {
    const item = await route('video-trim', ['video'], { start: .4, end: 1.4 })
    near(item.duration, 1, .12, 'Trimmed duration')
    assert.ok(item.audio)
    dimensions(item.image, 160, 120)
    return videoSummary(item)
  })
  await check('video-crop', async () => {
    const item = await route('video-crop', ['video'], { ratio: '1:1', positionX: 0, width: 80 })
    dimensions(item.image, 80, 80)
    verifyPrimaryColors(item.image, 'red', 8, 8)
    return videoSummary(item)
  })
  await check('video-compress', async () => {
    const result = await run('video-compress', ['video'], { width: 64, bitrate: 100, container: 'WebM' })
    const item = videoData(result.bytes)
    dimensions(item.image, 64, 48)
    assert.ok(result.bytes.length < videoSource.length)
    return videoSummary(item, { inputBytes: videoSource.length, outputBytes: result.bytes.length })
  })
  await check('video-resize', async () => {
    const item = await route('video-resize', ['video'], { width: 96 })
    dimensions(item.image, 96, 72)
    verifyPrimaryColors(item.image, 'blue', 88, 63)
    return videoSummary(item)
  })
  await check('mute-video', async () => {
    const item = await route('mute-video')
    assert.equal(item.audio, undefined)
    near(item.duration, 2, .12, 'Muted video duration')
    dimensions(item.image, 160, 120)
    return videoSummary(item)
  })
  await check('video-rotate', async () => {
    const rotated = await route('video-rotate', ['video'], { angle: '90' })
    dimensions(rotated.image, 120, 160)
    verifyPrimaryColors(rotated.image, 'yellow', 10, 12)
    const mirrored = await route('video-rotate', ['video'], { angle: '0', flip: 'Horizontal' })
    dimensions(mirrored.image, 160, 120)
    verifyPrimaryColors(mirrored.image, 'green', 10, 12)
    return videoSummary(rotated, { mirroredTopLeft: 'green' })
  })
  await check('video-speed', async () => {
    const result = await run('video-speed', ['video'], { speed: 2, container: 'WebM' })
    const item = videoData(result.bytes)
    near(item.duration, 1, .12, 'Retimed duration')
    const track = audioData(result.bytes)
    return videoSummary(item, { audioPitchHz: exactFrequency(track, 440, .15, .55, 0, 15) })
  })
  await check('video-converter', async () => {
    const item = await route('video-converter', ['video'], { container: 'MP4' })
    assert.match(item.format, /mp4/)
    assert.equal(item.video.codec_name, 'h264')
    assert.equal(item.audio.codec_name, 'aac')
    verifyPrimaryColors(item.image, 'blue', 148, 108)
    return videoSummary(item, { container: 'MP4' })
  })

  await check('audio-inspector', async () => {
    const result = await run('audio-inspector', ['tone'])
    assert.match(result.text, /Source sample rate: 48000 Hz/)
    assert.match(result.text, /Source bit depth: 16/)
    assert.match(result.text, /Duration: 1\.400 seconds/)
    const waveform = rgbFrame(result.bytes)
    dimensions(waveform, 1100, 150)
    return { durationSeconds: 1.4, waveform: '1100×150 PNG' }
  })
  await check('audio-waveform', async () => {
    const image = rgbFrame((await run('audio-waveform', ['stereo'], { ink: '#ff0000', background: '#0c2516' })).bytes)
    dimensions(image, 1100, 300)
    assert.deepEqual(image.pixel(5, 5), [12, 37, 22])
    assert.ok(image.pixels.some((value, index) => index % 3 === 0 && value > 160 && image.pixels[index + 1] < 70))
    return { dimensions: '1100×300', channels: 2, background: '#0c2516' }
  })
  await check('audio-spectrogram', async () => {
    const result = await run('audio-spectrogram', ['tone'], { scale: 'Logarithmic', resolution: 'Fine', noiseFloor: -75 })
    const image = rgbFrame(result.bytes)
    dimensions(image, 842, 368)
    const estimated = Number(result.text.match(/Strongest frequency (\S+) Hz/)?.[1])
    near(estimated, 440, 12, 'FFT dominant frequency')
    let dominant = -1, strongest = 0
    for (let y = 12; y < 328; y++) {
      const [r] = image.pixel(440, y)
      if (r > strongest) { dominant = y; strongest = r }
    }
    assert.ok(strongest > 120)
    near(dominant, 10 + 319 * (1 - Math.log(440 / 10) / Math.log(24000 / 10)), 4, 'Rendered frequency band')
    return { fft: 4096, estimatedHz: estimated, peakPixelRow: dominant }
  })
  await check('audio-trimmer', async () => {
    const audio = await wav('audio-trimmer', ['tone'], { start: .25, end: .75 })
    assert.equal(audio.frames, 24000)
    return waveSummary(audio, { peakHz: exactFrequency(audio, 440, .12, .42) })
  })
  await check('extract-audio', async () => {
    const audio = await wav('extract-audio', ['video'], { start: .25, end: .75 })
    assert.equal(audio.frames, 24000)
    return waveSummary(audio, { peakHz: exactFrequency(audio, 440, .12, .42) })
  })
  await check('audio-volume', async () => {
    const audio = await wav('audio-volume', ['tone'], { gain: 6 })
    near(peak(audio), .22 * 10 ** .3, .01, 'Adjusted peak')
    return waveSummary(audio, { peak: Number(peak(audio).toFixed(3)) })
  })
  await check('audio-fade', async () => {
    const audio = await wav('audio-fade', ['tone'], { fadeIn: .35, fadeOut: .35 })
    assert.ok(rms(audio, 0, .04) < .025 && rms(audio, 1.36, 1.4) < .025)
    assert.ok(rms(audio, .5, .8) > .14)
    return waveSummary(audio, { first40msRms: Number(rms(audio, 0, .04).toFixed(4)), middleRms: Number(rms(audio, .5, .8).toFixed(4)) })
  })
  await check('audio-speed', async () => {
    const audio = await wav('audio-speed', ['tone'], { speed: 2 })
    assert.equal(audio.frames, 33600)
    return waveSummary(audio, { peakHz: exactFrequency(audio, 880) })
  })
  await check('audio-tempo', async () => {
    const audio = await wav('audio-tempo', ['tone'], { speed: 2 })
    assert.equal(audio.frames, 33600)
    return waveSummary(audio, { peakHz: exactFrequency(audio, 440, .15, .55, 0, 15) })
  })
  await check('audio-pitch', async () => {
    const audio = await wav('audio-pitch', ['tone'], { semitones: 7 })
    assert.equal(audio.frames, 67200)
    return waveSummary(audio, { peakHz: exactFrequency(audio, 440 * 2 ** (7 / 12), .15, .55, 0, 24) })
  })
  await check('reverse-audio', async () => {
    const audio = await wav('reverse-audio', ['reverse'])
    assert.equal(audio.frames, 57600)
    return waveSummary(audio, { firstHz: exactFrequency(audio, 660), lastHz: exactFrequency(audio, 330, .89, 1.12) })
  })
  await check('normalize-audio', async () => {
    const audio = await wav('normalize-audio', ['tone'], { target: -6 })
    near(peak(audio), 10 ** (-6 / 20), .002, 'Normalized peak')
    return waveSummary(audio, { peakDbfs: Number((20 * Math.log10(peak(audio))).toFixed(2)) })
  })
  await check('remove-silence', async () => {
    const audio = await wav('remove-silence', ['silence'], { threshold: -45, minimum: .2 })
    near(audio.duration, .7, .025, 'Two retained sound regions')
    const cuts = rms(audio, .32, .38)
    assert.ok(cuts > .08, 'No extended silent gap at the join')
    const edges = await wav('remove-silence', ['silence'], { threshold: -45, minimum: .2, edgesOnly: true })
    near(edges.duration, 1.25, .025, 'Trimmed edges while retaining the internal pause')
    assert.ok(rms(edges, .5, .75) < .001)
    return waveSummary(audio, { outputDurationSeconds: Number(audio.duration.toFixed(3)), nearCutRms: Number(cuts.toFixed(4)), edgesOnlyDurationSeconds: Number(edges.duration.toFixed(3)) })
  })
  await check('stereo-to-mono', async () => {
    const audio = await wav('stereo-to-mono', ['stereo'], { mode: 'Right only' })
    assert.equal(audio.channels, 1)
    return waveSummary(audio, { selectedChannelHz: exactFrequency(audio, 660) })
  })
  await check('audio-converter', async () => {
    const audio = await wav('audio-converter', ['tone'], { depth: '24', sampleRate: 16000 })
    assert.equal(audio.rate, 16000)
    assert.equal(audio.stream.codec_name, 'pcm_s24le')
    return waveSummary(audio, { peakHz: exactFrequency(audio, 440), codec: audio.stream.codec_name })
  })
  await check('audio-joiner', async () => {
    const audio = await wav('audio-joiner', ['tone', 'reverse'], { gap: .15 })
    near(audio.duration, 2.75, .001, 'Joined duration')
    assert.ok(rms(audio, 1.42, 1.53) < .00001)
    return waveSummary(audio, { firstHz: exactFrequency(audio, 440), secondHz: exactFrequency(audio, 330, 1.6, 1.85), silentGapSeconds: .15 })
  })

  await check('tone-generator', async () => {
    const audio = await wav('tone-generator', [], { frequency: 523.25, seconds: .75, sampleRate: 16000 })
    assert.equal(audio.frames, 12000)
    return waveSummary(audio, { peakHz: exactFrequency(audio, 523.25) })
  })
  await check('noise-generator', async () => {
    const audio = await wav('noise-generator', [], { color: 'White', seconds: .8, sampleRate: 16000 })
    assert.equal(audio.frames, 12800)
    const wave = audio.samples[0]
    let adjacent = 0, squared = 0
    for (let i = 1; i < wave.length; i++) { adjacent += wave[i] * wave[i - 1]; squared += wave[i] ** 2 }
    assert.ok(rms(audio, .1, .7) > .22 && Math.abs(adjacent / squared) < .08)
    return waveSummary(audio, { lagOneCorrelation: Number((adjacent / squared).toFixed(4)) })
  })
  await check('metronome', async () => {
    const audio = await wav('metronome', [], { bpm: 120, beats: 4, seconds: 1.4, sampleRate: 16000 })
    for (const time of [0, .5, 1]) {
      assert.ok(rms(audio, time + .003, time + .04) > .12)
      assert.ok(rms(audio, time + .1, time + .25) < .001)
    }
    return waveSummary(audio, { clicksAtSeconds: [0, .5, 1] })
  })
  await check('frequency-sweep', async () => {
    const audio = await wav('frequency-sweep', [], { low: 200, high: 1200, seconds: 1, sampleRate: 16000 })
    const early = frequency(audio, .18, .22), late = frequency(audio, .78, .82)
    near(early, 400, 8, 'Early sweep frequency')
    near(late, 1000, 8, 'Late sweep frequency')
    return waveSummary(audio, { earlyHz: Math.round(early), lateHz: Math.round(late) })
  })
  await check('binaural-beats', async () => {
    const audio = await wav('binaural-beats', [], { frequency: 330, beat: 9, seconds: .75, sampleRate: 16000 })
    assert.equal(audio.channels, 2)
    return waveSummary(audio, { leftHz: exactFrequency(audio, 330), rightHz: exactFrequency(audio, 339, .15, .55, 1) })
  })
  await check('dtmf-generator', async () => {
    const audio = await wav('dtmf-generator', [], { digits: '12', seconds: 1, sampleRate: 16000 })
    assert.ok(band(audio, 697, .1, .3) > .2 && band(audio, 1209, .1, .3) > .2)
    assert.ok(band(audio, 697, .6, .8) > .2 && band(audio, 1336, .6, .8) > .2)
    assert.ok(band(audio, 1336, .1, .3) < .03)
    return waveSummary(audio, { frequenciesHz: [[697, 1209], [697, 1336]] })
  })

  let sourceGif
  for (const id of ['gif-maker']) await check(id, async () => {
    const made = await run(id, ['blue', 'red'], { delays: [270, 110], width: 32, loop: false })
    const { frames, gif } = animated(made.bytes)
    assert.equal(gif.lsd.width, 32)
    assert.equal(gif.lsd.height, 20)
    assert.deepEqual(frames.map(frame => frame.delay), [270, 110])
    assert.deepEqual(frames.map(frame => Array.from(frame.patch.slice(0, 4))), [[0, 0, 255, 255], [255, 0, 0, 255]])
    assert.ok(!made.bytes.includes('NETSCAPE2.0'))
    sourceGif = made.bytes
    return { frameDelaysMs: [270, 110], colors: ['blue', 'red'], loop: false }
  })
  await check('gif-frames', async () => {
    const extracted = await run('gif-frames', [{ name: 'fixture.gif', type: 'image/gif', bytes: sourceGif }])
    const files = unzipSync(extracted.bytes)
    assert.deepEqual(Object.keys(files), ['frame-1.png', 'frame-2.png'])
    verifyPrimaryColors(rgbFrame(files['frame-1.png']), 'blue', 5, 5)
    verifyPrimaryColors(rgbFrame(files['frame-2.png']), 'red', 5, 5)
    assert.match(extracted.text, /270 ms.*\n.*110 ms/)
    return { frames: 2, colors: ['blue', 'red'], durationsPreservedInReport: true }
  })
}

