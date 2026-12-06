import { sizeLabel } from './shared.js'

const sorted = rows => rows.sort((a, b) => b.bytes - a.bytes || a.name.localeCompare(b.name))
function summary(files, mode) {
  const groups = new Map()
  for (const file of files) {
    const path = file.webkitRelativePath || file.name
    const last = path.lastIndexOf('/')
    let name = path
    if (mode === 'By folder') name = last < 0 ? '(root)' : path.slice(0, last)
    if (mode === 'By type') name = file.name.includes('.') ? '.' + file.name.split('.').at(-1).toLowerCase() : '(no extension)'
    const group = groups.get(name) || { name, count: 0, bytes: 0 }
    group.bytes += file.size
    group.count++
    groups.set(name, group)
  }
  return sorted([...groups.values()])
}
export function folderWorkspace(id) {
  return (container, context) => {
    const tools = document.createElement('div'), choices = document.createElement('select'), data = document.createElement('table')
    const status = document.createElement('output')
    status.setAttribute('aria-live', 'polite')
    tools.className = 'button-row archive-row'
    const list = document.createElement('div')
    list.className = 'archive-list'
    const style = document.createElement('style')
    style.textContent = '.archive-row { flex-wrap: wrap; } .archive-list { max-height: 60vh; overflow: auto; } .archive-list table { width: 100%; border-collapse: collapse; } .archive-list th,.archive-list td { padding: 8px 10px; text-align: left; border-bottom: 1px solid rgb(150 150 150 / .35); overflow-wrap: anywhere; }'
    list.append(data)
    const head = data.createTHead().insertRow()
    for (const name of ['Name', 'Files', 'Size', 'Share']) {
      const heading = document.createElement('th')
      heading.scope = 'col'
      heading.textContent = name
      head.append(heading)
    }
    const results = data.createTBody()
    const files = [...context.files]
    const choose = document.createElement('input'), directory = document.createElement('input')
    for (const input of [choose, directory]) {
      input.type = 'file'
      input.multiple = true
      input.hidden = true
      input.addEventListener('change', () => {
        files.push(...input.files)
        input.value = ''
        refresh()
      })
    }
    directory.webkitdirectory = true
    for (const option of ['Largest files', 'By type', 'By folder']) choices.add(new Option(option))
    if (id === 'folder-inspector') choices.value = 'By folder'
    choices.setAttribute('aria-label', 'Group files')
    choices.addEventListener('change', refresh)
    const clear = button('Clear', () => { files.length = 0; refresh() })
    const report = button('Create report', () => {
      context.remember()
      context.setResult({ text: summary(files, choices.value).map(({ name, count, bytes }) => `${name}\t${count}\t${bytes} bytes`).join('\n') })
    })
    tools.append(button('Add files', () => choose.click()), button('Add folder', () => directory.click()), clear, choices, report, choose, directory)
    container.append(style, tools, status, list)
    refresh()
    function button(title, click) {
      const node = document.createElement('button')
      node.type = 'button'
      node.className = 'button'
      node.textContent = title
      node.addEventListener('click', click)
      return node
    }
    function refresh() {
      const total = files.reduce((sum, file) => sum + file.size, 0)
      results.replaceChildren()
      const rows = summary(files, choices.value)
      for (const { name, count, bytes } of rows.slice(0, 1200)) {
        const row = results.insertRow()
        row.insertCell().textContent = name
        row.insertCell().textContent = count
        row.insertCell().textContent = sizeLabel(bytes)
        row.insertCell().textContent = `${total ? (bytes / total * 100).toFixed(1) : '0.0'}%`
      }
      status.textContent = `${files.length} ${files.length === 1 ? 'file' : 'files'} · ${sizeLabel(total)}${rows.length > 1200 ? ' · Showing the first 1,200 rows' : ''}`
      clear.disabled = report.disabled = !files.length
    }
  }
}

