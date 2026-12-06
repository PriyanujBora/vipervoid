export function installSyntheticCapture() {
  const events = []
  const devices = navigator.mediaDevices
  if (!devices) throw new Error('Synthetic capture requires a secure browser context.')
  window.__captureFixture = { events }

  function wrapStop(track, cleanup) {
    const nativeStop = track.stop.bind(track)
    let stopped = false
    track.stop = () => {
      if (stopped) return
      stopped = true
      events.push('stop:' + track.kind)
      nativeStop()
      cleanup()
    }
    return track
  }

  function pattern(canvas, frame) {
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#df1838'
    ctx.fillRect(0, 0, 80, 120)
    ctx.fillStyle = '#1647df'
    ctx.fillRect(80, 0, 80, 120)
    ctx.fillStyle = '#f8da45'
    ctx.fillRect(20 + frame % 110, 48, 14, 14)
  }

  function videoTrack() {
    const canvas = document.createElement('canvas')
    canvas.width = 160
    canvas.height = 120
    let tick = 0
    pattern(canvas, tick)
    if (globalThis.MediaStreamTrackGenerator && globalThis.VideoFrame) {
      const track = new MediaStreamTrackGenerator({ kind: 'video' })
      const writer = track.writable.getWriter()
      const timer = setInterval(() => {
        if ((writer.desiredSize ?? 0) <= 0) return
        pattern(canvas, tick++)
        const frame = new VideoFrame(canvas, { timestamp: Math.round(performance.now() * 1000) })
        writer.write(frame).catch(() => {}).finally(() => frame.close())
      }, 40)
      return wrapStop(track, () => {
        clearInterval(timer)
        writer.close().catch(() => {})
      })
    }
    const track = canvas.captureStream(25).getVideoTracks()[0]
    const timer = setInterval(() => {
      track.requestFrame?.()
      pattern(canvas, tick++)
    }, 40)
    return wrapStop(track, () => clearInterval(timer))
  }

  async function audioTrack() {
    const audio = new AudioContext({ sampleRate: 48000 })
    const source = audio.createOscillator(), gain = audio.createGain(), dest = audio.createMediaStreamDestination()
    source.frequency.value = 440
    gain.gain.value = .16
    source.connect(gain).connect(dest)
    source.start()
    await audio.resume()
    return wrapStop(dest.stream.getAudioTracks()[0], () => {
      source.stop()
      audio.close().catch(() => {})
    })
  }

  async function stream(source, constraints) {
    events.push(source)
    const result = new MediaStream()
    if (constraints.video) result.addTrack(videoTrack())
    if (constraints.audio) result.addTrack(await audioTrack())
    return result
  }
  Object.defineProperty(devices, 'getDisplayMedia', { configurable: true, value: constraints => stream('display', constraints) })
  Object.defineProperty(devices, 'getUserMedia', { configurable: true, value: constraints => stream('user', constraints) })
}

