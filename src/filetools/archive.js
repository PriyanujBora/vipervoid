import { archiveEntries } from './files.js'
import { sizeLabel, stem, zipResult } from './shared.js'

function button(title, action) {
  const node = document.createElement('button')
  node.type = 'button'
  node.className = 'button'
  node.textContent = title
  node.addEventListener('click', action)
  return node
}
function row() {
  const node = document.createElement('div')
  node.className = 'button-row'
  return node
}
function labeled(text, control) {
  const node = document.createElement('label')
  node.className = 'input-label'
  node.append(text, control)
  return node
}
function textField(value = '') {
  const node = document.createElement('input')
  node.type = 'text'
  node.value = value
  return node
}
function table(headers) {
  const node = document.createElement('table')
  const header = node.createTHead().insertRow()
  for (const value of headers) {
    const cell = document.createElement('th')
    cell.scope = 'col'
    cell.textContent = value
    header.append(cell)
  }
  const body = node.createTBody()
  return { node, body }
}
function style(container) {
  const node = document.createElement('style')
  node.textContent = `
    .archive-list { overflow: auto; max-height: 55vh; }
    .archive-list table { border-collapse: collapse; width: 100%; }
    .archive-list th, .archive-list td { text-align: left; padding: 7px 10px; border-bottom: 1px solid rgb(150 150 150 / .35); }
    .archive-list th { font-weight: 600; }
    .archive-list td:first-child { overflow-wrap: anywhere; }
    .archive-row { flex-wrap: wrap; }
  `
  container.append(node)
}
function wrap(table) {
  const list = document.createElement('div')
  list.className = 'archive-list'
  list.append(table)
  return list
}
function folderPicker() {
  const node = document.createElement('input')
  node.type = 'file'
  node.multiple = true
  node.webkitdirectory = true
  node.hidden = true
  return node
}

async function writeFolder(directory, entries) {
  for (const [original, content] of entries) {
    const path = original.replaceAll('\\', '/').split('/').filter(part => part && part !== '.' && part !== '..')
      .map(part => part.replace(/[<>:"|?*\x00-\x1f]/g, '_').replace(/[. ]+$/, '') || '_')
    const name = path.pop()
    if (!name) continue
    let parent = directory
    for (const child of path) parent = await parent.getDirectoryHandle(child, { create: true })
    let available = name
    const prefix = stem(name), extension = name.slice(prefix.length)
    for (let number = 2; ; number++) {
      try {
        await parent.getFileHandle(available)
      } catch (error) {
        if (error.name === 'NotFoundError') break
        if (error.name !== 'TypeMismatchError') throw error
      }
      available = `${prefix}-${number}${extension}`
    }
    const file = await parent.getFileHandle(available, { create: true })
    const stream = await file.createWritable()
    try {
      await stream.write(content)
      await stream.close()
    } catch (error) {
      await stream.abort()
      throw error
    }
  }
}

export function archiveBrowser() {
  return (container, context) => {
    style(container)
    const controls = row(), status = document.createElement('output')
    controls.classList.add('archive-row')
    status.setAttribute('aria-live', 'polite')
    controls.append(button('Choose ZIP', context.pickFiles))
    container.append(controls, status)
    const file = context.files.at(-1)
    if (!file) return
    const filter = textField(), { node, body } = table(['Entry', 'Original size', 'Compressed'])
    const selection = new Set()
    let entries = [], closed = false, visibleCount = 0
    const all = button('Select visible', () => {
      for (const entry of visible()) if (!entry.name.endsWith('/')) selection.add(entry.name)
      refresh()
    })
    const clear = button('Clear selection', () => { selection.clear(); refresh() })
    const extract = button('Extract', () => save(false))
    const asZip = button('Download selected ZIP', () => save(true))
    const folder = typeof window.showDirectoryPicker === 'function' ? button('Save to folder', async () => {
      try {
        const directory = await window.showDirectoryPicker({ mode: 'readwrite' })
        const { output } = await archiveEntries(file, [...selection])
        await writeFolder(directory, Object.entries(output))
        status.textContent = `Saved ${Object.keys(output).length} files.`
      } catch (error) {
        if (error.name !== 'AbortError') context.setError(error.message)
      }
    }) : null
    controls.append(labeled('Filter files', filter), all, clear, extract, asZip)
    if (folder) controls.append(folder)
    container.append(wrap(node))
    filter.addEventListener('input', refresh)
    status.textContent = 'Opening archive…'
    archiveEntries(file).then(result => {
      if (closed) return
      entries = result.entries
      for (const { name } of entries) if (!name.endsWith('/')) selection.add(name)
      refresh()
    }).catch(error => { if (!closed) context.setError(error.message) })
    function visible() {
      const term = filter.value.trim().toLocaleLowerCase()
      return entries.filter(entry => entry.name.toLocaleLowerCase().includes(term))
    }
    function update() {
      status.textContent = `${file.name} · ${selection.size} selected · ${entries.length} entries${visibleCount > 1200 ? ' · Showing the first 1,200 matches' : ''}`
      extract.disabled = asZip.disabled = !selection.size
      extract.textContent = `Extract (${selection.size})`
      if (folder) folder.disabled = !selection.size
    }
    function refresh() {
      body.replaceChildren()
      const matches = visible()
      visibleCount = matches.length
      for (const { name, size, originalSize } of matches.slice(0, 1200)) {
        const line = body.insertRow(), nameCell = line.insertCell()
        if (name.endsWith('/')) nameCell.textContent = name
        else {
          const check = document.createElement('input'), checkbox = document.createElement('label')
          check.type = 'checkbox'
          check.checked = selection.has(name)
          check.setAttribute('aria-label', `Select ${name}`)
          check.addEventListener('change', () => {
            if (check.checked) selection.add(name)
            else selection.delete(name)
            update()
          })
          checkbox.append(check, ' ', name)
          nameCell.append(checkbox)
        }
        line.insertCell().textContent = sizeLabel(originalSize)
        line.insertCell().textContent = sizeLabel(size)
      }
      update()
    }
    async function save(forceArchive) {
      status.textContent = 'Extracting selected entries…'
      try {
        const { output } = await archiveEntries(file, [...selection])
        if (closed) return
        const extracted = Object.entries(output)
        if (extracted.length === 1 && !forceArchive) {
          const [name, contents] = extracted[0]
          const filename = name.replaceAll('\\', '/').split('/').at(-1)
          context.setResult({ blob: new Blob([contents], { type: 'application/octet-stream' }), filename })
        } else context.setResult(await zipResult(extracted, `${stem(file.name)}-selected.zip`, 0))
        context.remember()
        update()
      } catch (error) {
        if (!closed) context.setError(error.message)
      }
    }
    return () => { closed = true }
  }
}

export function archiveCreator() {
  return (container, context) => {
    style(container)
    const controls = row(), name = textField('archive'), level = document.createElement('select'), files = [...context.files]
    const pick = folderPicker(), status = document.createElement('output')
    const { node, body } = table(['Name', 'Size', ''])
    controls.classList.add('archive-row')
    status.setAttribute('aria-live', 'polite')
    for (const [value, label] of [[0, 'Store'], [2, 'Fast'], [6, 'Balanced'], [9, 'Smallest']]) level.add(new Option(label, String(value)))
    level.value = '6'
    const save = button('Create ZIP', async () => {
      save.disabled = true
      try {
        const entries = files.map(item => [item.webkitRelativePath || item.name, item])
        const result = await zipResult(entries, `${name.value.trim().replace(/\.zip$/i, '') || 'archive'}.zip`, Number(level.value))
        context.setResult(result)
        context.remember()
      } catch (error) {
        context.setError(error.message)
      } finally {
        save.disabled = !files.length
      }
    })
    save.classList.add('primary')
    const items = document.createElement('input')
    items.type = 'file'
    items.multiple = true
    items.hidden = true
    for (const input of [items, pick]) input.addEventListener('change', () => {
      files.push(...input.files)
      input.value = ''
      refresh()
    })
    controls.append(button('Add files', () => items.click()), button('Add folder', () => pick.click()), items, pick, labeled('Archive name', name), labeled('Compression', level), save)
    container.append(controls, status, wrap(node))
    function refresh() {
      body.replaceChildren()
      let size = 0
      for (const [index, file] of files.entries()) {
        const item = body.insertRow()
        size += file.size
        item.insertCell().textContent = file.webkitRelativePath || file.name
        item.insertCell().textContent = sizeLabel(file.size)
        const remove = button('Remove', () => { files.splice(index, 1); refresh() })
        remove.setAttribute('aria-label', `Remove ${file.name}`)
        item.insertCell().append(remove)
      }
      status.textContent = `${files.length} ${files.length === 1 ? 'file' : 'files'} · ${sizeLabel(size)}`
      save.disabled = !files.length
    }
    refresh()
  }
}

