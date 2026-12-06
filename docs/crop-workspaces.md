# Interactive crop workspaces

The public input-loaded Crop Video observation exposed aspect presets, horizontal and vertical position, rotation, flip, trim, and output settings. The Image Cropper observation exposed Free and fixed aspect presets alongside rotation and flip controls in its larger editor. The local Video Crop, Image Crop and Photo Editor in vipervoid share a crop preview with direct manipulation and precise source-pixel fields. [External Crop Video reference](https://jellykit.site/tools/video-crop/) · [External Image Cropper reference](https://jellykit.site/tools/image-crop/) · [External Photo Editor reference](https://jellykit.site/tools/photo-editor/)

## Controls and export

- Drag the rectangle to move it and drag a corner to resize it. The four corners and the move area have names and keyboard focus. Arrow keys adjust the selection by one source pixel and Shift+Arrow adjusts it by ten.
- The four pixel fields and preview update together. Presets lock the selected aspect ratio during resizing. Free allows independent width and height. Reset crop restores the largest centered crop for the chosen aspect.
- Video exposes the original percentage position controls and independent output width. Percentage controls track the crop within the travel available to the rectangle. The crop is defined in the rotated and mirrored source preview, before output scaling. Both WebCodecs and Canvas/MediaRecorder receive and validate the same rectangle. Preset-and-percentage processor calls also remain supported.
- Image Crop passes its source-pixel rectangle to the existing image processor. The selected encoder format is applied after cropping.
- Photo Editor opens its crop controls in a dialog. The preview uses the perspective-corrected source before rotation and export sizing, matching its export order. Apply commits a single undo step and updates the editor’s rectangular selection field. Cancel leaves the prior crop in place.

## Reopened output evidence

The Chromium fixture uses a 390 × 844 touch-enabled viewport, FFmpeg’s synthetic color-block clip, and a browser-generated PNG. It exercises touch translation, a pointer corner drag, pixel input, the percentage control, reset, and keyboard movement. It reopens the actual downloaded Blob and checks the output dimensions and a pixel taken from the expected colored region.

| Workflow | Selected source rectangle | Reopened export |
| --- | --- | --- |
| Video through WebCodecs | Left 82, top 14, 48 × 44 px | 48 × 44 WebM, 0.6 s, green center pixel |
| Video through Canvas/MediaRecorder with WebCodecs disabled, 90° clockwise and horizontal flip | Left 66, top 90, 40 × 54 px | 40 × 54 VP8 WebM, yellow center pixel |
| Image after touch resize and keyboard movement | Left 98, top 8, 52 × 44 px | 52 × 44 PNG, exact green center pixel |
| Photo Editor after apply, undo, redo and cancel | Left 91, top 9, 52 × 40 px | 52 × 40 PNG, exact green center pixel |

The scope covers standard geometry, selected colors and a WebM video fixture. Physical-device use, additional browser engines and supported MP4 encoder variations are outside this check.

```powershell
node scripts/test-crop.mjs
npx vite build --outDir .audit/dist-photo-crop
$env:OUT_DIR = '.audit/dist-photo-crop'
node scripts/test-crop.mjs --production
```

The script writes `.audit/crop-output-smoke.json` on success. It accepts `FFMPEG_PATH` for FFmpeg and the usual `BROWSER_CHANNEL` or `BROWSER_EXECUTABLE` browser settings. The production commands keep the default build directory untouched.
