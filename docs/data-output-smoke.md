# Supplemental Data, Developer, Text and Security output checks

The Chromium registry suite verified **145 distinct route IDs** outside the file-free fixture set. The two suites share zero IDs. The supplemental run recorded zero attempted outbound requests and zero uncaught browser errors.

| Catalog category | Total memberships | File-free fixture IDs | Additional fixture IDs | Remaining in these two suites |
| --- | ---: | ---: | ---: | ---: |
| Data | 38 | 13 | 25 | 0 |
| Developer | 134 | 31 | 98 | 5 |
| Text | 68 | 44 | 21 | 3 |
| Security | 36 | 0 | 27 | 9 |

Some IDs belong to several categories. The category rows count memberships and the 145 total counts each route once.

## Evidence

- Tabular and structured fixtures compare parsed records, delimiter changes, typed and nested JSON, formula-safe exports, statistical values, chart structure, JSON Schema properties, and known SQL output.
- Developer and text fixtures compare literal outputs, inspect parsed XML and HTML, check recovered UTF-8 bytes, verify representative HTTP code snippets without sending requests, measure image output dimensions, and use known schedule, address and normalization examples.
- Security fixtures use known SHA-256 and RFC 6238 values, independently sign and verify JWTs with Web Crypto, exercise exact file and text round trips, and reject a wrong password. RSA and ECDSA fixture keys sign and verify a fixed message. The Ed25519 fixture reads the generated OpenSSH archive, extracts the seed and public key from the binary envelope, and verifies a signature using an independently reconstructed key.

## Scope

These fixtures establish specific output behavior. They leave media archives, PDF operations, image metadata removal and image redaction to the relevant media suites. The 17 IDs outside these two suites are remove-metadata, image-redact, favicon-generator, app-icon-generator, sprite-sheet-generator, pdf-to-text, pdf-remove-metadata, pdf-redact, text-to-pdf, markdown-to-pdf, html-to-pdf, pdf-unlock, pdf-protect, pdf-change-password, pdf-restrict, og-image-maker and exif-remover.

## Reproduction

Run node scripts/test-data-output-catalog.mjs with Chromium installed. Set BROWSER_CHANNEL to select a browser channel or BROWSER_EXECUTABLE to choose its executable. Set DATA_SMOKE_REPORT to an output path for machine-readable evidence. The script imports the live registry from local Vite. For the JavaScript interpreter fixture it fulfills the Vite development URL with the installed QuickJS release-sync Wasm asset. The separate production browser smoke checks the actual built asset loading path.
