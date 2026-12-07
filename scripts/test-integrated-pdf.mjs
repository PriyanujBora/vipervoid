import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { inflateSync } from 'node:zlib'
import { chromium } from 'playwright-core'
import { PDFDict, PDFDocument, PDFName, PDFRawStream, StandardFonts } from 'pdf-lib'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { encrypt } from '@arshad-shah/qpdf-wasm'
import { createServer, preview } from 'vite'

const root = fileURLToPath(new URL('../', import.meta.url))
const production = process.argv.includes('--production')
const host = '127.0.0.1'
const server = production
  ? await preview({ root, logLevel: 'error', preview: { host, port: 0 }, build: { outDir: process.env.OUT_DIR || 'dist' } })
  : await createServer({ root, cacheDir: '.audit/vite-integrated-pdf-cache', logLevel: 'error', server: { host, port: 0, hmr: false, watch: null } })
if (!production) await server.listen()
const origin = 'http://' + host + ':' + server.httpServer.address().port

async function extractPdfText(bytes) {
  const task = getDocument({
    data: Uint8Array.from(bytes),
    isEvalSupported: false,
    standardFontDataUrl: fileURLToPath(new URL('../node_modules/pdfjs-dist/standard_fonts/', import.meta.url)),
  })
  try {
    const doc = await task.promise
    const pages = []
    for (let i = 1; i <= doc.numPages; i++) {
      const p = await doc.getPage(i)
      pages.push((await p.getTextContent()).items.map(item => item.str || '').join(' '))
    }
    return pages
  } finally {
    await task.destroy()
  }
}

async function scanAllPdfStreams(bytes, needle) {
  if (Buffer.from(bytes).toString('latin1').includes(needle)) return true
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true })
  for (const [, obj] of doc.context.enumerateIndirectObjects()) {
    if (obj instanceof PDFRawStream) {
      const raw = Buffer.from(obj.getContents())
      if (raw.toString('latin1').includes(needle)) return true
      if (obj.dict.get(PDFName.of('Filter'))?.toString() === '/FlateDecode') {
        try {
          if (inflateSync(raw).toString('latin1').includes(needle)) return true
        } catch {
          // Ignore non-zlib or partial filter combinations.
        }
      }
    }
  }
  return false
}

let browser
try {
  const executablePath = process.env.BROWSER_EXECUTABLE || process.env.CHROMIUM_PATH
  browser = await chromium.launch(executablePath ? { executablePath, headless: true } : { channel: process.env.BROWSER_CHANNEL || 'chrome', headless: true })
  const context = await browser.newContext({ viewport: { width: 1440, height: 1024 }, acceptDownloads: true, serviceWorkers: 'block' })
  const external = [], errors = [], requests = []
  await context.route('**/*', route => {
    const url = new URL(route.request().url())
    if (url.origin === origin || ['blob:', 'data:'].includes(url.protocol)) return route.continue()
    external.push(url.href)
    return route.abort()
  })
  await context.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', event => console.error('CSP violation: ' + event.violatedDirective + ' ' + event.blockedURI))
  })
  const page = await context.newPage()
  page.setDefaultTimeout(60000)
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', event => { if (event.text().startsWith('CSP violation:')) errors.push(event.text()) })
  page.on('request', request => requests.push(request.url()))

  // 1. Open /tools/pdf-editor/, verify noindex & CSP, replace existing source text, rotate page 2
  await page.goto(origin + '/tools/pdf-editor/', { waitUntil: 'commit' })
  const frame = page.frameLocator('iframe[title="PDF Editor"]')
  await frame.getByRole('button', { name: 'Choose PDF', exact: true }).waitFor()
  assert.equal(await frame.locator('meta[name="robots"]').getAttribute('content'), 'noindex, nofollow')
  assert.ok((await frame.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content')).includes("connect-src 'self'"))

  const fixture = await PDFDocument.create()
  const font = await fixture.embedFont(StandardFonts.Helvetica)
  fixture.addPage([400, 420]).drawText('Original Contract Value 1000', { x: 50, y: 290, size: 16, font })
  fixture.addPage([400, 420]).drawText('Second original page', { x: 45, y: 335, size: 14, font })
  await page.locator('body > input[type=file]').setInputFiles({
    name: 'vipervoid-intake.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from(await fixture.save()),
  })
  const firstPage = frame.locator('[data-page-id]').first()
  await firstPage.locator('canvas').first().waitFor()
  await frame.getByText('vipervoid-intake.pdf', { exact: true }).first().waitFor()

  // Replace existing text via edit-text tool
  await frame.locator('[data-tool=edit-text]').click()
  await page.waitForTimeout(500)
  await firstPage.scrollIntoViewIfNeeded()
  const box = await firstPage.boundingBox()
  const scale = box.width / 400
  await page.mouse.click(box.x + 120 * scale, box.y + 124 * scale)
  const edit = frame.locator('textarea[aria-label="Edit text"]')
  await edit.waitFor()
  const originalLine = await edit.inputValue()
  assert.match(originalLine, /Original Contract Value 1000/)
  await edit.press('Control+a')
  await edit.fill('Updated Contract Value 2500')
  await edit.press('Escape')

  await frame.getByRole('button', { name: 'Rotate page 2', exact: true }).click()
  const pending = page.waitForEvent('download')
  await frame.locator('[data-testid=download]').first().click()
  const native = await pending
  assert.equal(native.suggestedFilename(), 'vipervoid-intake-edited.pdf')
  const nativeBytes = await readFile(await native.path())
  const hostLink = page.getByRole('link', { name: 'Download', exact: true })
  await hostLink.waitFor()
  assert.equal(await hostLink.getAttribute('download'), 'vipervoid-intake-edited.pdf')
  const bridgeBytes = await page.evaluate(async url => Array.from(new Uint8Array(await (await fetch(url)).arrayBuffer())), await hostLink.getAttribute('href'))
  assert.deepEqual(Buffer.from(bridgeBytes), nativeBytes)
  const reopened = await PDFDocument.load(nativeBytes)
  assert.equal(reopened.getPageCount(), 2)
  assert.equal(Math.abs(reopened.getPage(1).getRotation().angle % 180), 90)
  const replacedText = await extractPdfText(nativeBytes)
  const compactPage1 = replacedText[0].replace(/\s+/g, '')
  assert.match(compactPage1, /UpdatedContractValue2500/)
  assert.doesNotMatch(compactPage1, /OriginalContractValue1000/)
  assert.match(replacedText[1], /Second original page/)

  // 2. Second file with unsaved edits: Keep current, Export & open, Open without exporting
  const newFile = {
    name: 'replacement.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from(await fixture.save()),
  }
  await page.locator('body > input[type=file]').setInputFiles(newFile)
  await frame.getByRole('button', { name: 'Keep current PDF' }).click()
  await frame.getByText('vipervoid-intake.pdf', { exact: true }).first().waitFor()

  await page.locator('body > input[type=file]').setInputFiles(newFile)
  const exportedBeforeReplace = page.waitForEvent('download')
  await frame.getByRole('button', { name: 'Export current PDF and open' }).click()
  assert.equal((await exportedBeforeReplace).suggestedFilename(), 'vipervoid-intake-edited.pdf')
  await frame.getByText('replacement.pdf', { exact: true }).first().waitFor()

  // Edit second file, verify Open without exporting replaces it
  await frame.locator('[data-tool=text]').click()
  const box2 = await firstPage.boundingBox()
  await page.mouse.click(box2.x + 80, box2.y + 80)
  await frame.locator('textarea[aria-label="Edit text"]').fill('Unsaved edit on second')
  await frame.locator('textarea[aria-label="Edit text"]').press('Escape')

  // 3. Form fill: text field + checkbox via Open without exporting
  const formDoc = await PDFDocument.create()
  const formPage = formDoc.addPage([320, 260])
  const pdfForm = formDoc.getForm()
  pdfForm.createTextField('applicant_name').addToPage(formPage, { x: 40, y: 170, width: 180, height: 24 })
  pdfForm.createCheckBox('agree_terms').addToPage(formPage, { x: 40, y: 120, width: 18, height: 18 })
  await page.locator('body > input[type=file]').setInputFiles({
    name: 'form-check.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from(await formDoc.save()),
  })
  await frame.getByRole('button', { name: 'Open without exporting' }).click()
  await frame.locator('[data-field="applicant_name"]').waitFor()
  await frame.locator('[data-field="applicant_name"]').fill('Grace Hopper')
  await frame.locator('[data-field="agree_terms"]').click()
  const formDlPending = page.waitForEvent('download')
  await frame.locator('[data-testid=download]').first().click()
  const formBytes = await readFile(await (await formDlPending).path())
  const loadedForm = await PDFDocument.load(formBytes)
  assert.equal(loadedForm.getForm().getTextField('applicant_name').getText(), 'Grace Hopper')
  assert.equal(loadedForm.getForm().getCheckBox('agree_terms').isChecked(), true)

  // 4. Sign a PDF + verify signature image, date, and persistence in Saved tab
  await frame.locator('[data-tool=sign]').click()
  await frame.locator('[data-testid=sign-dialog]').waitFor()
  await frame.locator('[data-testid=sign-tab-type]').click()
  await frame.locator('[data-testid=sign-name]').fill('Ada Lovelace')
  await frame.locator('[data-testid=sign-date]').check()
  await frame.locator('[data-testid=sign-place]:not([disabled])').waitFor()
  await frame.locator('[data-testid=sign-place]').click()
  await frame.locator('[data-testid=sign-dialog]').waitFor({ state: 'detached' })
  const signPageBox = await firstPage.boundingBox()
  await page.mouse.click(signPageBox.x + signPageBox.width * 0.5, signPageBox.y + signPageBox.height * 0.7)
  const signDlPending = page.waitForEvent('download')
  await frame.locator('[data-testid=download]').first().click()
  const signedBytes = await readFile(await (await signDlPending).path())
  const signedDoc = await PDFDocument.load(signedBytes)
  const signXObj = signedDoc.getPage(0).node.Resources()?.lookup(PDFName.of('XObject'), PDFDict)
  const sigImages = signXObj ? signXObj.entries().map(([, ref]) => signedDoc.context.lookup(ref)).filter(obj => obj instanceof PDFRawStream && obj.dict.get(PDFName.of('Subtype'))?.toString() === '/Image') : []
  assert.ok(sigImages.length >= 1, 'Expected embedded signature image XObject on signed PDF page.')
  const signedText = await extractPdfText(signedBytes)
  assert.match(signedText[0], /(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b.*\d{4}|\d{4}/, 'Expected placed signature date text.')

  // Confirm signature was saved to IndexedDB for reuse
  await frame.locator('[data-tool=sign]').click()
  await frame.locator('[data-testid=sign-tab-saved][aria-selected=true]').waitFor()
  await frame.locator('[data-testid=sign-dialog]').getByRole('button', { name: 'Cancel', exact: true }).click()
  await frame.locator('[data-testid=sign-dialog]').waitFor({ state: 'detached' })

  // 5. Redact sensitive text and verify complete removal from extracted text & raw/flate streams
  const redactDoc = await PDFDocument.create()
  const redactFont = await redactDoc.embedFont(StandardFonts.Helvetica)
  const rPage = redactDoc.addPage([420, 300])
  rPage.drawText('PUBLIC-SUMMARY-OK', { x: 40, y: 220, size: 16, font: redactFont })
  rPage.drawText('SECRET-TOKEN-9941', { x: 40, y: 140, size: 16, font: redactFont })
  await page.locator('body > input[type=file]').setInputFiles({
    name: 'redact-source.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from(await redactDoc.save()),
  })
  await frame.getByRole('button', { name: 'Open without exporting' }).click()
  await frame.getByText('redact-source.pdf', { exact: true }).first().waitFor()
  await frame.locator('[data-tool=redact]').click()
  await frame.locator('[data-testid=redact-panel]').waitFor()
  await frame.locator('[data-testid=redact-query]').fill('SECRET-TOKEN-9941')
  await frame.locator('[data-testid=redact-find]').click()
  await frame.locator('[data-testid=redact-results]').waitFor()
  await frame.locator('[data-testid=redact-mark-all]').click()
  const redactDlPending = page.waitForEvent('download')
  await frame.locator('[data-testid=download]').first().click()
  await frame.getByRole('button', { name: /Redact and download|Clean up and download/ }).click()
  const redactedBytes = await readFile(await (await redactDlPending).path())
  const redactedPagesText = await extractPdfText(redactedBytes)
  assert.match(redactedPagesText[0], /PUBLIC-SUMMARY-OK/)
  assert.doesNotMatch(redactedPagesText[0], /SECRET-TOKEN-9941/)
  assert.equal(await scanAllPdfStreams(redactedBytes, 'SECRET-TOKEN-9941'), false, 'Redacted token must not remain in raw/compressed PDF streams.')

  // 6. Password-protected PDF: wrong password rejected, correct password unlocks & exports
  const secretDoc = await PDFDocument.create()
  const secretFont = await secretDoc.embedFont(StandardFonts.Helvetica)
  secretDoc.addPage([400, 300]).drawText('CONFIDENTIAL-UNLOCKED-77', { x: 40, y: 200, size: 16, font: secretFont })
  const encryptedBytes = (await encrypt(new Uint8Array(await secretDoc.save()), {
    userPassword: 'open-sesame',
    ownerPassword: 'owner-password-99',
  })).bytes
  await page.locator('body > input[type=file]').setInputFiles({
    name: 'locked.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from(encryptedBytes),
  })
  await frame.getByRole('button', { name: 'Open without exporting' }).click()
  await frame.getByText('Password required', { exact: true }).waitFor()
  await frame.locator('input[type=password]').fill('wrong-pass')
  await frame.getByRole('button', { name: 'Unlock', exact: true }).click()
  await frame.getByText('That password didn’t work', { exact: false }).waitFor()
  await frame.locator('input[type=password]').fill('open-sesame')
  await frame.getByRole('button', { name: 'Unlock', exact: true }).click()
  await firstPage.locator('canvas').first().waitFor()
  await frame.locator('[data-tool=text]').click()
  const lockedBox = await firstPage.boundingBox()
  await page.mouse.click(lockedBox.x + 80, lockedBox.y + 60)
  await frame.locator('textarea[aria-label="Edit text"]').fill('Unlocked verification note')
  await frame.locator('textarea[aria-label="Edit text"]').press('Escape')
  const unlockedDlPending = page.waitForEvent('download')
  await frame.locator('[data-testid=download]').first().click()
  await frame.getByRole('button', { name: 'Remove protection', exact: true }).click()
  const unlockedBytes = await readFile(await (await unlockedDlPending).path())
  const unlockedDoc = await PDFDocument.load(unlockedBytes)
  assert.equal(unlockedDoc.getPageCount(), 1)
  const unlockedText = await extractPdfText(unlockedBytes)
  assert.match(unlockedText[0], /Unlocked verification note/)

  // 7. Shell actions (favorite + theme toggle) preserve open document & unsaved edits
  await page.locator('[data-action="favorite"]').click()
  await page.locator('[data-nav="settings"]:visible').first().click()
  await page.locator('#theme').selectOption('light')
  await frame.locator('html:not(.dark)').waitFor()
  await page.locator('#theme').selectOption('dark')
  await page.locator('[data-action="close-settings"]').click()
  await frame.locator('html.dark').waitFor()
  await frame.getByText('Unlocked verification note', { exact: true }).waitFor()

  // 8. Draft recovery across reload (encrypted draft requires password again; passwords are never stored)
  await page.waitForTimeout(1500)
  await page.reload({ waitUntil: 'commit' })
  await frame.getByRole('button', { name: 'Choose PDF', exact: true }).waitFor()
  const resumeBtn = frame.getByRole('button', { name: /Continue “locked\.pdf”/ })
  await resumeBtn.waitFor()
  await resumeBtn.click()
  await frame.getByText('Password required', { exact: true }).waitFor()
  await frame.locator('input[type=password]').fill('open-sesame')
  await frame.getByRole('button', { name: 'Unlock', exact: true }).click()
  await firstPage.locator('canvas').first().waitFor()
  const resumedDlPending = page.waitForEvent('download')
  await frame.locator('[data-testid=download]').first().click()
  await frame.getByRole('button', { name: 'Remove protection', exact: true }).click()
  const resumedBytes = await readFile(await (await resumedDlPending).path())
  const resumedText = await extractPdfText(resumedBytes)
  assert.match(resumedText[0], /Unlocked verification note/)

  // 9. Clear all local data in PRODUCTION removes draft recovery, saved signatures, and theme
  await page.locator('[data-nav="settings"]:visible').first().click()
  page.once('dialog', dialog => dialog.accept())
  await page.locator('[data-action="clear-local"]').click()
  await frame.getByRole('button', { name: 'Choose PDF', exact: true }).waitFor()
  assert.equal(await frame.getByRole('button', { name: /Continue / }).count(), 0)

  await page.reload({ waitUntil: 'commit' })
  await frame.getByRole('button', { name: 'Choose PDF', exact: true }).waitFor()
  assert.equal(await frame.getByRole('button', { name: /Continue / }).count(), 0)
  const storageAfterClear = await page.evaluate(async () => {
    function count(name, key) {
      return new Promise((resolve, reject) => {
        const request = indexedDB.open(name)
        request.onupgradeneeded = () => request.result.createObjectStore(key)
        request.onerror = () => reject(request.error)
        request.onsuccess = () => {
          const database = request.result, transaction = database.transaction(key, 'readonly')
          const count = transaction.objectStore(key).count()
          transaction.oncomplete = () => { database.close(); resolve(count.result) }
          transaction.onabort = () => { database.close(); reject(transaction.error) }
        }
      })
    }
    return {
      session: await count('free-pdf-editor', 'session'),
      signatures: await count('free-pdf-editor-signatures', 'signatures'),
      theme: localStorage.getItem('vipervoid:pdf-editor-theme'),
    }
  })
  assert.equal(storageAfterClear.session, 0, 'Expected PDF session recovery store to be empty after Clear all local data.')
  assert.equal(storageAfterClear.signatures, 0, 'Expected PDF signatures store to be empty after Clear all local data.')
  assert.notEqual(storageAfterClear.theme, 'dark', 'Expected PDF editor dark theme setting to be cleared back to default.')

  // 10. Mobile viewport (390x844) check
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(origin + '/tools/pdf-editor/', { waitUntil: 'commit' })
  await frame.getByRole('button', { name: 'Choose PDF', exact: true }).waitFor()
  await page.locator('body > input[type=file]').setInputFiles({
    name: 'mobile-check.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from(await fixture.save()),
  })
  await firstPage.locator('canvas').first().waitFor()
  await frame.locator('nav[aria-label="Tools"]').waitFor()
  const outerMobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
  const pdfChildFrame = page.frames().find(f => f.url().includes('/integrations/pdf/'))
  const innerMobileOverflow = await pdfChildFrame.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
  assert.equal(outerMobileOverflow, false, 'Expected no outer horizontal overflow at 390px.')
  assert.equal(innerMobileOverflow, false, 'Expected no inner horizontal overflow at 390px.')
  if (process.env.FINAL_VISUAL) {
    await mkdir(new URL('../.audit/final-visual/', import.meta.url), { recursive: true })
    await page.screenshot({ path: fileURLToPath(new URL('../.audit/final-visual/pdf-loaded-390.png', import.meta.url)) })
  }

  assert.ok(requests.some(url => /\/integrations\/pdf\/assets\/export\.worker/.test(url)))
  assert.deepEqual(external, [])
  assert.deepEqual(errors, [])
  const report = {
    production,
    imported: 'vipervoid-intake.pdf',
    exported: native.suggestedFilename(),
    outputBytes: nativeBytes.length,
    pages: 2,
    secondPageRotation: reopened.getPage(1).getRotation().angle,
    sourceTextReplaced: true,
    formFilled: true,
    signedAndPersisted: true,
    redactedAndVerifiedStreams: true,
    passwordUnlockedAndExported: true,
    replacementConfirmedAndExported: true,
    shellPreservedEdits: true,
    draftRecovered: true,
    productionStorageCleared: true,
    mobileViewportChecked: true,
    external,
    errors,
  }
  await mkdir(new URL('../.audit/', import.meta.url), { recursive: true })
  await writeFile(new URL('../.audit/integrated-pdf-smoke.json', import.meta.url), JSON.stringify(report, null, 2) + '\n')
  console.log('Verified PDF text replacement, rotation, form fill, sign, redact, password unlock, second-file prompts, shell preservation, draft recovery, production clear, mobile layout, and byte-identical host export.')
} finally {
  await browser?.close()
  await server.close()
}
