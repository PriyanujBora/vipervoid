import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import * as fontkit from 'fontkit'
import { chromium } from 'playwright-core'
import { PDFDict, PDFDocument, PDFName, StandardFonts, degrees } from 'pdf-lib'
import { createServer } from 'vite'

const root = fileURLToPath(new URL('../', import.meta.url))
async function fixture(unsupported = false) {
  const doc = await PDFDocument.create()
  doc.setTitle('Private source title')
  await doc.attach(new TextEncoder().encode('PRIVATE ATTACHMENT PAYLOAD'), 'private.txt', { mimeType: 'text/plain' })
  const standard = await doc.embedFont(StandardFonts.Helvetica)
  const marked = doc.addPage([200, 120])
  marked.drawText('MARKED-PAGE SECRET', { x: 15, y: 85, font: standard, size: 12 })
  marked.drawText('MARKED FOOTER', { x: 15, y: 20, font: standard, size: 12 })
  const unmarked = doc.addPage([200, 120])
  unmarked.setRotation(degrees(90))
  unmarked.drawText('Keep this text', { x: 35, y: 70, font: standard, size: 15 })
  let secondFont
  if (unsupported) secondFont = await doc.embedFont(StandardFonts.Symbol)
  else {
    doc.registerFontkit(fontkit)
    secondFont = await doc.embedFont(await readFile(new URL('../public/fonts/Allo-Regular.otf', import.meta.url)))
  }
  unmarked.drawText(unsupported ? 'Ω' : 'Keep Ж', { x: 35, y: 40, font: secondFont, size: 14 })
  return await doc.save()
}

const server = await createServer({
  root, cacheDir: '.audit/vite-redaction-cache',
  optimizeDeps: { include: ['pdf-lib', 'pdfjs-dist', 'fontkit', 'dompurify', 'fflate', 'gifenc', 'gifuct-js', 'marked', 'mediabunny'] },
  logLevel: 'error', server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
})
let browser
try {
  await server.listen()
  const base = 'http://127.0.0.1:' + server.httpServer.address().port
  const executablePath = process.env.BROWSER_EXECUTABLE || process.env.CHROMIUM_PATH
  browser = await chromium.launch(executablePath ? { executablePath, headless: true } : { channel: process.env.BROWSER_CHANNEL || 'chrome', headless: true })
  const context = await browser.newContext({ serviceWorkers: 'block' })
  const external = []
  await context.route('**/*', route => {
    const url = new URL(route.request().url())
    if (url.origin === base || ['blob:', 'data:'].includes(url.protocol)) return route.continue()
    external.push(url.href)
    return route.abort()
  })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(base + '/?tool=pdf-redact')
  const source = await fixture()
  await page.locator('body > input[type=file]').setInputFiles({ name: 'two-pages.pdf', mimeType: 'application/pdf', buffer: Buffer.from(source) })
  await page.locator('.file-redact-sheet canvas').waitFor()
  const retain = page.getByLabel('Rebuild selectable text on unmarked pages')
  assert.equal(await retain.isChecked(), false)
  await page.getByText('Enter a region by coordinates').click()
  await page.getByLabel('Width (%)').fill('100')
  await page.getByLabel('Height (%)').fill('53')
  await page.getByRole('button', { name: 'Add region to this page' }).click()
  await retain.check()
  await page.getByRole('button', { name: 'Export redacted PDF' }).click()
  const download = page.getByRole('link', { name: 'Download' })
  await download.waitFor()
  const bytes = Buffer.from(await page.evaluate(async url => Array.from(new Uint8Array(await (await fetch(url)).arrayBuffer())), await download.getAttribute('href')))
  const reopened = await PDFDocument.load(bytes, { updateMetadata: false })
  assert.equal(reopened.getPageCount(), 2)
  assert.equal(reopened.getTitle(), undefined)
  assert.equal(reopened.catalog.has(PDFName.of('Names')), false)
  const pageFonts = index => reopened.getPage(index).node.Resources().lookupMaybe(PDFName.of('Font'), PDFDict)?.keys() || []
  assert.equal(pageFonts(0).length, 0)
  assert.equal(pageFonts(1).length, 2)
  const result = await page.evaluate(async ({ source, output, unsupported }) => {
    const { reading } = await import('/src/filetools/pdf.js')
    const { tools } = await import('/src/filetools/index.js')
    const tool = tools.find(tool => tool.id === 'pdf-redact')
    const original = new File([Uint8Array.from(source)], 'source.pdf', { type: 'application/pdf' })
    const rebuilt = new File([Uint8Array.from(output)], 'rebuilt.pdf', { type: 'application/pdf' })
    const regions = [{ page: 0, rect: '0,0,100,53' }]
    const blank = await tool.run({ files: [original], values: { dpi: 150, redactions: regions } })
    const unsupportedFile = new File([Uint8Array.from(unsupported)], 'unsupported.pdf', { type: 'application/pdf' })
    let glyphError
    try {
      await tool.run({ files: [unsupportedFile], values: { dpi: 72, redactions: regions, retainText: true } })
    } catch (error) {
      glyphError = error.message
    }

    async function inspect(file) {
      return reading(file, {}, async pdf => {
        const pages = []
        for (let number = 1; number <= pdf.numPages; number++) {
          const model = await pdf.getPage(number), viewport = model.getViewport({ scale: 1 })
          const content = await model.getTextContent()
          const surface = document.createElement('canvas')
          surface.width = viewport.width
          surface.height = viewport.height
          const ctx = surface.getContext('2d')
          await model.render({ canvasContext: ctx, viewport }).promise
          const pixels = ctx.getImageData(0, 0, surface.width, surface.height).data
          let checksum = 0
          for (const value of pixels) checksum = ((checksum << 5) - checksum + value) | 0
          pages.push({
            text: content.items.map(item => item.str).join(' '),
            angle: content.items[0] ? Math.atan2(content.items[0].transform[1], content.items[0].transform[0]) * 180 / Math.PI : null,
            pixel: Array.from(ctx.getImageData(30, 30, 1, 1).data),
            width: surface.width,
            height: surface.height,
            checksum,
          })
        }
        return { pages, attachments: Object.keys(await pdf.getAttachments() || {}) }
      })
    }
    return { original: await inspect(original), rebuilt: await inspect(rebuilt), flattened: await inspect(blank.blob), glyphError }
  }, { source: Array.from(source), output: Array.from(bytes), unsupported: Array.from(await fixture(true)) })
  assert.deepEqual(result.original.attachments, ['private.txt'])
  assert.deepEqual(result.rebuilt.attachments, [])
  assert.deepEqual(result.flattened.attachments, [])
  assert.equal(result.rebuilt.pages[0].text, '')
  assert.deepEqual(result.rebuilt.pages[0].pixel, [0, 0, 0, 255])
  assert.equal(result.flattened.pages[1].text, '')
  assert.match(result.rebuilt.pages[1].text, /Keep this text/)
  assert.match(result.rebuilt.pages[1].text, /Keep Ж/)
  assert.ok(Math.abs(result.rebuilt.pages[1].angle + 90) < 1)
  assert.deepEqual([result.rebuilt.pages[1].width, result.rebuilt.pages[1].height], [120, 200])
  assert.equal(result.rebuilt.pages[1].checksum, result.flattened.pages[1].checksum)
  assert.match(result.glyphError, /Cannot reconstruct selectable text on page 2.*U\+03A9.*flattening/)
  assert.deepEqual(external, [])
  assert.deepEqual(errors, [])
  console.log('Verified marked-page pixels without text, rotated selectable text with identical rendered output, removed attachment, and explicit unsupported-glyph failure.')
} finally {
  await browser?.close()
  await server.close()
}

