const stamp = (data, at, length) => String.fromCharCode(...data.subarray(at, at + length))
const number = (view, offset, width, little) => {
  if (offset + width > view.byteLength) return undefined
  return width === 2 ? view.getUint16(offset, little) : view.getUint32(offset, little)
}
const sourceTags = { INAM: 'Title', IART: 'Artist', IPRD: 'Album', ICRD: 'Date', ICMT: 'Comment', TIT2: 'Title', TPE1: 'Artist', TALB: 'Album', TDRC: 'Date', TYER: 'Year', TCON: 'Genre', TRCK: 'Track' }

function waveInfo(data) {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength), rows = { Container: 'WAV' }
  for (let offset = 12; offset + 8 <= data.length;) {
    const name = stamp(data, offset, 4), size = number(view, offset + 4, 4, true), at = offset + 8
    if (name === 'fmt ' && size >= 16 && at + 16 <= data.length) {
      rows['Source sample rate'] = number(view, at + 4, 4, true) + ' Hz'
      rows['Source channels'] = number(view, at + 2, 2, true)
      rows['Source bit depth'] = number(view, at + 14, 2, true)
    }
    if (name === 'LIST' && stamp(data, at, 4) === 'INFO') {
      const end = Math.min(at + size, data.length)
      for (let chunk = at + 4; chunk + 8 < end;) {
        const key = sourceTags[stamp(data, chunk, 4)], size = number(view, chunk + 4, 4, true)
        if (chunk + 8 + size > end) break
        if (key) rows[key] = new TextDecoder().decode(data.subarray(chunk + 8, chunk + 8 + size)).replace(/\0+$/, '').trim()
        chunk += 8 + size + size % 2
      }
    }
    offset = at + size + size % 2
  }
  return rows
}

function mp3Info(data) {
  const result = { Container: 'MP3 with ID3 tags' }
  const revision = data[3]
  if (revision !== 3 && revision !== 4) return result
  const syncSafe = at => data[at] * 2 ** 21 + data[at + 1] * 2 ** 14 + data[at + 2] * 2 ** 7 + data[at + 3]
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength)
  const bound = Math.min(data.length, 10 + syncSafe(6))
  const extended = (data[5] & 64) ? revision === 4 ? syncSafe(10) : number(view, 10, 4, false) + 4 : 0
  for (let offset = 10 + extended; offset + 10 < bound;) {
    const key = sourceTags[stamp(data, offset, 4)]
    const size = revision === 4 ? syncSafe(offset + 4) : number(view, offset + 4, 4, false)
    const body = offset + 10, end = body + size
    if (!size || end > bound) break
    if (key && size > 1) {
      const kind = data[body], flags = data[offset + 9]
      const encoding = ['windows-1252', 'utf-16', 'utf-16be', 'utf-8'][kind]
      if (encoding && !flags) result[key] = new TextDecoder(encoding).decode(data.subarray(body + 1, end)).replace(/\0+/g, ' ').trim()
    }
    offset = end
  }
  return result
}

export async function audioSourceInfo(file) {
  const data = new Uint8Array(await file.slice(0, 1024 ** 2).arrayBuffer())
  if (stamp(data, 0, 4) === 'RIFF' && stamp(data, 8, 4) === 'WAVE') return waveInfo(data)
  if (stamp(data, 0, 3) === 'ID3') return mp3Info(data)
  if (stamp(data, 0, 4) === 'fLaC' && data.length >= 25 && data[4] % 128 === 0) {
    const sampleRate = data[18] * 4096 + data[19] * 16 + (data[20] >> 4)
    return { Container: 'FLAC', 'Source sample rate': `${sampleRate} Hz`, 'Source channels': (data[20] >> 1 & 7) + 1, 'Source bit depth': ((data[20] & 1) << 4 | data[21] >> 4) + 1 }
  }
  if (stamp(data, 0, 4) === 'OggS') return { Container: 'Ogg' }
  if (stamp(data, 4, 4) === 'ftyp') return { Container: 'ISO Base Media' }
  return {}
}

