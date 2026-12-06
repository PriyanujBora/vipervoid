import { pdf, pdfResult, pdfTools, reading } from './pdf.js'
import { comparisonTool } from './pdf-comparison.js'
import { bytes, canvas, field, imageBlob, num, requireFiles, select, selectPages, sizeLabel, zipResult } from './shared.js'

const pass = { key: 'password', label: 'PDF password', type: 'password', value: '' }
const range = field('pages', 'Pages or ranges', '', 'All pages, or 1, 3-5')

function pageImage(image) {
  if (!image?.width || !image.height) return undefined
  const surface = canvas(image.width, image.height), ctx = surface.getContext('2d')
  if (image.bitmap) {
    ctx.drawImage(image.bitmap, 0, 0)
    return surface
  }
  const { data, width, height } = image
  if (!data) return undefined
  const output = ctx.createImageData(width, height)
  const pixels = width * height
  for (let index = 0; index < pixels; index++) {
    const offset = index * 4
    if (data.length === pixels * 4) {
      output.data[offset] = data[offset]
      output.data[offset + 1] = data[offset + 1]
      output.data[offset + 2] = data[offset + 2]
      output.data[offset + 3] = data[offset + 3]
    } else if (data.length === pixels * 3) {
      output.data[offset] = data[index * 3]
      output.data[offset + 1] = data[index * 3 + 1]
      output.data[offset + 2] = data[index * 3 + 2]
      output.data[offset + 3] = 255
    } else if (data.length === Math.ceil(width / 8) * height) {
      const x = index % width, y = Math.floor(index / width)
      const value = (data[y * Math.ceil(width / 8) + (x >> 3)] & (128 >> (x % 8))) ? 255 : 0
      output.data.fill(value, offset, offset + 3)
      output.data[offset + 3] = 255
    } else return undefined
  }
  ctx.putImageData(output, 0, 0)
  return surface
}

function pdfAsset(page, key) {
  const cache = key.startsWith('g_') ? page.commonObjs : page.objs
  if (cache.has(key)) return Promise.resolve(cache.get(key))
  return new Promise(resolve => {
    const wait = setTimeout(() => resolve(undefined), 2000)
    cache.get(key, value => {
      clearTimeout(wait)
      resolve(value)
    })
  })
}

async function packageXML(file, match) {
  const { unzip } = await import('fflate')
  let expanded = 0
  const output = await new Promise((resolve, reject) => {
    bytes(file).then(data => unzip(data, { filter(info) {
      if (!match.test(info.name)) return false
      expanded += info.originalSize
      return expanded <= 48 * 1024 ** 2
    } }, (error, contents) => error ? reject(error) : resolve(contents))).catch(reject)
  })
  if (expanded > 48 * 1024 ** 2) throw new Error('Selected document XML exceeds 48 MiB.')
  return Object.entries(output).map(([name, data]) => [name, new DOMParser().parseFromString(new TextDecoder().decode(data), 'application/xml')])
}
const asTextPdf = (input, values) => pdfTools.find(item => item.id === 'text-to-pdf').run({ text: input, values })
async function htmlText(raw) {
  const opts = { FORBID_TAGS: ['img', 'video', 'audio', 'style', 'iframe', 'object', 'embed', 'script', 'link'], FORBID_ATTR: ['src', 'srcset', 'style'] }
  const root = globalThis.__vipervoid_node?.sanitizeHtml
    ? new DOMParser().parseFromString(globalThis.__vipervoid_node.sanitizeHtml(raw, opts), 'text/html').body
    : (await import('dompurify')).default.sanitize(raw, { RETURN_DOM: true, ...opts })
  for (const el of root.querySelectorAll('h1,h2,h3,h4,h5,h6,p,li,pre,tr,td,th,blockquote,br')) {
    if (el.matches('li')) el.prepend('• ')
    if (el.matches('td,th')) el.append(' ')
    else el.append('\n')
  }
  return root.textContent.replace(/\n{3,}/g, '\n\n').trim()
}

export const pdfExtra = [
  pdf('pdf-size-analyzer', 'PDF Size Analyzer', 'Group stored PDF objects by dictionary type and show the largest streams.', [], async files => {
    const [file] = requireFiles(files)
    const { PDFDocument, PDFName, PDFRawStream, PDFDict } = await import('pdf-lib')
    const doc = await PDFDocument.load(await bytes(file), { updateMetadata: false })
    const counts = new Map(), streams = []
    for (const [ref, value] of doc.context.enumerateIndirectObjects()) {
      const dict = value instanceof PDFRawStream ? value.dict : value instanceof PDFDict ? value : null
      const type = dict?.get(PDFName.of('Subtype')) || dict?.get(PDFName.of('Type'))
      const label = type?.toString().slice(1) || (value instanceof PDFRawStream ? 'Other streams' : 'Other objects')
      const size = value instanceof PDFRawStream ? value.getContentsSize() : value.sizeInBytes()
      const current = counts.get(label) || [0, 0]
      current[0]++
      current[1] += size
      counts.set(label, current)
      if (value instanceof PDFRawStream) streams.push({ size, ref: String(ref), label })
    }
    return { text: [`File: ${sizeLabel(file.size)} · ${doc.getPageCount()} pages`, 'Object estimates include decoded object records and stored stream bytes.', ...[...counts].sort((a, b) => b[1][1] - a[1][1]).map(([type, [count, size]]) => `${type}: ${count} · ${sizeLabel(size)}`), '', 'Largest streams', ...streams.sort((a, b) => b.size - a.size).slice(0, 12).map(({ size, ref, label }) => `${ref} · ${label} · ${sizeLabel(size)}`)].join('\n') }
  }),
  pdf('pdf-fonts', 'PDF Font Inspector', 'List font names, font types and embedded font programs.', [], async files => {
    const [file] = requireFiles(files)
    const { PDFDocument, PDFName, PDFDict } = await import('pdf-lib')
    const doc = await PDFDocument.load(await bytes(file), { updateMetadata: false })
    const name = key => PDFName.of(key), rows = []
    for (const [ref, value] of doc.context.enumerateIndirectObjects()) {
      if (!(value instanceof PDFDict) || value.get(name('Type'))?.toString() !== '/Font') continue
      const descriptor = value.lookupMaybe(name('FontDescriptor'), PDFDict)
      const embedded = ['FontFile', 'FontFile2', 'FontFile3'].some(key => descriptor?.has(name(key)))
      rows.push(`${ref}\t${value.get(name('BaseFont')) || 'Unnamed font'}\t${value.get(name('Subtype')) || ''}\t${embedded ? 'Font program embedded' : 'No direct font program'}`)
    }
    return { text: rows.join('\n') || 'No font dictionaries found.' }
  }),
  pdf('pdf-color-space', 'PDF Color Space Inspector', 'Report image color spaces and page annotation types.', [pass], async (files, values) => {
    const [file] = requireFiles(files)
    const { PDFDocument, PDFName, PDFDict, PDFRawStream } = await import('pdf-lib')
    const doc = await PDFDocument.load(await bytes(file), { updateMetadata: false })
    const rows = []
    for (const [ref, value] of doc.context.enumerateIndirectObjects()) {
      const dict = value instanceof PDFRawStream ? value.dict : value instanceof PDFDict ? value : null
      const subtype = dict?.get(PDFName.of('Subtype'))?.toString()
      if (subtype === '/Image') rows.push(`${ref}\tImage\t${dict.get(PDFName.of('ColorSpace')) || 'Not specified'}`)
      else if (dict?.get(PDFName.of('Type'))?.toString() === '/Annot') rows.push(`${ref}\tAnnotation\t${subtype || 'Not specified'}`)
    }
    return { text: rows.join('\n') || 'No image color spaces or typed annotations found.' }
  }),
  pdf('pdf-images', 'Extract PDF Images', 'Recover embedded raster images as individual PNGs.', [range, pass], (files, values) => reading(requireFiles(files)[0], values, async source => {
    const { OPS } = await import('pdfjs-dist')
    const results = []
    for (const index of selectPages(values.pages, source.numPages)) {
      const page = await source.getPage(index + 1), ops = await page.getOperatorList()
      const seen = new Set()
      for (const [operation, code] of ops.fnArray.entries()) {
        const [argument] = ops.argsArray[operation] || []
        if (![OPS.paintImageXObject, OPS.paintInlineImageXObject, OPS.paintImageXObjectRepeat].includes(code) || !argument || seen.has(argument)) continue
        seen.add(argument)
        const graphic = pageImage(typeof argument === 'string' ? await pdfAsset(page, argument) : argument)
        if (graphic) results.push([`page-${index + 1}-image-${results.length + 1}.png`, await imageBlob(graphic)])
      }
    }
    if (!results.length) return { text: 'No extractable embedded raster images found in the selected pages.' }
    if (results.length === 1) return { filename: results[0][0], blob: results[0][1] }
    return zipResult(results, 'embedded-images.zip', 0)
  })),
  comparisonTool,
  pdf('markdown-to-pdf', 'Markdown to PDF', 'Extract readable Markdown content and paginate it into a selectable-text PDF.', [], async (files, values, text) => {
    const input = files.length ? await files[0].text() : text
    const { marked } = await import('marked')
    return asTextPdf(await htmlText(await marked.parse(input)), values)
  }, { accept: ['.md', '.markdown', 'text/markdown'], input: 'both' }),
  pdf('html-to-pdf', 'HTML to PDF', 'Extract readable HTML text and paginate it into a text PDF.', [], async (files, values, text) => {
    return asTextPdf(await htmlText(files.length ? await files[0].text() : text), values)
  }, { accept: ['.html', '.htm', 'text/html'], input: 'both' }),
  pdf('docx-to-pdf', 'Word to PDF', 'Preserve the visual Word layout or export selectable paragraphs.', [select('layout','Export mode',['Visual layout','Selectable text'])], async (files, values) => {
    if(values.layout!=='Selectable text'){
      if (globalThis.__vipervoid_node_active) throw new Error('Visual layout requires a browser DOM renderer; pass option layout="Selectable text" in Node.')
      return (await import('./office-layout.js')).officeLayout(requireFiles(files)[0],'docx')
    }
    const documents = await packageXML(requireFiles(files)[0], /^word\/document\.xml$/)
    if (!documents.length) throw new Error('The archive does not contain a DOCX document.')
    const [, xml] = documents[0]
    const paragraphs = Array.from(xml.getElementsByTagNameNS('*', 'p'), node => Array.from(node.getElementsByTagNameNS('*', 't'), text => text.textContent).join(''))
    return asTextPdf(paragraphs.join('\n'), values)
  }, { accept: ['.docx'] }),
  pdf('pptx-to-pdf', 'PowerPoint to PDF', 'Preserve slide layouts, images and common charts or extract selectable text.', [select('layout','Export mode',['Visual layout','Selectable text']),num('size', 'Text-only font size (pt)', 18, 8, 35)], async (files, values) => {
    if(values.layout!=='Selectable text'){
      if (globalThis.__vipervoid_node_active) throw new Error('Visual layout requires a browser DOM renderer; pass option layout="Selectable text" in Node.')
      return (await import('./office-layout.js')).officeLayout(requireFiles(files)[0],'pptx')
    }
    const slides = await packageXML(requireFiles(files)[0], /^ppt\/slides\/slide\d+\.xml$/)
    if (!slides.length) throw new Error('The archive does not contain PowerPoint slides.')
    slides.sort(([a], [b]) => Number(a.match(/(\d+)\.xml/)[1]) - Number(b.match(/(\d+)\.xml/)[1]))
    const { PDFDocument, StandardFonts } = await import('pdf-lib')
    const doc = await PDFDocument.create(), font = await doc.embedFont(StandardFonts.Helvetica)
    const size = Number(values.size)
    for (const [, xml] of slides) {
      const content = Array.from(xml.getElementsByTagNameNS('*', 'p'), node => Array.from(node.getElementsByTagNameNS('*', 't'), text => text.textContent).join('')).filter(Boolean).join('\n\n')
      const paragraph = content.replace(/[\u0000-\u0009\u000B-\u001F]/g, '')
      const columns = Math.floor((960 - 96) / (size * .65)), limit = Math.floor((540 - 100) / (size * 1.3))
      const lines = paragraph.split('\n').flatMap(line => line.match(new RegExp(`.{1,${columns}}`, 'gu')) || [''])
      for (let offset = 0; offset < lines.length; offset += limit) {
        const page = doc.addPage([960, 540])
        page.drawText(lines.slice(offset, offset + limit).join('\n'), { x: 48, y: 492, size, font, lineHeight: size * 1.3 })
      }
    }
    return pdfResult(doc, 'slides.pdf')
  }, { accept: ['.pptx'] }),
]


