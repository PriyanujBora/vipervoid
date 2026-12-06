# Shell accessibility checks

The browser audit uses the populated JSON Formatter Table view and an edited CSV Studio table. It includes light and dark themes, keyboard use, and 320, 390, 768 and 1440 CSS pixel layouts. The test checks accessible names from the browser’s accessibility snapshot. It also checks focus order directly and measures selected foreground and background color pairs from computed styles. These are targeted checks of the workbench and editor surfaces shown below.

## Verified behavior

- The Skip to workspace link is the first tab stop. Enter moves focus to the main landmark. Escape closes mobile navigation and returns focus to its trigger. The workbench stays inactive while the navigation menu is open.
- The in-tool Settings link opens a native dialog over the current workspace. The title names the dialog and receives initial focus. Tab and Shift+Tab wrap within the dialog. Escape closes it and returns focus. Theme and language changes preserve the mounted editor, its input and its selected table view. Opening the menu and toggling the favorite also preserve those values.
- If clipboard permission is denied, Copy tool link opens a named native dialog with a selected link. Tab and Shift+Tab stay in the dialog, Escape restores focus to Copy tool link, and the app’s search shortcut leaves the dialog in place.
- Required-input errors receive focus after keyboard submission. A successful result receives visible focus. Wide CSV grids scroll within the editor when the page is 320 CSS pixels wide. Editable table cells retain their row and column labels.
- Mobile studio controls use a minimum 44 CSS pixel height for toolbar buttons and menus. The audit ran with reduced motion enabled.

The modal behavior follows the ARIA Authoring Practices Guide. Text checks use the WCAG 4.5:1 threshold for normal text and the 3:1 threshold for the tested control boundary. [ARIA modal dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) · [WCAG contrast minimum](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) · [WCAG non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)

| Measured pair | Light | Dark |
| --- | ---: | ---: |
| Tool description and work surface | 6.33:1 | 8.00:1 |
| Populated editor text and input background | 16.13:1 | 13.03:1 |
| Editor outline and adjacent surface | 3.72:1 | 3.66:1 |
| Selected studio tab label and background | 6.89:1 | 6.89:1 |

## Reproduce

```powershell
node scripts/test-shell-accessibility.mjs
$env:SCREENSHOTS_DIR = 'docs/screenshots'
node scripts/test-shell-accessibility.mjs
```

The runner supports `BROWSER_CHANNEL` and `BROWSER_EXECUTABLE`, as described in the [shell verification guide](verification-shell.md). The baseline was Chromium. It does not cover a physical handset, screen-reader speech output, full-browser zoom, every custom editor or an exhaustive WCAG conformance review.

## Captures

- [Light workspace and skip-to-main focus](screenshots/workspace-light-desktop.png)
- [Light workspace at phone width](screenshots/workspace-light-mobile.png)
- [Populated light JSON editor on desktop](screenshots/json-editor-light-desktop.png)
- [Populated dark JSON editor on mobile](screenshots/json-editor-dark-mobile.png)
- [Edited dark CSV table on desktop](screenshots/csv-editor-dark-desktop.png)
- [Edited dark CSV table on mobile](screenshots/csv-editor-dark-mobile.png)
- [Dark Settings dialog on mobile](screenshots/settings-dark-mobile.png)
- [Dark clipboard fallback dialog and visible focus](screenshots/copy-fallback-dark-mobile.png)
