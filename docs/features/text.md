# Text feature inventory

The table links to each original tool. The control sample records visible labels from a clean browser session before supplying a file. Additional states can appear after import. “Registered” identifies a callable implementation in this build. Fixture labels identify routes exercised by the broad result audits. For other focused checks and remaining control-level evidence, see the [verification ledger](../verification.md).

| Source feature | Source evidence and visible controls | Local implementation and acceptance |
| --- | --- | --- |
| [Image to ASCII Art](https://jellykit.site/tools/image-to-ascii/) | Choose file | **Passed Data, code and text fixture.** Sample brightness and render an image as text art. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [PDF to Text](https://jellykit.site/tools/pdf-to-text/) | Choose file | **Passed Reopened file fixture.** Extract each selected page’s embedded text layer. Render or read selected pages through a bundled PDF worker. Decode the export independently and verify size, order and extracted text where relevant. |
| [Text to PDF](https://jellykit.site/tools/text-to-pdf/) | Print / Save as PDF · Download PDF · text input · SOURCE · Text · Markdown | **Passed Workflows fixture.** Preview text, Markdown or HTML on Letter or A4 paper. Print selectable text or download a visual PDF. Parse the source locally, lay it out in paginated output and embed local assets. Open the PDF independently to inspect page breaks, character coverage and clipping. |
| [Markdown to PDF](https://jellykit.site/tools/markdown-to-pdf/) | Print / Save as PDF · markdown input · SOURCE · Text · Markdown · HTML | **Passed Workflows fixture.** Preview text, Markdown or HTML on Letter or A4 paper. Print selectable text or download a visual PDF. Parse the source locally, lay it out in paginated output and embed local assets. Open the PDF independently to inspect page breaks, character coverage and clipping. |
| [Unicode Character Inspector](https://jellykit.site/tools/unicode-inspector/) | INPUT · Open file · Clear · Input · CHARACTERS · Copy characters | **Passed Data, code and text fixture.** Show code points, categories and UTF-8 and UTF-16 representations. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [camelCase](https://jellykit.site/tools/camel-case/) | INPUT · Clear · Text to convert · Copy camelCase · Copy lowercase · Copy UPPERCASE | **Passed File-free fixture.** Convert text to camelCase. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [PascalCase](https://jellykit.site/tools/pascal-case/) | INPUT · Clear · Text to convert · Copy PascalCase · Copy lowercase · Copy UPPERCASE | **Passed File-free fixture.** Convert text to PascalCase. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [snake_case](https://jellykit.site/tools/snake-case/) | INPUT · Clear · Text to convert · Copy snake_case · Copy lowercase · Copy UPPERCASE | **Passed File-free fixture.** Convert text to snake_case. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [kebab-case](https://jellykit.site/tools/kebab-case/) | INPUT · Clear · Text to convert · Copy kebab-case · Copy lowercase · Copy UPPERCASE | **Passed File-free fixture.** Convert text to kebab-case. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Slug Generator](https://jellykit.site/tools/slug-generator/) | Separator · hyphen - · underscore _ · dot . · Max length · Lowercase | **Passed File-free fixture.** Convert text to Slug. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Whitespace Visualizer](https://jellykit.site/tools/whitespace-visualizer/) | TEXT · Open file · Clear · Text to inspect · REVEALED · Show spaces & tabs | **Passed File-free fixture.** Reveal spaces, tabs, newlines and invisible Unicode characters. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [CONSTANT_CASE](https://jellykit.site/tools/constant-case/) | INPUT · Clear · Text to convert · Copy SCREAMING_SNAKE · Copy lowercase · Copy UPPERCASE | **Passed File-free fixture.** Convert text to CONSTANT_CASE. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [dot.case](https://jellykit.site/tools/dot-case/) | INPUT · Clear · Text to convert · Copy dot.case · Copy lowercase · Copy UPPERCASE | **Passed File-free fixture.** Convert text to dot.case. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [path/case](https://jellykit.site/tools/path-case/) | INPUT · Clear · Text to convert · Copy path/case · Copy lowercase · Copy UPPERCASE | **Passed File-free fixture.** Convert text to path/case. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [lowercase](https://jellykit.site/tools/lowercase/) | INPUT · Clear · Text to convert · Copy lowercase · Copy UPPERCASE · Copy Title Case | **Passed File-free fixture.** Convert text to lowercase. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [UPPERCASE](https://jellykit.site/tools/uppercase/) | INPUT · Clear · Text to convert · Copy UPPERCASE · Copy lowercase · Copy Title Case | **Passed File-free fixture.** Convert text to UPPERCASE. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Title Case](https://jellykit.site/tools/title-case/) | INPUT · Clear · Text to convert · Copy Title Case · Copy lowercase · Copy UPPERCASE | **Passed File-free fixture.** Convert text to Title Case. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Sentence case](https://jellykit.site/tools/sentence-case/) | INPUT · Clear · Text to convert · Copy Sentence case · Copy lowercase · Copy UPPERCASE | **Passed File-free fixture.** Convert text to Sentence case. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Markdown Editor](https://jellykit.site/tools/markdown-editor/) | Editor · Split · Preview · Copy HTML · HTML · Export .md | **Passed Data, code and text fixture.** Render Markdown to a sanitized preview and export HTML. Isolate rendered content and prohibit loading external assets. Compare the exported artifact and visible result with a local fixture and monitor requests. |
| [Text Cleaner](https://jellykit.site/tools/text-cleaner/) | Apply · Copy · Export · INPUT · Open file · Clear | **Passed File-free fixture.** Trim, deduplicate, sort and normalize line spacing. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Markdown Preview](https://jellykit.site/tools/markdown-preview/) | Editor · Split · Preview · Copy HTML · HTML · Export .md | **Passed Data, code and text fixture.** Render the supplied Markdown into HTML with a sanitized preview. Isolate rendered content and prohibit loading external assets. Compare the exported artifact and visible result with a local fixture and monitor requests. |
| [Text Analyzer](https://jellykit.site/tools/text-analyzer/) | TEXT · Open file · Clear · Text to analyze · COUNTS · READABILITY | **Passed File-free fixture.** Summarize counts, reading time, approximate readability and frequent words. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Word Counter](https://jellykit.site/tools/word-counter/) | TEXT · Open file · Clear · Text to analyze · COUNTS · READABILITY | **Passed File-free, Production workflows fixture.** Count words with Unicode-aware language segmentation. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Character Counter](https://jellykit.site/tools/character-counter/) | TEXT · Open file · Clear · Text to analyze · COUNTS · READABILITY | **Passed File-free fixture.** Count graphemes, code points, UTF-8 bytes and non-whitespace characters. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Reading Time](https://jellykit.site/tools/reading-time/) | TEXT · Open file · Clear · Text to analyze · COUNTS · READABILITY | **Passed File-free fixture.** Estimate time to read or speak the input at configurable rates. Distinguish instants, local calendar dates and durations. Test a boundary date and a daylight-saving transition. Time ongoing sessions from elapsed clocks. |
| [Remove Duplicate Lines](https://jellykit.site/tools/remove-duplicate-lines/) | Apply · Copy · Export · INPUT · Open file · Clear | **Passed File-free fixture.** Keep the first instance of every unique line. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Sort Lines](https://jellykit.site/tools/sort-lines/) | Apply · Copy · Export · INPUT · Open file · Clear | **Passed File-free fixture.** Sort alphabetically, naturally, or by line length. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Reverse Lines](https://jellykit.site/tools/reverse-lines/) | Apply · Copy · Export · INPUT · Open file · Clear | **Passed File-free fixture.** Reverse the order of lines. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Remove Empty Lines](https://jellykit.site/tools/remove-empty-lines/) | Apply · Copy · Export · INPUT · Open file · Clear | **Passed File-free fixture.** Remove empty and whitespace-only lines. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Extract URLs](https://jellykit.site/tools/extract-urls/) | Apply · Copy · Export · INPUT · Open file · Clear | **Passed File-free fixture.** Find and list matching urls. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Extract Emails](https://jellykit.site/tools/extract-emails/) | Apply · Copy · Export · INPUT · Open file · Clear | **Passed File-free fixture.** Find and list matching emails. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Extract Hashtags](https://jellykit.site/tools/extract-hashtags/) | Apply · Copy · Export · INPUT · Open file · Clear | **Passed File-free fixture.** Find and list matching hashtags. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Extract Mentions](https://jellykit.site/tools/extract-mentions/) | Apply · Copy · Export · INPUT · Open file · Clear | **Passed File-free fixture.** Find and list matching mentions. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Case Converter](https://jellykit.site/tools/case-converter/) | INPUT · Clear · Text to convert · Copy lowercase · Copy UPPERCASE · Copy Title Case | **Passed File-free fixture.** Convert text to common prose and programming cases. Expose units and assumptions, handle zero and invalid domains explicitly, and compare a worked example to an independent formula or inverse operation. |
| [Lorem Ipsum](https://jellykit.site/tools/lorem-ipsum/) | Generate · Paragraphs · Sentences · Words · How many · Start with “Lorem ipsum…” | **Passed File-free fixture.** Generate placeholder words, sentences or paragraphs. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [Text Diff](https://jellykit.site/tools/text-diff/) | Swap · Export patch · ORIGINAL · Open file · Clear · Original text | **Passed Data, code and text fixture.** Compare two versions and export a unified patch. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Find & Replace](https://jellykit.site/tools/find-replace/) | Find · Text · Replace with · Regex · Match case · Whole words | **Passed File-free fixture.** Replace literal text or regular expression matches. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [Line Numbers](https://jellykit.site/tools/line-numbers/) | Add numbers · Remove numbers · Start at · Separator · Align numbers · Skip empty lines | **Passed Data, code and text fixture.** Add or remove numeric prefixes on each line. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Markdown to HTML](https://jellykit.site/tools/markdown-to-html/) | MARKDOWN · Open file · Clear · Markdown · HTML (SANITIZED) · Copy html (sanitized) | **Passed File-free fixture.** Convert Markdown to sanitized HTML. Isolate rendered content and prohibit loading external assets. Compare the exported artifact and visible result with a local fixture and monitor requests. |
| [HTML to Markdown](https://jellykit.site/tools/html-to-markdown/) | HTML · Open file · Clear · MARKDOWN · Copy markdown · Download | **Passed File-free fixture.** Convert sanitized HTML to Markdown. Isolate rendered content and prohibit loading external assets. Compare the exported artifact and visible result with a local fixture and monitor requests. |
| [Markdown TOC Generator](https://jellykit.site/tools/markdown-toc/) | H1–H2 · H1–H3 · All · Numbered · MARKDOWN · Open file | **Passed File-free fixture.** Generate an outline with GitHub-style heading anchors. Isolate rendered content and prohibit loading external assets. Compare the exported artifact and visible result with a local fixture and monitor requests. |
| [Markdown Link Extractor](https://jellykit.site/tools/markdown-link-extractor/) | MARKDOWN · Open file · Clear · Markdown · LINKS · Copy links | **Passed File-free fixture.** Extract Markdown links, references and image destinations. Isolate rendered content and prohibit loading external assets. Compare the exported artifact and visible result with a local fixture and monitor requests. |
| [Markdown Formatter](https://jellykit.site/tools/markdown-formatter/) | MARKDOWN · Open file · Clear · Markdown · FORMATTED MARKDOWN · Copy formatted markdown | **Passed File-free fixture.** Format Markdown headings, lists and spacing with Prettier. Isolate rendered content and prohibit loading external assets. Compare the exported artifact and visible result with a local fixture and monitor requests. |
| [Duplicate Word Finder](https://jellykit.site/tools/duplicate-word-finder/) | Words · Phrases · Ignore common words (the, and, of…) · Min length · TEXT · Open file | **Passed Data, code and text fixture.** List repeatedly used words and consecutive repeats. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Repeated Phrase Finder](https://jellykit.site/tools/repeated-phrase-finder/) | Words · Phrases · Min words · TEXT · Open file · Clear | **Passed Data, code and text fixture.** Find repeated phrases with configurable length. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [Shuffle Lines](https://jellykit.site/tools/shuffle-lines/) | Apply · Copy · Export · INPUT · Open file · Clear | **Passed Data, code and text fixture.** Shuffle lines with the Fisher–Yates algorithm. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Trim Whitespace](https://jellykit.site/tools/trim-whitespace/) | Apply · Copy · Export · INPUT · Open file · Clear | **Passed File-free fixture.** Remove surrounding whitespace from each line. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Remove Extra Spaces](https://jellykit.site/tools/remove-extra-spaces/) | Apply · Copy · Export · INPUT · Open file · Clear | **Passed File-free fixture.** Collapse horizontal whitespace while preserving line breaks. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [Strip HTML Tags](https://jellykit.site/tools/strip-html-tags/) | Apply · Copy · Export · INPUT · Open file · Clear | **Passed File-free fixture.** Extract text from sanitized HTML without scripts or styles. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [Smart Quotes to Straight](https://jellykit.site/tools/smart-quotes/) | Apply · Copy · Export · INPUT · Open file · Clear | **Passed File-free fixture.** Replace curly quotes with plain straight quotes. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [Extract Numbers](https://jellykit.site/tools/extract-numbers/) | Apply · Copy · Export · INPUT · Open file · Clear | **Passed File-free fixture.** Find and list matching numbers. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Extract Phone Numbers](https://jellykit.site/tools/extract-phone-numbers/) | Apply · Copy · Export · INPUT · Open file · Clear | **Passed File-free fixture.** Find and list matching phone numbers. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Sentence Counter](https://jellykit.site/tools/sentence-counter/) | TEXT · Open file · Clear · Text to analyze · COUNTS · READABILITY | **Passed File-free fixture.** Count sentences and calculate average words per sentence. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Paragraph Counter](https://jellykit.site/tools/paragraph-counter/) | TEXT · Open file · Clear · Text to analyze · COUNTS · READABILITY | **Passed File-free fixture.** Count paragraphs and calculate average words per paragraph. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Line Counter](https://jellykit.site/tools/line-counter/) | TEXT · Open file · Clear · Text to analyze · COUNTS · READABILITY | **Passed File-free fixture.** Count lines, blank lines and the length of the longest line. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Markdown Diff](https://jellykit.site/tools/markdown-diff/) | Swap · Export patch · ORIGINAL · Open file · Clear · Original text | **Passed Data, code and text fixture.** Compare two versions and export a unified patch. Isolate rendered content and prohibit loading external assets. Compare the exported artifact and visible result with a local fixture and monitor requests. |
| [Fancy Text Generator](https://jellykit.site/tools/fancy-text-generator/) | Style my text · Back to plain text · Your text · Copy Bold · Copy Italic · Copy Bold italic | **Passed Data, code and text fixture.** Generate styled Unicode text for common fonts and decorations. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Bold Text Generator](https://jellykit.site/tools/bold-text-generator/) | Style my text · Back to plain text · Your text · Copy Bold · Copy Italic · Copy Bold italic | **Passed Data, code and text fixture.** Copy and paste Unicode-styled text. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Italic Text Generator](https://jellykit.site/tools/italic-text-generator/) | Style my text · Back to plain text · Your text · Copy Italic · Copy Bold · Copy Bold italic | **Passed Data, code and text fixture.** Copy and paste Unicode-styled text. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Cursive Text Generator](https://jellykit.site/tools/cursive-text-generator/) | Style my text · Back to plain text · Your text · Copy Script · Copy Bold · Copy Italic | **Passed Data, code and text fixture.** Copy and paste Unicode-styled text. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Strikethrough Text](https://jellykit.site/tools/strikethrough-text/) | Style my text · Back to plain text · Your text · Copy Strikethrough · Copy Bold · Copy Italic | **Passed Data, code and text fixture.** Copy and paste Unicode-styled text. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Upside Down Text](https://jellykit.site/tools/upside-down-text/) | Style my text · Back to plain text · Your text · Copy Upside down · Copy Bold · Copy Italic | **Passed Data, code and text fixture.** Copy and paste Unicode-styled text. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Small Caps Text](https://jellykit.site/tools/small-caps-text/) | Style my text · Back to plain text · Your text · Copy Small caps · Copy Bold · Copy Italic | **Passed Data, code and text fixture.** Copy and paste Unicode-styled text. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Bubble Text](https://jellykit.site/tools/bubble-text/) | Style my text · Back to plain text · Your text · Copy Circled · Copy Bold · Copy Italic | **Passed Data, code and text fixture.** Convert letters to Unicode circles or squares. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Fancy Text to Plain Text](https://jellykit.site/tools/fancy-to-plain-text/) | Style my text · Back to plain text · Fancy text to clean up · Copy | **Passed File-free fixture.** Normalize compatibility glyphs and remove supported decorations. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Text Redactor](https://jellykit.site/tools/text-redactor/) | Email addresses (1) · Phone numbers (1) · Payment card numbers (1) · IBANs (1) · IP addresses (1) · URLs | **Passed Data, code and text fixture.** Replace detected emails, phone numbers, card numbers and literal names or terms. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Encrypt Text](https://jellykit.site/tools/encrypt-text/) | Encrypt · File · Text · Decrypt · Text to encrypt · Password | **Passed Data, code and text fixture.** Produce an authenticated AES-256-GCM message protected with a password. Use browser cryptography and explicit encodings. Use known-answer vectors, reject corrupted material, verify round-trip where relevant and inspect storage and network for the input marker. |
| [Decrypt Text](https://jellykit.site/tools/decrypt-text/) | Decrypt · File · Text · Encrypt · Encrypted text (Base64) · Password | **Passed Data, code and text fixture.** Open a password-protected message created with Encrypt Text. Use browser cryptography and explicit encodings. Use known-answer vectors, reject corrupted material, verify round-trip where relevant and inspect storage and network for the input marker. |

## Observed controls by tool

These are functional labels grouped from the reference interface. Repeated navigation, copy buttons, sample values and article headings are omitted. The second sample appears only where the fixture exposed a different state. A label records an affordance, and output correctness still requires a test.

### Image to ASCII Art

On open · Choose file

With a synthetic PNG · New image · Export PNG · CHARACTERS · Width · Character set · Standard: .:-=+*#%@ / Detailed: .'`^",:;Il!i / Blocks: ░▒▓█ / Binary: 01 / Dots:… · Light text on dark background · Colour (HTML and PNG) · EXPORT · Text file · HTML

### PDF to Text

On open · Choose file

With a synthetic PDF · Close · Download .txt · Mark page breaks · Extracted text

### Text to PDF

On open · Print / Save as PDF · Download PDF · text input · SOURCE · Text · Markdown · HTML · Title (optional) · Letter · A4 · PDF LAYOUT · Sans · Serif · Mono · Font size · Margins · Page numbers

### Markdown to PDF

On open · Print / Save as PDF · markdown input · SOURCE · Text · Markdown · HTML · Title (optional) · Letter · A4

### Unicode Character Inspector

On open · INPUT · Open file · Clear · Input · CHARACTERS

### camelCase

On open · INPUT · Clear · Text to convert

### PascalCase

On open · INPUT · Clear · Text to convert

### snake_case

On open · INPUT · Clear · Text to convert

### kebab-case

On open · INPUT · Clear · Text to convert

### Slug Generator

On open · Separator · hyphen - · underscore _ · dot . · Max length · Lowercase · Drop stop words (a, the, of…) · TITLES (ONE PER LINE) · Open file · Clear · Titles (one per line) · SLUGS · Download · Slugs

### Whitespace Visualizer

On open · TEXT · Open file · Clear · Text to inspect · REVEALED · Show spaces & tabs · Remove invisible characters

### CONSTANT_CASE

On open · INPUT · Clear · Text to convert

### dot.case

On open · INPUT · Clear · Text to convert

### path/case

On open · INPUT · Clear · Text to convert

### lowercase

On open · INPUT · Clear · Text to convert

### UPPERCASE

On open · INPUT · Clear · Text to convert

### Title Case

On open · INPUT · Clear · Text to convert

### Sentence case

On open · INPUT · Clear · Text to convert

### Markdown Editor

On open · Editor · Split · Preview · HTML · Export .md · MARKDOWN · Open file · Clear · Markdown source · PREVIEW · Load remote images · Features

### Text Cleaner

On open · Apply · Export · INPUT · Open file · Clear · Input text · RESULT · Result · Clean · Extract · WHITESPACE · Trim whitespace on each line · Remove extra spaces · LINES · Remove empty lines · Remove duplicate lines · Remove duplicates (ignore case) · Remove leading line numbers · ORDER · Sort A → Z · Sort Z → A · Sort naturally (2 before 10) · Sort by length · Reverse line order · Shuffle lines · CONTENT · Remove URLs · Remove email addresses · Strip HTML tags · Smart quotes → straight quotes

### Markdown Preview

On open · Editor · Split · Preview · HTML · Export .md · PREVIEW · Load remote images

### Text Analyzer

On open · TEXT · Open file · Clear · Text to analyze · COUNTS · READABILITY · Reading speed (words per minute) · MOST FREQUENT WORDS

### Word Counter

On open · TEXT · Open file · Clear · Text to analyze · COUNTS · READABILITY · Reading speed (words per minute) · MOST FREQUENT WORDS

### Character Counter

On open · TEXT · Open file · Clear · Text to analyze · COUNTS · READABILITY · Reading speed (words per minute) · MOST FREQUENT WORDS

### Reading Time

On open · TEXT · Open file · Clear · Text to analyze · COUNTS · READABILITY · Reading speed (words per minute) · MOST FREQUENT WORDS

### Remove Duplicate Lines

On open · Apply · Export · INPUT · Open file · Clear · Input text · RESULT · Result · Clean · Extract · WHITESPACE · Trim whitespace on each line · Remove extra spaces · LINES · Remove empty lines · Remove duplicate lines · Remove duplicates (ignore case) · Remove leading line numbers · ORDER · Sort A → Z · Sort Z → A · Sort naturally (2 before 10) · Sort by length · Reverse line order · Shuffle lines · CONTENT · Remove URLs · Remove email addresses · Strip HTML tags · Smart quotes → straight quotes

### Sort Lines

On open · Apply · Export · INPUT · Open file · Clear · Input text · RESULT · Result · Clean · Extract · WHITESPACE · Trim whitespace on each line · Remove extra spaces · LINES · Remove empty lines · Remove duplicate lines · Remove duplicates (ignore case) · Remove leading line numbers · ORDER · Sort A → Z · Sort Z → A · Sort naturally (2 before 10) · Sort by length · Reverse line order · Shuffle lines · CONTENT · Remove URLs · Remove email addresses · Strip HTML tags · Smart quotes → straight quotes

### Reverse Lines

On open · Apply · Export · INPUT · Open file · Clear · Input text · RESULT · Result · Clean · Extract · WHITESPACE · Trim whitespace on each line · Remove extra spaces · LINES · Remove empty lines · Remove duplicate lines · Remove duplicates (ignore case) · Remove leading line numbers · ORDER · Sort A → Z · Sort Z → A · Sort naturally (2 before 10) · Sort by length · Reverse line order · Shuffle lines · CONTENT · Remove URLs · Remove email addresses · Strip HTML tags · Smart quotes → straight quotes

### Remove Empty Lines

On open · Apply · Export · INPUT · Open file · Clear · Input text · RESULT · Result · Clean · Extract · WHITESPACE · Trim whitespace on each line · Remove extra spaces · LINES · Remove empty lines · Remove duplicate lines · Remove duplicates (ignore case) · Remove leading line numbers · ORDER · Sort A → Z · Sort Z → A · Sort naturally (2 before 10) · Sort by length · Reverse line order · Shuffle lines · CONTENT · Remove URLs · Remove email addresses · Strip HTML tags · Smart quotes → straight quotes

### Extract URLs

On open · Apply · Export · INPUT · Open file · Clear · Input text · EXTRACTED · Result · Clean · Extract · EXTRACT · URLs · Emails · Hashtags · Mentions · Numbers · Phone numbers · Unique only

### Extract Emails

On open · Apply · Export · INPUT · Open file · Clear · Input text · EXTRACTED · Result · Clean · Extract · EXTRACT · URLs · Emails · Hashtags · Mentions · Numbers · Phone numbers · Unique only

### Extract Hashtags

On open · Apply · Export · INPUT · Open file · Clear · Input text · EXTRACTED · Result · Clean · Extract · EXTRACT · URLs · Emails · Hashtags · Mentions · Numbers · Phone numbers · Unique only

### Extract Mentions

On open · Apply · Export · INPUT · Open file · Clear · Input text · EXTRACTED · Result · Clean · Extract · EXTRACT · URLs · Emails · Hashtags · Mentions · Numbers · Phone numbers · Unique only

### Case Converter

On open · INPUT · Clear · Text to convert

### Lorem Ipsum

On open · Generate · Paragraphs · Sentences · Words · How many · Start with “Lorem ipsum…” · Wrap in <p> tags · Shuffle

### Text Diff

On open · Swap · Export patch · ORIGINAL · Open file · Clear · Original text · MODIFIED · Modified text · Text / code · JSON (semantic) · Side by side · Unified · Ignore whitespace · Ignore case · Load sample

### Find & Replace

On open · Find · Text · Replace with · Regex · Match case · Whole words · INPUT · Open file · Clear · Input · OUTPUT · Download · Output

### Line Numbers

On open · Add numbers · Remove numbers · Start at · Separator · Align numbers · Skip empty lines · INPUT · Open file · Clear · Input · OUTPUT · Download · Output

### Markdown to HTML

On open · MARKDOWN · Open file · Clear · Markdown · HTML (SANITIZED) · Download · HTML (sanitized)

### HTML to Markdown

On open · HTML · Open file · Clear · MARKDOWN · Download · Markdown

### Markdown TOC Generator

On open · H1–H2 · H1–H3 · All · Numbered · MARKDOWN · Open file · Clear · Markdown · TABLE OF CONTENTS · Download · Table of contents

### Markdown Link Extractor

On open · MARKDOWN · Open file · Clear · Markdown · LINKS · Download

### Markdown Formatter

On open · MARKDOWN · Open file · Clear · Markdown · FORMATTED MARKDOWN · Download · Formatted Markdown

### Duplicate Word Finder

On open · Words · Phrases · Ignore common words (the, and, of…) · Min length · TEXT · Open file · Clear · Text · REPEATED WORDS

### Repeated Phrase Finder

On open · Words · Phrases · Min words · TEXT · Open file · Clear · Text · REPEATED PHRASES

### Shuffle Lines

On open · Apply · Export · INPUT · Open file · Clear · Input text · RESULT · Result · Clean · Extract · WHITESPACE · Trim whitespace on each line · Remove extra spaces · LINES · Remove empty lines · Remove duplicate lines · Remove duplicates (ignore case) · Remove leading line numbers · ORDER · Sort A → Z · Sort Z → A · Sort naturally (2 before 10) · Sort by length · Reverse line order · Shuffle lines · CONTENT · Remove URLs · Remove email addresses · Strip HTML tags · Smart quotes → straight quotes

### Trim Whitespace

On open · Apply · Export · INPUT · Open file · Clear · Input text · RESULT · Result · Clean · Extract · WHITESPACE · Trim whitespace on each line · Remove extra spaces · LINES · Remove empty lines · Remove duplicate lines · Remove duplicates (ignore case) · Remove leading line numbers · ORDER · Sort A → Z · Sort Z → A · Sort naturally (2 before 10) · Sort by length · Reverse line order · Shuffle lines · CONTENT · Remove URLs · Remove email addresses · Strip HTML tags · Smart quotes → straight quotes

### Remove Extra Spaces

On open · Apply · Export · INPUT · Open file · Clear · Input text · RESULT · Result · Clean · Extract · WHITESPACE · Trim whitespace on each line · Remove extra spaces · LINES · Remove empty lines · Remove duplicate lines · Remove duplicates (ignore case) · Remove leading line numbers · ORDER · Sort A → Z · Sort Z → A · Sort naturally (2 before 10) · Sort by length · Reverse line order · Shuffle lines · CONTENT · Remove URLs · Remove email addresses · Strip HTML tags · Smart quotes → straight quotes

### Strip HTML Tags

On open · Apply · Export · INPUT · Open file · Clear · Input text · RESULT · Result · Clean · Extract · WHITESPACE · Trim whitespace on each line · Remove extra spaces · LINES · Remove empty lines · Remove duplicate lines · Remove duplicates (ignore case) · Remove leading line numbers · ORDER · Sort A → Z · Sort Z → A · Sort naturally (2 before 10) · Sort by length · Reverse line order · Shuffle lines · CONTENT · Remove URLs · Remove email addresses · Strip HTML tags · Smart quotes → straight quotes

### Smart Quotes to Straight

On open · Apply · Export · INPUT · Open file · Clear · Input text · RESULT · Result · Clean · Extract · WHITESPACE · Trim whitespace on each line · Remove extra spaces · LINES · Remove empty lines · Remove duplicate lines · Remove duplicates (ignore case) · Remove leading line numbers · ORDER · Sort A → Z · Sort Z → A · Sort naturally (2 before 10) · Sort by length · Reverse line order · Shuffle lines · CONTENT · Remove URLs · Remove email addresses · Strip HTML tags · Smart quotes → straight quotes

### Extract Numbers

On open · Apply · Export · INPUT · Open file · Clear · Input text · EXTRACTED · Result · Clean · Extract · EXTRACT · URLs · Emails · Hashtags · Mentions · Numbers · Phone numbers · Unique only

### Extract Phone Numbers

On open · Apply · Export · INPUT · Open file · Clear · Input text · EXTRACTED · Result · Clean · Extract · EXTRACT · URLs · Emails · Hashtags · Mentions · Numbers · Phone numbers · Unique only

### Sentence Counter

On open · TEXT · Open file · Clear · Text to analyze · COUNTS · READABILITY · Reading speed (words per minute) · MOST FREQUENT WORDS

### Paragraph Counter

On open · TEXT · Open file · Clear · Text to analyze · COUNTS · READABILITY · Reading speed (words per minute) · MOST FREQUENT WORDS

### Line Counter

On open · TEXT · Open file · Clear · Text to analyze · COUNTS · READABILITY · Reading speed (words per minute) · MOST FREQUENT WORDS

### Markdown Diff

On open · Swap · Export patch · ORIGINAL · Open file · Clear · Original text · MODIFIED · Modified text · Text / code · JSON (semantic) · Side by side · Unified · Ignore whitespace · Ignore case · Load sample

### Fancy Text Generator

On open · Style my text · Back to plain text · Your text

### Bold Text Generator

On open · Style my text · Back to plain text · Your text

### Italic Text Generator

On open · Style my text · Back to plain text · Your text

### Cursive Text Generator

On open · Style my text · Back to plain text · Your text

### Strikethrough Text

On open · Style my text · Back to plain text · Your text

### Upside Down Text

On open · Style my text · Back to plain text · Your text

### Small Caps Text

On open · Style my text · Back to plain text · Your text

### Bubble Text

On open · Style my text · Back to plain text · Your text

### Fancy Text to Plain Text

On open · Style my text · Back to plain text · Fancy text to clean up

### Text Redactor

On open · Email addresses (1) · Phone numbers (1) · Payment card numbers (1) · IBANs (1) · IP addresses (1) · URLs · US Social Security numbers · Replace with · █████ · [EMAIL] · •••• 4242 · INPUT · Open file · Clear · Input · REDACTED · Download · Redacted · Also redact these words or names (one per line)

### Encrypt Text

On open · Encrypt · File · Text · Decrypt · Text to encrypt · Password · Show password · Confirm password

### Decrypt Text

On open · Decrypt · File · Text · Encrypt · Encrypted text (Base64) · Password · Show password
