# Security feature inventory

The table links to each original tool. The control sample records visible labels from a clean browser session before supplying a file. Additional states can appear after import. “Registered” identifies a callable implementation in this build. Fixture labels identify routes exercised by the broad result audits. For other focused checks and remaining control-level evidence, see the [verification ledger](../verification.md).

| Source feature | Source evidence and visible controls | Local implementation and acceptance |
| --- | --- | --- |
| [Image Metadata](https://jellykit.site/tools/image-metadata/) | Choose file | **Passed Reopened file, Data, code and text fixture.** Inspect image dimensions and available EXIF tags. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Remove Metadata](https://jellykit.site/tools/remove-metadata/) | Choose files | **Passed Image output fixture.** Strip common text and location metadata from JPEG, PNG and WebP without re-encoding pixels. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [Blur & Redact](https://jellykit.site/tools/image-redact/) | Choose file | **Passed Reopened file, Image output fixture.** Cover or blur a rectangular image region. Decode locally, preserve orientation, apply the named operation to a new surface and write the selected format. Reopen output to inspect pixel values, alpha, dimensions and byte signature. |
| [Remove PDF Metadata](https://jellykit.site/tools/pdf-remove-metadata/) | Choose file | **Passed Reopened file fixture.** Remove the document information dictionary and catalog XMP metadata. Read or edit the specific object type that the tool names. Use a small file with known metadata, fonts and embedded objects and inspect the saved document independently. |
| [Redact PDF (secure)](https://jellykit.site/tools/pdf-redact/) | Choose file | **Passed Workflows, File studios fixture.** Rebuild a PDF from redacted pixels, with an optional reconstructed selection layer on unmarked pages. Rebuild each affected page from rendered pixels and discard original objects. Extract content from the exported bytes and search for the removed fixture token. |
| [Unlock PDF](https://jellykit.site/tools/pdf-unlock/) | Choose file | **Passed Production workflows fixture.** Make an unencrypted copy using the current password. Use a browser encryption engine, accept the authorized password in memory, and independently reopen with old and new credentials. Inspect the permission bits. |
| [Protect PDF](https://jellykit.site/tools/pdf-protect/) | Choose file | **Passed Production workflows fixture.** Create an AES-256 encrypted PDF with an opening password. Use a browser encryption engine, accept the authorized password in memory, and independently reopen with old and new credentials. Inspect the permission bits. |
| [Change PDF Password](https://jellykit.site/tools/pdf-change-password/) | Choose file | **Passed Production workflows fixture.** Replace the opening password and save a new encrypted copy. Use a browser encryption engine, accept the authorized password in memory, and independently reopen with old and new credentials. Inspect the permission bits. |
| [Restrict PDF Permissions](https://jellykit.site/tools/pdf-restrict/) | Choose file | **Passed Production workflows fixture.** Set viewer-enforced printing, editing and copying permissions. Use a browser encryption engine, accept the authorized password in memory, and independently reopen with old and new credentials. Inspect the permission bits. |
| [JWT Decoder](https://jellykit.site/tools/jwt-decoder/) | ENCODED TOKEN · Sample · Clear · JWT · HEADER · PAYLOAD | **Passed Data, code and text fixture.** Decode claims and optionally verify an HMAC signature. Use browser cryptography and explicit encodings. Use known-answer vectors, reject corrupted material, verify round-trip where relevant and inspect storage and network for the input marker. |
| [Base64 Encoder](https://jellykit.site/tools/base64/) | Text · File · Encode · Decode · URL-safe (base64url) · Use output as input | **Passed Data, code and text fixture.** Encode text or binary files to Base64 or a data URL. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Hash Generator](https://jellykit.site/tools/hash-generator/) | Text · Files · INPUT TEXT · Clear · Text to hash · Hex | **Passed Data, code and text fixture.** Compute or verify SHA-family digests and HMACs in three encodings. Use browser cryptography and explicit encodings. Use known-answer vectors, reject corrupted material, verify round-trip where relevant and inspect storage and network for the input marker. |
| [UUID Generator](https://jellykit.site/tools/uuid-generator/) | Copy all · Export · Version · v4 · random · v7 · time-ordered · Nano ID | **Passed Data, code and text fixture.** Generate random UUID v4 or time-ordered UUID v7 values. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [URL Cleaner](https://jellykit.site/tools/url-cleaner/) | URL · CLEAN LINK · Copy clean link · Remove all parameters · Remove #fragment · PARTS | **Passed Data, code and text fixture.** Remove tracking parameters and UTM tags from one URL per line. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [JWT Generator / Signer](https://jellykit.site/tools/jwt-generator/) | Algorithm · HS256 / HS384 · Header · Payload · iat = now · exp +1h | **Passed Data, code and text fixture.** Sign a JSON claims object with an HMAC secret or a supplied asymmetric private key. Use browser cryptography and explicit encodings. Use known-answer vectors, reject corrupted material, verify round-trip where relevant and inspect storage and network for the input marker. |
| [Random String Generator](https://jellykit.site/tools/random-string/) | Password · Passphrase · Random string · Secret key · Copy · New | **Passed Data, code and text fixture.** Generate secure random strings from a preset or editable character set. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [Secret Key Generator](https://jellykit.site/tools/secret-generator/) | Password · Passphrase · Random string · Secret key · Copy · New | **Passed Data, code and text fixture.** Generate secret random key material in hex, Base64 or Base64URL. Use browser cryptography and explicit encodings. Use known-answer vectors, reject corrupted material, verify round-trip where relevant and inspect storage and network for the input marker. |
| [File Hash / Checksum](https://jellykit.site/tools/file-hash/) | Text · Files · Choose files | **Passed Data, code and text fixture.** Calculate a SHA digest and compare it with an expected checksum. Use browser cryptography and explicit encodings. Use known-answer vectors, reject corrupted material, verify round-trip where relevant and inspect storage and network for the input marker. |
| [2FA Code Generator (TOTP)](https://jellykit.site/tools/totp-generator/) | New secret · Secret (Base32) or otpauth:// URI · JBSWY3DPEHPK3PXP · Digits · 6 · 8 | **Passed Data, code and text fixture.** Show live authenticator codes and create setup QR codes from a Base32 secret or otpauth URI. Use browser cryptography and explicit encodings. Use known-answer vectors, reject corrupted material, verify round-trip where relevant and inspect storage and network for the input marker. |
| [Key Pair Generator](https://jellykit.site/tools/key-pair-generator/) | Generate key pair · Key type · Ed25519 (recommended) / RSA 2048 · Comment · you@laptop | **Passed Data, code and text fixture.** Generate Ed25519, RSA or ECDSA key pairs in PEM, JWK or SSH public format. Use browser cryptography and explicit encodings. Use known-answer vectors, reject corrupted material, verify round-trip where relevant and inspect storage and network for the input marker. |
| [SSH Key Generator](https://jellykit.site/tools/ssh-key-generator/) | Generate key pair · Key type · Ed25519 (recommended) / RSA 2048 · Comment · you@laptop | **Passed Data, code and text fixture.** Generate native OpenSSH public and private keys in a ZIP. Use browser cryptography and explicit encodings. Use known-answer vectors, reject corrupted material, verify round-trip where relevant and inspect storage and network for the input marker. |
| [RSA Key Generator](https://jellykit.site/tools/rsa-key-generator/) | Generate key pair · Key type · Ed25519 (recommended) / RSA 2048 · Comment · you@laptop | **Passed Data, code and text fixture.** Generate RSA public and private keys in PEM or JWK. Use browser cryptography and explicit encodings. Use known-answer vectors, reject corrupted material, verify round-trip where relevant and inspect storage and network for the input marker. |
| [Text Redactor](https://jellykit.site/tools/text-redactor/) | Email addresses (1) · Phone numbers (1) · Payment card numbers (1) · IBANs (1) · IP addresses (1) · URLs | **Passed Data, code and text fixture.** Replace detected emails, phone numbers, card numbers and literal names or terms. Keep original text available and generate a separate result. Test a multilingual fixture with emoji, blank lines, escaping and repeated values. Confirm copy and file export. |
| [Encrypt Text](https://jellykit.site/tools/encrypt-text/) | Encrypt · File · Text · Decrypt · Text to encrypt · Password | **Passed Data, code and text fixture.** Produce an authenticated AES-256-GCM message protected with a password. Use browser cryptography and explicit encodings. Use known-answer vectors, reject corrupted material, verify round-trip where relevant and inspect storage and network for the input marker. |
| [Decrypt Text](https://jellykit.site/tools/decrypt-text/) | Decrypt · File · Text · Encrypt · Encrypted text (Base64) · Password | **Passed Data, code and text fixture.** Open a password-protected message created with Encrypt Text. Use browser cryptography and explicit encodings. Use known-answer vectors, reject corrupted material, verify round-trip where relevant and inspect storage and network for the input marker. |
| [File Inspector](https://jellykit.site/tools/file-inspector/) | Choose file | **Passed Data, code and text fixture.** Inspect file signatures, checksum, size, media type and header bytes. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [Encrypt File](https://jellykit.site/tools/encrypt-file/) | Encrypt · File · Text · Decrypt · Choose file · Password | **Passed Data, code and text fixture.** Encrypt a file with AES-256-GCM and a password-derived key. Use browser cryptography and explicit encodings. Use known-answer vectors, reject corrupted material, verify round-trip where relevant and inspect storage and network for the input marker. |
| [Decrypt File](https://jellykit.site/tools/decrypt-file/) | Decrypt · File · Text · Encrypt · Choose file · Password | **Passed Data, code and text fixture.** Authenticate and restore a file encrypted by this workspace. Use browser cryptography and explicit encodings. Use known-answer vectors, reject corrupted material, verify round-trip where relevant and inspect storage and network for the input marker. |
| [Password Generator](https://jellykit.site/tools/password-generator/) | Password · Passphrase · Random string · Secret key · Copy · New | **Passed Data, code and text fixture.** Generate uniform random passwords with configurable character groups and entropy. Use browser cryptography and explicit encodings. Use known-answer vectors, reject corrupted material, verify round-trip where relevant and inspect storage and network for the input marker. |
| [Passphrase Generator](https://jellykit.site/tools/passphrase-generator/) | Password · Passphrase · Random string · Secret key · Copy · New | **Passed Data, code and text fixture.** Generate random, pronounceable adjective–noun passphrase segments. Use browser cryptography and explicit encodings. Use known-answer vectors, reject corrupted material, verify round-trip where relevant and inspect storage and network for the input marker. |
| [EXIF Viewer](https://jellykit.site/tools/exif-viewer/) | Choose file | **Passed Data, code and text fixture.** Inspect image dimensions and available EXIF tags. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [EXIF Remover](https://jellykit.site/tools/exif-remover/) | Choose files | **Passed Image output fixture.** Strip common text and location metadata from JPEG, PNG and WebP without re-encoding pixels. Translate the named operation into an explicit input and output contract. Compare a known positive fixture and an invalid case, then exercise the actual copy or download control. |
| [Token Inspector](https://jellykit.site/tools/jwt-inspect/) | ENCODED TOKEN · Sample · Clear · JWT · HEADER · PAYLOAD | **Passed Data, code and text fixture.** Inspect a JWT’s claims, validity times and optional HMAC signature. Use browser cryptography and explicit encodings. Use known-answer vectors, reject corrupted material, verify round-trip where relevant and inspect storage and network for the input marker. |
| [Random Hex Generator](https://jellykit.site/tools/random-hex/) | Password · Passphrase · Random string · Secret key · Copy · New | **Passed Data, code and text fixture.** Generate securely randomized hexadecimal bytes. Use browser cryptography and explicit encodings. Use known-answer vectors, reject corrupted material, verify round-trip where relevant and inspect storage and network for the input marker. |
| [Random Base64 / Key Generator](https://jellykit.site/tools/random-base64/) | Password · Passphrase · Random string · Secret key · Copy · New | **Passed Data, code and text fixture.** Generate random bytes in Base64, Base64URL or hex. Use browser cryptography and explicit encodings. Use known-answer vectors, reject corrupted material, verify round-trip where relevant and inspect storage and network for the input marker. |
| [PIN Generator](https://jellykit.site/tools/pin-generator/) | Password · Passphrase · Random string · Secret key · Copy · New | **Passed Data, code and text fixture.** Generate secure decimal PINs with leading zeros allowed. Use browser cryptography and explicit encodings. Use known-answer vectors, reject corrupted material, verify round-trip where relevant and inspect storage and network for the input marker. |

## Observed controls by tool

These are functional labels grouped from the reference interface. Repeated navigation, copy buttons, sample values and article headings are omitted. The second sample appears only where the fixture exposed a different state. A label records an affordance, and output correctness still requires a test.

### Image Metadata

On open · Choose file

With a synthetic PNG · Close · Remove metadata & download

### Remove Metadata

On open · Choose files

With a synthetic PNG · Clear · Download

### Blur & Redact

On open · Choose file

With a synthetic PNG · Undo · Redo · Close · Export · Select & move · Blur · Pixelate · Black box · HOW IT WORKS · AREAS (0)

### Remove PDF Metadata

On open · Choose file

With a synthetic PDF · Close · Metadata · Remove metadata · Size analysis

### Redact PDF (secure)

On open · Choose file

With a synthetic PDF · Previous page · Next page · Close · Export redacted PDF · FIND & REDACT · Text to redact · Mark · THIS PAGE · 0 · EXPORT · Resolution of redacted pages · 150 DPI · 200 · 300 · Flatten every page (removes all text, links and hidden data)

### Unlock PDF

On open · Choose file

With a synthetic PDF · Close · Unlock & download

### Protect PDF

On open · Choose file

With a synthetic PDF · Close · Protect & download

### Change PDF Password

On open · Choose file

With a synthetic PDF · Close · Protect & download

### Restrict PDF Permissions

On open · Choose file

With a synthetic PDF · Close · Restrict & download

### JWT Decoder

On open · ENCODED TOKEN · Sample · Clear · JWT · HEADER · PAYLOAD

### Base64 Encoder

On open · Text · File · Encode · Decode · URL-safe (base64url) · Use output as input · TEXT · Clear · Input · BASE64 · Output

### Hash Generator

On open · Text · Files · INPUT TEXT · Clear · Text to hash · Hex · Base64 · Uppercase · HMAC · Expected hash

### UUID Generator

On open · Export · Version · v4 · random · v7 · time-ordered · Nano ID · How many · Uppercase · Hyphens · Braces · Regenerate · UUIDS · Generated UUIDs · INSPECT A UUID · UUID to inspect

### URL Cleaner

On open · URL · CLEAN LINK · Remove all parameters · Remove #fragment · PARTS · QUERY PARAMETERS

### JWT Generator / Signer

On open · Algorithm · HS256 / HS384 / HS512 / RS256 / RS384 / RS512 / PS256 / ES256 / ES384 / EdDSA · Header · Payload · iat = now · exp +1h · exp +1d · exp +30d · nbf = now · Secret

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

### Text Redactor

On open · Email addresses (1) · Phone numbers (1) · Payment card numbers (1) · IBANs (1) · IP addresses (1) · URLs · US Social Security numbers · Replace with · █████ · [EMAIL] · •••• 4242 · INPUT · Open file · Clear · Input · REDACTED · Download · Redacted · Also redact these words or names (one per line)

### Encrypt Text

On open · Encrypt · File · Text · Decrypt · Text to encrypt · Password · Show password · Confirm password

### Decrypt Text

On open · Decrypt · File · Text · Encrypt · Encrypted text (Base64) · Password · Show password

### File Inspector

On open · Choose file

With a synthetic TXT · example.txt · Close · FILE · TEXT · FIRST 512 BYTES

### Encrypt File

On open · Encrypt · File · Text · Decrypt · Choose file · Password · Show password · Confirm password

With a synthetic TXT · Remove

### Decrypt File

On open · Decrypt · File · Text · Encrypt · Choose file · Password · Show password

With a synthetic TXT · Remove · Confirm password

### Password Generator

On open · Password · Passphrase · Random string · Secret key · New · Length · Lowercase a–z · Uppercase A–Z · Digits 0–9 · Symbols !@# · Avoid look-alikes (Il1O0) · How many · MORE

### Passphrase Generator

On open · Password · Passphrase · Random string · Secret key · New · Words · Separator · Capitalize words · Add a digit · How many · MORE

### EXIF Viewer

On open · Choose file

### EXIF Remover

On open · Choose files

### Token Inspector

On open · ENCODED TOKEN · Sample · Clear · JWT · HEADER · PAYLOAD

### Random Hex Generator

On open · Password · Passphrase · Random string · Secret key · New · Length · A-z 0-9 · a-z 0-9 · Hex · Digits · Base58 · Custom · How many · MORE

### Random Base64 / Key Generator

On open · Password · Passphrase · Random string · Secret key · New · Key size · 128-bit · 192-bit · 256-bit · 384-bit · 512-bit · How many · SAME KEY, OTHER ENCODINGS · MORE

### PIN Generator

On open · Password · Passphrase · Random string · Secret key · New · Length · A-z 0-9 · a-z 0-9 · Hex · Digits · Base58 · Custom · How many · MORE
