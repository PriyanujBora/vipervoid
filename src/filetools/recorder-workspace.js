import { record } from './media.js'

export function recordingWorkspace(id) {
  return (container, context) => {
    const screen = id === 'screen-recorder', video = id !== 'voice-recorder'
    const toolbar = document.createElement('div'), player = document.createElement(video ? 'video' : 'audio'), status = document.createElement('output')
    toolbar.className = 'button-row'
    toolbar.style.flexWrap = 'wrap'
    player.playsInline = true
    player.muted = true
    player.hidden = !video
    player.style.cssText = 'width:min(100%,850px);max-height:56vh;background:#141a2a'
    player.setAttribute('aria-label', 'Live camera or screen preview')
    status.setAttribute('aria-live', 'polite')
    const system = document.createElement('input'), systemLabel = document.createElement('label')
    system.type = 'checkbox'
    system.checked = true
    systemLabel.append(system, screen ? ' Include tab or system audio' : ' Include microphone')
    systemLabel.hidden = !video
    const mirror = document.createElement('input'), mirrorLabel = document.createElement('label')
    mirror.type = 'checkbox'
    mirrorLabel.hidden = screen || !video
    mirrorLabel.append(mirror, ' Mirror preview')
    mirror.addEventListener('change', () => { player.style.transform = mirror.checked ? 'scaleX(-1)' : '' })
    const containerType = document.createElement('select'), containerLabel = document.createElement('label')
    for (const option of ['Browser default', 'WebM', 'MP4']) containerType.add(new Option(option))
    containerLabel.className = 'input-label'
    containerLabel.append('Format', containerType)
    let stream, session, disposed = false, pending = false, phase = 'idle', elapsed = 0, started = 0, ticks, meterFrame, micContext
    const elapsedInfo = document.createElement('output'), meter = document.createElement('meter')
    elapsedInfo.setAttribute('aria-label', 'Elapsed recording time')
    meter.min = 0
    meter.max = 1
    meter.hidden = true
    meter.setAttribute('aria-label', 'Microphone level')
    function action(label, run) {
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'button'
      button.textContent = label
      button.addEventListener('click', run)
      return button
    }
    const preview = action(screen ? 'Share screen preview' : video ? 'Start camera preview' : 'Start microphone preview', startPreview)
    const begin = action('Record', beginRecording)
    begin.classList.add('primary')
    const pause = action('Pause', toggle)
    const stop = action('Stop recording', () => {
      if (!session) return
      if (phase === 'recording') elapsed += performance.now() - started
      phase = 'finishing'
      session.halt()
      refresh()
    })
    const close = action('Release source', () => { release(); refresh() })
    toolbar.append(preview, begin, pause, stop, close, systemLabel, mirrorLabel, containerLabel)
    container.append(toolbar, status, elapsedInfo, meter, player)
    refresh()

    function updateElapsed() {
      const time = (elapsed + (phase === 'recording' ? performance.now() - started : 0)) / 1000
      elapsedInfo.value = Math.max(0, time).toFixed(1) + ' seconds'
    }

    function refresh() {
      preview.disabled = pending || Boolean(stream)
      begin.disabled = pending || Boolean(session)
      pause.disabled = !['recording', 'paused'].includes(phase)
      stop.disabled = !['recording', 'paused'].includes(phase)
      close.disabled = !stream || Boolean(session)
      system.disabled = Boolean(stream) || pending
      containerType.disabled = Boolean(session) || pending
      pause.textContent = phase === 'paused' ? 'Resume' : 'Pause'
      status.value = { idle: 'Ready', preview: 'Live preview', recording: 'Recording', paused: 'Paused', finishing: 'Finishing recording', complete: 'Recording ready' }[phase]
      updateElapsed()
    }

    function release() {
      clearInterval(ticks)
      cancelAnimationFrame(meterFrame)
      if (micContext) micContext.close().catch(() => {})
      micContext = undefined
      meter.hidden = true
      player.srcObject = null
      stream?.getTracks().forEach(track => track.stop())
      stream = undefined
      phase = 'idle'
    }

    async function open() {
      if (stream) return stream
      const devices = navigator.mediaDevices
      if (!devices) throw new Error('Capture requires a secure browser context and device access.')
      pending = true
      refresh()
      try {
        const input = await (screen ? devices.getDisplayMedia({ video: true, audio: system.checked }) : devices.getUserMedia({ video, audio: !video || system.checked }))
        if (disposed) {
          input.getTracks().forEach(track => track.stop())
          return
        }
        stream = input
        if (video) {
          player.srcObject = stream
          player.play().catch(() => {})
        }
        const Context = globalThis.AudioContext || globalThis.webkitAudioContext
        if (Context && stream.getAudioTracks().length) {
          try {
            micContext = new Context()
            micContext.resume().catch(() => {})
            const signal = micContext.createMediaStreamSource(stream), analyser = micContext.createAnalyser()
            signal.connect(analyser)
            const sample = new Float32Array(analyser.fftSize)
            meter.hidden = false
            function inspect() {
              analyser.getFloatTimeDomainData(sample)
              meter.value = Math.min(1, Math.sqrt(sample.reduce((sum, value) => sum + value * value, 0) / sample.length) * 4)
              meterFrame = requestAnimationFrame(inspect)
            }
            inspect()
          } catch {}
        }
        for (const track of stream.getTracks()) track.addEventListener('ended', () => {
          if (disposed || !stream) return
          if (session) session.halt()
          else { release(); refresh() }
        }, { once: true })
        phase = 'preview'
        return stream
      } finally {
        pending = false
        if (!disposed) refresh()
      }
    }

    async function startPreview() {
      try { await open() } catch (error) { if (!disposed) context.setError(error.message) }
    }

    async function beginRecording() {
      try {
        const input = await open()
        if (disposed || !input) return
        session = record(input, video ? 'video' : 'audio', { container: containerType.value })
        elapsed = 0
        started = performance.now()
        phase = 'recording'
        ticks = setInterval(updateElapsed, 150)
        refresh()
        const result = await session.done
        if (!disposed) {
          if (phase === 'recording') elapsed += performance.now() - started
          context.remember()
          context.setResult(result)
          release()
          phase = 'complete'
        }
      } catch (error) {
        if (!disposed) { release(); context.setError(error.message) }
      } finally {
        session = undefined
        if (!disposed) refresh()
      }
    }

    function toggle() {
      if (phase === 'recording') {
        session.pause()
        elapsed += performance.now() - started
        phase = 'paused'
      } else if (phase === 'paused') {
        session.resume()
        started = performance.now()
        phase = 'recording'
      }
      refresh()
    }

    return () => {
      disposed = true
      session?.halt()
      release()
    }
  }
}

