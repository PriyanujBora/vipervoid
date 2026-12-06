import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { audioData, ffmpeg, frequency, near, videoData } from './media-fixture-inspection.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const server = await createServer({
  root,
  cacheDir: '.audit/vite-timeline-cache',
  optimizeDeps: { include: ['dompurify', 'fflate', 'gifenc', 'gifuct-js', 'marked', 'mediabunny', 'pdf-lib', 'pdfjs-dist'] },
  logLevel: 'error',
  server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
})

let browser
try {
  const buffer = ffmpeg([
    '-f', 'lavfi', '-i', 'color=c=red:s=96x64:r=12:d=1',
    '-f', 'lavfi', '-i', 'color=c=blue:s=96x64:r=12:d=1',
    '-f', 'lavfi', '-i', 'color=c=lime:s=96x64:r=12:d=1',
    '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000:duration=3',
    '-filter_complex', '[0:v][1:v][2:v]concat=n=3:v=1:a=0[v]',
    '-map', '[v]', '-map', '3:a', '-c:v', 'libvpx', '-deadline', 'realtime', '-cpu-used', '8',
    '-c:a', 'libopus', '-shortest', '-f', 'webm', 'pipe:1',
  ])
  await server.listen()
  const origin = 'http://127.0.0.1:' + server.httpServer.address().port
  const executablePath = process.env.BROWSER_EXECUTABLE || process.env.CHROMIUM_PATH
  browser = await chromium.launch(executablePath ? { executablePath, headless: true } : { channel: process.env.BROWSER_CHANNEL || 'chrome', headless: true })
  const context = await browser.newContext({ viewport: { width: 1280, height: 950 }, serviceWorkers: 'block' })
  const external = [], errors = []
  await context.route('**/*', route => {
    const url = new URL(route.request().url())
    if (url.origin === origin || ['blob:', 'data:'].includes(url.protocol)) return route.continue()
    external.push(url.href)
    return route.abort()
  })
  const page = await context.newPage()
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(origin + '/?tool=video-trim')
  await page.locator('body > input[type=file]').setInputFiles({ name: 'three-segments.webm', mimeType: 'video/webm', buffer })
  const timeline = page.getByRole('region', { name: 'Trim timeline' })
  const start = timeline.getByRole('slider', { name: 'Timeline start' })
  const end = timeline.getByRole('slider', { name: 'Timeline end' })
  await timeline.waitFor()
  await page.waitForFunction(() => document.querySelector('.video-timeline-start[aria-valuemax]:not([disabled])'))
  await timeline.locator('.video-timeline-frames img').nth(7).waitFor()
  const markers = await timeline.locator('.video-timeline-frames img').evaluateAll(async images => {
    await Promise.all(images.map(image => image.decode()))
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 2
    const ctx = canvas.getContext('2d')
    return [0, 3, 7].map(index => {
      ctx.drawImage(images[index], 0, 0, 2, 2)
      const color = Array.from(ctx.getImageData(0, 0, 1, 1).data).slice(0, 3)
      return color.indexOf(Math.max(...color))
    })
  })
  assert.deepEqual(markers, [0, 2, 1], 'Thumbnail RGB markers should progress from red to blue to green.')

  const startField = page.getByLabel('Start time (seconds)', { exact: true })
  const endField = page.getByLabel('End time (0 = end of file)', { exact: true })
  await start.focus()
  for (let i = 0; i < 12; i++) await start.press('Shift+ArrowRight')
  near(Number(await startField.inputValue()), 1.2, .01, 'Keyboard start handle updates the numeric input')
  const player = page.getByLabel('Source video preview')
  const duration = await player.evaluate(video => video.duration)

  await end.scrollIntoViewIfNeeded()
  const handle = await end.boundingBox(), deck = await timeline.locator('.video-timeline-deck').boundingBox()
  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2)
  await page.mouse.down()
  await page.mouse.move(deck.x + deck.width * 1.8 / duration, handle.y + handle.height / 2)
  await page.mouse.up()
  near(Number(await endField.inputValue()), 1.8, .02, 'Dragged end handle updates the numeric input')
  await endField.fill('1.85')
  assert.equal(await end.getAttribute('aria-valuenow'), '1.85')
  await endField.fill('1.80')
  assert.equal(await end.getAttribute('aria-valuenow'), '1.80')

  await timeline.locator('.video-timeline-deck').click({ position: { x: deck.width * 1.5 / duration, y: deck.height / 2 } })
  near(await player.evaluate(video => video.currentTime), 1.5, .04, 'Clicking the thumbnail strip seeks the source player')
  await page.getByRole('button', { name: 'Play selection', exact: true }).click()
  await page.waitForFunction(() => {
    const video = document.querySelector('video[aria-label="Source video preview"]')
    return video.paused && video.currentTime >= 1.78 && video.currentTime <= 1.82
  })

  await page.getByRole('button', { name: 'Export video', exact: true }).click()
  const download = page.getByRole('link', { name: 'Download' })
  await download.waitFor()
  const clip = Buffer.from(await page.evaluate(async url => Array.from(new Uint8Array(await (await fetch(url)).arrayBuffer())), await download.getAttribute('href')))
  const decoded = videoData(clip)
  near(decoded.duration, .6, .12, 'Independently demuxed trim duration')
  assert.equal(decoded.video.width, 96)
  assert.equal(decoded.video.height, 64)
  assert.ok(decoded.audio)
  const raw = ffmpeg(['-i', 'pipe:0', '-map', '0:v:0', '-threads', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', 'pipe:1'], clip)
  const stride = 96 * 64 * 3, offset = (32 * 96 + 48) * 3
  assert.ok(raw.length >= stride * 5)
  for (let pos = offset; pos < raw.length; pos += stride) assert.ok(raw[pos + 2] > 180 && raw[pos] < 70 && raw[pos + 1] < 70, 'Every exported video frame must come from the blue middle segment.')
  near(frequency(audioData(clip), .1, .4), 440, 10, 'The trimmed clip retains its soundtrack')
  assert.deepEqual(errors, [])
  assert.deepEqual(external, [])
  console.log('Verified eight local thumbnails, keyboard and drag range editing, playhead seeking, range playback and a decoded blue-only 0.60 s export with audio.')
} finally {
  await browser?.close()
  await server.close()
}

