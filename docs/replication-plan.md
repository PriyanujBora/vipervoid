# Replication and release plan

## Scope of comparison

Use the canonical English tool ID as the unit of discovery and the individual input, control and export behavior as the unit of parity. A catalog count alone cannot prove equivalent operation. A shareable tool route, a PDF processor and a page organizer can all be implemented while still missing the original editor's after-import controls. The source snapshot, category memberships, local registration and per-family acceptance criteria are in the [feature inventory](inventory.md). Each row links back to its original page.

The public site serves its outer pages before JavaScript builds the editor. The audit therefore combines the sitemap, category cards, per-page metadata, a rendered control inventory and, for file-driven tools, a second pass with small synthetic files. Capture the state in which the feature appears. For a picker-only first screen, inspect again after choosing a file. For a PDF form control, use a form-bearing PDF. Distinguish a claim made by the source from something exercised in our implementation.

## Work packages and exit conditions

| Work package | Dependencies and implementation | Evidence needed to close |
| --- | --- | --- |
| Intake and local workspace | Unify picker, paste and drop. Inspect headers and a bounded text sample, handle mixed selections, retain original files, and offer tools from the local registry. | PDF with the wrong extension, misplaced MIME label, empty file, text paste inside a field, and mixed PNG/PDF selection. Back and refresh have explicit semantics. |
| Catalog and navigation | Preserve each original ID and all category memberships. Use real links, category and input filters, keyboard access, Favorites, Recent, Settings and clear storage. | Every directory item opens its intended heading. Browser back restores the preceding location. A bookmarked tool works in a fresh profile and in the installed offline app. |
| Images and design | Share decoding and encoding while preserving the distinct operation, controls and safe defaults of each route. Design the photo layer stack and screenshot framing as bespoke editors. | Reopen the actual PNG/JPEG/WebP/GIF/SVG/ICO. Compare dimensions, alpha, frame delays, crop, orientation and output format. Resize on a phone without obscuring the preview. |
| PDF | Use PDF.js for display, pdf-lib for object-preserving assembly and a worker-hosted qpdf for encryption and permissions. The source's editing, conversion and privacy promises each need independent fixtures. | Mixed page sizes, rotated page, embedded text, attachments, a form PDF, password round trip and multi-page redaction. Verify selectable text, page order and absence of redacted material. |
| Tabular and structured data | Establish a single CSV parse/export model and a structured JSON tree. Studios expose selection, profile, transforms, errors, preview and export. Standalone tools configure specific operations. | Golden datasets with multiline fields, misleading numeric-looking IDs, duplicate headings, Unicode, malformed input and unsupported syntax. Export/reparse without value loss. |
| Developer, security and text | Share UTF encodings, parser defaults, bounded regex workers and Web Crypto primitives. Treat a decode, verify or generate action as a separate operation. Render untrusted previews in isolation. | Known vectors and wrong keys. Cancel an expensive task. Confirm that source HTML, SVG, Markdown, JavaScript and pasted URLs generate zero outgoing input-bearing requests. |
| Files and media | Inspect headers and archive members before copying. Decode audio to PCM for edits, keep video/audio codec capability checks local, release tracks and per-job resources on exit. | Archive with conflicting paths, real playable media with matching metadata, denied device permission, cancellation mid-capture, codec unavailable and two consecutive runs. |
| Utilities, business and social | Compose labeled field-driven tools around common math, time, printable document and image engines. Keep personal or secret values out of URLs. | Calendar and timezone edge cases, zero interest, editable billable line items, paginated Unicode invoices, QR round-trip and exported platform image dimensions. |
| Local retention and offline | Static bundles, bundled fonts and local decoder assets. Cache versioned app assets; opt-in file copies live separately from the cache. | Fresh load over a static host, offline hard reload, first use of a previously unopened codec offline, upgrade, revoke retention and clear data. No result or source in HTTP traffic. |
| Visual and mobile QA | Review the actual interface on compact and full widths in light, dark and RTL. Provide keyboard alternatives to drag, proper focus after dialogs and touch-sized affordances. | Screenshot review at 320/390/768/1440 CSS pixels, zoom, long translated labels, virtual keyboard, VoiceOver/TalkBack and real Safari/Chrome handset runs. |
| Sharing and release | Offer a clean tool URL and reviewed presets. The recipient opens a useful empty tool or synthetic example. Ask for explicit share intent on produced files. | Share-sheet cancel, unavailable API, clipboard fallback and a fresh user profile. Inspect the entire link for names, queries, pasted material and private options. |

## Control-specific comparison protocol

1. Choose the source and local route for the same task. Record the browser, locale, fixture and viewport. For tools with several input modes, record one case per mode.
2. Trace the primary action and its reverse or reset action. Change one option at a time. Keep the result, inspect it independently and compare the precise effect with the label.
3. Run the operation twice with different settings, then switch routes while a job is in progress. The newest result must belong to the current tool and input. Leaving a recorder must turn off hardware access.
4. Test leaving an error state. Empty, damaged or incompatible input should leave the user at their material with a specific recovery action.
5. Mark each observed behavior as implemented and evidenced, implemented but unverified, intentionally different with rationale, or missing. Preserve gaps beside the associated family. Validate outputs first on a small, inspectable fixture, then stress memory and responsiveness with a larger file.

## Intentional differences

The original includes an outbound sponsored career opportunity and visit analytics. The rebuild attributes the external career destination and avoids publishing the source author's identity as our support contact. The client-only requirement excludes analytics and transmission of entered data through an HTTP client. A local request composer can inspect/export a request and inspect a supplied example response. A real HTTP send cannot satisfy the zero-transmission invariant. This is a product constraint with a visible consequence, not an unverified implementation claim. [Source privacy](https://jellykit.site/privacy/) · [Career](https://jellykit.site/career/)

## What would justify a superiority claim

Collect baseline task recordings from actual phones for a receipt, photo, CSV, pasted JSON and invoice. Record whether export succeeded, the number of context switches, time to an accurate preview, output correctness, error recovery and the user's understanding of privacy. Compare distributions on the same devices and files. A faster appearance of the landing page cannot compensate for a broken export or a hidden page-selection control. The competitor-specific hypotheses are described in the [benchmark report](benchmarks.md).
