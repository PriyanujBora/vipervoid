const maps = import.meta.glob('/node_modules/pdfjs-dist/cmaps/*.bcmap', { eager: true, import: 'default', query: '?url' })
const fonts = import.meta.glob('/node_modules/pdfjs-dist/standard_fonts/*.{pfb,ttf}', { eager: true, import: 'default', query: '?url' })
const byName = assets => new Map(Object.entries(assets).map(([path, url]) => [path.split('/').at(-1), url]))
const cmapUrls = byName(maps), fontUrls = byName(fonts)

async function load(asset, group) {
  const url = group.get(asset)
  if (!url) throw new Error(`The PDF renderer lacks a bundled font resource named ${asset}.`)
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Unable to load bundled PDF font resource ${asset}.`)
  return new Uint8Array(await response.arrayBuffer())
}

class CMapReaderFactory {
  async fetch({ name }) {
    return { cMapData: await load(`${name}.bcmap`, cmapUrls), isCompressed: true }
  }
}
class StandardFontDataFactory {
  async fetch({ filename }) {
    return load(filename, fontUrls)
  }
}

export const pdfAssets = { CMapReaderFactory, StandardFontDataFactory, useWorkerFetch: false }

