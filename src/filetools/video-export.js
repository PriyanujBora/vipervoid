import { stretch } from './audio-stretch.js'
import { checkedCrop } from './crop-geometry.js'

function interval(length, values) {
  const start = Number(values.start || 0), end = Number(values.end) || length
  if (start < 0 || end <= start || end > length + .02) throw new Error(`Choose an increasing time range within ${length.toFixed(2)} seconds.`)
  return { start, end: Math.min(end, length) }
}

async function pickContainer(lib, value, width, height, audio) {
  const candidates = value === 'MP4' ? ['MP4'] : value === 'WebM' ? ['WebM'] : ['WebM', 'MP4']
  for (const option of candidates) {
    const mp4 = option === 'MP4', videoCodec = mp4 ? 'avc' : 'vp8', audioCodec = mp4 ? 'aac' : 'opus'
    const videoOk = await lib.canEncodeVideo(videoCodec, { width, height })
    const audioOk = !audio || await lib.canEncodeAudio(audioCodec, { numberOfChannels: 2, sampleRate: 48000 })
    if (videoOk && audioOk) return {
      format: mp4 ? new lib.Mp4OutputFormat({ fastStart: 'in-memory' }) : new lib.WebMOutputFormat(),
      videoCodec,
      audioCodec,
      extension: mp4 ? 'mp4' : 'webm',
      mime: mp4 ? 'video/mp4' : 'video/webm',
    }
  }
  throw new Error(`This browser has no encoder for ${value === 'Browser default' ? 'the supported video containers' : value} with the selected tracks.`)
}

function cropRegion(width, height, value, horizontal, vertical) {
  if (!value || value === 'Original') return undefined
  const [w, h] = value.split(':').map(Number)
  if (!w || !h) throw new Error('Choose a valid video aspect ratio.')
  const cropWidth = Math.round(Math.min(width, height * w / h))
  const cropHeight = Math.round(Math.min(height, width * h / w))
  return { left: Math.round((width - cropWidth) * horizontal / 100), top: Math.round((height - cropHeight) * vertical / 100), width: cropWidth, height: cropHeight }
}

async function stretchAudio(lib, track, first, duration, amount) {
  const source = new lib.AudioBufferSink(track), bufferParts = []
  let length = 0, sampleRate, numberOfChannels
  for await (const part of source.buffers(first, first + duration)) {
    const audio = part.buffer
    sampleRate ||= audio.sampleRate
    numberOfChannels ||= audio.numberOfChannels
    if (audio.sampleRate !== sampleRate || audio.numberOfChannels !== numberOfChannels) throw new Error('The audio changes layout during the video.')
    if (Math.ceil(duration * sampleRate * numberOfChannels) > 45_000_000) throw new Error('Trim the video first to retime this large audio track.')
    bufferParts.push(part)
    length = Math.max(length, Math.round((part.timestamp - first) * sampleRate) + audio.length)
  }
  if (!bufferParts.length || length < 1) throw new Error('The audio track did not contain samples in the selected time range.')
  const original = Array.from({ length: numberOfChannels }, () => new Float32Array(Math.min(length, Math.ceil(duration * sampleRate))))
  for (const { buffer, timestamp } of bufferParts) {
    const start = Math.round((timestamp - first) * sampleRate), offset = Math.max(0, start)
    if (offset >= original[0].length) continue
    const trim = Math.max(0, -start)
    for (const [index, channel] of original.entries()) {
      channel.set(buffer.getChannelData(index).subarray(trim, trim + channel.length - offset), offset)
    }
  }
  const slowed = stretch(original, 1 / amount, sampleRate)
  const audio = new AudioBuffer({ length: slowed[0].length, numberOfChannels, sampleRate })
  slowed.forEach((channel, index) => audio.copyToChannel(channel, index))
  if (sampleRate === 48000 && numberOfChannels <= 2) return audio
  const mixer = new OfflineAudioContext(Math.min(2, numberOfChannels), Math.ceil(audio.duration * 48000), 48000)
  const sourceNode = mixer.createBufferSource()
  sourceNode.buffer = audio
  sourceNode.connect(mixer.destination)
  sourceNode.start()
  return mixer.startRendering()
}

async function exportSpeed(lib, track, audio, output, format, options) {
  const { speed, bitrate, trim, transform, frameRate } = options
  const videoSource = new lib.VideoSampleSource({ codec: format.videoCodec, bitrate, hardwareAcceleration: 'prefer-software' })
  const rotation = await track.getRotation()
  const transformVideo = Boolean(rotation || transform.width || transform.rotate || transform.flip || transform.crop)
  output.addVideoTrack(videoSource)
  let audioSource, soundtrack
  if (audio) {
    soundtrack = await stretchAudio(lib, audio, trim.start, trim.end - trim.start, speed)
    audioSource = new lib.AudioBufferSource({ codec: format.audioCodec, bitrate: 128_000 })
    output.addAudioTrack(audioSource)
  }
  await output.start()
  const encodeVideo = async () => {
    const source = new lib.VideoSampleSink(track)
    const count = frameRate ? Math.ceil((trim.end - trim.start) * frameRate / speed) : 0
    function* timestamps() {
      for (let i = 0; i < count; i++) yield trim.start + i * speed / frameRate
    }
    const samples = frameRate ? source.samplesAtTimestamps(timestamps()) : source.samples(trim.start, trim.end)
    let frame = 0
    for await (const sample of samples) {
      const index = frame++
      if (!sample) continue
      let adjusted = sample
      try {
        if (transformVideo) adjusted = await sample.transform(transform)
        const end = (trim.end - trim.start) / speed
        const at = frameRate ? index / frameRate : Math.max(0, sample.timestamp - trim.start) / speed
        const duration = frameRate ? 1 / frameRate : sample.duration / speed
        adjusted.setTimestamp(at)
        adjusted.setDuration(Math.max(0, Math.min(end - at, duration)))
        await videoSource.add(adjusted)
      } finally {
        if (adjusted !== sample) adjusted.close()
        sample.close()
      }
    }
    videoSource.close()
  }
  const encodeAudio = async () => {
    if (!audioSource) return
    await audioSource.add(soundtrack)
    audioSource.close()
  }
  await Promise.all([encodeVideo(), encodeAudio()])
  await output.finalize()
}

export async function exportVideo(file, values) {
  if (!globalThis.VideoEncoder || !globalThis.VideoDecoder) throw new Error('This video converter requires a browser with WebCodecs video support.')
  const lib = await import('mediabunny')
  const input = new lib.Input({ source: new lib.BlobSource(file), formats: lib.ALL_FORMATS })
  let output
  try {
    const video = await input.getPrimaryVideoTrack()
    if (!video) throw new Error('The file has no video track.')
    const audio = values.mute ? null : await input.getPrimaryAudioTrack()
    const timing = await input.computeDuration()
    const trim = interval(timing, values)
    const rotation = Number(values.angle || 0)
    const source = await Promise.all([video.getDisplayWidth(), video.getDisplayHeight()])
    const [originalWidth, originalHeight] = rotation % 180 ? source.reverse() : source
    const crop = values.crop ? checkedCrop({ width: originalWidth, height: originalHeight }, values.crop)
      : cropRegion(originalWidth, originalHeight, values.ratio, Number(values.positionX ?? 50), Number(values.positionY ?? 50))
    const sampleWidth = crop?.width || originalWidth, sampleHeight = crop?.height || originalHeight
    const width = Number(values.width || sampleWidth), height = Math.round(width * sampleHeight / sampleWidth)
    if (!(width >= 1 && height >= 1 && width * height <= 20_000_000)) throw new Error('Choose a smaller output resolution.')
    const format = await pickContainer(lib, values.container, width, height, Boolean(audio))
    const target = new lib.BufferTarget()
    output = new lib.Output({ format: format.format, target })
    const bitrate = Number(values.bitrate || 1800) * 1000
    if ((trim.end - trim.start) * (bitrate + 192_000) / 8 > 512 * 1024 ** 2) throw new Error('Trim the clip or use a lower bitrate for an output under 512 MiB.')
    const speed = Number(values.speed || 1)
    const frameRate = Number(values.frameRate) || undefined
    const flip = values.flip === 'Horizontal' || values.flip === 'Vertical'
    const rotate = (rotation + (['Vertical', 'Both'].includes(values.flip) ? 180 : 0)) % 360
    const transform = { ...(values.width ? { width } : {}), ...(crop ? { crop } : {}), ...(rotate ? { rotate } : {}), ...(flip ? { flip: true } : {}), alpha: 'discard' }
    if (speed !== 1) {
      await exportSpeed(lib, video, audio, output, format, { speed, bitrate, trim, transform, frameRate })
    } else {
      const conversion = await lib.Conversion.init({
        input,
        output,
        trim,
        tracks: 'primary',
        video: {
          codec: format.videoCodec,
          bitrate,
          forceTranscode: Boolean(values.width || crop || rotate || flip || values.bitrate),
          ...transform,
          ...(frameRate ? { frameRate } : {}),
          allowTransformationMetadata: false,
          hardwareAcceleration: 'prefer-software',
        },
        audio: audio ? { codec: format.audioCodec, bitrate: 128_000, sampleRate: 48000, numberOfChannels: Math.min(2, await audio.getNumberOfChannels()) } : { discard: true },
        tags: {},
        showWarnings: false,
      })
      if (!conversion.isValid || conversion.discardedTracks.some(track => track.track === video || track.track === audio)) {
        throw new Error('This browser cannot decode or encode one of the selected video tracks.')
      }
      await conversion.execute()
    }
    if (!target.buffer?.byteLength) throw new Error('The encoder produced no video frames.')
    return { blob: new Blob([target.buffer], { type: format.mime }), filename: `video.${format.extension}` }
  } catch (error) {
    if (output?.state === 'started') await output.cancel().catch(() => {})
    throw error
  } finally {
    input.dispose()
  }
}

