# Standalone image output checks

The supplemental suite verified **72 distinct route IDs** in Edge against the local Vite registry. It recorded zero attempted outbound requests and zero uncaught browser errors. Its machine-readable result is .audit/image-output-smoke.json.

## Evidence

| Workflow | Independent assertion |
| --- | --- |
| Filters and effects | Solid colors, pixel impulses, and binary edges verify decoded RGB and alpha. The checks cover grayscale, sepia, invert, hue, threshold, posterization, gamma, solarization, colorization, duotone, grain, emboss, edge detection, sharpening, blur, vignette, halftone and pencil effects. |
| Redaction and background removal | Decode exterior, interior and edge pixels after a fractional blackout, selection pixelation, whole-image pixelation, and white, solid or chroma-key background removal. |
| Encoders and animation | Read PNG, JPEG, WebP and GIF file signatures, decode outputs independently, and compare known pixel values and dimensions. A synthetic constant-color AVIF exercises AVIF input. A native browser GIF decoder verifies frame count, duration and color. A separate archive test examines extracted frame PNGs. |
| Batch and composition | Read ZIP local entries without using the production ZIP implementation. Decode each image to check dimensions, source order and colors. Compare sprite JSON/CSS coordinates with the image pixels at those offsets. |
| Metadata and icons | Insert a valid PNG text chunk, strip it, and compare the resulting file byte-for-byte against the original PNG. Read ICO entry headers and embedded PNG signatures, then verify manifest references and decoded icon samples. |
| Styling and graphics | Read source and frame pixels from independent decoded outputs, inspect caption and text placement, compare palette swatches, test pattern periodicity, and measure gradient control colors. |

The fixtures exposed two regressions. Fractional blackout selections now round the start down and the end up so every intersecting source pixel is covered. The emboss kernel now sums to zero, preserving neutral gray in uniform regions. Browser-based inversion assertions allow a one-channel rounding difference.

Across this suite and the file-loaded, file-free and supplemental data reports, 94 of the 99 Images memberships have output evidence. The five outside that report union are Photo Editor, Screenshot Studio, PDF to Images, Extract Images from PDF, and Webcam Photo. The first two also have separate perspective/frame assertions in [the file workflow smoke](../scripts/smoke-files.mjs). The report counts specific output fixtures and does not imply parity with every control.

## Reproduction

Run node scripts/test-image-output-catalog.mjs. Set BROWSER_CHANNEL to a supported Chromium channel or BROWSER_EXECUTABLE to a browser executable. Set IMAGE_SMOKE_REPORT to override the default .audit/image-output-smoke.json destination. The test uses synthetic inputs, including an embedded solid-color AVIF generated with Pillow. It requires no external services, input files or production rebuild.
