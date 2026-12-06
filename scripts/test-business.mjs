import { preview } from "vite";
import { chromium } from "playwright-core";
import { PDFDocument } from "pdf-lib";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { recordOutcomes } from "./outcome-evidence.mjs";
const types = {
  "invoice-hours": ["Timesheet invoice", "USD 1.01"],
  "receipt-generator": ["Receipt", "USD 1.01"],
  "quote-generator": ["Quotation", "USD 1.01"],
  "bill-generator": ["Bill", "USD 1.01"],
  "expense-report": ["Expense report", "USD 1.01"],
  "packing-slip": ["Packing slip", "3"],
  "purchase-order": ["Purchase order", "USD 1.01"],
  "proforma-invoice": ["Proforma invoice", "USD 60.60"],
  "credit-note": ["Credit note", "USD 1.01"],
};
const server = await preview({
  preview: { host: "127.0.0.1", port: 0 },
  logLevel: "error",
});
const origin = "http://127.0.0.1:" + server.httpServer.address().port;
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "msedge",
});
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  for (const [id, [label, amount]] of Object.entries(types)) {
    await page.goto(origin + "/?tool=" + id);
    const form = page.locator(".document-editor");
    await form.waitFor();
    const long = id === "proforma-invoice";
    await form.getByLabel("Issuer name and address").fill("Café Studio");
    await form.getByLabel("Issue date", { exact: true }).fill("2026-12-04");
    await form.locator("textarea").nth(1).fill("Alex Sample");
    await form.evaluate((node, long) => {
      const count = long ? 60 : 1;
      const add = [...node.querySelectorAll("button")].find(
        (b) => b.textContent === "Add line item",
      );
      for (let i = 1; i < count; i++) add.click();
      for (const [i, row] of [
        ...node.querySelectorAll(".document-line"),
      ].entries()) {
        const set = (key, v) => {
          const f = row.querySelector('[data-key="' + key + '"]');
          if (f) f.value = v;
        };
        set("desc", "Paper sample " + String(i + 1).padStart(3, "0"));
        set("qty", "3");
        set("rate", "0.335");
      }
      node.dispatchEvent(new Event("input", { bubbles: true }));
    }, long);
    assert.ok(
      (await page.locator(".document-proof h3").textContent())
        .replaceAll(/\s+/g, " ")
        .includes(amount),
      id + " preview total",
    );
    await form.getByRole("button", { name: "Create PDF" }).click();
    await page
      .locator("#result a[download],.inline-error")
      .first()
      .waitFor({ timeout: 40000 });
    if (await page.locator(".inline-error").count())
      throw Error(await page.locator(".inline-error").textContent());
    const bytes = Buffer.from(
      await page.evaluate(async () => [
        ...new Uint8Array(
          await (
            await fetch(document.querySelector("#result a[download]").href)
          ).arrayBuffer(),
        ),
      ]),
    );
    const doc = await PDFDocument.load(bytes);
    assert.ok(doc.getTitle().startsWith(label));
    const reader = await getDocument({
      data: new Uint8Array(bytes),
      standardFontDataUrl: fileURLToPath(
        new URL("../node_modules/pdfjs-dist/standard_fonts/", import.meta.url),
      ),
    }).promise;
    const pages = [];
    try {
      for (let i = 1; i <= reader.numPages; i++) {
        const page = await reader.getPage(i);
        pages.push(
          (await page.getTextContent()).items.map((x) => x.str).join(" "),
        );
      }
    } finally {
      await reader.destroy();
    }
    const content = pages.join(" ").replaceAll(/\s+/g, " ");
    assert.ok(
      content.includes("2026-12-04"),
      id + " must preserve ASCII date separators when copied",
    );
    assert.ok(
      content.includes("Café Studio") && content.includes("Paper sample 001"),
      id + " preserves selectable text",
    );
    if (long) {
      assert.ok(doc.getPageCount() > 1);
      assert.ok(content.includes("Paper sample 060"));
    }
    if (id !== "packing-slip")
      assert.ok(content.includes(amount), id + " saved total");
    else assert.ok(/Total units\s+3/.test(content));
    console.log(id, doc.getPageCount() + " pages", amount);
  }
  await recordOutcomes("business-output-smoke", Object.keys(types));
} finally {
  await browser.close();
  await new Promise((r) => server.httpServer.close(r));
}
