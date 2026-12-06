import createEncoder from '@jsquash/avif/codec/enc/avif_enc.js'
import wasmUrl from '@jsquash/avif/codec/enc/avif_enc.wasm?url'
import { defaultOptions } from '@jsquash/avif/meta.js'

self.onmessage = async ({ data: { pixels, width, height, quality } }) => {
  try {
    const codec = await createEncoder({ locateFile: () => wasmUrl })
    const options = { ...defaultOptions, quality, qualityAlpha: 100, speed: 8 }
    if (quality === 100) Object.assign(options, { lossless: true, subsample: 3 })
    const encoded = codec.encode(new Uint8Array(pixels), width, height, options)
    if (!encoded?.length) throw new Error('AVIF encoding did not produce an image.')
    const bytes = encoded.slice()
    self.postMessage({ bytes }, [bytes.buffer])
  } catch (error) {
    self.postMessage({ error: error.message || 'The local AVIF encoder could not finish.' })
  }
}

