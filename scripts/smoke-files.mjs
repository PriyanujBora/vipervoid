import { chromium } from 'playwright-core'
import { recordOutcomes } from './outcome-evidence.mjs'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { PDFDocument } from 'pdf-lib'
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'

const browserPath = [
  process.env.CHROMIUM_PATH,
  chromium.executablePath(),
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/chromium',
  '/usr/bin/google-chrome',
].filter(Boolean).find(existsSync)
assert.ok(browserPath, 'Install Chromium or set CHROMIUM_PATH to the browser executable.')
const server = await createServer({
  optimizeDeps: { include: ['dompurify', 'exifr', 'fflate', 'gifenc', 'gifuct-js', 'marked', 'mediabunny', 'pdf-lib', 'pdfjs-dist'] },
  server: { host: '127.0.0.1', port: 4192, strictPort: true, hmr: false, watch: null },
})
await server.listen()
let browser
try {
  browser = await chromium.launch({ executablePath: browserPath, headless: true })
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('http://127.0.0.1:4192/')
  const videoFixture = execFileSync(process.env.FFMPEG_PATH || 'ffmpeg', ['-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc2=size=64x48:rate=10:duration=1.2', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=1.2', '-c:v', 'libvpx', '-c:a', 'libopus', '-f', 'webm', 'pipe:1'])
  const results = await page.evaluate(async videoInput => {
    const [{ tools }, { unzipSync }] = await Promise.all([import('/src/filetools/index.js'), import('/node_modules/fflate/esm/browser.js')])
    const run = (id, input) => tools.find(tool => tool.id === id).run(input)
    const blobBytes = async blob => new Uint8Array(await blob.arrayBuffer())
    const file = (name, blob) => new File([blob], name, { type: blob.type })
    const expect = (predicate, reason) => { if (!predicate) throw new Error(reason) }
    const source = document.createElement('canvas')
    source.width = 50
    source.height = 30
    source.getContext('2d').fillStyle = '#e05968'
    source.getContext('2d').fillRect(0, 0, 50, 30)
    const photo = file('input.png', await new Promise(resolve => source.toBlob(resolve, 'image/png')))
    const resize = await run('image-resize', { files: [photo], values: { width: 25 } })
    const outputBitmap = await createImageBitmap(resize.blob)
    expect(outputBitmap.width === 25 && outputBitmap.height === 15, 'Aspect-preserving resize failed')
    const skewed = document.createElement('canvas')
    skewed.width = 120
    skewed.height = 100
    const skewPaint = skewed.getContext('2d')
    skewPaint.fillStyle = '#dd22aa'
    skewPaint.fillRect(0, 0, 120, 100)
    const perspective = [[.2, .15], [.8, .2], [.9, .9], [.1, .8]]
    skewPaint.beginPath()
    perspective.forEach(([x, y], i) => skewPaint[i ? 'lineTo' : 'moveTo'](x * 120, y * 100))
    skewPaint.closePath()
    skewPaint.fillStyle = '#22aa55'
    skewPaint.fill()
    const skewPhoto = file('skew.png', await new Promise(resolve => skewed.toBlob(resolve, 'image/png')))
    for (const id of ['photo-editor', 'screenshot-studio']) {
      const result = await run(id, { files: [skewPhoto], values: { perspective, padding: 0, shadow: 0, corner: 0, chrome: 'plain', backdrop: 'Transparent' } })
      const frame = await createImageBitmap(result.blob)
      expect(frame.width === 84 && frame.height === 69, id + ' perspective output has the wrong dimensions')
      const view = document.createElement('canvas').getContext('2d')
      view.drawImage(frame, 0, 0)
      const greenCorner = ([x, y]) => view.getImageData(x, y, 1, 1).data[1] === 170
      expect([[2, 2], [81, 2], [2, 66], [81, 66]].every(greenCorner), id + ' perspective output did not straighten all four corners')
    }
    const portrait = document.createElement('canvas')
    portrait.width = 100
    portrait.height = 1000
    const tall = file('tall.png', await new Promise(resolve => portrait.toBlob(resolve, 'image/png')))
    const compressed = await run('image-compress', { files: [tall], values: { format: 'png', maximumDimension: '800' } })
    const resizedPortrait = await createImageBitmap(compressed.blob)
    expect(resizedPortrait.width === 80 && resizedPortrait.height === 800, 'Longest-side compressor preset ignored a portrait image height')
    const marked = await run('screenshot-studio', { files: [photo], values: { padding: 0, shadow: 0, corner: 0, chrome: 'plain', backdrop: 'Transparent', marks: [{ kind: 'Redact', color: '#ff0000', weight: 5, points: [[.2, .2], [.8, .8]] }] } })
    const markedBitmap = await createImageBitmap(marked.blob)
    const checker = document.createElement('canvas').getContext('2d')
    checker.drawImage(markedBitmap, 0, 0)
    expect(checker.getImageData(25, 15, 1, 1).data[0] === 0 && checker.getImageData(2, 2, 1, 1).data[0] === 224, 'Screenshot markup did not black out the right pixels')
    const jar = await run('gif-maker', { files: [photo, photo] })
    expect((await jar.blob.slice(0, 6).text()) === 'GIF89a', 'Expected GIF output')
    const frames = await run('gif-frames', { files: [file(jar.filename, jar.blob)] })
    expect(Object.keys(unzipSync(await blobBytes(frames.blob))).length === 2, 'Expected two GIF frames')

    const one = await run('text-to-pdf', { text: 'Hello from vipervoid' })
    const two = await run('images-to-pdf', { files: [photo] })
    const merged = await run('pdf-merge', { files: [file(one.filename, one.blob), file(two.filename, two.blob)] })
    const inputPdf = file('merged.pdf', merged.blob)
    expect((await run('pdf-page-counter', { files: [inputPdf] })).text.startsWith('2 pages'), 'Expected two merged pages')
    const cropped = await run('pdf-crop', { files: [inputPdf], values: { pages: '1', mode: 'Detect whitespace', padding: 8 } })
    const cropInfo = await run('pdf-page-dimensions', { files: [file(cropped.filename, cropped.blob)] })
    expect(!cropInfo.text.includes('595.28 × 841.89') && cropInfo.text.includes('50.00 × 30.00'), 'Automatic whitespace cropping should shrink only the specified page')
    const rendered = await run('pdf-to-images', { files: [inputPdf], values: { pages: '2' } })
    const bitmap = await createImageBitmap(rendered.blob)
    expect(bitmap.width === 100 && bitmap.height === 60, 'PDF raster dimensions incorrect')
    const text = await run('pdf-to-text', { files: [inputPdf] })
    expect(text.text.includes('Hello from vipervoid'), 'Expected selectable text')
    const extracted = await run('pdf-images', { files: [inputPdf] })
    expect(extracted.blob?.type === 'image/png', 'Expected embedded PNG')
    const redacted = await run('pdf-redact', { files: [inputPdf], values: { pages: '1', rect: '0,0,100,100' } })
    const secret = await run('pdf-to-text', { files: [file(redacted.filename, redacted.blob)] })
    expect(!secret.text.trim(), 'Redacted document still has selectable text')
    const metadata = await run('pdf-structure', { files: [inputPdf] })
    expect(JSON.parse(metadata.text).pages === 2, 'PDF structure page count incorrect')
    const html = await run('html-to-pdf', { text: '<h1>A title</h1><script>somethingDangerous()</script><p>A paragraph</p>' })
    const exported = await run('pdf-to-text', { files: [file(html.filename, html.blob)] })
    expect(exported.text.includes('A title') && !exported.text.includes('somethingDangerous'), 'HTML text extraction did not sanitize content')

    const tone = await run('tone-generator', { values: { seconds: 1, sampleRate: 8000 } })
    const wav = new DataView(await tone.blob.arrayBuffer())
    expect(wav.getUint32(24, true) === 8000 && wav.getUint32(40, true) === 16000, 'Invalid WAV headers')
    const toneInfo = await run('audio-inspector', { files: [file(tone.filename, tone.blob)] })
    expect(toneInfo.text.includes('Source sample rate: 8000 Hz'), 'Audio inspector missed the device-independent WAV sample rate')
    const retimed = await run('audio-tempo', { files: [file(tone.filename, tone.blob)], values: { speed: 2 } })
    expect(new DataView(await retimed.blob.arrayBuffer()).getUint32(40, true) === 48000, 'Tempo WAV length incorrect')
    const video = file('clip.webm', new Blob([Uint8Array.from(videoInput)], { type: 'video/webm' }))
    const captured = await run('video-frames', { files: [video], values: { start: .12 } })
    expect((await createImageBitmap(captured.blob)).width === 64, 'Video frame had incorrect dimensions')
    const mute = await run('mute-video', { files: [video], values: { container: 'WebM' } })
    const recovered = await run('video-inspector', { files: [file(mute.filename, mute.blob)] }).catch(async error => {
      const head = Array.from(await blobBytes(mute.blob.slice(0, 24))).map(n => n.toString(16).padStart(2, '0')).join('')
      throw new Error(`Recorded ${mute.blob.type} ${mute.blob.size} bytes, header ${head}: ${error.message}`)
    })
    expect(recovered.text.includes('64 × 48 px'), 'Video encoder produced a file that could not be reopened')
    const speed = await run('video-speed', { files: [video], values: { container: 'WebM', speed: 2 } })
    const speedFile = file(speed.filename, speed.blob)
    const retimedVideo = await run('video-inspector', { files: [speedFile] })
    expect(/0\.[45678]\d+ seconds/.test(retimedVideo.text), 'Video speed export should approximate half the source duration')
    const soundtrack = await run('extract-audio', { files: [speedFile] })
    const speedWav = new DataView(await soundtrack.blob.arrayBuffer())
    const startSample = 4800, endSample = 19200
    let crossings = 0
    for (let sample = startSample; sample < endSample; sample++) {
      const offset = 44 + sample * 2
      if (speedWav.getInt16(offset - 2, true) <= 0 && speedWav.getInt16(offset, true) > 0) crossings++
    }
    expect(Math.abs(crossings / .3 - 440) < 30, 'Changing video speed materially changed the audio pitch')
    const transformed = await run('video-crop', { files: [video], values: { start: .2, end: 1, ratio: '1:1', positionX: 10, width: 32, angle: '90', flip: 'Horizontal', frameRate: '24', speed: 1.25, mute: true, container: 'WebM' } })
    const transformedInfo = await run('video-inspector', { files: [file(transformed.filename, transformed.blob)] })
    expect(transformedInfo.text.includes('32 × 32 px') && /0\.[5-8]\d+ seconds/.test(transformedInfo.text), 'Combined video trim, crop, resize, rotation and speed did not survive export')
    const encrypted = await run('encrypt-file', { files: [photo], values: { password: 'sample test password' } })
    const decrypted = await run('decrypt-file', { files: [file(encrypted.filename, encrypted.blob)], values: { password: 'sample test password' } })
    expect(decrypted.filename === photo.name && (await decrypted.blob.text()) === (await photo.text()), 'Encryption roundtrip changed input')
    const archive = await run('zip-create', { files: [photo, photo] })
    expect(Object.keys(unzipSync(await blobBytes(archive.blob))).length === 2, 'Duplicate archive names overwrote entries')
    const unzip = await run('zip-tool', { files: [file(archive.filename, archive.blob)], values: { entries: 'input-2.png' } })
    expect(unzip.filename === 'input-2.png' && unzip.blob.size === photo.size, 'Selective ZIP extraction failed')
    const data = async blob => Array.from(await blobBytes(blob))
    return { registered: tools.length, image: resize.filename, gif: jar.filename, pdf: merged.filename, audio: tone.filename, archives: archive.filename, fixtures: [await data(photo), await data(inputPdf), await data(archive.blob)] }
  }, Array.from(videoFixture))
  const [image, pdf, zip] = results.fixtures.map(bytes => Buffer.from(bytes))
  delete results.fixtures
  await page.goto('http://127.0.0.1:4192/?tool=photo-editor')
  await page.locator('body > input[type=file]').setInputFiles({ name: 'input.png', mimeType: 'image/png', buffer: image })
  await page.getByRole('button', { name: 'Add text layer' }).click()
  await page.locator('details').getByLabel('Text', { exact: true }).fill('Layer')
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  assert.equal(await page.locator('details').getByLabel('Text', { exact: true }).inputValue(), 'Text')
  await page.getByRole('button', { name: 'Redo', exact: true }).click()
  assert.equal(await page.locator('details').getByLabel('Text', { exact: true }).inputValue(), 'Layer')
  await page.getByRole('button', { name: 'Perspective', exact: true }).click()
  const perspectiveDialog = page.getByRole('dialog')
  await perspectiveDialog.getByRole('button', { name: 'Top left perspective corner' }).press('Shift+ArrowRight')
  await perspectiveDialog.getByRole('button', { name: 'Apply perspective' }).click()
  await page.getByRole('button', { name: 'Save project' }).click()
  const download = page.getByRole('link', { name: 'Download' })
  await download.waitFor()
  const grab = async () => Buffer.from(await page.evaluate(async url => Array.from(new Uint8Array(await (await fetch(url)).arrayBuffer())), await download.getAttribute('href')))
  const project = await grab()
  await page.locator('#custom-editor input[accept*=".vipervoid"]').setInputFiles({ name: 'sample.vipervoid', mimeType: 'application/zip', buffer: project })
  await page.locator('details').getByLabel('Text', { exact: true }).waitFor()
  assert.equal(await page.locator('details').getByLabel('Text', { exact: true }).inputValue(), 'Layer')
  await page.getByRole('button', { name: 'Perspective', exact: true }).click()
  assert.equal(await perspectiveDialog.getByRole('button', { name: 'Top left perspective corner' }).evaluate(node => node.style.left), '5%')
  await perspectiveDialog.getByRole('button', { name: 'Cancel', exact: true }).click()
  await page.getByText('Preview ready').waitFor()
  await page.getByRole('button', { name: 'Export image' }).click()
  await page.getByRole('link', { name: 'Download' }).waitFor()
  await page.goto('http://127.0.0.1:4192/?tool=image-compress')
  await page.locator('body > input[type=file]').setInputFiles({ name: 'input.png', mimeType: 'image/png', buffer: image })
  await page.getByText('Preview ready').waitFor()
  const compare = page.locator('.file-compression-compare')
  const divider = page.getByLabel('Comparison divider')
  const comparisonBounds = await compare.boundingBox()
  await page.mouse.move(comparisonBounds.x + comparisonBounds.width * .5, comparisonBounds.y + comparisonBounds.height / 2)
  await page.mouse.down()
  await page.mouse.move(comparisonBounds.x + comparisonBounds.width * .7, comparisonBounds.y + comparisonBounds.height / 2)
  await page.mouse.up()
  assert.ok(Number(await divider.inputValue()) >= 65)
  await divider.press('End')
  assert.equal(await divider.inputValue(), '100')

  await page.goto('http://127.0.0.1:4192/?tool=pdf-studio')
  await page.locator('body > input[type=file]').setInputFiles({ name: 'input.pdf', mimeType: 'application/pdf', buffer: pdf })
  await page.getByRole('button', { name: 'Move page 2 earlier' }).click()
  assert.match(await page.locator('.file-studio-tile').first().textContent(), /input.pdf \/ 2/)
  await page.getByRole('button', { name: 'Duplicate' }).first().click()
  assert.equal(await page.locator('.file-studio-tile').count(), 3)
  await page.getByRole('button', { name: 'Select all' }).click()
  await page.getByRole('button', { name: 'Rotate selected' }).click()
  await page.getByRole('button', { name: 'Export PDF' }).click()
  await page.getByRole('link', { name: 'Download' }).waitFor()

  const formDoc = await PDFDocument.create()
  const formPage = formDoc.addPage([300, 220])
  formDoc.getForm().createTextField('Full name').addToPage(formPage, { x: 36, y: 130, width: 150, height: 24 })
  await page.goto('http://127.0.0.1:4192/?tool=pdf-editor')
  await page.locator('body > input[type=file]').setInputFiles({ name: 'form.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await formDoc.save()) })
  const pdfEditor = page.frameLocator('.workspace-frame iframe')
  await pdfEditor.getByLabel('Full name', { exact: true }).fill('Ada Tester')
  await pdfEditor.getByTestId('download').click()
  await download.waitFor()
  const filledForm = await PDFDocument.load(await grab())
  assert.equal(filledForm.getForm().getTextField('Full name').getText(), 'Ada Tester')
  await page.goto('http://127.0.0.1:4192/?tool=pdf-redact')
  await page.locator('body > input[type=file]').setInputFiles({ name: 'input.pdf', mimeType: 'application/pdf', buffer: pdf })
  await page.locator('.file-redact-sheet canvas').waitFor()
  await page.getByLabel('Find text on this page').fill('vipervoid')
  await page.getByText('Enter a region by coordinates', { exact: true }).click()
  await page.getByLabel('Left (%)', { exact: true }).fill('95')
  await page.getByRole('button', { name: 'Add region to this page' }).click()
  await page.getByText('The region must fit within the page.', { exact: false }).waitFor()
  await page.getByLabel('Left (%)', { exact: true }).fill('15')
  await page.getByRole('button', { name: 'Add region to this page' }).click()
  await page.getByRole('button', { name: 'Remove region 1' }).click()
  await page.getByText('Enter a region by coordinates', { exact: true }).click()
  await page.getByRole('button', { name: 'Mark text' }).click()
  await page.getByRole('button', { name: 'Remove region 1' }).waitFor()
  await page.getByRole('button', { name: 'Next page' }).click()
  await page.locator('.file-redact-sheet canvas').waitFor()
  await page.locator('.file-redact-layer').scrollIntoViewIfNeeded()
  const where = await page.locator('.file-redact-layer').boundingBox()
  await page.mouse.move(where.x + where.width * .2, where.y + where.height * .2)
  await page.mouse.down()
  await page.mouse.move(where.x + where.width * .6, where.y + where.height * .6)
  await page.mouse.up()
  await page.getByRole('button', { name: 'Remove region 1' }).waitFor()
  await page.getByRole('button', { name: 'Export redacted PDF' }).click()
  await download.waitFor()
  await page.goto('http://127.0.0.1:4192/?tool=zip-tool')
  await page.locator('body > input[type=file]').setInputFiles({ name: 'archive.zip', mimeType: 'application/zip', buffer: zip })
  await page.getByRole('checkbox', { name: 'Select input.png', exact: true }).uncheck()
  await page.getByRole('button', { name: 'Extract (1)', exact: true }).click()
  await download.waitFor()
  assert.equal(await download.getAttribute('download'), 'input-2.png')
  assert.deepEqual(await grab(), image)
  await page.goto('http://127.0.0.1:4192/?tool=video-trim')
  await page.locator('body > input[type=file]').setInputFiles({ name: 'video.webm', mimeType: 'video/webm', buffer: videoFixture })
  const scrub = page.getByLabel('Seek in source', { exact: true })
  await scrub.waitFor()
  await page.getByRole('button', { name: 'Set start at playhead' }).waitFor()
  await page.waitForFunction(() => {
    const video = document.querySelector('video')
    return video && video.readyState >= 1 && Number.isFinite(video.duration)
  })
  await scrub.evaluate(node => {
    node.value = '.25'
    node.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await page.getByRole('button', { name: 'Set start at playhead' }).click()
  assert.equal(await page.getByLabel('Start time (seconds)', { exact: true }).inputValue(), '0.25')
  await page.getByLabel('End time (0 = end of file)', { exact: true }).fill('.75')
  await page.getByRole('button', { name: 'Export video' }).click()
  await download.waitFor()

  await page.goto('http://127.0.0.1:4192/?tool=pdf-sign')
  await page.locator('body > input[type=file]').setInputFiles({ name: 'input.pdf', mimeType: 'application/pdf', buffer: pdf })
  await page.getByLabel('Type your signature').fill('Ada Signature')
  const signaturePad = page.getByLabel('Draw a signature')
  await signaturePad.scrollIntoViewIfNeeded()
  const pad = await signaturePad.boundingBox()
  await page.mouse.move(pad.x + pad.width * .2, pad.y + pad.height * .6)
  await page.mouse.down()
  await page.mouse.move(pad.x + pad.width * .4, pad.y + pad.height * .3)
  await page.mouse.move(pad.x + pad.width * .7, pad.y + pad.height * .55)
  await page.mouse.up()
  await page.getByRole('button', { name: 'Export PDF' }).click()
  await download.waitFor()
  assert.equal(await download.getAttribute('download'), 'signed.pdf')
  const signed = await grab()
  assert.equal((await PDFDocument.load(signed)).getPageCount(), 2)

  await page.goto('http://127.0.0.1:4192/?tool=pdf-annotate')
  await page.locator('body > input[type=file]').setInputFiles({ name: 'signed.pdf', mimeType: 'application/pdf', buffer: signed })
  await page.getByRole('button', { name: 'Preview page', exact: true }).first().click()
  const markup = page.locator('.file-page-dialog')
  await markup.getByLabel('Find text on page').fill('vipervoid')
  await markup.getByRole('button', { name: 'Find and mark text' }).click()
  await markup.getByText('1 annotations on this page').waitFor()
  await markup.getByRole('button', { name: 'Close preview' }).click()
  await page.getByRole('button', { name: 'Export PDF' }).click()
  await download.waitFor()
  assert.equal(await download.getAttribute('download'), 'annotated.pdf')
  const annotated = await grab()
  const extractedAnnotations = await page.evaluate(async contents => {
    const { tools } = await import('/src/filetools/index.js')
    const extract = tools.find(tool => tool.id === 'pdf-to-text')
    const render = tools.find(tool => tool.id === 'pdf-to-images')
    const embedded = tools.find(tool => tool.id === 'pdf-images')
    const input = new File([Uint8Array.from(contents)], 'annotated.pdf', { type: 'application/pdf' })
    const { text } = await extract.run({ files: [input] })
    const appearance = await render.run({ files: [input], values: { pages: '1', dpi: 72 } })
    const preview = await createImageBitmap(appearance.blob)
    const surface = document.createElement('canvas')
    surface.width = preview.width
    surface.height = preview.height
    const drawing = surface.getContext('2d')
    drawing.drawImage(preview, 0, 0)
    const pixels = drawing.getImageData(0, 0, surface.width, surface.height).data
    const tinted = pixels.some((value, index) => index % 4 === 0 && value > 245 && pixels[index + 1] > 220 && pixels[index + 2] < 215)
    const graphic = await embedded.run({ files: [input], values: { pages: '1' } })
    return { text, tinted, signatureGraphic: graphic.blob?.type }
  }, Array.from(annotated))
  assert.match(extractedAnnotations.text, /Ada Signature/)
  assert.match(extractedAnnotations.text, /Hello from vipervoid/)
  assert.equal(extractedAnnotations.tinted, true)
  assert.equal(extractedAnnotations.signatureGraphic, 'image/png')

  await page.addInitScript(bytes => {
    window.captureEvents = []
    Object.defineProperty(navigator.mediaDevices, 'getUserMedia', { value: async () => {
      const canvas = document.createElement('canvas')
      const track = canvas.captureStream(10).getVideoTracks()[0]
      const stop = track.stop.bind(track)
      track.stop = () => { window.captureEvents.push('released'); stop() }
      return new MediaStream([track])
    } })
    window.MediaRecorder = class {
      static isTypeSupported() { return true }
      constructor(_stream, options) { this.mimeType = options.mimeType; this.state = 'inactive' }
      start() { this.state = 'recording'; window.captureEvents.push('start') }
      pause() { this.state = 'paused'; window.captureEvents.push('pause') }
      resume() { this.state = 'recording'; window.captureEvents.push('resume') }
      stop() {
        this.state = 'inactive'
        window.captureEvents.push('stop')
        queueMicrotask(() => {
          this.ondataavailable({ data: new Blob([Uint8Array.from(bytes)], { type: 'video/webm' }) })
          this.onstop()
        })
      }
    }
  }, Array.from(videoFixture))
  await page.goto('http://127.0.0.1:4192/?tool=webcam-recorder')
  await page.getByRole('button', { name: 'Start camera preview' }).click()
  await page.getByText('Live preview', { exact: true }).waitFor()
  assert.equal(await page.getByLabel('Live camera or screen preview').evaluate(video => video.srcObject.getVideoTracks().length), 1)
  await page.getByRole('button', { name: 'Record', exact: true }).click()
  await page.getByRole('button', { name: 'Pause', exact: true }).click()
  await page.getByRole('button', { name: 'Resume', exact: true }).click()
  await page.getByRole('button', { name: 'Stop recording', exact: true }).click()
  await download.waitFor()
  assert.deepEqual(await page.evaluate(() => window.captureEvents), ['start', 'pause', 'resume', 'stop', 'released'])
  assert.deepEqual(await grab(), videoFixture)
  assert.deepEqual(errors, [])
  await recordOutcomes('studio-output-smoke', ['photo-editor','screenshot-studio','image-compress','pdf-studio','pdf-editor','pdf-sign','pdf-annotate','pdf-redact','pdf-to-images','pdf-images','zip-tool','video-trim'])
  console.log(results)
} finally {
  await browser?.close()
  await server.close()
}

