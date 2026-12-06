import { tool, field, num, area, pick, check, html, round } from "./core.js";
import { documentTotals } from "./document-totals.js";
const types = {
  "invoice-hours": ["Timesheet invoice", "Bill to", "Due date", "Total due"],
  "invoice-generator": ["Invoice", "Bill to", "Due date", "Total due"],
  "receipt-generator": [
    "Receipt",
    "Received from",
    "Payment date",
    "Amount received",
  ],
  "quote-generator": [
    "Quotation",
    "Prepared for",
    "Valid through",
    "Quoted total",
  ],
  "bill-generator": ["Bill", "Bill to", "Due date", "Amount payable"],
  "expense-report": [
    "Expense report",
    "Submitted to",
    "Period ending",
    "Reimbursement",
  ],
  "packing-slip": ["Packing slip", "Ship to", "Ship date", "Total units"],
  "purchase-order": [
    "Purchase order",
    "Supplier",
    "Delivery date",
    "Order total",
  ],
  "proforma-invoice": [
    "Proforma invoice",
    "Prepared for",
    "Valid through",
    "Estimated total",
  ],
  "credit-note": ["Credit note", "Issued to", "Credit date", "Credit amount"],
};
function validate(data, packing) {
  check(String(data.seller).trim(), "Enter the issuer name or address.");
  check(String(data.buyer).trim(), "Enter the recipient name or address.");
  check(/^[A-Z]{3}$/.test(data.currency), "Use a three-letter currency code.");
  check(data.items.length > 0, "Add at least one line item.");
  check(
    data.items.every(
      (r) =>
        r[0]?.trim() &&
        Number.isFinite(r[1]) &&
        r[1] > 0 &&
        (packing || (Number.isFinite(r[2]) && r[2] >= 0)),
    ),
    "Give each line a description, positive quantity and a nonnegative rate.",
  );
  check(
    Number.isFinite(data.tax) &&
      data.tax >= 0 &&
      Number.isFinite(data.discount) &&
      data.discount >= 0 &&
      (data.discountMode === "Amount" || data.discount <= 100),
    "Check the tax and discount percentages.",
  );
}
const money = (n, code) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: code,
    currencyDisplay: "code",
  }).format(n);
async function renderDoc(id, data) {
  const [label, recipient, dateLabel, totalLabel] = types[id],
    packing = id === "packing-slip";
  validate(data, packing);
  const { PDFDocument, StandardFonts, rgb } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  doc.setTitle(label + " " + data.reference);
  const [fontkit, response] = await Promise.all([
    import("fontkit"),
    fetch("/fonts/Allo-Regular.otf"),
  ]);
  check(response.ok, "The document font could not be loaded.");
  doc.registerFontkit(fontkit);
  // Contextual alternates can map punctuation to private-use characters in a PDF text extractor.
  const font = await doc.embedFont(await response.arrayBuffer(), {
      features: { calt: false, liga: false, dlig: false, clig: false },
    }),
    bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const glyphs = new Set(font.getCharacterSet());
  let page,
    top,
    number = 0;
  const ink = rgb(0.14, 0.18, 0.15),
    muted = rgb(0.29, 0.34, 0.3);
  const canvas = document.createElement("canvas"),
    ctx = canvas.getContext("2d");
  const max = 499;
  function measure(s, size, heavy = false) {
    const face = heavy ? bold : font;
    try {
      if (!heavy && [...s].some((c) => !glyphs.has(c.codePointAt(0))))
        throw Error("Measure local script fallback");
      return face.widthOfTextAtSize(s, size);
    } catch {
      ctx.font = (heavy ? "650 " : "400 ") + size + "px Allo, sans-serif";
      return ctx.measureText(s).width;
    }
  }
  function wrap(s, width, size, heavy) {
    const lines = [];
    for (const paragraph of String(s).split(/\r?\n/)) {
      let line = "";
      for (const word of paragraph.split(/\s+/u)) {
        if (line && measure(line + " " + word, size, heavy) > width) {
          lines.push(line);
          line = "";
        }
        if (measure(word, size, heavy) > width) {
          for (const char of word) {
            if (line && measure(line + char, size, heavy) > width) {
              lines.push(line);
              line = "";
            }
            line += char;
          }
        } else line += (line ? " " : "") + word;
      }
      lines.push(line);
    }
    return lines;
  }
  async function write(s, x, y, size = 11, heavy = false) {
    const face = heavy ? bold : font;
    try {
      if (!heavy && [...s].some((c) => !glyphs.has(c.codePointAt(0))))
        throw Error("Use local script fallback");
      face.encodeText(s);
      page.drawText(s, { x, y, size, font: face, color: ink });
    } catch {
      const width = Math.max(1, Math.ceil(measure(s, size, heavy) + 3));
      canvas.width = width * 3;
      canvas.height = Math.ceil(size * 1.9) * 3;
      ctx.scale(3, 3);
      ctx.font = (heavy ? "650 " : "400 ") + size + "px Allo, sans-serif";
      ctx.fillStyle = "#252d26";
      ctx.fillText(s, 0, size * 1.25);
      const png = await doc.embedPng(canvas.toDataURL());
      page.drawImage(png, { x, y: y - size * 0.65, width, height: size * 1.9 });
    }
  }
  function sheet() {
    page = doc.addPage(data.paper === "Letter" ? [612, 792] : [595, 842]);
    top = page.getHeight() - 57;
    number++;
    page.drawText(String(number), {
      x: 535,
      y: 28,
      font,
      size: 9,
      color: muted,
    });
  }
  async function line(s, size = 11, heavy = false) {
    for (const row of wrap(s, max, size, heavy)) {
      if (top < 74) sheet();
      await write(row, 48, top, size, heavy);
      top -= size * 1.5;
    }
  }
  sheet();
  await line(label, 30, true);
  await line(data.reference + "  ·  " + data.issued, 11);
  if (data.effective) await line(dateLabel + "  " + data.effective);
  top -= 12;
  if (data.method) await line("Payment method  " + data.method);
  await line(id === "expense-report" ? "Employee" : "From", 10, true);
  await line(data.seller);
  top -= 8;
  await line(recipient, 10, true);
  await line(data.buyer);
  top -= 12;
  async function header() {
    await write("Item", 48, top, 10, true);
    if (data.showQty)
      await write(
        id === "invoice-hours" ? "Hours" : "Quantity",
        300,
        top,
        10,
        true,
      );
    if (!packing) {
      await write("Rate", 366, top, 10, true);
      await write("Amount", 459, top, 10, true);
    }
    top -= 10;
    page.drawLine({
      start: { x: 48, y: top },
      end: { x: 547, y: top },
      color: muted,
      thickness: 0.6,
    });
    top -= 18;
  }
  if (top < 100) sheet();
  await header();
  const { lineTotals, subtotal, discount, tax, total } = documentTotals(data);
  let units = 0;
  for (const [index, [description, qty, rate]] of data.items.entries()) {
    const lines = wrap(description, 235, 10);
    if (top < 83) {
      sheet();
      await header();
    }
    if (data.showQty) await write(String(qty), 300, top, 10);
    if (!packing) {
      await write(money(rate, data.currency), 366, top, 9);
      await write(money(lineTotals[index], data.currency), 459, top, 9);
    }
    for (const row of lines) {
      if (top < 55) {
        sheet();
        await header();
      }
      await write(row, 48, top, 10);
      top -= 15;
    }
    top -= 6;
    units += qty;
  }
  check(discount <= subtotal, "The discount exceeds the subtotal.");
  top -= 8;
  if (!packing) {
    await line("Subtotal   " + money(subtotal, data.currency));
    if (data.discount)
      await line("Discount   −" + money(discount, data.currency));
    if (data.tax)
      await line(
        (data.taxLabel || "Tax") +
          " (" +
          data.tax +
          "%)   " +
          money(tax, data.currency),
      );
  }
  if (data.shipping && !packing)
    await line("Shipping   " + money(data.shipping, data.currency));
  const summary =
    totalLabel + "   " + (packing ? units : money(total, data.currency));
  await line(summary, 16, true);
  if (data.notes) {
    top -= 10;
    await line(data.notes, 10);
  }
  if (data.terms) {
    top -= 10;
    await line(data.terms, 10);
  }
  const bytes = await doc.save();
  return {
    text: summary,
    blob: new Blob([bytes], { type: "application/pdf" }),
    filename:
      (label + "-" + (data.reference || "document")).replace(
        /[^a-z\d_-]+/gi,
        "-",
      ) + ".pdf",
  };
}
function formFields(id) {
  const [, buyer, day] = types[id],
    today = new Date().toLocaleDateString("en-CA");
  const packing = id === "packing-slip",
    costs = !packing && id !== "expense-report";
  return [
    field("reference", "Document number", "001"),
    field("issued", "Issue date", today, "date"),
    field("effective", day, today, "date"),
    pick("paper", "Paper", ["A4", "Letter"]),
    area("seller", "Issuer name and address"),
    area("buyer", buyer),
    ...(packing ? [] : [field("currency", "Currency", "USD")]),
    ...(id === "receipt-generator"
      ? [field("method", "Payment method", "")]
      : []),
    ...(costs
      ? [
          field("taxLabel", "Tax label", "Tax"),
          num("tax", "Tax rate (%)", 0, 0),
          pick("discountMode", "Discount type", ["Percentage", "Amount"]),
          num("discount", "Discount", 0, 0),
          num("shipping", "Shipping", 0, 0),
        ]
      : []),
    field(
      "showQty",
      id === "invoice-hours" ? "Show hours column" : "Show quantity column",
      true,
      "checkbox",
    ),
    area("notes", "Notes"),
    ...(packing ? [] : [area("terms", "Terms and payment details")]),
  ];
}
function editor(id, specs) {
  return (el, ctx) => {
    const packing = id === "packing-slip",
      expenses = id === "expense-report",
      form = document.createElement("form");
    form.className = "document-editor";
    el.append(form);
    let active = true;
    const create = (tag, label, parent = form) => {
      const n = document.createElement(tag);
      n.textContent = label;
      parent.append(n);
      return n;
    };
    const fields = {};
    for (const spec of specs) {
      const l = create("label", spec.label);
      l.className = "input-label";
      const n = create(
        spec.type === "textarea"
          ? "textarea"
          : spec.type === "select"
            ? "select"
            : "input",
        "",
        l,
      );
      if (n.tagName === "INPUT") n.type = spec.type;
      for (const value of spec.options || []) create("option", value, n);
      if (spec.type === "checkbox") {
        n.checked = spec.value;
        n.defaultChecked = spec.value;
      } else {
        n.value = spec.value ?? "";
        if ("defaultValue" in n) n.defaultValue = n.value;
      }
      if (spec.type === "number") {
        n.step = "any";
        if (spec.min != null) n.min = spec.min;
        if (spec.max != null) n.max = spec.max;
      }
      if (["seller", "buyer", "currency"].includes(spec.key)) n.required = true;
      fields[spec.key] = n;
    }
    const group = create("fieldset", "");
    create("legend", "Line items", group);
    function button(label, type = "button") {
      const b = create("button", label);
      b.type = type;
      b.className = "button";
      return b;
    }
    const add = button("Add line item"),
      submit = button("Create PDF", "submit"),
      print = button("Print", "submit"),
      reset = button("New document");
    submit.classList.add("primary");
    const frame = create("article", "");
    frame.className = "document-proof";
    frame.setAttribute("aria-label", "Document preview");
    function addRow() {
      const row = create("div", "", group);
      row.className = "document-line";
      const entryFields = [
        ["desc", "Description", "text", ""],
        ...(expenses
          ? [
              [
                "date",
                "Expense date",
                "date",
                new Date().toLocaleDateString("en-CA"),
              ],
            ]
          : []),
        ["qty", id === "invoice-hours" ? "Hours" : "Quantity", "number", "1"],
        ...(packing ? [] : [["rate", "Rate", "number", "0"]]),
      ];
      for (const [key, label, type, value] of entryFields) {
        const l = create("label", label, row);
        l.className = "input-label";
        const n = create("input", "", l);
        n.dataset.key = key;
        n.type = type;
        n.value = value;
        n.required = true;
        if (type === "number") {
          n.step = "any";
          n.min = key === "qty" ? "0.000001" : "0";
        }
      }
      const rm = create("button", "Remove item", row);
      rm.className = "button";
      rm.type = "button";
      rm.onclick = () => {
        row.remove();
        preview();
      };
      return row;
    }
    function read() {
      const v = Object.fromEntries(
        Object.entries(fields).map(([key, n]) => [
          key,
          n.type === "checkbox" ? n.checked : n.value,
        ]),
      );
      const items = [...group.querySelectorAll(".document-line")].map((row) => {
        const val = (k) =>
          row.querySelector('[data-key="' + k + '"]')?.value || "";
        return [
          (expenses && val("date") ? val("date") + "  " : "") + val("desc"),
          Number(val("qty")),
          Number(val("rate")),
        ];
      });
      return {
        ...v,
        currency: (v.currency || "USD").toUpperCase(),
        shipping: Number(v.shipping || 0),
        tax: Number(v.tax || 0),
        discount: Number(v.discount || 0),
        items,
      };
    }
    function preview() {
      const v = read(),
        [label, recipient, dateLabel, totalLabel] = types[id];
      const { lineTotals, subtotal, discount, tax, total } = documentTotals(v);
      const cash = (n) => {
        try {
          return money(n, v.currency);
        } catch {
          return String(round(n));
        }
      };
      frame.innerHTML =
        "<header><h2>" +
        html(label) +
        "</h2><span>" +
        html(v.reference) +
        "</span></header><p>" +
        html(v.issued) +
        (v.effective ? " · " + html(dateLabel) + " " + html(v.effective) : "") +
        '</p><div class="document-parties"><div><b>From</b><p>' +
        html(v.seller) +
        "</p></div><div><b>" +
        html(recipient) +
        "</b><p>" +
        html(v.buyer) +
        "</p></div></div>" +
        (v.method ? "<p>" + html(v.method) + "</p>" : "") +
        "<table><thead><tr><th>Item</th>" +
        (v.showQty
          ? "<th>" + (id === "invoice-hours" ? "Hours" : "Qty") + "</th>"
          : "") +
        (packing ? "" : "<th>Rate</th><th>Amount</th>") +
        "</tr></thead><tbody>" +
        v.items
          .map(
            ([desc, q, r], index) =>
              "<tr><td>" +
              html(desc) +
              "</td>" +
              (v.showQty ? "<td>" + q + "</td>" : "") +
              (packing
                ? ""
                : "<td>" +
                  html(cash(r)) +
                  "</td><td>" +
                  html(cash(lineTotals[index])) +
                  "</td>") +
              "</tr>",
          )
          .join("") +
        "</tbody></table>" +
        (packing
          ? ""
          : "<p>Subtotal  " +
            html(cash(subtotal)) +
            (discount ? " · Discount  " + html(cash(discount)) : "") +
            (tax
              ? " · " + html(v.taxLabel || "Tax") + "  " + html(cash(tax))
              : "") +
            (v.shipping ? " · Shipping  " + html(cash(v.shipping)) : "") +
            "</p>") +
        "<h3>" +
        html(totalLabel) +
        "  " +
        html(packing ? v.items.reduce((s, r) => s + r[1], 0) : cash(total)) +
        "</h3><p>" +
        html(v.notes) +
        "</p><p>" +
        html(v.terms || "") +
        "</p>";
    }
    add.onclick = () => {
      addRow().querySelector("input").focus();
      preview();
    };
    addRow();
    form.oninput = preview;
    preview();
    reset.onclick = () => {
      if (!confirm("Start a new document and clear these entries?")) return;
      form.reset();
      group.querySelectorAll(".document-line").forEach((row) => row.remove());
      addRow();
      preview();
    };
    form.onsubmit = async (e) => {
      e.preventDefault();
      const v = read();
      submit.disabled = true;
      try {
        validate(v, packing);
        if (e.submitter === print) {
          preview();
          window.print();
          return;
        }
        const result = await renderDoc(id, v);
        if (active) {
          ctx.setResult(result);
          ctx.remember();
        }
      } catch (error) {
        if (active) ctx.setError(error.message);
      } finally {
        if (active) submit.disabled = false;
      }
    };
    return () => {
      active = false;
    };
  };
}
export const documents = Object.keys(types).map((id) => {
  const fields = formFields(id);
  const base = tool(
    id,
    "Prepare line items and export a paginated PDF on this device.",
    fields,
    (values, context) =>
      renderDoc(id, {
        currency: "USD",
        tax: 0,
        discount: 0,
        shipping: 0,
        ...values,
        items: context.items || [],
      }),
  );
  return {
    ...base,
    run({ values = {}, items = values.items, ...rest } = {}) {
      return base.run({ values, items, ...rest });
    },
    mount: editor(id, fields),
  };
});
