import { unzip, zipSync, strFromU8, strToU8 } from "fflate";

// Remove links to resources outside the Office package before handing it to a renderer.
async function localPackage(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let cap = 0,
    rejected = false;
  const members = await new Promise((resolve, reject) =>
    unzip(
      bytes,
      {
        filter: (entry) => {
          cap += entry.originalSize;
          if (
            cap > 220 * 1024 * 1024 ||
            entry.originalSize > 96 * 1024 * 1024
          ) {
            rejected = true;
            return false;
          }
          return !/(?:vbaProject\.bin|\/embeddings\/|\/activeX\/|\.html?$)/i.test(
            entry.name,
          );
        },
      },
      (e, files) => (e ? reject(e) : resolve(files)),
    ),
  );
  if (rejected)
    throw Error(
      "This document exceeds the browser layout budget. Try the selectable text export.",
    );
  for (const [name, data] of Object.entries(members)) {
    if (!name.endsWith(".rels")) continue;
    const xml = new DOMParser().parseFromString(
      strFromU8(data),
      "application/xml",
    );
    if (xml.getElementsByTagName("parsererror").length)
      throw Error("The document contains an invalid relationships file.");
    for (const rel of [...xml.getElementsByTagNameNS("*", "Relationship")]) {
      if (
        rel.getAttribute("TargetMode") === "External" ||
        /^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(rel.getAttribute("Target") || "")
      )
        rel.remove();
    }
    members[name] = strToU8(new XMLSerializer().serializeToString(xml));
  }
  return { buffer: zipSync(members, { level: 0 }).buffer, members };
}
function isolatedFrame() {
  const frame = document.createElement("iframe");
  frame.setAttribute("sandbox", "allow-same-origin");
  frame.setAttribute("aria-hidden", "true");
  frame.tabIndex = -1;
  frame.style.cssText =
    "position:fixed;left:-12000px;top:0;width:1600px;height:1200px;border:0;background:white;pointer-events:none";
  const ready = new Promise((resolve) =>
    frame.addEventListener("load", resolve, { once: true }),
  );
  frame.srcdoc =
    '<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src blob: data:; font-src data: blob:; style-src \'unsafe-inline\'; frame-src about:"><style>*{box-sizing:border-box}body{margin:0;background:white;color:black}</style><body></body>';
  document.body.append(frame);
  return { frame, ready };
}
export async function officeLayout(file, format) {
  const [{ PDFDocument }, { default: renderCanvas }, { buffer, members }] =
    await Promise.all([
      import("pdf-lib"),
      import("html2canvas"),
      localPackage(file),
    ]);
  const output = await PDFDocument.create();
  const { frame, ready } = isolatedFrame();
  let firstPreview;
  try {
    await ready;
    const root = frame.contentDocument.body;
    let pages;
    if (format === "docx") {
      const { renderAsync } = await import("docx-preview");
      const body = root.ownerDocument.createElement("div");
      root.append(body);
      await renderAsync(buffer, body, root.ownerDocument.head, {
        className: "office-page",
        inWrapper: false,
        ignoreLastRenderedPageBreak: false,
        renderHeaders: true,
        renderFooters: true,
        renderAltChunks: false,
        useBase64URL: true,
      });
      pages = [...body.querySelectorAll("section.office-page")];
    } else {
      const { pptxToHtml } = await import("@jvmr/pptx-to-html");
      const pres = members["ppt/presentation.xml"];
      if (!pres)
        throw Error(
          "The selected file does not contain a PowerPoint presentation.",
        );
      const xml = new DOMParser().parseFromString(
          strFromU8(pres),
          "application/xml",
        ),
        size = xml.getElementsByTagNameNS("*", "sldSz")[0];
      const width = size
          ? Math.round(Number(size.getAttribute("cx")) / 9525)
          : 960,
        height = size
          ? Math.round(Number(size.getAttribute("cy")) / 9525)
          : 540;
      if (!(width > 0 && height > 0 && width < 6000 && height < 6000))
        throw Error("Unsupported slide dimensions.");
      const slides = await pptxToHtml(buffer, {
        width,
        height,
        scaleToFit: true,
        letterbox: false,
      });
      const { default: purify } = await import("dompurify");
      pages = slides.map((s) => {
        const page = root.ownerDocument.createElement("section");
        page.style.cssText =
          "position:relative;width:" +
          width +
          "px;height:" +
          height +
          "px;overflow:hidden;background:white";
        page.innerHTML = purify.sanitize(s, {
          USE_PROFILES: { html: true, svg: true, svgFilters: true },
          FORBID_TAGS: [
            "script",
            "iframe",
            "object",
            "embed",
            "foreignObject",
            "form",
          ],
          FORBID_ATTR: ["href", "xlink:href", "srcset"],
        });
        root.append(page);
        return page;
      });
    }
    if (!pages.length)
      throw Error("The document contains no renderable pages.");
    for (const page of pages) {
      await Promise.all(
        [...page.querySelectorAll("img")].map((img) =>
          img.decode().catch(() => {}),
        ),
      );
      await root.ownerDocument.fonts.ready;
      const w = Math.ceil(page.offsetWidth),
        h = Math.ceil(Math.max(page.offsetHeight, page.scrollHeight));
      if (!w || !h || w * h > 40000000)
        throw Error("This page exceeds the browser rendering budget.");
      const canvas = await renderCanvas(page, {
        backgroundColor: "#ffffff",
        scale: 1.5,
        logging: false,
        useCORS: false,
        allowTaint: false,
        windowWidth: 1600,
        windowHeight: 1200,
      });
      const blob = await new Promise((r) => canvas.toBlob(r, "image/png"));
      if (!blob) throw Error("The browser could not render a document page.");
      firstPreview ??= blob;
      const png = await output.embedPng(await blob.arrayBuffer());
      const sheet = output.addPage([w * 0.75, h * 0.75]);
      sheet.drawImage(png, {
        x: 0,
        y: 0,
        width: sheet.getWidth(),
        height: sheet.getHeight(),
      });
      canvas.width = canvas.height = 1;
    }
    const pdf = await output.save();
    return {
      blob: new Blob([pdf], { type: "application/pdf" }),
      preview: firstPreview,
      filename: file.name.replace(/\.(docx|pptx)$/i, "") + ".pdf",
      text:
        pages.length +
        " rendered page" +
        (pages.length === 1 ? "" : "s") +
        " · visual layout",
    };
  } finally {
    frame.remove();
  }
}
