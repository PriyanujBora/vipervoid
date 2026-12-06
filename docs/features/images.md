# Images feature inventory

The table links to each original tool. The control sample records visible labels from a clean browser session before supplying a file. Additional states can appear after import. “Registered” identifies a callable implementation in this build. Fixture labels identify routes exercised by the broad result audits. For other focused checks and remaining control-level evidence, see the [verification ledger](../verification.md).

| Source feature | Source evidence and visible controls | Local implementation and acceptance |
| --- | --- | --- |
| [Photo Editor](https://jellykit.site/tools/photo-editor/) | Choose file | **Passed File studios, Interactive crop fixture.** Crop, adjust, sharpen, blur, and composite text and image layers. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Screenshot Studio](https://jellykit.site/tools/screenshot-studio/) | Choose file | **Passed File studios fixture.** Correct perspective, frame and mark up a screenshot. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Image Compressor](https://jellykit.site/tools/image-compress/) | Choose file | **Passed Image output, File studios fixture.** Compare image compression and apply a maximum dimension. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Image Converter](https://jellykit.site/tools/image-convert/) | Choose files | **Passed Reopened file fixture.** Encode an image as PNG, JPEG, WebP or AVIF. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Image Resizer](https://jellykit.site/tools/image-resize/) | Choose file | **Passed Reopened file, Production workflows fixture.** Resize by pixels, maintaining proportions when one size is blank. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Image Cropper](https://jellykit.site/tools/image-crop/) | Choose file | **Passed Reopened file, Interactive crop fixture.** Crop to a pixel rectangle or a centered aspect ratio. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Image Rotator](https://jellykit.site/tools/image-rotate/) | Choose file | **Passed Reopened file fixture.** Rotate to any angle and optionally mirror. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Image Metadata](https://jellykit.site/tools/image-metadata/) | Choose file | **Passed Reopened file, Data, code and text fixture.** Inspect image dimensions and available EXIF tags. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Remove Metadata](https://jellykit.site/tools/remove-metadata/) | Choose files | **Passed Image output fixture.** Strip common text and location metadata from JPEG, PNG and WebP without re-encoding pixels. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [Image Optimizer](https://jellykit.site/tools/image-optimizer/) | Choose file | **Passed Image output fixture.** Compress an image to WebP with a configurable quality. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Batch Resize](https://jellykit.site/tools/batch-resize/) | Choose files | **Passed Reopened file, Batch editor fixture.** Resize multiple images and download them together. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Batch Converter](https://jellykit.site/tools/batch-convert/) | Choose files | **Passed Image output, Batch editor fixture.** Convert several images to one output format. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Batch Compressor](https://jellykit.site/tools/batch-compress/) | Choose files | **Passed Image output, Batch editor fixture.** Compress multiple images to a ZIP. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Blur & Redact](https://jellykit.site/tools/image-redact/) | Choose file | **Passed Reopened file, Image output fixture.** Cover or blur a rectangular image region. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Pixelate](https://jellykit.site/tools/image-pixelate/) | Choose file | **Passed Image output fixture.** Pixelate a rectangular region of an image. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Image Splitter](https://jellykit.site/tools/image-split/) | Choose file | **Passed Reopened file fixture.** Split an image into a grid of PNG tiles. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Image Combiner](https://jellykit.site/tools/image-combine/) | Choose files | **Passed Image output fixture.** Arrange selected images into one downloadable image. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Contact Sheet](https://jellykit.site/tools/contact-sheet/) | Choose files | **Passed Image output fixture.** Arrange selected images into one downloadable image. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Color Extractor](https://jellykit.site/tools/color-extractor/) | Choose file | **Passed Image output fixture.** Find dominant colors and export a CSS palette. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Palette from Image](https://jellykit.site/tools/image-palette/) | Choose file | **Passed Image output fixture.** Find dominant colors and export a CSS palette. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Image Dimensions](https://jellykit.site/tools/image-dimensions/) | Choose file | **Passed Reopened file fixture.** Read dimensions, aspect ratio and megapixel count. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Image Compare](https://jellykit.site/tools/image-compare/) | Choose files · Choose file | **Passed Reopened file fixture.** Compare dimensions and create a pixel-difference image. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Image Watermark](https://jellykit.site/tools/image-watermark/) | Choose files | **Passed Image output fixture.** Add outlined text with adjustable placement and size. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Image Filters](https://jellykit.site/tools/image-filters/) | Choose file | **Passed Image output fixture.** Apply a color and contrast preset to a photo. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Image Effects](https://jellykit.site/tools/image-effects/) | Choose file | **Passed Image output fixture.** Apply adjustable color and texture effects. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Grayscale Image](https://jellykit.site/tools/grayscale-image/) | Choose file | **Passed Image output fixture.** Apply an adjustable grayscale image filter. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Sepia Filter](https://jellykit.site/tools/sepia-filter/) | Choose file | **Passed Image output fixture.** Apply an adjustable sepia filter filter. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Invert Colors](https://jellykit.site/tools/invert-image/) | Choose file | **Passed Image output fixture.** Apply an adjustable invert colors filter. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Duotone Effect](https://jellykit.site/tools/duotone-generator/) | Choose file | **Passed Image output fixture.** Map luminance to a two-color ramp. Decode or synthesize PCM, process each channel and export with a truthful sample rate. Compare tone frequency, waveform, peak and sample count against a known fixture. |
| [Posterize Image](https://jellykit.site/tools/posterize-image/) | Choose file | **Passed Image output fixture.** Apply the posterize effect. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Black & White Threshold](https://jellykit.site/tools/threshold-image/) | Choose file | **Passed Image output fixture.** Apply the threshold effect. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Emboss Effect](https://jellykit.site/tools/emboss-image/) | Choose file | **Passed Image output fixture.** Apply a emboss effect convolution filter. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Edge Detection](https://jellykit.site/tools/edge-detection/) | Choose file | **Passed Image output fixture.** Apply a edge detection convolution filter. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [Photo to Pencil Sketch](https://jellykit.site/tools/photo-to-sketch/) | Choose file | **Passed Image output fixture.** Convert a photo to grayscale pencil-like strokes using a blurred color dodge. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Halftone Generator](https://jellykit.site/tools/halftone-generator/) | Choose file | **Passed Image output fixture.** Render image luminance as an adjustable grid of printed dots. Decode or synthesize PCM, process each channel and export with a truthful sample rate. Compare tone frequency, waveform, peak and sample count against a known fixture. |
| [Pixelate Image](https://jellykit.site/tools/pixel-art-maker/) | Choose file | **Passed Image output fixture.** Apply pixel blocks across the image. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Colorize Image](https://jellykit.site/tools/colorize-image/) | Choose file | **Passed Image output fixture.** Blend a configurable tint into the image. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Vignette](https://jellykit.site/tools/vignette-effect/) | Choose file | **Passed Image output fixture.** Darken image edges with an adjustable vignette. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Film Grain](https://jellykit.site/tools/film-grain/) | Choose file | **Passed Image output fixture.** Apply the grain effect. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Blur Image](https://jellykit.site/tools/blur-image/) | Choose file | **Passed Image output fixture.** Apply an adjustable blur image filter. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Sharpen Image](https://jellykit.site/tools/sharpen-image/) | Choose file | **Passed Image output fixture.** Apply a sharpen image convolution filter. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Gamma Correction](https://jellykit.site/tools/gamma-correction/) | Choose file | **Passed Image output fixture.** Apply the gamma effect. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Hue Shift](https://jellykit.site/tools/hue-shift/) | Choose file | **Passed Image output fixture.** Apply an adjustable hue shift filter. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [Solarize](https://jellykit.site/tools/solarize-image/) | Choose file | **Passed Image output fixture.** Apply the solarize effect. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Color Blindness Check (Image)](https://jellykit.site/tools/image-color-blindness/) | Palette (hex colors) · Choose file | **Passed Image output fixture.** Approximate the appearance of an image under a color vision deficiency. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Image Viewer](https://jellykit.site/tools/image-viewer/) | Choose files | **Passed Reopened file fixture.** Preview an image and read its dimensions. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Rotate, Flip & Crop (Batch)](https://jellykit.site/tools/image-transform/) | Choose files | **Passed Reopened file, Batch editor fixture.** Apply a rotation, mirror and aspect-ratio crop to several images. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Image Flipper](https://jellykit.site/tools/image-flip/) | Choose files | **Passed Reopened file fixture.** Mirror the image horizontally or vertically. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Batch Rotate](https://jellykit.site/tools/batch-rotate/) | Choose files | **Passed Image output, Batch editor fixture.** Turn or mirror images together. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Batch Crop to Ratio](https://jellykit.site/tools/batch-crop/) | Choose files | **Passed Image output, Batch editor fixture.** Crop images to a common centered aspect ratio. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Add Border & Frame](https://jellykit.site/tools/image-border/) | Choose files | **Passed Image output fixture.** Add padding, a background and a drop shadow. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Rounded Corners](https://jellykit.site/tools/rounded-corners/) | Choose files | **Passed Reopened file fixture.** Export cropped corners or a circular portrait with PNG transparency. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Circle Crop](https://jellykit.site/tools/circle-crop/) | Choose files | **Passed Reopened file fixture.** Export cropped corners or a circular portrait with PNG transparency. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Stitch Screenshots (Vertical)](https://jellykit.site/tools/screenshot-stitch-vertical/) | Choose files | **Passed Image output fixture.** Arrange selected images into one downloadable image. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Stitch Images (Side by Side)](https://jellykit.site/tools/screenshot-stitch-horizontal/) | Choose files | **Passed Image output fixture.** Arrange selected images into one downloadable image. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Browser Mockup](https://jellykit.site/tools/browser-mockup/) | Choose file | **Passed Image output fixture.** Place a screenshot inside a window frame. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [macOS Window Frame](https://jellykit.site/tools/macos-window-frame/) | Choose file | **Passed Image output fixture.** Place a screenshot inside a window frame. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Windows Window Frame](https://jellykit.site/tools/windows-window-frame/) | Choose file | **Passed Image output fixture.** Place a screenshot inside a window frame. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Phone Mockup](https://jellykit.site/tools/phone-mockup/) | Choose file | **Passed Image output fixture.** Place a screenshot into a stylized device frame. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Laptop Mockup](https://jellykit.site/tools/laptop-mockup/) | Choose file | **Passed Image output fixture.** Place a screenshot into a stylized device frame. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [JPG to PNG](https://jellykit.site/tools/jpg-to-png/) | Choose files | **Passed Reopened file fixture.** Convert one or more images to PNG. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [PNG to JPG](https://jellykit.site/tools/png-to-jpg/) | Choose files | **Passed Reopened file fixture.** Convert one or more images to JPEG. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [JPG to WebP](https://jellykit.site/tools/jpg-to-webp/) | Choose files | **Passed Image output fixture.** Convert one or more images to WEBP. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [PNG to WebP](https://jellykit.site/tools/png-to-webp/) | Choose files | **Passed Reopened file fixture.** Convert one or more images to WEBP. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [WebP to JPG](https://jellykit.site/tools/webp-to-jpg/) | Choose files | **Passed Image output fixture.** Convert one or more images to JPEG. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [WebP to PNG](https://jellykit.site/tools/webp-to-png/) | Choose files | **Passed Reopened file fixture.** Convert one or more images to PNG. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [AVIF to JPG](https://jellykit.site/tools/avif-to-jpg/) | Choose files | **Passed Image output fixture.** Convert one or more images to JPEG. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [AVIF to PNG](https://jellykit.site/tools/avif-to-png/) | Choose files | **Passed Image output fixture.** Convert one or more images to PNG. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [BMP to PNG](https://jellykit.site/tools/bmp-to-png/) | Choose files | **Passed Image output fixture.** Convert one or more images to PNG. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [GIF to PNG](https://jellykit.site/tools/gif-to-png/) | Choose files | **Passed Image output fixture.** Convert one or more images to PNG. Decode frames with disposal rules or encode the ordered images with timing. Reopen the exported animation and compare frame count, timing and loop behavior. |
| [GIF Maker](https://jellykit.site/tools/gif-maker/) | Choose files | **Passed Image output, Media output fixture.** Arrange images and assign individual frame durations for an animated GIF. Decode frames with disposal rules or encode the ordered images with timing. Reopen the exported animation and compare frame count, timing and loop behavior. |
| [Favicon Generator](https://jellykit.site/tools/favicon-generator/) | Choose file · Make one from a letter or emoji instead | **Passed Image output fixture.** Generate multiple standard icon sizes with preserved proportions. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Letter / Emoji Favicon](https://jellykit.site/tools/text-favicon/) | Start over · Download ZIP · Copy · Manifest · SOURCE · Image | **Passed Image output fixture.** Generate multiple standard icon sizes with preserved proportions. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Image to ICO](https://jellykit.site/tools/image-to-ico/) | Choose file · Make one from a letter or emoji instead | **Passed Image output fixture.** Generate multiple standard icon sizes with preserved proportions. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [App Icon Generator](https://jellykit.site/tools/app-icon-generator/) | Choose file · Make one from a letter or emoji instead | **Passed Image output fixture.** Generate multiple standard icon sizes with preserved proportions. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [Remove Solid Background](https://jellykit.site/tools/remove-background/) | Choose file | **Passed Image output fixture.** Key out a solid background and save transparent PNG. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Remove White Background](https://jellykit.site/tools/remove-white-background/) | Choose file | **Passed Image output fixture.** Key out a solid background and save transparent PNG. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Signature Extractor](https://jellykit.site/tools/signature-extractor/) | Choose file | **Passed Image output fixture.** Key out a solid background and save transparent PNG. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Green Screen Remover](https://jellykit.site/tools/green-screen-remover/) | Choose file | **Passed Image output fixture.** Key out a solid background and save transparent PNG. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Meme Generator](https://jellykit.site/tools/meme-generator/) | Choose file | **Passed Image output fixture.** Add outlined text with adjustable placement and size. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [Add Caption to Image](https://jellykit.site/tools/add-caption/) | Choose file | **Passed Image output fixture.** Add a separate caption bar below the image. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Add Text to Image](https://jellykit.site/tools/add-text-to-image/) | Choose file | **Passed Image output fixture.** Add outlined text with adjustable placement and size. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Image to ASCII Art](https://jellykit.site/tools/image-to-ascii/) | Choose file | **Passed Data, code and text fixture.** Sample brightness and render an image as text art. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Sprite Sheet Generator](https://jellykit.site/tools/sprite-sheet-generator/) | Choose files | **Passed Image output fixture.** Join sprites and export coordinates as JSON and CSS. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Placeholder Image Generator](https://jellykit.site/tools/placeholder-image/) | Download · SIZE · Preset · Custom / Open Graph 1200×630 · Width · Height | **Passed Data, code and text fixture.** Create an image at a chosen size with a colored background and label. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Image to Base64](https://jellykit.site/tools/image-to-base64/) | Text · File · FILE → BASE64 · Choose file · BASE64 → FILE · BASE64 OR DATA URL | **Passed Data, code and text fixture.** Encode an image as a data URI. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Batch Image Processor](https://jellykit.site/tools/batch-images/) | Choose files | **Passed Image output, Batch editor fixture.** Resize, convert and compress images to a ZIP. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Images to PDF](https://jellykit.site/tools/images-to-pdf/) | Choose files | **Passed Reopened file fixture.** Place each image on a PDF page in selection order. Parse the source locally, lay it out in paginated output and embed local assets. Open the PDF independently to inspect page breaks, character coverage and clipping. |
| [PDF to Images](https://jellykit.site/tools/pdf-to-images/) | Choose file | **Passed Workflows, File studios fixture.** Render selected pages into full-resolution raster images. Render or read selected pages through a bundled PDF worker. Decode the export independently and verify size, order and extracted text where relevant. |
| [Extract PDF Images](https://jellykit.site/tools/pdf-images/) | Choose file | **Passed Workflows, File studios fixture.** Recover embedded raster images as individual PNGs. Render or read selected pages through a bundled PDF worker. Decode the export independently and verify size, order and extracted text where relevant. |
| [SVG to PNG](https://jellykit.site/tools/svg-to-png/) | Choose file · Paste SVG markup | **Passed Reopened file fixture.** Rasterize local SVG at a preset scale or custom width. Expose editable values and a real visual specimen. Copy the CSS or export the asset. Round-trip the output and compare its computed appearance or color values. |
| [Color Blindness Simulator](https://jellykit.site/tools/color-blindness-simulator/) | Palette (hex colors) · Choose file | **Passed Image output fixture.** Compare simulated versions of color swatches. Expose editable values and a real visual specimen. Copy the CSS or export the asset. Round-trip the output and compare its computed appearance or color values. |
| [Background Generator](https://jellykit.site/tools/background-generator/) | JPG · PNG · STYLE · Type · Solid / Linear gradient · Shuffle | **Passed Image output fixture.** Build a multi-color gradient or repeating wallpaper. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Mesh Gradient Generator](https://jellykit.site/tools/mesh-gradient-generator/) | JPG · PNG · STYLE · Type · Solid / Linear gradient · Shuffle | **Passed Image output fixture.** Blend four colors into a full-resolution mesh gradient. Expose editable values and a real visual specimen. Copy the CSS or export the asset. Round-trip the output and compare its computed appearance or color values. |
| [Pattern Generator](https://jellykit.site/tools/pattern-generator/) | Copy CSS · JPG · PNG · STYLE · Type · Solid / Linear gradient | **Passed Image output fixture.** Render a repeating colored pattern as PNG. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [Noise Texture Generator](https://jellykit.site/tools/noise-texture-generator/) | JPG · PNG · STYLE · Type · Solid / Linear gradient · Weight | **Passed Image output fixture.** Create a randomized grayscale texture with adjustable intensity. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [CSS Pattern Generator](https://jellykit.site/tools/css-pattern-generator/) | Copy CSS · JPG · PNG · STYLE · Type · Solid / Linear gradient | **Passed Image output fixture.** Create a repeating background using browser-native CSS gradients. Expose editable values and a real visual specimen. Copy the CSS or export the asset. Round-trip the output and compare its computed appearance or color values. |
| [GIF Frame Extractor](https://jellykit.site/tools/gif-frames/) | Choose file | **Passed Image output, Media output fixture.** Decode animated GIF frames, preserving compositing and transparency. Decode frames with disposal rules or encode the ordered images with timing. Reopen the exported animation and compare frame count, timing and loop behavior. |
| [Webcam Photo](https://jellykit.site/tools/webcam-photo/) | Take photo · Screen · Webcam · Voice · Photo · Mirror preview | **Passed Media output fixture.** Take a snapshot after a countdown. Use browser decoders and local media streams, preview the selection and expose actual codec support. Reopen the output, inspect dimensions, playback duration and audio tracks. Stop capture on exit. |

## Observed controls by tool

These are functional labels grouped from the reference interface. Repeated navigation, copy buttons, sample values and article headings are omitted. The second sample appears only where the fixture exposed a different state. A label records an affordance, and output correctness still requires a test.

### Photo Editor

On open · Choose file

With a synthetic PNG · Undo · Redo · Save · Export · Select & move · Crop, rotate & perspective · Adjust · Filters · Text · Rectangle · Ellipse · Arrow · Line · Brush · Eraser · Frame & border · Layers · Add image layer · Zoom out · 25% · 50% · 100% · 200% · Zoom in · Fit to screen · LIGHT · Double-click to reset · COLOR · DETAIL · EFFECTS

### Screenshot Studio

On open · Choose file

With a synthetic PNG · Undo · Redo · New · Export · Design · Select & move · Arrow · Text · Box · Highlight · Redact · Pixelate · BACKGROUND · Gradient · Solid · Blur · None · Dusk gradient · Ocean gradient · Ember gradient · Mint gradient · Slate gradient · Aurora gradient · Start color · Start color hex value · End color · End color hex value · Angle · FRAME · macOS · Windows · Browser · Phone · Laptop · Dark · Light · Corner radius · LAYOUT · Padding · Shadow · Canvas aspect · Auto · 16:9 · 4:3 · 1:1 · 4:5 · 9:16 · PERSPECTIVE · Double-click to reset

### Image Compressor

On open · Choose file

With a synthetic PNG · Close · Download · Comparison divider · RESULT · SETTINGS · Format · JPEG · WebP · AVIF · Same · Quality · Max dimension · Original · 4096 · 2560 · 1920 · 1280 · 800

### Image Converter

On open · Choose files

With a synthetic SVG · Add · Convert 1 image · Remove example.svg · OUTPUT FORMAT · PNG · JPEG · WebP · AVIF · Quality · RESIZE · FILE NAMES · Suffix · -resized

### Image Resizer

On open · Choose file

With a synthetic PNG · Close · Download · SIZE · Pixels · Percent · Width · Unlock aspect ratio · Height · 25% · 50% · 75% · Original · PRESETS · 4K 3840×2160 · 1080p 1920×1080 · 720p 1280×720 · Square 1080×1080 · Portrait 4:5 1080×1350 · Story 9:16 1080×1920 · OG image 1200×630 · Avatar 512×512 · OUTPUT · Same · PNG · JPEG · WebP · Quality

### Image Cropper

On open · Choose file

With a synthetic PNG · Undo · Redo · Save · Export · Select & move · Crop, rotate & perspective · Adjust · Filters · Text · Rectangle · Ellipse · Arrow · Line · Brush · Eraser · Frame & border · Layers · Add image layer · Zoom out · 25% · 50% · 100% · 200% · Zoom in · Fit to screen · ASPECT RATIO · Free · Original · 1:1 · 4:3 · 3:2 · 16:9 · 4:5 · 9:16 · ROTATE & FLIP · Rotate left 90° · Rotate right 90° · Flip horizontal · Flip vertical · Double-click to reset · PERSPECTIVE · Reset · Done

### Image Rotator

On open · Choose file

With a synthetic PNG · Undo · Redo · Save · Export · Select & move · Crop, rotate & perspective · Adjust · Filters · Text · Rectangle · Ellipse · Arrow · Line · Brush · Eraser · Frame & border · Layers · Add image layer · Zoom out · 25% · 50% · 100% · 200% · Zoom in · Fit to screen · ASPECT RATIO · Free · Original · 1:1 · 4:3 · 3:2 · 16:9 · 4:5 · 9:16 · ROTATE & FLIP · Rotate left 90° · Rotate right 90° · Flip horizontal · Flip vertical · Double-click to reset · PERSPECTIVE · Reset · Done

### Image Metadata

On open · Choose file

With a synthetic PNG · Close · Remove metadata & download

### Remove Metadata

On open · Choose files

With a synthetic PNG · Clear · Download

### Image Optimizer

On open · Choose file

With a synthetic PNG · Close · Download · Comparison divider · RESULT · SETTINGS · Format · JPEG · WebP · AVIF · Same · Quality · Max dimension · Original · 4096 · 2560 · 1920 · 1280 · 800

### Batch Resize

On open · Choose files

With a synthetic SVG · Add · Process 1 image · Remove example.svg · OUTPUT FORMAT · Same · PNG · JPEG · WebP · AVIF · Quality · Background for transparent pixels (JPEG) · Background · Background hex value · RESIZE · None · Max size · Percent · Exact · Longest side (px) · FILE NAMES · Suffix · -resized

### Batch Converter

On open · Choose files

With a synthetic SVG · Add · Process 1 image · Remove example.svg · OUTPUT FORMAT · Same · PNG · JPEG · WebP · AVIF · Quality · RESIZE · None · Max size · Percent · Exact · FILE NAMES · Suffix · -resized

### Batch Compressor

On open · Choose files

With a synthetic SVG · Add · Process 1 image · Remove example.svg · OUTPUT FORMAT · Same · PNG · JPEG · WebP · AVIF · Quality · Background for transparent pixels (JPEG) · Background · Background hex value · RESIZE · None · Max size · Percent · Exact · FILE NAMES · Suffix · -resized

### Blur & Redact

On open · Choose file

With a synthetic PNG · Undo · Redo · Close · Export · Select & move · Blur · Pixelate · Black box · HOW IT WORKS · AREAS (0)

### Pixelate

On open · Choose file

With a synthetic PNG · Undo · Redo · Close · Export · Select & move · Blur · Pixelate · Black box · HOW IT WORKS · AREAS (0)

### Image Splitter

On open · Choose file

With a synthetic PNG · Close · Download 3 tiles · GRID · 3 × 1 · 2 × 2 · 3 × 3 · 1 × 2 · 4 × 4 · Columns · Rows · OUTPUT · PNG · JPEG · WebP

### Image Combiner

On open · Choose files

With a synthetic PNG · Clear · Download · LAYOUT · Side by side · Stacked · Match heights · Align · Top · Center · Bottom · Gap · Transparent background · Background · Background hex value · PNG · JPEG · WebP · ORDER (1) · Move up · Move down · Remove · Add images

### Contact Sheet

On open · Choose files

With a synthetic PNG · Clear · Download · GRID · Columns · Cell size · Spacing · Show file names · Title (optional) · Shoot · 12 March · Background · Background hex value · OUTPUT · JPEG · PNG · WebP · Add images (1)

### Color Extractor

On open · Choose file

With a synthetic PNG · Close · Colors · HEX · RGB · HSL · 50% #bce5a0 · 50% #663355

### Palette from Image

On open · Choose file

With a synthetic PNG · Close · Colors · HEX · RGB · HSL · 50% #bce5a0 · 50% #663355

### Image Dimensions

On open · Choose file

With a synthetic PNG · Close · Remove metadata & download

### Image Compare

On open · Choose files · Choose file

### Image Watermark

On open · Choose files

With a synthetic PNG · Clear · Download · TEXT · Watermark text · Color · Color hex value · Size · Opacity · Regular · Bold · Black · Drop shadow · PLACEMENT · top left · center · top right · bottom left · tile · bottom right · OUTPUT · Same · JPEG · PNG · WebP · Add images (1)

### Image Filters

On open · Choose file

With a synthetic PNG · Undo · Redo · Save · Export · Select & move · Crop, rotate & perspective · Adjust · Filters · Text · Rectangle · Ellipse · Arrow · Line · Brush · Eraser · Frame & border · Layers · Add image layer · Zoom out · 25% · 50% · 100% · 200% · Zoom in · Fit to screen · FILTERS · Original · Cinematic · Warm · Cool · Vintage · Noir · Fade · Dramatic · Mono · Sepia · Film · Matte

### Image Effects

On open · Choose file

With a synthetic PNG · New image · Hold for original · Export · EFFECT · Grayscale · Sepia · Invert · Duotone · Posterize · Threshold (black & white) · Emboss · Edge detection · Pencil sketch · Halftone dots · Pixelate · Colorize · Vignette · Film grain · Gamma · Sharpen · Blur · Solarize · Brightness & contrast · Hue shift · Warm / cool · ADJUST · Shadows · Shadows hex value · Highlights · Highlights hex value · Strength · EXPORT · PNG · JPG · WebP

### Grayscale Image

On open · Choose file

With a synthetic PNG · New image · Hold for original · Export · EFFECT · Grayscale · Sepia · Invert · Duotone · Posterize · Threshold (black & white) · Emboss · Edge detection · Pencil sketch · Halftone dots · Pixelate · Colorize · Vignette · Film grain · Gamma · Sharpen · Blur · Solarize · Brightness & contrast · Hue shift · Warm / cool · ADJUST · Strength · EXPORT · PNG · JPG · WebP

### Sepia Filter

On open · Choose file

With a synthetic PNG · New image · Hold for original · Export · EFFECT · Grayscale · Sepia · Invert · Duotone · Posterize · Threshold (black & white) · Emboss · Edge detection · Pencil sketch · Halftone dots · Pixelate · Colorize · Vignette · Film grain · Gamma · Sharpen · Blur · Solarize · Brightness & contrast · Hue shift · Warm / cool · ADJUST · Strength · EXPORT · PNG · JPG · WebP

### Invert Colors

On open · Choose file

With a synthetic PNG · New image · Hold for original · Export · EFFECT · Grayscale · Sepia · Invert · Duotone · Posterize · Threshold (black & white) · Emboss · Edge detection · Pencil sketch · Halftone dots · Pixelate · Colorize · Vignette · Film grain · Gamma · Sharpen · Blur · Solarize · Brightness & contrast · Hue shift · Warm / cool · ADJUST · Strength · EXPORT · PNG · JPG · WebP

### Duotone Effect

On open · Choose file

With a synthetic PNG · New image · Hold for original · Export · EFFECT · Grayscale · Sepia · Invert · Duotone · Posterize · Threshold (black & white) · Emboss · Edge detection · Pencil sketch · Halftone dots · Pixelate · Colorize · Vignette · Film grain · Gamma · Sharpen · Blur · Solarize · Brightness & contrast · Hue shift · Warm / cool · ADJUST · Shadows · Shadows hex value · Highlights · Highlights hex value · Strength · EXPORT · PNG · JPG · WebP

### Posterize Image

On open · Choose file

With a synthetic PNG · New image · Hold for original · Export · EFFECT · Grayscale · Sepia · Invert · Duotone · Posterize · Threshold (black & white) · Emboss · Edge detection · Pencil sketch · Halftone dots · Pixelate · Colorize · Vignette · Film grain · Gamma · Sharpen · Blur · Solarize · Brightness & contrast · Hue shift · Warm / cool · ADJUST · Levels · Strength · EXPORT · PNG · JPG · WebP

### Black & White Threshold

On open · Choose file

With a synthetic PNG · New image · Hold for original · Export · EFFECT · Grayscale · Sepia · Invert · Duotone · Posterize · Threshold (black & white) · Emboss · Edge detection · Pencil sketch · Halftone dots · Pixelate · Colorize · Vignette · Film grain · Gamma · Sharpen · Blur · Solarize · Brightness & contrast · Hue shift · Warm / cool · ADJUST · Threshold · Strength · EXPORT · PNG · JPG · WebP

### Emboss Effect

On open · Choose file

With a synthetic PNG · New image · Hold for original · Export · EFFECT · Grayscale · Sepia · Invert · Duotone · Posterize · Threshold (black & white) · Emboss · Edge detection · Pencil sketch · Halftone dots · Pixelate · Colorize · Vignette · Film grain · Gamma · Sharpen · Blur · Solarize · Brightness & contrast · Hue shift · Warm / cool · ADJUST · Strength · EXPORT · PNG · JPG · WebP

### Edge Detection

On open · Choose file

With a synthetic PNG · New image · Hold for original · Export · EFFECT · Grayscale · Sepia · Invert · Duotone · Posterize · Threshold (black & white) · Emboss · Edge detection · Pencil sketch · Halftone dots · Pixelate · Colorize · Vignette · Film grain · Gamma · Sharpen · Blur · Solarize · Brightness & contrast · Hue shift · Warm / cool · ADJUST · Strength · EXPORT · PNG · JPG · WebP

### Photo to Pencil Sketch

On open · Choose file

With a synthetic PNG · New image · Hold for original · Export · EFFECT · Grayscale · Sepia · Invert · Duotone · Posterize · Threshold (black & white) · Emboss · Edge detection · Pencil sketch · Halftone dots · Pixelate · Colorize · Vignette · Film grain · Gamma · Sharpen · Blur · Solarize · Brightness & contrast · Hue shift · Warm / cool · ADJUST · Line strength · Strength · EXPORT · PNG · JPG · WebP

### Halftone Generator

On open · Choose file

With a synthetic PNG · New image · Hold for original · Export · EFFECT · Grayscale · Sepia · Invert · Duotone · Posterize · Threshold (black & white) · Emboss · Edge detection · Pencil sketch · Halftone dots · Pixelate · Colorize · Vignette · Film grain · Gamma · Sharpen · Blur · Solarize · Brightness & contrast · Hue shift · Warm / cool · ADJUST · Dot size · Strength · EXPORT · PNG · JPG · WebP

### Pixelate Image

On open · Choose file

With a synthetic PNG · New image · Hold for original · Export · EFFECT · Grayscale · Sepia · Invert · Duotone · Posterize · Threshold (black & white) · Emboss · Edge detection · Pencil sketch · Halftone dots · Pixelate · Colorize · Vignette · Film grain · Gamma · Sharpen · Blur · Solarize · Brightness & contrast · Hue shift · Warm / cool · ADJUST · Block size · Strength · EXPORT · PNG · JPG · WebP

### Colorize Image

On open · Choose file

With a synthetic PNG · New image · Hold for original · Export · EFFECT · Grayscale · Sepia · Invert · Duotone · Posterize · Threshold (black & white) · Emboss · Edge detection · Pencil sketch · Halftone dots · Pixelate · Colorize · Vignette · Film grain · Gamma · Sharpen · Blur · Solarize · Brightness & contrast · Hue shift · Warm / cool · ADJUST · Color · Color hex value · Strength · EXPORT · PNG · JPG · WebP

### Vignette

On open · Choose file

With a synthetic PNG · New image · Hold for original · Export · EFFECT · Grayscale · Sepia · Invert · Duotone · Posterize · Threshold (black & white) · Emboss · Edge detection · Pencil sketch · Halftone dots · Pixelate · Colorize · Vignette · Film grain · Gamma · Sharpen · Blur · Solarize · Brightness & contrast · Hue shift · Warm / cool · ADJUST · Size · Strength · EXPORT · PNG · JPG · WebP

### Film Grain

On open · Choose file

With a synthetic PNG · New image · Hold for original · Export · EFFECT · Grayscale · Sepia · Invert · Duotone · Posterize · Threshold (black & white) · Emboss · Edge detection · Pencil sketch · Halftone dots · Pixelate · Colorize · Vignette · Film grain · Gamma · Sharpen · Blur · Solarize · Brightness & contrast · Hue shift · Warm / cool · ADJUST · Grain · Strength · EXPORT · PNG · JPG · WebP

### Blur Image

On open · Choose file

With a synthetic PNG · New image · Hold for original · Export · EFFECT · Grayscale · Sepia · Invert · Duotone · Posterize · Threshold (black & white) · Emboss · Edge detection · Pencil sketch · Halftone dots · Pixelate · Colorize · Vignette · Film grain · Gamma · Sharpen · Blur · Solarize · Brightness & contrast · Hue shift · Warm / cool · ADJUST · Radius · Strength · EXPORT · PNG · JPG · WebP

### Sharpen Image

On open · Choose file

With a synthetic PNG · New image · Hold for original · Export · EFFECT · Grayscale · Sepia · Invert · Duotone · Posterize · Threshold (black & white) · Emboss · Edge detection · Pencil sketch · Halftone dots · Pixelate · Colorize · Vignette · Film grain · Gamma · Sharpen · Blur · Solarize · Brightness & contrast · Hue shift · Warm / cool · ADJUST · Strength · EXPORT · PNG · JPG · WebP

### Gamma Correction

On open · Choose file

With a synthetic PNG · New image · Hold for original · Export · EFFECT · Grayscale · Sepia · Invert · Duotone · Posterize · Threshold (black & white) · Emboss · Edge detection · Pencil sketch · Halftone dots · Pixelate · Colorize · Vignette · Film grain · Gamma · Sharpen · Blur · Solarize · Brightness & contrast · Hue shift · Warm / cool · ADJUST · Gamma ×100 · Strength · EXPORT · PNG · JPG · WebP

### Hue Shift

On open · Choose file

With a synthetic PNG · New image · Hold for original · Export · EFFECT · Grayscale · Sepia · Invert · Duotone · Posterize · Threshold (black & white) · Emboss · Edge detection · Pencil sketch · Halftone dots · Pixelate · Colorize · Vignette · Film grain · Gamma · Sharpen · Blur · Solarize · Brightness & contrast · Hue shift · Warm / cool · ADJUST · Hue · Strength · EXPORT · PNG · JPG · WebP

### Solarize

On open · Choose file

With a synthetic PNG · New image · Hold for original · Export · EFFECT · Grayscale · Sepia · Invert · Duotone · Posterize · Threshold (black & white) · Emboss · Edge detection · Pencil sketch · Halftone dots · Pixelate · Colorize · Vignette · Film grain · Gamma · Sharpen · Blur · Solarize · Brightness & contrast · Hue shift · Warm / cool · ADJUST · Threshold · Strength · EXPORT · PNG · JPG · WebP

### Color Blindness Check (Image)

On open · Palette (hex colors) · Choose file

With a synthetic PNG · Remove image · PNG

### Image Viewer

On open · Choose files

With a synthetic SVG · Zoom out · 100% · Zoom in · ▦ · Light · Dark · Full screen · Add · Close all

### Rotate, Flip & Crop (Batch)

On open · Choose files

With a synthetic PNG · Reset · Add · Export · ROTATE & FLIP · Rotate left · Rotate right · Flip horizontally · Flip vertically · CROP · Original · 1:1 · 4:5 · 4:3 · 3:2 · 16:9 · 9:16 · 2:3 · 21:9 · Circle · FRAME · Rounded corners · Border · Padding · Shadow · Transparent background · EXPORT · PNG · JPG · WebP

### Image Flipper

On open · Choose files

With a synthetic PNG · Reset · Add · Export · ROTATE & FLIP · Rotate left · Rotate right · Flip horizontally · Flip vertically · CROP · Original · 1:1 · 4:5 · 4:3 · 3:2 · 16:9 · 9:16 · 2:3 · 21:9 · Circle · FRAME · Rounded corners · Border · Padding · Shadow · Transparent background · EXPORT · PNG · JPG · WebP

### Batch Rotate

On open · Choose files

With a synthetic PNG · Reset · Add · Export · ROTATE & FLIP · Rotate left · Rotate right · Flip horizontally · Flip vertically · CROP · Original · 1:1 · 4:5 · 4:3 · 3:2 · 16:9 · 9:16 · 2:3 · 21:9 · Circle · FRAME · Rounded corners · Border · Padding · Shadow · Transparent background · EXPORT · PNG · JPG · WebP

### Batch Crop to Ratio

On open · Choose files

With a synthetic PNG · Reset · Add · Export · ROTATE & FLIP · Rotate left · Rotate right · Flip horizontally · Flip vertically · CROP · Original · 1:1 · 4:5 · 4:3 · 3:2 · 16:9 · 9:16 · 2:3 · 21:9 · Circle · Keep · Center / Top / Bottom / Left / Right · FRAME · Rounded corners · Border · Padding · Shadow · Transparent background · EXPORT · PNG · JPG · WebP

### Add Border & Frame

On open · Choose files

With a synthetic PNG · Reset · Add · Export · ROTATE & FLIP · Rotate left · Rotate right · Flip horizontally · Flip vertically · CROP · Original · 1:1 · 4:5 · 4:3 · 3:2 · 16:9 · 9:16 · 2:3 · 21:9 · Circle · FRAME · Rounded corners · Border · Border color · Border color hex value · Padding · Shadow · Transparent background · Background · Background hex value · EXPORT · PNG · JPG · WebP

### Rounded Corners

On open · Choose files

With a synthetic PNG · Reset · Add · Export · ROTATE & FLIP · Rotate left · Rotate right · Flip horizontally · Flip vertically · CROP · Original · 1:1 · 4:5 · 4:3 · 3:2 · 16:9 · 9:16 · 2:3 · 21:9 · Circle · FRAME · Rounded corners · Border · Padding · Shadow · Transparent background · EXPORT · PNG · JPG · WebP

### Circle Crop

On open · Choose files

With a synthetic PNG · Reset · Add · Export · ROTATE & FLIP · Rotate left · Rotate right · Flip horizontally · Flip vertically · CROP · Original · 1:1 · 4:5 · 4:3 · 3:2 · 16:9 · 9:16 · 2:3 · 21:9 · Circle · Keep · Center / Top / Bottom / Left / Right · FRAME · Border · Padding · Shadow · Transparent background · EXPORT · PNG · JPG · WebP

### Stitch Screenshots (Vertical)

On open · Choose files

With a synthetic PNG · Clear · Download · LAYOUT · Side by side · Stacked · Match widths · Align · Left · Center · Right · Gap · Transparent background · Background · Background hex value · PNG · JPEG · WebP · ORDER (1) · Move up · Move down · Remove · Add images

### Stitch Images (Side by Side)

On open · Choose files

With a synthetic PNG · Clear · Download · LAYOUT · Side by side · Stacked · Match heights · Align · Top · Center · Bottom · Gap · Transparent background · Background · Background hex value · PNG · JPEG · WebP · ORDER (1) · Move up · Move down · Remove · Add images

### Browser Mockup

On open · Choose file

With a synthetic PNG · Undo · Redo · New · Export · Design · Select & move · Arrow · Text · Box · Highlight · Redact · Pixelate · BACKGROUND · Gradient · Solid · Blur · None · Dusk gradient · Ocean gradient · Ember gradient · Mint gradient · Slate gradient · Aurora gradient · Start color · Start color hex value · End color · End color hex value · Angle · FRAME · macOS · Windows · Browser · Phone · Laptop · Dark · Light · Address bar · Corner radius · LAYOUT · Padding · Shadow · Canvas aspect · Auto · 16:9 · 4:3 · 1:1 · 4:5 · 9:16 · PERSPECTIVE · Double-click to reset

### macOS Window Frame

On open · Choose file

With a synthetic PNG · Undo · Redo · New · Export · Design · Select & move · Arrow · Text · Box · Highlight · Redact · Pixelate · BACKGROUND · Gradient · Solid · Blur · None · Dusk gradient · Ocean gradient · Ember gradient · Mint gradient · Slate gradient · Aurora gradient · Start color · Start color hex value · End color · End color hex value · Angle · FRAME · macOS · Windows · Browser · Phone · Laptop · Dark · Light · Corner radius · LAYOUT · Padding · Shadow · Canvas aspect · Auto · 16:9 · 4:3 · 1:1 · 4:5 · 9:16 · PERSPECTIVE · Double-click to reset

### Windows Window Frame

On open · Choose file

With a synthetic PNG · Undo · Redo · New · Export · Design · Select & move · Arrow · Text · Box · Highlight · Redact · Pixelate · BACKGROUND · Gradient · Solid · Blur · None · Dusk gradient · Ocean gradient · Ember gradient · Mint gradient · Slate gradient · Aurora gradient · Start color · Start color hex value · End color · End color hex value · Angle · FRAME · macOS · Windows · Browser · Phone · Laptop · Dark · Light · Corner radius · LAYOUT · Padding · Shadow · Canvas aspect · Auto · 16:9 · 4:3 · 1:1 · 4:5 · 9:16 · PERSPECTIVE · Double-click to reset

### Phone Mockup

On open · Choose file

With a synthetic PNG · Undo · Redo · New · Export · Design · Select & move · Arrow · Text · Box · Highlight · Redact · Pixelate · BACKGROUND · Gradient · Solid · Blur · None · Dusk gradient · Ocean gradient · Ember gradient · Mint gradient · Slate gradient · Aurora gradient · Start color · Start color hex value · End color · End color hex value · Angle · FRAME · macOS · Windows · Browser · Phone · Laptop · Dark · Light · Corner radius · LAYOUT · Padding · Shadow · Canvas aspect · Auto · 16:9 · 4:3 · 1:1 · 4:5 · 9:16 · PERSPECTIVE · Double-click to reset

### Laptop Mockup

On open · Choose file

With a synthetic PNG · Undo · Redo · New · Export · Design · Select & move · Arrow · Text · Box · Highlight · Redact · Pixelate · BACKGROUND · Gradient · Solid · Blur · None · Dusk gradient · Ocean gradient · Ember gradient · Mint gradient · Slate gradient · Aurora gradient · Start color · Start color hex value · End color · End color hex value · Angle · FRAME · macOS · Windows · Browser · Phone · Laptop · Dark · Light · Corner radius · LAYOUT · Padding · Shadow · Canvas aspect · Auto · 16:9 · 4:3 · 1:1 · 4:5 · 9:16 · PERSPECTIVE · Double-click to reset

### JPG to PNG

On open · Choose files

With a synthetic SVG · Add · Convert 1 image · Remove example.svg · OUTPUT FORMAT · PNG · JPEG · WebP · AVIF · RESIZE · FILE NAMES · Suffix · -resized

### PNG to JPG

On open · Choose files

With a synthetic SVG · Add · Convert 1 image · Remove example.svg · OUTPUT FORMAT · PNG · JPEG · WebP · AVIF · Quality · Background for transparent pixels (JPEG) · Background · Background hex value · RESIZE · FILE NAMES · Suffix · -resized

### JPG to WebP

On open · Choose files

With a synthetic SVG · Add · Convert 1 image · Remove example.svg · OUTPUT FORMAT · PNG · JPEG · WebP · AVIF · Quality · RESIZE · FILE NAMES · Suffix · -resized

### PNG to WebP

On open · Choose files

With a synthetic SVG · Add · Convert 1 image · Remove example.svg · OUTPUT FORMAT · PNG · JPEG · WebP · AVIF · Quality · RESIZE · FILE NAMES · Suffix · -resized

### WebP to JPG

On open · Choose files

With a synthetic SVG · Add · Convert 1 image · Remove example.svg · OUTPUT FORMAT · PNG · JPEG · WebP · AVIF · Quality · Background for transparent pixels (JPEG) · Background · Background hex value · RESIZE · FILE NAMES · Suffix · -resized

### WebP to PNG

On open · Choose files

With a synthetic SVG · Add · Convert 1 image · Remove example.svg · OUTPUT FORMAT · PNG · JPEG · WebP · AVIF · RESIZE · FILE NAMES · Suffix · -resized

### AVIF to JPG

On open · Choose files

With a synthetic SVG · Add · Convert 1 image · Remove example.svg · OUTPUT FORMAT · PNG · JPEG · WebP · AVIF · Quality · Background for transparent pixels (JPEG) · Background · Background hex value · RESIZE · FILE NAMES · Suffix · -resized

### AVIF to PNG

On open · Choose files

With a synthetic SVG · Add · Convert 1 image · Remove example.svg · OUTPUT FORMAT · PNG · JPEG · WebP · AVIF · RESIZE · FILE NAMES · Suffix · -resized

### BMP to PNG

On open · Choose files

With a synthetic SVG · Add · Convert 1 image · Remove example.svg · OUTPUT FORMAT · PNG · JPEG · WebP · AVIF · RESIZE · FILE NAMES · Suffix · -resized

### GIF to PNG

On open · Choose files

With a synthetic SVG · Add · Convert 1 image · Remove example.svg · OUTPUT FORMAT · PNG · JPEG · WebP · AVIF · RESIZE · FILE NAMES · Suffix · -resized

### GIF Maker

On open · Choose files

With a synthetic PNG · Add frames · Make GIF · TIMING · Frame duration · Loop forever · SIZE · Width · Fit · Fill · 64 · 128 · 256 · FRAMES · 1 · Move up · Move down · Remove frame 1

### Favicon Generator

On open · Choose file · Make one from a letter or emoji instead

With a synthetic SVG · Start over · Download ZIP · Manifest · SOURCE · Image · Letter / emoji · Choose another image · SHAPE · Square · Rounded · Circle · Padding · Fill background · WEB APP MANIFEST · Site name

### Letter / Emoji Favicon

On open · Start over · Download ZIP · Manifest · SOURCE · Image · Letter / emoji · Text · A or 🚀 · Text colour · Text colour hex value · Weight · SHAPE · Square · Rounded · Circle · Padding · Background · Background hex value · WEB APP MANIFEST · Site name

### Image to ICO

On open · Choose file · Make one from a letter or emoji instead

With a synthetic SVG · Start over · Download .ico · SOURCE · Image · Letter / emoji · Choose another image · SHAPE · Square · Rounded · Circle · Padding · Fill background · SIZES IN THE .ICO · 16px · 24px · 32px · 48px · 64px · 128px · 256px

### App Icon Generator

On open · Choose file · Make one from a letter or emoji instead

With a synthetic SVG · Start over · Download ZIP · SOURCE · Image · Letter / emoji · Choose another image · SHAPE · Square · Rounded · Circle · Padding · Fill background

### Remove Solid Background

On open · Choose file

With a synthetic PNG · New image · Hold for original · Export PNG · METHOD · Removes background connected to the image border; keeps enclosed areas · Removes every pixel close to the background colour, including holes · Keys out green or blue screen and removes colour spill · BACKGROUND COLOUR · Pick from image · REFINE · Tolerance · Edge softness · Remove colour fringe · EXPORT · Replace with a colour · Export WebP

### Remove White Background

On open · Choose file

With a synthetic PNG · New image · Hold for original · Export PNG · METHOD · Removes background connected to the image border; keeps enclosed areas · Removes every pixel close to the background colour, including holes · Keys out green or blue screen and removes colour spill · BACKGROUND COLOUR · Pick from image · Auto · REFINE · Tolerance · Edge softness · Remove colour fringe · EXPORT · Replace with a colour · Export WebP

### Signature Extractor

On open · Choose file

With a synthetic PNG · New image · Hold for original · Export PNG · METHOD · Removes background connected to the image border; keeps enclosed areas · Removes every pixel close to the background colour, including holes · Keys out green or blue screen and removes colour spill · BACKGROUND COLOUR · Pick from image · REFINE · Tolerance · Edge softness · Remove colour fringe · EXPORT · Replace with a colour · Export WebP

### Green Screen Remover

On open · Choose file

With a synthetic PNG · New image · Hold for original · Export PNG · METHOD · Removes background connected to the image border; keeps enclosed areas · Removes every pixel close to the background colour, including holes · Keys out green or blue screen and removes colour spill · BACKGROUND COLOUR · Pick from image · REFINE · Tolerance · Edge softness · EXPORT · Replace with a colour · Export WebP

### Meme Generator

On open · Choose file

With a synthetic PNG · New image · Export · STYLE · Meme · Caption bar · Text · TEXT · Top text · Bottom text · UPPERCASE · FONT · Typeface · Impact (meme) / Sans / Serif / Mono / Handwritten · Size · Text colour · Text colour hex value · Outline · Outline colour · Outline colour hex value · EXPORT · JPG · PNG

### Add Caption to Image

On open · Choose file

With a synthetic PNG · New image · Export · STYLE · Meme · Caption bar · Text · TEXT · Caption · Above · Below · Bar colour · Bar colour hex value · UPPERCASE · FONT · Typeface · Impact (meme) / Sans / Serif / Mono / Handwritten · Size · Text colour · Text colour hex value · EXPORT · JPG · PNG

### Add Text to Image

On open · Choose file

With a synthetic PNG · New image · Export · STYLE · Meme · Caption bar · Text · TEXT · Position tl · Position tc · Position tr · Position ml · Position mc · Position mr · Position bl · Position bc · Position br · UPPERCASE · FONT · Typeface · Impact (meme) / Sans / Serif / Mono / Handwritten · Size · Text colour · Text colour hex value · Outline · Outline colour · Outline colour hex value · EXPORT · JPG · PNG

### Image to ASCII Art

On open · Choose file

With a synthetic PNG · New image · Export PNG · CHARACTERS · Width · Character set · Standard: .:-=+*#%@ / Detailed: .'`^",:;Il!i / Blocks: ░▒▓█ / Binary: 01 / Dots:… · Light text on dark background · Colour (HTML and PNG) · EXPORT · Text file · HTML

### Sprite Sheet Generator

On open · Choose files

With a synthetic PNG · Clear · Download ZIP · CSS · JSON · LAYOUT · Uniform grid · Packed rows · Columns (0 = auto) · Padding · Class prefix · SPRITES (1) · Remove example · Add images

### Placeholder Image Generator

On open · Download · SIZE · Preset · Custom / Open Graph 1200×630 / Full HD 1920×1080 / Square 1080×1080 / Story 1080… · Width · Height · LOOK · Text · 1200 × 630 · Background · Background hex value · Text hex value · None · Cross · Grid · FORMAT · PNG · JPG · WebP · SVG

### Image to Base64

On open · Text · File · FILE → BASE64 · Choose file · BASE64 → FILE · BASE64 OR DATA URL · Clear · Base64 to decode into a file · Download decoded file

With a synthetic PNG · EXAMPLE.PNG · Download as text · Base64 · Data URL · Base64URL · Base64 output

### Batch Image Processor

On open · Choose files

With a synthetic SVG · Add · Process 1 image · Remove example.svg · OUTPUT FORMAT · Same · PNG · JPEG · WebP · AVIF · Quality · Background for transparent pixels (JPEG) · Background · Background hex value · RESIZE · None · Max size · Percent · Exact · Longest side (px) · FILE NAMES · Suffix · -resized

### Images to PDF

On open · Choose files

With a synthetic PNG · Add images · Create PDF · Move up · Move down · Remove · PAGE SETUP · Page size · A4 · Letter · Legal · A5 · Fit image · Orientation · Auto · Portrait · Landscape · Image placement · Fit inside · Fill page · Margin · Image quality

### PDF to Images

On open · Choose file

With a synthetic PDF · Close · Convert 2 pages · Format · PNG (lossless) · JPEG (smaller) · WebP · Resolution · 72 DPI · 150 DPI · 200 DPI · 300 DPI · Pages · All (1-2)

### Extract PDF Images

On open · Choose file

With a synthetic PDF · Close · Download all as ZIP · Cancel

### SVG to PNG

On open · Choose file · Paste SVG markup

With a synthetic SVG · Close · Export SVG · Preview · Code · Transparent · Light · Dark · INSPECT · OPTIMIZE · Remove comments · Remove <metadata> · Remove <title>/<desc> · Remove editor data (Inkscape, Figma…) · Remove empty groups · Collapse whitespace · Remove width/height (keep viewBox) · Number precision · Off · 1 · 2 · 3 · 5 · EXPORT PNG · Scale · 1× · 2× · 3× · 4× · 8× · Custom width (px) · Download PNG

### Color Blindness Simulator

On open · Palette (hex colors) · Choose file

With a synthetic PNG · Remove image · PNG

### Background Generator

On open · JPG · PNG · STYLE · Type · Solid / Linear gradient / Radial gradient / Mesh gradient / Noise / grain / Dots… · Shuffle · COLORS · Palette 1 · Palette 2 · Palette 3 · Palette 4 · Palette 5 · Palette 6 · Background · Background hex value · Remove color 1 · Color 2 · Color 2 hex value · Remove color 2 · Color 3 · Color 3 hex value · Remove color 3 · Color 4 · Color 4 hex value · Remove color 4 · Add color · SIZE · Size preset · Width · Height

### Mesh Gradient Generator

On open · JPG · PNG · STYLE · Type · Solid / Linear gradient / Radial gradient / Mesh gradient / Noise / grain / Dots… · Shuffle · COLORS · Palette 1 · Palette 2 · Palette 3 · Palette 4 · Palette 5 · Palette 6 · Background · Background hex value · Remove color 1 · Color 2 · Color 2 hex value · Remove color 2 · Color 3 · Color 3 hex value · Remove color 3 · Color 4 · Color 4 hex value · Remove color 4 · Add color · SIZE · Size preset · Width · Height

### Pattern Generator

On open · JPG · PNG · STYLE · Type · Solid / Linear gradient / Radial gradient / Mesh gradient / Noise / grain / Dots… · Scale · Weight · COLORS · Palette 1 · Palette 2 · Palette 3 · Palette 4 · Palette 5 · Palette 6 · Background · Background hex value · Remove color 1 · Color 2 · Color 2 hex value · Remove color 2 · Color 3 · Color 3 hex value · Remove color 3 · Color 4 · Color 4 hex value · Remove color 4 · Add color · SIZE · Size preset · Width · Height

### Noise Texture Generator

On open · JPG · PNG · STYLE · Type · Solid / Linear gradient / Radial gradient / Mesh gradient / Noise / grain / Dots… · Weight · Shuffle · COLORS · Palette 1 · Palette 2 · Palette 3 · Palette 4 · Palette 5 · Palette 6 · Background · Background hex value · Remove color 1 · Color 2 · Color 2 hex value · Remove color 2 · Color 3 · Color 3 hex value · Remove color 3 · Color 4 · Color 4 hex value · Remove color 4 · Add color · SIZE · Size preset · Width · Height

### CSS Pattern Generator

On open · JPG · PNG · STYLE · Type · Solid / Linear gradient / Radial gradient / Mesh gradient / Noise / grain / Dots… · Scale · Weight · Angle · COLORS · Palette 1 · Palette 2 · Palette 3 · Palette 4 · Palette 5 · Palette 6 · Background · Background hex value · Remove color 1 · Color 2 · Color 2 hex value · Remove color 2 · Color 3 · Color 3 hex value · Remove color 3 · Color 4 · Color 4 hex value · Remove color 4 · Add color · SIZE · Size preset · Width · Height

### GIF Frame Extractor

On open · Choose file

With a synthetic GIF · Close · Download 1 frames · Download this frame

### Webcam Photo

On open · Take photo · Screen · Webcam · Voice · Photo · Mirror preview · Start camera
