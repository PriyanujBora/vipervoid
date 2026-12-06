# Mobile JavaScript and offline packages

The 4 December editor integration build has a 33.12 MiB complete offline package across 441 static assets. The measurements below describe earlier builds. Current editor checks and evidence are listed in the [project handoff](../HANDOFF.md).

The catalogue keeps its synchronous route IDs and descriptors. A tool downloads its custom editor when opened. Deferred editor code mounts only while that tool is still active. ZIP packaging and extraction, and text and JSON diff processors, load their libraries when a job needs them. The workbench can render and search the catalogue before those editor and parser chunks arrive.

## Browser measurement

On December 4, 2026, Chromium opened isolated baseline and revised Vite builds in fresh 390 × 844 contexts. The measurement recorded successful local JavaScript responses through the initial workspace load, then clicked JSON Formatter and counted any additional JavaScript requested before its source editor was ready. The offline package was excluded from both startup measurements. Raw bytes are browser response bodies. Gzip bytes are the same bodies compressed separately with Node zlib to estimate compressed delivery. Actual transfer depends on the host and browser cache.

| JavaScript | Baseline | Revised isolated build |
| --- | ---: | ---: |
| Workspace raw | 829,432 B | 710,469 B |
| Workspace gzip estimate | 294,964 B | 251,949 B |
| First JSON Formatter raw increment | 0 B | 31,241 B |
| First JSON Formatter gzip increment | 0 B | 12,338 B |

The initial workspace request total fell by approximately 14.3% raw and 14.6% compressed. JSON Formatter’s first opening fetches its editor. Its cumulative gzip estimate is approximately 10.4% lower than the baseline. Other tools can have different first-open costs. Larger optional chunks still carry codecs, PDF processing and office dependencies. This test measures code request bytes under a mobile viewport. It leaves startup time on a physical device and CPU profiling to a separate measurement.

## Offline download

The integrated production build includes the visual crop controls, batch queues, photo effects, video timeline and local AVIF encoder. A second measurement against the same baseline recorded 718,249 raw JavaScript bytes for the home screen and a 254,823-byte gzip estimate. The integrated home screen used 13.6% fewer estimated compressed bytes than the baseline. Opening JSON Formatter added 12,335 estimated compressed bytes, leaving the cumulative total 9.4% below baseline. The encoder and other heavy processing dependencies load separately. The full offline manifest listed 17,685,960 static bytes, approximately 16.9 MiB. To repeat the integrated comparison, pass `.audit/dist-performance/before dist` to the measurement script below.

Standard connections still download the offline package in the background after the page loads. When the browser reports Save-Data or a reduced-data media preference, the workspace waits for **Download offline tools** in Settings. Settings shows remaining package bytes based on the assets in this version’s offline cache. It reports static file size, which may differ from compressed network transfer. The isolated build is approximately 13.5 MiB when none of its assets are cached. If the download stops, successfully cached files remain available for Retry. The service worker can then reopen catalogue routes and deferred editors offline. Keeping all tools ready offline requires a much larger package than the initial workspace download.

The service worker owns package downloads and keeps each installation alive while its asset requests complete. Hard navigation while a PDF character-map response was streaming reproduced WebKit load errors with document-owned downloads. The regression test delays character-map bodies, navigates while a response is in flight, and checks for uninterrupted downloads, browser exceptions, and a working lazy editor offline. It passed in Chromium, WebKit and Firefox. The reduced-data check injects a temporary WASM failure during service worker installation and verifies that retry uses the partial cache and enables offline use.

## Reproduce

Using the two isolated builds in `.audit/dist-performance`:

```powershell
node scripts/measure-initial-load.mjs .audit/dist-performance/before .audit/dist-performance/final
$env:OUT_DIR = '.audit/dist-performance/final'
node scripts/test-shell.mjs --production
node scripts/test-reduced-data.mjs
node scripts/test-offline-navigation.mjs webkit firefox chromium
node scripts/test-catalog-navigation.mjs --production
```

The suite accepts `BROWSER_CHANNEL` or `BROWSER_EXECUTABLE`. Set `PERFORMANCE_REPORT` to a local path to keep raw, gzip and per-asset measurement details. Navigation tests wait for deferred editor mounting before checking each route.

