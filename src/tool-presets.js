const toolState = new Map();
const enhancedForms = new WeakSet();

const SKIP_TOOLS = new Set([
  'pdf-to-text',
  'pdf-protect',
  'pdf-unlock',
  'pdf-change-password',
  'image-resize',
]);

const EXPLICIT_SPECS = {
  'pdf-compress': {
    heading: 'Compression level',
    defaultId: 'recommended',
    presets: [
      { id: 'extreme', title: 'Extreme compression', description: 'Less quality, highest compression — shrinks scanned & heavy PDFs furthest', values: { mode: 'Rasterize pages', dpi: 72, quality: 35 } },
      { id: 'recommended', title: 'Recommended compression', recommended: true, description: 'Good quality, balanced compression — sharp readable pages with big savings', values: { mode: 'Rasterize pages', dpi: 120, quality: 68 } },
      { id: 'less', title: 'Less compression', description: 'High visual quality, gentler compression — preserves crisp fine text & detail', values: { mode: 'Rasterize pages', dpi: 165, quality: 86 } },
    ],
  },
  'image-optimizer': {
    heading: 'Compression level',
    defaultId: 'recommended',
    presets: [
      { id: 'extreme', title: 'Extreme compression', description: 'Smallest file size — heavy compression capped at 1200 px wide', values: { quality: 45, width: 1200 } },
      { id: 'recommended', title: 'Recommended compression', recommended: true, description: 'Balanced quality and strong file size reduction at full size', values: { quality: 78, width: 0 } },
      { id: 'less', title: 'Less compression', description: 'High visual fidelity with light optimization at original size', values: { quality: 92, width: 0 } },
    ],
  },
  'docx-to-pdf': {
    heading: 'Conversion mode',
    defaultId: 'visual',
    presets: [
      { id: 'visual', title: 'Preserve visual layout', recommended: true, description: 'Keeps Word styling, tables, images, and page layout intact', values: { layout: 'Visual layout' } },
      { id: 'text', title: 'Clean selectable text', description: 'Lightweight text-only PDF for easy copying and fast sharing', values: { layout: 'Selectable text' } },
    ],
  },
  'pptx-to-pdf': {
    heading: 'Conversion mode',
    defaultId: 'visual',
    presets: [
      { id: 'visual', title: 'Preserve slide layout', recommended: true, description: 'Keeps slide designs, graphics, images, and charts intact', values: { layout: 'Visual layout', size: 18 } },
      { id: 'handout', title: 'Clean text handout', description: 'Lightweight selectable text slides at readable 18 pt size', values: { layout: 'Selectable text', size: 18 } },
      { id: 'compact', title: 'Compact text notes', description: 'Dense 12 pt selectable text export for quick reading', values: { layout: 'Selectable text', size: 12 } },
    ],
  },
  'images-to-pdf': {
    heading: 'Page layout',
    defaultId: 'fit',
    presets: [
      { id: 'fit', title: 'Fit each image', recommended: true, description: 'Zero borders — each PDF page adapts cleanly to image dimensions', values: { paper: 'Fit image', margin: 0 } },
      { id: 'a4-margin', title: 'A4 with clean margins', description: 'Standard A4 print sheets with comfortable 24 pt framing', values: { paper: 'A4', margin: 24 } },
      { id: 'letter-margin', title: 'US Letter with margins', description: 'Standard US Letter print sheets with 24 pt borders', values: { paper: 'Letter', margin: 24 } },
      { id: 'a4-full', title: 'A4 edge-to-edge', description: 'Full-bleed A4 pages with zero page margins', values: { paper: 'A4', margin: 0 } },
    ],
  },
  'pdf-split': {
    heading: 'Split mode',
    defaultId: 'every',
    keepVisible: ['pages'],
    presets: [
      { id: 'every', title: 'Every single page', recommended: true, description: 'Extracts every page into its own separate PDF file', values: { mode: 'Every page' } },
      { id: 'pairs', title: 'Every 2 pages', description: 'Splits the document into 2-page chunks automatically', values: { mode: 'Every N pages', group: 2 } },
      { id: 'ranges', title: 'Custom page ranges', description: 'Split by the page ranges you enter below (e.g. 1-3, 5)', values: { mode: 'Ranges' } },
    ],
  },
  'pdf-rotate': {
    heading: 'Rotation',
    defaultId: '90',
    presets: [
      { id: '90', title: '90° Clockwise', recommended: true, description: 'Rotate all pages a quarter turn right', values: { angle: '90', pages: '' } },
      { id: '180', title: '180° Flip upright', description: 'Turn upside-down scanned pages right-side up', values: { angle: '180', pages: '' } },
      { id: '270', title: '270° Counter-clockwise', description: 'Rotate all pages a quarter turn left', values: { angle: '270', pages: '' } },
    ],
  },
  'pdf-watermark': {
    heading: 'Watermark style',
    defaultId: 'standard',
    keepVisible: ['message'],
    presets: [
      { id: 'subtle', title: 'Subtle stamp (24 pt)', description: 'Light diagonal watermark across all pages', values: { fontSize: 24, pages: '' } },
      { id: 'standard', title: 'Balanced watermark (36 pt)', recommended: true, description: 'Clear diagonal stamp without obscuring page text', values: { fontSize: 36, pages: '' } },
      { id: 'bold', title: 'Bold DRAFT stamp (64 pt)', description: 'Large prominent stamp for confidential or draft copies', values: { fontSize: 64, pages: '' } },
    ],
  },
  'pdf-page-numbers': {
    heading: 'Numbering style',
    defaultId: 'center',
    presets: [
      { id: 'center', title: 'Bottom center (1)', recommended: true, description: 'Classic centered page numbers in the footer', values: { pattern: '{page}', position: 'Bottom center', fontSize: 12, pages: '' } },
      { id: 'right', title: 'Bottom right (Page 1)', description: 'Labeled page numbering aligned bottom right', values: { pattern: 'Page {page}', position: 'Bottom right', fontSize: 12, pages: '' } },
      { id: 'top', title: 'Top right (1)', description: 'Compact header numbering at top right', values: { pattern: '{page}', position: 'Top right', fontSize: 12, pages: '' } },
    ],
  },
  'pdf-header-footer': {
    heading: 'Placement',
    defaultId: 'footer',
    keepVisible: ['pattern'],
    presets: [
      { id: 'footer', title: 'Bottom footer (12 pt)', recommended: true, description: 'Centered footer text across every page', values: { position: 'Bottom center', fontSize: 12, pages: '' } },
      { id: 'header', title: 'Top header (12 pt)', description: 'Centered header text at the top of each page', values: { position: 'Top center', fontSize: 12, pages: '' } },
      { id: 'corner', title: 'Bottom right (11 pt)', description: 'Discreet corner stamp aligned right', values: { position: 'Bottom right', fontSize: 11, pages: '' } },
    ],
  },
  'pdf-add-date': {
    heading: 'Date stamp placement',
    defaultId: 'bottom-right',
    keepVisible: ['date'],
    presets: [
      { id: 'bottom-right', title: 'Bottom right (12 pt)', recommended: true, description: 'Clean footer date aligned to the right', values: { position: 'Bottom right', fontSize: 12, pages: '' } },
      { id: 'top-right', title: 'Top right (12 pt)', description: 'Header date stamped at top right', values: { position: 'Top right', fontSize: 12, pages: '' } },
      { id: 'bottom-center', title: 'Bottom center (12 pt)', description: 'Centered footer date across every page', values: { position: 'Bottom center', fontSize: 12, pages: '' } },
    ],
  },
  'pdf-bates': {
    heading: 'Bates numbering style',
    defaultId: 'bottom-right',
    keepVisible: ['prefix'],
    presets: [
      { id: 'bottom-right', title: 'Standard legal footer (6 digits)', recommended: true, description: '000001-padded sequential stamp at bottom right', values: { start: 1, padding: 6, position: 'Bottom right', fontSize: 11, pages: '' } },
      { id: 'top-right', title: 'Header stamp (6 digits)', description: '000001-padded sequential stamp at top right', values: { start: 1, padding: 6, position: 'Top right', fontSize: 11, pages: '' } },
      { id: 'compact', title: 'Short footer (4 digits)', description: '0001-padded centered footer stamp', values: { start: 1, padding: 4, position: 'Bottom center', fontSize: 11, pages: '' } },
    ],
  },
  'pdf-crop': {
    heading: 'Crop mode',
    defaultId: 'auto',
    presets: [
      { id: 'auto', title: 'Auto-trim whitespace', recommended: true, description: 'Detects content bounds and trims blank borders with 12 pt breathing room', values: { mode: 'Detect whitespace', padding: 12, pages: '' } },
      { id: 'light', title: 'Light margin trim (18 pt)', description: 'Uniformly trims 18 pt from all four edges', values: { mode: 'Manual margins', left: 18, top: 18, right: 18, bottom: 18, pages: '' } },
      { id: 'heavy', title: 'Heavy margin trim (48 pt)', description: 'Removes wide scanner borders, headers, and footers', values: { mode: 'Manual margins', left: 48, top: 48, right: 48, bottom: 48, pages: '' } },
    ],
  },
  'pdf-margins': {
    heading: 'Margin size',
    defaultId: 'standard',
    presets: [
      { id: 'narrow', title: 'Narrow (18 pt)', description: 'Adds subtle quarter-inch margins around content', values: { margin: 18, pages: '' } },
      { id: 'standard', title: 'Standard (36 pt)', recommended: true, description: 'Adds clean half-inch border for reading & printing', values: { margin: 36, pages: '' } },
      { id: 'wide', title: 'Wide binding (72 pt)', description: 'Adds a full inch margin for notes or hole-punching', values: { margin: 72, pages: '' } },
    ],
  },
  'pdf-n-up': {
    heading: 'Sheet layout',
    defaultId: 'a4-2',
    presets: [
      { id: 'a4-2', title: '2 pages per sheet (A4)', recommended: true, description: 'Side-by-side handout layout on A4 sheets', values: { paper: 'A4', grid: '2 × 1' } },
      { id: 'a4-4', title: '4 pages per sheet (A4)', description: 'Compact 2 × 2 summary grid on A4 sheets', values: { paper: 'A4', grid: '2 × 2' } },
      { id: 'letter-2', title: '2 pages per sheet (US Letter)', description: 'Side-by-side handout layout on Letter sheets', values: { paper: 'Letter', grid: '2 × 1' } },
    ],
  },
  'pdf-booklet': {
    heading: 'Paper size',
    defaultId: 'a4',
    presets: [
      { id: 'a4', title: 'A4 (International)', recommended: true, description: '210 × 297 mm folded duplex booklet', values: { paper: 'A4' } },
      { id: 'letter', title: 'US Letter', description: '8.5 × 11 inches folded duplex booklet', values: { paper: 'Letter' } },
      { id: 'a5', title: 'A5 (Compact)', description: 'Pocket-sized folded booklet sheets', values: { paper: 'A5' } },
    ],
  },
  'pdf-resize': {
    heading: 'Target paper size',
    defaultId: 'a4',
    presets: [
      { id: 'a4', title: 'A4 (International)', recommended: true, description: 'Scale all pages cleanly to 210 × 297 mm', values: { paper: 'A4' } },
      { id: 'letter', title: 'US Letter', description: 'Scale all pages to 8.5 × 11 inches', values: { paper: 'Letter' } },
      { id: 'a5', title: 'A5 (Compact)', description: 'Scale down to compact notebook size', values: { paper: 'A5' } },
    ],
  },
  'pdf-restrict': {
    heading: 'Permission preset',
    defaultId: 'strict',
    keepVisible: ['owner'],
    presets: [
      { id: 'strict', title: 'Strict read-only', recommended: true, description: 'Disables printing, editing, and copying content', values: { print: 'none', modify: 'none', extract: false } },
      { id: 'print', title: 'Allow printing only', description: 'Permits full-quality printing while blocking edits & copying', values: { print: 'full', modify: 'none', extract: false } },
      { id: 'copy', title: 'Allow text copying only', description: 'Blocks printing & editing while permitting text extraction', values: { print: 'none', modify: 'none', extract: true } },
    ],
  },
  'pdf-screenshot': {
    heading: 'Capture resolution',
    defaultId: 'standard',
    keepVisible: ['page'],
    presets: [
      { id: 'web', title: 'Web snapshot (96 DPI)', description: 'Fast, lightweight capture for messages & wikis', values: { dpi: 96, rect: '' } },
      { id: 'standard', title: 'Sharp screen (144 DPI)', recommended: true, description: 'Balanced sharpness and file size for presentations', values: { dpi: 144, rect: '' } },
      { id: 'print', title: 'Retina / print (300 DPI)', description: 'Ultra-crisp detail capture for zoomed inspection', values: { dpi: 300, rect: '' } },
    ],
  },
  'pdf-interleave': {
    heading: 'Back-side scan order',
    defaultId: 'reverse',
    presets: [
      { id: 'reverse', title: 'Reverse back stack', recommended: true, description: 'Use when back-side pages were scanned last-to-first', values: { back: 'Reverse' } },
      { id: 'forward', title: 'Forward back stack', description: 'Use when both front and back PDFs are in ascending order', values: { back: 'Forward' } },
    ],
  },
  'pdf-extract-odd-even': {
    heading: 'Pages to extract',
    defaultId: 'odd',
    presets: [
      { id: 'odd', title: 'Odd pages (1, 3, 5…)', recommended: true, description: 'Extracts every odd-numbered page into a new PDF', values: { side: 'Odd' } },
      { id: 'even', title: 'Even pages (2, 4, 6…)', description: 'Extracts every even-numbered page into a new PDF', values: { side: 'Even' } },
    ],
  },
  'image-convert': {
    heading: 'Output format preset',
    defaultId: 'png',
    presets: [
      { id: 'png', title: 'PNG (Lossless)', recommended: true, description: 'Crisp lossless quality with full transparency support', values: { format: 'png', quality: 92 } },
      { id: 'webp', title: 'WebP (Balanced 82%)', description: 'Modern lightweight web format with transparency', values: { format: 'webp', quality: 82 } },
      { id: 'jpeg', title: 'JPEG (Universal 85%)', description: 'Small photo-friendly file with solid background fill', values: { format: 'jpeg', quality: 85 } },
    ],
  },
  'image-rotate': {
    heading: 'Quick orientation',
    defaultId: '90',
    presets: [
      { id: '90', title: 'Rotate 90° clockwise', recommended: true, description: 'Quarter turn right keeping PNG lossless quality', values: { angle: 90, flip: 'None', format: 'png' } },
      { id: '180', title: 'Rotate 180° upside down', description: 'Half turn upright keeping PNG lossless quality', values: { angle: 180, flip: 'None', format: 'png' } },
      { id: '270', title: 'Rotate 270° counter-clockwise', description: 'Quarter turn left keeping PNG lossless quality', values: { angle: 270, flip: 'None', format: 'png' } },
      { id: 'mirror', title: 'Flip horizontal (Mirror)', description: 'Mirrors image horizontally with 0° rotation', values: { angle: 0, flip: 'Horizontal', format: 'png' } },
    ],
  },
  'image-flip': {
    heading: 'Mirror direction',
    defaultId: 'h',
    presets: [
      { id: 'h', title: 'Flip horizontal', recommended: true, description: 'Mirrors left-to-right', values: { flip: 'Horizontal', format: 'png' } },
      { id: 'v', title: 'Flip vertical', description: 'Mirrors top-to-bottom', values: { flip: 'Vertical', format: 'png' } },
      { id: 'both', title: 'Flip both axes', description: 'Mirrors both horizontally and vertically', values: { flip: 'Both', format: 'png' } },
    ],
  },
  'image-split': {
    heading: 'Split grid',
    defaultId: '2x2',
    presets: [
      { id: '2x2', title: '2 × 2 Grid (4 tiles)', recommended: true, description: 'Splits evenly into 4 equal quadrants', values: { columns: 2, rows: 2 } },
      { id: '3x3', title: '3 × 3 Grid (9 tiles)', description: 'Instagram-style 9-tile square grid split', values: { columns: 3, rows: 3 } },
      { id: '2x1', title: 'Side-by-side halves (2 × 1)', description: 'Splits vertically into left and right halves', values: { columns: 2, rows: 1 } },
      { id: '1x2', title: 'Top & bottom halves (1 × 2)', description: 'Splits horizontally into top and bottom halves', values: { columns: 1, rows: 2 } },
    ],
  },
  'image-combine': {
    heading: 'Combine layout',
    defaultId: 'horiz',
    presets: [
      { id: 'horiz', title: 'Horizontal strip (8 px gap)', recommended: true, description: 'Joins images side by side with clean 8 px spacing', values: { layout: 'horizontal', gap: 8, format: 'png' } },
      { id: 'vert', title: 'Vertical stack (8 px gap)', description: 'Stacks images top to bottom with clean 8 px spacing', values: { layout: 'vertical', gap: 8, format: 'png' } },
      { id: 'seamless', title: 'Seamless horizontal (0 px gap)', description: 'Edges touch directly side by side', values: { layout: 'horizontal', gap: 0, format: 'png' } },
    ],
  },
  'contact-sheet': {
    heading: 'Sheet grid',
    defaultId: '4col',
    presets: [
      { id: '4col', title: '4-column balanced gallery', recommended: true, description: '240 px tiles in a tidy 4-column PNG sheet', values: { columns: 4, cell: 240, gap: 8, format: 'png' } },
      { id: '3col', title: '3-column large previews', description: '320 px large thumbnails for detailed review', values: { columns: 3, cell: 320, gap: 12, format: 'png' } },
      { id: '6col', title: '6-column compact index', description: 'Dense 160 px overview for large image sets', values: { columns: 6, cell: 160, gap: 6, format: 'png' } },
    ],
  },
  'image-watermark': {
    heading: 'Watermark placement',
    defaultId: 'center',
    keepVisible: ['caption'],
    presets: [
      { id: 'bottom', title: 'Subtle bottom caption', description: 'Clean corner attribution near the bottom edge', values: { position: 'Bottom', textSize: 0, format: 'png' } },
      { id: 'center', title: 'Centered watermark', recommended: true, description: 'Clear centered watermark protection across the image', values: { position: 'Center', textSize: 0, format: 'png' } },
      { id: 'top', title: 'Top label', description: 'Compact label placed along the top edge', values: { position: 'Top', textSize: 0, format: 'png' } },
    ],
  },
  'image-redact': {
    heading: 'Redaction style',
    defaultId: 'blackout',
    keepVisible: ['rect'],
    presets: [
      { id: 'blackout', title: 'Solid black-out', recommended: true, description: 'Irreversible opaque block over selected region', values: { mode: 'Black out', block: 14, format: 'png' } },
      { id: 'pixelate', title: 'Heavy pixelate (20 px)', description: 'Coarse privacy mosaic over selected area', values: { mode: 'Pixelate', block: 20, format: 'png' } },
      { id: 'blur', title: 'Smooth blur (18 px)', description: 'Soft privacy blur over selected region', values: { mode: 'Blur', block: 18, format: 'png' } },
    ],
  },
  'image-pixelate': {
    heading: 'Pixelation intensity',
    defaultId: 'balanced',
    keepVisible: ['rect'],
    presets: [
      { id: 'fine', title: 'Fine mosaic (8 px)', description: 'Tight pixelation keeping recognizable outlines', values: { block: 8, format: 'png' } },
      { id: 'balanced', title: 'Balanced privacy (14 px)', recommended: true, description: 'Clean anonymizing pixel grid', values: { block: 14, format: 'png' } },
      { id: 'heavy', title: 'Heavy blocks (28 px)', description: 'Large chunky blocks for complete obscuration', values: { block: 28, format: 'png' } },
    ],
  },
  'image-filters': {
    heading: 'Look preset',
    defaultId: 'noir',
    presets: [
      { id: 'noir', title: 'Noir (High-contrast B&W)', recommended: true, description: 'Crisp black-and-white cinema tone', values: { preset: 'Noir', format: 'png' } },
      { id: 'warm', title: 'Warm film', description: 'Golden analog warmth with soft highlights', values: { preset: 'Warm', format: 'png' } },
      { id: 'cool', title: 'Cool crisp', description: 'Clean slate-blue editorial contrast', values: { preset: 'Cool', format: 'png' } },
      { id: 'matte', title: 'Soft matte', description: 'Lifted shadows and gentle vintage contrast', values: { preset: 'Matte', format: 'png' } },
    ],
  },
  'image-effects': {
    heading: 'Effect preset',
    defaultId: 'posterize',
    presets: [
      { id: 'posterize', title: 'Posterize artwork', recommended: true, description: 'Clean graphic tonal bands (50%)', values: { effect: 'Posterize', strength: 50, format: 'png' } },
      { id: 'grain', title: '35mm Film grain', description: 'Organic photographic grain texture (40%)', values: { effect: 'Grain', strength: 40, format: 'png' } },
      { id: 'threshold', title: 'Ink threshold (B&W)', description: 'High-contrast stencil silhouette (50%)', values: { effect: 'Threshold', strength: 50, format: 'png' } },
      { id: 'solarize', title: 'Darkroom solarize', description: 'Classic partial tone inversion effect (55%)', values: { effect: 'Solarize', strength: 55, format: 'png' } },
    ],
  },
  'duotone-generator': {
    heading: 'Color duo preset',
    defaultId: 'midnight-gold',
    presets: [
      { id: 'midnight-gold', title: 'Midnight & Warm Gold', recommended: true, description: 'Deep indigo shadows with warm cream highlights', values: { low: '#181747', high: '#ffe2a2', format: 'png' } },
      { id: 'emerald', title: 'Obsidian & Emerald', description: 'Signature dark obsidian shadows with mint highlights', values: { low: '#091712', high: '#6ee7b7', format: 'png' } },
      { id: 'coral', title: 'Violet & Soft Coral', description: 'Vibrant editorial purple-to-peach duotone', values: { low: '#1b1445', high: '#ff8a7a', format: 'png' } },
    ],
  },
  'image-color-blindness': {
    heading: 'Vision simulation',
    defaultId: 'protanopia',
    presets: [
      { id: 'protanopia', title: 'Protanopia (Red-blind)', recommended: true, description: 'Simulates reduced red cone sensitivity', values: { simulation: 'Protanopia' } },
      { id: 'deuteranopia', title: 'Deuteranopia (Green-blind)', description: 'Most common form of red-green color vision deficiency', values: { simulation: 'Deuteranopia' } },
      { id: 'tritanopia', title: 'Tritanopia (Blue-blind)', description: 'Simulates blue-yellow color vision deficiency', values: { simulation: 'Tritanopia' } },
      { id: 'achromatopsia', title: 'Achromatopsia (Monochrome)', description: 'Full grayscale luminance accessibility check', values: { simulation: 'Achromatopsia' } },
    ],
  },
  'rounded-corners': {
    heading: 'Corner radius',
    defaultId: 'card',
    presets: [
      { id: 'subtle', title: 'Subtle (16 px)', description: 'Clean modern UI corner softening', values: { radius: 16 } },
      { id: 'card', title: 'Card radius (32 px)', recommended: true, description: 'Balanced rounded card corners', values: { radius: 32 } },
      { id: 'pill', title: 'Soft squircle (64 px)', description: 'Pronounced app-icon style rounding', values: { radius: 64 } },
    ],
  },
};

for (const id of ['pdf-to-png', 'pdf-to-jpg', 'pdf-to-webp', 'pdf-to-images']) {
  const hasFmt = id === 'pdf-to-images';
  EXPLICIT_SPECS[id] = {
    heading: 'Export quality',
    defaultId: 'standard',
    presets: [
      { id: 'web', title: 'Web & sharing (96 DPI)', description: 'Fast, lightweight images for chat, docs, and slides', values: { dpi: 96, pages: '', ...(hasFmt ? { format: 'webp' } : {}) } },
      { id: 'standard', title: 'Sharp screen (144 DPI)', recommended: true, description: 'Balanced sharpness and file size for everyday viewing', values: { dpi: 144, pages: '', ...(hasFmt ? { format: 'png' } : {}) } },
      { id: 'print', title: 'Print resolution (300 DPI)', description: 'High-DPI export for crisp zooming and printing', values: { dpi: 300, pages: '', ...(hasFmt ? { format: 'png' } : {}) } },
    ],
  };
}

for (const id of ['image-border', 'browser-mockup', 'macos-window-frame', 'windows-window-frame']) {
  const keep = id === 'image-border' ? [] : ['title'];
  EXPLICIT_SPECS[id] = {
    heading: 'Frame style',
    defaultId: 'balanced',
    keepVisible: keep,
    presets: [
      { id: 'tight', title: 'Tight frame (24 px)', description: 'Slim outer padding with subtle drop shadow', values: { padding: 24, shadow: 18, format: 'png' } },
      { id: 'balanced', title: 'Balanced card (48 px)', recommended: true, description: 'Clean showcase framing with balanced shadow depth', values: { padding: 48, shadow: 30, format: 'png' } },
      { id: 'wide', title: 'Presentation wide (80 px)', description: 'Generous studio padding and soft elevation shadow', values: { padding: 80, shadow: 48, format: 'png' } },
    ],
  };
}

for (const id of ['phone-mockup', 'laptop-mockup']) {
  EXPLICIT_SPECS[id] = {
    heading: 'Export resolution',
    defaultId: 'hd',
    presets: [
      { id: 'web', title: 'Web compact (800 px wide)', description: 'Fast loading size for blog posts & docs', values: { width: 800 } },
      { id: 'hd', title: 'Standard HD (1200 px wide)', recommended: true, description: 'Sharp presentation & landing-page export', values: { width: 1200 } },
      { id: 'retina', title: 'Retina 2× (1800 px wide)', description: 'High-resolution hero asset export', values: { width: 1800 } },
    ],
  };
}

for (const id of ['screenshot-stitch-vertical', 'screenshot-stitch-horizontal']) {
  EXPLICIT_SPECS[id] = {
    heading: 'Spacing preset',
    defaultId: 'seamless',
    presets: [
      { id: 'seamless', title: 'Seamless join (0 px gap)', recommended: true, description: 'Connects screenshots edge-to-edge without dividers', values: { gap: 0, format: 'png' } },
      { id: 'clean', title: 'Clean divider (8 px gap)', description: 'Thin border separator between frames', values: { gap: 8, format: 'png' } },
      { id: 'spaced', title: 'Gallery spacing (24 px gap)', description: 'Clear whitespace cushion between screenshots', values: { gap: 24, format: 'png' } },
    ],
  };
}

for (const id of ['remove-background', 'remove-white-background', 'signature-extractor', 'green-screen-remover']) {
  const isGreen = id === 'green-screen-remover';
  EXPLICIT_SPECS[id] = {
    heading: 'Extraction sensitivity',
    defaultId: 'balanced',
    keepVisible: isGreen ? [] : ['target'],
    presets: [
      { id: 'tight', title: 'Tight edge (Tolerance 12)', description: 'Minimal spillover — best for sharp clean graphics', values: { tolerance: 12 } },
      { id: 'balanced', title: 'Balanced cutout (Tolerance 22)', recommended: true, description: 'Smooth edge removal across scans & photos', values: { tolerance: 22 } },
      { id: 'aggressive', title: 'Wide cleanup (Tolerance 38)', description: 'Removes uneven shadows & off-white paper tints', values: { tolerance: 38 } },
    ],
  };
}

for (const id of ['background-generator', 'mesh-gradient-generator', 'pattern-generator', 'noise-texture-generator']) {
  EXPLICIT_SPECS[id] = {
    heading: 'Canvas dimensions',
    defaultId: 'og',
    presets: [
      { id: 'og', title: 'Social card (1200 × 630)', recommended: true, description: 'Ideal Open Graph & Twitter/X preview aspect ratio', values: { width: 1200, height: 630 } },
      { id: 'hd', title: 'Desktop HD (1920 × 1080)', description: 'Full-HD 16:9 wallpaper & slide background', values: { width: 1920, height: 1080 } },
      { id: 'square', title: 'Square post (1080 × 1080)', description: 'High-res 1:1 square canvas', values: { width: 1080, height: 1080 } },
      { id: 'story', title: 'Vertical story (1080 × 1920)', description: 'Full-screen 9:16 mobile portrait canvas', values: { width: 1080, height: 1920 } },
    ],
  };
}

export function getToolPresetSpec(toolId, fieldNames) {
  if (!toolId || SKIP_TOOLS.has(toolId) || !fieldNames.length) return null;
  if (EXPLICIT_SPECS[toolId]) return EXPLICIT_SPECS[toolId];

  const has = name => fieldNames.includes(name);

  if (fieldNames.length === 1 && has('quality')) {
    return {
      heading: 'Compression level',
      defaultId: 'balanced',
      presets: [
        { id: 'small', title: 'Compact file (55%)', description: 'Smaller output with noticeable lossy compression', values: { quality: 55 } },
        { id: 'balanced', title: 'Recommended (85%)', recommended: true, description: 'Great visual clarity with solid file reduction', values: { quality: 85 } },
        { id: 'max', title: 'High quality (96%)', description: 'Near-lossless fidelity, larger file size', values: { quality: 96 } },
      ],
    };
  }

  if (fieldNames.length === 2 && has('width') && has('height')) {
    return {
      heading: 'Output dimensions',
      defaultId: 'original',
      presets: [
        { id: 'original', title: 'Original dimensions', recommended: true, description: 'Converts format without resizing pixels', values: { width: 0, height: 0 } },
        { id: 'web', title: 'Web friendly (1200 px wide)', description: 'Auto-scales height proportionally to 1200 px width', values: { width: 1200, height: 0 } },
        { id: 'hd', title: 'Full HD (1920 px wide)', description: 'Auto-scales height proportionally to 1920 px width', values: { width: 1920, height: 0 } },
      ],
    };
  }

  if (toolId === 'blur-image' && has('amount')) {
    return {
      heading: 'Blur strength',
      defaultId: 'balanced',
      presets: [
        { id: 'soft', title: 'Soft focus (6 px)', description: 'Gentle background softening', values: { amount: 6, format: 'png' } },
        { id: 'balanced', title: 'Balanced blur (14 px)', recommended: true, description: 'Smooth frosted backdrop effect', values: { amount: 14, format: 'png' } },
        { id: 'heavy', title: 'Heavy privacy blur (28 px)', description: 'Strong blur for hiding details', values: { amount: 28, format: 'png' } },
      ],
    };
  }

  if (toolId === 'hue-shift' && has('amount')) {
    return {
      heading: 'Hue rotation',
      defaultId: 'subtle',
      presets: [
        { id: 'subtle', title: 'Warm shift (+45°)', recommended: true, description: 'Noticeable hue shift preserving natural tones', values: { amount: 45, format: 'png' } },
        { id: 'triad', title: 'Triad shift (+120°)', description: 'Strong palette transformation', values: { amount: 120, format: 'png' } },
        { id: 'invert', title: 'Complementary (+180°)', description: 'Opposite colors across the spectrum wheel', values: { amount: 180, format: 'png' } },
      ],
    };
  }

  if ((has('amount') || has('strength')) && fieldNames.every(n => ['amount', 'strength', 'format', 'tint'].includes(n))) {
    const key = has('strength') ? 'strength' : 'amount';
    const fullDefault = ['grayscale-image', 'sepia-filter', 'invert-image'].includes(toolId);
    const keep = has('tint') ? ['tint'] : [];
    return {
      heading: 'Effect intensity',
      defaultId: fullDefault ? 'full' : 'balanced',
      keepVisible: keep,
      presets: [
        { id: 'subtle', title: 'Subtle (30%)', description: 'Light touch blended with original colors', values: { [key]: 30, ...(has('format') ? { format: 'png' } : {}) } },
        { id: 'balanced', title: 'Balanced (65%)', recommended: !fullDefault, description: 'Clear stylized look with gentle softness', values: { [key]: 65, ...(has('format') ? { format: 'png' } : {}) } },
        { id: 'full', title: 'Full effect (100%)', recommended: fullDefault, description: 'Complete 100% transformation', values: { [key]: 100, ...(has('format') ? { format: 'png' } : {}) } },
      ],
    };
  }

  if (toolId === 'pixel-art-maker' && has('block')) {
    return {
      heading: 'Pixel grid scale',
      defaultId: 'retro',
      presets: [
        { id: 'fine', title: 'Fine 16-bit (8 px)', description: 'Crisp high-detail sprite grid', values: { block: 8, format: 'png' } },
        { id: 'retro', title: 'Classic 8-bit (14 px)', recommended: true, description: 'Balanced arcade pixel art scale', values: { block: 14, format: 'png' } },
        { id: 'chunky', title: 'Chunky mosaic (28 px)', description: 'Bold abstract low-res blocks', values: { block: 28, format: 'png' } },
      ],
    };
  }

  if (toolId === 'photo-to-sketch' && has('radius')) {
    return {
      heading: 'Pencil stroke weight',
      defaultId: 'balanced',
      presets: [
        { id: 'fine', title: 'Fine graphite (4 px)', description: 'Delicate thin pencil contours', values: { radius: 4 } },
        { id: 'balanced', title: 'Balanced sketch (8 px)', recommended: true, description: 'Clean hand-drawn shading & edges', values: { radius: 8 } },
        { id: 'charcoal', title: 'Bold charcoal (16 px)', description: 'Deep high-contrast sketching strokes', values: { radius: 16 } },
      ],
    };
  }

  if (toolId === 'halftone-generator' && has('step')) {
    return {
      heading: 'Dot pitch',
      defaultId: 'comic',
      presets: [
        { id: 'fine', title: 'Fine newsprint (6 px)', description: 'Dense print-ready halftone dots', values: { step: 6 } },
        { id: 'comic', title: 'Classic comic (10 px)', recommended: true, description: 'Balanced retro halftone screen', values: { step: 10 } },
        { id: 'pop', title: 'Bold pop-art (18 px)', description: 'Large graphic poster dot grid', values: { step: 18 } },
      ],
    };
  }

  if (toolId === 'color-extractor' && has('count')) {
    return {
      heading: 'Palette size',
      defaultId: 'balanced',
      presets: [
        { id: 'minimal', title: 'Minimal (4 colors)', description: 'Top primary & accent swatches only', values: { count: 4 } },
        { id: 'balanced', title: 'Balanced palette (6 colors)', recommended: true, description: 'Complete UI color palette extraction', values: { count: 6 } },
        { id: 'rich', title: 'Detailed palette (10 colors)', description: 'Captures highlights & subtle midtones', values: { count: 10 } },
      ],
    };
  }

  if (fieldNames.length === 1 && has('format')) {
    return {
      heading: 'Output format',
      defaultId: 'png',
      presets: [
        { id: 'png', title: 'PNG (Lossless)', recommended: true, description: 'Pixel-perfect quality and transparency support', values: { format: 'png' } },
        { id: 'webp', title: 'WebP (Lightweight)', description: 'Smaller web file while preserving crispness', values: { format: 'webp' } },
        { id: 'jpeg', title: 'JPEG (Universal)', description: 'Standard compatible format for photos', values: { format: 'jpeg' } },
      ],
    };
  }

  return null;
}

/**
 * Mount reusable Quick | Advanced segmented tabs + radio preset cards above any field container.
 */
export function mountPresetTabs({
  container,
  fieldsWrap,
  toolId,
  heading = 'Quick presets',
  presets,
  defaultId,
  keepVisible = [],
  onApply,
  readValues,
  onModeChange,
}) {
  if (!container || !fieldsWrap || !presets?.length) return null;

  const fallbackId = defaultId || presets.find(p => p.recommended)?.id || presets[0].id;
  const existing = toolState.get(toolId);
  const state = existing || { mode: 'quick', presetId: fallbackId, custom: false };
  if (!existing) toolState.set(toolId, state);

  const controlledKeys = new Set();
  for (const preset of presets) {
    for (const k of Object.keys(preset.values)) controlledKeys.add(k);
  }
  const keepSet = new Set(keepVisible);

  const shell = document.createElement('div');
  shell.className = 'preset-mode-shell';

  const head = document.createElement('div');
  head.className = 'preset-mode-head';
  const titleEl = document.createElement('span');
  titleEl.className = 'preset-mode-title';
  titleEl.textContent = heading;

  const tabList = document.createElement('div');
  tabList.className = 'preset-tabs';
  tabList.setAttribute('role', 'tablist');
  tabList.setAttribute('aria-label', 'Settings mode');

  const quickTab = document.createElement('button');
  quickTab.type = 'button';
  quickTab.className = 'preset-tab';
  quickTab.setAttribute('role', 'tab');
  quickTab.textContent = 'Quick';

  const advTab = document.createElement('button');
  advTab.type = 'button';
  advTab.className = 'preset-tab';
  advTab.setAttribute('role', 'tab');
  advTab.textContent = 'Advanced';

  tabList.append(quickTab, advTab);
  head.append(titleEl, tabList);

  const customNote = document.createElement('p');
  customNote.className = 'preset-custom-note';
  customNote.textContent = 'Custom advanced settings active — choose a preset to override.';
  customNote.hidden = true;

  const cardsWrap = document.createElement('div');
  cardsWrap.className = 'preset-cards';
  cardsWrap.setAttribute('role', 'radiogroup');
  cardsWrap.setAttribute('aria-label', heading);

  const cardButtons = new Map();
  for (const preset of presets) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'preset-card';
    card.setAttribute('role', 'radio');
    card.dataset.presetId = preset.id;

    const radio = document.createElement('span');
    radio.className = 'preset-radio';
    radio.setAttribute('aria-hidden', 'true');

    const body = document.createElement('span');
    body.className = 'preset-card-body';

    const titleRow = document.createElement('span');
    titleRow.className = 'preset-card-title';
    const strong = document.createElement('strong');
    strong.textContent = preset.title;
    titleRow.append(strong);
    if (preset.recommended) {
      const badge = document.createElement('span');
      badge.className = 'preset-rec-badge';
      badge.textContent = 'Recommended';
      titleRow.append(badge);
    }

    const desc = document.createElement('span');
    desc.className = 'preset-card-desc';
    desc.textContent = preset.description;

    body.append(titleRow, desc);
    card.append(radio, body);
    cardsWrap.append(card);
    cardButtons.set(preset.id, card);
  }

  shell.append(head, customNote, cardsWrap);
  fieldsWrap.before(shell);

  function syncUi() {
    const isQuick = state.mode === 'quick';
    quickTab.setAttribute('aria-selected', String(isQuick));
    advTab.setAttribute('aria-selected', String(!isQuick));
    cardsWrap.hidden = !isQuick;
    customNote.hidden = !(isQuick && state.custom);

    for (const [id, card] of cardButtons) {
      const checked = !state.custom && id === state.presetId;
      card.setAttribute('aria-checked', String(checked));
    }

    let anyFieldVisible = false;
    for (const child of fieldsWrap.children) {
      if (isQuick) {
        const fieldEl = child.matches('[data-field], [name]') ? child : child.querySelector('[data-field], [name]');
        const key = fieldEl?.getAttribute('name') || '';
        const visible = keepSet.has(key);
        child.hidden = !visible;
        if (visible) anyFieldVisible = true;
      } else {
        child.hidden = false;
        anyFieldVisible = true;
      }
    }
    fieldsWrap.hidden = isQuick && !anyFieldVisible;
    onModeChange?.(state.mode);
  }

  let applying = false;

  function runApply(presetValues) {
    applying = true;
    try {
      onApply(presetValues);
    } finally {
      applying = false;
    }
  }

  function applyPreset(id) {
    const preset = presets.find(p => p.id === id) || presets[0];
    state.presetId = preset.id;
    state.custom = false;
    runApply(preset.values);
    syncUi();
  }

  function setMode(nextMode) {
    state.mode = nextMode;
    syncUi();
  }

  quickTab.addEventListener('click', () => setMode('quick'));
  advTab.addEventListener('click', () => setMode('advanced'));

  tabList.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      const next = state.mode === 'quick' ? 'advanced' : 'quick';
      setMode(next);
      (next === 'quick' ? quickTab : advTab).focus();
    }
  });

  cardsWrap.addEventListener('click', event => {
    const card = event.target.closest('.preset-card[data-preset-id]');
    if (!card) return;
    applyPreset(card.dataset.presetId);
  });

  fieldsWrap.addEventListener('input', event => {
    if (applying) return;
    const name = event.target?.getAttribute?.('name');
    if (!name || !controlledKeys.has(name)) return;
    const active = presets.find(p => p.id === state.presetId);
    const current = readValues ? readValues() : {};
    const matches = active && !state.custom && Object.entries(active.values).every(([k, v]) => {
      if (typeof v === 'boolean') return Boolean(current[k]) === v;
      return String(current[k] ?? '') === String(v);
    });
    if (!matches) {
      state.custom = true;
      syncUi();
    }
  });

  if (!existing) {
    applyPreset(state.presetId);
  } else {
    if (!state.custom) {
      const active = presets.find(p => p.id === state.presetId);
      if (active) runApply(active.values);
    }
    syncUi();
  }

  return {
    applyMode: syncUi,
    setPreset: applyPreset,
    getMode: () => state.mode,
    destroy: () => shell.remove(),
  };
}

/**
 * Automatically enhance standard #tool-form forms for PDF, Image, and DOCX/Office tools.
 */
export function enhanceToolPresets(form) {
  if (!(form instanceof HTMLFormElement) || enhancedForms.has(form) || form.querySelector('.preset-mode-shell')) return;
  const toolId = form.getAttribute('toolname');
  const fieldsWrap = form.querySelector('.field-grid');
  if (!toolId || !fieldsWrap) return;

  const controls = [...fieldsWrap.querySelectorAll('[data-field]')];
  const fieldNames = controls.map(el => el.getAttribute('name')).filter(Boolean);
  const spec = getToolPresetSpec(toolId, fieldNames);
  if (!spec) return;

  enhancedForms.add(form);

  const readValues = () => Object.fromEntries(
    [...fieldsWrap.querySelectorAll('[data-field]')].map(el => [
      el.name,
      el.type === 'checkbox' ? el.checked : el.value,
    ])
  );

  const onApply = presetValues => {
    for (const [key, val] of Object.entries(presetValues)) {
      const el = fieldsWrap.querySelector(`[data-field][name="${CSS.escape(key)}"]`);
      if (!el) continue;
      if (el.type === 'checkbox') el.checked = Boolean(val);
      else el.value = String(val);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }
  };

  mountPresetTabs({
    container: form,
    fieldsWrap,
    toolId,
    heading: spec.heading,
    presets: spec.presets,
    defaultId: spec.defaultId,
    keepVisible: spec.keepVisible || [],
    onApply,
    readValues,
  });
}
