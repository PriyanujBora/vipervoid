import { recordOutcomes } from './outcome-evidence.mjs';
import { createServer, preview } from "vite";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright-core";
import { zipSync, strToU8 } from "fflate";
import { PDFDocument } from "pdf-lib";
import assert from "node:assert/strict";
const word = "http://schemas.openxmlformats.org/wordprocessingml/2006/main",
  p = "http://schemas.openxmlformats.org/presentationml/2006/main",
  a = "http://schemas.openxmlformats.org/drawingml/2006/main",
  r = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const rels = (entries) =>
  '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
  entries
    .map(
      ([id, type, target]) =>
        '<Relationship Id="' +
        id +
        '" Type="' +
        r +
        "/" +
        type +
        '" Target="' +
        target +
        '"/>',
    )
    .join("") +
  "</Relationships>";
const types = (overrides) =>
  '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
  overrides
    .map(
      ([part, type]) =>
        '<Override PartName="/' +
        part +
        '" ContentType="application/vnd.openxmlformats-officedocument.' +
        type +
        '+xml"/>',
    )
    .join("") +
  "</Types>";
const pack = (data) =>
  Buffer.from(
    zipSync(
      Object.fromEntries(
        Object.entries(data).map(([key, v]) => [key, strToU8(v)]),
      ),
    ),
  );
const docx = pack({
  "[Content_Types].xml": types([
    ["word/document.xml", "wordprocessingml.document.main"],
  ]),
  "_rels/.rels": rels([["rId1", "officeDocument", "word/document.xml"]]),
  "word/document.xml":
    '<w:document xmlns:w="' +
    word +
    '"><w:body><w:p><w:r><w:rPr><w:color w:val="EF1428"/><w:sz w:val="72"/></w:rPr><w:t>Color proof</w:t></w:r></w:p><w:tbl><w:tblPr/><w:tblGrid><w:gridCol w:w="3800"/></w:tblGrid><w:tr><w:tc><w:tcPr><w:shd w:fill="22AA33"/></w:tcPr><w:p><w:r><w:t>Inside a table</w:t></w:r></w:p></w:tc></w:tr></w:tbl><w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="720" w:right="720" w:bottom="720" w:left="720"/></w:sectPr></w:body></w:document>',
});
const slide = (color) =>
  '<p:sld xmlns:p="' +
  p +
  '" xmlns:a="' +
  a +
  '" xmlns:r="' +
  r +
  '"><p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/><p:sp><p:nvSpPr><p:cNvPr id="2" name="Rectangle"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="914400" y="914400"/><a:ext cx="3657600" cy="1828800"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:solidFill><a:srgbClr val="' +
  color +
  '"/></a:solidFill></p:spPr><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:t>Slide</a:t></a:r></a:p></p:txBody></p:sp></p:spTree></p:cSld></p:sld>';
const pptx = pack({
  "[Content_Types].xml": types([
    ["ppt/presentation.xml", "presentationml.presentation.main"],
    ["ppt/slides/slide1.xml", "presentationml.slide"],
    ["ppt/slides/slide2.xml", "presentationml.slide"],
  ]),
  "_rels/.rels": rels([["rId1", "officeDocument", "ppt/presentation.xml"]]),
  "ppt/presentation.xml":
    '<p:presentation xmlns:p="' +
    p +
    '" xmlns:r="' +
    r +
    '"><p:sldIdLst><p:sldId id="256" r:id="a"/><p:sldId id="257" r:id="b"/></p:sldIdLst><p:sldSz cx="9144000" cy="5143500"/></p:presentation>',
  "ppt/_rels/presentation.xml.rels": rels([
    ["a", "slide", "slides/slide1.xml"],
    ["b", "slide", "slides/slide2.xml"],
  ]),
  "ppt/slides/slide1.xml": slide("FF0000"),
  "ppt/slides/slide2.xml": slide("00BB00"),
  "ppt/slides/_rels/slide1.xml.rels": rels([]),
  "ppt/slides/_rels/slide2.xml.rels": rels([]),
});
function savedPageColors(bytes, page) {
  const ppm = execFileSync(
    "pdftoppm",
    ["-f", String(page), "-l", String(page), "-singlefile", "-r", "72", "-"],
    { input: Buffer.from(bytes), maxBuffer: 24 * 1024 * 1024 },
  );
  const match = /^P6\s+(\d+)\s+(\d+)\s+255\s/.exec(
    ppm.subarray(0, 60).toString("latin1"),
  );
  assert.ok(match, "Poppler must render a PPM page");
  let ink = 0,
    red = 0,
    green = 0;
  for (let i = match[0].length; i < ppm.length; i += 3) {
    if (ppm[i] < 160 && ppm[i + 1] < 160 && ppm[i + 2] < 160) ink++;
    if (ppm[i] > 160 && ppm[i + 1] < 95 && ppm[i + 2] < 95) red++;
    if (ppm[i + 1] > 110 && ppm[i] < 85 && ppm[i + 2] < 110) green++;
  }
  return { ink, red, green, width: +match[1], height: +match[2] };
}
const production = process.argv.includes("--production");
const options = { host: "127.0.0.1", port: 0 };
const vite = production
  ? await preview({ preview: options, logLevel: "error" })
  : await createServer({ server: options, logLevel: "error" });
if (!production) await vite.listen();
const base = "http://127.0.0.1:" + vite.httpServer.address().port;
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  const page = await browser.newPage();
  page.on("pageerror", (e) => console.error(e.message));
  const offsite = [];
  page.on("request", (r) => {
    if (/^https?:/.test(r.url()) && !r.url().startsWith(base + "/"))
      offsite.push(r.url());
  });
  for (const [format, buffer, count] of [
    ["docx", docx, 1],
    ["pptx", pptx, 2],
  ]) {
    await page.goto(base + "/?tool=" + format + "-to-pdf");
    await page.locator("h1").waitFor();
    await page
      .locator("input[type=file]")
      .first()
      .setInputFiles({
        name: "sample." + format,
        mimeType: "application/octet-stream",
        buffer,
      });
    await page.locator(".file-list strong").first().waitFor();
    await page.getByRole("button", { name: "Run tool" }).click();
    await page
      .locator("#result a[download],.inline-error")
      .first()
      .waitFor({ timeout: 45000 });
    if (await page.locator(".inline-error").count())
      throw Error(
        format + ": " + (await page.locator(".inline-error").textContent()),
      );
    const result = await page.evaluate(async () => {
      let img = document.querySelector("#result img");
      await img.decode();
      const c = document.createElement("canvas");
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      let ctx = c.getContext("2d");
      ctx.drawImage(img, 0, 0);
      const pix = ctx.getImageData(0, 0, c.width, c.height).data;
      let red = 0,
        green = 0;
      for (let i = 0; i < pix.length; i += 4) {
        if (pix[i] > 160 && pix[i + 1] < 95 && pix[i + 2] < 95) red++;
        if (pix[i + 1] > 110 && pix[i] < 85 && pix[i + 2] < 110) green++;
      }
      return {
        red,
        green,
        bytes: [
          ...new Uint8Array(
            await (
              await fetch(document.querySelector("#result a[download]").href)
            ).arrayBuffer(),
          ),
        ],
      };
    });
    const out = await PDFDocument.load(Uint8Array.from(result.bytes));
    assert.equal(out.getPageCount(), count);
    assert.ok(result.red > 100, format + " must retain visible red pixels");
    if (format === "docx")
      assert.ok(result.green > 100, "Retain table cell shading");
    console.log(
      format,
      count,
      "pages,",
      result.red,
      "red and",
      result.green,
      "green pixels",
    );
    const first = savedPageColors(result.bytes, 1);
    assert.ok(first.red > 100, "Saved " + format + " must retain red artwork");
    if (format === "docx")
      assert.ok(
        first.green > 100 && first.height > first.width,
        "Saved Word must retain a shaded table on a portrait page",
      );
    if (format === "pptx") {
      const second = savedPageColors(result.bytes, 2);
      assert.ok(
        second.green > 100 && second.width > second.height && second.red < 10,
        "Second slide must be landscape with the green rectangle",
      );
    }
    console.log(format, "exported PDF passed independent Poppler pixel checks");
  }
  await page.goto(base + "/?tool=html-to-pdf");
  const source = page.getByLabel("Document source");
  await source.fill(
    '<h2>Sample heading</h2><table><tr><td>Item</td><td>Count</td></tr></table><img src="https://invalid.example/never"><script>throw Error("must stay inert")</script>' +
      Array.from(
        { length: 75 },
        (_, i) => "<p>Line " + i + " with content for the next sheet</p>",
      ).join(""),
  );
  await page.getByLabel("Document title").fill("Print fixture");
  await page.getByLabel("Page size").selectOption("Letter");
  const previewFrame = page.frameLocator('iframe[title="Print preview"]');
  await previewFrame.getByRole("heading", { name: "Sample heading" }).waitFor();
  assert.equal(await previewFrame.locator("table td").count(), 2);
  assert.equal(
    await previewFrame.locator("article script,article img").count(),
    0,
  );
  await page.getByRole("button", { name: "Download PDF", exact: true }).click();
  await page
    .locator("#result a[download],.inline-error")
    .first()
    .waitFor({ timeout: 40000 });
  if (await page.locator(".inline-error").count())
    throw Error(await page.locator(".inline-error").textContent());
  const printed = await page.evaluate(async () => [
    ...new Uint8Array(
      await (
        await fetch(document.querySelector("#result a[download]").href)
      ).arrayBuffer(),
    ),
  ]);
  const saved = await PDFDocument.load(Uint8Array.from(printed));
  assert.equal(saved.getTitle(), "Print fixture");
  assert.ok(saved.getPageCount() >= 2, "Long HTML must paginate");
  for (const sheet of saved.getPages()) {
    assert.equal(sheet.getWidth(), 612);
    assert.equal(sheet.getHeight(), 792);
  }
  for (let i = 1; i <= saved.getPageCount(); i++)
    assert.ok(
      savedPageColors(printed, i).ink > 120,
      "Each HTML sheet must contain rendered body text.",
    );
  console.log(
    "HTML preview and " +
      saved.getPageCount() +
      " page Letter download; remote content removed.",
  );
  assert.deepEqual(offsite, []);
  await recordOutcomes("office-output-smoke", ["docx-to-pdf","pptx-to-pdf","html-to-pdf"]);
} finally {
  await browser.close();
  if (production)
    await new Promise((resolve) => vite.httpServer.close(resolve));
  else await vite.close();
}
