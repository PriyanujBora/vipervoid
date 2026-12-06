const frames = 8
const digits = value => value.toFixed(2)
const clamp = (value, min, max) => Math.max(min, Math.min(max, value))

function mediaEvent(video, name, signal) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => fail(new Error('Frame preview timed out.')), 4500)
    function clean() {
      clearTimeout(timeout)
      video.removeEventListener(name, done)
      video.removeEventListener('error', error)
      signal.removeEventListener('abort', abort)
    }
    function done() { clean(); resolve() }
    function fail(problem) { clean(); reject(problem) }
    function error() { fail(new Error('Unable to decode frame preview.')) }
    function abort() { fail(new Error('Preview canceled.')) }
    if (signal.aborted) { abort(); return }
    video.addEventListener(name, done, { once: true })
    video.addEventListener('error', error, { once: true })
    signal.addEventListener('abort', abort, { once: true })
  })
}

export function makeVideoTimeline(url, { onRange, onSeek }) {
  const section = document.createElement('section'), title = document.createElement('h2'), status = document.createElement('output')
  const deck = document.createElement('div'), strip = document.createElement('div'), edges = document.createElement('div')
  const range = document.createElement('div'), selected = document.createElement('div'), playhead = document.createElement('div')
  const startLabel = document.createElement('span'), endLabel = document.createElement('span'), style = document.createElement('style')
  section.className = 'video-timeline'
  section.setAttribute('aria-label', 'Trim timeline')
  title.textContent = 'Trim'
  status.setAttribute('aria-live', 'polite')
  status.className = 'video-timeline-status'
  deck.className = 'video-timeline-deck'
  strip.className = 'video-timeline-frames'
  range.className = 'video-timeline-range'
  selected.className = 'video-timeline-selected'
  playhead.className = 'video-timeline-playhead'
  edges.className = 'video-timeline-edges'
  strip.setAttribute('aria-hidden', 'true')
  selected.setAttribute('aria-hidden', 'true')
  playhead.setAttribute('aria-hidden', 'true')
  const tiles = Array.from({ length: frames }, () => {
    const tile = document.createElement('span')
    strip.append(tile)
    return tile
  })
  const controls = {}
  const state = { duration: 0, start: 0, end: 0, playhead: 0 }
  let loading, loadingDuration = 0, disposed = false
  const gap = () => Math.min(.01, state.duration)
  for (const key of ['start', 'end']) {
    const handle = document.createElement('button')
    handle.className = 'video-timeline-handle video-timeline-' + key
    handle.type = 'button'
    handle.setAttribute('role', 'slider')
    handle.setAttribute('aria-label', key === 'start' ? 'Timeline start' : 'Timeline end')
    handle.setAttribute('aria-orientation', 'horizontal')
    handle.addEventListener('pointerdown', event => {
      if (event.button !== 0 || !state.duration) return
      event.stopPropagation()
      handle.focus()
      handle.setPointerCapture(event.pointerId)
    })
    handle.addEventListener('pointermove', event => {
      if (handle.hasPointerCapture(event.pointerId)) apply(key, timeAt(event))
    })
    handle.addEventListener('keydown', event => {
      if (!state.duration) return
      const [min, max] = limits(key)
      const step = event.shiftKey ? .1 : .01
      const actions = {
        ArrowLeft: state[key] - step, ArrowDown: state[key] - step,
        ArrowRight: state[key] + step, ArrowUp: state[key] + step,
        PageDown: state[key] - 1, PageUp: state[key] + 1, Home: min, End: max,
      }
      if (!Object.hasOwn(actions, event.key)) return
      event.preventDefault()
      event.stopPropagation()
      apply(key, actions[event.key])
    })
    controls[key] = handle
    range.append(handle)
  }
  range.prepend(selected, playhead)
  deck.append(strip, range)
  edges.append(startLabel, endLabel)
  section.append(style, title, deck, edges, status)
  style.textContent = `
    .video-timeline { --trim-ink:var(--accent, #3cb37c); width:min(100%,850px); display:grid; gap:5px; }
    .video-timeline > h2 { font-size:inherit; margin:0; }
    .video-timeline-deck { position:relative; cursor:crosshair; margin-inline:9px; touch-action:pan-y; }
    .video-timeline-frames { display:grid; grid-template-columns:repeat(8,minmax(0,1fr)); height:clamp(36px,7vw,66px); overflow:hidden; border:1px solid #7f778799; border-radius:6px; }
    .video-timeline-frames span { min-width:0; background:repeating-linear-gradient(135deg,#9692a343 0 3px,#9692a317 3px 7px); }
    .video-timeline-frames img { display:block; width:100%; height:100%; object-fit:cover; }
    .video-timeline-range { position:absolute; inset:0; pointer-events:none; }
    .video-timeline-selected { position:absolute; height:100%; top:0; border:2px solid var(--trim-ink); box-shadow:0 0 0 100vw #120e1b77; clip-path:inset(0 -100vw); }
    .video-timeline-range { clip-path:inset(-3px -10px); }
    .video-timeline-playhead { position:absolute; height:100%; top:0; width:2px; transform:translateX(-1px); background:#fff; box-shadow:0 0 3px #191422; }
    .video-timeline-handle { pointer-events:auto; touch-action:none; position:absolute; top:0; height:100%; width:16px; border:0; transform:translateX(-50%); border-radius:4px; background:var(--trim-ink); cursor:ew-resize; padding:0; }
    .video-timeline-handle::after { content:''; display:block; margin:auto; width:2px; height:40%; border-left:1px solid #251630; border-right:1px solid #251630; }
    .video-timeline-handle:focus-visible { outline:2px solid white; outline-offset:2px; z-index:2; }
    .video-timeline-edges { display:flex; justify-content:space-between; gap:7px; font-variant-numeric:tabular-nums; font-size:.85em; }
    .video-timeline-status { font-size:.82em; min-height:1em; }
  `

  deck.addEventListener('click', event => {
    if (event.button === 0 && state.duration && !event.target.closest('button')) onSeek(timeAt(event))
  })

  function limits(key) {
    return key === 'start' ? [0, Math.max(0, state.end - gap())] : [Math.min(state.duration, state.start + gap()), state.duration]
  }
  function timeAt(event) {
    const box = deck.getBoundingClientRect()
    return clamp((event.clientX - box.left) / box.width * state.duration, 0, state.duration)
  }
  function apply(key, seconds) {
    const [min, max] = limits(key)
    const snapped = seconds <= min || seconds >= max ? seconds : Math.round(seconds * 100) / 100
    const value = Number(clamp(snapped, min, max).toFixed(5))
    state[key] = value
    repaint()
    onRange(key, value)
  }
  function repaint() {
    const duration = state.duration || 1
    const percent = value => value / duration * 100 + '%'
    selected.style.left = percent(state.start)
    selected.style.width = percent(state.end - state.start)
    playhead.style.left = percent(state.playhead)
    for (const [key, handle] of Object.entries(controls)) {
      const [min, max] = limits(key)
      handle.style.left = percent(state[key])
      handle.disabled = !state.duration
      handle.setAttribute('aria-valuemin', digits(min))
      handle.setAttribute('aria-valuemax', digits(max))
      handle.setAttribute('aria-valuenow', digits(state[key]))
      handle.setAttribute('aria-valuetext', digits(state[key]) + ' seconds')
    }
    startLabel.textContent = 'Start ' + digits(state.start) + ' s'
    endLabel.textContent = 'End ' + digits(state.end) + ' s'
  }

  async function drawThumbnails(duration) {
    loading?.abort()
    const controller = new AbortController()
    loading = controller
    const { signal } = controller
    const reader = document.createElement('video')
    reader.muted = true
    reader.playsInline = true
    reader.preload = 'auto'
    status.value = 'Loading local thumbnails…'
    try {
      const ready = mediaEvent(reader, 'loadeddata', signal)
      reader.src = url
      await ready
      const canvas = document.createElement('canvas')
      const scale = 128 / Math.max(reader.videoWidth, reader.videoHeight)
      canvas.width = Math.max(1, Math.round(reader.videoWidth * scale))
      canvas.height = Math.max(1, Math.round(reader.videoHeight * scale))
      const paint = canvas.getContext('2d')
      for (const [i, tile] of tiles.entries()) {
        const time = duration * (i + .5) / frames
        if (Math.abs(reader.currentTime - time) > .002) {
          const sought = mediaEvent(reader, 'seeked', signal)
          reader.currentTime = time
          await sought
        }
        if (signal.aborted || disposed) return
        paint.drawImage(reader, 0, 0, canvas.width, canvas.height)
        const image = document.createElement('img')
        image.alt = ''
        image.draggable = false
        image.src = canvas.toDataURL('image/jpeg', .7)
        tile.replaceChildren(image)
      }
      if (!disposed) status.value = ''
    } catch {
      if (!signal.aborted && !disposed) status.value = 'Thumbnails are unavailable. The trim controls still work.'
    } finally {
      reader.removeAttribute('src')
      reader.load()
    }
  }

  repaint()
  return {
    section,
    update(duration, start, end, currentTime) {
      state.duration = Number.isFinite(duration) && duration > 0 ? duration : 0
      state.start = clamp(Number(start) || 0, 0, state.duration - gap())
      state.end = clamp(Number(end) || state.duration, state.start + gap(), state.duration)
      state.playhead = clamp(Number(currentTime) || 0, 0, state.duration)
      repaint()
      if (state.duration && (!loadingDuration || Math.abs(state.duration - loadingDuration) > .015)) {
        loadingDuration = state.duration
        drawThumbnails(state.duration)
      }
    },
    cleanup() {
      disposed = true
      loading?.abort()
    },
  }
}

