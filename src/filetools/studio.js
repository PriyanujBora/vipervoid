import { pdfResult, pdfTools, reading, render } from './pdf.js'
import { bytes, canvas, image, imageBlob, settings } from './shared.js'
import { attachMarks, renderMarks } from './image-marks.js'
import { exportProject, importProject } from './image-project.js'
import { markedText } from './redaction.js'
import { perspectiveEditor } from './perspective.js'
import { photoCropDialog } from './photo-crop-dialog.js'
import { photoAdjustmentGroups } from './image-adjustments.js'
import { mountPresetTabs } from '../tool-presets.js'

function applyStudioStyles(container) {
  const styles = document.createElement('style')
  styles.textContent = `
    .file-studio-stage { display: grid; place-items: safe center; overflow: auto; min-height: 0; max-height: 70vh; }
    .file-studio-stage .preview { max-width: 100%; max-height: 66vh; object-fit: contain; }
    .file-studio-stage canvas.preview { max-width: none; max-height: none; }
    .file-mark-stage { display: block; position: relative; max-width: 100%; }
    .file-mark-stage img { display: block; }
    .file-mark-stage canvas { position: absolute; inset: 0; width: 100%; height: 100%; cursor: crosshair; touch-action: none; }
    .file-mark-toolbar { flex-wrap: wrap; }
    .file-mark-toolbar select, .file-mark-toolbar input { max-width: 100%; }
    .file-perspective-dialog { color-scheme: light dark; width: min(94vw, 900px); max-height: 94vh; }
    .file-perspective-stage { position:relative; display:table; margin:18px auto; max-width:100%; }
    .file-perspective-stage img { display:block; max-width: min(100%, 78vw); max-height:62vh; }
    .file-perspective-stage canvas { position:absolute; inset:0; width:100%; height:100%; pointer-events:none; }
    .file-perspective-handle { position:absolute; transform:translate(-50%,-50%); width:26px; height:26px; padding:0; border:2px solid white; border-radius:50%; background:#47218a; color:white; cursor:grab; touch-action:none; }
    .file-perspective-dialog output { display:block; margin-bottom:8px; }
    .file-compression-compare { position:relative; max-width:100%; width:fit-content; touch-action:pan-y; }
    .file-compression-compare img { display:block; background: repeating-conic-gradient(#fff 0 25%, #d9dce4 0 50%) 0 0 / 18px 18px; }
    .file-compression-compare .file-compression-source { position:absolute; inset:0; width:100%; height:100%; object-fit:fill; }
    .file-compression-divider { position:absolute; inset-block:0; width:2px; background:white; box-shadow:0 0 3px #000; transform:translateX(-50%); pointer-events:none; }
    .file-compression-divider::after { content:'↔'; position:absolute; top:50%; left:50%; transform:translate(-50%,-50%); padding:4px 7px; border-radius:12px; background:white; color:#241b36; }
    .file-studio-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 175px), 1fr)); gap: 12px; }
    .file-studio-tile { display: grid; align-content: start; gap: 8px; border: 1px solid currentColor; border-radius: 12px; padding: 8px; min-width: 0; overflow-wrap: anywhere; }
    .file-studio-tile .button-row { flex-wrap: wrap; }
    .file-studio-tile .button { padding: 4px 8px; font-size: .8rem; }
    .file-studio-thumb { height: 132px; display: grid; place-items: center; overflow: hidden; background: rgb(127 127 127 / .13); border-radius: 7px; }
    .file-studio-thumb img { max-width: 115px; max-height: 115px; object-fit: contain; }
    .file-photo-adjust { margin-block: .7rem; padding: .35rem .7rem; border: 1px solid currentColor; border-radius: 8px; }
    .file-photo-adjust summary { cursor: pointer; font-weight: 650; }
    .file-photo-adjust .field-grid { margin-block: .6rem .3rem; }
    .file-photo-adjustment { display: grid; grid-template-columns: minmax(0, 1fr) 3ch; align-items: end; gap: .45rem; }
    .file-photo-adjustment input { min-width: 0; width: 100%; }
    .file-photo-adjustment output { text-align: end; font-variant-numeric: tabular-nums; }
    .file-page-dialog { width: min(96vw, 920px); max-height: 92vh; padding: 16px; border: 1px solid currentColor; border-radius: 12px; color-scheme: light dark; }
    .file-page-dialog .button-row { flex-wrap: wrap; }
    .file-page-dialog .preview { max-height: 65vh; }
  `
  container.append(styles)
}

function button(label, work) {
  const element = document.createElement('button')
  element.type = 'button'
  element.className = 'button'
  element.textContent = label
  element.addEventListener('click', work)
  return element
}
function label(text, input) {
  const element = document.createElement('label')
  element.className = 'input-label'
  element.append(text, input)
  return element
}
function line(className = '') {
  const element = document.createElement('div')
  element.className = className
  return element
}
function control(field, current) {
  const input = document.createElement(field.type === 'select' || field.type === 'textarea' ? field.type : 'input')
  if (input.tagName === 'SELECT') {
    for (const item of field.options) {
      const value = typeof item === 'object' ? item.value : item
      input.add(new Option(typeof item === 'object' ? item.label : item, value))
    }
  } else if (input.tagName === 'INPUT') {
    input.type = field.type
    for (const attribute of ['min', 'max', 'step', 'placeholder']) if (field[attribute] !== undefined) input.setAttribute(attribute, field[attribute])
  }
  input.value = current ?? field.value ?? ''
  return input
}

function comparison(stage, after, originalUrl) {
  const stack = line('file-compression-compare')
  const before = document.createElement('img'), divider = document.createElement('span'), slider = document.createElement('input')
  before.className = 'file-compression-source'
  before.alt = 'Original'
  before.src = originalUrl
  before.draggable = false
  divider.className = 'file-compression-divider'
  divider.setAttribute('aria-hidden', 'true')
  slider.type = 'range'
  slider.min = '0'
  slider.max = '100'
  slider.value = '50'
  const control = label('Comparison divider', slider)
  const legend = document.createElement('p')
  legend.textContent = 'Original on the left · Compressed on the right'
  function render() {
    before.style.clipPath = `inset(0 ${100 - Number(slider.value)}% 0 0)`
    divider.style.left = slider.value + '%'
  }
  function move(event) {
    const bounds = stack.getBoundingClientRect()
    slider.value = Math.round((event.clientX - bounds.left) / bounds.width * 100)
    render()
  }
  stack.addEventListener('pointerdown', event => {
    if (event.button !== 0 || control.hidden) return
    stack.setPointerCapture(event.pointerId)
    move(event)
  })
  stack.addEventListener('pointermove', event => {
    if (stack.hasPointerCapture(event.pointerId)) move(event)
  })
  slider.addEventListener('input', render)
  stack.append(after, before, divider)
  stage.replaceChildren(stack, control, legend)
  render()
  function show(available) {
    before.hidden = control.hidden = legend.hidden = divider.hidden = !available
    before.style.display = available ? '' : 'none'
    stack.style.cursor = available ? 'ew-resize' : ''
  }
  show(false)
  return show
}

function photoLayers(container, values, update) {
  const panel = document.createElement('details')
  panel.open = true
  const heading = document.createElement('summary')
  heading.textContent = 'Layers'
  const toolbar = line('button-row'), stack = line('file-studio-grid')
  const localPicker = document.createElement('input')
  localPicker.type = 'file'
  localPicker.accept = 'image/*,.svg'
  localPicker.multiple = true
  localPicker.hidden = true
  const layers = values.layers ||= []
  const attach = layer => {
    layers.push({ x: 8, y: 8, opacity: 100, scale: 25, visible: true, ...layer })
    refresh()
    update()
  }
  toolbar.append(button('Add image layer', () => localPicker.click()), button('Add text layer', () => attach({ text: 'Text', scale: 8, color: '#ffffff' })), localPicker)
  localPicker.addEventListener('change', () => {
    for (const file of localPicker.files) attach({ file })
    localPicker.value = ''
  })
  panel.append(heading, toolbar, stack)
  container.append(panel)
  refresh()
  function refresh() {
    stack.replaceChildren()
    for (const [index, layer] of layers.entries()) {
      const item = line('file-studio-tile')
      const title = document.createElement('strong')
      title.textContent = layer.file?.name || `Text layer ${index + 1}`
      const grid = line('field-grid'), actions = line('button-row')
      const visible = document.createElement('input')
      visible.type = 'checkbox'
      visible.checked = layer.visible
      visible.addEventListener('change', () => { layer.visible = visible.checked; update() })
      function linked(key, text, options) {
        const input = control(options, layer[key] ?? options.value)
        input.addEventListener('input', () => { layer[key] = input.value; update() })
        grid.append(label(text, input))
      }
      if (!layer.file) {
        linked('text', 'Text', captionField)
        linked('color', 'Color', { type: 'color' })
      } else {
        linked('crop', 'Crop mask (left, top, width, height %)', { ...captionField, placeholder: '0, 0, 50, 100' })
      }
      linked('x', 'Left (%)', { ...numberField(8, 0), max: 100 })
      linked('y', 'Top (%)', { ...numberField(8, 0), max: 100 })
      linked('scale', layer.file ? 'Width (%)' : 'Text size (% of image width)', { ...numberField(25, 1), max: 100 })
      linked('opacity', 'Opacity (%)', { ...numberField(100), max: 100 })
      const move = delta => {
        const at = index + delta
        if (at < 0 || at >= layers.length) return
        ;[layers[index], layers[at]] = [layers[at], layers[index]]
        refresh()
        update()
      }
      const lower = button('Send backward', () => move(-1))
      const higher = button('Bring forward', () => move(1))
      lower.disabled = index === 0
      higher.disabled = index === layers.length - 1
      actions.append(lower, higher, button('Remove', () => { layers.splice(index, 1); refresh(); update() }))
      item.append(title, label('Visible', visible), grid, actions)
      stack.append(item)
    }
  }
  return refresh
}

export function imageStudio(tool) {
  const states = new WeakMap()
  function mount(container, context) {
    applyStudioStyles(container)
    const toolbar = line('button-row'), grid = line('field-grid'), stage = line('file-studio-stage')
    const status = document.createElement('p')
    status.setAttribute('role', 'status')
    const editing = tool.id !== 'image-compress'
    let imported, cleanup = () => {}
    if (editing) {
      const picker = document.createElement('input')
      picker.type = 'file'
      picker.accept = '.vipervoid,.vise,.jellykit'
      picker.hidden = true
      picker.addEventListener('change', async () => {
        if (!picker.files.length) return
        try {
          imported = await importProject(tool.id, picker.files[0], tool.fields)
          if (!container.isConnected) return
          cleanup()
          states.set(imported.file, imported.values)
          container.replaceChildren()
          cleanup = mount(container, { ...context, files: [imported.file] }) || (() => {})
        } catch (problem) {
          context.setError(problem.message)
        }
      })
      toolbar.append(button('Open project', () => picker.click()), picker)
    }
    toolbar.prepend(button(context.files.length ? 'Choose another image' : 'Choose image', context.pickFiles))
    container.append(toolbar, status, stage)
    const file = context.files.at(-1)
    if (!file) return () => cleanup()
    const values = states.get(file) || settings(tool.fields, context.values)
    if (editing) values.perspective ??= null
    states.set(file, values)
    const photo = document.createElement('img')
    photo.alt = 'Image preview'
    photo.className = 'preview'
    photo.draggable = false
    stage.append(photo)
    const fileUrl = URL.createObjectURL(file)
    photo.src = fileUrl
    const showComparison = editing ? null : comparison(stage, photo, fileUrl)
    let currentUrl, pending, disposed = false, revision = 0
    let original = false, previewResult
    let canvasMarks, layersRefresh, closeCrop, removeShortcut = () => {}
    const inputs = new Map(), tuningOutputs = new Map(), past = [], future = []
    let committed
    const undo = button('Undo', () => undoEdit())
    const redo = button('Redo', () => redoEdit())
    undo.disabled = redo.disabled = true
    function refreshHistoryControls() {
      undo.disabled = !past.length
      redo.disabled = !future.length
    }
    function applyHistory(snapshot) {
      const layers = values.layers, marks = values.marks
      Object.assign(values, snapshot)
      if (layers) {
        layers.splice(0, layers.length, ...(values.layers || []))
        values.layers = layers
      }
      if (marks) {
        marks.splice(0, marks.length, ...(values.marks || []))
        values.marks = marks
      }
      for (const [key, input] of inputs) {
        input.value = values[key]
        if (tuningOutputs.has(key)) tuningOutputs.get(key).value = input.value
      }
      layersRefresh?.()
      previewResult = undefined
      refreshHistoryControls()
      schedule()
    }
    function undoEdit() {
      if (!past.length) return
      future.push(structuredClone(values))
      const previous = past.pop()
      committed = structuredClone(previous)
      applyHistory(previous)
    }
    function redoEdit() {
      if (!future.length) return
      past.push(structuredClone(values))
      const next = future.pop()
      committed = structuredClone(next)
      applyHistory(next)
    }
    function changed() {
      if (editing) {
        past.push(committed)
        if (past.length > 60) past.shift()
        future.length = 0
        committed = structuredClone(values)
        refreshHistoryControls()
      }
      previewResult = undefined
      schedule()
    }
    const show = button('Show original', () => {
      original = !original
      photo.src = original ? fileUrl : currentUrl || fileUrl
      canvasMarks?.setEnabled(!original)
      show.textContent = original ? 'Show edited' : 'Show original'
    })
    const save = button('Export image', async () => {
      save.disabled = true
      try {
        const result = previewResult || await tool.run({ files: [file], values: structuredClone(values) })
        if (!disposed) {
          if (!editing && !previewResult) setPreview(result)
          context.remember()
          context.setResult(result)
        }
      } catch (error) {
        if (!disposed) context.setError(error.message)
      } finally {
        save.disabled = false
      }
    })
    if (editing) toolbar.append(show)
    toolbar.append(save)
    if (editing) {
      if (tool.id === 'photo-editor') toolbar.append(button('Crop photo', () => {
        closeCrop = photoCropDialog(container, file, values, (rect, ratio) => {
          if (values.rect === rect && values.ratio === ratio) return
          values.rect = rect
          values.ratio = ratio
          inputs.get('rect').value = rect
          inputs.get('ratio').value = ratio
          changed()
        })
      }))
      toolbar.append(button('Perspective', () => perspectiveEditor(container, fileUrl, values.perspective, corners => {
        values.perspective = corners
        changed()
      })))
      toolbar.append(undo, redo, button('Save project', async () => {
        try {
          context.setResult(await exportProject(tool.id, file, values))
        } catch (error) {
          context.setError(error.message)
        }
      }))
      const modes = tool.id === 'photo-editor'
        ? ['Select & move', 'Text', 'Rectangle', 'Ellipse', 'Arrow', 'Line', 'Brush', 'Eraser']
        : ['Select & move', 'Arrow', 'Text', 'Box', 'Highlight', 'Redact', 'Pixelate', 'Eraser']
      canvasMarks = attachMarks(stage, photo, values, changed, modes)
      stage.before(canvasMarks.toolbar)
      const zoom = control({ type: 'select', options: ['Fit', '25%', '50%', '100%', '200%'], value: 'Fit' })
      const updateZoom = () => {
        const fixed = zoom.value !== 'Fit'
        photo.style.maxHeight = fixed ? 'none' : ''
        photo.style.maxWidth = fixed ? 'none' : ''
        photo.parentElement.style.maxWidth = fixed ? 'none' : ''
        photo.style.width = fixed ? `${Math.max(1, photo.naturalWidth * parseInt(zoom.value, 10) / 100)}px` : ''
      }
      zoom.addEventListener('change', updateZoom)
      photo.addEventListener('load', updateZoom)
      toolbar.append(label('Preview zoom', zoom))
      container.addEventListener('keydown', keys)
      removeShortcut = () => container.removeEventListener('keydown', keys)
      function keys(event) {
        if (event.target.closest('dialog')) return
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z' && !event.target.matches('input,textarea,select')) {
          event.preventDefault()
          if (event.shiftKey) redoEdit()
          else undoEdit()
        }
      }
    }
    save.classList.add('primary')
    const tuningPanels = tool.id === 'photo-editor' ? photoAdjustmentGroups.map(group => {
      const panel = document.createElement('details')
      panel.className = 'file-photo-adjust'
      const title = document.createElement('summary')
      title.textContent = group.title
      const fields = line('field-grid')
      for (const field of group.fields) {
        const row = line('file-photo-adjustment')
        const input = control({ ...field, type: 'range' }, values[field.key])
        const readout = document.createElement('output')
        readout.value = input.value
        inputs.set(field.key, input)
        tuningOutputs.set(field.key, readout)
        row.append(label(field.label, input), readout)
        input.addEventListener('input', () => {
          const value = Number(input.value)
          readout.value = input.value
          if (Number(values[field.key]) === value) return
          values[field.key] = value
          changed()
        })
        input.addEventListener('dblclick', () => {
          input.value = field.value
          input.dispatchEvent(new Event('input'))
        })
        fields.append(row)
      }
      panel.append(title, fields)
      return panel
    }) : []
    for (const field of tool.fields) {
      if (tuningOutputs.has(field.key)) continue
      const input = control(field, values[field.key])
      if (field.key) input.name = field.key
      inputs.set(field.key, input)
      grid.append(label(field.label, input))
      input.addEventListener('input', () => {
        values[field.key] = input.value
        changed()
      })
    }
    if (tool.id === 'screenshot-studio') {
      const gradients = {
        Dusk: ['#4030b6', '#ef79ad'],
        Ocean: ['#0d4384', '#45d3d8'],
        Ember: ['#4c1235', '#f99648'],
        Mint: ['#15443e', '#b4e8cb'],
        Slate: ['#283452', '#a0afc8'],
        Aurora: ['#0b5776', '#df98ef'],
      }
      const preset = control({ type: 'select', options: ['Custom', ...Object.keys(gradients)], value: 'Custom' })
      preset.addEventListener('change', () => {
        const gradient = gradients[preset.value]
        if (!gradient) return
        const [background, backgroundTwo] = gradient
        for (const [key, value] of Object.entries({ background, backgroundTwo, backdrop: 'Gradient' })) {
          values[key] = value
          inputs.get(key).value = value
        }
        changed()
      })
      grid.prepend(label('Gradient preset', preset))
    }
    container.append(grid, ...tuningPanels)
    if (tool.id === 'photo-editor') layersRefresh = photoLayers(container, values, changed)
    committed = structuredClone(values)
    const useThumbnail = !editing && file.size > 8 * 1024 ** 2
    if (tool.id === 'image-compress') {
      mountPresetTabs({
        container,
        fieldsWrap: grid,
        toolId: tool.id,
        heading: 'Compression level',
        defaultId: 'recommended',
        presets: [
          { id: 'extreme', title: 'Extreme compression', description: 'Smallest WebP file — 45% quality, scaled to max 1280 px', values: { format: 'webp', quality: 45, width: 0, maximumDimension: '1280' } },
          { id: 'recommended', title: 'Recommended compression', recommended: true, description: 'Crisp WebP quality with strong savings — 78%, original size', values: { format: 'webp', quality: 78, width: 0, maximumDimension: 'Original' } },
          { id: 'less', title: 'Less compression', description: 'High visual fidelity — 92% WebP at full original resolution', values: { format: 'webp', quality: 92, width: 0, maximumDimension: 'Original' } },
        ],
        readValues: () => ({ ...values }),
        onApply(presetValues) {
          for (const [key, val] of Object.entries(presetValues)) {
            values[key] = val
            const input = inputs.get(key)
            if (input) {
              input.value = String(val)
              input.dispatchEvent(new Event('change', { bubbles: true }))
            }
          }
          if (!useThumbnail) changed()
        },
      })
      if (useThumbnail) status.textContent = 'Large image. Export to see the edited result.'
    } else if (useThumbnail) {
      status.textContent = 'Large image. Export to see the edited result.'
    } else {
      schedule()
    }

    function setPreview(result) {
      const previous = currentUrl
      currentUrl = URL.createObjectURL(result.blob)
      previewResult = result
      if (!original) photo.src = currentUrl
      showComparison?.(true)
      if (previous) URL.revokeObjectURL(previous)
      status.textContent = 'Preview ready'
    }

    function schedule() {
      if (useThumbnail) return
      clearTimeout(pending)
      const token = ++revision
      pending = setTimeout(async () => {
        status.textContent = 'Updating preview…'
        try {
          const result = await tool.run({ files: [file], values: structuredClone(values) })
          if (disposed || token !== revision) return
          setPreview(result)
          context.setError('')
        } catch (error) {
          if (!disposed && token === revision) {
            status.textContent = ''
            context.setError(error.message)
          }
        }
      }, 280)
    }

    return () => {
      disposed = true
      closeCrop?.()
      cleanup()
      removeShortcut()
      clearTimeout(pending)
      URL.revokeObjectURL(fileUrl)
      if (currentUrl) URL.revokeObjectURL(currentUrl)
    }
  }
  return mount
}

const degreesField = { type: 'select', value: '90', options: ['90', '180', '270'] }
const captionField = { type: 'text', value: '' }
const numberField = (value, min = 0) => ({ type: 'number', min, value })

function markupControls(container, model) {
  const details = document.createElement('details'), title = document.createElement('summary')
  title.textContent = 'Add signature or image'
  const toolbar = line('button-row'), pad = canvas(480, 135)
  pad.style.cssText = 'display:block;max-width:100%;touch-action:none;background:#f7f7f5;border:1px solid #b3b6bf;border-radius:8px'
  pad.setAttribute('aria-label', 'Draw a signature')
  const pen = pad.getContext('2d')
  pen.lineWidth = 3
  pen.lineCap = pen.lineJoin = 'round'
  pen.strokeStyle = '#193170'
  let pressed = false, pendingRevision = 0
  const coordinates = event => {
    const box = pad.getBoundingClientRect()
    return [(event.clientX - box.left) * pad.width / box.width, (event.clientY - box.top) * pad.height / box.height]
  }
  pad.addEventListener('pointerdown', event => {
    pressed = true
    pendingRevision++
    pad.setPointerCapture(event.pointerId)
    pen.beginPath()
    pen.moveTo(...coordinates(event))
  })
  pad.addEventListener('pointermove', event => {
    if (!pressed) return
    pen.lineTo(...coordinates(event))
    pen.stroke()
  })
  function release() {
    if (!pressed) return
    pressed = false
    const revision = ++pendingRevision
    model.markup = imageBlob(pad).then(blob => revision === pendingRevision ? blob : undefined)
  }
  pad.addEventListener('pointerup', release)
  pad.addEventListener('pointercancel', release)
  const picker = document.createElement('input')
  picker.type = 'file'
  picker.accept = 'image/*'
  picker.hidden = true
  const feedback = document.createElement('output')
  feedback.textContent = model.markup ? 'An image or signature is ready.' : 'Draw with a pointer, or select an image.'
  pad.addEventListener('pointerup', () => { feedback.textContent = 'Signature is ready.' })
  picker.addEventListener('change', () => {
    const file = picker.files[0]
    if (file) {
      model.markup = file
      feedback.textContent = file.name
    }
    picker.value = ''
  })
  const width = control(numberField(140, 8), model.markupWidth)
  width.addEventListener('input', () => { model.markupWidth = width.value })
  toolbar.append(button('Choose image', () => picker.click()), picker, button('Clear graphic', () => {
    pendingRevision++
    model.markup = undefined
    pen.clearRect(0, 0, pad.width, pad.height)
    feedback.textContent = 'Draw with a pointer, or select an image.'
  }), label('Graphic width (pt)', width), feedback)
  details.append(title, toolbar, pad)
  container.append(details)
}

function formControls(container, context, model) {
  const details = document.createElement('details'), title = document.createElement('summary'), grid = line('field-grid')
  title.textContent = 'Fill PDF form fields'
  const status = document.createElement('output')
  status.setAttribute('aria-live', 'polite')
  const load = button('List form fields', async () => {
    load.disabled = true
    status.textContent = 'Opening forms…'
    grid.replaceChildren()
    let count = 0
    try {
      const api = await import('pdf-lib')
      for (const file of context.files) {
        const doc = await api.PDFDocument.load(await bytes(file), { updateMetadata: false })
        const form = doc.getForm(), fields = form.getFields()
        let filled = model.fieldValues.get(file)
        if (!filled) {
          filled = new Map()
          model.fieldValues.set(file, filled)
        }
        for (const field of fields) {
          if (field.isReadOnly()) continue
          const name = field.getName()
          const previewLabel = context.files.length > 1 ? `${file.name}: ${name}` : name
          let input, read
          if (field instanceof api.PDFTextField) {
            input = control({ type: field.isMultiline() ? 'textarea' : 'text' }, filled.get(name) ?? field.getText())
            read = () => input.value
          } else if (field instanceof api.PDFCheckBox) {
            input = document.createElement('input')
            input.type = 'checkbox'
            input.checked = filled.get(name) ?? field.isChecked()
            read = () => input.checked
          } else if (field instanceof api.PDFDropdown || field instanceof api.PDFRadioGroup || field instanceof api.PDFOptionList) {
            const selected = filled.get(name) ?? field.getSelected()
            const many = typeof field.isMultiselect === 'function' && field.isMultiselect()
            input = control({ type: 'select', options: ['', ...field.getOptions()] }, Array.isArray(selected) ? selected[0] : selected)
            if (many) {
              input.multiple = true
              for (const option of input.options) option.selected = selected?.includes(option.value) ?? false
            }
            read = () => many ? Array.from(input.selectedOptions, option => option.value).filter(Boolean) : input.value
          }
          if (!input) continue
          input.addEventListener('input', () => filled.set(name, read()))
          grid.append(label(previewLabel, input))
          count++
        }
      }
      status.textContent = count ? 'Field values will be flattened into the exported pages.' : 'No editable form fields found.'
    } catch (error) {
      status.textContent = error.message
    } finally {
      load.disabled = false
    }
  })
  details.append(title, load, status, grid)
  container.append(details)
}

function applyFormValues(document, values, api) {
  if (!values?.size) return
  const form = document.getForm()
  for (const [name, value] of values) {
    const field = form.getFieldMaybe(name)
    if (field instanceof api.PDFTextField) field.setText(value)
    else if (field instanceof api.PDFCheckBox) value ? field.check() : field.uncheck()
    else if (field instanceof api.PDFDropdown || field instanceof api.PDFRadioGroup || field instanceof api.PDFOptionList) {
      if (value?.length) field.select(value)
      else field.clear()
    }
  }
  form.flatten()
}

function inspectPage(container, record, setLocation, onClose, context, annotationMode) {
  const dialog = document.createElement('dialog'), heading = document.createElement('h2'), stage = line('file-studio-stage'), toolbar = line('button-row')
  const note = document.createElement('output')
  note.setAttribute('aria-live', 'polite')
  heading.textContent = `${record.file.name} · Page ${record.page + 1}`
  dialog.className = 'file-page-dialog'
  dialog.append(heading, toolbar, note, stage)
  container.append(dialog)
  dialog.showModal()
  let release, seeking = false, destroyed = false
  const close = () => {
    destroyed = true
    if (dialog.open) dialog.close()
    release?.()
    dialog.remove()
  }
  dialog.addEventListener('close', () => {
    destroyed = true
    release?.()
    dialog.remove()
    onClose()
  }, { once: true })
  const cleared = button('Clear regions', () => {})
  const locate = button('Place markup', () => {
    seeking = true
    note.textContent = 'Click the page where the markup should start.'
  })
  const view = document.createElement('img')
  view.className = 'preview'
  view.alt = 'Page preview'
  view.draggable = false
  const query = control({ type: 'search' })
  const find = button('Find and mark text', () => {})
  find.disabled = locate.disabled = cleared.disabled = true
  toolbar.append(locate, label('Find text on page', query), find, cleared, button('Close preview', close))
  const value = { marks: record.marks ||= [] }
  note.textContent = 'Rendering page…'
  const waiting = new Promise(resolve => { release = resolve })
  reading(record.file, {}, async doc => {
    if (destroyed) return
    const page = await doc.getPage(record.page + 1), viewport = page.getViewport({ scale: 1 })
    record.markGeometry = { width: viewport.width, height: viewport.height, transform: viewport.transform }
    const original = await render(doc, record.page, 116)
    if (destroyed) return
    const paint = () => {
      const preview = canvas(original.width, original.height)
      preview.getContext('2d').drawImage(original, 0, 0)
      renderMarks(preview, value.marks)
      view.src = preview.toDataURL('image/png')
      record.marks = value.marks
      note.textContent = annotationMode ? `${value.marks.length} annotations on this page` : value.marks.length ? `${value.marks.length} marked regions. Export flattens all pages and discards source text and hidden objects.` : 'Draw a box or find text to mark for redaction.'
    }
    const markTools = attachMarks(stage, view, value, paint, annotationMode ? ['Highlight', 'Rectangle', 'Line', 'Brush', 'Select & move', 'Eraser'] : ['Redact', 'Select & move', 'Eraser'])
    toolbar.after(markTools.toolbar)
    paint()
    find.disabled = locate.disabled = cleared.disabled = false
    find.addEventListener('click', async () => {
      const text = query.value.trim().toLocaleLowerCase()
      if (!text) return
      find.disabled = true
      try {
        const positions = await markedText(page, text)
        if (destroyed) return
        for (const [x, y, width, height] of positions) {
          value.marks.push({ kind: annotationMode ? 'Highlight' : 'Redact', color: annotationMode ? '#ffdf40' : '#000000', weight: 1, points: [[x / 100, y / 100], [(x + width) / 100, (y + height) / 100]] })
        }
        if (positions.length) paint()
        else note.textContent = 'No matching selectable text on this page.'
      } catch (error) {
        if (!destroyed) note.textContent = error.message
      } finally {
        find.disabled = false
      }
    })
    query.addEventListener('keydown', event => { if (event.key === 'Enter') find.click() })
    stage.addEventListener('pointerdown', event => {
      if (!seeking || event.target.tagName !== 'CANVAS') return
      event.stopPropagation()
      const bounds = view.getBoundingClientRect()
      const coordinates = viewport.convertToPdfPoint((event.clientX - bounds.left) / bounds.width * viewport.width, (event.clientY - bounds.top) / bounds.height * viewport.height)
      setLocation(record, ...coordinates)
      seeking = false
      note.textContent = 'Markup position saved. Close the preview to enter the text or choose a graphic.'
    }, true)
    cleared.addEventListener('click', () => {
      value.marks.length = 0
      paint()
    })
    await waiting
  }).catch(error => { if (!destroyed) context.setError(error.message) })
  return close
}

function rotateMarks(record) {
  const angle = (record.rotation + 360) % 360
  const rotated = (x, y) => {
    if (angle === 90) return [1 - y, x]
    if (angle === 180) return [1 - x, 1 - y]
    if (angle === 270) return [y, 1 - x]
    return [x, y]
  }
  return (record.marks || []).filter(mark => mark.kind === 'Redact').map(({ points }) => {
    const [a, b] = [points[0], points.at(-1)].map(([x, y]) => rotated(x, y))
    return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])].map(value => value * 100).join(',')
  })
}

function drawAnnotations(page, record, rgb) {
  if (!record.markGeometry) return
  const { width, height, transform: [a, b, c, d, e, f] } = record.markGeometry
  const determinant = a * d - b * c
  const locate = ([x, y]) => {
    const u = x * width - e, v = y * height - f
    return { x: (d * u - c * v) / determinant, y: (a * v - b * u) / determinant }
  }
  for (const mark of record.marks || []) {
    if (mark.kind === 'Redact') continue
    const color = rgb(...mark.color.slice(1).match(/../g).map(channel => parseInt(channel, 16) / 255))
    const thickness = Math.max(.6, mark.weight * width / 1000)
    const first = locate(mark.points[0]), last = locate(mark.points.at(-1))
    if (mark.kind === 'Highlight' || mark.kind === 'Rectangle') {
      const box = { x: Math.min(first.x, last.x), y: Math.min(first.y, last.y), width: Math.abs(first.x - last.x), height: Math.abs(first.y - last.y) }
      if (mark.kind === 'Highlight') page.drawRectangle({ ...box, color, opacity: .35 })
      else page.drawRectangle({ ...box, borderColor: color, borderWidth: thickness })
    } else {
      const points = mark.points.map(locate)
      for (let index = 1; index < points.length; index++) page.drawLine({ start: points[index - 1], end: points[index], color, thickness })
    }
  }
}

export function pageStudio(id) {
  const states = new WeakMap()
  function mount(container, context) {
    applyStudioStyles(container)
    const toolbar = line('button-row'), settings = line('field-grid'), tiles = line('file-studio-grid'), status = document.createElement('p')
    status.setAttribute('role', 'status')
    toolbar.append(button('Choose PDFs', context.pickFiles))
    container.append(toolbar, status, tiles)
    if (!context.files.length) {
      if (id !== 'pdf-editor') return
      let closed = false, session
      const start = button('Start with a blank page', async () => {
        start.disabled = true
        try {
          const { PDFDocument } = await import('pdf-lib')
          const document = await PDFDocument.create()
          document.addPage([595.28, 841.89])
          const saved = await pdfResult(document, 'blank.pdf')
          if (closed) return
          const file = new File([saved.blob], saved.filename, { type: 'application/pdf' })
          container.replaceChildren()
          session = mount(container, { ...context, files: [file] })
        } catch (error) {
          if (!closed) context.setError(error.message)
        } finally {
          start.disabled = false
        }
      })
      toolbar.append(start)
      return () => { closed = true; session?.() }
    }
    const first = context.files[0]
    const model = states.get(first) || { pages: [], read: new Set(), note: '', size: '18', x: '36', y: '36', markupWidth: '140', fieldValues: new Map() }
    states.set(first, model)
    const { pages, read } = model
    let disposed = false, dragged, closeInspector
    const rotate = control(degreesField)
    const annotation = control(captionField, model.note)
    const size = control(numberField(18, 5), model.size)
    const x = control(numberField(36), model.x), y = control(numberField(36), model.y)
    const mode = control({ type: 'select', options: ['Text label', 'Diagonal watermark'], value: 'Text label' }, model.mode)
    for (const [key, input] of Object.entries({ note: annotation, size, x, y })) input.addEventListener('input', () => { model[key] = input.value })
    mode.addEventListener('input', () => { model.mode = mode.value })
    const signing = id === 'pdf-sign', annotating = id === 'pdf-annotate'
    const hasMarkup = signing || annotating || ['pdf-studio', 'pdf-editor'].includes(id)
    if (hasMarkup) {
      settings.append(label(signing ? 'Type your signature' : 'Text to place', annotation), label('Text style', mode), label('Text size (pt)', size), label('Markup left (pt)', x), label('Markup bottom (pt)', y))
      container.append(settings)
      markupControls(container, model)
      if (signing) container.querySelector('details').open = true
      if (id === 'pdf-editor') formControls(container, context, model)
    }
    const save = button('Export PDF', async () => {
      if (!pages.length) return
      save.disabled = true
      const editedPages = pages.map(record => ({ ...record, marks: structuredClone(record.marks || []) }))
      const formValues = new Map(Array.from(model.fieldValues, ([file, values]) => [file, new Map(values)]))
      try {
        const api = await import('pdf-lib')
        const { PDFDocument, degrees, StandardFonts, rgb } = api
        const source = new Map()
        for (const { file } of editedPages) {
          if (source.has(file)) continue
          const input = await PDFDocument.load(await bytes(file), { updateMetadata: false })
          applyFormValues(input, formValues.get(file), api)
          source.set(file, input)
        }
        const doc = await PDFDocument.create()
        const font = annotation.value ? await doc.embedFont(signing ? StandardFonts.TimesRomanItalic : StandardFonts.Helvetica) : undefined
        const overlay = await model.markup
        let graphic
        if (overlay) {
          const bitmap = await image(overlay), surface = canvas(bitmap.naturalWidth, bitmap.naturalHeight)
          surface.getContext('2d').drawImage(bitmap, 0, 0)
          graphic = await doc.embedPng(await bytes(await imageBlob(surface)))
        }
        if ((font || graphic) && !editedPages.some(page => page.selected)) throw new Error('Select at least one page for the markup.')
        for (const record of editedPages) {
          const [page] = await doc.copyPages(source.get(record.file), [record.page])
          page.setRotation(degrees((page.getRotation().angle + record.rotation) % 360))
          if (record.selected) {
            const left = record.location?.[0] ?? Number(x.value), bottom = record.location?.[1] ?? Number(y.value)
            const watermark = mode.value === 'Diagonal watermark'
            if (font) page.drawText(annotation.value, { x: left, y: bottom, size: Number(size.value), font, ...(watermark ? { rotate: degrees(35), opacity: .3 } : {}) })
            if (graphic) {
              const width = Number(model.markupWidth)
              page.drawImage(graphic, { x: left, y: bottom, width, height: width * graphic.height / graphic.width })
            }
          }
          drawAnnotations(page, record, rgb)
          doc.addPage(page)
        }
        if (!disposed) {
          context.remember()
          const output = await pdfResult(doc, signing ? 'signed.pdf' : annotating ? 'annotated.pdf' : 'organized.pdf')
          const redactions = editedPages.flatMap((record, page) => rotateMarks(record).map(rect => ({ page, rect })))
          if (redactions.length) {
            const secure = pdfTools.find(tool => tool.id === 'pdf-redact')
            const result = await secure.run({ files: [new File([output.blob], output.filename, { type: 'application/pdf' })], values: { redactions } })
            context.setResult(result)
          } else context.setResult(output)
        }
      } catch (error) {
        if (!disposed) context.setError(error.message)
      } finally {
        if (!disposed) save.disabled = !pages.length
      }
    })
    save.classList.add('primary')
    const rotateSelected = button('Rotate selected', () => {
      pages.forEach(page => { if (page.selected) page.rotation = (page.rotation + Number(rotate.value)) % 360 })
      refresh()
    })
    const selectAll = button('Select all', () => {
      pages.forEach(page => { page.selected = true })
      refresh()
    })
    save.disabled = rotateSelected.disabled = selectAll.disabled = true
    toolbar.append(label('Rotation', rotate), selectAll, rotateSelected, save)

    function move(from, to) {
      const index = pages.indexOf(from)
      if (index < 0 || to < 0 || to >= pages.length || index === to) return
      pages.splice(index, 1)
      pages.splice(to, 0, from)
      refresh()
    }
    function refresh() {
      if (disposed) return
      tiles.replaceChildren()
      save.disabled = !pages.length
      selectAll.disabled = rotateSelected.disabled = !pages.length
      status.textContent = `${pages.length} ${pages.length === 1 ? 'page' : 'pages'}${pages.some(page => page.selected) ? ` · ${pages.filter(page => page.selected).length} selected` : ''}`
      for (const [index, record] of pages.entries()) {
        const tile = line('file-studio-tile')
        tile.draggable = true
        tile.addEventListener('dragstart', event => {
          dragged = record
          event.dataTransfer.setData('text/plain', String(index + 1))
        })
        tile.addEventListener('dragend', () => { dragged = undefined })
        tile.addEventListener('dragover', event => { if (dragged) event.preventDefault() })
        tile.addEventListener('drop', event => {
          if (!dragged) return
          event.preventDefault()
          event.stopPropagation()
          move(dragged, index)
          dragged = undefined
        })
        const caption = document.createElement('span')
        caption.textContent = `Page ${index + 1} · ${record.file.name} / ${record.page + 1}`
        if (record.thumbnail) {
          const preview = document.createElement('img')
          preview.alt = ''
          preview.src = record.thumbnail
          preview.style.transform = `rotate(${record.rotation}deg)`
          const viewport = line('file-studio-thumb')
          viewport.append(preview)
          tile.append(viewport)
        }
        const checked = document.createElement('input')
        checked.type = 'checkbox'
        checked.checked = record.selected
        checked.addEventListener('change', () => {
          record.selected = checked.checked
          status.textContent = `${pages.length} pages · ${pages.filter(page => page.selected).length} selected`
        })
        const actions = line('button-row')
        const left = button('←', () => move(record, index - 1))
        left.disabled = index === 0
        left.setAttribute('aria-label', `Move page ${index + 1} earlier`)
        const right = button('→', () => move(record, index + 1))
        right.disabled = index === pages.length - 1
        right.setAttribute('aria-label', `Move page ${index + 1} later`)
        const duplicate = button('Duplicate', () => {
          pages.splice(index + 1, 0, { ...record, marks: structuredClone(record.marks || []) })
          refresh()
        })
        const remove = button('Remove', () => {
          pages.splice(index, 1)
          refresh()
        })
        actions.append(left, right, duplicate, remove)
        if (hasMarkup) {
          actions.append(button(record.marks?.length ? 'Preview marked page' : 'Preview page', () => {
            closeInspector?.()
            closeInspector = inspectPage(container, record, (page, left, bottom) => {
              page.location = [left, bottom]
              page.selected = true
            }, refresh, context, annotating)
          }))
        }
        tile.append(caption, label('Select', checked), actions)
        tiles.append(tile)
      }
    }

    status.textContent = 'Opening PDFs…'
    ;(async () => {
      try {
        for (const file of context.files) {
          if (read.has(file)) continue
          await reading(file, {}, async doc => {
            const opened = []
            for (let page = 0; page < doc.numPages; page++) {
              if (disposed) return
              const thumbnail = pages.length + opened.length < 100 ? (await render(doc, page, 24)).toDataURL('image/png') : undefined
              opened.push({ file, page, thumbnail, rotation: 0, selected: signing && pages.length === 0 && page === 0 })
            }
            if (disposed) return
            pages.push(...opened)
            read.add(file)
          })
        }
        refresh()
      } catch (error) {
        if (!disposed) {
          status.textContent = ''
          context.setError(error.message)
          if (pages.length) refresh()
        }
      }
    })()

    return () => { disposed = true; closeInspector?.() }
  }
  return mount
}

export function pdfView(slides = false) {
  return (container, context) => {
    applyStudioStyles(container)
    const toolbar = line('button-row'), stage = line('file-studio-stage')
    const status = document.createElement('p')
    status.setAttribute('role', 'status')
    const choose = button('Choose PDF', context.pickFiles)
    toolbar.append(choose)
    container.append(toolbar, status, stage)
    if (!context.files.length) return
    const file = context.files.at(-1)
    let active = true, index = 0, count = 0, scale = slides ? 100 : 96, rev = 0
    let display, pending
    const pageInput = control(numberField(1, 1))
    pageInput.addEventListener('change', () => navigate(Number(pageInput.value) - 1))
    const previous = button('Previous', () => navigate(index - 1)), next = button('Next', () => navigate(index + 1))
    const zoomOut = button('Zoom out', () => { scale = Math.max(36, scale - 18); navigate(index) })
    const zoomIn = button('Zoom in', () => { scale = Math.min(250, scale + 18); navigate(index) })
    toolbar.append(previous, label('Page', pageInput), next, zoomOut, zoomIn)
    if (slides) toolbar.append(button('Full screen', () => container.requestFullscreen?.().catch(error => context.setError(error.message))))
    const contents = new Map()
    if (!slides) {
      const find = control({ type: 'search' }), feedback = document.createElement('output')
      let searching = false
      const search = async () => {
        const needle = find.value.trim().toLocaleLowerCase()
        if (!display || !needle || searching) return
        searching = true
        feedback.textContent = 'Searching…'
        try {
          for (let step = 1; step <= count && active; step++) {
            const position = (index + step) % count
            if (!contents.has(position)) {
              const model = await display.getPage(position + 1)
              const { items } = await model.getTextContent()
              contents.set(position, items.map(item => item.str || '').join(' ').toLocaleLowerCase())
            }
            if (contents.get(position).includes(needle)) {
              feedback.textContent = `Match on page ${position + 1}`
              navigate(position)
              return
            }
          }
          feedback.textContent = 'No match in extracted text'
        } catch (error) {
          if (active) context.setError(error.message)
        } finally {
          searching = false
        }
      }
      find.addEventListener('keydown', event => { if (event.key === 'Enter') search() })
      toolbar.append(label('Find text', find), button('Find next', search), feedback)
    }
    const key = event => {
      if (event.target.matches('input')) return
      if (['ArrowLeft', 'PageUp'].includes(event.key)) navigate(index - 1)
      if (['ArrowRight', 'PageDown'].includes(event.key)) navigate(index + 1)
    }
    container.addEventListener('keydown', key)
    const ready = new Promise(resolve => { pending = resolve })
    status.textContent = 'Opening PDF…'
    reading(file, {}, async doc => {
      if (!active) return
      display = doc
      count = doc.numPages
      navigate(0)
      context.remember()
      await ready
    }).catch(error => {
      if (active) context.setError(error.message)
    })
    function navigate(nextIndex) {
      if (!display) return
      index = Math.max(0, Math.min(count - 1, nextIndex))
      pageInput.value = index + 1
      pageInput.max = count
      previous.disabled = index === 0
      next.disabled = index === count - 1
      status.textContent = `Page ${index + 1} of ${count}`
      const token = ++rev
      render(display, index, scale).then(surface => {
        if (active && token === rev) {
          surface.className = 'preview'
          surface.setAttribute('aria-label', status.textContent)
          stage.replaceChildren(surface)
        }
      }).catch(error => {
        if (active && token === rev) context.setError(error.message)
      })
    }
    return () => { active = false; pending() }
  }
}

