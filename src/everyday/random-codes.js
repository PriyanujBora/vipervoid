import { lazyMount } from "../lazy-mount.js";
import Decimal from "decimal.js";
import {
  tool,
  num,
  pick,
  field,
  area,
  secureIndex,
  check,
  whole,
} from "./core.js";
const random = (n) => secureIndex(n);
function shuffled(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    let j = random(i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
const count = num("count", "Count", 1, 1, 1000);
function drawNumbers({ min, max, decimals, count, order, unique }) {
  const precision = whole(decimals, 0, 8),
    scale = 10 ** precision;
  const first = new Decimal(min).times(scale).ceil().toNumber(),
    last = new Decimal(max).times(scale).floor().toNumber();
  const range = last - first + 1;
  check(
    Number.isSafeInteger(first) &&
      Number.isSafeInteger(last) &&
      range >= 1 &&
      range <= 2 ** 32,
    "Choose a range containing between 1 and 4,294,967,296 distinct values at this precision.",
  );
  whole(count, 1, 1000);
  check(
    !unique || count <= range,
    "There are fewer distinct values than draws.",
  );
  const draws = [],
    swaps = new Map();
  for (let i = 0; i < count; i++) {
    let chosen = random(unique ? range - i : range);
    if (unique) {
      const tail = range - i - 1,
        at = swaps.get(chosen) ?? chosen;
      swaps.set(chosen, swaps.get(tail) ?? tail);
      chosen = at;
    }
    draws.push(first + chosen);
  }
  if (order === "Ascending") draws.sort((a, b) => a - b);
  if (order === "Descending") draws.sort((a, b) => b - a);
  return draws
    .map((n) => new Decimal(n).dividedBy(scale).toFixed(precision))
    .join("\n");
}
const qrFormat = pick("format", "Export", ["PNG", "SVG"]);
const size = num("size", "Width (px)", 600, 128, 2048);
const ecc = pick("ecc", "Error correction", ["M", "L", "Q", "H"]);
const qrEsc = (s) => String(s).replace(/([\\;,:"])/g, "\\$1");
const vEsc = (s) =>
  String(s)
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/([,;])/g, "\\$1");
const qrMode = pick("mode", "Kind", [
  "Plain text or URL",
  "Email",
  "Telephone",
  "SMS",
]);
async function qr(text, { size, format, ecc }, name) {
  check(text?.length, "Enter content to encode.");
  const { default: QR } = await import("qrcode");
  const options = { width: size, errorCorrectionLevel: ecc, margin: 4 };
  if (format === "SVG") {
    const svg = await QR.toString(text, { ...options, type: "svg" });
    const blob = new Blob([svg], { type: "image/svg+xml" });
    return { blob, preview: blob, filename: name + ".svg" };
  }
  const canvas = await QR.toCanvas(text, options);
  return {
    blob: await new Promise((r) => canvas.toBlob(r)),
    filename: name + ".png",
  };
}
const barcode = (format, value) => {
  check(value.trim(), "Enter a barcode value.");
  return import("jsbarcode").then(({ default: generate }) => {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    try {
      generate(svg, value.trim(), {
        format,
        height: 90,
        margin: 16,
        displayValue: true,
      });
    } catch {
      throw Error(
        "The value is invalid for " +
          format +
          ". Check the length, characters and check digit.",
      );
    }
    const blob = new Blob([new XMLSerializer().serializeToString(svg)], {
      type: "image/svg+xml",
    });
    return { blob, preview: blob, filename: "barcode.svg" };
  });
};
const entries = [
  tool(
    "random-number",
    "Draw random integers or fixed-precision decimals within inclusive bounds.",
    [
      num("min", "Minimum", 1),
      num("max", "Maximum", 100),
      num("decimals", "Decimal places", 0, 0, 8),
      count,
      pick("order", "Order", ["Draw order", "Ascending", "Descending"]),
      field("unique", "Unique values", false, "checkbox"),
    ],
    drawNumbers,
  ),
  tool(
    "random-color",
    "Generate colors and read their hexadecimal, RGB and HSL values.",
    [count],
    async ({ count }) => {
      whole(count, 1, 1000);
      const { formatHsl } = await import("culori");
      return Array.from({ length: count }, () => {
        const rgb = Array.from({ length: 3 }, () => random(256)),
          hex = "#" + rgb.map((n) => n.toString(16).padStart(2, "0")).join("");
        return hex + "  rgb(" + rgb.join(" ") + ")  " + formatHsl(hex);
      }).join("\n");
    },
  ),
  tool(
    "random-name",
    "Generate fictional sample names or usernames.",
    [
      count,
      pick("mode", "Style", ["Name", "First name", "Last name", "Username"]),
    ],
    ({ count, mode }) => {
      whole(count, 1, 1000);
      const starts = [
          "Al",
          "Vi",
          "Ke",
          "Sa",
          "Lo",
          "Nu",
          "Te",
          "Ari",
          "Le",
          "Kai",
          "Dai",
          "Me",
        ],
        ends = [
          "ra",
          "lin",
          "vo",
          "mi",
          "din",
          "sel",
          "no",
          "ri",
          "wen",
          "la",
          "zel",
          "ren",
        ],
        name = () => starts[random(starts.length)] + ends[random(ends.length)];
      return Array.from({ length: count }, () =>
        mode === "First name" || mode === "Last name"
          ? name()
          : mode === "Name"
            ? name() + " " + name()
            : (name() + name() + random(100)).toLowerCase(),
      ).join("\n");
    },
  ),
  tool(
    "random-picker",
    "Shuffle your list and draw distinct entries.",
    [area("items", "Choices, one per line", "Blue\nGreen\nOrange"), count],
    ({ items, count }) => {
      let options = items
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean);
      whole(count, 1, options.length);
      return shuffled(options).slice(0, count).join("\n");
    },
  ),
  tool(
    "dice-roller",
    "Roll dice of any size or flip coins.",
    [
      pick("mode", "Mode", ["Dice", "Coins"]),
      num("n", "Number of rolls", 2, 1, 100),
      num("sides", "Sides per die", 6, 2, 10000),
    ],
    ({ mode, n, sides }) => {
      whole(n, 1, 100);
      whole(sides, 2, 10000);
      let rolls = Array.from(
        { length: n },
        () => random(mode === "Coins" ? 2 : sides) + 1,
      );
      return mode === "Coins"
        ? rolls.map((v) => (v === 1 ? "Heads" : "Tails")).join(", ")
        : rolls.join(" + ") + " = " + rolls.reduce((a, b) => a + b, 0);
    },
  ),
  ...["number-to-words", "amount-in-words"].map((id) =>
    tool(
      id,
      "Write a number in English using US or Indian conventions.",
      [
        field("n", "Number", "1250.50"),
        pick("locale", "English convention", ["US (USD)", "India (INR)"]),
      ],
      async ({ n, locale }) => {
        check(
          /^[+-]?\d+(?:\.\d+)?$/.test(n.trim()),
          "Enter digits and an optional decimal point.",
        );
        const m = locale.startsWith("US")
          ? await import("to-words/en-US")
          : await import("to-words/en-IN");
        return id === "amount-in-words"
          ? m.toCurrency(n.trim())
          : m.toWords(n.trim());
      },
    ),
  ),
  tool(
    "qr-generator",
    "Encode text, a link, email, telephone number or SMS.",
    [
      qrMode,
      area("data", "Content", "https://example.org"),
      size,
      ecc,
      qrFormat,
    ],
    (v) =>
      qr(
        ({ Email: "mailto:", Telephone: "tel:", SMS: "sms:" }[v.mode] || "") +
          v.data,
        v,
        "qr-code",
      ),
  ),
  tool(
    "wifi-qr",
    "Create a scannable Wi-Fi configuration.",
    [
      field("ssid", "Network name", "Guest"),
      pick("security", "Security", ["WPA", "WEP", "nopass"]),
      field("password", "Wi-Fi password", "", "password"),
      field("hidden", "Hidden network", false, "checkbox"),
      size,
      ecc,
      qrFormat,
    ],
    (v) => {
      check(v.ssid, "Enter the network name.");
      return qr(
        "WIFI:T:" +
          v.security +
          ";S:" +
          qrEsc(v.ssid) +
          ";" +
          (v.security === "nopass" ? "" : "P:" + qrEsc(v.password) + ";") +
          "H:" +
          (v.hidden ? "true" : "false") +
          ";;",
        v,
        "wifi",
      );
    },
  ),
  tool(
    "vcard-qr",
    "Create a scannable contact card.",
    [
      field("name", "Full name", "Alex Morgan"),
      field("phone", "Phone"),
      field("email", "Email"),
      field("org", "Organization"),
      size,
      ecc,
      qrFormat,
    ],
    (v) => {
      check(v.name.trim(), "Enter a contact name.");
      return qr(
        [
          "BEGIN:VCARD",
          "VERSION:3.0",
          "FN:" + vEsc(v.name),
          "N:" + vEsc(v.name) + ";;;;",
          "TEL:" + vEsc(v.phone),
          "EMAIL:" + vEsc(v.email),
          "ORG:" + vEsc(v.org),
          "END:VCARD",
        ].join("\r\n"),
        v,
        "contact",
      );
    },
  ),
  ...["barcode-generator", "ean-barcode", "upc-barcode"].map((id) => {
    const options =
      id === "ean-barcode"
        ? ["EAN13"]
        : id === "upc-barcode"
          ? ["UPC"]
          : ["CODE128", "EAN13", "UPC", "EAN8", "CODE39"];
    return tool(
      id,
      "Create a scalable barcode with a readable value.",
      [
        pick("mode", "Symbology", options),
        field(
          "value",
          "Data",
          id === "ean-barcode"
            ? "400638133393"
            : id === "upc-barcode"
              ? "12345678901"
              : "vipervoid-101",
        ),
      ],
      (v) => barcode(v.mode, v.value),
    );
  }),
  tool(
    "qr-scanner",
    "Decode a QR code from an image on your device.",
    [],
    async (v, { files }) => {
      check(files?.[0], "Choose a QR code image.");
      let image = await createImageBitmap(files[0]);
      try {
        const scale = Math.min(1, 2400 / Math.max(image.width, image.height));
        const c = document.createElement("canvas");
        c.width = Math.max(1, Math.round(image.width * scale));
        c.height = Math.max(1, Math.round(image.height * scale));
        let ctx = c.getContext("2d");
        ctx.drawImage(image, 0, 0, c.width, c.height);
        const { default: readQR } = await import("jsqr");
        const out = readQR(
          ctx.getImageData(0, 0, c.width, c.height).data,
          c.width,
          c.height,
        );
        check(
          out,
          "No readable QR code was found. Try a closer, sharper crop.",
        );
        return out.data;
      } finally {
        image.close();
      }
    },
    { accept: ["image/*"] },
  ),
];

export const codes = entries.map((t) =>
  ["qr-generator", "vcard-qr", "wifi-qr"].includes(t.id)
    ? {
        ...t,
        mount: lazyMount(() =>
          import("./qr-studio.js").then((module) => module.qrEditor(t.id)),
        ),
      }
    : t.id === "qr-scanner"
      ? {
          ...t,
          mount: lazyMount(() =>
            import("./qr-studio.js").then((module) => module.qrCamera(t)),
          ),
        }
      : t,
);
