import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright-core'
import { PDFDocument, rgb } from 'pdf-lib'
import { parseGIF, decompressFrames } from 'gifuct-js'
import { createServer } from 'vite'

const executablePath = [
  process.env.CHROMIUM_PATH,
  chromium.executablePath(),
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/chromium',
  '/usr/bin/google-chrome',
].filter(Boolean).find(existsSync)
assert.ok(executablePath, 'Install Chromium or set CHROMIUM_PATH.')
const server = await createServer({
  optimizeDeps: { include: ['dompurify', 'fflate', 'gifenc', 'gifuct-js', 'marked', 'mediabunny', 'pdf-lib', 'pdfjs-dist'] },
  server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
})
await server.listen()
const base = 'http://127.0.0.1:' + server.httpServer.address().port
let browser
try {
  browser = await chromium.launch({ executablePath, headless: true })
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(base + '/?tool=gif-maker')
  const images = await page.evaluate(async () => {
    const surface = document.createElement('canvas')
    surface.width = 24
    surface.height = 16
    const ctx = surface.getContext('2d'), frames = []
    for (const color of ['#ff0000', '#0000ff']) {
      ctx.fillStyle = color
      ctx.fillRect(0, 0, 24, 16)
      const blob = await new Promise(resolve => surface.toBlob(resolve, 'image/png'))
      frames.push(Array.from(new Uint8Array(await blob.arrayBuffer())))
    }
    return frames
  })
  const picker = page.locator('#custom-editor input[type=file]')
  await picker.setInputFiles(images.map((data, index) => ({ name: index ? 'blue.png' : 'red.png', mimeType: 'image/png', buffer: Buffer.from(data) })))
  await page.getByLabel('Frame 1 duration (ms)', { exact: true }).fill('110')
  await page.getByLabel('Frame 2 duration (ms)', { exact: true }).fill('270')
  await page.getByRole('button', { name: 'Move frame 2 up' }).click()
  assert.equal(await page.getByLabel('Frame 1 duration (ms)', { exact: true }).inputValue(), '270')
  await page.getByLabel('Loop forever').uncheck()
  await page.getByRole('button', { name: 'Make GIF', exact: true }).click()
  const download = page.getByRole('link', { name: 'Download' })
  await download.waitFor()
  const getDownload = async () => page.evaluate(async link => Array.from(new Uint8Array(await (await fetch(link)).arrayBuffer())), await download.getAttribute('href'))
  const gifBytes = Uint8Array.from(await getDownload())
  const gif = parseGIF(gifBytes.buffer), decoded = decompressFrames(gif, true)
  assert.equal(gif.lsd.width, 24)
  assert.deepEqual(decoded.map(frame => frame.delay), [270, 110])
  assert.deepEqual(decoded.map(frame => Array.from(frame.patch.slice(0, 4))), [[0, 0, 255, 255], [255, 0, 0, 255]])
  assert.equal(Buffer.from(gifBytes).includes('NETSCAPE2.0'), false)

  const sampleRate = 48000, audio = new ArrayBuffer(44 + sampleRate * 2), wav = new DataView(audio)
  for (const [index, letter] of Array.from('RIFF').entries()) wav.setUint8(index, letter.charCodeAt(0))
  for (const [index, letter] of Array.from('WAVEfmt ').entries()) wav.setUint8(8 + index, letter.charCodeAt(0))
  for (const [index, letter] of Array.from('data').entries()) wav.setUint8(36 + index, letter.charCodeAt(0))
  wav.setUint32(4, audio.byteLength - 8, true)
  wav.setUint32(16, 16, true)
  wav.setUint16(20, 1, true)
  wav.setUint16(22, 1, true)
  wav.setUint32(24, sampleRate, true)
  wav.setUint32(28, sampleRate * 2, true)
  wav.setUint16(32, 2, true)
  wav.setUint16(34, 16, true)
  wav.setUint32(40, sampleRate * 2, true)
  for (let sample = 0; sample < sampleRate; sample++) wav.setInt16(44 + sample * 2, Math.round(3276.7 * Math.sin(2 * Math.PI * 1000 * sample / sampleRate)), true)
  const scan = await page.evaluate(async bytes => {
    const { tools } = await import('/src/filetools/index.js')
    const processor = tools.find(tool => tool.id === 'audio-spectrogram')
    const fixture = new File([Uint8Array.from(bytes)], 'tone.wav', { type: 'audio/wav' })
    async function inspect(scale, resolution, noiseFloor) {
      const result = await processor.run({ files: [fixture], values: { scale, resolution, noiseFloor } })
      const image = await createImageBitmap(result.blob)
      const surface = document.createElement('canvas')
      surface.width = image.width
      surface.height = image.height
      const ctx = surface.getContext('2d')
      ctx.drawImage(image, 0, 0)
      const data = ctx.getImageData(448, 10, 1, 320).data
      let found = 0, peak = 0
      for (let row = 0; row < 320; row++) if (data[row * 4] > peak) {
        peak = data[row * 4]
        found = row
      }
      return { text: result.text, row: found, peak }
    }
    return await Promise.all([inspect('Linear', 'Fine', -90), inspect('Logarithmic', 'Fine', -90), inspect('Linear', 'Fast', -10)])
  }, Array.from(new Uint8Array(audio)))
  assert.match(scan[0].text, /4096-point FFT/)
  const peak = Number(scan[0].text.match(/Strongest frequency (\S+) Hz/)[1])
  assert.ok(Math.abs(peak - 1000) < 12)
  assert.ok(Math.abs(scan[0].row - 306) < 3 && Math.abs(scan[1].row - 130) < 3, JSON.stringify(scan))
  assert.match(scan[2].text, /256-point FFT.*Noise floor -10/)
  assert.equal(scan[2].peak, 13)

  const PDFs = []
  for (const changed of [false, true]) {
    const pdf = await PDFDocument.create()
    const first = pdf.addPage([600, 1000])
    if (changed) first.drawRectangle({ x: 0, y: 0, width: 300, height: 500, color: rgb(0, 0, 0) })
    pdf.addPage([600, 1000])
    if (changed) pdf.addPage([600, 1000])
    PDFs.push(Buffer.from(await pdf.save()))
  }
  await page.goto(base + '/?tool=pdf-compare')
  await page.locator('body > input[type=file]').setInputFiles(PDFs.map((buffer, index) => ({ name: index ? 'updated.pdf' : 'original.pdf', mimeType: 'application/pdf', buffer })))
  await page.getByText(/Page 1 · 25\.\d+% changed/).waitFor()
  const left = page.getByLabel('First PDF page', { exact: true }), right = page.getByLabel('Second PDF page', { exact: true })
  await left.evaluate(node => { node.scrollTop = 100; node.dispatchEvent(new Event('scroll')) })
  assert.ok(await right.evaluate(node => node.scrollTop) > 70)
  await page.getByLabel('Comparison view').selectOption('Blink')
  await page.getByLabel('First PDF blink frame').waitFor()
  await page.getByLabel('Second PDF blink frame').waitFor()
  await page.getByRole('button', { name: 'Pause blink' }).click()
  await page.getByRole('button', { name: 'Resume blink' }).waitFor()
  await page.getByRole('button', { name: 'Score all pages' }).click()
  await page.getByRole('button', { name: /Page 2 · 0\.00% changed/ }).waitFor()
  await page.getByRole('button', { name: /Page 3 · 100\.00% changed/ }).waitFor()
  await page.getByLabel('Comparison view').selectOption('Difference')
  await page.getByRole('button', { name: 'Download comparison PNG' }).click()
  await download.waitFor()
  const differenceImage = await page.evaluate(async bytes => {
    const bitmap = await createImageBitmap(new Blob([Uint8Array.from(bytes)], { type: 'image/png' }))
    const canvas = document.createElement('canvas')
    canvas.width = bitmap.width
    canvas.height = bitmap.height
    const ctx = canvas.getContext('2d')
    ctx.drawImage(bitmap, 0, 0)
    return {
      changed: Array.from(ctx.getImageData(100, 900, 1, 1).data),
      unchanged: Array.from(ctx.getImageData(600, 100, 1, 1).data),
    }
  }, await getDownload())
  assert.deepEqual(differenceImage.changed, [230, 37, 52, 255])
  assert.deepEqual(differenceImage.unchanged, [255, 255, 255, 255])
  assert.deepEqual(errors, [])
  console.log('Verified GIF frame order and delay, FFT scale and floor, and PDF synchronization, blink, scores and difference pixels.')
} finally {
  await browser?.close()
  await server.close()
}

