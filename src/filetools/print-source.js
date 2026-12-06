import { field, select, num } from "./shared.js";

const pageSizes = { A4: [595.28, 841.89], Letter: [612, 792] };
const faces = {
  Sans: "Arial, sans-serif",
  Serif: "Georgia, serif",
  Mono: "monospace",
};
const sourceTypes = {
  "html-to-pdf": "HTML",
  "markdown-to-pdf": "Markdown",
  "text-to-pdf": "Text",
};
const tags =
  "h1 h2 h3 h4 h5 h6 p div span ol ul li em i strong b u s del br hr blockquote pre code table thead tbody tfoot tr td th caption sub sup".split(
    " ",
  );

function node(parent, tag, text, attrs = {}) {
  const n = parent.ownerDocument.createElement(tag);
  if (text) n.textContent = text;
  Object.assign(n, attrs);
  parent.append(n);
  return n;
}

function input(parent, label, tag, attrs = {}) {
  const wrapper = node(parent, "label", label, { className: "input-label" });
  const item = node(wrapper, tag, "", attrs);
  item.setAttribute("aria-label", label);
  return item;
}

function sandbox(parent, preview) {
  const frame = node(parent, "iframe", "", {
    title: "Print preview",
    className: "source-print-preview",
  });
  frame.setAttribute("sandbox", "allow-same-origin allow-modals");
  if (!preview) {
    frame.style.cssText =
      "position:fixed;left:-20000px;top:0;width:1200px;height:1200px;border:0";
    frame.tabIndex = -1;
    frame.setAttribute("aria-hidden", "true");
  }
  const ready = new Promise((resolve) =>
    frame.addEventListener("load", resolve, { once: true }),
  );
  frame.srcdoc =
    '<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data: blob:; frame-src about:"><style></style><body><article></article></body>';
  return { frame, ready };
}

async function layout(doc, source, values, fullWidth, current = () => true) {
  const width = (pageSizes[values.paper][0] * 4) / 3,
    margin = (values.margin * 4) / 3;
  doc.querySelector("style").textContent =
    "*{box-sizing:border-box}body{margin:0;color:#222;background:white;font-family:" +
    faces[values.face] +
    ";font-size:" +
    values.size +
    "pt;line-height:1.45}article{margin:0 auto;padding:0;max-width:" +
    (width - 2 * margin) +
    "px;overflow-wrap:anywhere;display:flow-root}h1,h2,h3{line-height:1.17;break-after:avoid}p,li{orphans:2;widows:2}blockquote{padding-left:1em;border-left:3px solid #ccc}pre{white-space:pre-wrap;background:#f4f4f4;padding:.7em}table{border-collapse:collapse;width:100%}th,td{border:1px solid #bbb;padding:.4em;text-align:start}hr{border:0;border-top:1px solid #bbb} @page{size:" +
    values.paper +
    ";margin:" +
    values.margin +
    "pt} @media screen{body{padding:" +
    (fullWidth ? "0" : "16px") +
    "}}";
  const article = doc.querySelector("article");
  const block = doc.createElement("div");
  if (values.title) node(block, "h1", values.title);
  if (values.mode === "Text") {
    const plain = node(block, "div", source);
    plain.style.whiteSpace = "pre-wrap";
  } else {
    const [{ default: makePurifier }, markup] = await Promise.all([
      import("dompurify"),
      values.mode === "Markdown"
        ? import("marked").then((m) => m.marked.parse(source))
        : source,
    ]);
    const purifier = makePurifier(doc.defaultView);
    const safe = purifier.sanitize(markup, {
      ALLOWED_TAGS: tags,
      ALLOWED_ATTR: ["colspan", "rowspan"],
      RETURN_DOM_FRAGMENT: true,
    });
    block.append(doc.importNode(safe, true));
  }
  if (current()) article.replaceChildren(block);
  return article;
}

function pageBreaks(article, height) {
  const doc = article.ownerDocument,
    top = article.getBoundingClientRect().top;
  const spans = [];
  const walker = doc.createTreeWalker(article, 4);
  for (let text = walker.nextNode(); text; text = walker.nextNode()) {
    if (!text.textContent.trim()) continue;
    const r = doc.createRange();
    r.selectNodeContents(text);
    for (const rect of r.getClientRects())
      spans.push([rect.top - top, rect.bottom - top]);
  }
  const total = Math.ceil(article.getBoundingClientRect().height);
  const breaks = [0];
  while (breaks.at(-1) < total) {
    const from = breaks.at(-1),
      target = Math.min(total, from + height);
    let end = target;
    if (end < total) {
      for (const [a, b] of spans)
        if (a < target && b > target && a > from + height / 2)
          end = Math.min(end, Math.floor(a));
    }
    breaks.push(end);
  }
  return breaks;
}

async function exportPdf(text, values) {
  if (!text.trim()) throw Error("Enter source text or open a local file.");
  if (text.length > 1000000)
    throw Error(
      "Use the browser print option for source longer than one million characters.",
    );
  const { frame, ready } = sandbox(document.body, false);
  try {
    const [, { PDFDocument, StandardFonts }, { default: render }] =
      await Promise.all([ready, import("pdf-lib"), import("html2canvas")]);
    const [w, h] = pageSizes[values.paper],
      m = values.margin;
    const width = Math.floor(((w - 2 * m) * 4) / 3),
      height = Math.floor(((h - 2 * m) * 4) / 3);
    frame.style.width = width + "px";
    const article = await layout(frame.contentDocument, text, values, true);
    const breaks = pageBreaks(article, height);
    if (breaks.length < 2)
      throw Error("The source contains no printable content.");
    if (breaks.length > 251)
      throw Error("Use browser print for documents longer than 250 pages.");
    const pdf = await PDFDocument.create(),
      font = await pdf.embedFont(StandardFonts.Helvetica);
    if (values.title) pdf.setTitle(values.title);
    let preview;
    for (let i = 0; i < breaks.length - 1; i++) {
      const blockHeight = breaks[i + 1] - breaks[i];
      const canvas = await render(article, {
        backgroundColor: "#ffffff",
        logging: false,
        scale: 1.5,
        width,
        height: blockHeight,
        y: breaks[i],
        windowWidth: width,
        windowHeight: 1200,
      });
      const blob = await new Promise((resolve) => canvas.toBlob(resolve));
      if (!blob) throw Error("The browser could not draw the document.");
      preview ??= blob;
      const image = await pdf.embedPng(await blob.arrayBuffer());
      const sheet = pdf.addPage([w, h]);
      sheet.drawImage(image, {
        x: m,
        y: h - m - blockHeight * 0.75,
        width: width * 0.75,
        height: blockHeight * 0.75,
      });
      if (values.numbers)
        sheet.drawText(String(i + 1), {
          font,
          size: 9,
          x: w - m - 12,
          y: Math.max(5, m / 2 - 4),
        });
      canvas.width = canvas.height = 1;
    }
    return {
      blob: new Blob([await pdf.save()], { type: "application/pdf" }),
      filename:
        (values.title
          .trim()
          .replace(/[^\p{L}\p{N} _.-]+/gu, "")
          .slice(0, 80) || "document") + ".pdf",
      preview,
      text: breaks.length - 1 + " page" + (breaks.length === 2 ? "" : "s"),
    };
  } finally {
    frame.remove();
  }
}

export function printTool(tool) {
  const mode = sourceTypes[tool.id],
    fields = [
      select("mode", "Source format", ["Text", "Markdown", "HTML"], mode),
      field("title", "Document title"),
      select("paper", "Page size", Object.keys(pageSizes)),
      select("face", "Typeface", Object.keys(faces)),
      num("size", "Font size (pt)", 12, 6, 36),
      num("margin", "Margins (pt)", 42, 12, 100),
      { key: "numbers", label: "Page numbers", value: true, type: "checkbox" },
    ];
  return {
    ...tool,
    description:
      "Preview text, Markdown or HTML on Letter or A4 paper. Print selectable text or download a visual PDF.",
    fields,
    mount(el, ctx) {
      let disposed = false,
        version = 0;
      const source = input(el, "Document source", "textarea", {
        value: ctx.text || "",
        rows: 8,
      });
      const grid = node(el, "div", "", { className: "field-grid" });
      const elements = Object.fromEntries(
        fields.map((f) => {
          const element = input(
            grid,
            f.label,
            f.options ? "select" : "input",
            f.options
              ? {}
              : { type: f.type, min: f.min ?? "", max: f.max ?? "" },
          );
          if (f.options)
            for (const opt of f.options)
              node(element, "option", opt, { value: opt });
          if (f.type === "checkbox") element.checked = f.value;
          else element.value = f.value;
          return [f.key, element];
        }),
      );
      const values = () =>
        Object.fromEntries(
          fields.map((f) => [
            f.key,
            f.type === "checkbox"
              ? elements[f.key].checked
              : f.type === "number"
                ? Number(elements[f.key].value)
                : elements[f.key].value,
          ]),
        );
      const actions = node(el, "div", "", { className: "button-row" });
      const download = node(actions, "button", "Download PDF", {
          type: "button",
          className: "button primary",
        }),
        print = node(actions, "button", "Print selectable document", {
          type: "button",
          className: "button",
        });
      const { frame, ready } = sandbox(el, true);
      async function draw() {
        const current = ++version;
        await ready;
        if (disposed || current !== version) return;
        const options = values();
        if (!elements.size.checkValidity() || !elements.margin.checkValidity())
          return;
        const temp = frame.contentDocument;
        await layout(
          temp,
          source.value,
          options,
          false,
          () => !disposed && current === version,
        );
      }
      const update = () => {
        ctx.setText(source.value);
        draw().catch((e) => ctx.setError(e.message));
      };
      source.oninput = grid.oninput = update;
      if (ctx.files?.length)
        ctx.files[0]
          .text()
          .then((s) => {
            if (!disposed && !source.value) {
              source.value = s;
              update();
            }
          })
          .catch((e) => ctx.setError(e.message));
      else update();
      function valid() {
        if (!source.value.trim()) {
          ctx.setError("Enter source text or open a local file.");
          return false;
        }
        return [elements.size, elements.margin].every((n) =>
          n.reportValidity(),
        );
      }
      print.onclick = async () => {
        if (!valid()) return;
        try {
          await draw();
          frame.contentWindow.focus();
          frame.contentWindow.print();
          ctx.remember();
        } catch (e) {
          ctx.setError(e.message);
        }
      };
      download.onclick = async () => {
        if (!valid()) return;
        download.disabled = true;
        try {
          const out = await exportPdf(source.value, values());
          if (!disposed) {
            ctx.setResult(out);
            ctx.remember();
          }
        } catch (e) {
          ctx.setError(e.message);
        } finally {
          download.disabled = false;
        }
      };
      return () => {
        disposed = true;
      };
    },
  };
}
