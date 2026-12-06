import { tool, num, pick, field, check, whole } from "./core.js";
const input = { input: "both", accept: [".txt", "text/plain"] };
async function source(c) {
  return c.text || (await c.files?.[0]?.text()) || "";
}
const splitGraphemes = (s) =>
  Array.from(
    new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(s),
    (v) => v.segment,
  );
const platforms = {
  "X / Twitter": 280,
  Threads: 500,
  Bluesky: 300,
  Mastodon: 500,
  Instagram: 2200,
  LinkedIn: 3000,
  SMS: 160,
  Custom: null,
};
export function threadParts(text, limit, style = "(1/5)") {
  check(text.trim(), "Enter text to split.");
  whole(limit, 12, 50000);
  const all = splitGraphemes(text.trim());
  const suffix = (i, total) =>
    style === "None"
      ? ""
      : style === "1/5"
        ? " " + i + "/" + total
        : " (" + i + "/" + total + ")";
  let total = 1,
    pieces = [];
  for (let pass = 0; pass < 18; pass++) {
    pieces = [];
    let start = 0;
    while (start < all.length) {
      const cap = limit - suffix(pieces.length + 1, total).length;
      check(cap > 0, "Increase the character limit.");
      let end = Math.min(start + cap, all.length);
      if (end < all.length) {
        for (let k = end; k > start + cap * 0.45; k--) {
          if (/\s/u.test(all[k])) {
            end = k;
            break;
          }
        }
      }
      pieces.push(all.slice(start, end).join("").trimEnd());
      start = end;
      while (start < all.length && /^\s+$/u.test(all[start])) start++;
    }
    if (total === pieces.length) break;
    total = pieces.length;
  }
  return pieces.map((s, i) => s + suffix(i + 1, pieces.length));
}
export const captions = [
  tool(
    "social-character-counter",
    "Compare post length with common platform limits.",
    [num("limit", "Custom limit", 280, 1, 100000)],
    async (v, c) => {
      const s = await source(c),
        n = splitGraphemes(s).length;
      return (
        n +
        " visible characters\n" +
        s.length +
        " UTF-16 units\n" +
        (s.trim().match(/\S+/gu) || []).length +
        " words\n" +
        (v.limit - n) +
        " remaining against your limit\n\n" +
        Object.entries(platforms)
          .filter(([, limit]) => limit)
          .map(
            ([platform, limit]) => platform + "  " + (limit - n) + " remaining",
          )
          .join("\n") +
        "\n\nCounts use graphemes. Platform rules for links and characters can differ."
      );
    },
    input,
  ),
  tool(
    "hashtag-formatter",
    "Turn one phrase per line or comma into a reusable hashtag list.",
    [
      pick("style", "Capitalization", ["As typed", "CamelCase", "lowercase"]),
      num("max", "Maximum hashtags", 30, 1, 500),
      field("sort", "Sort A–Z", false, "checkbox"),
      pick("layout", "Separator", ["Space", "New line"]),
    ],
    async (v, c) => {
      const str = await source(c);
      const groups = str
        .split(/[\n,#]+/u)
        .map((s) => s.trim())
        .filter(Boolean);
      let tags = groups
        .map((g) => {
          const words = g.match(/[\p{L}\p{N}\p{M}_]+/gu) || [];
          return words
            .map((w) =>
              v.style === "CamelCase"
                ? w.slice(0, 1).toLocaleUpperCase() +
                  w.slice(1).toLocaleLowerCase()
                : v.style === "lowercase"
                  ? w.toLocaleLowerCase()
                  : w,
            )
            .join("");
        })
        .filter(Boolean);
      tags = [...new Set(tags)];
      if (v.sort) tags.sort((a, b) => a.localeCompare(b));
      return tags
        .slice(0, whole(v.max, 1, 500))
        .map((s) => "#" + s)
        .join(v.layout === "Space" ? " " : "\n");
    },
    input,
  ),
  ...["caption-formatter", "line-break-formatter"].map((id) =>
    tool(
      id,
      "Format a caption while preserving the paragraph breaks you choose.",
      [
        field("keep", "Keep blank paragraphs", true, "checkbox"),
        field("trim", "Trim line edges", true, "checkbox"),
        field("collapse", "Collapse extra spaces", true, "checkbox"),
        field("tags", "Move hashtags to the end", false, "checkbox"),
        pick("blank", "Blank line style", [
          "Blank line",
          "Instagram-safe blank",
          "Dot",
        ]),
      ],
      async (v, c) => {
        let text = (await source(c)).replace(/\r\n?/g, "\n"),
          tags = [];
        if (v.tags) {
          text = text.replace(
            /(^|\s)(#[\p{L}\p{N}\p{M}_]+)/gu,
            (_, space, tag) => {
              tags.push(tag);
              return space;
            },
          );
        }
        let lines = text.split("\n").map((s) => {
          if (v.trim) s = s.trim();
          if (v.collapse) s = s.replace(/[^\S\n]+/g, " ");
          return s;
        });
        if (!v.keep) lines = lines.filter((s) => s.trim());
        else {
          const blank =
            v.blank === "Dot"
              ? "."
              : v.blank === "Instagram-safe blank"
                ? "\u2800"
                : "";
          lines = lines.map((s) => (s.trim() ? s : blank));
        }
        if (tags.length) lines.push("", [...new Set(tags)].join(" "));
        return lines.join("\n");
      },
      input,
    ),
  ),
  tool(
    "thread-splitter",
    "Split a long post into numbered parts without breaking a grapheme.",
    [
      pick("platform", "Platform", Object.keys(platforms)),
      num("limit", "Custom limit", 280, 12, 50000),
      pick("numbering", "Numbering", ["(1/5)", "1/5", "None"]),
    ],
    async (v, c) =>
      threadParts(
        await source(c),
        platforms[v.platform] ?? v.limit,
        v.numbering,
      ).join("\n\n"),
    input,
  ),
];
