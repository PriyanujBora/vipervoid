import { formats, sizeLabel } from './shared.js'
import { openGalleryLightbox } from '../file-queue.js'
import { mountPresetTabs } from '../tool-presets.js'
import './batch-workspace.css'

let batchUid = 0

function append(parent, tag, props = {}) {
  const el = document.createElement(tag)
  Object.assign(el, props)
  parent.append(el)
  return el
}

function flipRows(rows, movedUid, doSwap) {
  const before = new Map()
  for (const li of rows.querySelectorAll('li[data-batch-uid]')) {
    before.set(li.dataset.batchUid, li.getBoundingClientRect().top)
  }
  doSwap()
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  for (const li of rows.querySelectorAll('li[data-batch-uid]')) {
    const oldTop = before.get(li.dataset.batchUid)
    if (oldTop === undefined) continue
    const dy = oldTop - li.getBoundingClientRect().top
    if (Math.abs(dy) < 0.5 || typeof li.animate !== 'function') continue
    const isMoved = movedUid && li.dataset.batchUid === String(movedUid)
    li.classList.add('is-reordering')
    if (isMoved) li.classList.add('is-reordered-active')
    const keyframes = isMoved
      ? [
          { transform: `translateY(${dy}px) scale(1.015)`, boxShadow: '0 12px 28px rgba(0, 0, 0, 0.28)' },
          { transform: 'translateY(0) scale(1)', boxShadow: '0 0 0 rgba(0, 0, 0, 0)' },
        ]
      : [{ transform: `translateY(${dy}px)` }, { transform: 'translateY(0)' }]
    const anim = li.animate(keyframes, { duration: 280, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' })
    const cleanup = () => li.classList.remove('is-reordering', 'is-reordered-active')
    anim.onfinish = cleanup
    anim.oncancel = cleanup
  }
}

export function batchEditor(tool) {
  return (root, ctx) => {
    let items = [], dragged, working = false, disposed = false
    const urls = new Set()
    const controls = new Map()
    const rows = append(root, 'ol', { className: 'batch-queue', ariaLabel: 'Images in export order' })
    const addButton = append(root, 'button', { type: 'button', className: 'button', textContent: 'Add images' })
    addButton.onclick = ctx.pickFiles
    const grid = append(root, 'div', { className: 'field-grid' })
    function field(key, label, type, value, options = [], bounds = {}) {
      const wrap = append(grid, 'label', { className: 'input-label', textContent: label })
      const el = append(wrap, type === 'select' ? 'select' : 'input', { ariaLabel: label })
      if (type === 'select') {
        for (const option of options) {
          const [v, text] = Array.isArray(option) ? option : [option, option]
          append(el, 'option', { value: v, textContent: text })
        }
      } else Object.assign(el, { type, ...bounds })
      el.value = ctx.values[key] ?? value
      el.addEventListener('input', () => { ctx.values[key] = el.value })
      controls.set(key, el)
      return el
    }
    const transforms = tool.id === 'image-transform' || ['batch-rotate','batch-crop'].includes(tool.id)
    for (const f of tool.fields.filter(f => transforms && !['format','quality','width','height'].includes(f.key))) {
      field(f.key, f.label, f.type, f.value, f.options, { min: f.min ?? '', max: f.max ?? '', step: f.step ?? 'any' })
    }
    const defaultFormat = tool.id === 'batch-compress' ? 'webp' : 'same'
    const format = field('format','Output format','select', defaultFormat, [['same','Keep source format'], ...formats.map(f => [f, f.toUpperCase()])])
    field('quality','Quality (%)','number',85,[],{ min: 1, max: 100 })
    field('background','JPEG background','color','#ffffff')
    const mode = field('resizeMode','Resize mode','select', tool.id === 'batch-resize' ? 'fit' : 'none', [['none','Original size'],['fit','Maximum dimension'],['percent','Percentage'],['exact','Exact dimensions']])
    field('longest','Longest side (px)','number',1200,[],{ min: 1, max: 16384 })
    field('percent','Scale (%)','number',50,[],{ min: 0.01, step: 'any' })
    field('width','Width (px)','number',1200,[],{ min: 0, max: 16384 })
    field('height','Height (px, 0 keeps ratio)','number',0,[],{ min: 0, max: 16384 })
    field('suffix','Filename suffix','text','')
    const save = append(root, 'button', { type: 'button', className: 'button primary' })
    function updateControls() {
      for (const [key, match] of [['longest','fit'],['percent','percent'],['width','exact'],['height','exact']]) {
        const el = controls.get(key)
        const inactive = mode.value !== match
        el.dataset.inactive = inactive ? '1' : ''
        if (!grid.hidden) el.parentElement.hidden = inactive
      }
      const bgEl = controls.get('background')
      const bgInactive = !['same','jpeg'].includes(format.value)
      bgEl.dataset.inactive = bgInactive ? '1' : ''
      if (!grid.hidden) bgEl.parentElement.hidden = bgInactive

      const qEl = controls.get('quality')
      const qInactive = format.value === 'png'
      qEl.dataset.inactive = qInactive ? '1' : ''
      if (!grid.hidden) qEl.parentElement.hidden = qInactive
    }
    format.onchange = mode.onchange = updateControls
    updateControls()

    function batchPresetSpec(id) {
      if (id === 'batch-compress') return {
        heading: 'Compression level',
        defaultId: 'recommended',
        presets: [
          { id: 'extreme', title: 'Extreme compression', description: 'Smallest ZIP — WebP at 48% quality, max 1280 px', values: { format: 'webp', quality: 48, resizeMode: 'fit', longest: 1280 } },
          { id: 'recommended', title: 'Recommended compression', recommended: true, description: 'Crisp WebP at 78% quality with full original dimensions', values: { format: 'webp', quality: 78, resizeMode: 'none' } },
          { id: 'less', title: 'Less compression', description: 'High quality (92%), preserves original format & dimensions', values: { format: 'same', quality: 92, resizeMode: 'none' } },
        ],
      }
      if (id === 'batch-resize') return {
        heading: 'Target size preset',
        defaultId: 'web',
        presets: [
          { id: 'web', title: 'Web & social (1200 px max)', recommended: true, description: 'Fits longest side to 1200 px while keeping original format', values: { format: 'same', resizeMode: 'fit', longest: 1200 } },
          { id: 'hd', title: 'Full HD (1920 px max)', description: 'Fits longest side to 1920 px at 90% quality', values: { format: 'same', quality: 90, resizeMode: 'fit', longest: 1920 } },
          { id: 'thumb', title: 'Thumbnails (480 px max)', description: 'Compact 480 px previews in lightweight WebP', values: { format: 'webp', quality: 80, resizeMode: 'fit', longest: 480 } },
          { id: 'half', title: 'Half resolution (50%)', description: 'Scales every image cleanly to 50% width and height', values: { format: 'same', resizeMode: 'percent', percent: 50 } },
        ],
      }
      if (id === 'batch-convert' || id === 'batch-images') return {
        heading: 'Output format preset',
        defaultId: 'webp',
        presets: [
          { id: 'webp', title: 'WebP (Balanced 82%)', recommended: true, description: 'Compact modern format keeping original dimensions', values: { format: 'webp', quality: 82, resizeMode: 'none' } },
          { id: 'jpeg', title: 'JPEG (Universal 85%)', description: 'Compatible photo export with solid white background', values: { format: 'jpeg', quality: 85, resizeMode: 'none' } },
          { id: 'png', title: 'PNG (Lossless)', description: 'Crisp lossless conversion with transparency support', values: { format: 'png', resizeMode: 'none' } },
        ],
      }
      if (id === 'batch-rotate') return {
        heading: 'Quick orientation',
        defaultId: '90',
        presets: [
          { id: '90', title: 'Rotate 90° clockwise', recommended: true, description: 'Turns all images a quarter turn right', values: { angle: 90, flip: 'None', format: 'same', resizeMode: 'none' } },
          { id: '180', title: 'Rotate 180° upside down', description: 'Flips all images upright', values: { angle: 180, flip: 'None', format: 'same', resizeMode: 'none' } },
          { id: '270', title: 'Rotate 270° counter-clockwise', description: 'Turns all images a quarter turn left', values: { angle: 270, flip: 'None', format: 'same', resizeMode: 'none' } },
        ],
      }
      if (id === 'batch-crop') return {
        heading: 'Crop aspect preset',
        defaultId: '1:1',
        presets: [
          { id: '1:1', title: 'Square (1:1)', recommended: true, description: 'Center-crops every image to 1:1 square', values: { ratio: '1:1', format: 'same', resizeMode: 'none' } },
          { id: '16:9', title: 'Widescreen (16:9)', description: 'Center-crops to 16:9 landscape frame', values: { ratio: '16:9', format: 'same', resizeMode: 'none' } },
          { id: '4:5', title: 'Portrait social (4:5)', description: 'Tall vertical social feed aspect ratio', values: { ratio: '4:5', format: 'same', resizeMode: 'none' } },
        ],
      }
      return {
        heading: 'Transform preset',
        defaultId: 'web',
        presets: [
          { id: 'web', title: 'Web optimized (1200 px · WebP)', recommended: true, description: 'Fits longest edge to 1200 px in crisp WebP', values: { format: 'webp', quality: 82, resizeMode: 'fit', longest: 1200 } },
          { id: 'hd', title: 'Original size (88% JPEG)', description: 'Universal JPEG keeping full original pixel dimensions', values: { format: 'jpeg', quality: 88, resizeMode: 'none' } },
          { id: 'lossless', title: 'Keep lossless (PNG)', description: 'Original size lossless PNG export', values: { format: 'png', resizeMode: 'none' } },
        ],
      }
    }

    const bSpec = batchPresetSpec(tool.id)
    mountPresetTabs({
      container: root,
      fieldsWrap: grid,
      toolId: tool.id,
      heading: bSpec.heading,
      presets: bSpec.presets,
      defaultId: bSpec.defaultId,
      readValues: () => Object.fromEntries([...controls].map(([k, el]) => [k, el.value])),
      onApply(presetValues) {
        for (const [key, val] of Object.entries(presetValues)) {
          const el = controls.get(key)
          if (!el) continue
          el.value = String(val)
          ctx.values[key] = el.value
          el.dispatchEvent(new Event('change', { bubbles: true }))
        }
        updateControls()
      },
      onModeChange: m => { if (m === 'advanced') updateControls() },
    })

    function metaFor(item) {
      return item.width && item.height ? `${sizeLabel(item.file.size)} · ${item.width}×${item.height}` : sizeLabel(item.file.size)
    }

    function openLightbox(index, opener) {
      openGalleryLightbox({
        items: items.map(item => ({ src: item.url, name: item.file.name, subtitle: metaFor(item) })),
        startIndex: index,
        opener,
      })
    }

    function move(from, to) {
      if (from === to || from < 0 || to < 0 || to >= items.length) return
      const movedUid = items[from].uid
      flipRows(rows, movedUid, () => {
        items.splice(to, 0, items.splice(from, 1)[0])
        ctx.setFileOrder(items.map(item => item.file))
        render()
      })
      rows.children[to]?.focus({ preventScroll: true })
    }

    function render() {
      rows.replaceChildren()
      items.forEach((item, index) => {
        const { file, url, uid } = item
        const row = append(rows, 'li', { draggable: true, tabIndex: -1 })
        row.dataset.batchUid = String(uid)

        const trigger = append(row, 'button', { type: 'button', className: 'batch-card-trigger', ariaLabel: `Preview ${file.name}` })
        const frame = append(trigger, 'span', { className: 'batch-thumb-frame' })
        append(frame, 'img', { src: url, alt: '', decoding: 'async' })
        if (items.length > 1) append(frame, 'span', { className: 'file-page-badge', textContent: String(index + 1), ariaHidden: 'true' })
        const info = append(trigger, 'span', { className: 'batch-item-name' })
        append(info, 'strong', { textContent: file.name })
        const small = append(info, 'small', { textContent: metaFor(item) })
        item._metaNode = small
        trigger.onclick = () => openLightbox(index, trigger)

        const actions = append(row, 'div', { className: 'batch-item-actions' })
        for (const [label, action, disabled] of [
          ['Earlier', () => move(index,index-1), index === 0],
          ['Later', () => move(index,index+1), index === items.length-1],
          ['Remove', () => { URL.revokeObjectURL(url); urls.delete(url); items.splice(index,1); ctx.setFileOrder(items.map(i => i.file)); render(); (rows.children[Math.min(index,items.length-1)] || addButton).focus() }, false]
        ]) append(actions,'button',{ type: 'button', className: 'button', textContent: label, ariaLabel: label + ' ' + file.name, disabled, onclick: action })
        row.ondragstart = e => { dragged = index; row.classList.add('is-dragging'); e.dataTransfer.setData('application/x-vipervoid-batch-index', String(index)); e.dataTransfer.effectAllowed = 'move' }
        row.ondragend = () => { dragged = undefined; row.classList.remove('is-dragging') }
        row.ondragover = e => { if (dragged !== undefined) e.preventDefault() }
        row.ondrop = e => { if (dragged === undefined) return; e.preventDefault(); e.stopPropagation(); move(dragged,index); dragged = undefined }
      })
      save.disabled = working || !items.length
      save.textContent = working ? 'Processing images…' : 'Export ZIP (' + items.length + ')'
    }
    function add(files) {
      for (const file of files) {
        const url = URL.createObjectURL(file)
        urls.add(url)
        const item = { file, url, uid: ++batchUid, width: 0, height: 0 }
        items.push(item)
        const probe = new Image()
        probe.onload = () => {
          if (disposed || !urls.has(url)) return
          item.width = probe.naturalWidth
          item.height = probe.naturalHeight
          if (item._metaNode?.isConnected) item._metaNode.textContent = metaFor(item)
        }
        probe.src = url
      }
      render()
    }
    save.onclick = async () => {
      const values = {}
      for (const [key, el] of controls) {
        if (el.dataset.inactive === '1') continue
        if (!grid.hidden && el.parentElement.hidden) continue
        if (!el.reportValidity()) return
        values[key] = el.value
      }
      const files = items.map(item => item.file)
      working = true
      render()
      try {
        const result = await tool.run({ files, values })
        if (!disposed) { ctx.setResult(result); ctx.remember() }
      } catch (error) {
        if (!disposed) ctx.setError(error.message)
      } finally { working = false; if (!disposed) render() }
    }
    add(ctx.files)
    return () => { disposed = true; for (const url of urls) URL.revokeObjectURL(url) }
  }
}
