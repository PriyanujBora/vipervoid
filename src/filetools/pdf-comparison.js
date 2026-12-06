import { canvas, imageBlob, num, register, requireFiles, select } from './shared.js'
import { reading, render } from './pdf.js'

const pdf = register('PDF', ['.pdf', 'application/pdf'])
const modes = ['Side by side', 'Overlay', 'Blink', 'Difference']

function background(surface) {
  const ctx = surface.getContext('2d')
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, surface.width, surface.height)
  return ctx
}

export function comparePixels(one, two, tolerance = 16) {
  const width = Math.max(one?.width || 0, two?.width || 0)
  const height = Math.max(one?.height || 0, two?.height || 0)
  if (width * height > 24_000_000) throw new Error('Reduce the resolution to compare these large PDF pages.')
  const difference = canvas(width, height)
  const a = one?.getContext('2d').getImageData(0, 0, one.width, one.height).data
  const b = two?.getContext('2d').getImageData(0, 0, two.width, two.height).data
  const ctx = difference.getContext('2d'), image = ctx.createImageData(width, height)
  let changed = 0
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const containsA = !!one && x < one.width && y < one.height, containsB = !!two && x < two.width && y < two.height
    const ai = containsA ? (y * one.width + x) * 4 : -1, bi = containsB ? (y * two.width + x) * 4 : -1
    const diff = containsA !== containsB ? 255 : containsA ? Math.max(Math.abs(a[ai] - b[bi]), Math.abs(a[ai + 1] - b[bi + 1]), Math.abs(a[ai + 2] - b[bi + 2])) : 0
    const at = (y * width + x) * 4
    const visible = diff > tolerance
    changed += Number(visible)
    image.data[at] = visible ? 230 : 255
    image.data[at + 1] = visible ? Math.max(23, 190 - diff * .6) : 255
    image.data[at + 2] = visible ? Math.max(42, 180 - diff * .5) : 255
    image.data[at + 3] = 255
  }
  ctx.putImageData(image, 0, 0)
  return { difference, changed, pixels: width * height, score: changed / (width * height) * 100 }
}

async function comparePage(first, second, index, dpi, tolerance) {
  if (!Number.isInteger(index) || index < 0 || index >= Math.max(first.numPages, second.numPages)) throw new Error('Choose a page in either PDF.')
  const [one, two] = await Promise.all([index < first.numPages ? render(first, index, dpi) : null, index < second.numPages ? render(second, index, dpi) : null])
  return { one, two, ...comparePixels(one, two, tolerance) }
}

function composite(pair, mode, opacity = .5, blink = 1) {
  const { one, two, difference } = pair
  if (mode === 'Difference') return difference
  if (mode === 'Side by side') {
    const w1 = one?.width || difference.width, w2 = two?.width || difference.width
    const output = canvas(w1 + w2 + 12, difference.height)
    const draw = background(output)
    if (one) draw.drawImage(one, 0, 0)
    if (two) draw.drawImage(two, w1 + 12, 0)
    draw.fillStyle = '#b8bdc9'
    draw.fillRect(w1, 0, 12, output.height)
    return output
  }
  const output = canvas(difference.width, difference.height), draw = background(output)
  if (mode === 'Blink') {
    const frame = blink ? two : one
    if (frame) draw.drawImage(frame, 0, 0)
  } else {
    if (one) draw.drawImage(one, 0, 0)
    const second = canvas(output.width, output.height)
    const layer = background(second)
    if (two) layer.drawImage(two, 0, 0)
    draw.globalAlpha = opacity
    draw.drawImage(second, 0, 0)
  }
  return output
}

function resultText(pair, page) {
  return `Page ${page} · ${pair.score.toFixed(2)}% changed · ${pair.changed} of ${pair.pixels} pixels${!pair.one || !pair.two ? ' · Missing page in one input' : ''}`
}

const password = key => ({ key, label: key === 'password' ? 'First PDF password' : 'Second PDF password', type: 'password', value: '' })
const fields = [
  num('page', 'Page number', 1, 1, 10000),
  num('dpi', 'Resolution (DPI)', 96, 36, 230),
  select('mode', 'View', modes),
  num('tolerance', 'Pixel tolerance', 16, 0, 64),
  num('opacity', 'Overlay opacity (%)', 50, 0, 100),
  password('password'),
  password('secondPassword'),
]

export const comparisonTool = pdf('pdf-compare', 'Compare PDFs', 'Inspect synchronized pages with side-by-side, overlay, blink and scored differences.', fields, (files, values) => {
  const [first, second] = requireFiles(files, 2)
  return reading(first, values, a => reading(second, { password: values.secondPassword || values.password }, async b => {
    const page = Number(values.page)
    const pair = await comparePage(a, b, page - 1, values.dpi, Number(values.tolerance))
    return { blob: await imageBlob(composite(pair, values.mode, Number(values.opacity) / 100)), filename: 'comparison.png', text: resultText(pair, page) }
  }))
})

export function comparisonWorkspace() {
  return (container, context) => {
    const [first, second] = context.files
    const bar = document.createElement('div'), stage = document.createElement('div'), scores = document.createElement('ol')
    const status = document.createElement('output'), detail = document.createElement('output')
    bar.className = 'button-row'
    bar.style.flexWrap = 'wrap'
    status.setAttribute('aria-live', 'polite')
    function action(name, run) {
      const node = document.createElement('button')
      node.textContent = name
      node.className = 'button'
      node.type = 'button'
      node.addEventListener('click', run)
      return node
    }
    function field(name, type, value, min, max) {
      const input = document.createElement(type === 'select' ? 'select' : 'input'), label = document.createElement('label')
      label.className = 'input-label'
      if (type === 'select') {
        for (const option of value) input.add(new Option(option))
      } else {
        input.type = type
        input.value = value
        if (min !== undefined) input.min = min
        if (max !== undefined) input.max = max
      }
      label.append(name, input)
      bar.append(label)
      return input
    }
    bar.append(action('Choose PDFs', context.pickFiles))
    container.append(bar, status, detail, stage, scores)
    if (!first || !second) {
      status.value = 'Choose two PDF documents.'
      return
    }
    const style = document.createElement('style')
    style.textContent = `
      .pdf-compare-sides { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; }
      .pdf-compare-pane { overflow:auto; height: min(58vh, 600px); min-height:200px; border:1px solid #8b859688; background:#fff; }
      .pdf-compare-pane canvas { display:block; max-width:none; }
      .pdf-compare-single { overflow:auto; max-height:62vh; }
      .pdf-compare-single canvas { display:block; max-width:100%; height:auto; }
    `
    container.append(style)
    const page = field('Page', 'number', 1, 1)
    const resolution = field('Resolution (DPI)', 'number', 96, 36, 180)
    const view = field('Comparison view', 'select', modes)
    const opacity = field('Overlay opacity (%)', 'range', 50, 0, 100)
    const tolerance = field('Pixel tolerance', 'number', 16, 0, 64)
    const sync = field('Synchronize scrolling', 'checkbox', '')
    sync.checked = true
    const pass = field('First PDF password', 'password', ''), pass2 = field('Second PDF password', 'password', '')
    const previous = action('Previous page', () => show(Number(page.value) - 1))
    const next = action('Next page', () => show(Number(page.value) + 1))
    const reopen = action('Open PDFs with passwords', () => open())
    const analyze = action('Score all pages', scoreAll)
    const stop = action('Pause blink', () => {
      playing = !playing
      stop.textContent = playing ? 'Pause blink' : 'Resume blink'
      paint()
    })
    const save = action('Download comparison PNG', async () => {
      if (!pair) return
      try {
        const blob = await imageBlob(composite(pair, view.value, Number(opacity.value) / 100, blink))
        context.setResult({ blob, filename: 'comparison.png', text: resultText(pair, Number(page.value)) })
        context.remember()
      } catch (error) {
        context.setError(error.message)
      }
    })
    bar.append(previous, next, reopen, analyze, stop, save)
    let a, b, pair, released, disposed = false, epoch = 0, revision = 0, scoreRevision = 0, playing = true, blink = 0, timer
    const cache = new Map()
    page.addEventListener('change', () => show(Number(page.value)))
    view.addEventListener('change', paint)
    opacity.addEventListener('input', paint)
    resolution.addEventListener('change', resetScores)
    tolerance.addEventListener('change', resetScores)
    pass.addEventListener('keydown', event => { if (event.key === 'Enter') open() })
    pass2.addEventListener('keydown', event => { if (event.key === 'Enter') open() })
    open()

    function options() {
      return [Math.max(36, Math.min(180, Number(resolution.value) || 96)), Math.max(0, Math.min(64, Number(tolerance.value) || 0))]
    }
    function invalidateScores() {
      scoreRevision++
      scores.replaceChildren()
      detail.value = ''
      cache.clear()
    }
    function resetScores() {
      invalidateScores()
      analyze.disabled = !a || !b
      show(Number(page.value))
    }
    function open() {
      released?.()
      const token = ++epoch, waiting = new Promise(resolve => { released = resolve })
      a = b = pair = undefined
      invalidateScores()
      paint()
      analyze.disabled = previous.disabled = next.disabled = true
      status.value = 'Opening PDFs…'
      context.setError('')
      reading(first, { password: pass.value }, one => reading(second, { password: pass2.value || pass.value }, async two => {
        if (disposed || token !== epoch) return
        a = one
        b = two
        page.max = Math.max(a.numPages, b.numPages)
        analyze.disabled = false
        show(Number(page.value))
        await waiting
      })).catch(error => {
        if (!disposed && token === epoch) {
          status.value = ''
          context.setError(error.message)
        }
      })
    }
    function getPage(index, dpi, tolerance) {
      const key = [index, dpi, tolerance].join(':')
      if (cache.has(key)) return cache.get(key)
      const work = comparePage(a, b, index, dpi, tolerance)
      cache.set(key, work)
      if (cache.size > 4) cache.delete(cache.keys().next().value)
      work.catch(() => { if (cache.get(key) === work) cache.delete(key) })
      return work
    }
    async function show(value) {
      if (!a || !b) return
      const count = Math.max(a.numPages, b.numPages)
      const number = Math.max(1, Math.min(count, Math.floor(value) || 1))
      page.value = number
      previous.disabled = number <= 1
      next.disabled = number >= count
      const token = ++revision, source = epoch
      pair = undefined
      paint()
      status.value = `Comparing page ${number}…`
      try {
        const result = await getPage(number - 1, ...options())
        if (disposed || token !== revision || source !== epoch) return
        pair = result
        status.value = resultText(pair, number)
        paint()
      } catch (error) {
        if (!disposed && token === revision && source === epoch) context.setError(error.message)
      }
    }
    function sides() {
      stage.className = 'pdf-compare-sides'
      const panes = [pair.one, pair.two].map((source, index) => {
        const card = document.createElement('section'), heading = document.createElement('p'), view = document.createElement('div')
        heading.textContent = index ? second.name : first.name
        view.className = 'pdf-compare-pane'
        view.tabIndex = 0
        view.setAttribute('aria-label', index ? 'Second PDF page' : 'First PDF page')
        if (source) view.append(source)
        else view.textContent = 'No corresponding page'
        card.append(heading, view)
        stage.append(card)
        return view
      })
      const remembered = new Map()
      for (const [index, pane] of panes.entries()) pane.addEventListener('scroll', () => {
        const expected = remembered.get(pane)
        if (expected && Math.abs(expected[0] - pane.scrollLeft) < 2 && Math.abs(expected[1] - pane.scrollTop) < 2) {
          remembered.delete(pane)
          return
        }
        if (!sync.checked) return
        const remote = panes[1 - index]
        const x = pane.scrollLeft / Math.max(1, pane.scrollWidth - pane.clientWidth) * (remote.scrollWidth - remote.clientWidth)
        const y = pane.scrollTop / Math.max(1, pane.scrollHeight - pane.clientHeight) * (remote.scrollHeight - remote.clientHeight)
        remembered.set(remote, [x, y])
        remote.scrollTo(x, y)
      })
    }
    function paint() {
      clearInterval(timer)
      stage.replaceChildren()
      stop.hidden = view.value !== 'Blink' || !pair
      opacity.parentElement.hidden = view.value !== 'Overlay'
      sync.parentElement.hidden = view.value !== 'Side by side'
      save.disabled = !pair
      if (!pair) return
      if (view.value === 'Side by side') {
        sides()
        return
      }
      stage.className = 'pdf-compare-single'
      const draw = () => {
        const surface = composite(pair, view.value, Number(opacity.value) / 100, blink)
        surface.setAttribute('aria-label', view.value === 'Blink' ? (blink ? 'Second PDF blink frame' : 'First PDF blink frame') : 'PDF comparison preview')
        stage.replaceChildren(surface)
      }
      draw()
      if (view.value === 'Blink' && playing) timer = setInterval(() => {
        blink = 1 - blink
        draw()
      }, 650)
    }
    async function scoreAll() {
      if (!a || !b) return
      analyze.disabled = true
      const token = ++scoreRevision, [dpi, tolerance] = options(), count = Math.max(a.numPages, b.numPages)
      scores.replaceChildren()
      try {
        for (let index = 0; index < count && token === scoreRevision && !disposed; index++) {
          detail.value = `Scoring page ${index + 1} of ${count}…`
          const result = await getPage(index, dpi, tolerance)
          if (disposed || token !== scoreRevision) return
          const item = document.createElement('li')
          item.append(action(resultText(result, index + 1), () => show(index + 1)))
          scores.append(item)
        }
        if (!disposed && token === scoreRevision) detail.value = `Scored ${count} pages at ${dpi} DPI`
      } catch (error) {
        if (!disposed && token === scoreRevision) context.setError(error.message)
      } finally {
        if (!disposed && token === scoreRevision) analyze.disabled = false
      }
    }
    return () => {
      disposed = true
      clearInterval(timer)
      cache.clear()
      released?.()
    }
  }
}

