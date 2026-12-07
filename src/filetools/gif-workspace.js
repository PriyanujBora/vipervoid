import { settings } from './shared.js'
import { openGalleryLightbox } from '../file-queue.js'

let gifFrameUid = 0

function flipFrames(list, movedUid, doUpdate) {
  const before = new Map()
  for (const li of list.querySelectorAll('li[data-frame-uid]')) {
    before.set(li.dataset.frameUid, li.getBoundingClientRect())
  }
  doUpdate()
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  for (const li of list.querySelectorAll('li[data-frame-uid]')) {
    const oldRect = before.get(li.dataset.frameUid)
    if (!oldRect || typeof li.animate !== 'function') continue
    const newRect = li.getBoundingClientRect()
    const dx = oldRect.left - newRect.left
    const dy = oldRect.top - newRect.top
    if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) continue
    const isMoved = movedUid && li.dataset.frameUid === String(movedUid)
    const anim = li.animate(
      isMoved
        ? [{ transform: `translate(${dx}px, ${dy}px) scale(1.02)` }, { transform: 'translate(0, 0) scale(1)' }]
        : [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }],
      { duration: 260, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
    )
    anim.onfinish = anim.oncancel = () => {}
  }
}

export function gifWorkspace(tool) {
  return (container, context) => {
    const values = settings(tool.fields)
    const entries = []
    const stage = document.createElement('div'), toolbar = document.createElement('div'), list = document.createElement('ol')
    const previewWrap = document.createElement('div'), previewCanvasImg = document.createElement('img'), previewMeta = document.createElement('span')
    const status = document.createElement('output'), picker = document.createElement('input')
    const style = document.createElement('style')
    style.textContent = `
      .gif-frame-list { display:grid; grid-template-columns:repeat(auto-fill,minmax(min(100%, 210px),1fr)); gap:12px; margin:0; padding:0; }
      .gif-frame-list li { list-style:none; display:grid; gap:8px; border:1px solid var(--rule); border-radius:var(--radius-control, 10px); padding:9px; background:var(--surface); overflow-wrap:anywhere; transition:border-color 160ms ease; }
      .gif-frame-list li.is-dragging { opacity:.45; }
      .gif-thumb-btn { position:relative; display:block; width:100%; padding:0; border:1px solid var(--rule); border-radius:7px; overflow:hidden; background-color:var(--well); background-image:repeating-conic-gradient(color-mix(in srgb, var(--ink) 7%, transparent) 0% 25%, transparent 0% 50%); background-size:12px 12px; cursor:pointer; }
      .gif-thumb-btn:focus-visible { outline:2px solid var(--focus-ring); outline-offset:2px; }
      .gif-frame-list img { display:block; width:100%; height:112px; object-fit:contain; }
      .gif-frame-list .button-row, .gif-controls { flex-wrap:wrap; }
      .gif-live-preview { display:flex; align-items:center; gap:14px; padding:10px 12px; border:1px solid var(--rule); border-radius:var(--radius-control, 10px); background:var(--well); }
      .gif-live-preview[hidden] { display:none; }
      .gif-live-preview img { width:112px; height:84px; object-fit:contain; border-radius:6px; border:1px solid var(--rule); background:var(--raised); }
      .gif-live-preview span { font-size:13px; color:var(--muted); font-variant-numeric:tabular-nums; }
    `
    toolbar.className = 'button-row gif-controls'
    list.className = 'gif-frame-list'
    stage.className = 'field-grid'
    previewWrap.className = 'gif-live-preview'
    previewWrap.hidden = true
    previewCanvasImg.alt = 'Live frame animation preview'
    previewWrap.append(previewCanvasImg, previewMeta)

    picker.type = 'file'
    picker.accept = 'image/*,.svg'
    picker.multiple = true
    picker.hidden = true
    status.setAttribute('aria-live', 'polite')
    let dragged, disposed = false, working = false, playing = false, playTimer = null, playIndex = 0

    function stopPreview() {
      clearTimeout(playTimer)
      playTimer = null
    }
    function tickPreview() {
      stopPreview()
      if (!playing || disposed || !entries.length) {
        previewWrap.hidden = true
        return
      }
      playIndex = playIndex % entries.length
      const frame = entries[playIndex]
      const delay = Math.max(20, Number(frame.delay ?? values.delay) || 120)
      previewWrap.hidden = false
      previewCanvasImg.src = frame.url
      previewMeta.textContent = `Frame ${playIndex + 1} / ${entries.length} · ${delay} ms`
      playIndex = (playIndex + 1) % entries.length
      playTimer = setTimeout(tickPreview, delay)
    }

    function command(name, action) {
      const node = document.createElement('button')
      node.type = 'button'
      node.className = 'button'
      node.textContent = name
      node.addEventListener('click', action)
      return node
    }
    function label(name, control) {
      const node = document.createElement('label')
      node.className = 'input-label'
      node.append(name, control)
      return node
    }
    const save = command('Make GIF', async () => {
      if (working) return
      working = save.disabled = true
      status.value = 'Encoding GIF…'
      const current = entries.slice()
      try {
        const result = await tool.run({ files: current.map(item => item.file), values: { ...values, delays: current.map(item => item.delay) } })
        if (!disposed) {
          context.remember()
          context.setResult(result)
        }
      } catch (error) {
        if (!disposed) context.setError(error.message)
      } finally {
        working = false
        if (!disposed) refreshStatus()
      }
    })
    save.classList.add('primary')
    const previewToggle = command('Preview animation', () => {
      playing = !playing
      previewToggle.textContent = playing ? 'Stop preview' : 'Preview animation'
      previewToggle.setAttribute('aria-pressed', String(playing))
      if (playing) { playIndex = 0; tickPreview() }
      else { stopPreview(); previewWrap.hidden = true }
    })
    previewToggle.setAttribute('aria-pressed', 'false')
    toolbar.append(command('Add frames', () => picker.click()), previewToggle, picker, save)
    picker.addEventListener('change', () => {
      add(picker.files)
      picker.value = ''
    })
    for (const descriptor of tool.fields) {
      const node = document.createElement(descriptor.type === 'select' ? 'select' : 'input')
      if (descriptor.type === 'select') {
        for (const option of descriptor.options) node.add(new Option(option))
      } else {
        node.type = descriptor.type
        for (const prop of ['min', 'max', 'step']) if (descriptor[prop] !== undefined) node.setAttribute(prop, descriptor[prop])
      }
      if (descriptor.type === 'checkbox') {
        node.checked = values[descriptor.key]
        const checkWrap = document.createElement('label')
        checkWrap.className = 'check-label'
        checkWrap.append(node, descriptor.label)
        stage.append(checkWrap)
      } else {
        node.value = values[descriptor.key]
        stage.append(label(descriptor.label, node))
      }
      node.addEventListener('input', () => {
        values[descriptor.key] = descriptor.type === 'checkbox' ? node.checked : node.value
        if (descriptor.key === 'delay') refresh()
      })
      if (descriptor.key === 'width') {
        const presets = document.createElement('div')
        presets.className = 'button-row gif-controls'
        for (const width of [64, 128, 256, 600]) presets.append(command(width + ' px', () => { node.value = values.width = width }))
        stage.append(presets)
      }
    }
    container.append(style, toolbar, previewWrap, stage, status, list)
    add(context.files)

    function add(files) {
      for (const file of files) entries.push({ file, url: URL.createObjectURL(file), delay: undefined, uid: ++gifFrameUid })
      refresh()
      if (playing) tickPreview()
    }
    function shift(entry, position) {
      const from = entries.indexOf(entry)
      if (from < 0 || position < 0 || position >= entries.length || from === position) return
      flipFrames(list, entry.uid, () => {
        entries.splice(from, 1)
        entries.splice(position, 0, entry)
        refresh()
      })
    }
    function refreshStatus() {
      if (working) return
      status.value = entries.length ? entries.length + (entries.length === 1 ? ' frame' : ' frames') : 'Choose images to create an animation.'
      save.disabled = !entries.length
      previewToggle.disabled = entries.length < 2
      if (entries.length < 2 && playing) {
        playing = false
        previewToggle.textContent = 'Preview animation'
        previewToggle.setAttribute('aria-pressed', 'false')
        stopPreview()
        previewWrap.hidden = true
      }
    }
    function refresh() {
      list.replaceChildren()
      for (const [index, item] of entries.entries()) {
        const row = document.createElement('li')
        row.dataset.frameUid = String(item.uid)
        const thumbBtn = document.createElement('button')
        thumbBtn.type = 'button'
        thumbBtn.className = 'gif-thumb-btn'
        thumbBtn.setAttribute('aria-label', `Preview frame ${index + 1}: ${item.file.name}`)
        const preview = document.createElement('img'), caption = document.createElement('span')
        row.draggable = true
        row.addEventListener('dragstart', event => {
          dragged = item
          row.classList.add('is-dragging')
          event.dataTransfer.setData('text/plain', item.file.name)
        })
        row.addEventListener('dragend', () => { dragged = undefined; row.classList.remove('is-dragging') })
        row.addEventListener('dragover', event => { if (dragged) event.preventDefault() })
        row.addEventListener('drop', event => {
          if (!dragged) return
          event.preventDefault()
          event.stopPropagation()
          shift(dragged, index)
          dragged = undefined
        })
        preview.alt = ''
        preview.src = item.url
        preview.loading = 'lazy'
        preview.draggable = false
        thumbBtn.append(preview)
        thumbBtn.addEventListener('click', () => {
          openGalleryLightbox({
            items: entries.map((f, i) => ({ src: f.url, name: f.file.name, subtitle: `Frame ${i + 1} · ${f.delay ?? values.delay} ms` })),
            startIndex: index,
            opener: thumbBtn,
          })
        })
        caption.textContent = `${index + 1}. ${item.file.name}`
        const delay = document.createElement('input')
        delay.type = 'number'
        delay.min = '20'
        delay.max = '10000'
        delay.step = '10'
        delay.value = item.delay ?? values.delay
        delay.addEventListener('input', () => { item.delay = delay.value === '' ? undefined : Number(delay.value) })
        const actions = document.createElement('div')
        actions.className = 'button-row'
        const earlier = command('Move up', () => shift(item, index - 1)), later = command('Move down', () => shift(item, index + 1))
        earlier.disabled = index === 0
        later.disabled = index === entries.length - 1
        earlier.setAttribute('aria-label', `Move frame ${index + 1} up`)
        later.setAttribute('aria-label', `Move frame ${index + 1} down`)
        const remove = command('Remove', () => {
          URL.revokeObjectURL(item.url)
          entries.splice(index, 1)
          refresh()
        })
        remove.setAttribute('aria-label', `Remove frame ${index + 1}`)
        actions.append(earlier, later, remove)
        row.append(thumbBtn, caption, label(`Frame ${index + 1} duration (ms)`, delay), actions)
        list.append(row)
      }
      refreshStatus()
    }

    return () => {
      disposed = true
      stopPreview()
      entries.forEach(item => URL.revokeObjectURL(item.url))
    }
  }
}
