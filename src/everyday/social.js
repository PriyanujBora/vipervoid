import { captions } from "./captions.js";
import { lazyMount } from "../lazy-mount.js";
import { tool, num, field, pick, area, whole, check } from "./core.js";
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
};
async function compose(v, { files }) {
  const w = whole(v.width, 32, 4096),
    h = whole(v.height, 32, 4096);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = v.bg;
  ctx.fillRect(0, 0, w, h);
  let upsized = false;
  if (files?.[0]) {
    const image = await createImageBitmap(files[0]);
    try {
      const scale =
        v.fit === "Fill"
          ? Math.max(w / image.width, h / image.height)
          : Math.min(w / image.width, h / image.height);
      const dw = image.width * scale,
        dh = image.height * scale;
      upsized = scale > 1;
      ctx.drawImage(
        image,
        ((w - dw) * v.x) / 100,
        ((h - dh) * v.y) / 100,
        dw,
        dh,
      );
    } finally {
      image.close();
    }
  }
  if (v.title.trim()) {
    await document.fonts.ready;
    const pad = Math.max(12, w * 0.055),
      fontSize = Math.max(14, Math.min(w, h) * 0.09);
    ctx.font = "650 " + fontSize + "px Allo, sans-serif";
    ctx.textBaseline = "bottom";
    ctx.fillStyle = v.fg;
    ctx.shadowColor = "rgba(0,0,0,.42)";
    ctx.shadowBlur = fontSize * 0.12;
    const lines = [];
    let line = "";
    for (const part of v.title.trim().split(/\s+/)) {
      if (line && ctx.measureText(line + " " + part).width > w - 2 * pad) {
        lines.push(line);
        line = part;
      } else line += (line ? " " : "") + part;
    }
    lines.push(line);
    check(
      lines.length * (fontSize * 1.15) < h - pad,
      "Shorten the headline to fit the canvas.",
    );
    lines.forEach((s, i) =>
      ctx.fillText(
        s,
        pad,
        h - pad - (lines.length - i - 1) * fontSize * 1.15,
        w - 2 * pad,
      ),
    );
  }
  const type = v.format === "JPEG" ? "image/jpeg" : "image/png";
  const blob = await new Promise((r) => canvas.toBlob(r, type, 0.93));
  check(blob, "Your browser could not export this canvas.");
  return {
    blob,
    filename:
      "social-" + w + "x" + h + (type === "image/jpeg" ? ".jpg" : ".png"),
    text:
      w +
      " × " +
      h +
      " px" +
      (upsized ? " · image enlarged from original" : ""),
  };
}
function poster(id, dims) {
  return tool(
    id,
    "Frame a photo or headline at an editable export size.",
    [
      num("width", "Width (px)", dims[0], 32, 4096),
      num("height", "Height (px)", dims[1], 32, 4096),
      field("title", "Headline", ""),
      field("bg", "Background", "#364639", "color"),
      field("fg", "Headline color", "#ffffff", "color"),
      pick("fit", "Photo fit", ["Fill", "Contain"]),
      num("x", "Horizontal alignment (%)", 50, 0, 100),
      num("y", "Vertical alignment (%)", 50, 0, 100),
      pick("format", "Format", ["PNG", "JPEG"]),
    ],
    compose,
    { accept: ["image/*"], input: "none", filesOptional: true },
  );
}

const socialTools = Object.entries({
  ...sizes,
  "social-image-maker": [1080, 1080],
  "social-image-resizer": [1080, 1080],
}).map(([id, size]) => poster(id, size));
export const social = [
  ...socialTools.map(t => ({ ...t, mount: lazyMount(() => import('./social-studio.js').then(module => module.socialStudio(t))) })),
  ...captions,
];
