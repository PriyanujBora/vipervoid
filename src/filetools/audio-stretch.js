import { num } from './shared.js'

export function stretch(channels, factor, sampleRate) {
  const count = Math.round(channels[0].length * factor)
  if (count * channels.length > 60_000_000) throw new Error('Reduce the stretch amount or trim the audio first.')
  const result = channels.map(() => new Float32Array(count))
  if (channels[0].length < 2000 || count < 2000) {
    return channels.map(channel => Float32Array.from({ length: count }, (_, index) => {
      const from = index / factor, lower = Math.floor(from), higher = Math.min(channel.length - 1, lower + 1)
      return channel[lower] + (channel[higher] - channel[lower]) * (from - lower)
    }))
  }

  const frame = Math.round(sampleRate * .04), hop = Math.round(frame / 2)
  const search = Math.round(sampleRate * .009)
  const lead = channels[0], combined = result[0]
  for (let output = 0; output < count; output += hop) {
    const ideal = Math.min(lead.length - 1, Math.round(output / factor))
    let best = ideal
    if (output) {
      let bestScore = -Infinity
      for (let candidate = Math.max(0, ideal - search); candidate <= Math.min(lead.length - 1, ideal + search); candidate += 4) {
        let dot = 0, x2 = 1e-10, y2 = 1e-10
        for (let j = 0; j < hop && output + j < count && candidate + j < lead.length; j += 8) {
          const x = lead[candidate + j], y = combined[output + j]
          dot += x * y
          x2 += x * x
          y2 += y * y
        }
        const score = dot / Math.sqrt(x2 * y2) - .007 * Math.abs(candidate - ideal) / search
        if (score > bestScore) {
          bestScore = score
          best = candidate
        }
      }
    }
    for (const [index, input] of channels.entries()) {
      const channel = result[index]
      for (let j = 0; j < frame && output + j < count; j++) {
        const sample = input[Math.min(input.length - 1, best + j)]
        const alpha = output && j < hop ? j / hop : 1
        channel[output + j] = channel[output + j] * (1 - alpha) + sample * alpha
      }
    }
  }
  return result
}

export function stretchTools(editAudio) {
  return [
    editAudio('audio-tempo', 'Change Tempo (Keep Pitch)', 'Change clip duration with a waveform-aligned overlap-add stretch.', [num('speed', 'Tempo multiplier', 1.25, .5, 2, .01)], (decoded, channels, values) => stretch(channels, 1 / Number(values.speed), decoded.sampleRate)),
    editAudio('audio-pitch', 'Pitch Shifter', 'Shift pitch by semitones and restore the clip’s original duration.', [num('semitones', 'Semitones', 3, -12, 12, .01)], (decoded, channels, values) => {
      const rate = 2 ** (Number(values.semitones) / 12)
      const changed = channels.map(channel => Float32Array.from({ length: Math.round(channel.length / rate) }, (_, index) => {
        const offset = index * rate, lower = Math.floor(offset), alpha = offset - lower
        return channel[lower] * (1 - alpha) + (channel[lower + 1] ?? channel[lower]) * alpha
      }))
      const output = stretch(changed, rate, decoded.sampleRate)
      return output.map((channel, index) => {
        const adjusted = new Float32Array(channels[index].length)
        adjusted.set(channel.subarray(0, adjusted.length))
        return adjusted
      })
    }),
  ]
}

