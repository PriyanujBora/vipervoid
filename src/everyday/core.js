import catalog from "../../docs/catalog.json" with { type: "json" };
const entries = new Map(catalog.map((item) => [item.id, item]));
export function field(key, label, value = "", type = "text", extra = {}) {
  return { key, label, type, value, ...extra };
}
export const num = (key, label, value, min, max) =>
  field(key, label, value, "number", { step: "any", min, max });
export const pick = (key, label, options) =>
  field(key, label, options[0], "select", { options });
export const area = (key, label, value = "") =>
  field(key, label, value, "textarea");
export function tool(id, description, fields, calculate, extra = {}) {
  const entry = entries.get(id);
  if (!entry) throw new Error("Unknown source route " + id);
  const category =
    entry.categories.find((c) =>
      ["design", "utilities", "business", "social"].includes(c),
    ) || entry.categories[0];
  return {
    id,
    title: entry.title,
    category: category[0].toUpperCase() + category.slice(1),
    description,
    input: "none",
    fields,
    ...extra,
    async run({ values = {}, ...context } = {}) {
      const data = {};
      for (const spec of fields) {
        const raw = values[spec.key] ?? spec.value;
        if (spec.type === "number") {
          const n = Number(raw);
          if (
            raw === "" ||
            !Number.isFinite(n) ||
            (spec.min != null && n < spec.min) ||
            (spec.max != null && n > spec.max)
          )
            throw Error("Check " + spec.label + ".");
          data[spec.key] = n;
        } else data[spec.key] = raw;
      }
      const result = await calculate(data, context);
      if (typeof result === "number" && !Number.isFinite(result))
        throw Error("The inputs do not produce a finite result.");
      return typeof result === "object" ? result : { text: String(result) };
    },
  };
}
export const fmt = (n) =>
  new Intl.NumberFormat("en-US", { maximumFractionDigits: 8 }).format(n);
export function check(ok, message) {
  if (!ok) throw Error(message);
}
export const round = (n, p = 2) => Number(n.toFixed(p));
export const gcd = (a, b) => {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
};
export const whole = (n, min, max) => {
  check(
    Number.isSafeInteger(n) && n >= min && n <= max,
    "Enter a whole number from " + min + " to " + max + ".",
  );
  return n;
};
export function list(s) {
  const a = String(s)
    .trim()
    .split(/[\s,;]+/);
  check(
    a[0] !== "" && a.every((x) => Number.isFinite(Number(x))),
    "Enter numbers separated by spaces, commas or new lines.",
  );
  return a.map(Number);
}
export function secureIndex(n) {
  whole(n, 1, 0x100000000);
  const limit = 0x100000000 - (0x100000000 % n);
  const sample = new Uint32Array(1);
  do {
    crypto.getRandomValues(sample);
  } while (sample[0] >= limit);
  return sample[0] % n;
}
export function html(s) {
  return String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
}
export const blobText = (text, filename, type) => ({
  text,
  blob: new Blob([text], { type }),
  filename,
});
