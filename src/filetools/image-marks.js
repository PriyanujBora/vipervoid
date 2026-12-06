import { canvas } from './shared.js'

const extent = (mark, width, height) => {
  const [first, last] = [mark.points[0], mark.points.at(-1)]
  return [Math.min(first[0], last[0]) * width, Math.min(first[1], last[1]) * height, Math.abs(last[0] - first[0]) * width, Math.abs(last[1] - first[1]) * height]
}

export function renderMarks(surface, marks = [], draft = false) {
  const { width, height } = surface, ctx = surface.getContext('2d')
  for (const mark of marks) {
    const [left, top, w, h] = extent(mark, width, height)
    const [[x1, y1], [x2, y2]] = [mark.points[0], mark.points.at(-1)].map(([x, y]) => [x * width, y * height])
    const thickness = Math.max(1, Number(mark.weight) * width / 1000)
    ctx.save()
    ctx.strokeStyle = ctx.fillStyle = mark.color
    ctx.lineCap = ctx.lineJoin = 'round'
    ctx.lineWidth = thickness
    switch (mark.kind) {
      case 'Redact':
        ctx.fillStyle = '#000'
        ctx.fillRect(Math.floor(left), Math.floor(top), Math.ceil(left + w) - Math.floor(left), Math.ceil(top + h) - Math.floor(top))
        break
      case 'Highlight':
        ctx.globalAlpha = .35
        ctx.fillRect(left, top, w, h)
        break
      case 'Pixelate':
        if (draft) {
          ctx.setLineDash([4, 4])
          ctx.strokeRect(left, top, w, h)
        } else if (w >= 1 && h >= 1) {
          const block = Math.max(4, thickness * 2)
          const pixels = canvas(w / block, h / block)
          pixels.getContext('2d').drawImage(surface, left, top, w, h, 0, 0, pixels.width, pixels.height)
          ctx.imageSmoothingEnabled = false
          ctx.drawImage(pixels, left, top, w, h)
        }
        break
      case 'Rectangle':
      case 'Box':
        if (w && h) ctx.strokeRect(left, top, w, h)
        break
      case 'Ellipse':
        if (w && h) {
          ctx.beginPath()
          ctx.ellipse(left + w / 2, top + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2)
          ctx.stroke()
        }
        break
      case 'Text':
        ctx.font = `700 ${Math.max(thickness * 5, width / 55)}px system-ui, sans-serif`
        ctx.textBaseline = 'top'
        ctx.fillText(mark.text, x1, y1, Math.max(1, width - x1))
        break
      case 'Arrow':
        if (x1 !== x2 || y1 !== y2) {
          const angle = Math.atan2(y2 - y1, x2 - x1), offset = Math.max(6, thickness * 4)
          ctx.beginPath()
          ctx.moveTo(x1, y1)
          ctx.lineTo(x2, y2)
          ctx.lineTo(x2 - offset * Math.cos(angle - .48), y2 - offset * Math.sin(angle - .48))
          ctx.moveTo(x2, y2)
          ctx.lineTo(x2 - offset * Math.cos(angle + .48), y2 - offset * Math.sin(angle + .48))
          ctx.stroke()
        }
        break
      default:
        ctx.beginPath()
        ctx.moveTo(x1, y1)
        for (const [x, y] of mark.points) ctx.lineTo(x * width, y * height)
        ctx.stroke()
    }
    ctx.restore()
  }
  return surface
}

export function closestMark(marks, x, y) {
  for (let index = marks.length - 1; index >= 0; index--) {
    const [left, top, width, height] = extent(marks[index], 1, 1), tolerance = .024
    if (x >= left - tolerance && x <= left + width + tolerance && y >= top - tolerance && y <= top + height + tolerance) return index
  }
  return -1
}

export function attachMarks(stage, preview, values, changed, kinds) {
  const toolbar = document.createElement('div')
  toolbar.className = 'button-row file-mark-toolbar'
  const paint = document.createElement('canvas')
  paint.setAttribute('aria-label', 'Image markup canvas')
  paint.tabIndex = 0
  const mode = document.createElement('select')
  mode.setAttribute('aria-label', 'Markup tool')
  for (const kind of kinds) mode.add(new Option(kind, kind))
  const ink = document.createElement('input')
  ink.type = 'color'
  ink.value = '#e33356'
  ink.setAttribute('aria-label', 'Mark color')
  const thickness = document.createElement('input')
  thickness.type = 'number'
  thickness.min = '1'
  thickness.max = '80'
  thickness.value = '6'
  thickness.setAttribute('aria-label', 'Mark thickness')
  const text = document.createElement('input')
  text.type = 'text'
  text.value = 'Text'
  text.setAttribute('aria-label', 'Mark text')
  text.hidden = true
  mode.addEventListener('change', () => { text.hidden = mode.value !== 'Text' })
  toolbar.append(mode, ink, thickness, text)
  const surface = document.createElement('div')
  surface.className = 'file-mark-stage'
  stage.replaceChildren(surface)
  surface.append(preview, paint)
  values.marks ||= []
  let active, moving, current = true
  function refreshDraft() {
    const rect = paint.getBoundingClientRect()
    paint.width = Math.max(1, Math.round(rect.width))
    paint.height = Math.max(1, Math.round(rect.height))
    if (active) renderMarks(paint, [active], true)
    if (moving?.draft) renderMarks(paint, [moving.draft], true)
  }
  function coords(event) {
    const rect = paint.getBoundingClientRect()
    return [Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)), Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height))]
  }
  paint.addEventListener('pointerdown', event => {
    if (!current || event.button !== 0) return
    const point = coords(event)
    if (mode.value === 'Eraser') {
      const index = closestMark(values.marks, ...point)
      if (index >= 0) {
        values.marks.splice(index, 1)
        changed()
      }
      return
    }
    if (mode.value === 'Select & move') {
      const index = closestMark(values.marks, ...point)
      if (index < 0) return
      moving = { index, origin: point }
    } else {
      active = { kind: mode.value, points: [point], color: ink.value, weight: Math.max(1, Math.min(80, Number(thickness.value))), text: text.value }
    }
    paint.setPointerCapture(event.pointerId)
    refreshDraft()
  })
  paint.addEventListener('pointermove', event => {
    const point = coords(event)
    if (moving) {
      const original = values.marks[moving.index]
      const dx = point[0] - moving.origin[0], dy = point[1] - moving.origin[1]
      const clamp = n => Math.min(1, Math.max(0, n))
      moving.draft = { ...original, points: original.points.map(([x, y]) => [clamp(x + dx), clamp(y + dy)]) }
    } else if (active) {
      if (active.kind === 'Brush') active.points.push(point)
      else active.points[1] = point
    } else return
    refreshDraft()
  })
  paint.addEventListener('pointerup', event => {
    if (moving?.draft) {
      values.marks[moving.index] = moving.draft
      changed()
    } else if (active) {
      if (active.kind === 'Brush') active.points.push(coords(event))
      else active.points[1] = coords(event)
      if (active.points.length === 1 || active.points.some(point => point[0] !== active.points[0][0] || point[1] !== active.points[0][1]) || active.kind === 'Text') {
        values.marks.push(active)
        changed()
      }
    }
    moving = active = undefined
    refreshDraft()
  })
  paint.addEventListener('pointercancel', () => {
    moving = active = undefined
    refreshDraft()
  })
  return { toolbar, setEnabled(enabled) { current = enabled; paint.hidden = !enabled }, getMode: () => mode.value }
}

