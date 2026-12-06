# Design feature inventory

The table links to each original tool. The control sample records visible labels from a clean browser session before supplying a file. Additional states can appear after import. “Registered” identifies a callable implementation in this build. Fixture labels identify routes exercised by the broad result audits. For other focused checks and remaining control-level evidence, see the [verification ledger](../verification.md).

| Source feature | Source evidence and visible controls | Local implementation and acceptance |
| --- | --- | --- |
| [Color Extractor](https://jellykit.site/tools/color-extractor/) | Choose file | **Passed Image output fixture.** Find dominant colors and export a CSS palette. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Palette from Image](https://jellykit.site/tools/image-palette/) | Choose file | **Passed Image output fixture.** Find dominant colors and export a CSS palette. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Favicon Generator](https://jellykit.site/tools/favicon-generator/) | Choose file · Make one from a letter or emoji instead | **Passed Image output fixture.** Generate multiple standard icon sizes with preserved proportions. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Letter / Emoji Favicon](https://jellykit.site/tools/text-favicon/) | Start over · Download ZIP · Copy · Manifest · SOURCE · Image | **Passed Image output fixture.** Generate multiple standard icon sizes with preserved proportions. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Sprite Sheet Generator](https://jellykit.site/tools/sprite-sheet-generator/) | Choose files | **Passed Image output fixture.** Join sprites and export coordinates as JSON and CSS. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Placeholder Image Generator](https://jellykit.site/tools/placeholder-image/) | Download · SIZE · Preset · Custom / Open Graph 1200×630 · Width · Height | **Passed Data, code and text fixture.** Create an image at a chosen size with a colored background and label. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [SVG to PNG](https://jellykit.site/tools/svg-to-png/) | Choose file · Paste SVG markup | **Passed Reopened file fixture.** Rasterize local SVG at a preset scale or custom width. Expose editable values and a real visual specimen. Copy the CSS or export the asset. Round-trip the output and compare its computed appearance or color values. |
| [Color Blindness Simulator](https://jellykit.site/tools/color-blindness-simulator/) | Palette (hex colors) · Choose file | **Passed Image output fixture.** Compare simulated versions of color swatches. Expose editable values and a real visual specimen. Copy the CSS or export the asset. Round-trip the output and compare its computed appearance or color values. |
| [Background Generator](https://jellykit.site/tools/background-generator/) | JPG · PNG · STYLE · Type · Solid / Linear gradient · Shuffle | **Passed Image output fixture.** Build a multi-color gradient or repeating wallpaper. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Mesh Gradient Generator](https://jellykit.site/tools/mesh-gradient-generator/) | JPG · PNG · STYLE · Type · Solid / Linear gradient · Shuffle | **Passed Image output fixture.** Blend four colors into a full-resolution mesh gradient. Expose editable values and a real visual specimen. Copy the CSS or export the asset. Round-trip the output and compare its computed appearance or color values. |
| [Pattern Generator](https://jellykit.site/tools/pattern-generator/) | Copy CSS · JPG · PNG · STYLE · Type · Solid / Linear gradient | **Passed Image output fixture.** Render a repeating colored pattern as PNG. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [Noise Texture Generator](https://jellykit.site/tools/noise-texture-generator/) | JPG · PNG · STYLE · Type · Solid / Linear gradient · Weight | **Passed Image output fixture.** Create a randomized grayscale texture with adjustable intensity. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [CSS Pattern Generator](https://jellykit.site/tools/css-pattern-generator/) | Copy CSS · JPG · PNG · STYLE · Type · Solid / Linear gradient | **Passed Image output fixture.** Create a repeating background using browser-native CSS gradients. Expose editable values and a real visual specimen. Copy the CSS or export the asset. Round-trip the output and compare its computed appearance or color values. |
| [CSS Formatter](https://jellykit.site/tools/css-formatter/) | HTML · CSS · Beautify · Minify · 2 · 4 | **Passed Data, code and text fixture.** Apply consistent indentation to CSS source. Expose editable values and a real visual specimen. Copy the CSS or export the asset. Round-trip the output and compare its computed appearance or color values. |
| [CSS Playground](https://jellykit.site/tools/css-playground/) | Auto-run · Reset · Run · HTML · CSS · JavaScript | **Passed Data, code and text fixture.** Preview CSS against editable HTML in a private browser preview. Isolate rendered content and prohibit loading external assets. Compare the exported artifact and visible result with a local fixture and monitor requests. |
| [Code to Image](https://jellykit.site/tools/code-to-image/) | Copy image · Export PNG · Code · CODE · Language · Auto-detect (JavaScript) / JavaScript | **Passed Data, code and text fixture.** Render code as a syntax-colored PNG with a customizable frame. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Color Picker](https://jellykit.site/tools/color-tools/) | Random · Convert · Harmonies · Scale · Palette generator · Pick color | **Passed File-free, Design editors fixture.** Convert a CSS color to HEX, RGB, HSL, HSV and OKLCH. Expose editable values and a real visual specimen. Copy the CSS or export the asset. Round-trip the output and compare its computed appearance or color values. |
| [Contrast Checker](https://jellykit.site/tools/contrast-checker/) | Swap · Text color · Text color hex value · Background color · Background color hex value · CLOSEST ACCESSIBLE TEXT COLORS | **Passed File-free, Production workflows, Design editors fixture.** Measure contrast and find nearby AA or AAA text colors. Expose editable values and a real visual specimen. Copy the CSS or export the asset. Round-trip the output and compare its computed appearance or color values. |
| [CSS clamp() Generator](https://jellykit.site/tools/clamp-generator/) | Min size · Max size · From viewport · To viewport · Root font size · Preview viewport | **Passed File-free fixture.** Interpolate fluid font size between two viewport widths. Expose editable values and a real visual specimen. Copy the CSS or export the asset. Round-trip the output and compare its computed appearance or color values. |
| [px ⇄ rem / em Converter](https://jellykit.site/tools/px-to-rem/) | Convert · px → rem / em · Value · Root / parent font size | **Passed File-free fixture.** Convert pixels and relative CSS units. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [Viewport Unit Calculator](https://jellykit.site/tools/viewport-calculator/) | Value · Unit · vw / vh · Viewport width · Viewport height | **Passed File-free fixture.** Convert a viewport-relative length into pixels or back to viewport units. Expose units and assumptions, handle zero and invalid domains explicitly, and compare a worked example to an independent formula or inverse operation. |
| [8px Grid Calculator](https://jellykit.site/tools/grid-calculator/) | Value · Grid base | **Passed File-free fixture.** Snap a dimension to the nearest spacing increment. Expose units and assumptions, handle zero and invalid domains explicitly, and compare a worked example to an independent formula or inverse operation. |
| [Golden Ratio Calculator](https://jellykit.site/tools/golden-ratio/) | Size | **Passed File-free fixture.** Divide a length into major and minor golden sections. Expose units and assumptions, handle zero and invalid domains explicitly, and compare a worked example to an independent formula or inverse operation. |
| [Lorem Ipsum](https://jellykit.site/tools/lorem-ipsum/) | Generate · Paragraphs · Sentences · Words · How many · Start with “Lorem ipsum…” | **Passed File-free fixture.** Generate placeholder words, sentences or paragraphs. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [Gradient Generator](https://jellykit.site/tools/gradient-generator/) | Randomize · Copy CSS · PNG · CSS · TYPE · Linear | **Passed File-free, Design editors fixture.** Generate linear, radial or conic CSS gradients and PNGs. Expose editable values and a real visual specimen. Copy the CSS or export the asset. Round-trip the output and compare its computed appearance or color values. |
| [SVG Viewer](https://jellykit.site/tools/svg-tools/) | Choose file · Paste SVG markup | **Passed File-free fixture.** Preview SVG, inspect its structure, and export SVG or a high-resolution PNG. Expose editable values and a real visual specimen. Copy the CSS or export the asset. Round-trip the output and compare its computed appearance or color values. |
| [Palette Generator](https://jellykit.site/tools/palette-generator/) | Random · Convert · Harmonies · Scale · Palette generator · Complementary | **Passed File-free fixture.** Build a color harmony or lightness scale in OKLCH. Expose editable values and a real visual specimen. Copy the CSS or export the asset. Round-trip the output and compare its computed appearance or color values. |
| [Shadow Generator](https://jellykit.site/tools/css-shadow/) | Copy CSS · SHADOW LAYERS · Add layer · Layer 1 · Layer 2 · Double-click to reset | **Passed File-free, Design editors fixture.** Compose multiple box shadows, corner radii and presets. Expose editable values and a real visual specimen. Copy the CSS or export the asset. Round-trip the output and compare its computed appearance or color values. |
| [Border Radius](https://jellykit.site/tools/border-radius/) | Copy CSS · SHADOW LAYERS · Add layer · Layer 1 · Layer 2 · Double-click to reset | **Passed File-free, Design editors fixture.** Edit linked or independent corner radii and optional shadow layers. Expose editable values and a real visual specimen. Copy the CSS or export the asset. Round-trip the output and compare its computed appearance or color values. |
| [Type Scale](https://jellykit.site/tools/type-scale/) | Copy CSS · SCALE · Base size (px) · Ratio · 1.067: Minor second / 1.125: Major second · Steps above base | **Passed File-free, Design editors fixture.** Generate fixed or fluid type scales with local font specimens. Expose editable values and a real visual specimen. Copy the CSS or export the asset. Round-trip the output and compare its computed appearance or color values. |
| [Font Pairing](https://jellykit.site/tools/font-pairing/) | No additional labeled controls in the initial state. | **Passed Additional editors fixture.** Compare installed font pairings and export a specimen image. Expose editable values and a real visual specimen. Copy the CSS or export the asset. Round-trip the output and compare its computed appearance or color values. |
| [Font Preview](https://jellykit.site/tools/font-inspector/) | Choose files | **Passed Design editors fixture.** Inspect font metadata, glyph coverage, variation axes, and render a specimen. Expose editable values and a real visual specimen. Copy the CSS or export the asset. Round-trip the output and compare its computed appearance or color values. |
| [SVG Optimizer](https://jellykit.site/tools/svg-optimizer/) | Choose file · Paste SVG markup | **Passed File-free, Design editors fixture.** Sanitize SVG and remove optional metadata, whitespace and excessive numeric precision. Expose editable values and a real visual specimen. Copy the CSS or export the asset. Round-trip the output and compare its computed appearance or color values. |
| [SVG Inspector](https://jellykit.site/tools/svg-inspector/) | Choose file · Paste SVG markup | **Passed Additional editors fixture.** Inspect SVG dimensions, element counts and active or external references. Expose editable values and a real visual specimen. Copy the CSS or export the asset. Round-trip the output and compare its computed appearance or color values. |
| [Spacing Calculator](https://jellykit.site/tools/spacing-calculator/) | Root font size · Pixels · Rem · Scale · Linear · Geometric | **Passed File-free, Design editors fixture.** Export linear, geometric or Tailwind-style spacing scales. Expose editable values and a real visual specimen. Copy the CSS or export the asset. Round-trip the output and compare its computed appearance or color values. |
| [Text Shadow Generator](https://jellykit.site/tools/text-shadow-generator/) | Reset · Copy CSS · TEXT SHADOW GENERATOR · Preview text · Offset X · Offset Y | **Passed File-free fixture.** Stack text shadows for a 3D effect with live color and typography settings. Expose editable values and a real visual specimen. Copy the CSS or export the asset. Round-trip the output and compare its computed appearance or color values. |
| [Glassmorphism Generator](https://jellykit.site/tools/glassmorphism-generator/) | Reset · Copy CSS · GLASSMORPHISM GENERATOR · Blur · Tint · Tint hex value | **Passed File-free fixture.** Generate translucent glass with blur, saturation, a border and radius. Expose editable values and a real visual specimen. Copy the CSS or export the asset. Round-trip the output and compare its computed appearance or color values. |
| [Neumorphism Generator](https://jellykit.site/tools/neumorphism-generator/) | Reset · Copy CSS · NEUMORPHISM GENERATOR · Surface color · Surface color hex value · Shape | **Passed File-free fixture.** Generate flat, concave, convex and pressed surfaces. Expose editable values and a real visual specimen. Copy the CSS or export the asset. Round-trip the output and compare its computed appearance or color values. |
| [Neo-Brutalism Generator](https://jellykit.site/tools/neo-brutalism-generator/) | Reset · Copy CSS · NEO-BRUTALISM GENERATOR · Background · Background hex value · Border & shadow | **Passed File-free fixture.** Generate hard shadows and optional tactile hover/press CSS. Expose editable values and a real visual specimen. Copy the CSS or export the asset. Round-trip the output and compare its computed appearance or color values. |
| [CSS Button Generator](https://jellykit.site/tools/css-button-generator/) | Reset · Copy CSS · Get started · CSS BUTTON GENERATOR · Label · Background | **Passed File-free fixture.** Build a CSS button with style, typography, spacing and focus behavior. Expose editable values and a real visual specimen. Copy the CSS or export the asset. Round-trip the output and compare its computed appearance or color values. |
| [CSS Blob Generator](https://jellykit.site/tools/css-blob-generator/) | Reset · Copy CSS · CSS BLOB GENERATOR · Shape · Randomness · Fill | **Passed File-free fixture.** Generate an organic CSS shape with adjustable asymmetry. Expose editable values and a real visual specimen. Copy the CSS or export the asset. Round-trip the output and compare its computed appearance or color values. |
| [CSS Noise Generator](https://jellykit.site/tools/css-noise-generator/) | Reset · Copy CSS · CSS NOISE GENERATOR · Base color · Base color hex value · Grain size | **Passed File-free fixture.** Export a repeatable SVG noise texture as CSS. Decode or synthesize PCM, process each channel and export with a truthful sample rate. Compare tone frequency, waveform, peak and sample count against a known fixture. |
| [Responsive Font Calculator](https://jellykit.site/tools/responsive-font-calculator/) | Min size · Max size · From viewport · To viewport · Root font size · Preview viewport | **Passed File-free fixture.** Interpolate fluid font size between two viewport widths. Expose editable values and a real visual specimen. Copy the CSS or export the asset. Round-trip the output and compare its computed appearance or color values. |
| [Aspect Ratio Calculator](https://jellykit.site/tools/aspect-ratio/) | RATIO · Ratio width · Ratio height · Swap orientation · HD video, screens · Classic displays | **Passed File-free fixture.** Reduce pixel dimensions and scale to a new width. Expose units and assumptions, handle zero and invalid domains explicitly, and compare a worked example to an independent formula or inverse operation. |
| [DPI & Print Size](https://jellykit.site/tools/dpi-calculator/) | Print size · Screen resolution · Width · Height · Print resolution | **Passed File-free fixture.** Convert between print size, resolution and pixels. Expose units and assumptions, handle zero and invalid domains explicitly, and compare a worked example to an independent formula or inverse operation. |

## Observed controls by tool

These are functional labels grouped from the reference interface. Repeated navigation, copy buttons, sample values and article headings are omitted. The second sample appears only where the fixture exposed a different state. A label records an affordance, and output correctness still requires a test.

### Color Extractor

On open · Choose file

With a synthetic PNG · Close · Colors · HEX · RGB · HSL · 50% #bce5a0 · 50% #663355

### Palette from Image

On open · Choose file

With a synthetic PNG · Close · Colors · HEX · RGB · HSL · 50% #bce5a0 · 50% #663355

### Favicon Generator

On open · Choose file · Make one from a letter or emoji instead

With a synthetic SVG · Start over · Download ZIP · Manifest · SOURCE · Image · Letter / emoji · Choose another image · SHAPE · Square · Rounded · Circle · Padding · Fill background · WEB APP MANIFEST · Site name

### Letter / Emoji Favicon

On open · Start over · Download ZIP · Manifest · SOURCE · Image · Letter / emoji · Text · A or 🚀 · Text colour · Text colour hex value · Weight · SHAPE · Square · Rounded · Circle · Padding · Background · Background hex value · WEB APP MANIFEST · Site name

### Sprite Sheet Generator

On open · Choose files

With a synthetic PNG · Clear · Download ZIP · CSS · JSON · LAYOUT · Uniform grid · Packed rows · Columns (0 = auto) · Padding · Class prefix · SPRITES (1) · Remove example · Add images

### Placeholder Image Generator

On open · Download · SIZE · Preset · Custom / Open Graph 1200×630 / Full HD 1920×1080 / Square 1080×1080 / Story 1080… · Width · Height · LOOK · Text · 1200 × 630 · Background · Background hex value · Text hex value · None · Cross · Grid · FORMAT · PNG · JPG · WebP · SVG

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

### CSS Formatter

On open · HTML · CSS · Beautify · Minify · 2 · 4 · Tab · Open file · Clear · FORMATTED · Download · Formatted

### CSS Playground

On open · Auto-run · Reset · Run · HTML · CSS · JavaScript · CSS code · Clear

### Code to Image

On open · Export PNG · Code · CODE · Language · Auto-detect (JavaScript) / JavaScript / TypeScript / Python / CSS / HTML / JSON … · Window title · Window controls · Line numbers · STYLE · Theme · Ink / Paper / Midnight / Solar · Sunset · Acid · Ocean · Violet · Mono · Yellow · None · Font size · Padding · Export scale

### Color Picker

On open · Random · Convert · Harmonies · Scale · Palette generator · Pick color · Color value · Pick a color from the screen · Hue · Saturation · Lightness · Alpha · TINTS · SHADES

### Contrast Checker

On open · Swap · Text color · Text color hex value · Background color · Background color hex value · CLOSEST ACCESSIBLE TEXT COLORS · #335aff meets AA · #002ded meets AAA

### CSS clamp() Generator

On open · Min size · Max size · From viewport · To viewport · Root font size · Preview viewport

### px ⇄ rem / em Converter

On open · Convert · px → rem / em / rem / em → px · Value · Root / parent font size

### Viewport Unit Calculator

On open · Value · Unit · vw / vh / vmin / vmax / px · Viewport width · Viewport height

### 8px Grid Calculator

On open · Value · Grid base

### Golden Ratio Calculator

On open · Size

### Lorem Ipsum

On open · Generate · Paragraphs · Sentences · Words · How many · Start with “Lorem ipsum…” · Wrap in <p> tags · Shuffle

### Gradient Generator

On open · Randomize · PNG · CSS · TYPE · Linear · Radial · Conic · Double-click to reset · STOPS · Add stop · Stop at 0% · Stop at 55% · Stop at 100% · Stop color · Stop color hex value · Position · Remove stop · PRESETS · Dusk · Ocean · Ember · Mint · Slate · Aurora · EXPORT IMAGE · Width · Height

### SVG Viewer

On open · Choose file · Paste SVG markup

With a synthetic SVG · Close · Export SVG · Preview · Code · Transparent · Light · Dark · INSPECT · OPTIMIZE · Remove comments · Remove <metadata> · Remove <title>/<desc> · Remove editor data (Inkscape, Figma…) · Remove empty groups · Collapse whitespace · Remove width/height (keep viewBox) · Number precision · Off · 1 · 2 · 3 · 5 · EXPORT PNG · Scale · 1× · 2× · 3× · 4× · 8× · Custom width (px) · Download PNG

### Palette Generator

On open · Random · Convert · Harmonies · Scale · Palette generator · Complementary · Analogous · Triadic · Split · Tetradic · Mono · Use

### Shadow Generator

On open · SHADOW LAYERS · Add layer · Layer 1 · Layer 2 · Double-click to reset · Color · Shadow color · Shadow color hex value · Inset · Delete layer · BORDER RADIUS · Edit corners separately · PREVIEW & OUTPUT · Surface · Surface color · Surface color hex value · Box · Box color · Box color hex value · Units · px · rem · PRESETS · Subtle · Medium · Large · Floating · Inner · Ring

### Border Radius

On open · SHADOW LAYERS · Add layer · Layer 1 · Layer 2 · Double-click to reset · Color · Shadow color · Shadow color hex value · Inset · Delete layer · BORDER RADIUS · Link corners · Top left · Top right · Bottom right · Bottom left · PREVIEW & OUTPUT · Surface · Surface color · Surface color hex value · Box · Box color · Box color hex value · Units · px · rem · PRESETS · Subtle · Medium · Large · Floating · Inner · Ring

### Type Scale

On open · SCALE · Base size (px) · Ratio · 1.067: Minor second / 1.125: Major second / 1.2: Minor third / 1.25: Major third… · Steps above base · Fluid sizes (clamp) · PREVIEW · Font · System sans / System serif / System mono / Rounded · Installed font name (optional) · e.g. Inter · Sample text

### Font Pairing

This first view exposed no additional labeled operation controls.

### Font Preview

On open · Choose files

With a synthetic TXT · Dismiss

### SVG Optimizer

On open · Choose file · Paste SVG markup

With a synthetic SVG · Close · Export SVG · Preview · Code · ORIGINAL · Open file · Clear · Original SVG · OPTIMIZED & SANITIZED · Optimized SVG · INSPECT · OPTIMIZE · Remove comments · Remove <metadata> · Remove <title>/<desc> · Remove editor data (Inkscape, Figma…) · Remove empty groups · Collapse whitespace · Remove width/height (keep viewBox) · Number precision · Off · 1 · 2 · 3 · 5 · EXPORT PNG · Scale · 1× · 2× · 3× · 4× · 8× · Custom width (px) · Download PNG

### SVG Inspector

On open · Choose file · Paste SVG markup

With a synthetic SVG · Close · Export SVG · Preview · Code · Transparent · Light · Dark · INSPECT · OPTIMIZE · Remove comments · Remove <metadata> · Remove <title>/<desc> · Remove editor data (Inkscape, Figma…) · Remove empty groups · Collapse whitespace · Remove width/height (keep viewBox) · Number precision · Off · 1 · 2 · 3 · 5 · EXPORT PNG · Scale · 1× · 2× · 3× · 4× · 8× · Custom width (px) · Download PNG

### Spacing Calculator

On open · Root font size · Pixels · Rem · Scale · Linear · Geometric · Tailwind · Base unit · Steps · Token prefix

### Text Shadow Generator

On open · Reset · TEXT SHADOW GENERATOR · Preview text · Offset X · Offset Y · Blur · Shadow color · Shadow color hex value · Shadow opacity · Text color · Text color hex value · Font size · Layers (3D)

### Glassmorphism Generator

On open · Reset · GLASSMORPHISM GENERATOR · Blur · Tint · Tint hex value · Transparency · Saturation · Border opacity · Radius

### Neumorphism Generator

On open · Reset · NEUMORPHISM GENERATOR · Surface color · Surface color hex value · Shape · Flat / Concave / Convex / Pressed · Distance · Blur · Intensity · Radius

### Neo-Brutalism Generator

On open · Reset · NEO-BRUTALISM GENERATOR · Background · Background hex value · Border & shadow · Border & shadow hex value · Border width · Shadow offset · Radius · Tactile hover/press

### CSS Button Generator

On open · Reset · Get started · CSS BUTTON GENERATOR · Label · Background · Background hex value · Text · Text hex value · Padding X · Padding Y · Radius · Font size · Weight · 400 / 500 / 600 / 700 / 800 / 900 · Style · Solid / Outline / Neo-brutal / Soft shadow

### CSS Blob Generator

On open · Reset · CSS BLOB GENERATOR · Shape · Randomness · Fill · Fill hex value · Ink outline

### CSS Noise Generator

On open · Reset · CSS NOISE GENERATOR · Base color · Base color hex value · Grain size · Detail · Strength

### Responsive Font Calculator

On open · Min size · Max size · From viewport · To viewport · Root font size · Preview viewport

### Aspect Ratio Calculator

On open · RATIO · Ratio width · Ratio height · Swap orientation · HD video, screens · Classic displays · Square posts · 35mm photos · Ultrawide · Stories, Reels · Portrait posts · Laptops · DIMENSIONS · Width · Unlock ratio · Height · COMMON SIZES AT 16:9 · 320 × 180 · 640 × 360 · 854 × 480 · 1024 × 576 · 1280 × 720 · 1366 × 768 · 1600 × 900 · 1920 × 1080 · 2560 × 1440 · 3840 × 2160

### DPI & Print Size

On open · Print size · Screen resolution · Width · Height · Print resolution
