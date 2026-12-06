import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { audioData, frequency, makeVideo, near, pcmWav, rgbFrame, tone, videoData } from './media-fixture-inspection.mjs'
import { verifyMediaEngines } from './media-output-assertions.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const output = new URL('../.audit/media-output-smoke.json', import.meta.url)
const catalog = JSON.parse(await readFile(new URL('../docs/catalog.json', import.meta.url), 'utf8'))
const media = catalog.filter(item => item.categories.includes('media'))
const checks = [], external = [], errors = []
let fatal

const server = await createServer({
  root,
  cacheDir: '.audit/vite-media-output-cache',
  optimizeDeps: { include: ['dompurify', 'fflate', 'gifenc', 'gifuct-js', 'marked', 'mediabunny', 'pdf-lib', 'pdfjs-dist'] },
  logLevel: 'error',
  server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
})
let browser
try {
  await server.listen()
  const origin = 'http://127.0.0.1:' + server.httpServer.address().port
  const executablePath = process.env.BROWSER_EXECUTABLE || process.env.CHROMIUM_PATH
  browser = await chromium.launch({
    ...(executablePath ? { executablePath } : { channel: process.env.BROWSER_CHANNEL || 'chrome' }),
    headless: true,
    args: ['--autoplay-policy=no-user-gesture-required'],
  })
  const context = await browser.newContext({ locale: 'en-US', timezoneId: 'UTC', serviceWorkers: 'block' })
  await context.route('**/*', route => {
    const url = new URL(route.request().url())
    if (url.origin === origin || url.protocol === 'blob:' || url.protocol === 'data:') return route.continue()
    external.push(url.href)
    return route.abort()
  })
  const page = await context.newPage()
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(origin)

  const video = makeVideo()
  const audio = pcmWav(1.4, time => tone(time, 440))
  const reverse = pcmWav(1.2, time => tone(time, time < .4 ? 330 : 660))
  const silent = pcmWav(1.5, time => (time >= .12 && time < .47 || time >= 1.02 && time < 1.37) ? tone(time, 440) : 0)
  const stereo = pcmWav(1.1, (time, channel) => tone(time, channel ? 660 : 440), { channels: 2 })
  const items = Object.entries({ video, tone: audio, reverse, silence: silent, stereo }).map(([key, bytes]) => ({
    key,
    type: key === 'video' ? 'video/webm' : 'audio/wav',
    base64: bytes.toString('base64'),
  }))
  await page.evaluate(async items => {
    const store = new Map()
    for (const { key, base64, type } of items) {
      const bytes = Uint8Array.from(atob(base64), character => character.charCodeAt(0))
      store.set(key, new File([bytes], key + (type === 'video/webm' ? '.webm' : '.wav'), { type }))
    }
    for (const [name, color] of [['blue', '#0000ff'], ['red', '#ff0000']]) {
      const canvas = document.createElement('canvas')
      canvas.width = 32
      canvas.height = 20
      const paint = canvas.getContext('2d')
      paint.fillStyle = color
      paint.fillRect(0, 0, 32, 20)
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'))
      store.set(name, new File([blob], name + '.png', { type: 'image/png' }))
    }
    window.__mediaFixtures = store
  }, items)

  async function run(id, input = [], values = {}) {
    const sources = input.map(entry => typeof entry === 'string' ? entry : { ...entry, base64: Buffer.from(entry.bytes).toString('base64'), bytes: undefined })
    const result = await page.evaluate(async ({ id, sources, values }) => {
      const { tools } = await import('/src/registry.js')
      const tool = tools.find(row => row.id === id)
      if (!tool) throw new Error('Tool is missing from the runtime registry: ' + id)
      const files = sources.map(entry => typeof entry === 'string' ? window.__mediaFixtures.get(entry) : new File([Uint8Array.from(atob(entry.base64), char => char.charCodeAt(0))], entry.name, { type: entry.type }))
      const result = await tool.run({ files, values })
      const blob = result?.blob
      if (!(blob instanceof Blob) || !blob.size) throw new Error(id + ' did not produce a binary output.')
      const array = new Uint8Array(await blob.arrayBuffer())
      let value = ''
      for (let at = 0; at < array.length; at += 15000) value += String.fromCharCode(...array.subarray(at, at + 15000))
      return { text: result.text, filename: result.filename, type: blob.type, data: btoa(value) }
    }, { id, sources, values })
    return { ...result, bytes: Buffer.from(result.data, 'base64') }
  }

  async function check(id, verify) {
    try {
      const details = await verify()
      checks.push({ id, status: 'passed', ...details })
      console.log('PASS ' + id)
    } catch (error) {
      checks.push({ id, status: 'failed', error: error.message })
      console.log('FAIL ' + id + ': ' + error.message)
    }
  }

  await verifyMediaEngines(run, check, video)
  async function openCapture(id) {
    await page.goto(origin + '/?tool=' + id)
    await page.evaluate(async () => {
      if (!/\[native code\]/.test(Function.prototype.toString.call(MediaRecorder))) throw new Error('MediaRecorder must be native for this fixture.')
      const { installSyntheticCapture } = await import('/scripts/media-capture-fixtures.js')
      installSyntheticCapture()
    })
  }
  async function downloadBytes() {
    const link = page.getByRole('link', { name: 'Download', exact: false })
    await link.waitFor({ timeout: 12000 })
    const href = await link.getAttribute('href')
    const result = await page.evaluate(async href => {
      const bytes = new Uint8Array(await (await fetch(href)).arrayBuffer())
      let binary = ''
      for (let at = 0; at < bytes.length; at += 15000) binary += String.fromCharCode(...bytes.subarray(at, at + 15000))
      return btoa(binary)
    }, href)
    return Buffer.from(result, 'base64')
  }

  for (const [id, preview, originLabel] of [
    ['screen-recorder', 'Share screen preview', 'display'],
    ['webcam-recorder', 'Start camera preview', 'user'],
    ['voice-recorder', 'Start microphone preview', 'user'],
  ]) {
    await check(id, async () => {
      await openCapture(id)
      const isVoice = id === 'voice-recorder'
      await page.getByRole('button', { name: preview }).click()
      await page.getByText('Live preview', { exact: true }).waitFor({ timeout: 12000 })
      if (isVoice) {
        await page.getByLabel('Microphone level').waitFor()
      } else {
        const view = page.getByLabel('Live camera or screen preview')
        await view.waitFor()
        await page.waitForFunction(() => document.querySelector('video[aria-label="Live camera or screen preview"]')?.videoWidth === 160)
      }
      await page.getByRole('button', { name: 'Record', exact: true }).click()
      await page.waitForTimeout(520)
      await page.getByRole('button', { name: 'Pause', exact: true }).click()
      await page.getByText('Paused', { exact: true }).waitFor()
      await page.waitForTimeout(220)
      await page.getByRole('button', { name: 'Resume', exact: true }).click()
      await page.waitForTimeout(560)
      await page.getByRole('button', { name: 'Stop recording' }).click()
      const download = await downloadBytes()
      const decoded = audioData(download)
      assert.ok(decoded.duration >= .7 && decoded.duration <= 1.7, 'Recording duration is outside the expected active recording window')
      near(frequency(decoded, .25, .55), 440, 10, 'Recorded oscillator frequency')
      const events = await page.evaluate(() => window.__captureFixture.events)
      assert.deepEqual(events.sort(), (isVoice ? [originLabel, 'stop:audio'] : [originLabel, 'stop:audio', 'stop:video']).sort())
      let details = { audioCodec: decoded.stream.codec_name, audioHz: 440, durationSeconds: Number(decoded.duration.toFixed(3)), sourceReleased: true }
      if (!isVoice) {
        const image = videoData(download)
        assert.equal(image.video.width, 160)
        assert.equal(image.video.height, 120)
        assert.ok(image.frames >= 12)
        const [r, g, b] = image.image.pixel(144, 12)
        assert.ok(b > 150 && r < 90 && g < 125, 'Recorded frame does not contain the blue synthetic marker')
        details = { ...details, videoFrames: image.frames, videoCodec: image.video.codec_name, dimensions: '160×120' }
      }
      return details
    })
  }
  await check('webcam-photo', async () => {
    await openCapture('webcam-photo')
    const field = page.getByLabel('Countdown (seconds)')
    await field.fill('0')
    await page.getByRole('button', { name: 'Run tool', exact: true }).click()
    const result = rgbFrame(await downloadBytes())
    assert.equal(result.width, 160)
    assert.equal(result.height, 120)
    const [r, g, b] = result.pixel(144, 12)
    assert.ok(b > 150 && r < 90 && g < 125)
    assert.deepEqual(await page.evaluate(() => window.__captureFixture.events), ['user', 'stop:video'])
    return { dimensions: '160×120', fixtureMarker: 'blue', sourceReleased: true }
  })
} catch (error) {
  fatal = error.stack || error.message
  console.error(fatal)
} finally {
  await browser?.close()
  await server.close()
  const executed = new Set(checks.map(check => check.id))
  const missing = media.filter(item => !executed.has(item.id)).map(item => item.id)
  const failed = checks.filter(check => check.status === 'failed')
  const report = { checks, catalogRoutes: media.length, passed: checks.length - failed.length, failed: failed.length, missing, external, errors, ...(fatal ? { fatal } : {}) }
  await mkdir(new URL('../.audit/', import.meta.url), { recursive: true })
  await writeFile(output, JSON.stringify(report, null, 2) + '\n')
  console.log(`Media outcomes: ${report.passed}/${media.length} passed, ${failed.length} failed, ${missing.length} missing.`)
  if (fatal || missing.length || failed.length || external.length || errors.length || executed.size !== media.length) process.exitCode = 1
}

