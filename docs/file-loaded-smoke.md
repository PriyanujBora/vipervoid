# File-loaded catalog smoke test

```powershell
node scripts/test-file-loaded-catalog.mjs
```

The runner serves the source through a temporary loopback Vite server. It leaves the production build untouched. In Chromium, it creates image fixtures with Canvas, builds PDF pages and ZIP archives, writes known stereo PCM samples into a WAV container, and passes the resulting `File` objects into the catalog processors. It verifies each result against known dimensions, pixels, metadata, bytes or sample values. Synthetic input and output stay in the browser. Set `SMOKE_REPORT` to a local JSON path for route-by-route results and the untested IDs. The browser selection environment variables match the [file-free harness](file-free-smoke.md).

## Result coverage

December 4, 2026. **64 of 64 loaded assertions passed across 60 distinct catalog routes.** The run recorded zero unexpected external requests and zero uncaught browser errors. Combined with the separately verified file-free suite, the two suites exercise **210 of 546 distinct catalog processors** across 224 assertions. The other **336** processors are outside this pair of suites. The catalog navigation sweep separately checks that all 546 tools open.

### Images · 21 assertions, 20 routes

| Routes | Assertions on the output |
| --- | --- |
| Image Dimensions, Image Metadata, Image Viewer | Known 48 × 32 dimensions, aspect ratio, MIME, and decoded viewer pixels |
| Image Resizer, Image Cropper | Half-size dimensions and interior colors, crop dimensions and selected quadrant, rejection of a rectangle beyond the source |
| Image Rotator, Image Flipper, Rotate, Flip & Crop (Batch) | Reopened rotation dimensions and distinct interior colors at expected mapped points, including the archived result |
| Image Compare, Blur & Redact | One-pixel difference count and exact difference pixel. Blacked-out region checked alongside an untouched source pixel |
| Rounded Corners, Circle Crop | Reopened transparent corner and preserved interior color |
| Image Splitter, Batch Resize | ZIP entry names or count and decoded PNG dimensions and interior colors |
| Image Converter, PNG to JPG, PNG to WebP, JPG to PNG, WebP to PNG, SVG to PNG | Correct output MIME, decoded dimensions and sampled color. Lossy conversion checks allow a small per-channel tolerance |

### PDF · 23 assertions, 22 routes

| Routes | Assertions on the output |
| --- | --- |
| PDF Page Counter, PDF Page Size & Orientation, PDF Structure Inspector | Known page count, physical dimensions, orientation and fixture metadata |
| PDF Metadata, Remove PDF Metadata, PDF Viewer | Reopened updated fields, removed fields with preserved page, and viewer PDF dimensions |
| Rotate Pages, Duplicate Pages, Extract Pages, Delete Pages, Reverse Pages, Extract Odd or Even Pages | Reopened page rotation, multiplicity, selected page dimensions and order. Deleting the only page is rejected |
| Merge PDF, Merge Front & Back Scans, Split PDF | Reopened page ordering, ZIP filenames and dimensions of each reopened split PDF |
| Crop PDF, Add Margins to PDF, Resize PDF Pages, Images to PDF | Reopened crop boxes, enlarged boxes, Letter page dimensions and image-sized page with margin |
| PDF to PNG, PDF to Text, PDF Word Counter | Raster decoded with known dimensions and an expected blue pixel, exact embedded phrase, and known word and character counts |

### ZIP and file utilities · 8 assertions, 7 routes

| Routes | Assertions on the output |
| --- | --- |
| ZIP Creator, Archive Browser, ZIP Extractor | Reopened named entries and their exact bytes. Nested names retained on full extraction and leaf filename retained on selective extraction |
| File Compare, File Type Detector, Duplicate File Finder, Hex Viewer | Exact first differing offset and bytes, ZIP signature despite a false name and MIME, known duplicate group, and exact hex match offset |

### WAV · 12 assertions, 11 routes

| Routes | Assertions on the output |
| --- | --- |
| Audio Inspector, Waveform Viewer | Known duration, channel count, source sample rate, decoded waveform dimensions and a sampled background pixel |
| Audio Trimmer, Audio Fade In / Out, Change Audio Volume, Audio to WAV Converter | Reopened RIFF/PCM format, header sizes, frames and relevant sample values. Reversed trim range rejected. Includes 24-bit conversion at 24 kHz |
| Reverse Audio, Normalize Audio, Change Audio Speed, Stereo ↔ Mono, Audio Joiner | Reopened clip duration and frame counts, reversed and scaled sample values, mono average and inserted gap |

## Scope limits

This is a processor audit with small, deterministic fixtures. Exported files are decoded again and assertions cover selected structures or content. The WAV check reads PCM samples and structural headers directly. It does not measure playback quality or complex codec behavior. The PDF checks exercise specific fixtures and operations, including two visibly different pages where order matters. They do not establish viewer behavior, full PDF fidelity, encryption or redaction guarantees. ZIP checks use a regular, unencrypted archive with known paths. Image checks sample selected pixels and dimensions, leaving color profiles, large inputs, optional codecs and exhaustive pixel fidelity to separate suites. Custom editor interactions, microphone/camera hardware, compressed video/audio, password-protected archives, and unlisted tools or modes are outside this run.
