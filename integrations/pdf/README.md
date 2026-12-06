# vipervoid PDF Editor integration

This folder contains a source snapshot of the local Free PDF Editor under its original MIT license. The source workspace under `E:/build/free-pdf-editor` is independent. The rebuilt editor is served at `/integrations/pdf/index.html` and opens inside the `/tools/pdf-editor/` workspace of vipervoid.

## Rebuild

Run these commands in this directory:

```sh
npm ci --ignore-scripts
npm run build
```

The asset step copies the pinned PDF.js maps, standard fonts, decoders and color profiles from the installed package. TypeScript checks the source before Vite stages the app and its module workers under `public/integrations/pdf`. The editor ships its own CSS, fonts and media, served from that folder. The vipervoid build then publishes the staged directory as ordinary static assets. Dependency installations and the intermediate `public/pdfjs` copy are generated locally.

## Host connection

The child accepts messages only from its same-origin parent. It sends `vipervoid:ready` once its original landing file intake is ready. `vipervoid:open` takes the first PDF through the same original open, validation and password flow as the child file picker. If a document is already open, the native dialog lets the user keep it, export it before opening the new PDF, or replace it. Use the original Add pages command to insert pages from another PDF into the open document. The host can pass its theme with the intake message or with `vipervoid:theme`. The original export worker still builds the download, and the child sends its PDF Blob and filename in `vipervoid:export` in addition to the native save action.

The integrated app retains its original local draft and signature recovery. An explicit storage-clear action from vipervoid uses `clearPdfEditorStorage` to clear the editor's two IndexedDB stores and namespaced theme setting. Offline asset caching is managed by vipervoid. The child includes a local-only CSP and no search indexing entry or nested service worker.

Run `node scripts/test-integrated-pdf.mjs` from the vipervoid root after staging the bundle. Add `--production` after building vipervoid to run against its production output. The test imports a two-page PDF via vipervoid, adds text and rotates the second page in the original editor, reopens the downloaded PDF, and checks that the vipervoid result holds the same bytes as the original editor download. It then sends a second PDF while the editor is active and checks both canceling replacement and exporting the current document before replacement. The dev mode also verifies the draft-store and theme clearing helper.
