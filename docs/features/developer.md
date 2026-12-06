# Developer feature inventory

The table links to each original tool. The control sample records visible labels from a clean browser session before supplying a file. Additional states can appear after import. “Registered” identifies a callable implementation in this build. Fixture labels identify routes exercised by the broad result audits. For other focused checks and remaining control-level evidence, see the [verification ledger](../verification.md).

| Source feature | Source evidence and visible controls | Local implementation and acceptance |
| --- | --- | --- |
| [Favicon Generator](https://jellykit.site/tools/favicon-generator/) | Choose file · Make one from a letter or emoji instead | **Passed Image output fixture.** Generate multiple standard icon sizes with preserved proportions. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [App Icon Generator](https://jellykit.site/tools/app-icon-generator/) | Choose file · Make one from a letter or emoji instead | **Passed Image output fixture.** Generate multiple standard icon sizes with preserved proportions. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [Sprite Sheet Generator](https://jellykit.site/tools/sprite-sheet-generator/) | Choose files | **Passed Image output fixture.** Join sprites and export coordinates as JSON and CSS. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Placeholder Image Generator](https://jellykit.site/tools/placeholder-image/) | Download · SIZE · Preset · Custom / Open Graph 1200×630 · Width · Height | **Passed Data, code and text fixture.** Create an image at a chosen size with a colored background and label. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Image to Base64](https://jellykit.site/tools/image-to-base64/) | Text · File · FILE → BASE64 · Choose file · BASE64 → FILE · BASE64 OR DATA URL | **Passed Data, code and text fixture.** Encode an image as a data URI. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [HTML to PDF](https://jellykit.site/tools/html-to-pdf/) | Print / Save as PDF · html input · SOURCE · Text · Markdown · HTML | **Passed Workflows, Office and HTML fixture.** Preview text, Markdown or HTML on Letter or A4 paper. Print selectable text or download a visual PDF. Parse the source locally, lay it out in paginated output and embed local assets. Open the PDF independently to inspect page breaks, character coverage and clipping. |
| [JSON Studio](https://jellykit.site/tools/json-studio/) | Copy · Export · Raw · Tree · Table · Schema | **Passed Data, code and text fixture.** Format, validate, query, and convert JSON into schema, YAML, CSV or TypeScript. Parse, validate and transform a structured value. Show a precise error on malformed input and round-trip mixed arrays, nested keys, escaping and Unicode. |
| [JSON Formatter](https://jellykit.site/tools/json-formatter/) | Copy · Export · Raw · Tree · Table · Schema | **Passed File-free fixture.** Beautify or minify JSON with configurable indentation. Parse, validate and transform a structured value. Show a precise error on malformed input and round-trip mixed arrays, nested keys, escaping and Unicode. |
| [JSON Validator](https://jellykit.site/tools/json-validator/) | Copy · Export · Raw · Tree · Table · Schema | **Passed File-free fixture.** Check syntax and report the parse error location where available. Parse, validate and transform a structured value. Show a precise error on malformed input and round-trip mixed arrays, nested keys, escaping and Unicode. |
| [JSON Viewer](https://jellykit.site/tools/json-viewer/) | Copy · Export · Raw · Tree · Table · Schema | **Passed Data, code and text fixture.** Inspect JSON using formatted data or a map of leaf paths. Parse, validate and transform a structured value. Show a precise error on malformed input and round-trip mixed arrays, nested keys, escaping and Unicode. |
| [JSON Schema Generator](https://jellykit.site/tools/json-schema/) | Copy · Export · Raw · Tree · Table · Schema | **Passed Data, code and text fixture.** Infer object properties, array items and value types from a sample. Parse, validate and transform a structured value. Show a precise error on malformed input and round-trip mixed arrays, nested keys, escaping and Unicode. |
| [JSON Diff](https://jellykit.site/tools/json-diff/) | Swap · Export patch · ORIGINAL · Open file · Clear · Original text | **Passed Data, code and text fixture.** Compare JSON values independent of object key order. Parse, validate and transform a structured value. Show a precise error on malformed input and round-trip mixed arrays, nested keys, escaping and Unicode. |
| [YAML ⇄ JSON](https://jellykit.site/tools/yaml-json/) | Format YAML · YAML → JSON · JSON → YAML · Indent · 2 · 4 | **Passed Data, code and text fixture.** Convert between YAML and JSON using local parsers. Parse, validate and transform a structured value. Show a precise error on malformed input and round-trip mixed arrays, nested keys, escaping and Unicode. |
| [JSON Minifier](https://jellykit.site/tools/json-minifier/) | Operation · Minify / Sort keys · JSON · Open file · Clear · RESULT | **Passed File-free fixture.** Remove insignificant whitespace from a JSON document. Parse, validate and transform a structured value. Show a precise error on malformed input and round-trip mixed arrays, nested keys, escaping and Unicode. |
| [JSON Sort Keys](https://jellykit.site/tools/json-sort-keys/) | Operation · Minify / Sort keys · Indent · 2 · 4 · JSON | **Passed File-free fixture.** Alphabetize keys recursively without changing array order. Parse, validate and transform a structured value. Show a precise error on malformed input and round-trip mixed arrays, nested keys, escaping and Unicode. |
| [JSON Flatten](https://jellykit.site/tools/json-flatten/) | Operation · Minify / Sort keys · Separator · a.b · a_b · a/b | **Passed File-free fixture.** Convert nested JSON to paths with a configurable separator. Parse, validate and transform a structured value. Show a precise error on malformed input and round-trip mixed arrays, nested keys, escaping and Unicode. |
| [JSON Unflatten](https://jellykit.site/tools/json-unflatten/) | Operation · Minify / Sort keys · Separator · a.b · a_b · a/b | **Passed File-free fixture.** Rebuild nested JSON from paths with a configurable separator. Parse, validate and transform a structured value. Show a precise error on malformed input and round-trip mixed arrays, nested keys, escaping and Unicode. |
| [JSON Escape](https://jellykit.site/tools/json-escape/) | Operation · Minify / Sort keys · TEXT · Open file · Clear · Text | **Passed File-free fixture.** Encode input text as an escaped JSON string literal. Parse, validate and transform a structured value. Show a precise error on malformed input and round-trip mixed arrays, nested keys, escaping and Unicode. |
| [JSON Unescape](https://jellykit.site/tools/json-unescape/) | Operation · Minify / Sort keys · JSON · Open file · Clear · TEXT | **Passed File-free fixture.** Decode a JSON string literal to plain text. Parse, validate and transform a structured value. Show a precise error on malformed input and round-trip mixed arrays, nested keys, escaping and Unicode. |
| [JSONPath Tester](https://jellykit.site/tools/json-path/) | Operation · Minify / Sort keys · JSONPath · Indent · 2 · 4 | **Passed File-free fixture.** Select values with dot paths, filters, recursive descent or wildcards. Parse, validate and transform a structured value. Show a precise error on malformed input and round-trip mixed arrays, nested keys, escaping and Unicode. |
| [JSON to TypeScript](https://jellykit.site/tools/json-to-typescript/) | Operation · Minify / Sort keys · JSON · Open file · Clear · TYPESCRIPT | **Passed File-free fixture.** Infer TypeScript types and interfaces from JSON samples. Parse, validate and transform a structured value. Show a precise error on malformed input and round-trip mixed arrays, nested keys, escaping and Unicode. |
| [CSV to SQL INSERT](https://jellykit.site/tools/csv-to-sql/) | Dialect · PostgreSQL / MySQL · CSV · JSON · Table · Rows per INSERT | **Passed Data, code and text fixture.** Generate quoted SQL INSERT batches and an optional CREATE TABLE statement. Use typed operations over parsed rows, with explicit delimiter, quoting and missing-value semantics. Test embedded newlines, empty cells and leading-zero identifiers. |
| [JSON to SQL INSERT](https://jellykit.site/tools/json-to-sql/) | Dialect · PostgreSQL / MySQL · CSV · JSON · Table · Rows per INSERT | **Passed Data, code and text fixture.** Generate SQL INSERT batches from an array of JSON objects. Use typed operations over parsed rows, with explicit delimiter, quoting and missing-value semantics. Test embedded newlines, empty cells and leading-zero identifiers. |
| [Mock Data Generator](https://jellykit.site/tools/mock-data-generator/) | Copy · Download .json · Field 1 name · Field 1 type · Field 1 empty values · Remove field 1 | **Passed Data, code and text fixture.** Generate reproducible synthetic records in JSON, CSV, SQL or TypeScript. Use typed operations over parsed rows, with explicit delimiter, quoting and missing-value semantics. Test embedded newlines, empty cells and leading-zero identifiers. |
| [Mock CSV Generator](https://jellykit.site/tools/mock-csv/) | Copy · Download .csv · Field 1 name · Field 1 type · Field 1 empty values · Remove field 1 | **Passed Data, code and text fixture.** Generate seeded CSV data. Supply a JSON object of generator names or choice arrays. Use typed operations over parsed rows, with explicit delimiter, quoting and missing-value semantics. Test embedded newlines, empty cells and leading-zero identifiers. |
| [Regex Tester](https://jellykit.site/tools/regex-tester/) | Regular expression · global flag · ignore case flag · multiline flag · dotAll flag · unicode flag | **Passed Data, code and text fixture.** Match, replace, split, or extract using JavaScript regular expressions. Run pattern matching in a disposable worker. Cover empty matches, invalid patterns and cancellation. Check match boundaries against an independent fixture. |
| [Diff Checker](https://jellykit.site/tools/diff-checker/) | Swap · Export patch · ORIGINAL · Open file · Clear · Original text | **Passed Data, code and text fixture.** Compare two versions and export a unified text patch. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [JWT Decoder](https://jellykit.site/tools/jwt-decoder/) | ENCODED TOKEN · Sample · Clear · JWT · HEADER · PAYLOAD | **Passed Data, code and text fixture.** Decode claims and optionally verify an HMAC signature. Use browser cryptography and explicit encodings. Use known-answer vectors, reject corrupted material, verify round-trip where relevant and inspect storage and network for the input marker. |
| [Regex Patterns](https://jellykit.site/tools/regex-library/) | Regular expression · global flag · ignore case flag · multiline flag · dotAll flag · unicode flag | **Passed Data, code and text fixture.** Look up a reusable pattern and test it on sample text. Run pattern matching in a disposable worker. Cover empty matches, invalid patterns and cancellation. Check match boundaries against an independent fixture. |
| [Base64 Encoder](https://jellykit.site/tools/base64/) | Text · File · Encode · Decode · URL-safe (base64url) · Use output as input | **Passed Data, code and text fixture.** Encode text or binary files to Base64 or a data URL. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Base64 Decoder](https://jellykit.site/tools/base64-decode/) | Text · File · Encode · Decode · Use output as input · BASE64 | **Passed Data, code and text fixture.** Decode Base64, Base64URL or a data URL as text or a binary file. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [URL Encoder](https://jellykit.site/tools/url-encoder/) | Encode · Decode · Encode as · encodeURIComponent: for query values and p · encodeURI: keeps :/?#& intact · application/x-www-form-urlencoded | **Passed Data, code and text fixture.** Percent-encode text, URLs or form values. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [URL Decoder](https://jellykit.site/tools/url-decoder/) | Encode · Decode · Treat + as space · INPUT · Open file · Clear | **Passed Data, code and text fixture.** Decode percent-encoded text, full URLs or form values. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [HTML Encoder](https://jellykit.site/tools/html-entities/) | Encode · Decode · Escape quotes · Encode non-ASCII as &#x…; · INPUT · Open file | **Passed Data, code and text fixture.** Escape HTML-sensitive characters or encode non-ASCII code points. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [HTML Decoder](https://jellykit.site/tools/html-decode/) | Encode · Decode · INPUT · Open file · Clear · Input | **Passed Data, code and text fixture.** Decode named and numeric HTML entities as plain text. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Hash Generator](https://jellykit.site/tools/hash-generator/) | Text · Files · INPUT TEXT · Clear · Text to hash · Hex | **Passed Data, code and text fixture.** Compute or verify SHA-family digests and HMACs in three encodings. Use browser cryptography and explicit encodings. Use known-answer vectors, reject corrupted material, verify round-trip where relevant and inspect storage and network for the input marker. |
| [UUID Generator](https://jellykit.site/tools/uuid-generator/) | Copy all · Export · Version · v4 · random · v7 · time-ordered · Nano ID | **Passed Data, code and text fixture.** Generate random UUID v4 or time-ordered UUID v7 values. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [Nano ID Generator](https://jellykit.site/tools/nanoid-generator/) | Copy all · Export · Version · v4 · random · v7 · time-ordered · Nano ID | **Passed Data, code and text fixture.** Generate secure, customizable random identifiers. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [Timestamp Converter](https://jellykit.site/tools/timestamp-converter/) | Timestamp or date · Auto · s · ms · µs · ns | **Passed Data, code and text fixture.** Convert Unix or ISO timestamps and show the time in an IANA time zone. Distinguish instants, local calendar dates and durations. Test a boundary date and a daylight-saving transition. Time ongoing sessions from elapsed clocks. |
| [SQL Formatter](https://jellykit.site/tools/sql-formatter/) | Copy · Export · INPUT · Sample · Open file · Clear | **Passed Data, code and text fixture.** Format SQL using the selected dialect and indentation. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [SQL Minifier](https://jellykit.site/tools/sql-minifier/) | Copy · Export · INPUT · Sample · Open file · Clear | **Passed Data, code and text fixture.** Collapse SQL whitespace while preserving quoted strings and optimizer comments. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [YAML Formatter](https://jellykit.site/tools/yaml-formatter/) | Format YAML · YAML → JSON · JSON → YAML · Indent · 2 · 4 | **Passed Data, code and text fixture.** Validate and format YAML, preserving comments where possible. Parse, validate and transform a structured value. Show a precise error on malformed input and round-trip mixed arrays, nested keys, escaping and Unicode. |
| [XML Formatter](https://jellykit.site/tools/xml-formatter/) | Format · Minify · Validate · Indent · 2 · 4 | **Passed Data, code and text fixture.** Format or minify XML, preserving mixed text content. Parse, validate and transform a structured value. Show a precise error on malformed input and round-trip mixed arrays, nested keys, escaping and Unicode. |
| [XML Validator](https://jellykit.site/tools/xml-validator/) | Format · Minify · Validate · XML · Open file · Clear | **Passed Data, code and text fixture.** Check XML syntax and report the parser error. Parse, validate and transform a structured value. Show a precise error on malformed input and round-trip mixed arrays, nested keys, escaping and Unicode. |
| [Cron Expression Helper](https://jellykit.site/tools/cron-helper/) | CRON EXPRESSION · Copy · NEXT RUNS (YOUR TIME ZONE) · EXAMPLES · */5 * * * * Every 5 minutes · 0 * * * * Every hour | **Passed Data, code and text fixture.** Parse a cron expression and list its next executions in an IANA time zone. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [HTTP Status Codes](https://jellykit.site/tools/http-status/) | Search status codes · All · 1xx · 2xx · 3xx · 4xx | **Passed Data, code and text fixture.** Look up HTTP status codes by number or reason phrase. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [MIME Type Lookup](https://jellykit.site/tools/mime-lookup/) | Search by extension or MIME type · Copy text/html · Copy text/css · Copy text/javascript · Copy video/mp2t · Copy application/json | **Passed Data, code and text fixture.** Look up common filename extensions and MIME media types. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [User-Agent Inspector](https://jellykit.site/tools/user-agent/) | USER-AGENT STRING · Use this browser’s User-Agent · CLIENT HINTS FROM THIS BROWSER | **Passed Data, code and text fixture.** Identify common browsers, devices and operating systems from a user-agent string. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [Browser Info](https://jellykit.site/tools/browser-info/) | Copy report · BROWSER · SCREEN · SYSTEM · FEATURES | **Passed Data, code and text fixture.** Inspect the current browser and supported client-side features. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [Keyboard Inspector](https://jellykit.site/tools/keyboard-tester/) | RECENT KEYS · SHORTCUTS IN THIS APP | **Passed Data, code and text fixture.** Inspect key, code, position, repetition and modifier state. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [Hex Encoder](https://jellykit.site/tools/hex-encoder/) | Format · Hex / Binary · Text → Hex · Hex → Text · Separator · Space | **Passed Data, code and text fixture.** Encode text into hexadecimal UTF-8 bytes. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Hex Decoder](https://jellykit.site/tools/hex-decoder/) | Format · Hex / Binary · Text → Hex · Hex → Text · HEX · Open file | **Passed Data, code and text fixture.** Decode hexadecimal bytes as UTF-8 text. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Text ⇄ Binary](https://jellykit.site/tools/binary-converter/) | Format · Hex / Binary · Text → Binary · Binary → Text · Separator · Space | **Passed Data, code and text fixture.** Encode or decode text using space-separated UTF-8 byte values. Expose units and assumptions, handle zero and invalid domains explicitly, and compare a worked example to an independent formula or inverse operation. |
| [Text ⇄ ASCII Codes](https://jellykit.site/tools/ascii-converter/) | Format · Hex / Binary · Text → Decimal bytes · Decimal bytes → Text · Separator · Space | **Passed Data, code and text fixture.** Encode or decode text using space-separated UTF-8 byte values. Expose units and assumptions, handle zero and invalid domains explicitly, and compare a worked example to an independent formula or inverse operation. |
| [Text ⇄ Octal](https://jellykit.site/tools/octal-converter/) | Format · Hex / Binary · Text → Octal · Octal → Text · Separator · Space | **Passed Data, code and text fixture.** Encode or decode text using space-separated UTF-8 byte values. Expose units and assumptions, handle zero and invalid domains explicitly, and compare a worked example to an independent formula or inverse operation. |
| [Unicode Escape Converter](https://jellykit.site/tools/unicode-converter/) | Format · Hex / Binary · Text → Escaped (\u) · Escaped (\u) → Text · TEXT · Open file | **Passed Data, code and text fixture.** Convert Unicode characters to and from JavaScript escape notation. Expose units and assumptions, handle zero and invalid domains explicitly, and compare a worked example to an independent formula or inverse operation. |
| [Text ⇄ Unicode Code Points](https://jellykit.site/tools/code-point-converter/) | Format · Hex / Binary · Text → Unicode code points · Unicode code points → Text · Separator · Space | **Passed Data, code and text fixture.** Convert between characters and U+ code point notation. Expose units and assumptions, handle zero and invalid domains explicitly, and compare a worked example to an independent formula or inverse operation. |
| [Base32 Encode / Decode](https://jellykit.site/tools/base32-encoder/) | Format · Hex / Binary · Text → Base32 · Base32 → Text · TEXT · Open file | **Passed Data, code and text fixture.** Convert between UTF-8 text and RFC 4648 Base32. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [ROT13](https://jellykit.site/tools/rot13/) | Format · Hex / Binary · Text → ROT13 · ROT13 → Text · TEXT · Open file | **Passed Data, code and text fixture.** Rotate each ASCII letter by 13 positions. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Morse Code Translator](https://jellykit.site/tools/morse-code/) | Format · Hex / Binary · Text → Morse code · Morse code → Text · TEXT · Open file | **Passed Data, code and text fixture.** Translate letters, digits and common punctuation to or from Morse code. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Unicode Character Inspector](https://jellykit.site/tools/unicode-inspector/) | INPUT · Open file · Clear · Input · CHARACTERS · Copy characters | **Passed Data, code and text fixture.** Show code points, categories and UTF-8 and UTF-16 representations. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [URL Parser](https://jellykit.site/tools/url-parser/) | URL · CLEAN LINK · Copy clean link · Remove all parameters · Remove #fragment · PARTS | **Passed Data, code and text fixture.** Break a URL into its host, path, query entries and fragment. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [URL Cleaner](https://jellykit.site/tools/url-cleaner/) | URL · CLEAN LINK · Copy clean link · Remove all parameters · Remove #fragment · PARTS | **Passed Data, code and text fixture.** Remove tracking parameters and UTM tags from one URL per line. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [UTM Cleaner](https://jellykit.site/tools/utm-cleaner/) | URL · CLEAN LINK · Copy clean link · Remove all parameters · Remove #fragment · PARTS | **Passed Data, code and text fixture.** Remove standard UTM campaign parameters from URLs. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [Query String Builder](https://jellykit.site/tools/query-string-builder/) | Base URL (optional) · Key 1 · Value 1 · Remove parameter 1 · Key 2 · Value 2 | **Passed Data, code and text fixture.** Encode key=value lines as a query string or append them to a base URL. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [Query String Parser](https://jellykit.site/tools/query-string-parser/) | URL · CLEAN LINK · Copy clean link · Remove all parameters · Remove #fragment · PARTS | **Passed Data, code and text fixture.** Parse query parameters from a URL or a standalone query string. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [UTM Link Builder](https://jellykit.site/tools/utm-builder/) | Website URL · Source * · Medium * · Campaign * · Campaign ID · Term | **Passed Data, code and text fixture.** Add source, medium, campaign, term, content and ID to a URL. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [HTTP Client](https://jellykit.site/tools/http-client/) | Import cURL · Method · URL · Send · Headers & body · Code | **Passed Data, code and text fixture.** Compose and export an HTTP request or inspect a pasted mock response locally. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [cURL Converter](https://jellykit.site/tools/curl-converter/) | Import cURL · Method · URL · Send · Headers & body · Code | **Passed Data, code and text fixture.** Parse an inline cURL command and generate a request in another language. Expose units and assumptions, handle zero and invalid domains explicitly, and compare a worked example to an independent formula or inverse operation. |
| [cURL Generator](https://jellykit.site/tools/curl-generator/) | Import cURL · Method · URL · Send · Headers & body · Code | **Passed Data, code and text fixture.** Generate a request example from a URL, method, headers and body. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [fetch() Code Generator](https://jellykit.site/tools/fetch-generator/) | Import cURL · Method · URL · Send · Headers & body · Code | **Passed Data, code and text fixture.** Generate a request example from a URL, method, headers and body. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [Axios Code Generator](https://jellykit.site/tools/axios-generator/) | Import cURL · Method · URL · Send · Headers & body · Code | **Passed Data, code and text fixture.** Generate a request example from a URL, method, headers and body. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [HTTPie Command Generator](https://jellykit.site/tools/httpie-generator/) | Import cURL · Method · URL · Send · Headers & body · Code | **Passed Data, code and text fixture.** Generate a request example from a URL, method, headers and body. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [HTTP Headers Reference](https://jellykit.site/tools/http-headers-reference/) | Search HTTP headers · All · Request · Caching · General · Response | **Passed Data, code and text fixture.** Look up commonly used request and response headers. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [Git Command Reference](https://jellykit.site/tools/git-commands/) | Search Git commands · All · Start · Everyday · Inspect · Branches | **Passed Data, code and text fixture.** Find common Git commands and their behavior. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [ASCII Table](https://jellykit.site/tools/ascii-table/) | Search ASCII table · All · Control · Letters · Symbols · Digits | **Passed Data, code and text fixture.** Show the 128 ASCII entries in decimal, hex, octal and binary. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Gitignore Generator](https://jellykit.site/tools/gitignore-generator/) | Download .gitignore · Node.js · Next.js · React (Vite / CRA) · Python · Go | **Passed Data, code and text fixture.** Combine common ignore patterns by ecosystem, tooling and operating system. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [Conventional Commit Builder](https://jellykit.site/tools/conventional-commit/) | Type · feat: a new feature / fix: a bug fix · Scope (optional) · api, ui, pdf · Summary · Body (optional) | **Passed Data, code and text fixture.** Build a conventional commit with scope, body and breaking note. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [Git Branch Name Generator](https://jellykit.site/tools/git-branch-name/) | Type · feature / fix · Ticket (optional) · Description · Copy | **Passed Data, code and text fixture.** Generate a Git branch name from a ticket and short description. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [SemVer Calculator](https://jellykit.site/tools/semver-calculator/) | Version · Compare with · Range · Pre-release id · Copy | **Passed Data, code and text fixture.** Compare releases, calculate increments and test npm version ranges. Expose units and assumptions, handle zero and invalid domains explicitly, and compare a worked example to an independent formula or inverse operation. |
| [SemVer Parser](https://jellykit.site/tools/semver-parser/) | Version · Compare with · Range · Pre-release id · Copy | **Passed Data, code and text fixture.** Parse version components, prerelease identifiers and build metadata. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [GitHub URL Parser](https://jellykit.site/tools/github-url-parser/) | GitHub URL · Copy | **Passed Data, code and text fixture.** Parse repository URLs and generate clone, raw and archive links. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [SQL INSERT Generator](https://jellykit.site/tools/sql-insert-generator/) | Dialect · PostgreSQL / MySQL · CSV · JSON · Table · Rows per INSERT | **Passed Data, code and text fixture.** Build SQL INSERT batches for five dialects from JSON records. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [SQL IN Clause Generator](https://jellykit.site/tools/sql-in-clause/) | Dialect · PostgreSQL / MySQL · Column · Auto · 'Always' · Never | **Passed Data, code and text fixture.** Turn a line-separated list or a JSON array of values into a quoted IN clause. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [Mock JSON Generator](https://jellykit.site/tools/mock-json/) | Copy · Download .json · Field 1 name · Field 1 type · Field 1 empty values · Remove field 1 | **Passed Data, code and text fixture.** Generate seeded JSON records from generator names or choice arrays. Parse, validate and transform a structured value. Show a precise error on malformed input and round-trip mixed arrays, nested keys, escaping and Unicode. |
| [HTML Formatter](https://jellykit.site/tools/html-formatter/) | HTML · CSS · Beautify · Minify · 2 · 4 | **Passed Data, code and text fixture.** Apply consistent indentation to HTML source. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [HTML Minifier](https://jellykit.site/tools/html-minifier/) | HTML · CSS · Beautify · Minify · Open file · Clear | **Passed Data, code and text fixture.** Remove HTML comments and surrounding whitespace while preserving embedded source and visible spacing. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [CSS Formatter](https://jellykit.site/tools/css-formatter/) | HTML · CSS · Beautify · Minify · 2 · 4 | **Passed Data, code and text fixture.** Apply consistent indentation to CSS source. Expose editable values and a real visual specimen. Copy the CSS or export the asset. Round-trip the output and compare its computed appearance or color values. |
| [CSS Minifier](https://jellykit.site/tools/css-minifier/) | HTML · CSS · Beautify · Minify · Open file · Clear | **Passed Data, code and text fixture.** Minify CSS with a parser, preserving string literals and values. Expose editable values and a real visual specimen. Copy the CSS or export the asset. Round-trip the output and compare its computed appearance or color values. |
| [HTML / CSS / JS Playground](https://jellykit.site/tools/html-playground/) | Auto-run · Reset · Run · HTML · CSS · JavaScript | **Passed Data, code and text fixture.** Preview HTML and CSS and run separate JavaScript snippets with local console output. Isolate rendered content and prohibit loading external assets. Compare the exported artifact and visible result with a local fixture and monitor requests. |
| [CSS Playground](https://jellykit.site/tools/css-playground/) | Auto-run · Reset · Run · HTML · CSS · JavaScript | **Passed Data, code and text fixture.** Preview CSS against editable HTML in a private browser preview. Isolate rendered content and prohibit loading external assets. Compare the exported artifact and visible result with a local fixture and monitor requests. |
| [JavaScript Playground](https://jellykit.site/tools/javascript-playground/) | Auto-run · Reset · Run · HTML · CSS · JavaScript | **Passed Data, code and text fixture.** Run a local JavaScript snippet and capture its console output or return value. Isolate rendered content and prohibit loading external assets. Compare the exported artifact and visible result with a local fixture and monitor requests. |
| [Regex Escape](https://jellykit.site/tools/regex-escape/) | Pattern · new RegExp(…) · TEXT · Open file · Clear · Text | **Passed Data, code and text fixture.** Escape characters that have a special meaning in regular expressions. Run pattern matching in a disposable worker. Cover empty matches, invalid patterns and cancellation. Check match boundaries against an independent fixture. |
| [Regex Splitter](https://jellykit.site/tools/regex-splitter/) | Pattern · Flags · Drop empty parts · TEXT · Open file · Clear | **Passed Data, code and text fixture.** Split text using a regular-expression separator. Run pattern matching in a disposable worker. Cover empty matches, invalid patterns and cancellation. Check match boundaries against an independent fixture. |
| [Regex Match Extractor](https://jellykit.site/tools/regex-match-extractor/) | Pattern · Flags · Capture · Whole match · Unique only · TEXT | **Passed Data, code and text fixture.** Extract full matches or one numbered or named capture group. Run pattern matching in a disposable worker. Cover empty matches, invalid patterns and cancellation. Check match boundaries against an independent fixture. |
| [JWT Generator / Signer](https://jellykit.site/tools/jwt-generator/) | Algorithm · HS256 / HS384 · Header · Payload · iat = now · exp +1h | **Passed Data, code and text fixture.** Sign a JSON claims object with an HMAC secret or a supplied asymmetric private key. Use browser cryptography and explicit encodings. Use known-answer vectors, reject corrupted material, verify round-trip where relevant and inspect storage and network for the input marker. |
| [Subnet / CIDR Calculator](https://jellykit.site/tools/subnet-calculator/) | Subnet · Split · Range → CIDR · IPv6 · Convert IP · IPv4 address with prefix or mask | **Passed Data, code and text fixture.** Calculate IPv4 subnet boundaries, masks and usable addresses. Expose units and assumptions, handle zero and invalid domains explicitly, and compare a worked example to an independent formula or inverse operation. |
| [Subnet Splitter](https://jellykit.site/tools/cidr-splitter/) | Subnet · Split · Range → CIDR · IPv6 · Convert IP · IPv4 address with prefix or mask | **Passed Data, code and text fixture.** Split a parent IPv4 CIDR into equal subnet blocks. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [IP Range to CIDR](https://jellykit.site/tools/ip-range-to-cidr/) | Subnet · Split · Range → CIDR · IPv6 · Convert IP · First address | **Passed Data, code and text fixture.** Compute the smallest list of CIDR blocks for an inclusive IPv4 range. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [IPv6 Calculator](https://jellykit.site/tools/ipv6-calculator/) | Subnet · Split · Range → CIDR · IPv6 · Convert IP · IPv6 address (optionally /prefix) | **Passed Data, code and text fixture.** Expand, compress and calculate IPv6 network ranges. Expose units and assumptions, handle zero and invalid domains explicitly, and compare a worked example to an independent formula or inverse operation. |
| [IP Address Converter](https://jellykit.site/tools/ip-converter/) | Subnet · Split · Range → CIDR · IPv6 · Convert IP · IPv4 address, decimal or hex | **Passed Data, code and text fixture.** Convert IPv4 addresses to dotted, decimal, hex, binary and mapped IPv6 notation. Expose units and assumptions, handle zero and invalid domains explicitly, and compare a worked example to an independent formula or inverse operation. |
| [chmod Calculator](https://jellykit.site/tools/chmod-calculator/) | Owner Read · Owner Write · Owner Execute · Group Read · Group Write · Group Execute | **Passed Data, code and text fixture.** Convert Unix permission modes and optionally apply a umask. Expose units and assumptions, handle zero and invalid domains explicitly, and compare a worked example to an independent formula or inverse operation. |
| [Code to Image](https://jellykit.site/tools/code-to-image/) | Copy image · Export PNG · Code · CODE · Language · Auto-detect (JavaScript) / JavaScript | **Passed Data, code and text fixture.** Render code as a syntax-colored PNG with a customizable frame. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Unix Timestamp](https://jellykit.site/tools/unix-timestamp/) | Timestamp or date · Auto · s · ms · µs · ns | **Passed File-free fixture.** Convert epoch seconds or milliseconds into UTC. Distinguish instants, local calendar dates and durations. Test a boundary date and a daylight-saving transition. Time ongoing sessions from elapsed clocks. |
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
| [Color Picker](https://jellykit.site/tools/color-tools/) | Random · Convert · Harmonies · Scale · Palette generator · Pick color | **Passed File-free, Design editors fixture.** Convert a CSS color to HEX, RGB, HSL, HSV and OKLCH. Expose editable values and a real visual specimen. Copy the CSS or export the asset. Round-trip the output and compare its computed appearance or color values. |
| [Contrast Checker](https://jellykit.site/tools/contrast-checker/) | Swap · Text color · Text color hex value · Background color · Background color hex value · CLOSEST ACCESSIBLE TEXT COLORS | **Passed File-free, Production workflows, Design editors fixture.** Measure contrast and find nearby AA or AAA text colors. Expose editable values and a real visual specimen. Copy the CSS or export the asset. Round-trip the output and compare its computed appearance or color values. |
| [CSS clamp() Generator](https://jellykit.site/tools/clamp-generator/) | Min size · Max size · From viewport · To viewport · Root font size · Preview viewport | **Passed File-free fixture.** Interpolate fluid font size between two viewport widths. Expose editable values and a real visual specimen. Copy the CSS or export the asset. Round-trip the output and compare its computed appearance or color values. |
| [Hex Viewer](https://jellykit.site/tools/hex-viewer/) | Choose file | **Passed Reopened file, Data, code and text fixture.** Inspect bytes at an offset and search the displayed window for a hex sequence. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [px ⇄ rem / em Converter](https://jellykit.site/tools/px-to-rem/) | Convert · px → rem / em · Value · Root / parent font size | **Passed File-free fixture.** Convert pixels and relative CSS units. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [Viewport Unit Calculator](https://jellykit.site/tools/viewport-calculator/) | Value · Unit · vw / vh · Viewport width · Viewport height | **Passed File-free fixture.** Convert a viewport-relative length into pixels or back to viewport units. Expose units and assumptions, handle zero and invalid domains explicitly, and compare a worked example to an independent formula or inverse operation. |
| [8px Grid Calculator](https://jellykit.site/tools/grid-calculator/) | Value · Grid base | **Passed File-free fixture.** Snap a dimension to the nearest spacing increment. Expose units and assumptions, handle zero and invalid domains explicitly, and compare a worked example to an independent formula or inverse operation. |
| [Golden Ratio Calculator](https://jellykit.site/tools/golden-ratio/) | Size | **Passed File-free fixture.** Divide a length into major and minor golden sections. Expose units and assumptions, handle zero and invalid domains explicitly, and compare a worked example to an independent formula or inverse operation. |
| [Number Base Converter](https://jellykit.site/tools/number-base-converter/) | Number bases · Roman numerals · Number to words · Number · From base · Binary / Base 3 | **Passed Data, code and text fixture.** Convert arbitrarily large integers between bases 2–36. Expose units and assumptions, handle zero and invalid domains explicitly, and compare a worked example to an independent formula or inverse operation. |
| [Random String Generator](https://jellykit.site/tools/random-string/) | Password · Passphrase · Random string · Secret key · Copy · New | **Passed Data, code and text fixture.** Generate secure random strings from a preset or editable character set. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [Secret Key Generator](https://jellykit.site/tools/secret-generator/) | Password · Passphrase · Random string · Secret key · Copy · New | **Passed Data, code and text fixture.** Generate secret random key material in hex, Base64 or Base64URL. Use browser cryptography and explicit encodings. Use known-answer vectors, reject corrupted material, verify round-trip where relevant and inspect storage and network for the input marker. |
| [File Hash / Checksum](https://jellykit.site/tools/file-hash/) | Text · Files · Choose files | **Passed Data, code and text fixture.** Calculate a SHA digest and compare it with an expected checksum. Use browser cryptography and explicit encodings. Use known-answer vectors, reject corrupted material, verify round-trip where relevant and inspect storage and network for the input marker. |
| [2FA Code Generator (TOTP)](https://jellykit.site/tools/totp-generator/) | New secret · Secret (Base32) or otpauth:// URI · JBSWY3DPEHPK3PXP · Digits · 6 · 8 | **Passed Data, code and text fixture.** Show live authenticator codes and create setup QR codes from a Base32 secret or otpauth URI. Use browser cryptography and explicit encodings. Use known-answer vectors, reject corrupted material, verify round-trip where relevant and inspect storage and network for the input marker. |
| [Key Pair Generator](https://jellykit.site/tools/key-pair-generator/) | Generate key pair · Key type · Ed25519 (recommended) / RSA 2048 · Comment · you@laptop | **Passed Data, code and text fixture.** Generate Ed25519, RSA or ECDSA key pairs in PEM, JWK or SSH public format. Use browser cryptography and explicit encodings. Use known-answer vectors, reject corrupted material, verify round-trip where relevant and inspect storage and network for the input marker. |
| [SSH Key Generator](https://jellykit.site/tools/ssh-key-generator/) | Generate key pair · Key type · Ed25519 (recommended) / RSA 2048 · Comment · you@laptop | **Passed Data, code and text fixture.** Generate native OpenSSH public and private keys in a ZIP. Use browser cryptography and explicit encodings. Use known-answer vectors, reject corrupted material, verify round-trip where relevant and inspect storage and network for the input marker. |
| [RSA Key Generator](https://jellykit.site/tools/rsa-key-generator/) | Generate key pair · Key type · Ed25519 (recommended) / RSA 2048 · Comment · you@laptop | **Passed Data, code and text fixture.** Generate RSA public and private keys in PEM or JWK. Use browser cryptography and explicit encodings. Use known-answer vectors, reject corrupted material, verify round-trip where relevant and inspect storage and network for the input marker. |
| [Open Graph Image (1200×630)](https://jellykit.site/tools/og-image-maker/) | JPG · PNG · FORMAT · Platform size · Round (circle crop, transparent PNG) · PHOTO | **Passed Workflows fixture.** Frame a photo or headline at an editable export size. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |

## Observed controls by tool

These are functional labels grouped from the reference interface. Repeated navigation, copy buttons, sample values and article headings are omitted. The second sample appears only where the fixture exposed a different state. A label records an affordance, and output correctness still requires a test.

### Favicon Generator

On open · Choose file · Make one from a letter or emoji instead

With a synthetic SVG · Start over · Download ZIP · Manifest · SOURCE · Image · Letter / emoji · Choose another image · SHAPE · Square · Rounded · Circle · Padding · Fill background · WEB APP MANIFEST · Site name

### App Icon Generator

On open · Choose file · Make one from a letter or emoji instead

With a synthetic SVG · Start over · Download ZIP · SOURCE · Image · Letter / emoji · Choose another image · SHAPE · Square · Rounded · Circle · Padding · Fill background

### Sprite Sheet Generator

On open · Choose files

With a synthetic PNG · Clear · Download ZIP · CSS · JSON · LAYOUT · Uniform grid · Packed rows · Columns (0 = auto) · Padding · Class prefix · SPRITES (1) · Remove example · Add images

### Placeholder Image Generator

On open · Download · SIZE · Preset · Custom / Open Graph 1200×630 / Full HD 1920×1080 / Square 1080×1080 / Story 1080… · Width · Height · LOOK · Text · 1200 × 630 · Background · Background hex value · Text hex value · None · Cross · Grid · FORMAT · PNG · JPG · WebP · SVG

### Image to Base64

On open · Text · File · FILE → BASE64 · Choose file · BASE64 → FILE · BASE64 OR DATA URL · Clear · Base64 to decode into a file · Download decoded file

With a synthetic PNG · EXAMPLE.PNG · Download as text · Base64 · Data URL · Base64URL · Base64 output

### HTML to PDF

On open · Print / Save as PDF · html input · SOURCE · Text · Markdown · HTML · Title (optional) · Letter · A4

### JSON Studio

On open · Export · Raw · Tree · Table · Schema · YAML · CSV · Open · Sample · JSON input · DOCUMENT · FORMATTING · Indentation · 2 spaces · 4 spaces · Tab · Sort keys alphabetically · JSON Lines (one value per line) · Beautify · Minify

### JSON Formatter

On open · Export · Raw · Tree · Table · Schema · YAML · CSV · Open · Sample · JSON input · DOCUMENT · FORMATTING · Indentation · 2 spaces · 4 spaces · Tab · Sort keys alphabetically · JSON Lines (one value per line) · Beautify · Minify

### JSON Validator

On open · Export · Raw · Tree · Table · Schema · YAML · CSV · Open · Sample · JSON input · DOCUMENT · FORMATTING · Indentation · 2 spaces · 4 spaces · Tab · Sort keys alphabetically · JSON Lines (one value per line) · Beautify · Minify

### JSON Viewer

On open · Export · Raw · Tree · Table · Schema · YAML · CSV · Expand all · Collapse all · Open · Sample · DOCUMENT · FORMATTING · Indentation · 2 spaces · 4 spaces · Tab · Sort keys alphabetically · JSON Lines (one value per line) · Beautify · Minify

With a synthetic JSON · Collapse

### JSON Schema Generator

On open · Export · Raw · Tree · Table · Schema · YAML · CSV · Open · Sample · DOCUMENT · FORMATTING · Indentation · 2 spaces · 4 spaces · Tab · Sort keys alphabetically · JSON Lines (one value per line) · Beautify · Minify

### JSON Diff

On open · Swap · Export patch · ORIGINAL · Open file · Clear · Original text · MODIFIED · Modified text · Text / code · JSON (semantic) · Side by side · Unified · Ignore whitespace · Ignore case · Load sample

### YAML ⇄ JSON

On open · Format YAML · YAML → JSON · JSON → YAML · Indent · 2 · 4 · YAML · Open file · Clear · JSON · Download

### JSON Minifier

On open · Operation · Minify / Sort keys / Flatten / Unflatten / Escape as string / Unescape string / … · JSON · Open file · Clear · RESULT · Download · Result

### JSON Sort Keys

On open · Operation · Minify / Sort keys / Flatten / Unflatten / Escape as string / Unescape string / … · Indent · 2 · 4 · JSON · Open file · Clear · RESULT · Download · Result

### JSON Flatten

On open · Operation · Minify / Sort keys / Flatten / Unflatten / Escape as string / Unescape string / … · Separator · a.b · a_b · a/b · Indent · 2 · 4 · JSON · Open file · Clear · RESULT · Download · Result

### JSON Unflatten

On open · Operation · Minify / Sort keys / Flatten / Unflatten / Escape as string / Unescape string / … · Separator · a.b · a_b · a/b · Indent · 2 · 4 · JSON · Open file · Clear · RESULT · Download · Result

### JSON Escape

On open · Operation · Minify / Sort keys / Flatten / Unflatten / Escape as string / Unescape string / … · TEXT · Open file · Clear · Text · RESULT · Download · Result

### JSON Unescape

On open · Operation · Minify / Sort keys / Flatten / Unflatten / Escape as string / Unescape string / … · JSON · Open file · Clear · TEXT · Download · Text

### JSONPath Tester

On open · Operation · Minify / Sort keys / Flatten / Unflatten / Escape as string / Unescape string / … · JSONPath · Indent · 2 · 4 · JSON · Open file · Clear · MATCHES · Download · Matches

### JSON to TypeScript

On open · Operation · Minify / Sort keys / Flatten / Unflatten / Escape as string / Unescape string / … · JSON · Open file · Clear · TYPESCRIPT · Download · TypeScript

### CSV to SQL INSERT

On open · Dialect · PostgreSQL / MySQL / MariaDB / SQLite / SQL Server · CSV · JSON · Table · Rows per INSERT · CREATE TABLE · Empty → NULL · Open file · Clear · SQL · Download

### JSON to SQL INSERT

On open · Dialect · PostgreSQL / MySQL / MariaDB / SQLite / SQL Server · CSV · JSON · Table · Rows per INSERT · CREATE TABLE · Empty → NULL · Open file · Clear · SQL · Download

### Mock Data Generator

On open · Download .json · Field 1 name · Field 1 type · Field 1 empty values · Remove field 1 · Field 2 name · Field 2 type · Field 2 empty values · Remove field 2 · Field 3 name · Field 3 type · Field 3 empty values · Remove field 3 · Field 4 name · Field 4 type · Field 4 min · Field 4 max · Remove field 4 · Field 5 name · Field 5 type · Field 5 options · Remove field 5 · Field 6 name · Field 6 type · Field 6 empty values · Remove field 6 · Add field · ROWS · 10 · 100 · 1,000 · 10,000 · Custom count · New random values · EXPORT · JSON · CSV · SQL · TS

### Mock CSV Generator

On open · Download .csv · Field 1 name · Field 1 type · Field 1 empty values · Remove field 1 · Field 2 name · Field 2 type · Field 2 empty values · Remove field 2 · Field 3 name · Field 3 type · Field 3 empty values · Remove field 3 · Field 4 name · Field 4 type · Field 4 min · Field 4 max · Remove field 4 · Field 5 name · Field 5 type · Field 5 options · Remove field 5 · Field 6 name · Field 6 type · Field 6 empty values · Remove field 6 · Add field · ROWS · 10 · 100 · 1,000 · 10,000 · Custom count · New random values · EXPORT · JSON · CSV · SQL · TS

### Regex Tester

On open · Regular expression · global flag · ignore case flag · multiline flag · dotAll flag · unicode flag · sticky flag · Replace · TEST STRING · Open file · Clear · Test string · MATCHES (2) · PATTERN LIBRARY · CHEATSHEET

### Diff Checker

On open · Swap · Export patch · ORIGINAL · Open file · Clear · Original text · MODIFIED · Modified text · Text / code · JSON (semantic) · Side by side · Unified · Ignore whitespace · Ignore case · Load sample

### JWT Decoder

On open · ENCODED TOKEN · Sample · Clear · JWT · HEADER · PAYLOAD

### Regex Patterns

On open · Regular expression · global flag · ignore case flag · multiline flag · dotAll flag · unicode flag · sticky flag · Replace · TEST STRING · Open file · Clear · Test string · MATCHES (2) · PATTERN LIBRARY · Email address /[\w.+-]+@[\w-]+\.[\w.-]+/g · URL /https?:\/\/[^\s/$.?#].[^\s]*/gi · Phone (international) /\+?\d{1,3}[\s.-]?\(?\d{2,4}\)?[\s.-]?\d{3,4}[\s.-]?\d{3,4}/g · ISO date (YYYY-MM-DD) /\b(\d{4})-(0[1-9]\|1[0-2])-(0[1-9]\|[12]\d\|3[01])\b/g · Time (24h HH:MM) /\b([01]\d\|2[0-3]):([0-5]\d)\b/g · IPv4 address /\b(?:(?:25[0-5]\|2[0-4]\d\|1?\d?\d)\.){3}(?:25[0-5]\|2[0-4]\d\|1?\d?\d)\b/g · Hex color /#(?:[0-9a-fA-F]{3}){1,2}\b/g · UUID /\b[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\b/gi · Slug /^[a-z0-9]+(?:-[a-z0-9]+)*$/gm · Strong password /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^\w\s]).{12,}$/gm · Hashtag /(?<![\w#])#[\p{L}\p{N}_]+/gu · Duplicate words /\b(\w+)\s+\1\b/gi · Trailing whitespace /[ \t]+$/gm · HTML tag /<\/?([a-z][a-z0-9]*)\b[^>]*>/gi · Semantic version /\bv?(0\|[1-9]\d*)\.(0\|[1-9]\d*)\.(0\|[1-9]\d*)(?:-([\w.-]+))?\b/g · Credit card (digits) /\b(?:\d[ -]?){13,16}\b/g · CHEATSHEET

### Base64 Encoder

On open · Text · File · Encode · Decode · URL-safe (base64url) · Use output as input · TEXT · Clear · Input · BASE64 · Output

### Base64 Decoder

On open · Text · File · Encode · Decode · Use output as input · BASE64 · Clear · Input · TEXT · Output

### URL Encoder

On open · Encode · Decode · Encode as · encodeURIComponent: for query values and path segments · encodeURI: keeps :/?#& intact · application/x-www-form-urlencoded · INPUT · Open file · Clear · Input · ENCODED · Encoded

### URL Decoder

On open · Encode · Decode · Treat + as space · INPUT · Open file · Clear · Input · DECODED · Decoded

### HTML Encoder

On open · Encode · Decode · Escape quotes · Encode non-ASCII as &#x…; · INPUT · Open file · Clear · Input · ESCAPED HTML · Escaped HTML

### HTML Decoder

On open · Encode · Decode · INPUT · Open file · Clear · Input · DECODED TEXT · Decoded text

### Hash Generator

On open · Text · Files · INPUT TEXT · Clear · Text to hash · Hex · Base64 · Uppercase · HMAC · Expected hash

### UUID Generator

On open · Export · Version · v4 · random · v7 · time-ordered · Nano ID · How many · Uppercase · Hyphens · Braces · Regenerate · UUIDS · Generated UUIDs · INSPECT A UUID · UUID to inspect

### Nano ID Generator

On open · Export · Version · v4 · random · v7 · time-ordered · Nano ID · Length · How many · Regenerate · NANO IDS · Generated Nano IDs · INSPECT A UUID · UUID to inspect

### Timestamp Converter

On open · Timestamp or date · Auto · s · ms · µs · ns · Now · TIME ZONES · Remove Asia/Calcutta · Remove UTC · Remove America/Los_Angeles · Remove America/New_York · Remove Europe/London · Remove Europe/Berlin · Add time zone · Add · DATE → TIMESTAMP · Date & time · In time zone · Africa/Abidjan / Africa/Accra / Africa/Addis_Ababa / Africa/Algiers / Africa/Asm…

### SQL Formatter

On open · Export · INPUT · Sample · Open file · Clear · SQL input · OUTPUT · Formatted SQL · FORMATTING · Mode · Format · Minify · Dialect · Standard SQL / PostgreSQL / MySQL / MariaDB / SQLite / SQL Server (T-SQL) / Orac… · Keyword case · UPPER · lower · Preserve · Indent width · Indent with tabs · Dense operators (a=b)

### SQL Minifier

On open · Export · INPUT · Sample · Open file · Clear · SQL input · OUTPUT · Formatted SQL · FORMATTING · Mode · Format · Minify · Dialect · Standard SQL / PostgreSQL / MySQL / MariaDB / SQLite / SQL Server (T-SQL) / Orac… · Keyword case · UPPER · lower · Preserve · Indent width · Indent with tabs · Dense operators (a=b)

### YAML Formatter

On open · Format YAML · YAML → JSON · JSON → YAML · Indent · 2 · 4 · Sort keys · YAML · Open file · Clear · Download

### XML Formatter

On open · Format · Minify · Validate · Indent · 2 · 4 · Tab · XML · Open file · Clear · FORMATTED · Download · Formatted

### XML Validator

On open · Format · Minify · Validate · XML · Open file · Clear · RESULT · Result

### Cron Expression Helper

On open · CRON EXPRESSION · NEXT RUNS (YOUR TIME ZONE) · EXAMPLES · */5 * * * * Every 5 minutes · 0 * * * * Every hour · 0 9 * * 1-5 Weekdays at 9:00 · 30 2 * * 0 Sundays at 2:30 · 0 0 1 * * First of every month · 0 */6 * * * Every 6 hours · 15 14 1,15 * * 1st & 15th at 14:15 · @daily Daily at midnight

### HTTP Status Codes

On open · Search status codes · All · 1xx · 2xx · 3xx · 4xx · 5xx · 1XX · INFORMATIONAL · 2XX · SUCCESS · 3XX · REDIRECTION · 4XX · CLIENT ERROR · 5XX · SERVER ERROR

### MIME Type Lookup

On open · Search by extension or MIME type

### User-Agent Inspector

On open · USER-AGENT STRING · Use this browser’s User-Agent · CLIENT HINTS FROM THIS BROWSER

### Browser Info

On open · BROWSER · SCREEN · SYSTEM · FEATURES

### Keyboard Inspector

On open · RECENT KEYS · SHORTCUTS IN THIS APP

### Hex Encoder

On open · Format · Hex / Binary / Octal / Decimal bytes / Unicode code points / Escaped (\u) / Base… · Text → Hex · Hex → Text · Separator · Space · None · Comma · Line · Uppercase · TEXT · Open file · Clear · Text · HEX · Hex

### Hex Decoder

On open · Format · Hex / Binary / Octal / Decimal bytes / Unicode code points / Escaped (\u) / Base… · Text → Hex · Hex → Text · HEX · Open file · Clear · Hex · TEXT · Text

### Text ⇄ Binary

On open · Format · Hex / Binary / Octal / Decimal bytes / Unicode code points / Escaped (\u) / Base… · Text → Binary · Binary → Text · Separator · Space · None · Comma · Line · TEXT · Open file · Clear · Text · BINARY · Binary

### Text ⇄ ASCII Codes

On open · Format · Hex / Binary / Octal / Decimal bytes / Unicode code points / Escaped (\u) / Base… · Text → Decimal bytes · Decimal bytes → Text · Separator · Space · None · Comma · Line · TEXT · Open file · Clear · Text · DECIMAL BYTES · Decimal bytes

### Text ⇄ Octal

On open · Format · Hex / Binary / Octal / Decimal bytes / Unicode code points / Escaped (\u) / Base… · Text → Octal · Octal → Text · Separator · Space · None · Comma · Line · TEXT · Open file · Clear · Text · OCTAL · Octal

### Unicode Escape Converter

On open · Format · Hex / Binary / Octal / Decimal bytes / Unicode code points / Escaped (\u) / Base… · Text → Escaped (\u) · Escaped (\u) → Text · TEXT · Open file · Clear · Text · ESCAPED (\U) · Escaped (\u)

### Text ⇄ Unicode Code Points

On open · Format · Hex / Binary / Octal / Decimal bytes / Unicode code points / Escaped (\u) / Base… · Text → Unicode code points · Unicode code points → Text · Separator · Space · None · Comma · Line · TEXT · Open file · Clear · Text · UNICODE CODE POINTS · Unicode code points

### Base32 Encode / Decode

On open · Format · Hex / Binary / Octal / Decimal bytes / Unicode code points / Escaped (\u) / Base… · Text → Base32 · Base32 → Text · TEXT · Open file · Clear · Text · BASE32 · Base32

### ROT13

On open · Format · Hex / Binary / Octal / Decimal bytes / Unicode code points / Escaped (\u) / Base… · Text → ROT13 · ROT13 → Text · TEXT · Open file · Clear · Text · ROT13

### Morse Code Translator

On open · Format · Hex / Binary / Octal / Decimal bytes / Unicode code points / Escaped (\u) / Base… · Text → Morse code · Morse code → Text · TEXT · Open file · Clear · Text · MORSE CODE · Morse code

### Unicode Character Inspector

On open · INPUT · Open file · Clear · Input · CHARACTERS

### URL Parser

On open · URL · CLEAN LINK · Remove all parameters · Remove #fragment · PARTS · QUERY PARAMETERS

### URL Cleaner

On open · URL · CLEAN LINK · Remove all parameters · Remove #fragment · PARTS · QUERY PARAMETERS

### UTM Cleaner

On open · URL · CLEAN LINK · Remove all parameters · Remove #fragment · PARTS · QUERY PARAMETERS

### Query String Builder

On open · Base URL (optional) · Key 1 · Value 1 · Remove parameter 1 · Key 2 · Value 2 · Remove parameter 2 · Add parameter · Encode spaces as +

### Query String Parser

On open · URL · CLEAN LINK · Remove all parameters · Remove #fragment · PARTS · QUERY PARAMETERS

### UTM Link Builder

On open · Website URL · Source * · Medium * · Campaign * · Campaign ID · Term · Content

### HTTP Client

On open · Import cURL · Method · URL · Send · Headers & body · Code · Header 1 name · Header 1 value · Remove header 1 · Add header · No body · JSON · Text · Form

### cURL Converter

On open · Import cURL · Method · URL · Send · Headers & body · Code · cURL · fetch · Axios · HTTPie · Python · Node.js · Go · PHP · IMPORT A CURL COMMAND · Close · curl 'https://api.example.com' -H 'Authorization: Bearer …' · Cancel · Import

### cURL Generator

On open · Import cURL · Method · URL · Send · Headers & body · Code · cURL · fetch · Axios · HTTPie · Python · Node.js · Go · PHP

### fetch() Code Generator

On open · Import cURL · Method · URL · Send · Headers & body · Code · cURL · fetch · Axios · HTTPie · Python · Node.js · Go · PHP

### Axios Code Generator

On open · Import cURL · Method · URL · Send · Headers & body · Code · cURL · fetch · Axios · HTTPie · Python · Node.js · Go · PHP

### HTTPie Command Generator

On open · Import cURL · Method · URL · Send · Headers & body · Code · cURL · fetch · Axios · HTTPie · Python · Node.js · Go · PHP

### HTTP Headers Reference

On open · Search HTTP headers · All · Request · Caching · General · Response · Representation · Security · CORS · Proxy

### Git Command Reference

On open · Search Git commands · All · Start · Everyday · Inspect · Branches · Rewrite · Remote · Save work · Undo · Release · Advanced

### ASCII Table

On open · Search ASCII table · All · Control · Letters · Symbols · Digits

### Gitignore Generator

On open · Download .gitignore · Node.js · Next.js · React (Vite / CRA) · Python · Go · Rust · Java / Gradle / Maven · .NET · Ruby / Rails · PHP / Composer · Swift / Xcode · Android · Terraform · Docker · macOS · Windows · Linux · VS Code · JetBrains IDEs · Vim / Emacs · Your own rules · *.local.json /tmp

### Conventional Commit Builder

On open · Type · feat: a new feature / fix: a bug fix / docs: documentation only / style: formatt… · Scope (optional) · api, ui, pdf · Summary · Body (optional) · Why the change was made… · Breaking change · Issues (optional)

### Git Branch Name Generator

On open · Type · feature / fix / bugfix / hotfix / chore / docs / refactor / release / experiment… · Ticket (optional) · Description

### SemVer Calculator

On open · Version · Compare with · Range · Pre-release id

### SemVer Parser

On open · Version · Compare with · Range · Pre-release id

### GitHub URL Parser

On open · GitHub URL

### SQL INSERT Generator

On open · Dialect · PostgreSQL / MySQL / MariaDB / SQLite / SQL Server · CSV · JSON · Table · Rows per INSERT · CREATE TABLE · Empty → NULL · Open file · Clear · SQL · Download

### SQL IN Clause Generator

On open · Dialect · PostgreSQL / MySQL / MariaDB / SQLite / SQL Server · Column · Auto · 'Always' · Never · Remove duplicates · VALUES (ONE PER LINE) · Open file · Clear · Values (one per line) · SQL · Download

### Mock JSON Generator

On open · Download .json · Field 1 name · Field 1 type · Field 1 empty values · Remove field 1 · Field 2 name · Field 2 type · Field 2 empty values · Remove field 2 · Field 3 name · Field 3 type · Field 3 empty values · Remove field 3 · Field 4 name · Field 4 type · Field 4 min · Field 4 max · Remove field 4 · Field 5 name · Field 5 type · Field 5 options · Remove field 5 · Field 6 name · Field 6 type · Field 6 empty values · Remove field 6 · Add field · ROWS · 10 · 100 · 1,000 · 10,000 · Custom count · New random values · EXPORT · JSON · CSV · SQL · TS

### HTML Formatter

On open · HTML · CSS · Beautify · Minify · 2 · 4 · Tab · Open file · Clear · FORMATTED · Download · Formatted

### HTML Minifier

On open · HTML · CSS · Beautify · Minify · Open file · Clear · MINIFIED · Download · Minified

### CSS Formatter

On open · HTML · CSS · Beautify · Minify · 2 · 4 · Tab · Open file · Clear · FORMATTED · Download · Formatted

### CSS Minifier

On open · HTML · CSS · Beautify · Minify · Open file · Clear · MINIFIED · Download · Minified

### HTML / CSS / JS Playground

On open · Auto-run · Reset · Run · HTML · CSS · JavaScript · HTML code · Clear

### CSS Playground

On open · Auto-run · Reset · Run · HTML · CSS · JavaScript · CSS code · Clear

### JavaScript Playground

On open · Auto-run · Reset · Run · HTML · CSS · JavaScript · JS code · Clear

### Regex Escape

On open · Pattern · new RegExp(…) · TEXT · Open file · Clear · Text · ESCAPED PATTERN · Escaped pattern

### Regex Splitter

On open · Pattern · Flags · Drop empty parts · TEXT · Open file · Clear · Text · PARTS (ONE PER LINE) · Parts (one per line)

### Regex Match Extractor

On open · Pattern · Flags · Capture · Whole match · Unique only · TEXT · Open file · Clear · Text · MATCHES (ONE PER LINE) · Matches (one per line)

### JWT Generator / Signer

On open · Algorithm · HS256 / HS384 / HS512 / RS256 / RS384 / RS512 / PS256 / ES256 / ES384 / EdDSA · Header · Payload · iat = now · exp +1h · exp +1d · exp +30d · nbf = now · Secret

### Subnet / CIDR Calculator

On open · Subnet · Split · Range → CIDR · IPv6 · Convert IP · IPv4 address with prefix or mask

### Subnet Splitter

On open · Subnet · Split · Range → CIDR · IPv6 · Convert IP · IPv4 address with prefix or mask · New prefix

### IP Range to CIDR

On open · Subnet · Split · Range → CIDR · IPv6 · Convert IP · First address · Last address

### IPv6 Calculator

On open · Subnet · Split · Range → CIDR · IPv6 · Convert IP · IPv6 address (optionally /prefix)

### IP Address Converter

On open · Subnet · Split · Range → CIDR · IPv6 · Convert IP · IPv4 address, decimal or hex

### chmod Calculator

On open · Owner Read · Owner Write · Owner Execute · Group Read · Group Write · Group Execute · Others Read · Others Write · Others Execute · setuid · setgid · sticky · Octal · Symbolic · 644 · Files · 755 · Scripts & folders · 600 · Private keys · 700 · Private folders · 775 · Shared folders · 1777 · /tmp · File · Apply a chmod expression · Use · umask

### Code to Image

On open · Export PNG · Code · CODE · Language · Auto-detect (JavaScript) / JavaScript / TypeScript / Python / CSS / HTML / JSON … · Window title · Window controls · Line numbers · STYLE · Theme · Ink / Paper / Midnight / Solar · Sunset · Acid · Ocean · Violet · Mono · Yellow · None · Font size · Padding · Export scale

### Unix Timestamp

On open · Timestamp or date · Auto · s · ms · µs · ns · Now · TIME ZONES · Remove Asia/Calcutta · Remove UTC · Remove America/Los_Angeles · Remove America/New_York · Remove Europe/London · Remove Europe/Berlin · Add time zone · Add · DATE → TIMESTAMP · Date & time · In time zone · Africa/Abidjan / Africa/Accra / Africa/Addis_Ababa / Africa/Algiers / Africa/Asm…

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

### Color Picker

On open · Random · Convert · Harmonies · Scale · Palette generator · Pick color · Color value · Pick a color from the screen · Hue · Saturation · Lightness · Alpha · TINTS · SHADES

### Contrast Checker

On open · Swap · Text color · Text color hex value · Background color · Background color hex value · CLOSEST ACCESSIBLE TEXT COLORS · #335aff meets AA · #002ded meets AAA

### CSS clamp() Generator

On open · Min size · Max size · From viewport · To viewport · Root font size · Preview viewport

### Hex Viewer

On open · Choose file

With a synthetic TXT · Close · Export dump · 45 · 78 · 61 · 6d · 70 · 6c · 65 · 0a · 53 · 63 · 6f · 6e · 64 · 20 · 69 · SEARCH · Search bytes · Auto · Hex · Text · GO TO OFFSET · Offset · Go · BYTES PER ROW · 8 · 16 · 32

### px ⇄ rem / em Converter

On open · Convert · px → rem / em / rem / em → px · Value · Root / parent font size

### Viewport Unit Calculator

On open · Value · Unit · vw / vh / vmin / vmax / px · Viewport width · Viewport height

### 8px Grid Calculator

On open · Value · Grid base

### Golden Ratio Calculator

On open · Size

### Number Base Converter

On open · Number bases · Roman numerals · Number to words · Number · From base · Binary / Base 3 / Base 4 / Base 5 / Base 6 / Base 7 / Octal / Base 9 / Decimal /… · Custom base

### Random String Generator

On open · Password · Passphrase · Random string · Secret key · New · Length · A-z 0-9 · a-z 0-9 · Hex · Digits · Base58 · Custom · How many · MORE

### Secret Key Generator

On open · Password · Passphrase · Random string · Secret key · New · Key size · 128-bit · 192-bit · 256-bit · 384-bit · 512-bit · How many · SAME KEY, OTHER ENCODINGS · MORE

### File Hash / Checksum

On open · Text · Files · Choose files

With a synthetic TXT · Hex · Base64 · Uppercase · Export SHA256SUMS · Expected hash · example.txt 19 B

### 2FA Code Generator (TOTP)

On open · New secret · Secret (Base32) or otpauth:// URI · JBSWY3DPEHPK3PXP · Digits · 6 · 8 · Period · 30 s · 60 s · Algorithm · SHA-1 · SHA-256 · SHA-512

### Key Pair Generator

On open · Generate key pair · Key type · Ed25519 (recommended) / RSA 2048 / RSA 3072 / RSA 4096 / ECDSA P-256 / ECDSA P-384 · Comment · you@laptop

### SSH Key Generator

On open · Generate key pair · Key type · Ed25519 (recommended) / RSA 2048 / RSA 3072 / RSA 4096 / ECDSA P-256 / ECDSA P-384 · Comment · you@laptop

### RSA Key Generator

On open · Generate key pair · Key type · Ed25519 (recommended) / RSA 2048 / RSA 3072 / RSA 4096 / ECDSA P-256 / ECDSA P-384 · Comment · you@laptop

### Open Graph Image (1200×630)

On open · JPG · PNG · FORMAT · Platform size · Round (circle crop, transparent PNG) · PHOTO · Add photo · BACKGROUND · Background style · Color 1 · Color 1 hex value · Color 2 · Color 2 hex value · Color 3 · Color 3 hex value · Color 4 · Color 4 hex value · TEXT · Headline · Subtitle · Left · Center · Card · Dark · None · Text size · Text color · Text color hex value
