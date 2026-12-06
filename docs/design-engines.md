# Browser-local design editors

The design routes use their original Jellykit route IDs and independently authored controls. The comparison used the published tool pages, captured empty-state controls, and the captured loaded SVG controls. [Design catalog](https://jellykit.site/design/) · [Shadow generator](https://jellykit.site/tools/css-shadow/) · [Type scale](https://jellykit.site/tools/type-scale/) · [SVG tools](https://jellykit.site/tools/svg-tools/)

| Workflow | Implementation |
| --- | --- |
| Shadows and corners | Editable ordered layers, offsets, blur, spread, color, opacity and inset. Presets replace the current layers. The specimen updates when box or surface color changes. The same workspace provides linked or independent corner radii and pixel or rem CSS output. |
| Color and contrast | CSS color input, native picker, HSL and alpha controls, per-format copy, tints and shades, harmony palettes and lightness scales. The contrast checker composites translucent input over the preview background, reports WCAG ratios, and searches for a lightness adjustment that meets AA or AAA. Screen sampling appears where the browser supports EyeDropper. [WCAG contrast reference](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) |
| Typography and spacing | Named ratios, sizes above and below base, optional fluid clamps, installed-font specimens, and linear, geometric and Tailwind-style spacing tokens. The font pairing editor compares local families and exports a PNG or CSS font variables. |
| Styling generators | Live gradient, shadow, glass, soft-surface, hard-shadow, button, blob and noise specimens. Styling controls produce copyable CSS. Gradient export also renders a local PNG at requested dimensions. |
| SVG workspace | Preview and source tabs, background modes, input through markup or local file, element/dimension inspection, configurable metadata and markup cleanup, optional numeric rounding and scaled PNG export. SVG previews use image URLs from sanitized local files. The sanitizer removes active markup, nonlocal resource references and risky inline styles while retaining ordinary local gradients. [SVGO plugins](https://svgo.dev/docs/plugins/) |
| Font inspection | Inspect TTF, OTF, WOFF, WOFF2 or font collections when the parser supports their encodings. Reports include family names, units, glyph coverage, OpenType features and variable-font axes. The browser renders supported faces in a specimen and glyph grid. Files are loaded into local FontFace instances and released when the editor closes. [fontkit](https://github.com/foliojs/fontkit) |

The SVG workspace strips input stylesheets rather than fetching them. External SVG appearances and animations are outside the local preview scope. Font paths and font names supplied by the user are resolved only on the current device. When a font collection can be parsed but is unavailable to the browser renderer, the metadata report remains usable.

## Verification

Run npm run build and node scripts/smoke-design.mjs to exercise the live editors against the production app. The fixtures check browser-computed shadows and gradients, generated CSS, alpha-aware contrast, SVG cleanup and PNG dimensions, and OpenType font metadata and specimen export. The browser fixture reports any attempted outbound request.
