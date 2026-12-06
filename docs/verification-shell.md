# Shell verification

Run the browser checks with an installed Chrome or Edge and the project's dependencies.

```powershell
node scripts/test-shell.mjs
node scripts/test-catalog-navigation.mjs
node scripts/test-shell-accessibility.mjs
npm run build
node scripts/test-shell.mjs --production
```

The harness defaults to the installed Playwright `chrome` channel. Set `BROWSER_CHANNEL=msedge` for Edge or set `BROWSER_EXECUTABLE` to an absolute executable path. `OUT_DIR` selects a custom build directory for the production check. Each run starts its own loopback server and an empty browser context.

## Coverage

- Workspace reflow at 320, 390, 768 and 1440 CSS pixels, the locally loaded Allo font, mobile menu, collapsible desktop sidebar, and Arabic right-to-left navigation.
- Public catalog coverage through the actual visible search and links. The navigation test clicks all 546 unique source tool IDs, checks each target’s URL and heading ID and title, returns via the local catalog link, and fails on browser or custom editor initialization errors.
- Pasted JSON discovery, localized title search with English fallback, input type and alphabetical sort controls, actual custom JSON Studio formatting and copying, a direct file drop into the studio, favorites, copied tool-only links, allowed versus unknown sample IDs, and the sort-to-minify recipe using its actual tools.
- An edited CSV Studio cell is included in the exported result, using synthetic rows and the working table controls.
- Markdown rendered in a sandboxed frame with an attempted remote image. The request audit checks that no request goes beyond the local origin or blob URLs and that test inputs and filenames stay out of request URLs and bodies.
- Synthetic PDF signature detection with an incorrect name and MIME, metadata arriving while a password field is focused, file reorder, actual PDF merge verified by parsing the resulting bytes, and native Share through a controlled stub. The stub checks that the share payload contains only the output file and that cancel preserves Download.
- Recent-file copy opt-in, reload, reopening the saved bytes, downgrade to metadata, and clearing the history. The production run also warms the service worker, simulates offline, reloads a deep-linked sample, runs its tool and switches to French titles while disconnected.

Headless viewport tests exercise responsive browser layout. They do not measure real touch ergonomics, validate the system share sheet, or represent compatibility tests on physical phones.

See the separate [populated accessibility checks](accessibility.md) for keyboard focus behavior, selected contrast measurements, and light and dark screenshots.

The [file-free catalog smoke test](file-free-smoke.md) records registry-level fixture assertions and the reasons each untested route was skipped.

The [file-loaded catalog smoke test](file-loaded-smoke.md) adds browser-generated image, PDF, ZIP and WAV fixtures with result-specific assertions.

The [mobile load and offline package report](load-performance.md) records initial JavaScript, the deferred editor cost, and reduced-data offline installation checks.
