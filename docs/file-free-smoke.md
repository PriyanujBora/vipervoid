# File-free catalog smoke test

```powershell
node scripts/test-file-free-catalog.mjs
```

The harness starts a loopback Vite server and an isolated Chromium context set to UTC and `en-US`. Set `BROWSER_CHANNEL=msedge` to use installed Edge or set `BROWSER_EXECUTABLE` to a Chromium executable. Set `SMOKE_REPORT` to a local path for a JSON report with each assertion and skipped route ID. All fixtures are synthetic and pass `files: []` to the registered processor. The harness rejects unexpected external requests and uncaught browser errors.

## Measured coverage

December 4, 2026. The suite exercised 150 of 546 registered routes through 160 assertions, including expected rejections and structured invalid-input results. All 160 assertions passed. There were no unexpected external requests or uncaught browser errors.

| Fixture family | Assertions passed |
| --- | ---: |
| Arithmetic | 22 / 22 |
| Unit conversion | 9 / 9 |
| Date and time calculations | 12 / 12 |
| Business calculators | 31 / 31 |
| Design output | 26 / 26 |
| Text processing | 45 / 45 |
| Structured data | 15 / 15 |

Assertions check known numeric and text results, required JSON properties, or expected validation errors. Export cases also verify MIME type, a filename extension and text structure where applicable. The QR fixture decodes a 160 × 160 PNG and checks its signature. The fixtures exercise known-value paths, such as a zero-interest repayment schedule, year-boundary ISO weeks, decimal versus binary units, Unicode graphemes, precision-preserving JSON, CSS declarations, SVG export and CSV/TSV conversion.

## Routes outside this run

| Reason | Routes |
| --- | ---: |
| Requires a file fixture | 176 |
| No assertion fixture selected in this suite | 125 |
| Interactive editor or no stable standalone fixture selected | 45 |
| Security and credential workflows have separate checks | 36 |
| Live, time-dependent or random behavior | 10 |
| Hardware, OS capability, permission or external context | 4 |
| **Total skipped** | **396** |

The count measures processor entry points and selected results. Interactive editors, rendered controls, physical devices, file-loaded workflows, output fidelity and cross-browser behavior are covered separately where documented. The shell browser regression specifically checks that whitespace-only input, including a leading newline, survives navigation into Whitespace Visualizer and produces the expected symbols.

The [file-loaded catalog smoke test](file-loaded-smoke.md) adds 60 distinct processor routes, with browser-generated inputs and assertions on reopened outputs.
