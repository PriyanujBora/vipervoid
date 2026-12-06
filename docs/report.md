# JellyKit rebuild · research, implementation and release review

## What we found

JellyKit publishes **546 distinct English tools across 12 tool categories**. The category pages contain 694 memberships because some tools appear in several places. The English sitemap and the deduplicated directory agree on every ID. The public site also has favorites, recent activity, settings, privacy, contact, a sponsored career page and eight navigation languages. The audit opened every English tool in a browser and recorded its initial controls. The inventory includes a second, synthetic-file observation for selected file-led workflows. A recorded label establishes the presence of a control. An independent output check establishes whether an operation works on the tested fixture. [Full inventory and twelve family reports](inventory.md)

The rebuilt workspace has an implementation for each of those 546 IDs. Its main interaction is to open, paste or drop material, inspect the detected type, choose a compatible operation and save a new result. A separate search path accommodates users who already know the tool they need. No account or upload step is involved. [Product brief](product.md) · [Replication plan](replication-plan.md)

## What to borrow and what to improve

| Decision | Product evidence and design consequence | How to tell if it worked |
| --- | --- | --- |
| Put the material first | PDF24’s page model, Squoosh’s before/after workflow and Photopea’s layer stack give different answers to different jobs. Use a thumbnail organizer for PDF, a size comparison for compression and a reversible layer stack for image editing. | Reopen the output and inspect page order, byte count or composited pixels as appropriate. |
| Keep the controls close to the work | Linear’s redesigns emphasize alignment, consistent placements and legible boundaries. The Stageshow upload and Linear examples inform the compact navigation and single intake panel. Local Allo supplies the typography. | Check the actual populated editor at 320 and 1440 CSS pixels, in light and dark themes, including focus, long labels and error recovery. |
| Preserve structure during data cleanup | OpenRefine makes changes inspectable. A CSV user needs to see the affected cells and export the edited values. An identifier such as 0017 must survive a round trip. | Edit a quoted, multiline record, export it and parse it independently. Confirm the edited cell and unchanged identifiers. |
| Build for a phone holding one file | Apple and Android guidance and firsthand feedback from Linear mobile users favor predictable navigation, reachable controls and legible content. The picker, labeled actions and browser Back remain available on narrow screens. | Complete the same receipt, screenshot and JSON tasks on iOS and Android. Record errors, gestures, scroll distance and whether returning preserves work. |
| Earn sharing through repeat use | A colleague can share a tool link, a curated example or a reviewed recipe. People who choose to share a result use a separate file action. | Open a shared URL in an empty browser and inspect it for private content. Cancel the file share and confirm the result is still available. |
| Make privacy verifiable | Bundle fonts, workers, parsers and codecs locally. Keep retained document copies opt-in, and isolate untrusted previews. | Disable the network after the production cache installs, navigate to a previously unopened tool, run it, save the result and inspect requests. |

The [task-by-task benchmark](benchmarks.md) identifies a reference, why it fits, and a comparison fixture for each family. The recommendations are qualitative selections. The [design research](design.md) and [interface guidelines](interface-guidelines.md) trace specific decisions to Linear’s own writing, the Stageshow examples, a designer’s X thread, Reddit critiques, a Linear engineer’s Medium article and interview transcripts. The [mobile guidelines](mobile-ux.md) connect those decisions to platform guidance and the tested layouts.

## What is implemented

One direct comparison used a synthetic invoice ID of `9007199254740993` in the public and rebuilt JSON formatters at phone width. Beautifying on the public site changed its digit sequence. The rebuild preserved the identifier, trailing decimal zeros and Unicode escape spelling. The public UI required opening Details to reach Beautify at this width. The rebuild exposed it on the editor toolbar. [Test procedure and results](benchmarks.md#a-direct-mobile-comparison)

- **Intake and navigation.** File signatures, a bounded text sample and ZIP container inspection inform tool recommendations. Mixed queues, paste, search, filters, favorites, recent tools, theme, settings and an explicit history policy work in the same shell. All eight languages cover the directory. [Workspace and retention](mobile-ux.md) · [Localization coverage](localization.md)
- **Document and media work.** Image and screenshot projects, PDF page organization, local redaction and protection, Office conversion, ZIP inspection and media transformation produce real files. Different operations preserve different aspects of a source. Structural PDF operations preserve page content; raster redaction intentionally removes text objects. [Engine behavior and fidelity](file-engines.md)
- **Data, code and text.** CSV Studio allows editing, profiling and export. JSON Studio combines raw, tree, table and query views. Parsers, worker execution and browser crypto support the corresponding standalone tools. [Data engines and limits](data-engines.md)
- **Everyday work.** Calculators, a live unit converter, editable business documents, QR/barcodes, design generators and social images share the same download, copy and next-action controls. [Everyday tools](everyday-engines.md)
- **Sharing.** Clean links open the same tool with empty input. Sample and recipe links use reviewed IDs. When the browser supports file sharing, the user can intentionally hand an exported file to the OS share sheet. Original files and user-entered parameters stay out of tool URLs. Actual adoption and referral behavior require observation after release. [Sharing scenarios](product.md)

## Evidence and outstanding fidelity work

All 546 catalog routes passed at least one functional outcome check. The per-tool ledger names the passing suites for each ID. Fixtures range from exact strings and arithmetic to independently decoded images, audio and video, PDF structure, editable form behavior and archived bytes. The standalone image suite covers 72 routes. The media suite covers all 41 media routes using synthetic input and native browser recording. [Per-tool outcomes](output-coverage.md) · [Image fixtures](image-output-smoke.md) · [Media fixtures](media-output-fixtures.md)

A browser test clicked every directory item and verified its tool ID, URL and heading. Separate tests exercised representative workflows through downloads, reopened outputs, measured contrast and checked focus restoration. The production privacy fixture used synthetic private text and ran offline. Firefox and WebKit exercised handheld-width layout and selected live edits and exports. The [verification ledger](verification.md) links the commands and identifies what each check establishes.

High-priority remaining validation includes complex Office typography and embedded objects, browser-specific video encoders and real-device capture, very large files, assistive technology speech, and mobile OS save/share dialogs. Photo layers support rectangular masks. Freeform professional masking, specialized JSON query semantics and translation of domain-specific controls remain areas where the reference tools offer broader coverage. The outbound HTTP client is a local composer because transmitting a filled request would violate the privacy requirement. Read the per-engine notes before promising source compatibility for encrypted packages or unrestricted document fidelity. No controlled study has measured a speed multiplier, mobile preference or viral adoption.

For release, start with five repeated jobs: reorder a scanned receipt PDF, resize a screenshot, correct and export a CSV cell, format pasted JSON, and produce an invoice. On the same phone and fixture, compare successful completion, time to a correct output, recoverable mistakes, and what people think a tool link shares. Inspect the downloaded content before treating any time saving as a win. The detailed work packages, dependencies and acceptance cases are in the [replication plan](replication-plan.md).

## Defects found by checking the result

| Input or action | Verified behavior after the fix |
| --- | --- |
| Draw a fractional-pixel blackout box | Every intersecting pixel becomes opaque and black. Pixels outside the rectangle retain their color. [Image output fixtures](image-output-smoke.md) |
| Apply a rotated watermark to a small PDF page | The watermark fits the page and is visible in the saved document. [Workflow fixtures](../scripts/workflow-fixtures.js) |
| Prepare a proforma invoice with 60 items with a unit rate of USD 0.335 and a quantity of three each | Each line rounds to USD 1.01. The saved three-page invoice contains the last item and a total of USD 60.60. [Business document fixture](../scripts/test-business.mjs) |
| Remove silence from a recording with short quiet ends and a long internal pause | Full removal and endpoint-only trimming yield distinct, measured durations. [Media output fixtures](media-output-fixtures.md) |
| Reorder two images, add a third and export the batch | Adding a file preserves prior order and filename settings. The reopened ZIP contains the chosen files in the chosen order. [Batch editor fixture](../scripts/test-batch.mjs) |

