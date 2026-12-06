export async function encodeAvif(surface, quality) {
  const { width, height } = surface
  const pixels = surface.getContext('2d').getImageData(0, 0, width, height).data.buffer
  const worker = new Worker(new URL('./avif-worker.js', import.meta.url), { type: 'module' })
  try {
    return await new Promise((resolve, reject) => {
      worker.onmessage = ({ data }) => data.error ? reject(new Error(data.error)) : resolve(new Blob([data.bytes], { type: 'image/avif' }))
      worker.onerror = event => reject(new Error(event.message || 'Could not start the local AVIF encoder.'))
      worker.postMessage({ pixels, width, height, quality: Math.round(Math.min(1, Math.max(0,quality)) * 100) }, [pixels])
    })
  } finally { worker.terminate() }
}

