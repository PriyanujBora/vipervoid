# Files feature inventory

The table links to each original tool. The control sample records visible labels from a clean browser session before supplying a file. Additional states can appear after import. “Registered” identifies a callable implementation in this build. Fixture labels identify routes exercised by the broad result audits. For other focused checks and remaining control-level evidence, see the [verification ledger](../verification.md).

| Source feature | Source evidence and visible controls | Local implementation and acceptance |
| --- | --- | --- |
| [Contact Sheet](https://jellykit.site/tools/contact-sheet/) | Choose files | **Passed Image output fixture.** Arrange selected images into one downloadable image. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Batch Image Processor](https://jellykit.site/tools/batch-images/) | Choose files | **Passed Image output, Batch editor fixture.** Resize, convert and compress images to a ZIP. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [MIME Type Lookup](https://jellykit.site/tools/mime-lookup/) | Search by extension or MIME type · Copy text/html · Copy text/css · Copy text/javascript · Copy video/mp2t · Copy application/json | **Passed Data, code and text fixture.** Look up common filename extensions and MIME media types. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [Hex Viewer](https://jellykit.site/tools/hex-viewer/) | Choose file | **Passed Reopened file, Data, code and text fixture.** Inspect bytes at an offset and search the displayed window for a hex sequence. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [File Hash / Checksum](https://jellykit.site/tools/file-hash/) | Text · Files · Choose files | **Passed Data, code and text fixture.** Calculate a SHA digest and compare it with an expected checksum. Use browser cryptography and explicit encodings. Use known-answer vectors, reject corrupted material, verify round-trip where relevant and inspect storage and network for the input marker. |
| [File Inspector](https://jellykit.site/tools/file-inspector/) | Choose file | **Passed Data, code and text fixture.** Inspect file signatures, checksum, size, media type and header bytes. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [ZIP Extractor](https://jellykit.site/tools/zip-tool/) | Extract · Create · Choose a ZIP | **Passed Reopened file, File studios fixture.** Unpack selected entries or all files from a ZIP. Read local entries and preserve relative paths and input order. Check two matching basenames in different folders, zero-byte files and a damaged archive. |
| [ZIP Creator](https://jellykit.site/tools/zip-create/) | Create ZIP · Extract · Create · Archive name · Compression · Store | **Passed Reopened file fixture.** Bundle several files into a compressed ZIP. Read local entries and preserve relative paths and input order. Check two matching basenames in different folders, zero-byte files and a damaged archive. |
| [File Type Detector](https://jellykit.site/tools/file-type-detector/) | Choose file | **Passed Reopened file fixture.** Match magic bytes to common file formats. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [File Size Analyzer](https://jellykit.site/tools/file-size-analyzer/) | Choose files · Choose folder | **Passed Workflows fixture.** Rank files by size and share of total storage. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [Batch Rename](https://jellykit.site/tools/batch-rename/) | Choose files · Choose folder | **Passed Workflows fixture.** Apply patterns, counters, replacement, casing and ordering before exporting a ZIP. Read local entries and preserve relative paths and input order. Check two matching basenames in different folders, zero-byte files and a damaged archive. |
| [Duplicate File Finder](https://jellykit.site/tools/duplicate-files/) | Choose files · Choose folder | **Passed Reopened file fixture.** Group files by SHA-256 content hashes. Read local entries and preserve relative paths and input order. Check two matching basenames in different folders, zero-byte files and a damaged archive. |
| [File Compare](https://jellykit.site/tools/file-compare/) | Choose files · Choose file | **Passed Reopened file fixture.** Check byte equality and report the first differing offset. Read local entries and preserve relative paths and input order. Check two matching basenames in different folders, zero-byte files and a damaged archive. |
| [Folder Overview](https://jellykit.site/tools/folder-inspector/) | Choose files · Choose folder | **Passed Workflows fixture.** Summarize selected files by extension, count and total size. Read local entries and preserve relative paths and input order. Check two matching basenames in different folders, zero-byte files and a damaged archive. |
| [Archive Browser](https://jellykit.site/tools/zip-browser/) | Extract · Create · Choose a ZIP | **Passed Reopened file fixture.** List ZIP entries and their compressed and expanded sizes. Read local entries and preserve relative paths and input order. Check two matching basenames in different folders, zero-byte files and a damaged archive. |
| [Encrypt File](https://jellykit.site/tools/encrypt-file/) | Encrypt · File · Text · Decrypt · Choose file · Password | **Passed Data, code and text fixture.** Encrypt a file with AES-256-GCM and a password-derived key. Use browser cryptography and explicit encodings. Use known-answer vectors, reject corrupted material, verify round-trip where relevant and inspect storage and network for the input marker. |
| [Decrypt File](https://jellykit.site/tools/decrypt-file/) | Decrypt · File · Text · Encrypt · Choose file · Password | **Passed Data, code and text fixture.** Authenticate and restore a file encrypted by this workspace. Use browser cryptography and explicit encodings. Use known-answer vectors, reject corrupted material, verify round-trip where relevant and inspect storage and network for the input marker. |

## Observed controls by tool

These are functional labels grouped from the reference interface. Repeated navigation, copy buttons, sample values and article headings are omitted. The second sample appears only where the fixture exposed a different state. A label records an affordance, and output correctness still requires a test.

### Contact Sheet

On open · Choose files

With a synthetic PNG · Clear · Download · GRID · Columns · Cell size · Spacing · Show file names · Title (optional) · Shoot · 12 March · Background · Background hex value · OUTPUT · JPEG · PNG · WebP · Add images (1)

### Batch Image Processor

On open · Choose files

With a synthetic SVG · Add · Process 1 image · Remove example.svg · OUTPUT FORMAT · Same · PNG · JPEG · WebP · AVIF · Quality · Background for transparent pixels (JPEG) · Background · Background hex value · RESIZE · None · Max size · Percent · Exact · Longest side (px) · FILE NAMES · Suffix · -resized

### MIME Type Lookup

On open · Search by extension or MIME type

### Hex Viewer

On open · Choose file

With a synthetic TXT · Close · Export dump · 45 · 78 · 61 · 6d · 70 · 6c · 65 · 0a · 53 · 63 · 6f · 6e · 64 · 20 · 69 · SEARCH · Search bytes · Auto · Hex · Text · GO TO OFFSET · Offset · Go · BYTES PER ROW · 8 · 16 · 32

### File Hash / Checksum

On open · Text · Files · Choose files

With a synthetic TXT · Hex · Base64 · Uppercase · Export SHA256SUMS · Expected hash · example.txt 19 B

### File Inspector

On open · Choose file

With a synthetic TXT · example.txt · Close · FILE · TEXT · FIRST 512 BYTES

### ZIP Extractor

On open · Extract · Create · Choose a ZIP

With a synthetic ZIP · Close · Save to folder · As ZIP · Extract (1) · Filter files · Select all · Select local.txt

### ZIP Creator

On open · Create ZIP · Extract · Create · Archive name · Compression · Store · Fast · Balanced · Smallest · Add files · Add folder

With a synthetic ZIP · Remove example.zip

### File Type Detector

On open · Choose file

With a synthetic TXT · example.txt · Close · FILE · TEXT · FIRST 512 BYTES

### File Size Analyzer

On open · Choose files · Choose folder

With a synthetic TXT · Clear · Largest files · By type · By folder

### Batch Rename

On open · Choose files · Choose folder

With a synthetic TXT · Clear · Download 1 as ZIP · PATTERN · New name · {name} · {n}-{name} · photo-{n} · {date}-{name} · {name}-{size} · Start number · Digits · FIND & REPLACE IN NAMES · Find · Replace with · Regular expression · CLEAN UP · Keep · lower · UPPER · Title · Keep spaces · → - · → _ · ORDER · As added · Name · Date · Size

### Duplicate File Finder

On open · Choose files · Choose folder

With a synthetic TXT · Clear

### File Compare

On open · Choose files · Choose file

With a synthetic TXT · Reset · Change

### Folder Overview

On open · Choose files · Choose folder

With a synthetic TXT · Clear · Largest files · By type · By folder

### Archive Browser

On open · Extract · Create · Choose a ZIP

With a synthetic ZIP · Close · Save to folder · As ZIP · Extract (1) · Filter files · Select all · Select local.txt

### Encrypt File

On open · Encrypt · File · Text · Decrypt · Choose file · Password · Show password · Confirm password

With a synthetic TXT · Remove

### Decrypt File

On open · Decrypt · File · Text · Encrypt · Choose file · Password · Show password

With a synthetic TXT · Remove · Confirm password
