const withoutSpacing = value => value.replace(/\s+/gu, '')

export function textLayerContent(content) {
  return withoutSpacing(content.items.map(item => item.str || '').join(''))
}

const describe = value => Array.from(new Set(Array.from(value, character => 'U+' + character.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')))).slice(0, 8).join(', ')

export async function newRedactionTextLayer(doc, api) {
  const {
    StandardFonts, beginText, endText, popGraphicsState, pushGraphicsState,
    setFontAndSize, setTextMatrix, setTextRenderingMode, showText, TextRenderingMode,
  } = api
  const standard = await doc.embedFont(StandardFonts.Helvetica)
  const standardChars = new Set(standard.getCharacterSet())
  let fallback, fallbackChars

  async function chooseFont(value, pageNumber) {
    const scalars = Array.from(value, character => character.codePointAt(0))
    if (scalars.every(scalar => standardChars.has(scalar))) return standard
    if (!fallback) {
      const [fontkit, response] = await Promise.all([import('fontkit'), fetch('/fonts/Allo-Regular.otf')])
      if (!response.ok) throw new Error('The bundled font for selectable text could not be loaded. Use the all-page flattening export.')
      doc.registerFontkit(fontkit)
      fallback = await doc.embedFont(await response.arrayBuffer())
      fallbackChars = new Set(fallback.getCharacterSet())
    }
    if (scalars.every(scalar => fallbackChars.has(scalar))) return fallback
    const unsupported = Array.from(value).filter(char => !fallbackChars.has(char.codePointAt(0))).join('')
    throw new Error(`Cannot reconstruct selectable text on page ${pageNumber} with the bundled fonts (${describe(unsupported)}). Use the all-page flattening export.`)
  }

  return async (page, source, viewport, number) => {
    const content = await source.getTextContent()
    const resources = new Map()
    const viewportScale = Math.hypot(viewport.transform[0], viewport.transform[1])
    const operators = [pushGraphicsState(), beginText(), setTextRenderingMode(TextRenderingMode.Invisible)]
    for (const item of content.items) {
      if (!item.str || !item.str.trim()) continue
      const { str, transform: [a, b, c, d, x, y] } = item
      const font = await chooseFont(str, number)
      if (!resources.has(font)) resources.set(font, page.node.newFontDictionary(font.name, font.ref))
      const [originX, originY] = viewport.convertToViewportPoint(x, y)
      const [rightX, rightY] = viewport.convertToViewportPoint(x + a, y + b)
      const [upX, upY] = viewport.convertToViewportPoint(x + c, y + d)
      const horizontal = Math.hypot(rightX - originX, rightY - originY)
      const vertical = Math.hypot(upX - originX, upY - originY)
      const nominalWidth = font.widthOfTextAtSize(str, vertical)
      const desiredWidth = item.width * viewportScale
      if (![horizontal, vertical, nominalWidth, desiredWidth].every(value => Number.isFinite(value) && value > 0)) {
        throw new Error(`Cannot position selectable text reliably on page ${number}. Use the all-page flattening export.`)
      }
      const scale = desiredWidth / (horizontal * nominalWidth)
      operators.push(
        setFontAndSize(resources.get(font), vertical),
        setTextMatrix((rightX - originX) * scale, (originY - rightY) * scale, (upX - originX) / vertical, (originY - upY) / vertical, originX, viewport.height - originY),
        showText(font.encodeText(str)),
      )
    }
    operators.push(endText(), popGraphicsState())
    if (resources.size) for (let offset = 0; offset < operators.length; offset += 512) page.pushOperators(...operators.slice(offset, offset + 512))
    return textLayerContent(content)
  }
}

