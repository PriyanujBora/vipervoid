import { settings, sizeLabel } from './shared.js'
import { cropAspect, fitCrop, orientedSize } from './crop-geometry.js'
import { cropSurface } from './crop-surface.js'
import { makeVideoTimeline } from './video-timeline.js'

const FRAME_MODES = [
  ['Current frame', 'video-frames'],
  ['Many frames', 'video-frames'],
  ['Thumbnail sheet', 'video-thumbnails'],
]

function button(label, action) {
  const node = document.createElement('button')
  node.type = 'button'
  node.textContent = label
  node.className = 'button'
  node.addEventListener('click', action)
  return node
}
function label(text, value) {
  const node = document.createElement('label')
  node.className = 'input-label'
  node.append(text, value)
  return node
}
function field(item, value) {
  const node = document.createElement(item.type === 'select' ? 'select' : 'input')
  if (item.type === 'select') {
    for (const option of item.options) node.add(new Option(option.label ?? option, option.value ?? option))
  } else {
    node.type = item.type
    for (const attr of ['min', 'max', 'step', 'placeholder']) if (item[attr] !== undefined) node.setAttribute(attr, item[attr])
  }
  if (item.type === 'checkbox') node.checked = Boolean(value)
  else node.value = value
  node.name = item.key
  return node
}

function stamp(seconds) {
  if (!Number.isFinite(seconds)) return '—'
  const second = Math.max(0, seconds), minutes = Math.floor(second / 60)
  return `${minutes}:${(second - minutes * 60).toFixed(2).padStart(5, '0')}`
}

export function mediaWorkspace(tool, source) {
  return (container, context) => {
    const toolbar = document.createElement('div')
    toolbar.className = 'button-row'
    toolbar.style.flexWrap = 'wrap'
    toolbar.append(button('Choose media', context.pickFiles))
    container.append(toolbar)
    const file = context.files.at(-1)
    if (!file) return

    const scene = document.createElement('div')
    scene.style.cssText = 'display:grid; gap:9px; max-width:100%'
    const moving = file.type.startsWith('video/') || tool.accept?.every(type => type.startsWith('video/'))
    const player = document.createElement(moving ? 'video' : 'audio')
    const isCrop = tool.id === 'video-crop'
    player.controls = !isCrop
    player.preload = 'metadata'
    if (moving) player.playsInline = true
    player.setAttribute('aria-label', moving ? 'Source video preview' : 'Source audio preview')
    if (!isCrop) player.style.cssText = 'width:min(100%,850px);max-height:55vh;display:block'
    const object = URL.createObjectURL(file)
    player.src = object
    const picture = document.createElement('img')
    picture.alt = 'Audio waveform'
    picture.hidden = true
    picture.style.cssText = 'width:min(100%,850px);cursor:crosshair'
    const track = document.createElement('input')
    track.type = 'range'
    track.min = '0'
    track.step = '.01'
    track.value = '0'
    track.disabled = true
    const metadata = document.createElement('output'), working = document.createElement('output')
    const selectors = document.createElement('div')
    selectors.className = 'button-row'
    selectors.style.flexWrap = 'wrap'
    const group = document.createElement('div')
    const cropper = isCrop ? cropSurface(player, selection => {
      const values = valuesFor(tool)
      values.crop = selection
      const size = sourceSize(values)
      for (const [key, offset, slack] of [['positionX', selection.left, size.width - selection.width], ['positionY', selection.top, size.height - selection.height]]) {
        values[key] = slack ? Math.round(offset / slack * 10000) / 100 : 50
        if (controls.has(key)) controls.get(key).value = values[key]
      }
    }, () => syncCrop('reset')) : null
    scene.append(cropper?.container || player, picture, label('Seek in source', track), metadata, selectors, group, working)
    container.append(scene)
    const controls = new Map(), preferences = new Map()
    let outputTool = tool, stopped = false, previewUrl, answering = false, clipPreview = false, movingCursor = false, previewAnimation
    const isFramePicker = ['video-inspector', 'video-frames', 'video-thumbnails'].includes(tool.id)
    const hasTrim = moving && !isFramePicker && (tool.id.startsWith('video-') || tool.id === 'mute-video') &&
      ['start', 'end'].every(key => tool.fields?.some(field => field.key === key))
    const timeline = hasTrim ? makeVideoTimeline(object, {
      onRange: (key, value) => setTrimValue(key, value, true),
      onSeek: value => seekSource(value),
    }) : null
    if (timeline) selectors.before(timeline.section)
    const mode = document.createElement('select')
    const playSource = button('Play source', () => {
      if (!player.paused) player.pause()
      else {
        clipPreview = false
        player.play().catch(error => context.setError(error.message))
      }
    })
    const chooseStart = button('Set start at playhead', () => setTime('start'))
    const chooseEnd = button('Set end at playhead', () => setTime('end'))
    const playRange = button('Play selection', () => {
      const values = preferences.get(outputTool.id), from = Number(values.start || 0), end = Number(values.end || 0) || player.duration
      if (!(end > from)) return context.setError('Choose an increasing time range.')
      player.currentTime = from
      clipPreview = true
      player.play().then(() => {
        cancelAnimationFrame(previewAnimation)
        previewAnimation = requestAnimationFrame(watchSelection)
      }).catch(error => { clipPreview = false; context.setError(error.message) })
    })
    if (isFramePicker) {
      for (const [name] of FRAME_MODES) mode.add(new Option(name))
      if (tool.id === 'video-thumbnails') mode.value = 'Thumbnail sheet'
      mode.addEventListener('change', refresh)
      selectors.append(label('Frame mode', mode))
    }
    selectors.append(chooseStart, chooseEnd, playRange)
    if (isCrop) {
      selectors.prepend(playSource)
      for (const event of ['play', 'pause', 'ended']) player.addEventListener(event, () => {
        playSource.textContent = player.paused ? 'Play source' : 'Pause source'
      })
    }
    const save = button('Export', saveResult)
    save.classList.add('primary')
    toolbar.append(save)
    if (tool.id === 'audio-trimmer' || tool.id === 'audio-inspector' || tool.id === 'audio-waveform') {
      const waveform = source.find(item => item.id === 'audio-waveform')
      waveform.run({ files: [file] }).then(result => {
        if (stopped || !result.blob) return
        previewUrl = URL.createObjectURL(result.blob)
        picture.src = previewUrl
        picture.hidden = false
      }).catch(() => {})
      picture.addEventListener('click', event => {
        if (!Number.isFinite(player.duration)) return
        const bounds = picture.getBoundingClientRect()
        player.currentTime = player.duration * (event.clientX - bounds.left) / bounds.width
      })
    }

    player.addEventListener('loadedmetadata', () => {
      if (player.duration === Infinity) {
        try { player.currentTime = Number.MAX_SAFE_INTEGER } catch {}
      }
      update()
      syncCrop()
    })
    player.addEventListener('durationchange', () => {
      if (Number.isFinite(player.duration) && player.currentTime > player.duration) player.currentTime = 0
      update()
    })
    player.addEventListener('timeupdate', () => {
      update()
    })
    player.addEventListener('pause', () => {
      clipPreview = false
      cancelAnimationFrame(previewAnimation)
    })
    track.addEventListener('input', () => {
      if (!Number.isFinite(player.duration)) return
      movingCursor = true
      seekSource(Number(track.value))
      movingCursor = false
    })
    player.addEventListener('error', () => {
      metadata.value = 'Source preview is unavailable. You can still try processing this file.'
    })
    refresh()
    update()

    function valuesFor(current) {
      if (!preferences.has(current.id)) preferences.set(current.id, settings(current.fields))
      return preferences.get(current.id)
    }
    function refresh() {
      if (isFramePicker) outputTool = source.find(candidate => candidate.id === FRAME_MODES.find(([label]) => mode.value === label)[1])
      const chosen = valuesFor(outputTool)
      const currentFrame = isFramePicker && mode.value === 'Current frame'
      const many = isFramePicker && mode.value === 'Many frames'
      if (many && !(Number(chosen.interval) > 0)) chosen.interval = 1
      group.replaceChildren()
      controls.clear()
      const grid = document.createElement('div')
      grid.className = 'field-grid'
      for (const item of outputTool.fields || []) {
        if (currentFrame && ['start', 'end', 'interval'].includes(item.key)) continue
        const input = field(item, chosen[item.key])
        const cropPosition = isCrop && ['positionX', 'positionY'].includes(item.key)
        input.addEventListener(cropPosition ? 'change' : 'input', () => {
          if (cropPosition && !Number.isFinite(input.valueAsNumber)) { input.value = chosen[item.key]; return }
          chosen[item.key] = item.type === 'checkbox' ? input.checked : input.value
          if (isCrop && ['ratio', 'positionX', 'positionY', 'angle', 'flip'].includes(item.key)) syncCrop(item.key)
          if (timeline && ['start', 'end'].includes(item.key)) update()
        })
        if (timeline && ['start', 'end'].includes(item.key)) input.addEventListener('change', () => {
          const value = item.key === 'end' && input.valueAsNumber === 0 ? player.duration : input.valueAsNumber
          if (Number.isFinite(value) && value >= 0 && value <= player.duration) seekSource(value)
        })
        controls.set(item.key, input)
        grid.append(label(item.label, input))
      }
      group.append(grid)
      if (cropper) group.prepend(cropper.fields)
      chooseStart.hidden = !controls.has('start')
      chooseEnd.hidden = !controls.has('end')
      playRange.hidden = !(controls.has('start') && controls.has('end'))
      if (currentFrame) save.textContent = 'Save current frame'
      else if (isFramePicker) save.textContent = mode.value === 'Many frames' ? 'Extract frames' : 'Make thumbnail sheet'
      else if (tool.id === 'video-to-gif') save.textContent = 'Download GIF'
      else if (tool.id === 'audio-inspector' || tool.id === 'audio-waveform') save.textContent = 'Waveform PNG'
      else save.textContent = tool.id.startsWith('video-') || tool.id === 'mute-video' ? 'Export video' : 'Save WAV'
    }

    function sourceSize(values) {
      return orientedSize(player.videoWidth, player.videoHeight, values.angle)
    }

    function syncCrop(changed) {
      if (!cropper || !player.videoWidth || !player.videoHeight) return
      const values = valuesFor(tool)
      const size = sourceSize(values)
      const aspect = cropAspect(size, values.ratio)
      const x = Number(values.positionX ?? 50), y = Number(values.positionY ?? 50)
      cropper.display(player.videoWidth, player.videoHeight, values.angle, values.flip)
      let next = values.crop
      if (changed === 'reset') next = fitCrop(size, aspect)
      else if (!next || changed === 'ratio' && values.ratio !== 'Free' || changed === 'angle' && aspect) next = fitCrop(size, aspect, x, y)
      else if (changed === 'positionX' || changed === 'positionY') {
        next = { ...next, left: Math.round((size.width - next.width) * x / 100), top: Math.round((size.height - next.height) * y / 100) }
      }
      cropper.select(next, aspect)
    }

    function setTime(key) {
      const value = Math.floor(player.currentTime * 100) / 100
      setTrimValue(key, value)
    }
    function setTrimValue(key, value, seek = false) {
      valuesFor(outputTool)[key] = value
      if (controls.has(key)) controls.get(key).value = value
      if (seek) seekSource(value)
      else update()
    }
    function seekSource(value) {
      if (!Number.isFinite(player.duration)) return
      clipPreview = false
      player.pause()
      player.currentTime = Math.min(value, player.duration)
      update()
    }
    function watchSelection() {
      if (!clipPreview || player.paused || stopped) return
      const end = Number(valuesFor(outputTool).end) || player.duration
      if (player.currentTime >= end - .005) {
        player.pause()
        player.currentTime = Math.min(end, player.duration)
        update()
      } else {
        if (timeline) {
          const range = valuesFor(outputTool)
          timeline.update(player.duration, range.start, range.end, player.currentTime)
        }
        previewAnimation = requestAnimationFrame(watchSelection)
      }
    }
    function update() {
      const usable = Number.isFinite(player.duration) && player.duration > 0
      track.disabled = !usable
      if (isCrop) playSource.disabled = !usable
      chooseStart.disabled = chooseEnd.disabled = playRange.disabled = !usable
      if (usable) {
        track.max = player.duration
        if (!movingCursor) track.value = Math.min(player.currentTime, player.duration)
      }
      const values = preferences.get(outputTool.id)
      timeline?.update(player.duration, values?.start, values?.end, player.currentTime)
      const dimensions = moving && player.videoWidth ? ` · ${player.videoWidth} × ${player.videoHeight} px` : ''
      metadata.value = `${file.name} · ${sizeLabel(file.size)}${dimensions} · ${stamp(player.currentTime)} / ${stamp(player.duration)}`
    }
    async function saveResult() {
      if (answering) return
      answering = true
      save.disabled = true
      const current = outputTool, values = { ...valuesFor(current) }
      if (isFramePicker && mode.value === 'Current frame') Object.assign(values, { start: player.currentTime, end: 0, interval: 0 })
      working.value = 'Processing media…'
      try {
        const result = await current.run({ files: [file], values })
        if (!stopped) {
          context.remember()
          const caption = isFramePicker && tool.id === 'video-inspector' ? metadata.value : ''
          context.setResult(caption ? { ...result, text: caption } : result)
          working.value = 'Export ready'
        }
      } catch (error) {
        if (!stopped) { working.value = ''; context.setError(error.message) }
      } finally {
        answering = false
        save.disabled = false
      }
    }

    return () => {
      stopped = true
      timeline?.cleanup()
      cancelAnimationFrame(previewAnimation)
      player.pause()
      player.removeAttribute('src')
      player.load()
      URL.revokeObjectURL(object)
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }
}

