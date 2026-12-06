# Remaining standalone output checks

The supplemental Chromium suite verified **Font Pairing** and **SVG Inspector** through the local Vite registry. Both checks passed with zero attempted outbound requests and zero uncaught browser errors. The machine-readable evidence is .audit/remaining-output-smoke.json.

- **Font Pairing** decodes the exported PNG, checks the selected paper color and visible ink in both text bands, and verifies that changing only the heading family changes the heading pixels while preserving the body pixels.
- **SVG Inspector** verifies physical and viewBox dimensions, source tag counts, and the reported external reference. Its sanitized preview retains a usable local gradient and discards the external reference and active markup.

## Union reconciliation

The HTTP Client mock workflow, JSON Studio, CSV Studio, and the other standalone utility routes were already checked in the supplemental data or workflow suites. The remaining Design route, Font Inspector, was checked by the [separate browser smoke](../scripts/smoke-design.mjs). Other independent scripts verify the [ten business document routes](../scripts/test-business.mjs), [Word and PowerPoint conversion](../scripts/test-office.mjs), and [production PDF security operations](../scripts/test-production.mjs).

The independent outcome reports cover all 546 routes, including the corrected silence-removal processor. [Per-tool evidence](output-coverage.md)

## Reproduction

Run node scripts/test-remaining-output-catalog.mjs with Chromium installed. Set BROWSER_CHANNEL to select a browser channel or BROWSER_EXECUTABLE to choose an executable. Set REMAINING_SMOKE_REPORT to override the report path. This command uses local Vite and does not need a production rebuild.
