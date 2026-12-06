# PDF feature inventory

The table links to each original tool. The control sample records visible labels from a clean browser session before supplying a file. Additional states can appear after import. “Registered” identifies a callable implementation in this build. Fixture labels identify routes exercised by the broad result audits. For other focused checks and remaining control-level evidence, see the [verification ledger](../verification.md).

| Source feature | Source evidence and visible controls | Local implementation and acceptance |
| --- | --- | --- |
| [Images to PDF](https://jellykit.site/tools/images-to-pdf/) | Choose files | **Passed Reopened file fixture.** Place each image on a PDF page in selection order. Parse the source locally, lay it out in paginated output and embed local assets. Open the PDF independently to inspect page breaks, character coverage and clipping. |
| [PDF to Images](https://jellykit.site/tools/pdf-to-images/) | Choose file | **Passed Workflows, File studios fixture.** Render selected pages into full-resolution raster images. Render or read selected pages through a bundled PDF worker. Decode the export independently and verify size, order and extracted text where relevant. |
| [Extract PDF Images](https://jellykit.site/tools/pdf-images/) | Choose file | **Passed Workflows, File studios fixture.** Recover embedded raster images as individual PNGs. Render or read selected pages through a bundled PDF worker. Decode the export independently and verify size, order and extracted text where relevant. |
| [PDF Studio](https://jellykit.site/tools/pdf-studio/) | Choose files | **Passed Workflows, File studios fixture.** Combine PDFs, select and order pages, rotate and place text. Preserve page-space coordinates through zoom and rotation. Reopen the exported document and compare marks, page count, forms and visual signatures. |
| [Compress PDF](https://jellykit.site/tools/pdf-compress/) | Choose file | **Passed Workflows fixture.** Optimize PDF object storage or rasterize scanned pages at your chosen resolution and quality. Read or edit the specific object type that the tool names. Use a small file with known metadata, fonts and embedded objects and inspect the saved document independently. |
| [Merge PDF](https://jellykit.site/tools/pdf-merge/) | Add PDFs · Merge · Choose files | **Passed Reopened file fixture.** Combine PDF documents in the order selected. Transform a fresh document from ordered source page references. Check page count, boxes, rotation and a text marker on every output page. |
| [PDF Editor](https://jellykit.site/tools/pdf-editor/) | Choose files · Start with a blank page | **Passed Workflows, File studios fixture.** Select, order, rotate and add text to PDF pages. Preserve page-space coordinates through zoom and rotation. Reopen the exported document and compare marks, page count, forms and visual signatures. |
| [PDF Viewer](https://jellykit.site/tools/pdf-viewer/) | Choose file | **Passed Reopened file fixture.** Preview a PDF using the browser’s document viewer. Render or read selected pages through a bundled PDF worker. Decode the export independently and verify size, order and extracted text where relevant. |
| [Split PDF](https://jellykit.site/tools/pdf-split/) | Choose file | **Passed Reopened file fixture.** Separate a PDF into ranges, individual pages, or groups of N pages. Transform a fresh document from ordered source page references. Check page count, boxes, rotation and a text marker on every output page. |
| [Extract Pages](https://jellykit.site/tools/pdf-extract/) | Choose file | **Passed Reopened file fixture.** Copy selected pages into a new PDF. Transform a fresh document from ordered source page references. Check page count, boxes, rotation and a text marker on every output page. |
| [Delete Pages](https://jellykit.site/tools/pdf-delete-pages/) | Choose files | **Passed Reopened file fixture.** Remove the specified pages or ranges. Transform a fresh document from ordered source page references. Check page count, boxes, rotation and a text marker on every output page. |
| [Reorder Pages](https://jellykit.site/tools/pdf-reorder/) | Choose files | **Passed Workflows fixture.** Choose a new order using page numbers and ranges. Transform a fresh document from ordered source page references. Check page count, boxes, rotation and a text marker on every output page. |
| [Rotate Pages](https://jellykit.site/tools/pdf-rotate/) | Choose files | **Passed Reopened file fixture.** Rotate selected pages relative to their current orientation. Transform a fresh document from ordered source page references. Check page count, boxes, rotation and a text marker on every output page. |
| [Duplicate Pages](https://jellykit.site/tools/pdf-duplicate/) | Choose files | **Passed Reopened file fixture.** Insert a copy immediately after each selected page. Transform a fresh document from ordered source page references. Check page count, boxes, rotation and a text marker on every output page. |
| [Reverse Pages](https://jellykit.site/tools/pdf-reverse/) | Choose files | **Passed Reopened file fixture.** Reverse the document’s page order. Transform a fresh document from ordered source page references. Check page count, boxes, rotation and a text marker on every output page. |
| [Page Organizer](https://jellykit.site/tools/pdf-organizer/) | Choose files | **Passed Workflows fixture.** Choose a new order using page numbers and ranges. Preserve page-space coordinates through zoom and rotation. Reopen the exported document and compare marks, page count, forms and visual signatures. |
| [PDF Annotator](https://jellykit.site/tools/pdf-annotate/) | Choose files | **Passed Workflows, File studios fixture.** Highlight text, draw on pages and export the visible marks. Preserve page-space coordinates through zoom and rotation. Reopen the exported document and compare marks, page count, forms and visual signatures. |
| [Sign PDF](https://jellykit.site/tools/pdf-sign/) | Choose files | **Passed Workflows, File studios fixture.** Place a typed, drawn or uploaded signature appearance on selected pages. Preserve page-space coordinates through zoom and rotation. Reopen the exported document and compare marks, page count, forms and visual signatures. |
| [PDF to Text](https://jellykit.site/tools/pdf-to-text/) | Choose file | **Passed Reopened file fixture.** Extract each selected page’s embedded text layer. Render or read selected pages through a bundled PDF worker. Decode the export independently and verify size, order and extracted text where relevant. |
| [PDF Metadata](https://jellykit.site/tools/pdf-inspector/) | Choose file | **Passed Reopened file fixture.** Read document metadata or save updated values. Read or edit the specific object type that the tool names. Use a small file with known metadata, fonts and embedded objects and inspect the saved document independently. |
| [Remove PDF Metadata](https://jellykit.site/tools/pdf-remove-metadata/) | Choose file | **Passed Reopened file fixture.** Remove the document information dictionary and catalog XMP metadata. Read or edit the specific object type that the tool names. Use a small file with known metadata, fonts and embedded objects and inspect the saved document independently. |
| [PDF Size Analyzer](https://jellykit.site/tools/pdf-size-analyzer/) | Choose file | **Passed Workflows fixture.** Group stored PDF objects by dictionary type and show the largest streams. Read or edit the specific object type that the tool names. Use a small file with known metadata, fonts and embedded objects and inspect the saved document independently. |
| [Add Watermark](https://jellykit.site/tools/pdf-watermark/) | Choose file | **Passed Workflows fixture.** Add diagonal text to the selected pages. Read or edit the specific object type that the tool names. Use a small file with known metadata, fonts and embedded objects and inspect the saved document independently. |
| [Add Page Numbers](https://jellykit.site/tools/pdf-page-numbers/) | Choose file | **Passed Workflows fixture.** Stamp page numbers with placement and a customizable label. Read or edit the specific object type that the tool names. Use a small file with known metadata, fonts and embedded objects and inspect the saved document independently. |
| [PDF Screenshot](https://jellykit.site/tools/pdf-screenshot/) | Choose file | **Passed Workflows fixture.** Save a selected portion of a page as PNG. Render or read selected pages through a bundled PDF worker. Decode the export independently and verify size, order and extracted text where relevant. |
| [Remove Pages by Range](https://jellykit.site/tools/pdf-delete-blank/) | Choose file | **Passed Workflows fixture.** Remove the specified pages or ranges. Transform a fresh document from ordered source page references. Check page count, boxes, rotation and a text marker on every output page. |
| [Compare PDFs](https://jellykit.site/tools/pdf-compare/) | Choose files · Choose file | **Passed Workflows fixture.** Inspect synchronized pages with side-by-side, overlay, blink and scored differences. Read or edit the specific object type that the tool names. Use a small file with known metadata, fonts and embedded objects and inspect the saved document independently. |
| [Redact PDF (secure)](https://jellykit.site/tools/pdf-redact/) | Choose file | **Passed Workflows, File studios fixture.** Rebuild a PDF from redacted pixels, with an optional reconstructed selection layer on unmarked pages. Rebuild each affected page from rendered pixels and discard original objects. Extract content from the exported bytes and search for the removed fixture token. |
| [PDF Header & Footer](https://jellykit.site/tools/pdf-header-footer/) | Choose file | **Passed Workflows fixture.** Stamp a custom repeating header or footer. Read or edit the specific object type that the tool names. Use a small file with known metadata, fonts and embedded objects and inspect the saved document independently. |
| [Add Date to PDF](https://jellykit.site/tools/pdf-add-date/) | Choose file | **Passed Workflows fixture.** Stamp a date on selected pages. Read or edit the specific object type that the tool names. Use a small file with known metadata, fonts and embedded objects and inspect the saved document independently. |
| [Bates Numbering](https://jellykit.site/tools/pdf-bates/) | Choose file | **Passed Workflows fixture.** Stamp padded sequential Bates identifiers onto pages. Read or edit the specific object type that the tool names. Use a small file with known metadata, fonts and embedded objects and inspect the saved document independently. |
| [Flatten PDF Form](https://jellykit.site/tools/pdf-flatten/) | Choose file | **Passed Workflows fixture.** Turn AcroForm fields into fixed page content. Read or edit the specific object type that the tool names. Use a small file with known metadata, fonts and embedded objects and inspect the saved document independently. |
| [PDF Structure Inspector](https://jellykit.site/tools/pdf-structure/) | Choose file | **Passed Reopened file fixture.** Inspect PDF specification metadata, structure flags and page count. Read or edit the specific object type that the tool names. Use a small file with known metadata, fonts and embedded objects and inspect the saved document independently. |
| [PDF Page Counter](https://jellykit.site/tools/pdf-page-counter/) | Choose file | **Passed Reopened file fixture.** Report page count, crop boxes, size and orientation. Read or edit the specific object type that the tool names. Use a small file with known metadata, fonts and embedded objects and inspect the saved document independently. |
| [PDF Page Size & Orientation](https://jellykit.site/tools/pdf-page-dimensions/) | Choose file | **Passed Reopened file fixture.** Report page count, crop boxes, size and orientation. Read or edit the specific object type that the tool names. Use a small file with known metadata, fonts and embedded objects and inspect the saved document independently. |
| [PDF Version Checker](https://jellykit.site/tools/pdf-version/) | Choose file | **Passed Workflows fixture.** Inspect PDF specification metadata, structure flags and page count. Read or edit the specific object type that the tool names. Use a small file with known metadata, fonts and embedded objects and inspect the saved document independently. |
| [PDF Font Inspector](https://jellykit.site/tools/pdf-fonts/) | Choose file | **Passed Workflows fixture.** List font names, font types and embedded font programs. Read or edit the specific object type that the tool names. Use a small file with known metadata, fonts and embedded objects and inspect the saved document independently. |
| [PDF Attachment Extractor](https://jellykit.site/tools/pdf-attachments/) | Choose file | **Passed Workflows fixture.** Download embedded files from a PDF. Read or edit the specific object type that the tool names. Use a small file with known metadata, fonts and embedded objects and inspect the saved document independently. |
| [PDF Color Space Inspector](https://jellykit.site/tools/pdf-color-space/) | Choose file | **Passed Workflows fixture.** Report image color spaces and page annotation types. Read or edit the specific object type that the tool names. Use a small file with known metadata, fonts and embedded objects and inspect the saved document independently. |
| [Text to PDF](https://jellykit.site/tools/text-to-pdf/) | Print / Save as PDF · Download PDF · text input · SOURCE · Text · Markdown | **Passed Workflows fixture.** Preview text, Markdown or HTML on Letter or A4 paper. Print selectable text or download a visual PDF. Parse the source locally, lay it out in paginated output and embed local assets. Open the PDF independently to inspect page breaks, character coverage and clipping. |
| [Markdown to PDF](https://jellykit.site/tools/markdown-to-pdf/) | Print / Save as PDF · markdown input · SOURCE · Text · Markdown · HTML | **Passed Workflows fixture.** Preview text, Markdown or HTML on Letter or A4 paper. Print selectable text or download a visual PDF. Parse the source locally, lay it out in paginated output and embed local assets. Open the PDF independently to inspect page breaks, character coverage and clipping. |
| [Word to PDF](https://jellykit.site/tools/docx-to-pdf/) | Choose file | **Passed Office and HTML fixture.** Preserve the visual Word layout or export selectable paragraphs. Parse the source locally, lay it out in paginated output and embed local assets. Open the PDF independently to inspect page breaks, character coverage and clipping. |
| [PowerPoint to PDF](https://jellykit.site/tools/pptx-to-pdf/) | Choose file | **Passed Office and HTML fixture.** Preserve slide layouts, images and common charts or extract selectable text. Parse the source locally, lay it out in paginated output and embed local assets. Open the PDF independently to inspect page breaks, character coverage and clipping. |
| [HTML to PDF](https://jellykit.site/tools/html-to-pdf/) | Print / Save as PDF · html input · SOURCE · Text · Markdown · HTML | **Passed Workflows, Office and HTML fixture.** Preview text, Markdown or HTML on Letter or A4 paper. Print selectable text or download a visual PDF. Parse the source locally, lay it out in paginated output and embed local assets. Open the PDF independently to inspect page breaks, character coverage and clipping. |
| [PDF Word Counter](https://jellykit.site/tools/pdf-word-counter/) | Choose file | **Passed Reopened file fixture.** Count words and characters in the embedded text by page. Read or edit the specific object type that the tool names. Use a small file with known metadata, fonts and embedded objects and inspect the saved document independently. |
| [PDF to HTML](https://jellykit.site/tools/pdf-to-html/) | Choose file | **Passed Workflows fixture.** Export selected pages’ extracted text as accessible HTML sections. Render or read selected pages through a bundled PDF worker. Decode the export independently and verify size, order and extracted text where relevant. |
| [PDF Presentation Mode](https://jellykit.site/tools/pdf-presentation/) | Choose file | **Passed Workflows fixture.** Render a presentation page to a full-resolution preview. Render or read selected pages through a bundled PDF worker. Decode the export independently and verify size, order and extracted text where relevant. |
| [PDF to WebP](https://jellykit.site/tools/pdf-to-webp/) | Choose file | **Passed Workflows fixture.** Render selected pages into full-resolution raster images. Render or read selected pages through a bundled PDF worker. Decode the export independently and verify size, order and extracted text where relevant. |
| [PDF to JPG](https://jellykit.site/tools/pdf-to-jpg/) | Choose file | **Passed Workflows fixture.** Render selected pages into full-resolution raster images. Render or read selected pages through a bundled PDF worker. Decode the export independently and verify size, order and extracted text where relevant. |
| [PDF to PNG](https://jellykit.site/tools/pdf-to-png/) | Choose file | **Passed Reopened file fixture.** Render selected pages into full-resolution raster images. Render or read selected pages through a bundled PDF worker. Decode the export independently and verify size, order and extracted text where relevant. |
| [Extract Odd or Even Pages](https://jellykit.site/tools/pdf-extract-odd-even/) | Choose file | **Passed Reopened file fixture.** Save the odd or even page numbers into a new PDF. Transform a fresh document from ordered source page references. Check page count, boxes, rotation and a text marker on every output page. |
| [Unlock PDF](https://jellykit.site/tools/pdf-unlock/) | Choose file | **Passed Production workflows fixture.** Make an unencrypted copy using the current password. Use a browser encryption engine, accept the authorized password in memory, and independently reopen with old and new credentials. Inspect the permission bits. |
| [Protect PDF](https://jellykit.site/tools/pdf-protect/) | Choose file | **Passed Production workflows fixture.** Create an AES-256 encrypted PDF with an opening password. Use a browser encryption engine, accept the authorized password in memory, and independently reopen with old and new credentials. Inspect the permission bits. |
| [Change PDF Password](https://jellykit.site/tools/pdf-change-password/) | Choose file | **Passed Production workflows fixture.** Replace the opening password and save a new encrypted copy. Use a browser encryption engine, accept the authorized password in memory, and independently reopen with old and new credentials. Inspect the permission bits. |
| [Restrict PDF Permissions](https://jellykit.site/tools/pdf-restrict/) | Choose file | **Passed Production workflows fixture.** Set viewer-enforced printing, editing and copying permissions. Use a browser encryption engine, accept the authorized password in memory, and independently reopen with old and new credentials. Inspect the permission bits. |
| [N-up PDF (Pages per Sheet)](https://jellykit.site/tools/pdf-n-up/) | Choose file | **Passed Workflows fixture.** Arrange several pages on each printable sheet. Transform a fresh document from ordered source page references. Check page count, boxes, rotation and a text marker on every output page. |
| [PDF Booklet Maker](https://jellykit.site/tools/pdf-booklet/) | Choose file | **Passed Workflows fixture.** Impose two pages per side in booklet order for duplex printing. Transform a fresh document from ordered source page references. Check page count, boxes, rotation and a text marker on every output page. |
| [Crop PDF](https://jellykit.site/tools/pdf-crop/) | Choose file | **Passed Reopened file fixture.** Trim page margins manually or detect whitespace around visible page content. Transform a fresh document from ordered source page references. Check page count, boxes, rotation and a text marker on every output page. |
| [Resize PDF Pages](https://jellykit.site/tools/pdf-resize/) | Choose file | **Passed Reopened file fixture.** Scale each page onto a standard paper size. Transform a fresh document from ordered source page references. Check page count, boxes, rotation and a text marker on every output page. |
| [Add Margins to PDF](https://jellykit.site/tools/pdf-margins/) | Choose file | **Passed Reopened file fixture.** Increase page size and add space around existing content. Transform a fresh document from ordered source page references. Check page count, boxes, rotation and a text marker on every output page. |
| [Merge Front & Back Scans](https://jellykit.site/tools/pdf-interleave/) | Choose files | **Passed Reopened file fixture.** Alternate front and back pages from two scan files. Transform a fresh document from ordered source page references. Check page count, boxes, rotation and a text marker on every output page. |

## Observed controls by tool

These are functional labels grouped from the reference interface. Repeated navigation, copy buttons, sample values and article headings are omitted. The second sample appears only where the fixture exposed a different state. A label records an affordance, and output correctness still requires a test.

### Images to PDF

On open · Choose files

With a synthetic PNG · Add images · Create PDF · Move up · Move down · Remove · PAGE SETUP · Page size · A4 · Letter · Legal · A5 · Fit image · Orientation · Auto · Portrait · Landscape · Image placement · Fit inside · Fill page · Margin · Image quality

### PDF to Images

On open · Choose file

With a synthetic PDF · Close · Convert 2 pages · Format · PNG (lossless) · JPEG (smaller) · WebP · Resolution · 72 DPI · 150 DPI · 200 DPI · 300 DPI · Pages · All (1-2)

### Extract PDF Images

On open · Choose file

With a synthetic PDF · Close · Download all as ZIP · Cancel

### PDF Studio

On open · Choose files

With a synthetic PDF · Undo · Redo · Smaller thumbnails · Larger thumbnails · Close · Export PDF · Annotate page 1 · Annotate page 2 · PAGES · Rotate left · Rotate right · Duplicate · Delete · Move to start · Move to end · Reverse · Blank page · Extract selected to new PDF · Select all · Select none · WATERMARK · DOCUMENTS · Add PDFs or images

### Compress PDF

On open · Choose file

With a synthetic PDF · Close · Compress · Optimize structure Lossless. Removes unused objects and compresses the file’s in… · Reduce to images Strong. Renders every page as a JPEG at the chosen resolution. …

### Merge PDF

On open · Add PDFs · Merge · Choose files

With a synthetic PDF · Move up · Move down · Remove

### PDF Editor

On open · Choose files · Start with a blank page

With a synthetic PDF · Export PDF · File · Edit · View · Page · Help · Undo · Redo · Zoom out · Zoom 78 percent. Reset to 100% · Zoom in · Fit width · Fit page · Search text · Select and move · Edit existing text · Add text · Pen · Highlighter pen · Eraser (removes strokes) · Highlight area · Underline · Strikethrough · Rectangle · Ellipse · Line · Arrow · Comment · Link · Redact (removes content) · Insert image · Add signature · Upload a signature image · Rotate selected pages left · Rotate selected pages right · Delete selected pages · Page 1, current · Page 2 · Insert blank page · Add pages from PDF… · PAGE 1 OF 2 · Rotate page left · Rotate page right · Top · Bottom · Left · Right · Apply to all pages · Reset · DOCUMENT · Header, footer, page numbers… · Properties and metadata… · Previous page · Next page · Recovery copy saved in this browser

### PDF Viewer

On open · Choose file

With a synthetic PDF · Capture · Close · Zoom out · Zoom in · Fit width · Previous page · Page number · Next page · Search in document · Find

### Split PDF

On open · Choose file

With a synthetic PDF · Close · Extract · Page 1 · Page 2 · SPLIT MODE · Pick · Remove · Ranges · Each · Every N · Or type pages · e.g. 1-3, 7 · All · None · Odd · Even · OUTPUT

### Extract Pages

On open · Choose file

With a synthetic PDF · Close · Extract · Page 1 · Page 2 · SPLIT MODE · Pick · Remove · Ranges · Each · Every N · Or type pages · e.g. 1-3, 7 · All · None · Odd · Even · OUTPUT

### Delete Pages

On open · Choose files

### Reorder Pages

On open · Choose files

### Rotate Pages

On open · Choose files

### Duplicate Pages

On open · Choose files

### Reverse Pages

On open · Choose files

### Page Organizer

On open · Choose files

### PDF Annotator

On open · Choose files

With a synthetic PDF · Undo · Redo · Smaller thumbnails · Larger thumbnails · Close · Export PDF · Annotate page 1 · Annotate page 2 · PAGES · Rotate left · Rotate right · Duplicate · Delete · Move to start · Move to end · Reverse · Blank page · Extract selected to new PDF · Select all · Select none · WATERMARK · DOCUMENTS · Add PDFs or images

### Sign PDF

On open · Choose files

With a synthetic PDF · Undo · Redo · Smaller thumbnails · Larger thumbnails · Close · Export PDF · Annotate page 1 · Annotate page 2 · PAGES · Rotate left · Rotate right · Duplicate · Delete · Move to start · Move to end · Reverse · Blank page · Extract selected to new PDF · Select all · Select none · WATERMARK · DOCUMENTS · Add PDFs or images

### PDF to Text

On open · Choose file

With a synthetic PDF · Close · Download .txt · Mark page breaks · Extracted text

### PDF Metadata

On open · Choose file

With a synthetic PDF · Close · Metadata · Remove metadata · Size analysis

### Remove PDF Metadata

On open · Choose file

With a synthetic PDF · Close · Metadata · Remove metadata · Size analysis

### PDF Size Analyzer

On open · Choose file

With a synthetic PDF · Close · Metadata · Remove metadata · Size analysis

### Add Watermark

On open · Choose file

With a synthetic PDF · Close · Add watermark & download · Text · CONFIDENTIAL · DRAFT · SAMPLE · DO NOT COPY · APPROVED · Color · Watermark color · Watermark color hex value · Pages · Size · Opacity · Angle

### Add Page Numbers

On open · Choose file

With a synthetic PDF · Close · Add numbers & download · Format · {n} · Page {n} · Page {n} of {total} · {n} / {total} · — {n} — · Start at · Pages · Color · Number color · Number color hex value · Font size · Margin · top left · top center · top right · bottom left · bottom center · bottom right

### PDF Screenshot

On open · Choose file

With a synthetic PDF · Capture · Close · Zoom out · Zoom in · Fit width · Previous page · Page number · Next page · Search in document · Find

### Remove Pages by Range

On open · Choose file

With a synthetic PDF · Close · Remove 0 pages · Page 1 · Page 2 · SPLIT MODE · Pick · Remove · Ranges · Each · Every N · Or type pages · e.g. 1-3, 7 · All · None · Odd · Even · OUTPUT

### Compare PDFs

On open · Choose files · Choose file

With a synthetic PDF · Remove

### Redact PDF (secure)

On open · Choose file

With a synthetic PDF · Previous page · Next page · Close · Export redacted PDF · FIND & REDACT · Text to redact · Mark · THIS PAGE · 0 · EXPORT · Resolution of redacted pages · 150 DPI · 200 · 300 · Flatten every page (removes all text, links and hidden data)

### PDF Header & Footer

On open · Choose file

With a synthetic PDF · Close · Apply & download · top left · - · top center · top right · bottom left · bottom center · bottom right · Pages · Start numbering at · Date · Font · Sans · Serif · Mono · Text size · Margin · Color · Color hex value

### Add Date to PDF

On open · Choose file

With a synthetic PDF · Close · Apply & download · top left · - · top center · top right · bottom left · bottom center · bottom right · Pages · Start numbering at · Date · Font · Sans · Serif · Mono · Text size · Margin · Color · Color hex value

### Bates Numbering

On open · Choose file

With a synthetic PDF · Close · Apply & download · top left · - · top center · top right · bottom left · bottom center · bottom right · Pages · Start numbering at · Date · Font · Sans · Serif · Mono · Bates prefix · Digits · Text size · Margin · Color · Color hex value

### Flatten PDF Form

On open · Choose file

With a synthetic PDF · Close · Flatten & download

### PDF Structure Inspector

On open · Choose file

With a synthetic PDF · Close · Overview · Pages · Fonts · Attachments · Images & annotations

### PDF Page Counter

On open · Choose file

With a synthetic PDF · Close · Overview · Pages · Fonts · Attachments · Images & annotations

### PDF Page Size & Orientation

On open · Choose file

With a synthetic PDF · Close · Overview · Pages · Fonts · Attachments · Images & annotations

### PDF Version Checker

On open · Choose file

With a synthetic PDF · Close · Overview · Pages · Fonts · Attachments · Images & annotations

### PDF Font Inspector

On open · Choose file

With a synthetic PDF · Close · Overview · Pages · Fonts · Attachments · Images & annotations

### PDF Attachment Extractor

On open · Choose file

With a synthetic PDF · Close · Overview · Pages · Fonts · Attachments · Images & annotations

### PDF Color Space Inspector

On open · Choose file

With a synthetic PDF · Close · Overview · Pages (2) · Fonts (1) · Attachments (0) · Images & annotations

### Text to PDF

On open · Print / Save as PDF · Download PDF · text input · SOURCE · Text · Markdown · HTML · Title (optional) · Letter · A4 · PDF LAYOUT · Sans · Serif · Mono · Font size · Margins · Page numbers

### Markdown to PDF

On open · Print / Save as PDF · markdown input · SOURCE · Text · Markdown · HTML · Title (optional) · Letter · A4

### Word to PDF

On open · Choose file

### PowerPoint to PDF

On open · Choose file

### HTML to PDF

On open · Print / Save as PDF · html input · SOURCE · Text · Markdown · HTML · Title (optional) · Letter · A4

### PDF Word Counter

On open · Choose file

With a synthetic PDF · Close

### PDF to HTML

On open · Choose file

With a synthetic PDF · Close · Download .html

### PDF Presentation Mode

On open · Choose file

With a synthetic PDF · Close · Full screen · Previous slide · Next slide

### PDF to WebP

On open · Choose file

With a synthetic PDF · Close · Convert 2 pages · Format · PNG (lossless) · JPEG (smaller) · WebP · Resolution · 72 DPI · 150 DPI · 200 DPI · 300 DPI · Quality · Pages · All (1-2)

### PDF to JPG

On open · Choose file

With a synthetic PDF · Close · Convert 2 pages · Format · PNG (lossless) · JPEG (smaller) · WebP · Resolution · 72 DPI · 150 DPI · 200 DPI · 300 DPI · Quality · Pages · All (1-2)

### PDF to PNG

On open · Choose file

With a synthetic PDF · Close · Convert 2 pages · Format · PNG (lossless) · JPEG (smaller) · WebP · Resolution · 72 DPI · 150 DPI · 200 DPI · 300 DPI · Pages · All (1-2)

### Extract Odd or Even Pages

On open · Choose file

With a synthetic PDF · Close · Extract · Page 1 · Page 2 · SPLIT MODE · Pick · Remove · Ranges · Each · Every N · Or type pages · e.g. 1-3, 7 · All · None · Odd · Even · OUTPUT

### Unlock PDF

On open · Choose file

With a synthetic PDF · Close · Unlock & download

### Protect PDF

On open · Choose file

With a synthetic PDF · Close · Protect & download

### Change PDF Password

On open · Choose file

With a synthetic PDF · Close · Protect & download

### Restrict PDF Permissions

On open · Choose file

With a synthetic PDF · Close · Restrict & download

### N-up PDF (Pages per Sheet)

On open · Choose file

With a synthetic PDF · Close · Download PDF · Pages per sheet · 2 · 4 · 6 · 8 · 9 · 16 · Paper · Same as pages / A3 / A4 / A5 / Letter / Legal / Tabloid · Orientation · Auto · Portrait · Landscape · Margin (mm) · Gap (mm) · Order · Across ⟶ · Down ↓ · Pages · Draw a thin border around each page

### PDF Booklet Maker

On open · Choose file

With a synthetic PDF · Close · Download PDF · Paper · Same as pages / A3 / A4 / A5 / Letter / Legal / Tabloid · Margin (mm) · Gutter (mm)

### Crop PDF

On open · Choose file

With a synthetic PDF · Close · Download PDF · Top (mm) · Right (mm) · Bottom (mm) · Left (mm) · Detect white margins · Pages

### Resize PDF Pages

On open · Choose file

With a synthetic PDF · Close · Download PDF · Paper · A3 / A4 / A5 / Letter / Legal / Tabloid · Orientation · Auto · Portrait · Landscape · Margin (mm) · Pages

### Add Margins to PDF

On open · Choose file

With a synthetic PDF · Close · Download PDF · Top (mm) · Right (mm) · Bottom (mm) · Left (mm) · Enlarge pages · Keep size, shrink content · Pages

### Merge Front & Back Scans

On open · Choose files
