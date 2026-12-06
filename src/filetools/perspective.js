import { canvas } from './shared.js'

export const fullImageCorners = [[0, 0], [1, 0], [1, 1], [0, 1]]
const names = ['Top left', 'Top right', 'Bottom right', 'Bottom left']
const clamp = value => Math.max(0, Math.min(1, value))

export function normalizeCorners(points) {
  if (!Array.isArray(points) || points.length !== 4 || points.some(point => !Array.isArray(point) || point.length !== 2 || point.some(value => !Number.isFinite(value) || value < 0 || value > 1))) {
    throw new Error('Set four valid perspective corners within the image.')
  }
  for (let index = 0; index < 4; index++) {
    const [a, b, c] = [points[index], points[(index + 1) % 4], points[(index + 2) % 4]]
    const cross = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])
    if (cross < .00001) throw new Error('Keep the four perspective corners in order and away from each other.')
  }
  return points
}

export function rectifyImage(bitmap, corners) {
  if (!corners) return bitmap
  const points = normalizeCorners(corners)
  if (points.every(([x, y], index) => x === fullImageCorners[index][0] && y === fullImageCorners[index][1])) return bitmap
  const sourceWidth = bitmap.naturalWidth, sourceHeight = bitmap.naturalHeight
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = points.map(([x, y]) => [x * sourceWidth, y * sourceHeight])
  const width = Math.max(1, Math.round((Math.hypot(x1 - x0, y1 - y0) + Math.hypot(x2 - x3, y2 - y3)) / 2))
  const height = Math.max(1, Math.round((Math.hypot(x3 - x0, y3 - y0) + Math.hypot(x2 - x1, y2 - y1)) / 2))
  if (sourceWidth * sourceHeight + width * height > 48_000_000) throw new Error('The perspective correction requires a smaller source image or selection.')

  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3
  const dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3
  const determinant = dx1 * dy2 - dx2 * dy1
  const g = (dx3 * dy2 - dx2 * dy3) / determinant, h = (dx1 * dy3 - dx3 * dy1) / determinant
  const a = x1 - x0 + g * x1, b = x3 - x0 + h * x3
  const d = y1 - y0 + g * y1, e = y3 - y0 + h * y3
  const source = canvas(sourceWidth, sourceHeight), read = source.getContext('2d', { willReadFrequently: true })
  read.drawImage(bitmap, 0, 0)
  const data = read.getImageData(0, 0, sourceWidth, sourceHeight).data
  const result = canvas(width, height), ctx = result.getContext('2d'), warped = ctx.createImageData(width, height)
  for (let y = 0; y < height; y++) {
    const v = (y + .5) / height
    for (let x = 0; x < width; x++) {
      const u = (x + .5) / width, denominator = g * u + h * v + 1
      const px = Math.min(sourceWidth - 1, Math.max(0, (a * u + b * v + x0) / denominator - .5))
      const py = Math.min(sourceHeight - 1, Math.max(0, (d * u + e * v + y0) / denominator - .5))
      const ix = Math.floor(px), iy = Math.floor(py), wx = px - ix, wy = py - iy
      const p = (iy * sourceWidth + ix) * 4
      const right = ix + 1 < sourceWidth ? 4 : 0
      const bottom = iy + 1 < sourceHeight ? sourceWidth * 4 : 0
      const w0 = (1 - wx) * (1 - wy) * data[p + 3], w1 = wx * (1 - wy) * data[p + right + 3]
      const w2 = (1 - wx) * wy * data[p + bottom + 3], w3 = wx * wy * data[p + right + bottom + 3]
      const alpha = w0 + w1 + w2 + w3, at = (y * width + x) * 4
      warped.data[at + 3] = alpha
      if (!alpha) continue
      for (let channel = 0; channel < 3; channel++) {
        warped.data[at + channel] = (w0 * data[p + channel] + w1 * data[p + right + channel] + w2 * data[p + bottom + channel] + w3 * data[p + right + bottom + channel]) / alpha
      }
    }
  }
  ctx.putImageData(warped, 0, 0)
  return result
}

export function perspectiveEditor(container, source, current, update) {
  const dialog = document.createElement('dialog')
  dialog.className = 'file-perspective-dialog'
  dialog.setAttribute('aria-label', 'Correct perspective')
  const title = document.createElement('h2')
  title.textContent = 'Correct perspective'
  const description = document.createElement('p')
  description.textContent = 'Drag the four corners to outline the area to straighten. Arrow keys move a focused corner.'
  const stage = document.createElement('div')
  stage.className = 'file-perspective-stage'
  const image = document.createElement('img')
  image.src = source
  image.alt = 'Original image for perspective correction'
  image.draggable = false
  const lines = canvas(1000, 1000)
  const pen = lines.getContext('2d')
  const status = document.createElement('output')
  status.setAttribute('aria-live', 'polite')
  const toolbar = document.createElement('div')
  toolbar.className = 'button-row'
  let corners = structuredClone(current || fullImageCorners)
  let drag
  const handles = names.map((name, index) => {
    const handle = document.createElement('button')
    handle.type = 'button'
    handle.textContent = String(index + 1)
    handle.setAttribute('aria-label', name + ' perspective corner')
    handle.className = 'file-perspective-handle'
    handle.addEventListener('pointerdown', event => {
      if (event.button !== 0) return
      drag = index
      handle.setPointerCapture(event.pointerId)
      event.preventDefault()
    })
    handle.addEventListener('pointermove', event => {
      if (drag !== index) return
      const bounds = stage.getBoundingClientRect()
      corners[index] = [clamp((event.clientX - bounds.left) / bounds.width), clamp((event.clientY - bounds.top) / bounds.height)]
      repaint()
    })
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) handle.addEventListener(type, () => { drag = undefined })
    handle.addEventListener('keydown', event => {
      const moves = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
      if (!moves[event.key]) return
      event.preventDefault()
      const amount = event.shiftKey ? .05 : .01
      corners[index] = corners[index].map((value, axis) => clamp(value + moves[event.key][axis] * amount))
      repaint()
    })
    return handle
  })
  function action(label, invoke) {
    const button = document.createElement('button')
    button.className = 'button'
    button.type = 'button'
    button.textContent = label
    button.addEventListener('click', invoke)
    return button
  }
  const apply = action('Apply perspective', () => {
    update(normalizeCorners(corners))
    dialog.close()
  })
  apply.classList.add('primary')
  toolbar.append(action('Reset corners', () => { corners = structuredClone(fullImageCorners); repaint() }), action('Cancel', () => dialog.close()), apply)
  stage.append(image, lines, ...handles)
  dialog.append(title, description, stage, status, toolbar)
  dialog.addEventListener('close', () => dialog.remove(), { once: true })
  container.append(dialog)
  dialog.showModal()
  repaint()

  function repaint() {
    pen.clearRect(0, 0, lines.width, lines.height)
    pen.strokeStyle = '#f7cdff'
    pen.lineWidth = 5
    pen.beginPath()
    corners.forEach(([x, y], index) => {
      handles[index].style.left = x * 100 + '%'
      handles[index].style.top = y * 100 + '%'
      pen[index ? 'lineTo' : 'moveTo'](x * lines.width, y * lines.height)
    })
    pen.closePath()
    pen.stroke()
    try {
      normalizeCorners(corners)
      apply.disabled = false
      status.value = 'Corners ready'
    } catch (error) {
      apply.disabled = true
      status.value = error.message
    }
  }
}

