import { bytes, canvas, field, image, imageBlob, num, register, requireFiles, select, selectPages, sizeLabel, stem, zipResult } from './shared.js'

export const pdf = register('PDF', ['.pdf', 'application/pdf'])
const pages = field('pages', 'Pages or ranges', '', 'All pages, or 1, 3-5')
const rectangles = field('rect', 'Region: left, top, width, height (% of page)', '', '10, 20, 30, 10')
const format = select('format', 'Image format', ['png', 'jpeg', 'webp'])
const dpi = num('dpi', 'Resolution (DPI)', 144, 36, 600)
const message = field('message', 'Text')
const fontSize = num('fontSize', 'Font size (pt)', 18, 5, 144)
const password = { key: 'password', label: 'PDF password (if required)', type: 'password', value: '' }
const localPdf = () => import('pdf-lib')
export const pdfResult = async (doc, filename, text) => ({ blob: new Blob([await doc.save({ updateFieldAppearances: false })], { type: 'application/pdf' }), filename, text })
const escapeHTML = string => string.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

async function fromFiles(files) {
  const { PDFDocument } = await localPdf()
  const dest = await PDFDocument.create()
  for (const file of requireFiles(files)) {
    const source = await PDFDocument.load(await bytes(file), { updateMetadata: false })
    const copied = await dest.copyPages(source, source.getPageIndices())
    copied.forEach(page => dest.addPage(page))
  }
  return dest
}

async function read(files) {
  const { PDFDocument } = await localPdf()
  const file = requireFiles(files)[0]
  return PDFDocument.load(await bytes(file), { updateMetadata: false })
}

export async function reading(file, values, run) {
  if (globalThis.__vipervoid_node?.readPdf) return globalThis.__vipervoid_node.readPdf(await bytes(file), values.password, run)
  const [reader, worker, assets] = await Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url'), import('./pdf-assets.js')])
  reader.GlobalWorkerOptions.workerSrc = worker.default
  const task = reader.getDocument({ data: await bytes(file), password: values.password, isEvalSupported: false, ...assets.pdfAssets })
  try {
    return await run(await task.promise)
  } finally {
    await task.destroy()
  }
}

export async function render(doc, index, resolution) {
  const page = await doc.getPage(index + 1)
  const viewport = page.getViewport({ scale: Number(resolution) / 72 })
  const surface = canvas(viewport.width, viewport.height)
  await page.render({ canvasContext: surface.getContext('2d'), viewport }).promise
  return surface
}

function region(surface, input) {
  const [x, y, w, h, ...rest] = input.split(',').map(Number)
  if (rest.length || ![x, y, w, h].every(Number.isFinite) || x < 0 || y < 0 || w <= 0 || h <= 0 || x + w > 100.000001 || y + h > 100.000001) throw new Error('Enter a region within the page, such as 10, 20, 30, 10.')
  return [surface.width * x / 100, surface.height * y / 100, surface.width * w / 100, surface.height * h / 100]
}

async function reconstructed(doc, indices) {
  if (!indices.length) throw new Error('The result needs at least one page.')
  const { PDFDocument } = await localPdf()
  const result = await PDFDocument.create()
  const copied = await result.copyPages(doc, indices)
  copied.forEach(page => result.addPage(page))
  return result
}

function pageOperation(id, title, description, fields, operation) {
  return pdf(id, title, description, fields, async (files, values) => {
    const doc = await read(files)
    const result = await operation(doc, values)
    return pdfResult(result || doc, `${stem(files[0].name)}-${id.replace(/^pdf-/, '')}.pdf`)
  })
}

function renderTool(id, title, fixed) {
  return pdf(id, title, 'Render selected pages into full-resolution raster images.', [pages, dpi, ...(fixed ? [] : [format]), password], (files, values) => reading(requireFiles(files)[0], values, async doc => {
    const type = fixed || values.format
    const result = []
    for (const index of selectPages(values.pages, doc.numPages)) {
      const surface = await render(doc, index, values.dpi)
      result.push([`page-${index + 1}.${type === 'jpeg' ? 'jpg' : type}`, await imageBlob(surface, type)])
    }
    if (result.length === 1) return { filename: result[0][0], blob: result[0][1] }
    return zipResult(result, 'pdf-pages.zip')
  }))
}

async function readText(doc, selected) {
  const records = []
  for (const index of selectPages(selected, doc.numPages)) {
    const content = await (await doc.getPage(index + 1)).getTextContent()
    let line = ''
    const lines = []
    for (const item of content.items) {
      if (!('str' in item)) continue
      line += item.str
      if (item.hasEOL) {
        lines.push(line)
        line = ''
      }
    }
    lines.push(line)
    records.push({ number: index + 1, text: lines.join('\n').trim() })
  }
  return records
}

const sizeOptions = { A4: [595.28, 841.89], A3: [841.89, 1190.55], A5: [419.53, 595.28], Letter: [612, 792], Legal: [612, 1008] }
const paper = select('paper', 'Page size', Object.keys(sizeOptions))
const angle = select('angle', 'Clockwise rotation', ['90', '180', '270', '0'])
const placement = select('position', 'Position', ['Bottom center', 'Bottom right', 'Top center', 'Top right', 'Center'])
function stamp(id, title, description, fields, label, styles = {}) {
  return pageOperation(id, title, description, [pages, ...fields], async (doc, values) => {
    const { StandardFonts, rgb, degrees } = await localPdf()
    const font = await doc.embedFont(StandardFonts.Helvetica)
    for (const index of selectPages(values.pages, doc.getPageCount())) {
      const page = doc.getPage(index)
      const { x, y, width, height } = page.getCropBox()
      let size = Number(values.fontSize || 12)
      const text = label(index, page, values)
      if (!text) continue
      if (styles.rotate) {
        const theta=styles.rotate*Math.PI/180, cos=Math.cos(theta), sin=Math.sin(theta)
        const extent=font.widthOfTextAtSize(text,size), ascent=font.heightAtSize(size,{descender:false})
        const fit=Math.min(1,width*.9/(Math.abs(extent*cos)+Math.abs(ascent*sin)),height*.9/(Math.abs(extent*sin)+Math.abs(ascent*cos)))
        size*=fit
        const left=x+width/2-(extent*cos-ascent*sin)*fit/2
        const bottom=y+height/2-(extent*sin+ascent*cos)*fit/2
        page.drawText(text,{x:left,y:bottom,size,font,color:rgb(.1,.1,.13),opacity:styles.opacity,rotate:degrees(styles.rotate)})
        continue
      }
      const wide = font.widthOfTextAtSize(text, size)
      const position = values.position || 'Center'
      const left = position.endsWith('right') ? width - wide - 24 : (width - wide) / 2
      const baseline = position.startsWith('Top') ? height - size - 24 : position.startsWith('Bottom') ? 24 : height / 2
      page.drawText(text, { x: x + left, y: y + baseline, font, size, color: rgb(0.1, 0.1, 0.13), ...styles })
    }
  })
}

async function imposition(source, width, height, sheets, columns, rows, margin = 12) {
  const { PDFDocument, degrees } = await localPdf()
  const dest = await PDFDocument.create()
  const cellWidth = (width - margin * 2) / columns, cellHeight = (height - margin * 2) / rows
  for (const sheet of sheets) {
    const page = dest.addPage([width, height])
    for (let slot = 0; slot < sheet.length; slot++) {
      const index = sheet[slot]
      if (index == null) continue
      const model = source.getPage(index)
      // Embedded pages need a content stream even when the source page is blank.
      model.drawRectangle({ width: 0, height: 0, opacity: 0 })
      const crop = model.getCropBox()
      const graphic = await dest.embedPage(model, { left: crop.x, bottom: crop.y, right: crop.x + crop.width, top: crop.y + crop.height })
      const rotation = (model.getRotation().angle % 360 + 360) % 360
      const turned = rotation === 90 || rotation === 270
      const [visibleWidth, visibleHeight] = turned ? [graphic.height, graphic.width] : [graphic.width, graphic.height]
      const scale = Math.min(cellWidth / visibleWidth, cellHeight / visibleHeight)
      const x = margin + (slot % columns) * cellWidth + (cellWidth - visibleWidth * scale) / 2
      const y = height - margin - (Math.floor(slot / columns) + 1) * cellHeight + (cellHeight - visibleHeight * scale) / 2
      const xOffset = rotation === 180 || rotation === 270 ? visibleWidth * scale : 0
      const yOffset = rotation === 90 || rotation === 180 ? visibleHeight * scale : 0
      page.drawPage(graphic, { x: x + xOffset, y: y + yOffset, xScale: scale, yScale: scale, rotate: degrees(-rotation) })
    }
  }
  return dest
}

const studioFields = [pages, angle, message, fontSize, num('x', 'Text left (pt)', 36, 0, 4000), num('y', 'Text bottom (pt)', 36, 0, 4000)]
async function studio(files, values) {
  const { degrees, StandardFonts } = await localPdf()
  const merged = await fromFiles(files)
  const doc = values.pages ? await reconstructed(merged, selectPages(values.pages, merged.getPageCount())) : merged
  const font = values.message ? await doc.embedFont(StandardFonts.Helvetica) : null
  for (const page of doc.getPages()) {
    page.setRotation(degrees((page.getRotation().angle + Number(values.angle)) % 360))
    if (font) page.drawText(values.message, { x: Number(values.x), y: Number(values.y), size: Number(values.fontSize), font })
  }
  return pdfResult(doc, 'edited.pdf')
}

export const pdfTools = [
  pdf('pdf-merge', 'Merge PDF', 'Combine PDF documents in the order selected.', [], async files => pdfResult(await fromFiles(requireFiles(files, 2)), 'merged.pdf')),
  pdf('pdf-studio', 'PDF Studio', 'Combine PDFs, select and order pages, rotate and place text.', [pages, { ...angle, value: '0' }, ...studioFields.slice(2)], studio),
  pdf('pdf-editor', 'PDF Editor', 'Select, order, rotate and add text to PDF pages.', [pages, { ...angle, value: '0' }, ...studioFields.slice(2)], studio),
  pdf('pdf-viewer', 'PDF Viewer', 'Preview a PDF using the browser’s document viewer.', [], async files => {
    const file = requireFiles(files)[0]
    return { blob: file.slice(0, file.size, 'application/pdf'), filename: file.name }
  }),
  pdf('pdf-presentation', 'PDF Presentation Mode', 'Render a presentation page to a full-resolution preview.', [{ ...pages, label: 'Slide number', value: '1' }, dpi, password], (files, values) => reading(requireFiles(files)[0], values, async doc => {
    const [first] = selectPages(values.pages, doc.numPages)
    return { blob: await imageBlob(await render(doc, first, values.dpi)), filename: `slide-${first + 1}.png` }
  })),
  pdf('pdf-split', 'Split PDF', 'Separate a PDF into ranges, individual pages, or groups of N pages.', [select('mode', 'Split mode', ['Ranges', 'Every page', 'Every N pages']), { ...pages, label: 'Ranges separated by semicolons', placeholder: '1-2; 3-5' }, num('group', 'Pages per group', 2, 1, 1000)], async (files, values) => {
    const doc = await read(files), count = doc.getPageCount(), length = Number(values.group)
    const indices = doc.getPageIndices()
    const groups = values.mode === 'Ranges' ? values.pages.split(';').map(input => selectPages(input, count)) : values.mode === 'Every page' ? indices.map(index => [index]) : Array.from({ length: Math.ceil(count / length) }, (_, index) => indices.slice(index * length, (index + 1) * length))
    const entries = []
    for (const group of groups) entries.push([`part-${entries.length + 1}.pdf`, await (await reconstructed(doc, group)).save()])
    return zipResult(entries, 'pdf-parts.zip')
  }),
  pageOperation('pdf-extract', 'Extract Pages', 'Copy selected pages into a new PDF.', [pages], (doc, values) => reconstructed(doc, selectPages(values.pages, doc.getPageCount()))),
  ...['pdf-delete-pages', 'pdf-delete-blank'].map((id, i) => pageOperation(id, i ? 'Remove Pages by Range' : 'Delete Pages', 'Remove the specified pages or ranges.', [pages], async (doc, values) => {
    if (!values.pages.trim()) throw new Error('Enter pages or ranges to remove.')
    const removed = new Set(selectPages(values.pages, doc.getPageCount()))
    const keep = doc.getPageIndices().filter(index => !removed.has(index))
    if (!keep.length) throw new Error('Keep at least one page.')
    for (let index = doc.getPageCount() - 1; index >= 0; index--) if (removed.has(index)) doc.removePage(index)
  })),
  ...['pdf-reorder', 'pdf-organizer'].map((id, i) => pageOperation(id, i ? 'Page Organizer' : 'Reorder Pages', 'Choose a new order using page numbers and ranges.', [pages], (doc, values) => reconstructed(doc, selectPages(values.pages, doc.getPageCount())))),
  pageOperation('pdf-rotate', 'Rotate Pages', 'Rotate selected pages relative to their current orientation.', [pages, angle], async (doc, values) => {
    const { degrees } = await localPdf()
    for (const index of new Set(selectPages(values.pages, doc.getPageCount()))) {
      const page = doc.getPage(index)
      page.setRotation(degrees((page.getRotation().angle + Number(values.angle)) % 360))
    }
  }),
  pageOperation('pdf-duplicate', 'Duplicate Pages', 'Insert a copy immediately after each selected page.', [pages], (doc, values) => {
    const selected = new Set(selectPages(values.pages, doc.getPageCount()))
    return reconstructed(doc, doc.getPageIndices().flatMap(index => selected.has(index) ? [index, index] : [index]))
  }),
  pageOperation('pdf-reverse', 'Reverse Pages', 'Reverse the document’s page order.', [], doc => reconstructed(doc, doc.getPageIndices().reverse())),
  pageOperation('pdf-extract-odd-even', 'Extract Odd or Even Pages', 'Save the odd or even page numbers into a new PDF.', [select('side', 'Pages', ['Odd', 'Even'])], (doc, values) => reconstructed(doc, doc.getPageIndices().filter(index => index % 2 === (values.side === 'Odd' ? 0 : 1)))),
  pdf('pdf-interleave', 'Merge Front & Back Scans', 'Alternate front and back pages from two scan files.', [select('back', 'Back file order', ['Forward', 'Reverse'])], async (files, values) => {
    const [front, back] = requireFiles(files, 2)
    const { PDFDocument } = await localPdf()
    const dest = await PDFDocument.create()
    const docs = await Promise.all([front, back].map(async file => PDFDocument.load(await bytes(file))))
    const [a, b] = await Promise.all(docs.map((doc, index) => dest.copyPages(doc, index === 1 && values.back === 'Reverse' ? doc.getPageIndices().reverse() : doc.getPageIndices())))
    for (let index = 0; index < Math.max(a.length, b.length); index++) {
      if (a[index]) dest.addPage(a[index])
      if (b[index]) dest.addPage(b[index])
    }
    return pdfResult(dest, 'interleaved.pdf')
  }),
  pdf('images-to-pdf', 'Images to PDF', 'Place each image on a PDF page in selection order.', [select('paper', 'Page size', ['Fit image', ...Object.keys(sizeOptions)]), num('margin', 'Margin (pt)', 0, 0, 250)], async (files, values) => {
    const { PDFDocument } = await localPdf()
    const doc = await PDFDocument.create()
    for (const file of requireFiles(files)) {
      const bitmap = await image(file)
      const surface = canvas(bitmap.naturalWidth, bitmap.naturalHeight)
      surface.getContext('2d').drawImage(bitmap, 0, 0)
      const photo = await doc.embedPng(await bytes(await imageBlob(surface)))
      const margin = Number(values.margin)
      const [width, height] = sizeOptions[values.paper] || [photo.width + margin * 2, photo.height + margin * 2]
      if (margin * 2 >= Math.min(width, height)) throw new Error('The margin leaves no room for the image.')
      const scale = Math.min((width - margin * 2) / photo.width, (height - margin * 2) / photo.height)
      doc.addPage([width, height]).drawImage(photo, { x: (width - photo.width * scale) / 2, y: (height - photo.height * scale) / 2, width: photo.width * scale, height: photo.height * scale })
    }
    return pdfResult(doc, 'images.pdf')
  }, { accept: ['image/*', '.svg'] }),
  renderTool('pdf-to-images', 'PDF to Images'),
  renderTool('pdf-to-png', 'PDF to PNG', 'png'),
  renderTool('pdf-to-jpg', 'PDF to JPG', 'jpeg'),
  renderTool('pdf-to-webp', 'PDF to WebP', 'webp'),
  pdf('pdf-screenshot', 'PDF Screenshot', 'Save a selected portion of a page as PNG.', [num('page', 'Page number', 1, 1, 10000), dpi, rectangles, password], (files, values) => reading(requireFiles(files)[0], values, async doc => {
    const [index] = selectPages(String(values.page), doc.numPages)
    const source = await render(doc, index, values.dpi)
    if (!values.rect.trim()) return { blob: await imageBlob(source), filename: 'page.png' }
    const [x, y, width, height] = region(source, values.rect)
    const crop = canvas(width, height)
    crop.getContext('2d').drawImage(source, x, y, width, height, 0, 0, crop.width, crop.height)
    return { blob: await imageBlob(crop), filename: 'page-selection.png' }
  })),
  pdf('pdf-redact', 'Redact PDF (secure)', 'Rebuild a PDF from redacted pixels, with an optional reconstructed selection layer on unmarked pages.', [pages, { ...dpi, value: 144 }, rectangles, password, { key: 'retainText', label: 'Rebuild selectable text on unmarked pages', type: 'checkbox', value: false }], (files, values) => reading(requireFiles(files)[0], values, async source => {
    const api = await localPdf()
    const dest = await api.PDFDocument.create()
    const plan = new Map()
    if (Array.isArray(values.redactions)) {
      for (const { page, rect } of values.redactions) {
        if (!Number.isInteger(page) || page < 0 || page >= source.numPages || typeof rect !== 'string') throw new Error('A redaction points to an invalid page or region.')
        if (!plan.has(page)) plan.set(page, [])
        plan.get(page).push(rect)
      }
    } else {
      for (const page of selectPages(values.pages, source.numPages)) plan.set(page, [values.rect])
    }
    if (!plan.size) throw new Error('Mark at least one region before exporting.')
    const retainText = values.retainText === true && plan.size < source.numPages
    const textLayer = retainText ? await import('./redaction-text.js') : null
    const writeLayer = textLayer ? await textLayer.newRedactionTextLayer(dest, api) : null
    const expected = new Map()
    for (let index = 0; index < source.numPages; index++) {
      const surface = await render(source, index, values.dpi)
      for (const rectangle of plan.get(index) || []) {
        const [x, y, width, height] = region(surface, rectangle)
        const ctx = surface.getContext('2d')
        ctx.fillStyle = '#000'
        ctx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(x + width) - Math.floor(x), Math.ceil(y + height) - Math.floor(y))
      }
      const sourcePage = await source.getPage(index + 1)
      const original = sourcePage.getViewport({ scale: 1 })
      const graphic = await dest.embedPng(await bytes(await imageBlob(surface)))
      const page = dest.addPage([original.width, original.height])
      page.drawImage(graphic, { x: 0, y: 0, width: original.width, height: original.height })
      if (writeLayer && !plan.has(index)) expected.set(index, await writeLayer(page, sourcePage, original, index + 1))
    }
    const result = await pdfResult(dest, 'redacted.pdf', retainText
      ? 'All pages were rebuilt from pixels. Unmarked pages have a reconstructed selectable text layer with approximate positions. Marked pages contain pixels only.'
      : 'All pages were flattened. Review the redacted areas before sharing.')
    if (textLayer) await reading(result.blob, {}, async verified => {
      for (let index = 0; index < verified.numPages; index++) {
        const actual = textLayer.textLayerContent(await (await verified.getPage(index + 1)).getTextContent())
        if (actual !== (expected.get(index) || '')) throw new Error(`Selectable text could not be verified on page ${index + 1}. Use the all-page flattening export.`)
      }
    })
    return result
  })),
  pdf('pdf-compress', 'Compress PDF', 'Optimize PDF object storage or rasterize scanned pages at your chosen resolution and quality.', [select('mode', 'Method', ['Preserve editable text', 'Rasterize pages']), { ...dpi, value: 110 }, num('quality', 'JPEG quality (%)', 66, 5, 100), password], async (files, values) => {
    const [file] = requireFiles(files)
    const result = values.mode === 'Preserve editable text' ? await pdfResult(await read(files), 'compressed.pdf') : await reading(file, values, async source => {
      const { PDFDocument } = await localPdf()
      const doc = await PDFDocument.create()
      for (let index = 0; index < source.numPages; index++) {
        const surface = await render(source, index, values.dpi)
        const viewport = (await source.getPage(index + 1)).getViewport({ scale: 1 })
        const graphic = await doc.embedJpg(await bytes(await imageBlob(surface, 'jpeg', Number(values.quality) / 100)))
        doc.addPage([viewport.width, viewport.height]).drawImage(graphic, { x: 0, y: 0, width: viewport.width, height: viewport.height })
      }
      return pdfResult(doc, 'compressed.pdf')
    })
    if (result.blob.size >= file.size) return { blob: file.slice(0, file.size, 'application/pdf'), filename: file.name, text: `Original retained. The generated copy was ${sizeLabel(result.blob.size)} and the original is ${sizeLabel(file.size)}.` }
    return { ...result, text: `${sizeLabel(file.size)} → ${sizeLabel(result.blob.size)} (${Math.round((1 - result.blob.size / file.size) * 100)}% smaller)` }
  }),
  pdf('pdf-to-text', 'PDF to Text', 'Extract each selected page’s embedded text layer.', [pages, password], (files, values) => reading(requireFiles(files)[0], values, async doc => {
    const text = (await readText(doc, values.pages)).map(page => page.text).join('\n\n')
    return { text, blob: new Blob([text], { type: 'text/plain' }), filename: 'document.txt' }
  })),
  pdf('pdf-to-html', 'PDF to HTML', 'Export selected pages’ extracted text as accessible HTML sections.', [pages, password], (files, values) => reading(requireFiles(files)[0], values, async doc => {
    const sections = (await readText(doc, values.pages)).map(page => `<section><h2>Page ${page.number}</h2><pre>${escapeHTML(page.text)}</pre></section>`)
    const text = `<!doctype html>\n<html lang="en"><meta charset="utf-8"><title>PDF text export</title><main>${sections.join('\n')}</main></html>`
    return { text, blob: new Blob([text], { type: 'text/html' }), filename: 'document.html' }
  })),
  pdf('pdf-word-counter', 'PDF Word Counter', 'Count words and characters in the embedded text by page.', [pages, password], (files, values) => reading(requireFiles(files)[0], values, async doc => {
    const segmenter = new Intl.Segmenter(undefined, { granularity: 'word' })
    const detail = (await readText(doc, values.pages)).map(({ number, text }) => [number, [...segmenter.segment(text)].filter(item => item.isWordLike).length, Array.from(text).length])
    const total = detail.reduce((sum, [, words, chars]) => [sum[0] + words, sum[1] + chars], [0, 0])
    return { text: [`${total[0]} words · ${total[1]} characters · ${Math.ceil(total[0] / 225)} min reading time`, ...detail.map(([page, words, chars]) => `Page ${page}\t${words} words\t${chars} characters`)].join('\n') }
  })),
  ...['pdf-page-counter', 'pdf-page-dimensions'].map((id, i) => pdf(id, i ? 'PDF Page Size & Orientation' : 'PDF Page Counter', 'Report page count, crop boxes, size and orientation.', [], async files => {
    const doc = await read(files)
    return { text: [`${doc.getPageCount()} pages`, ...doc.getPages().map((page, index) => {
      const { width, height } = page.getCropBox()
      const rotation = page.getRotation().angle
      const [visibleWidth, visibleHeight] = Math.abs(rotation % 180) === 90 ? [height, width] : [width, height]
      return `${index + 1}: ${width.toFixed(2)} × ${height.toFixed(2)} pt · ${visibleWidth > visibleHeight ? 'landscape' : visibleWidth < visibleHeight ? 'portrait' : 'square'} · ${rotation}°`
    })].join('\n') }
  })),
  ...['pdf-version', 'pdf-structure'].map((id, i) => pdf(id, i ? 'PDF Structure Inspector' : 'PDF Version Checker', 'Inspect PDF specification metadata, structure flags and page count.', [password], (files, values) => reading(requireFiles(files)[0], values, async doc => {
    const meta = await doc.getMetadata()
    const attachments = await doc.getAttachments()
    return { text: JSON.stringify({ pages: doc.numPages, bytes: meta.contentLength || files[0].size, attachments: Object.keys(attachments || {}), ...meta.info }, null, 2) }
  }))),
  pdf('pdf-inspector', 'PDF Metadata', 'Read document metadata or save updated values.', [field('title', 'New title'), field('author', 'New author'), field('subject', 'New subject'), field('keywords', 'New keywords separated by commas')], async (files, values) => {
    const doc = await read(files)
    if (values.title || values.author || values.subject || values.keywords) {
      if (values.title) doc.setTitle(values.title)
      if (values.author) doc.setAuthor(values.author)
      if (values.subject) doc.setSubject(values.subject)
      if (values.keywords) doc.setKeywords(values.keywords.split(',').map(value => value.trim()))
      return pdfResult(doc, 'metadata-edited.pdf')
    }
    return { text: JSON.stringify({ title: doc.getTitle(), author: doc.getAuthor(), subject: doc.getSubject(), keywords: doc.getKeywords(), creator: doc.getCreator(), producer: doc.getProducer(), created: doc.getCreationDate(), modified: doc.getModificationDate() }, null, 2) }
  }),
  pageOperation('pdf-remove-metadata', 'Remove PDF Metadata', 'Remove the document information dictionary and catalog XMP metadata.', [], async doc => {
    const { PDFName, PDFRef } = await localPdf()
    const remove = new Set()
    if (doc.context.trailerInfo.Info instanceof PDFRef) remove.add(doc.context.trailerInfo.Info)
    delete doc.context.trailerInfo.Info
    for (const [ref, object] of doc.context.enumerateIndirectObjects()) {
      const dictionary = object.dict || object
      if (typeof dictionary.delete !== 'function') continue
      const metadata = dictionary.get(PDFName.of('Metadata'))
      if (metadata instanceof PDFRef) remove.add(metadata)
      if (dictionary.get(PDFName.of('Type'))?.toString() === '/Metadata') remove.add(ref)
      dictionary.delete(PDFName.of('Metadata'))
    }
    for (const ref of remove) doc.context.delete(ref)
  }),
  pdf('pdf-attachments', 'PDF Attachment Extractor', 'Download embedded files from a PDF.', [password], (files, values) => reading(requireFiles(files)[0], values, async doc => {
    const attachments = Object.values(await doc.getAttachments() || {})
    if (!attachments.length) return { text: 'This PDF contains no attachments.' }
    if (attachments.length === 1) return { blob: new Blob([attachments[0].content]), filename: attachments[0].filename }
    return zipResult(attachments.map(item => [item.filename, item.content]), 'pdf-attachments.zip')
  })),
  pageOperation('pdf-flatten', 'Flatten PDF Form', 'Turn AcroForm fields into fixed page content.', [], doc => doc.getForm().flatten()),
  stamp('pdf-watermark', 'Add Watermark', 'Add diagonal text to the selected pages.', [message, { ...fontSize, value: 36 }], (_, __, values) => values.message, { opacity: 0.3, rotate: 30 }),
  stamp('pdf-page-numbers', 'Add Page Numbers', 'Stamp page numbers with placement and a customizable label.', [field('pattern', 'Pattern ({page})', '{page}'), placement, fontSize], (index, _, values) => values.pattern.replaceAll('{page}', String(index + 1))),
  stamp('pdf-header-footer', 'PDF Header & Footer', 'Stamp a custom repeating header or footer.', [field('pattern', 'Text ({page} inserts page number)', 'Page {page}'), placement, fontSize], (index, _, values) => values.pattern.replaceAll('{page}', String(index + 1))),
  stamp('pdf-add-date', 'Add Date to PDF', 'Stamp a date on selected pages.', [{ key: 'date', label: 'Date', type: 'date', value: '' }, placement, fontSize], (_, __, values) => values.date || new Date().toLocaleDateString()),
  stamp('pdf-bates', 'Bates Numbering', 'Stamp padded sequential Bates identifiers onto pages.', [field('prefix', 'Prefix', 'DOC-'), num('start', 'Starting number', 1, 0, 99999999), num('padding', 'Minimum digits', 6, 1, 12), placement, fontSize], (index, _, values) => values.prefix + String(Number(values.start) + index).padStart(Number(values.padding), '0')),
  stamp('pdf-sign', 'Sign PDF', 'Place a typed, drawn or uploaded signature appearance on selected pages.', [field('message', 'Signature text'), placement, fontSize], (_, __, values) => values.message),
  stamp('pdf-annotate', 'PDF Annotator', 'Highlight text, draw on pages and export the visible marks.', [message, placement, fontSize], (_, __, values) => values.message),
  pdf('pdf-crop', 'Crop PDF', 'Trim page margins manually or detect whitespace around visible page content.', [pages, select('mode', 'Crop mode', ['Manual margins', 'Detect whitespace']), num('padding', 'Automatic crop padding (pt)', 12, 0, 144), ...['left', 'top', 'right', 'bottom'].map(side => num(side, `${side[0].toUpperCase()}${side.slice(1)} trim (pt)`, 18, 0, 1000))], async (files, values) => {
    const doc = await read(files)
    const indices = new Set(selectPages(values.pages, doc.getPageCount()))
    if (values.mode === 'Detect whitespace') {
      await reading(files[0], values, async source => {
        for (const index of indices) {
          const model = await source.getPage(index + 1)
          const viewport = model.getViewport({ scale: 1 })
          const surface = await render(source, index, 72)
          const { width, height } = surface
          const data = surface.getContext('2d').getImageData(0, 0, width, height).data
          let left = width, right = -1, top = height, bottom = -1
          for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
            const offset = (y * width + x) * 4
            if (data[offset + 3] < 32 || Math.min(data[offset], data[offset + 1], data[offset + 2]) >= 245) continue
            left = Math.min(left, x); right = Math.max(right, x)
            top = Math.min(top, y); bottom = Math.max(bottom, y)
          }
          if (right < 0) continue
          const padding = Number(values.padding)
          const [x1, y1] = viewport.convertToPdfPoint(Math.max(0, left - padding), Math.max(0, top - padding))
          const [x2, y2] = viewport.convertToPdfPoint(Math.min(width, right + padding + 1), Math.min(height, bottom + padding + 1))
          doc.getPage(index).setCropBox(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1))
        }
      })
      return pdfResult(doc, 'cropped.pdf')
    }
    for (const index of indices) {
      const page = doc.getPage(index)
      const box = page.getCropBox()
      const width = box.width - Number(values.left) - Number(values.right)
      const height = box.height - Number(values.top) - Number(values.bottom)
      if (width <= 0 || height <= 0) throw new Error(`Trimming removes all of page ${index + 1}.`)
      page.setCropBox(box.x + Number(values.left), box.y + Number(values.bottom), width, height)
    }
    return pdfResult(doc, 'cropped.pdf')
  }),
  pageOperation('pdf-margins', 'Add Margins to PDF', 'Increase page size and add space around existing content.', [pages, num('margin', 'Margin (pt)', 24, 0, 500)], (doc, values) => {
    const margin = Number(values.margin)
    for (const index of new Set(selectPages(values.pages, doc.getPageCount()))) {
      const page = doc.getPage(index)
      const box = page.getMediaBox(), crop = page.getCropBox()
      page.setMediaBox(box.x - margin, box.y - margin, box.width + margin * 2, box.height + margin * 2)
      page.setCropBox(crop.x - margin, crop.y - margin, crop.width + margin * 2, crop.height + margin * 2)
    }
  }),
  pageOperation('pdf-resize', 'Resize PDF Pages', 'Scale each page onto a standard paper size.', [paper], (doc, values) => imposition(doc, ...sizeOptions[values.paper], doc.getPageIndices().map(index => [index]), 1, 1, 0)),
  pageOperation('pdf-n-up', 'N-up PDF (Pages per Sheet)', 'Arrange several pages on each printable sheet.', [paper, select('grid', 'Layout', ['2 × 1', '2 × 2', '2 × 3', '3 × 3', '4 × 4'])], (doc, values) => {
    const [columns, rows] = values.grid.split(' × ').map(Number)
    const perSheet = columns * rows, indices = doc.getPageIndices()
    const sheets = Array.from({ length: Math.ceil(indices.length / perSheet) }, (_, index) => indices.slice(index * perSheet, (index + 1) * perSheet))
    return imposition(doc, ...sizeOptions[values.paper], sheets, columns, rows)
  }),
  pageOperation('pdf-booklet', 'PDF Booklet Maker', 'Impose two pages per side in booklet order for duplex printing.', [paper], (doc, values) => {
    const count = doc.getPageCount(), padded = Math.ceil(count / 4) * 4
    const sides = []
    for (let front = 0, back = padded - 1; front < back; front += 2, back -= 2) {
      sides.push([back, front], [front + 1, back - 1])
    }
    const [height, width] = sizeOptions[values.paper]
    return imposition(doc, width, height, sides.map(side => side.map(index => index < count ? index : null)), 2, 1)
  }),
  pdf('text-to-pdf', 'Text to PDF', 'Create a paginated PDF from plain text.', [paper, num('fontSize', 'Font size (pt)', 12, 6, 40)], async (files, values, input) => {
    const content = files.length ? await files[0].text() : input
    if (!content.trim()) throw new Error('Enter text or choose a text file.')
    const { PDFDocument, StandardFonts } = await localPdf()
    const doc = await PDFDocument.create(), font = await doc.embedFont(StandardFonts.Helvetica)
    const size = Number(values.fontSize), [width, height] = sizeOptions[values.paper], margin = 44, leading = size * 1.45
    let page = doc.addPage([width, height]), y = height - margin
    for (const paragraph of content.replace(/\r\n?/g, '\n').replaceAll('\t', '    ').split('\n')) {
      let line = ''
      const lines = []
      for (const char of paragraph) {
        if (font.widthOfTextAtSize(line + char, size) > width - margin * 2) {
          const split = line.lastIndexOf(' ')
          if (split > 0) {
            lines.push(line.slice(0, split))
            line = line.slice(split + 1)
          } else {
            lines.push(line)
            line = ''
          }
        }
        line += char
      }
      lines.push(line)
      for (const row of lines) {
        if (y < margin) {
          page = doc.addPage([width, height])
          y = height - margin
        }
        page.drawText(row, { x: margin, y, size, font })
        y -= leading
      }
    }
    return pdfResult(doc, 'document.pdf')
  }, { accept: ['.txt', 'text/plain'], input: 'both' }),
]

