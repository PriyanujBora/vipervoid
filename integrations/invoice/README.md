# Invoice Maker integration

Opening `/tools/invoice-generator/` in vipervoid launches the Invoice Maker frontend. The editor preserves its bill and customer screens, item suggestions, business settings, template designer, starter templates, previews, print controls, and PDF download. Its browser chrome uses the PDF Editor’s Geist Sans, neutral colors, and brand colors. Each template provides its own document styling.

The pages and renderers come from `invoice-maker-fn`. The billing storage engine comes from the offline implementation in `invoice-maker-mobile`. The local API adapter stores bills, customers, business settings, and templates in the `vipervoid-invoice` IndexedDB database (migrating any existing `jellykit-invoice` data automatically). The clear-local-data action in vipervoid removes the invoice workspace. Billing, template design, and PDF rendering run locally. Cloud synchronization, account screens, and hosted share links were removed. The operating system’s native file sharing is available where supported and requires an explicit action.

PDF export uses the original template renderer and embeds a high-resolution raster image of the rendered invoice. The same export is available from the Invoice Maker download and the vipervoid result panel. Printing uses the browser’s print layout.

Run `node scripts/test-integrated-invoice.mjs` to test the editor through vipervoid in Chromium. Add `--production` to verify an existing production build. Set `BROWSER_CHANNEL=msedge` to use Edge.
