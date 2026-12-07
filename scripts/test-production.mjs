import { recordOutcomes } from './outcome-evidence.mjs';
import { preview } from "vite";
import { chromium } from "playwright-core";
import { PDFDocument } from "pdf-lib";
import { inspect, decrypt } from "@arshad-shah/qpdf-wasm";
import assert from "node:assert/strict";
import fs from "node:fs/promises";

const server = await preview({
  preview: { host: "127.0.0.1", port: 0 },
  logLevel: "error",
});
const base = "http://127.0.0.1:" + server.httpServer.address().port;
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "msedge",
  headless: true,
});
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  acceptDownloads: true,
});
const page = await context.newPage(),
  errors = [],
  requests = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("request", (r) => {
  if (/^https?:/.test(r.url()))
    requests.push([r.method(), r.url(), r.postData()]);
});
const doc = await PDFDocument.create();
doc.addPage().drawText("Synthetic local fixture");
const original = Buffer.from(await doc.save());
const marker = "Private-example-9f22";
const checked = new Set();
async function go(id) {
  checked.add(id);
  await page.goto(base + "/?tool=" + id);
  await page.locator("h1").waitFor();
}
async function upload(buffer, name = "source.pdf") {
  await page
    .locator("input[type=file]")
    .first()
    .setInputFiles({ name, mimeType: "application/pdf", buffer });
  await page.locator(".file-list strong").first().waitFor();
}
async function bytes() {
  const link = page.locator("#result a[download]");
  await Promise.race([
    link.waitFor({ timeout: 25000 }),
    page
      .locator(".inline-error,[role=alert]")
      .first()
      .waitFor({ timeout: 25000 })
      .then(async () => {
        throw Error(
          await page
            .locator(".inline-error,[role=alert]")
            .first()
            .textContent(),
        );
      }),
  ]);
  return Buffer.from(
    await page.evaluate(async () => [
      ...new Uint8Array(
        await (
          await fetch(document.querySelector("#result a[download]").href)
        ).arrayBuffer(),
      ),
    ]),
  );
}
async function run() {
  await page.getByRole("button", { name: "Run tool", exact: true }).click();
}
try {
  await page.goto(base);
  await page.locator("h1").waitFor();
  await page.evaluate(async () => {
    await Promise.race([
      navigator.serviceWorker.ready,
      new Promise((_, reject) =>
        setTimeout(
          () => reject(Error("Offline worker did not install")),
          60000,
        ),
      ),
    ]);
  });
  await page.reload();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await go("invoice-generator");
  const invoiceWorkspace = page.frameLocator('.workspace-frame iframe');
  await invoiceWorkspace.getByRole('link', { name: 'New bill', exact: true }).first().waitFor();
  await go("pdf-editor");
  const pdfWorkspace = page.frameLocator('.workspace-frame iframe');
  await pdfWorkspace.locator('input[type=file]').first().setInputFiles({ name: 'offline.pdf', mimeType: 'application/pdf', buffer: original });
  await pdfWorkspace.getByRole('button', { name: 'Download PDF' }).click();
  assert.equal((await PDFDocument.load(await bytes())).getPageCount(), 1);
  await go("pdf-protect");
  await upload(original);
  await page.getByLabel("New opening password").fill(marker);
  await run();
  let protectedBytes = await bytes();
  const encrypted = await inspect(protectedBytes);
  assert.ok(encrypted.encrypted && encrypted.needsPassword);
  await assert.rejects(decrypt(protectedBytes, "wrong"));
  await go("pdf-change-password");
  await upload(protectedBytes);
  await page.getByLabel("Current password").fill(marker);
  await page.getByLabel("New opening password").fill(marker + "2");
  await run();
  const changed = await bytes();
  await assert.rejects(decrypt(changed, marker));
  assert.ok((await decrypt(changed, marker + "2")).bytes.length);
  await go("pdf-unlock");
  await upload(changed);
  await page.getByLabel("Current password").fill(marker + "2");
  await run();
  const unlocked = await bytes();
  assert.equal((await PDFDocument.load(unlocked)).getPageCount(), 1);
  await go("pdf-restrict");
  await upload(original);
  await page.getByLabel("Owner password").fill(marker);
  await run();
  const restricted = await bytes();
  const restrictedInfo = await inspect(restricted);
  assert.ok(restrictedInfo.encrypted && !restrictedInfo.needsPassword);
  await go("bill-generator");
  await page.getByLabel("Issuer name and address").fill("Café Studio");
  await page.getByLabel("Bill to", { exact: true }).fill("Alex " + marker);
  await page.getByLabel("Description", { exact: true }).fill("Colour proof");
  await page.getByLabel("Quantity", { exact: true }).fill("2");
  await page.getByLabel("Rate", { exact: true }).fill("25.50");
  await page.getByRole("button", { name: "Create PDF" }).click();
  const bill = await bytes();
  const saved = await PDFDocument.load(bill);
  assert.equal(saved.getPageCount(), 1);
  assert.match(await page.locator("#result pre").textContent(), /51\.00/);
  await fs.mkdir(".audit", { recursive: true });
  await fs.writeFile(".audit/bill-fixture.pdf", bill);
  await go("loan-calculator");
  await page.locator("[name=p]").fill("1200");
  await page.locator("[name=r]").fill("0");
  await page.locator("[name=y]").fill("1");
  await run();
  const loan = await bytes();
  const rows = loan.toString().trim().split(/\r?\n/);
  assert.equal(rows.length, 13);
  assert.equal(rows.at(-1).split(",").at(-1), "0");
  await go("qr-generator");
  await page.getByLabel("Content type", { exact: true }).selectOption("Text");
  await page.locator("[name=text]").fill(marker);
  await page.waitForFunction(
    () =>
      document.querySelector(".qr-preview")?.complete &&
      document.querySelector(".qr-preview")?.naturalWidth > 0,
  );
  await page.getByRole("button", { name: "Export PNG" }).click();
  const qr = await bytes();
  assert.equal(qr.subarray(1, 4).toString(), "PNG");
  await go("qr-scanner");
  await page
    .locator("input[type=file]")
    .first()
    .setInputFiles({ name: "qr.png", mimeType: "image/png", buffer: qr });
  await page.locator("#result").waitFor();
  assert.equal(await page.locator("#result pre").textContent(), marker);
  await go("image-resize");
  await page
    .locator("input[type=file]")
    .first()
    .setInputFiles({ name: "fixture.png", mimeType: "image/png", buffer: qr });
  await page.getByLabel("Size preset", { exact: true }).selectOption("Avatar");
  await page.getByRole("button", { name: "Export image" }).click();
  const resized = await bytes();
  assert.equal(resized.readUInt32BE(16), 512);
  assert.equal(resized.readUInt32BE(20), 512);
  await page.getByLabel("Output format", {exact: true}).selectOption("avif");
  await page.getByLabel("Quality (%)", {exact: true}).fill("100");
  await page.getByRole("button", {name:"Export image"}).click();
  await page.locator('#result a[download$=".avif"]').waitFor();
  const avif = await bytes();
  assert.equal(avif.toString('ascii', 4, 12), 'ftypavif');
  const comparison = await page.evaluate(async ([png, avif]) => {
    async function scan(data, type) {
      const image = await createImageBitmap(new Blob([Uint8Array.from(data)], {type}));
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const g = canvas.getContext('2d');
      g.drawImage(image, 0, 0);
      return g.getImageData(0,0,image.width,image.height);
    }
    const original = await scan(png,'image/png'), encoded = await scan(avif,'image/avif');
    return [encoded.width, encoded.height, original.data.every((value,i) => Math.abs(value-encoded.data[i]) <= 1)];
  }, [[...resized],[...avif]]);
  assert.deepEqual(comparison,[512,512,true]);
  await go("word-counter");
  await page.getByLabel("Text to analyze").fill("Apple pear apple.");
  await page.getByRole("button", { name: "Use analysis" }).click();
  await page.locator("#result pre").waitFor();
  const stats = JSON.parse(await page.locator("#result pre").textContent());
  assert.equal(stats.words, 3);
  assert.equal(stats.frequentWords[0].word, "apple");
  assert.equal(stats.frequentWords[0].count, 2);
  await go("time-calculator");
  await page.getByRole("button", { name: "Add duration" }).click();
  await page.getByLabel("Duration 4", { exact: true }).fill("15m");
  assert.match(
    await page.locator(".conversion-answer").textContent(),
    /5400 seconds/,
  );
  await go("contrast-checker");
  await page.getByLabel("Text color", { exact: true }).fill("#000000");
  await page.getByLabel("Background color", { exact: true }).fill("#ffffff");
  await page.getByRole("button", { name: "Use result" }).click();
  await page.locator("#result").waitFor();
  assert.match(await page.locator("#result pre").textContent(), /21.00:1/);
  for (const [id, next, expected] of [
    ["clean-list", "Sort Lines", "Apple\nPear\nPlum"],
    ["inspect-clean-link", "URL Parser", "example.com"],
  ]) {
    await page.goto(base + "/?recipe=" + id);
    await run();
    await page.getByRole("button", { name: next, exact: true }).click();
    await run();
    await page.locator("#result pre").waitFor();
    assert.ok(
      (await page.locator("#result pre").textContent()).includes(expected),
    );
  }
  assert.deepEqual(errors, []);
  assert.deepEqual(
    requests.filter(
      ([m, url, body]) =>
        m !== "GET" ||
        !url.startsWith(base + "/") ||
        url.includes(marker) ||
        body,
    ),
    [],
  );
  console.log(
    "Production PASS: offline cold route navigation, PDF protect/change/unlock/restrict, incorrect password rejection, bill calculation/PDF, zero-interest amortization, PNG QR encode/decode, decoded AVIF export and contrast. No private marker, write request, external host or browser exception observed.",
  );
  await recordOutcomes("production-output-smoke", checked);
} finally {
  await browser.close();
  await new Promise((r) => server.httpServer.close(r));
}
