import { reading, render } from './pdf.js'

function btn(name, click) {
  const node = document.createElement('button')
  node.className = 'button'
  node.type = 'button'
  node.textContent = name
  node.addEventListener('click', click)
  return node
}
function field(label, control) {
  const node = document.createElement('label')
  node.className = 'input-label'
  node.append(label, control)
  return node
}
function input(type) {
  const node = document.createElement('input')
  node.type = type
  return node
}
const clamp = (value, min = 0, max = 100) => Math.max(min, Math.min(max, value))
const asRect = ([x, y, w, h]) => [clamp(x), clamp(y), Math.min(w, 100 - clamp(x)), Math.min(h, 100 - clamp(y))]

export async function markedText(page, text) {
  const viewport = page.getViewport({ scale: 1 })
  const { items } = await page.getTextContent()
  const content = [], spans = []
  let offset = 0
  for (const item of items) {
    const string = item.str?.trim().toLocaleLowerCase()
    if (!string) continue
    if (content.length) offset++
    content.push(string)
    spans.push({ item, from: offset, to: offset + string.length })
    offset += string.length
  }
  const all = content.join(' '), selected = new Set()
  for (let match = all.indexOf(text); match >= 0; match = all.indexOf(text, match + Math.max(1, text.length))) {
    for (const span of spans) if (span.to > match && span.from < match + text.length) selected.add(span.item)
  }
  const convert = viewport.convertToViewportPoint.bind(viewport)
  const rectangles = []
  for (const { transform: [a, b, c, d, x, y], width, height } of selected) {
    const angle = Math.atan2(b || -c, a || d)
    const along = [Math.cos(angle) * width, Math.sin(angle) * width]
    const size = Math.max(height, Math.hypot(c, d))
    const up = [-Math.sin(angle) * size, Math.cos(angle) * size]
    const [xx, yy] = [x + along[0], y + along[1]]
    const corners = [convert(x, y), convert(xx, yy), convert(x + up[0], y + up[1]), convert(xx + up[0], yy + up[1])]
    const horizontal = corners.map(point => point[0]), vertical = corners.map(point => point[1])
    const left = clamp((Math.min(...horizontal) - 3) / viewport.width * 100)
    const top = clamp((Math.min(...vertical) - 3) / viewport.height * 100)
    const right = clamp((Math.max(...horizontal) + 3) / viewport.width * 100)
    const bottom = clamp((Math.max(...vertical) + size * .35 + 3) / viewport.height * 100)
    if (right > left && bottom > top) rectangles.push([left, top, right - left, bottom - top])
  }
  return rectangles
}

export function secureRedaction(tool) {
  return (container, context) => {
    const toolbar = document.createElement('div'), status = document.createElement('output')
    const stage = document.createElement('div'), viewport = document.createElement('div'), regionLayer = document.createElement('div')
    const pageInput = input('number'), password = input('password'), query = input('search')
    const profiles = document.createElement('select'), list = document.createElement('ol')
    toolbar.className = 'button-row file-redact-toolbar'
    pageInput.min = pageInput.value = '1'
    password.autocomplete = 'off'
    const style = document.createElement('style')
    style.textContent = `
      .file-redact-toolbar { flex-wrap: wrap; }
      .file-redact-view { max-width: 100%; max-height: 70vh; overflow: auto; }
      .file-redact-sheet { width: fit-content; max-width: 100%; position: relative; }
      .file-redact-sheet canvas { display: block; max-width: 100%; height: auto; }
      .file-redact-layer { position: absolute; inset: 0; touch-action: none; cursor: crosshair; }
      .file-redact-box { position: absolute; pointer-events: none; background: #050608; }
      .file-redact-box-draft { background: #d2205377; border: 1px dashed #a20940; }
      .file-redact-list { display: flex; flex-wrap: wrap; gap: 8px; padding: 0; }
      .file-redact-list li { list-style: none; display: flex; align-items: center; gap: 4px; }
    `
    stage.className = 'file-redact-view'
    viewport.className = 'file-redact-sheet'
    regionLayer.className = 'file-redact-layer'
    regionLayer.setAttribute('aria-label', 'Draw a rectangle to redact')
    list.className = 'file-redact-list'
    status.setAttribute('aria-live', 'polite')
    for (const dpi of [150, 200, 300]) profiles.add(new Option(`${dpi} DPI`, String(dpi)))
    toolbar.append(btn('Choose PDF', context.pickFiles))
    container.append(style, toolbar, status, stage, list)
    const file = context.files.at(-1)
    if (!file) return

    let doc, ended = false, index = 0, draw, version = 0, sourceToken = 0
    let release, searching = false
    const marks = []
    const retainText = input('checkbox')
    const previous = btn('Previous page', () => show(index - 1)), next = btn('Next page', () => show(index + 1))
    const reopen = btn('Open with password', () => open())
    const find = btn('Mark text', async () => {
      const term = query.value.trim().toLocaleLowerCase()
      if (!doc || !term || searching) return
      const target = index, expected = sourceToken
      searching = true
      find.disabled = true
      try {
        const page = await doc.getPage(target + 1)
        const results = await markedText(page, term)
        if (ended || sourceToken !== expected) return
        for (const coordinates of results) addMark(target, coordinates)
        if (target === index) refresh()
        status.textContent = results.length ? `Marked ${results.length} text ${results.length === 1 ? 'run' : 'runs'} on page ${target + 1}.` : `No matching selectable text on page ${target + 1}.`
      } catch (error) {
        if (!ended) context.setError(error.message)
      } finally {
        searching = false
        find.disabled = !doc
      }
    })
    const save = btn('Export redacted PDF', async () => {
      save.disabled = true
      status.textContent = 'Flattening pages and rebuilding the PDF…'
      try {
        const redactions = marks.map(({ page, location }) => ({ page, rect: location.join(',') }))
        const result = await tool.run({ files: [file], values: { dpi: profiles.value, password: password.value, redactions, retainText: retainText.checked } })
        if (!ended) {
          status.textContent = 'Redacted PDF ready'
          context.setResult(result)
          context.remember()
        }
      } catch (error) {
        if (!ended) context.setError(error.message)
      } finally {
        save.disabled = marks.length === 0
      }
    })
    save.classList.add('primary')
    toolbar.append(previous, field('Page', pageInput), next, field('Find text on this page', query), find, field('Password', password), reopen, field('Resolution', profiles), field('Rebuild selectable text on unmarked pages', retainText), save)
    const hint = document.createElement('p')
    hint.textContent = 'Draw a box or mark matching text. Export rebuilds every page from pixels and removes source links, forms, attachments, and hidden objects. Optional selectable text comes only from unmarked pages. Its positions are approximate, and the export requires supported glyphs.'
    toolbar.after(hint)
    const manual = document.createElement('details')
    const summary = document.createElement('summary')
    summary.textContent = 'Enter a region by coordinates'
    manual.append(summary)
    const coordsForm = document.createElement('form')
    coordsForm.className = 'field-grid'
    const coordsInputs = ['Left (%)', 'Top (%)', 'Width (%)', 'Height (%)'].map((label, i) => {
      const control = input('number')
      Object.assign(control, { min: i < 2 ? '0' : '0.01', max: '100', step: 'any', required: true, value: i < 2 ? '0' : '10' })
      coordsForm.append(field(label, control))
      return control
    })
    const addRegion = document.createElement('button')
    addRegion.className = 'button'
    addRegion.type = 'submit'
    addRegion.textContent = 'Add region to this page'
    coordsForm.append(addRegion)
    coordsForm.onsubmit = event => {
      event.preventDefault()
      if (!doc) return
      const [x, y, width, height] = coordsInputs.map(el => el.valueAsNumber)
      if (x + width > 100 || y + height > 100) {
        context.setError('The region must fit within the page. Reduce the width or height.')
        return
      }
      context.setError('')
      addMark(index, [x, y, width, height])
      refresh()
    }
    manual.append(coordsForm)
    hint.after(manual)
    stage.append(viewport)
    pageInput.addEventListener('change', () => show(Number(pageInput.value) - 1))
    query.addEventListener('keydown', event => { if (event.key === 'Enter') find.click() })
    password.addEventListener('keydown', event => { if (event.key === 'Enter') reopen.click() })
    function coords(event) {
      const box = regionLayer.getBoundingClientRect()
      return [clamp((event.clientX - box.left) / box.width * 100), clamp((event.clientY - box.top) / box.height * 100)]
    }
    const toRect = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])]
    regionLayer.addEventListener('pointerdown', event => {
      if (!doc || event.button !== 0) return
      const position = coords(event)
      draw = { from: position, to: position }
      regionLayer.setPointerCapture(event.pointerId)
      refreshBoxes()
    })
    regionLayer.addEventListener('pointermove', event => {
      if (!draw) return
      draw.to = coords(event)
      refreshBoxes()
    })
    regionLayer.addEventListener('pointerup', event => {
      if (!draw) return
      const cart = toRect(draw.from, coords(event))
      draw = undefined
      if (cart[2] > .1 && cart[3] > .1) addMark(index, cart)
      refresh()
    })
    regionLayer.addEventListener('pointercancel', () => {
      draw = undefined
      refreshBoxes()
    })

    function box(location, draft) {
      const [left, top, width, height] = location
      const node = document.createElement('span')
      node.className = 'file-redact-box' + (draft ? ' file-redact-box-draft' : '')
      Object.assign(node.style, { left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` })
      return node
    }
    function addMark(page, rectangle) {
      const location = asRect(rectangle)
      if (!marks.some(mark => mark.page === page && mark.location.every((value, i) => value === location[i]))) marks.push({ page, location })
    }
    function refreshBoxes() {
      const boxes = marks.filter(mark => mark.page === index).map(mark => box(mark.location))
      if (draw) boxes.push(box(toRect(draw.from, draw.to), true))
      regionLayer.replaceChildren(...boxes)
    }
    function refresh() {
      refreshBoxes()
      list.replaceChildren()
      let count = 0
      for (const [position, mark] of marks.entries()) {
        if (mark.page !== index) continue
        const item = document.createElement('li')
        item.textContent = `Region ${++count}`
        const remove = btn('Remove', () => {
          marks.splice(position, 1)
          refresh()
        })
        remove.setAttribute('aria-label', `Remove region ${count}`)
        item.append(remove)
        list.append(item)
      }
      save.disabled = marks.length === 0
      status.textContent = doc ? `Page ${index + 1} of ${doc.numPages} · ${count} marked here · ${marks.length} total` : 'Open a PDF to begin.'
    }
    function show(page) {
      if (!doc || !Number.isFinite(page)) return
      index = Math.min(doc.numPages - 1, Math.max(0, Math.floor(page)))
      pageInput.value = index + 1
      pageInput.max = doc.numPages
      previous.disabled = index === 0
      next.disabled = index === doc.numPages - 1
      const token = ++version
      viewport.replaceChildren()
      status.textContent = `Rendering page ${index + 1}…`
      render(doc, index, 116).then(surface => {
        if (ended || version !== token) return
        viewport.replaceChildren(surface, regionLayer)
        refresh()
      }).catch(error => { if (!ended && version === token) context.setError(error.message) })
    }
    function open() {
      release?.()
      doc = undefined
      version++
      const token = ++sourceToken
      const waiting = new Promise(resolve => { release = resolve })
      previous.disabled = next.disabled = find.disabled = save.disabled = true
      status.textContent = 'Opening PDF…'
      context.setError('')
      reading(file, { password: password.value }, async input => {
        if (ended || sourceToken !== token) return
        doc = input
        find.disabled = false
        show(index)
        await waiting
      }).catch(error => {
        if (!ended && sourceToken === token) {
          status.textContent = ''
          context.setError(error.message)
        }
      })
    }
    open()
    return () => {
      ended = true
      release?.()
    }
  }
}

