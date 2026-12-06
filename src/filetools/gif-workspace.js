import { settings } from './shared.js'

export function gifWorkspace(tool) {
  return (container, context) => {
    const values = settings(tool.fields)
    const entries = []
    const stage = document.createElement('div'), toolbar = document.createElement('div'), list = document.createElement('ol')
    const status = document.createElement('output'), picker = document.createElement('input')
    const style = document.createElement('style')
    style.textContent = `
      .gif-frame-list { display:grid; grid-template-columns:repeat(auto-fill,minmax(min(100%, 210px),1fr)); gap:12px; margin:0; padding:0; }
      .gif-frame-list li { list-style:none; display:grid; gap:6px; border:1px solid #8b859688; border-radius:8px; padding:8px; overflow-wrap:anywhere; }
      .gif-frame-list img { display:block; width:100%; height:96px; object-fit:contain; background:#85809025; }
      .gif-frame-list .button-row, .gif-controls { flex-wrap:wrap; }
    `
    toolbar.className = 'button-row gif-controls'
    list.className = 'gif-frame-list'
    stage.className = 'field-grid'
    picker.type = 'file'
    picker.accept = 'image/*,.svg'
    picker.multiple = true
    picker.hidden = true
    status.setAttribute('aria-live', 'polite')
    let dragged, disposed = false, working = false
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
    toolbar.append(command('Add frames', () => picker.click()), picker, save)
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
      if (descriptor.type === 'checkbox') node.checked = values[descriptor.key]
      else node.value = values[descriptor.key]
      node.addEventListener('input', () => {
        values[descriptor.key] = descriptor.type === 'checkbox' ? node.checked : node.value
        if (descriptor.key === 'delay') refresh()
      })
      stage.append(label(descriptor.label, node))
      if (descriptor.key === 'width') {
        const presets = document.createElement('div')
        presets.className = 'button-row gif-controls'
        for (const width of [64, 128, 256, 600]) presets.append(command(width + ' px', () => { node.value = values.width = width }))
        stage.append(presets)
      }
    }
    container.append(style, toolbar, stage, status, list)
    add(context.files)

    function add(files) {
      for (const file of files) entries.push({ file, url: URL.createObjectURL(file), delay: undefined })
      refresh()
    }
    function shift(entry, position) {
      const from = entries.indexOf(entry)
      if (from < 0 || position < 0 || position >= entries.length || from === position) return
      entries.splice(from, 1)
      entries.splice(position, 0, entry)
      refresh()
    }
    function refreshStatus() {
      if (working) return
      status.value = entries.length ? entries.length + (entries.length === 1 ? ' frame' : ' frames') : 'Choose images to create an animation.'
      save.disabled = !entries.length
    }
    function refresh() {
      list.replaceChildren()
      for (const [index, item] of entries.entries()) {
        const row = document.createElement('li'), preview = document.createElement('img'), caption = document.createElement('span')
        row.draggable = true
        row.addEventListener('dragstart', event => {
          dragged = item
          event.dataTransfer.setData('text/plain', item.file.name)
        })
        row.addEventListener('dragend', () => { dragged = undefined })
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
        row.append(preview, caption, label(`Frame ${index + 1} duration (ms)`, delay), actions)
        list.append(row)
      }
      refreshStatus()
    }

    return () => {
      disposed = true
      entries.forEach(item => URL.revokeObjectURL(item.url))
    }
  }
}

