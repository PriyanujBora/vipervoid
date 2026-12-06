import { formats, sizeLabel } from './shared.js'
import './batch-workspace.css'

function append(parent, tag, props = {}) {
  const el = document.createElement(tag)
  Object.assign(el, props)
  parent.append(el)
  return el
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
      for (const [key, match] of [['longest','fit'],['percent','percent'],['width','exact'],['height','exact']])
        controls.get(key).parentElement.hidden = mode.value !== match
      controls.get('background').parentElement.hidden = !['same','jpeg'].includes(format.value)
      controls.get('quality').parentElement.hidden = format.value === 'png'
    }
    format.onchange = mode.onchange = updateControls
    updateControls()
    function move(from, to) {
      if (from === to || from < 0 || to < 0 || to >= items.length) return
      items.splice(to, 0, items.splice(from, 1)[0])
      ctx.setFileOrder(items.map(item => item.file))
      render()
      rows.children[to].focus()
    }
    function render() {
      rows.replaceChildren()
      items.forEach(({ file, url }, index) => {
        const row = append(rows, 'li', { draggable: true, tabIndex: -1 })
        append(row, 'img', { src: url, alt: '', decoding: 'async' })
        const info = append(row, 'div', { className: 'batch-item-name' })
        append(info, 'strong', { textContent: file.name })
        append(info, 'small', { textContent: sizeLabel(file.size) })
        const actions = append(row, 'div', { className: 'batch-item-actions' })
        for (const [label, action, disabled] of [
          ['Earlier', () => move(index,index-1), index === 0],
          ['Later', () => move(index,index+1), index === items.length-1],
          ['Remove', () => { URL.revokeObjectURL(url); urls.delete(url); items.splice(index,1); ctx.setFileOrder(items.map(item => item.file)); render(); (rows.children[Math.min(index,items.length-1)] || addButton).focus() }, false]
        ]) append(actions,'button',{ type: 'button', className: 'button', textContent: label, ariaLabel: label + ' ' + file.name, disabled, onclick: action })
        row.ondragstart = e => { dragged = index; e.dataTransfer.setData('application/x-vipervoid-batch-index', String(index)); e.dataTransfer.effectAllowed = 'move' }
        row.ondragend = () => { dragged = undefined }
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
        items.push({ file, url })
      }
      render()
    }
    save.onclick = async () => {
      const values = {}
      for (const [key, el] of controls) {
        if (el.parentElement.hidden) continue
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

