# Output verification by tool

546 of 546 distinct catalog routes passed at least one outcome fixture. Category memberships overlap. Each route counts once in the overall total.

The fixtures check specific inputs through registry operations, editor controls or saved artifacts. The separate navigation sweep checks links and headings. A passing row establishes only the behavior exercised by the linked suite.

| Category | Routes with outcome evidence | Catalog routes |
| --- | ---: | ---: |
| business | 32 | 32 |
| data | 38 | 38 |
| design | 45 | 45 |
| developer | 134 | 134 |
| files | 17 | 17 |
| images | 99 | 99 |
| media | 41 | 41 |
| pdf | 61 | 61 |
| security | 36 | 36 |
| social | 33 | 33 |
| text | 68 | 68 |
| utilities | 90 | 90 |

## Suites

| Suite | Distinct routes | Reported passed rows |
| --- | ---: | ---: |
| [File-free](../scripts/test-file-free-catalog.mjs) | 150 | 160 |
| [Reopened file](../scripts/test-file-loaded-catalog.mjs) | 60 | 64 |
| [Data, code and text](../scripts/test-data-output-catalog.mjs) | 145 | 145 |
| [Workflows](../scripts/test-workflows.mjs) | 74 | 74 |
| [Image output](../scripts/test-image-output-catalog.mjs) | 72 | 72 |
| [Media output](../scripts/test-media-output-catalog.mjs) | 41 | 41 |
| [Business PDFs](../scripts/test-business.mjs) | 9 | 9 |
| [Office and HTML](../scripts/test-office.mjs) | 3 | 3 |
| [Production workflows](../scripts/test-production.mjs) | 14 | 14 |
| [Design editors](../scripts/smoke-design.mjs) | 9 | 9 |
| [File studios](../scripts/smoke-files.mjs) | 12 | 12 |
| [Additional editors](../scripts/test-remaining-output-catalog.mjs) | 2 | 2 |
| [Interactive crop](../scripts/test-crop.mjs) | 3 | 3 |
| [Batch editor](../scripts/test-batch.mjs) | 7 | 7 |

## Routes

| Tool | ID | Passing suites |
| --- | --- | --- |
| Add Caption to Image | add-caption | Image output |
| Add / Subtract Days | add-days | File-free |
| Add Text to Image | add-text-to-image | Image output |
| Age Calculator | age-calculator | File-free |
| Amount in Words (Cheque Writer) | amount-in-words | Workflows |
| App Icon Generator | app-icon-generator | Image output |
| Area Converter | area-converter | File-free |
| Text ⇄ ASCII Codes | ascii-converter | Data, code and text |
| ASCII Table | ascii-table | Data, code and text |
| Aspect Ratio Calculator | aspect-ratio | File-free |
| Audio to WAV Converter | audio-converter | Reopened file, Media output |
| Audio Fade In / Out | audio-fade | Reopened file, Media output |
| Audio Inspector | audio-inspector | Reopened file, Media output |
| Audio Joiner | audio-joiner | Reopened file, Media output |
| Pitch Shifter | audio-pitch | Media output |
| Audio Spectrogram | audio-spectrogram | Media output |
| Change Audio Speed | audio-speed | Reopened file, Media output |
| Change Tempo (Keep Pitch) | audio-tempo | Media output |
| Audio Trimmer | audio-trimmer | Reopened file, Media output |
| Change Audio Volume | audio-volume | Reopened file, Media output |
| Waveform Viewer | audio-waveform | Reopened file, Media output |
| Average Calculator | average-calculator | File-free |
| AVIF to JPG | avif-to-jpg | Image output |
| AVIF to PNG | avif-to-png | Image output |
| Axios Code Generator | axios-generator | Data, code and text |
| Background Generator | background-generator | Image output |
| Barcode Generator | barcode-generator | File-free |
| Base32 Encode / Decode | base32-encoder | Data, code and text |
| Base64 Encoder | base64 | Data, code and text |
| Base64 Decoder | base64-decode | Data, code and text |
| Batch Compressor | batch-compress | Image output, Batch editor |
| Batch Converter | batch-convert | Image output, Batch editor |
| Batch Crop to Ratio | batch-crop | Image output, Batch editor |
| Batch Image Processor | batch-images | Image output, Batch editor |
| Batch Rename | batch-rename | Workflows |
| Batch Resize | batch-resize | Reopened file, Batch editor |
| Batch Rotate | batch-rotate | Image output, Batch editor |
| Simple Bill Generator | bill-generator | Business PDFs, Production workflows |
| Text ⇄ Binary | binary-converter | Data, code and text |
| Binaural Beats | binaural-beats | Media output |
| Blur Image | blur-image | Image output |
| BMI Calculator | bmi-calculator | Workflows |
| BMP to PNG | bmp-to-png | Image output |
| Bold Text Generator | bold-text-generator | Data, code and text |
| Border Radius | border-radius | File-free, Design editors |
| Break-even Calculator | break-even-calculator | File-free |
| Browser Info | browser-info | Data, code and text |
| Browser Mockup | browser-mockup | Image output |
| Bubble Text | bubble-text | Data, code and text |
| Bytes Converter | bytes-converter | File-free |
| CAGR Calculator | cagr-calculator | File-free |
| Calorie Calculator (TDEE) | calorie-calculator | Workflows |
| camelCase | camel-case | File-free |
| Caption Formatter | caption-formatter | Workflows |
| Case Converter | case-converter | File-free |
| Character Counter | character-counter | File-free |
| chmod Calculator | chmod-calculator | Data, code and text |
| Subnet Splitter | cidr-splitter | Data, code and text |
| Circle Crop | circle-crop | Reopened file |
| CSS clamp() Generator | clamp-generator | File-free |
| Text ⇄ Unicode Code Points | code-point-converter | Data, code and text |
| Code to Image | code-to-image | Data, code and text |
| Color Blindness Simulator | color-blindness-simulator | Image output |
| Color Extractor | color-extractor | Image output |
| Color Picker | color-tools | File-free, Design editors |
| Colorize Image | colorize-image | Image output |
| Commission Calculator | commission-calculator | File-free |
| Compound Interest | compound-interest | File-free |
| CONSTANT_CASE | constant-case | File-free |
| Contact Sheet | contact-sheet | Image output |
| Contrast Checker | contrast-checker | File-free, Production workflows, Design editors |
| Conventional Commit Builder | conventional-commit | Data, code and text |
| Conversion Rate Calculator | conversion-rate | File-free |
| Countdown | countdown-timer | Workflows |
| CPC Calculator | cpc-calculator | File-free |
| CPM Calculator | cpm-calculator | File-free |
| Credit Note | credit-note | Business PDFs |
| Cron Expression Helper | cron-helper | Data, code and text |
| CSS Blob Generator | css-blob-generator | File-free |
| CSS Button Generator | css-button-generator | File-free |
| CSS Formatter | css-formatter | Data, code and text |
| CSS Minifier | css-minifier | Data, code and text |
| CSS Noise Generator | css-noise-generator | File-free |
| CSS Pattern Generator | css-pattern-generator | Image output |
| CSS Playground | css-playground | Data, code and text |
| Shadow Generator | css-shadow | File-free, Design editors |
| CSV Analyzer | csv-analyzer | Data, code and text |
| CSV Charts | csv-chart | Data, code and text |
| CSV Cleaner | csv-cleaner | Data, code and text |
| CSV Delimiter Converter | csv-delimiter-converter | File-free |
| Duplicate Row Finder | csv-duplicates | Data, code and text |
| CSV Formatter | csv-formatter | Data, code and text |
| Column Merger | csv-merge-columns | Data, code and text |
| Missing Value Analyzer | csv-missing | Data, code and text |
| Sort & Filter Data | csv-sort-filter | Data, code and text |
| Column Splitter | csv-split-column | Data, code and text |
| CSV Studio | csv-studio | Data, code and text |
| CSV to JSON | csv-to-json | Data, code and text |
| CSV to SQL INSERT | csv-to-sql | Data, code and text |
| CSV to TSV | csv-to-tsv | File-free |
| CSV Validator | csv-validator | Data, code and text |
| CTR Calculator | ctr-calculator | File-free |
| cURL Converter | curl-converter | Data, code and text |
| cURL Generator | curl-generator | Data, code and text |
| Cursive Text Generator | cursive-text-generator | Data, code and text |
| Date Difference | date-difference | File-free |
| Decrypt File | decrypt-file | Data, code and text |
| Decrypt Text | decrypt-text | Data, code and text |
| Dice Roller & Coin Flip | dice-roller | Workflows |
| Diff Checker | diff-checker | Data, code and text |
| Discount Calculator | discount-calculator | File-free |
| Word to PDF | docx-to-pdf | Office and HTML |
| dot.case | dot-case | File-free |
| DPI & Print Size | dpi-calculator | File-free |
| DTMF Tone Generator | dtmf-generator | Media output |
| Duotone Effect | duotone-generator | Image output |
| Duplicate File Finder | duplicate-files | Reopened file |
| Duplicate Word Finder | duplicate-word-finder | Data, code and text |
| Duration Calculator | duration-calculator | File-free |
| EAN-13 Barcode | ean-barcode | Workflows |
| Edge Detection | edge-detection | Image output |
| Electricity Cost Calculator | electricity-cost-calculator | File-free |
| Emboss Effect | emboss-image | Image output |
| EMI Calculator | emi-calculator | File-free |
| Encrypt File | encrypt-file | Data, code and text |
| Encrypt Text | encrypt-text | Data, code and text |
| EXIF Remover | exif-remover | Image output |
| EXIF Viewer | exif-viewer | Data, code and text |
| Expense Report | expense-report | Business PDFs |
| Exponent & Root Calculator | exponent-calculator | File-free |
| Extract Audio from Video | extract-audio | Media output |
| Extract Emails | extract-emails | File-free |
| Extract Hashtags | extract-hashtags | File-free |
| Extract Mentions | extract-mentions | File-free |
| Extract Numbers | extract-numbers | File-free |
| Extract Phone Numbers | extract-phone-numbers | File-free |
| Extract URLs | extract-urls | File-free |
| Factorial Calculator | factorial-calculator | File-free |
| Fancy Text Generator | fancy-text-generator | Data, code and text |
| Fancy Text to Plain Text | fancy-to-plain-text | File-free |
| Favicon Generator | favicon-generator | Image output |
| fetch() Code Generator | fetch-generator | Data, code and text |
| File Compare | file-compare | Reopened file |
| File Hash / Checksum | file-hash | Data, code and text |
| File Inspector | file-inspector | Data, code and text |
| File Size Analyzer | file-size-analyzer | Workflows |
| File Type Detector | file-type-detector | Reopened file |
| Film Grain | film-grain | Image output |
| Find & Replace | find-replace | File-free |
| Folder Overview | folder-inspector | Workflows |
| Font Preview | font-inspector | Design editors |
| Font Pairing | font-pairing | Additional editors |
| Fraction Calculator | fraction-calculator | File-free |
| Freelance Rate Calculator | freelance-rate-calculator | File-free |
| Frequency Sweep | frequency-sweep | Media output |
| Fuel Cost Calculator | fuel-cost-calculator | File-free |
| Gamma Correction | gamma-correction | Image output |
| GCD & LCM Calculator | gcd-lcm | File-free |
| GIF Frame Extractor | gif-frames | Image output, Media output |
| GIF Maker | gif-maker | Image output, Media output |
| Images to GIF | gif-maker-media | Media output |
| GIF to PNG | gif-to-png | Image output |
| Git Branch Name Generator | git-branch-name | Data, code and text |
| Git Command Reference | git-commands | Data, code and text |
| GitHub URL Parser | github-url-parser | Data, code and text |
| Gitignore Generator | gitignore-generator | Data, code and text |
| Glassmorphism Generator | glassmorphism-generator | File-free |
| Golden Ratio Calculator | golden-ratio | File-free |
| Gradient Generator | gradient-generator | File-free, Design editors |
| Grayscale Image | grayscale-image | Image output |
| Green Screen Remover | green-screen-remover | Image output |
| 8px Grid Calculator | grid-calculator | File-free |
| Halftone Generator | halftone-generator | Image output |
| Hash Generator | hash-generator | Data, code and text |
| Hashtag Formatter | hashtag-formatter | Workflows |
| Hex Decoder | hex-decoder | Data, code and text |
| Hex Encoder | hex-encoder | Data, code and text |
| Hex Viewer | hex-viewer | Reopened file, Data, code and text |
| HTML Decoder | html-decode | Data, code and text |
| HTML Encoder | html-entities | Data, code and text |
| HTML Formatter | html-formatter | Data, code and text |
| HTML Minifier | html-minifier | Data, code and text |
| HTML / CSS / JS Playground | html-playground | Data, code and text |
| HTML to Markdown | html-to-markdown | File-free |
| HTML to PDF | html-to-pdf | Workflows, Office and HTML |
| HTTP Client | http-client | Data, code and text |
| HTTP Headers Reference | http-headers-reference | Data, code and text |
| HTTP Status Codes | http-status | Data, code and text |
| HTTPie Command Generator | httpie-generator | Data, code and text |
| Hue Shift | hue-shift | Image output |
| Add Border & Frame | image-border | Image output |
| Color Blindness Check (Image) | image-color-blindness | Image output |
| Image Combiner | image-combine | Image output |
| Image Compare | image-compare | Reopened file |
| Image Compressor | image-compress | Image output, File studios |
| Image Converter | image-convert | Reopened file |
| Image Cropper | image-crop | Reopened file, Interactive crop |
| Image Dimensions | image-dimensions | Reopened file |
| Image Effects | image-effects | Image output |
| Image Filters | image-filters | Image output |
| Image Flipper | image-flip | Reopened file |
| Image Metadata | image-metadata | Reopened file, Data, code and text |
| Image Optimizer | image-optimizer | Image output |
| Palette from Image | image-palette | Image output |
| Pixelate | image-pixelate | Image output |
| Blur & Redact | image-redact | Reopened file, Image output |
| Image Resizer | image-resize | Reopened file, Production workflows |
| Image Rotator | image-rotate | Reopened file |
| Image Splitter | image-split | Reopened file |
| Image to ASCII Art | image-to-ascii | Data, code and text |
| Image to Base64 | image-to-base64 | Data, code and text |
| Image to ICO | image-to-ico | Image output |
| Rotate, Flip & Crop (Batch) | image-transform | Reopened file, Batch editor |
| Image Viewer | image-viewer | Reopened file |
| Image Watermark | image-watermark | Image output |
| Images to PDF | images-to-pdf | Reopened file |
| Inflation Calculator | inflation-calculator | File-free |
| Instagram Post (1080×1080) | instagram-post-image | Workflows |
| Instagram Story (1080×1920) | instagram-story-image | Workflows |
| Invert Colors | invert-image | Image output |
| Invoice Generator | invoice-generator | Production workflows |
| Timesheet to Invoice | invoice-hours | Business PDFs |
| IP Address Converter | ip-converter | Data, code and text |
| IP Range to CIDR | ip-range-to-cidr | Data, code and text |
| IPv6 Calculator | ipv6-calculator | Data, code and text |
| ISO 8601 Formatter | iso-8601-formatter | File-free |
| Italic Text Generator | italic-text-generator | Data, code and text |
| JavaScript Playground | javascript-playground | Data, code and text |
| JPG to PNG | jpg-to-png | Reopened file |
| JPG to WebP | jpg-to-webp | Image output |
| JSON Diff | json-diff | Data, code and text |
| JSON Escape | json-escape | File-free |
| JSON Flatten | json-flatten | File-free |
| JSON Formatter | json-formatter | File-free |
| JSON Minifier | json-minifier | File-free |
| JSONPath Tester | json-path | File-free |
| JSON Schema Generator | json-schema | Data, code and text |
| JSON Sort Keys | json-sort-keys | File-free |
| JSON Studio | json-studio | Data, code and text |
| JSON to CSV | json-to-csv | Data, code and text |
| JSON to SQL INSERT | json-to-sql | Data, code and text |
| JSON to TypeScript | json-to-typescript | File-free |
| JSON Unescape | json-unescape | File-free |
| JSON Unflatten | json-unflatten | File-free |
| JSON Validator | json-validator | File-free |
| JSON Viewer | json-viewer | Data, code and text |
| JWT Decoder | jwt-decoder | Data, code and text |
| JWT Generator / Signer | jwt-generator | Data, code and text |
| Token Inspector | jwt-inspect | Data, code and text |
| kebab-case | kebab-case | File-free |
| Key Pair Generator | key-pair-generator | Data, code and text |
| Keyboard Inspector | keyboard-tester | Data, code and text |
| Laptop Mockup | laptop-mockup | Image output |
| Length Converter | length-converter | File-free |
| Line Break Formatter | line-break-formatter | Workflows |
| Line Counter | line-counter | File-free |
| Line Numbers | line-numbers | Data, code and text |
| LinkedIn Banner (1584×396) | linkedin-banner-image | Workflows |
| LinkedIn Post (1200×627) | linkedin-post-image | Workflows |
| Loan Calculator | loan-calculator | File-free, Production workflows |
| Logarithm Calculator | logarithm-calculator | File-free |
| Lorem Ipsum | lorem-ipsum | File-free |
| lowercase | lowercase | File-free |
| macOS Window Frame | macos-window-frame | Image output |
| Markdown Diff | markdown-diff | Data, code and text |
| Markdown Editor | markdown-editor | Data, code and text |
| Markdown Formatter | markdown-formatter | File-free |
| Markdown Link Extractor | markdown-link-extractor | File-free |
| Markdown Preview | markdown-preview | Data, code and text |
| Markdown to HTML | markdown-to-html | File-free |
| Markdown to PDF | markdown-to-pdf | Workflows |
| Markdown TOC Generator | markdown-toc | File-free |
| Markup Calculator | markup-calculator | File-free |
| Meme Generator | meme-generator | Image output |
| Mesh Gradient Generator | mesh-gradient-generator | Image output |
| Metronome | metronome | Media output |
| MIME Type Lookup | mime-lookup | Data, code and text |
| Mock CSV Generator | mock-csv | Data, code and text |
| Mock Data Generator | mock-data-generator | Data, code and text |
| Mock JSON Generator | mock-json | Data, code and text |
| Modulo Calculator | modulo-calculator | File-free |
| Morse Code Translator | morse-code | Data, code and text |
| Mortgage Calculator | mortgage-calculator | File-free |
| Remove Audio from Video | mute-video | Media output |
| Nano ID Generator | nanoid-generator | Data, code and text |
| Neo-Brutalism Generator | neo-brutalism-generator | File-free |
| Neumorphism Generator | neumorphism-generator | File-free |
| White / Pink / Brown Noise | noise-generator | Media output |
| Noise Texture Generator | noise-texture-generator | Image output |
| Normalize Audio | normalize-audio | Reopened file, Media output |
| Number Base Converter | number-base-converter | Data, code and text |
| Number to Words | number-to-words | Workflows |
| Text ⇄ Octal | octal-converter | Data, code and text |
| Open Graph Image (1200×630) | og-image-maker | Workflows |
| Running Pace Calculator | pace-calculator | File-free |
| Packing Slip | packing-slip | Business PDFs |
| Palette Generator | palette-generator | File-free |
| Paragraph Counter | paragraph-counter | File-free |
| PascalCase | pascal-case | File-free |
| Passphrase Generator | passphrase-generator | Data, code and text |
| Password Generator | password-generator | Data, code and text |
| path/case | path-case | File-free |
| Pattern Generator | pattern-generator | Image output |
| Add Date to PDF | pdf-add-date | Workflows |
| PDF Annotator | pdf-annotate | Workflows, File studios |
| PDF Attachment Extractor | pdf-attachments | Workflows |
| Bates Numbering | pdf-bates | Workflows |
| PDF Booklet Maker | pdf-booklet | Workflows |
| Change PDF Password | pdf-change-password | Production workflows |
| PDF Color Space Inspector | pdf-color-space | Workflows |
| Compare PDFs | pdf-compare | Workflows |
| Compress PDF | pdf-compress | Workflows |
| Crop PDF | pdf-crop | Reopened file |
| Remove Pages by Range | pdf-delete-blank | Workflows |
| Delete Pages | pdf-delete-pages | Reopened file |
| Duplicate Pages | pdf-duplicate | Reopened file |
| PDF Editor | pdf-editor | Workflows, Production workflows, File studios |
| Extract Pages | pdf-extract | Reopened file |
| Extract Odd or Even Pages | pdf-extract-odd-even | Reopened file |
| Flatten PDF Form | pdf-flatten | Workflows |
| PDF Font Inspector | pdf-fonts | Workflows |
| PDF Header & Footer | pdf-header-footer | Workflows |
| Extract PDF Images | pdf-images | Workflows, File studios |
| PDF Metadata | pdf-inspector | Reopened file |
| Merge Front & Back Scans | pdf-interleave | Reopened file |
| Add Margins to PDF | pdf-margins | Reopened file |
| Merge PDF | pdf-merge | Reopened file |
| N-up PDF (Pages per Sheet) | pdf-n-up | Workflows |
| Page Organizer | pdf-organizer | Workflows |
| PDF Page Counter | pdf-page-counter | Reopened file |
| PDF Page Size & Orientation | pdf-page-dimensions | Reopened file |
| Add Page Numbers | pdf-page-numbers | Workflows |
| PDF Presentation Mode | pdf-presentation | Workflows |
| Protect PDF | pdf-protect | Production workflows |
| Redact PDF (secure) | pdf-redact | Workflows, File studios |
| Remove PDF Metadata | pdf-remove-metadata | Reopened file |
| Reorder Pages | pdf-reorder | Workflows |
| Resize PDF Pages | pdf-resize | Reopened file |
| Restrict PDF Permissions | pdf-restrict | Production workflows |
| Reverse Pages | pdf-reverse | Reopened file |
| Rotate Pages | pdf-rotate | Reopened file |
| PDF Screenshot | pdf-screenshot | Workflows |
| Sign PDF | pdf-sign | Workflows, File studios |
| PDF Size Analyzer | pdf-size-analyzer | Workflows |
| Split PDF | pdf-split | Reopened file |
| PDF Structure Inspector | pdf-structure | Reopened file |
| PDF Studio | pdf-studio | Workflows, File studios |
| PDF to HTML | pdf-to-html | Workflows |
| PDF to Images | pdf-to-images | Workflows, File studios |
| PDF to JPG | pdf-to-jpg | Workflows |
| PDF to PNG | pdf-to-png | Reopened file |
| PDF to Text | pdf-to-text | Reopened file |
| PDF to WebP | pdf-to-webp | Workflows |
| Unlock PDF | pdf-unlock | Production workflows |
| PDF Version Checker | pdf-version | Workflows |
| PDF Viewer | pdf-viewer | Reopened file |
| Add Watermark | pdf-watermark | Workflows |
| PDF Word Counter | pdf-word-counter | Reopened file |
| Percentage Calculator | percentage-calculator | File-free |
| Percentage Change | percentage-change | File-free |
| Percentile Calculator | percentile-calculator | Data, code and text |
| Phone Mockup | phone-mockup | Image output |
| Photo Editor | photo-editor | File studios, Interactive crop |
| Photo to Pencil Sketch | photo-to-sketch | Image output |
| PIN Generator | pin-generator | Data, code and text |
| Pixelate Image | pixel-art-maker | Image output |
| Placeholder Image Generator | placeholder-image | Data, code and text |
| PNG to JPG | png-to-jpg | Reopened file |
| PNG to WebP | png-to-webp | Reopened file |
| Pomodoro Timer | pomodoro-timer | Workflows |
| Posterize Image | posterize-image | Image output |
| PowerPoint to PDF | pptx-to-pdf | Office and HTML |
| Prime Number Checker | prime-checker | File-free |
| Profile Picture Maker | profile-picture-maker | Workflows |
| Profit Margin Calculator | profit-margin | File-free |
| Proforma Invoice | proforma-invoice | Business PDFs |
| Proportion Calculator | proportion-calculator | File-free |
| Purchase Order Generator | purchase-order | Business PDFs |
| px ⇄ rem / em Converter | px-to-rem | File-free |
| QR Code Generator | qr-generator | File-free, Production workflows |
| QR Code Scanner | qr-scanner | Workflows, Production workflows |
| Quadratic Equation Solver | quadratic-solver | File-free |
| Query String Builder | query-string-builder | Data, code and text |
| Query String Parser | query-string-parser | Data, code and text |
| Quote / Estimate Generator | quote-generator | Business PDFs |
| Random Base64 / Key Generator | random-base64 | Data, code and text |
| Random Color Generator | random-color | Workflows |
| Random Hex Generator | random-hex | Data, code and text |
| Random Name Generator | random-name | Workflows |
| Random Number Generator | random-number | Workflows |
| Random Picker | random-picker | Workflows |
| Random String Generator | random-string | Data, code and text |
| Ratio Calculator | ratio-calculator | File-free |
| Reading Time | reading-time | File-free |
| Receipt Generator | receipt-generator | Business PDFs |
| Regex Escape | regex-escape | Data, code and text |
| Regex Patterns | regex-library | Data, code and text |
| Regex Match Extractor | regex-match-extractor | Data, code and text |
| Regex Splitter | regex-splitter | Data, code and text |
| Regex Tester | regex-tester | Data, code and text |
| Relative Time | relative-time | Workflows |
| Remove Solid Background | remove-background | Image output |
| Remove Duplicate Lines | remove-duplicate-lines | File-free |
| Remove Empty Lines | remove-empty-lines | File-free |
| Remove Extra Spaces | remove-extra-spaces | File-free |
| Remove Metadata | remove-metadata | Image output |
| Remove Silence | remove-silence | Media output |
| Remove White Background | remove-white-background | Image output |
| Repeated Phrase Finder | repeated-phrase-finder | Data, code and text |
| Resolution Calculator | resolution-calculator | File-free |
| Responsive Font Calculator | responsive-font-calculator | File-free |
| Revenue Calculator | revenue-calculator | File-free |
| Reverse Audio | reverse-audio | Reopened file, Media output |
| Reverse Lines | reverse-lines | File-free |
| ROAS Calculator | roas-calculator | File-free |
| ROI Calculator | roi-calculator | File-free |
| Roman Numeral Converter | roman-numerals | File-free |
| ROT13 | rot13 | Data, code and text |
| Rounded Corners | rounded-corners | Reopened file |
| RSA Key Generator | rsa-key-generator | Data, code and text |
| Rule of 72 | rule-of-72 | File-free |
| Hourly ↔ Annual Salary | salary-calculator | File-free |
| Savings Goal Calculator | savings-goal | File-free |
| Scientific Calculator | scientific-calculator | File-free |
| Screen Recorder | screen-recorder | Media output |
| Stitch Images (Side by Side) | screenshot-stitch-horizontal | Image output |
| Stitch Screenshots (Vertical) | screenshot-stitch-vertical | Image output |
| Screenshot Studio | screenshot-studio | File studios |
| Secret Key Generator | secret-generator | Data, code and text |
| SemVer Calculator | semver-calculator | Data, code and text |
| SemVer Parser | semver-parser | Data, code and text |
| Sentence case | sentence-case | File-free |
| Sentence Counter | sentence-counter | File-free |
| Sepia Filter | sepia-filter | Image output |
| Sharpen Image | sharpen-image | Image output |
| Shuffle Lines | shuffle-lines | Data, code and text |
| Signature Extractor | signature-extractor | Image output |
| Simple Interest | simple-interest | File-free |
| SIP Calculator | sip-calculator | File-free |
| Slug Generator | slug-generator | File-free |
| Small Caps Text | small-caps-text | Data, code and text |
| Smart Quotes to Straight | smart-quotes | File-free |
| snake_case | snake-case | File-free |
| Social Character Counter | social-character-counter | Workflows |
| Social Image Maker | social-image-maker | Workflows |
| Social Image Resizer | social-image-resizer | Workflows |
| Solarize | solarize-image | Image output |
| Sort Lines | sort-lines | File-free |
| Spacing Calculator | spacing-calculator | File-free, Design editors |
| Speed Converter | speed-converter | File-free |
| Split Bill Calculator | split-bill | File-free |
| Sprite Sheet Generator | sprite-sheet-generator | Image output |
| SQL Formatter | sql-formatter | Data, code and text |
| SQL IN Clause Generator | sql-in-clause | Data, code and text |
| SQL INSERT Generator | sql-insert-generator | Data, code and text |
| SQL Minifier | sql-minifier | Data, code and text |
| SSH Key Generator | ssh-key-generator | Data, code and text |
| Standard Deviation Calculator | standard-deviation | Data, code and text |
| Statistics Calculator | statistics-calculator | Data, code and text |
| Stereo ↔ Mono | stereo-to-mono | Reopened file, Media output |
| Stopwatch | stopwatch | Workflows |
| Strikethrough Text | strikethrough-text | Data, code and text |
| Strip HTML Tags | strip-html-tags | File-free |
| Subnet / CIDR Calculator | subnet-calculator | Data, code and text |
| SVG Inspector | svg-inspector | Additional editors |
| SVG Optimizer | svg-optimizer | File-free, Design editors |
| SVG to PNG | svg-to-png | Reopened file |
| SVG Viewer | svg-tools | File-free |
| Temperature Converter | temperature-converter | File-free |
| Text Analyzer | text-analyzer | File-free |
| Text Cleaner | text-cleaner | File-free |
| Text Diff | text-diff | Data, code and text |
| Letter / Emoji Favicon | text-favicon | Image output |
| Text Redactor | text-redactor | Data, code and text |
| Text Shadow Generator | text-shadow-generator | File-free |
| Text to PDF | text-to-pdf | Workflows |
| Thread Splitter | thread-splitter | Workflows |
| Black & White Threshold | threshold-image | Image output |
| Time Calculator | time-calculator | File-free, Production workflows |
| Countdown Timer | timer | Workflows |
| Timestamp Converter | timestamp-converter | Data, code and text |
| Time Zone Converter | timezone-converter | File-free, Workflows |
| Tip Calculator | tip-calculator | File-free |
| Title Case | title-case | File-free |
| Tone Generator | tone-generator | Media output |
| 2FA Code Generator (TOTP) | totp-generator | Data, code and text |
| Trim Whitespace | trim-whitespace | File-free |
| TSV to CSV | tsv-to-csv | File-free |
| Type Scale | type-scale | File-free, Design editors |
| Unicode Escape Converter | unicode-converter | Data, code and text |
| Unicode Character Inspector | unicode-inspector | Data, code and text |
| Unit Converter | unit-converter | File-free |
| Unit Price Comparison | unit-price | File-free |
| Unix Timestamp | unix-timestamp | File-free |
| UPC-A Barcode | upc-barcode | Workflows |
| UPPERCASE | uppercase | File-free |
| Upside Down Text | upside-down-text | Data, code and text |
| URL Cleaner | url-cleaner | Data, code and text |
| URL Decoder | url-decoder | Data, code and text |
| URL Encoder | url-encoder | Data, code and text |
| URL Parser | url-parser | Data, code and text |
| User-Agent Inspector | user-agent | Data, code and text |
| UTM Link Builder | utm-builder | Data, code and text |
| UTM Cleaner | utm-cleaner | Data, code and text |
| UUID Generator | uuid-generator | Data, code and text |
| VAT / GST / Sales Tax | vat-calculator | File-free |
| Contact QR Code (vCard) | vcard-qr | Workflows |
| Compress Video | video-compress | Media output |
| Video Converter (WebM / MP4) | video-converter | Media output |
| Crop Video | video-crop | Media output, Interactive crop |
| Video Frame Extractor | video-frames | Media output |
| Video Metadata | video-inspector | Media output |
| Resize Video | video-resize | Media output |
| Rotate / Flip Video | video-rotate | Media output |
| Change Video Speed | video-speed | Media output |
| Video Thumbnails | video-thumbnails | Media output |
| Video to GIF | video-to-gif | Media output |
| Trim Video | video-trim | Media output, File studios |
| Viewport Unit Calculator | viewport-calculator | File-free |
| Vignette | vignette-effect | Image output |
| Voice Recorder | voice-recorder | Media output |
| Volume Converter | volume-converter | File-free |
| Webcam Photo | webcam-photo | Media output |
| Webcam Recorder | webcam-recorder | Media output |
| WebP to JPG | webp-to-jpg | Image output |
| WebP to PNG | webp-to-png | Reopened file |
| Week Number | week-number | File-free |
| Weight Converter | weight-converter | File-free |
| Weighted Average | weighted-average | File-free |
| Whitespace Visualizer | whitespace-visualizer | File-free |
| Wi-Fi QR Code | wifi-qr | Workflows |
| Windows Window Frame | windows-window-frame | Image output |
| Word Counter | word-counter | File-free, Production workflows |
| Working Days Calculator | working-days | File-free |
| World Clock | world-clock | Workflows |
| X / Twitter Header (1500×500) | x-header-image | Workflows |
| X / Twitter Post Image (1600×900) | x-post-image | Workflows |
| XML Formatter | xml-formatter | Data, code and text |
| XML Validator | xml-validator | Data, code and text |
| YAML Formatter | yaml-formatter | Data, code and text |
| YAML ⇄ JSON | yaml-json | Data, code and text |
| YouTube Banner (2560×1440) | youtube-banner-image | Workflows |
| YouTube Thumbnail (1280×720) | youtube-thumbnail-image | Workflows |
| Archive Browser | zip-browser | Reopened file |
| ZIP Creator | zip-create | Reopened file |
| ZIP Extractor | zip-tool | Reopened file, File studios |

Regenerate from the completed local fixture reports with `node scripts/coverage-report.mjs`. The suite column links to each executable fixture and its assertions.
