import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { unzipSync } from "fflate";
import { tools } from "../src/registry.js";
import { reading } from "../src/filetools/pdf.js";
const bytes = async (blob) => new Uint8Array(await blob.arrayBuffer());
const asFile = (blob, name) => new File([blob], name, { type: blob.type });
function assert(value, reason) {
  if (!value) throw Error(reason);
}
const bitmap = async (blob) => {
  const image = await createImageBitmap(blob);
  const c = document.createElement("canvas");
  c.width = image.width;
  c.height = image.height;
  const g = c.getContext("2d");
  g.drawImage(image, 0, 0);
  image.close();
  return {
    width: c.width,
    height: c.height,
    pixel: (x, y) => [...g.getImageData(x, y, 1, 1).data],
  };
};
async function makePdf() {
  const doc = await PDFDocument.create();
  const p = doc.addPage([260, 180]);
  const second = doc.addPage([320, 200]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  p.drawText("First section", { font, x: 30, y: 115, size: 14 });
  second.drawText("Second section", { font, x: 30, y: 135, size: 14 });
  const c = document.createElement("canvas");
  c.width = 12;
  c.height = 8;
  const g = c.getContext("2d");
  g.fillStyle = "#cc2233";
  g.fillRect(0, 0, 12, 8);
  p.drawImage(await doc.embedPng(c.toDataURL()), {
    x: 10,
    y: 10,
    width: 12,
    height: 8,
  });
  await doc.attach(
    new TextEncoder().encode("Attachment proof"),
    "local-note.txt",
    { mimeType: "text/plain" },
  );
  const field = doc.getForm().createTextField("Recipient");
  field.setText("Acme Local");
  field.addToPage(p, { x: 20, y: 35, width: 100, height: 20 });
  return asFile(
    new Blob([await doc.save()], { type: "application/pdf" }),
    "input.pdf",
  );
}
const textFromPdf = async (blob) =>
  reading(asFile(blob, "saved.pdf"), {}, async (doc) => {
    const out = [];
    for (let p = 1; p <= doc.numPages; p++) {
      const page = await doc.getPage(p);
      out.push((await page.getTextContent()).items.map((x) => x.str).join(" "));
    }
    return out;
  });
export async function run() {
  const registry = new Map(tools.map((t) => [t.id, t]));
  const checks = [];
  const source = await makePdf();
  const pdfFiles = [source],
    data = { values: {}, text: "", files: [] };
  async function check(id, input, verify) {
    try {
      const result = await registry.get(id).run({ ...data, ...input });
      await verify(result);
      checks.push({ id, status: "passed" });
    } catch (e) {
      checks.push({ id, status: "failed", message: e.message });
    }
  }
  const testPdf = (id, values, test) =>
    check(id, { files: pdfFiles, values }, test);
  for (const [id, opt, expected] of [
    ["pdf-watermark", { message: "Distribution proof" }, "Distribution proof"],
    ["pdf-header-footer", { pattern: "Chapter {page}" }, "Chapter 2"],
    ["pdf-page-numbers", { pattern: "Sheet {page}" }, "Sheet 2"],
    ["pdf-add-date", { date: "2026-12-04" }, "2026-12-04"],
    ["pdf-bates", { prefix: "BATES-", start: 4, padding: 3 }, "BATES-005"],
    ["pdf-sign", { message: "Signed example" }, "Signed example"],
    ["pdf-annotate", { message: "Review annotation" }, "Review annotation"],
  ])
    await testPdf(id, opt, async (r) =>
      assert(
        (await textFromPdf(r.blob))[1].includes(expected),
        "Expected saved page stamp " + expected,
      ),
    );
  for (const id of [
    "pdf-reorder",
    "pdf-organizer",
    "pdf-studio",
    "pdf-editor",
  ]) {
    await testPdf(
      id,
      { pages: "2,1", message: "Page proof", angle: 0 },
      async (r) => {
        const txt = await textFromPdf(r.blob);
        assert(
          txt.length === 2 &&
            txt[0].includes("Second section") &&
            txt[1].includes("First section"),
          "Reordered page content",
        );
      },
    );
  }
  await testPdf("pdf-compress", { mode: "Preserve editable text" }, async (r) =>
    assert(
      (await textFromPdf(r.blob))[0].includes("First section"),
      "Keep embedded text",
    ),
  );
  await testPdf("pdf-size-analyzer", {}, (r) =>
    assert(
      r.text.includes("2 pages") && r.text.includes("Largest streams"),
      "Size categorization",
    ),
  );
  await testPdf("pdf-delete-blank", { pages: "1" }, async (r) => {
    const text = await textFromPdf(r.blob);
    assert(
      text.length === 1 && text[0].includes("Second section"),
      "Remove chosen range",
    );
  });
  await testPdf("pdf-fonts", {}, (r) =>
    assert(
      r.text.includes("Helvetica") && r.text.includes("Type1"),
      "Helvetica Type1 font",
    ),
  );
  await testPdf("pdf-version", {}, (r) => {
    const x = JSON.parse(r.text);
    assert(
      x.pages === 2 &&
        x.PDFFormatVersion === "1.7" &&
        x.attachments.includes("local-note.txt"),
      "Version and attachment name",
    );
  });
  await testPdf("pdf-color-space", {}, (r) =>
    assert(r.text.includes("DeviceRGB"), "Embedded image color space"),
  );
  await testPdf("pdf-attachments", {}, async (r) =>
    assert(
      r.filename === "local-note.txt" &&
        (await r.blob.text()) === "Attachment proof",
      "Exact recovered attachment",
    ),
  );
  await testPdf("pdf-flatten", {}, async (r) => {
    const doc = await PDFDocument.load(await bytes(r.blob));
    assert(
      doc.getForm().getFields().length === 0 &&
        (await textFromPdf(r.blob))[0].includes("Acme Local"),
      "Fields removed and text appearance retained",
    );
  });
  await testPdf("pdf-to-html", { pages: "2" }, async (r) =>
    assert(
      (await r.blob.text()).includes("Second section") &&
        !r.text.includes("First section"),
      "Selected page HTML text",
    ),
  );
  for (const [id, w, h] of [
    ["pdf-to-images", 260, 180],
    ["pdf-to-jpg", 260, 180],
    ["pdf-to-webp", 260, 180],
    ["pdf-presentation", 260, 180],
    ["pdf-screenshot", 130, 90],
    ["pdf-images", 12, 8],
  ]) {
    await testPdf(id, { pages: "1", dpi: 72, rect: "0,0,50,50" }, async (r) => {
      const frame = await bitmap(r.blob);
      assert(
        frame.width === w && frame.height === h,
        "Expected " +
          w +
          " × " +
          h +
          ", got " +
          frame.width +
          " × " +
          frame.height,
      );
      if (id === "pdf-images")
        assert(frame.pixel(5, 3)[0] === 204, "Recovered red pixels");
    });
  }
  await check(
    "pdf-compare",
    {
      files: [source, source],
      values: { mode: "Difference", dpi: 72, page: 1 },
    },
    async (r) => {
      const p = await bitmap(r.blob);
      assert(
        p.width === 260 &&
          p.height === 180 &&
          p
            .pixel(130, 90)
            .slice(0, 3)
            .every((c) => c === 255),
        "Identical documents have no red highlights",
      );
    },
  );
  await testPdf(
    "pdf-redact",
    { pages: "1", rect: "0,0,100,100", dpi: 72 },
    async (r) =>
      assert(
        (await textFromPdf(r.blob)).every((s) => !s.trim()),
        "Raster rebuild removed embedded text",
      ),
  );
  for (const [id, n] of [
    ["pdf-n-up", 1],
    ["pdf-booklet", 2],
  ])
    await testPdf(id, {}, async (r) => {
      const txt = await textFromPdf(r.blob);
      assert(
        txt.length === n &&
          txt.join(" ").includes("First section") &&
          txt.join(" ").includes("Second section"),
        "Imposed sheet count and embedded content",
      );
    });
  for (const [id, sourceText] of [
    ["text-to-pdf", "Printable phrase"],
    ["html-to-pdf", "<h1>Printable phrase</h1>"],
    ["markdown-to-pdf", "# Printable phrase"],
  ])
    await check(id, { text: sourceText }, async (r) =>
      assert(
        (await textFromPdf(r.blob))[0].includes("Printable phrase"),
        "Selectable saved text",
      ),
    );
  const a = new File(["abc"], "Green Note.txt"),
    b = new File(["12345"], "yellow.txt");
  await check("file-size-analyzer", { files: [a, b] }, (r) =>
    assert(
      r.text.includes("8 B total") &&
        r.text.indexOf("yellow") < r.text.indexOf("Green"),
      "File size ordering",
    ),
  );
  await check("folder-inspector", { files: [a, b] }, (r) =>
    assert(/txt\s+2\s+8 B/i.test(r.text), "Grouped file bytes"),
  );
  await check(
    "batch-rename",
    {
      files: [a, b],
      values: {
        pattern: "{n}-{name}{ext}",
        start: 3,
        digits: 2,
        case: "lower",
        spaces: "Replace with hyphens",
      },
    },
    async (r) => {
      const entries = unzipSync(await bytes(r.blob));
      assert(
        new TextDecoder().decode(entries["03-green-note.txt"]) === "abc" &&
          new TextDecoder().decode(entries["04-yellow.txt"]) === "12345",
        "Names and bytes round trip",
      );
    },
  );
  const sizes = {
    "instagram-post-image": [1080, 1080],
    "instagram-story-image": [1080, 1920],
    "x-post-image": [1600, 900],
    "x-header-image": [1500, 500],
    "linkedin-post-image": [1200, 627],
    "linkedin-banner-image": [1584, 396],
    "youtube-thumbnail-image": [1280, 720],
    "youtube-banner-image": [2560, 1440],
    "profile-picture-maker": [800, 800],
    "og-image-maker": [1200, 630],
    "social-image-maker": [1080, 1080],
    "social-image-resizer": [1080, 1080],
  };
  for (const [id, [w, h]] of Object.entries(sizes))
    await check(
      id,
      { values: { bg: "#117744", title: "Proof" } },
      async (r) => {
        const p = await bitmap(r.blob);
        assert(
          p.width === w &&
            p.height === h &&
            p.pixel(2, 2).slice(0, 3).join(",") === "17,119,68",
          "Preset PNG geometry and color",
        );
      },
    );
  for (const [id, values, text, expected] of [
    ["social-character-counter", {}, "👩‍🔬é", "2 visible"],
    ["caption-formatter", {}, "  Hi  there.  ", "Hi there."],
    ["line-break-formatter", { blank: "Dot" }, "A\n\nB", "A\n.\nB"],
    [
      "hashtag-formatter",
      { style: "CamelCase" },
      "green fruit,hello world",
      "#GreenFruit #HelloWorld",
    ],
    [
      "thread-splitter",
      { platform: "Custom", limit: 17 },
      "One two three four five six seven eight nine",
      "(1/",
    ],
    [
      "bmi-calculator",
      { kg: 154.32358, cm: 68.8976, units: "Pounds and inches" },
      "",
      "22.9",
    ],
    [
      "calorie-calculator",
      { kg: 70, cm: 175, age: 30, sex: "Male", schedule: "Moderate" },
      "",
      "2,556".replace(",", ""),
    ],
    ["number-to-words", { n: "12" }, "", "twelve"],
    ["amount-in-words", { n: "12.45" }, "", "dollar"],
    ["countdown-timer", { instant: "2000-01-01T00:00:00Z" }, "", "elapsed"],
    ["relative-time", { instant: "2000-01-01T00:00:00Z" }, "", "ago"],
    ["world-clock", { zones: "UTC\nAsia/Kolkata" }, "", "Asia/Kolkata"],
    [
      "random-number",
      {
        min: 0.1,
        max: 0.12,
        decimals: 2,
        count: 3,
        unique: true,
        order: "Ascending",
      },
      "",
      "0.10\n0.11\n0.12",
    ],
    ["random-picker", { items: "Only", count: 1 }, "", "Only"],
    ["dice-roller", { n: 3, sides: 2 }, "", " = "],
  ])
    await check(id, { text, values }, (r) =>
      assert(
        r.text.toLowerCase().includes(expected.toLowerCase()),
        "Expected " + expected + ", got " + r.text,
      ),
    );
  await check("random-color", { values: { count: 3 } }, (r) =>
    assert(
      r.text.split("\n").length === 3 &&
        r.text.split("\n").every((s) => /^#[a-f\d]{6} +rgb\(/i.test(s)),
      "Three valid color strings",
    ),
  );
  await check(
    "random-name",
    { values: { count: 3, mode: "First name" } },
    (r) =>
      assert(
        r.text.split("\n").every((s) => /^[A-Z][a-z]+$/.test(s)),
        "First names have no surname",
      ),
  );
  for (const [id, value, expected] of [
    ["ean-barcode", "400638133393", "4006381333931"],
    ["upc-barcode", "12345678901", "123456789012"],
  ])
    await check(id, { values: { value } }, async (r) => {
      const svg = new DOMParser().parseFromString(
        await r.blob.text(),
        "image/svg+xml",
      );
      assert(
        svg.querySelectorAll("rect").length > 4 &&
          svg.documentElement.textContent.replace(/\s/g, "").includes(expected),
        "Correct barcode check digit",
      );
    });
  for (const [id, payload, expected] of [
    [
      "wifi-qr",
      { ssid: "Guest", password: "private" },
      "WIFI:T:WPA;S:Guest;P:private;H:false;;",
    ],
    ["vcard-qr", { name: "Local Example" }, "FN:Local Example"],
  ]) {
    await check(
      id,
      { values: { ...payload, size: 256, format: "PNG" } },
      async (r) => {
        const decoded = await registry
          .get("qr-scanner")
          .run({ files: [asFile(r.blob, "code.png")] });
        assert(decoded.text.includes(expected), "Actual QR payload round trip");
      },
    );
  }
  await check(
    "qr-scanner",
    {
      files: [
        asFile(
          (
            await registry
              .get("qr-generator")
              .run({ values: { data: "local-marker", size: 256 } })
          ).blob,
          "qr.png",
        ),
      ],
    },
    (r) => assert(r.text === "local-marker", "Decoded full payload"),
  );
  return checks;
}

