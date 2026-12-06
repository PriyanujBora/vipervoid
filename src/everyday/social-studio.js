import { check, whole } from "./core.js";
export const presets = {
  "Instagram post": [1080, 1080],
  "Instagram story": [1080, 1920],
  "X post": [1600, 900],
  "X header": [1500, 500],
  "LinkedIn post": [1200, 627],
  "LinkedIn banner": [1584, 396],
  "YouTube thumbnail": [1280, 720],
  "YouTube banner": [2560, 1440],
  "Profile picture": [800, 800],
  "Open Graph": [1200, 630],
};
const node = (tag, props, parent) => {
  const n = document.createElement(tag);
  Object.assign(n, props);
  parent?.append(n);
  return n;
};
function wrap(ctx, text, x, y, width, size, align) {
  ctx.textAlign = align;
  ctx.textBaseline = "top";
  const lines = [];
  let line = "";
  for (const word of text.trim().split(/\s+/u)) {
    if (line && ctx.measureText(line + " " + word).width > width) {
      lines.push(line);
      line = word;
    } else line += (line ? " " : "") + word;
  }
  if (line) lines.push(line);
  for (const l of lines) {
    ctx.fillText(l, x, y, width);
    y += size * 1.16;
  }
  return y;
}
function draw(canvas, v, image, preview) {
  const w = Number(v.width),
    h = Number(v.height);
  whole(w, 32, 4096);
  whole(h, 32, 4096);
  const scale = preview ? Math.min(1, 850 / w, 520 / h) : 1;
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);
  ctx.save();
  if (v.round) {
    ctx.beginPath();
    ctx.ellipse(
      w / 2,
      h / 2,
      Math.min(w, h) / 2,
      Math.min(w, h) / 2,
      0,
      0,
      Math.PI * 2,
    );
    ctx.clip();
  }
  if (v.background === "Gradient") {
    const fill = ctx.createLinearGradient(0, h, w, 0);
    [v.bg, v.second, v.third, v.fourth].forEach((c, i) =>
      fill.addColorStop(i / 3, c),
    );
    ctx.fillStyle = fill;
  } else ctx.fillStyle = v.bg;
  ctx.fillRect(0, 0, w, h);
  if (image) {
    const zoom =
      ((v.fit === "Fill"
        ? Math.max(w / image.width, h / image.height)
        : Math.min(w / image.width, h / image.height)) *
        Number(v.zoom)) /
      100;
    const dw = image.width * zoom,
      dh = image.height * zoom;
    ctx.drawImage(
      image,
      ((w - dw) * Number(v.x)) / 100,
      ((h - dh) * Number(v.y)) / 100,
      dw,
      dh,
    );
  }
  const pad = w * 0.055,
    font = (Math.min(w, h) * Number(v.textSize)) / 100,
    start = v.align === "Center" ? w / 2 : pad,
    align = v.align === "Center" ? "center" : "left",
    span = w - pad * 2;
  if (v.title || v.subtitle) {
    if (v.overlay === "Dark") {
      const veil = ctx.createLinearGradient(0, h * 0.4, 0, h);
      veil.addColorStop(0, "transparent");
      veil.addColorStop(1, "rgba(0,0,0,.8)");
      ctx.fillStyle = veil;
      ctx.fillRect(0, 0, w, h);
    }
    const y = (h * Number(v.textY)) / 100;
    if (v.overlay === "Card") {
      ctx.fillStyle = "rgba(0,0,0,.65)";
      ctx.fillRect(
        pad * 0.5,
        Math.max(0, y - pad * 0.25),
        w - pad,
        Math.min(h - y + pad * 0.25, font * 3.2),
      );
    }
    ctx.font = "650 " + font + "px Allo, sans-serif";
    ctx.fillStyle = v.fg;
    const end = v.title ? wrap(ctx, v.title, start, y, span, font, align) : y;
    ctx.font = "400 " + font * 0.52 + "px Allo, sans-serif";
    if (v.subtitle)
      wrap(ctx, v.subtitle, start, end + font * 0.14, span, font * 0.52, align);
  }
  ctx.restore();
  if (preview && v.safe) {
    ctx.save();
    ctx.strokeStyle = "#ffca52";
    ctx.lineWidth = 3 / scale;
    ctx.setLineDash([7 / scale, 5 / scale]);
    const aspect = w / h;
    const inset = aspect > 2.3 ? 0.2 : 0.08;
    ctx.strokeRect(w * inset, h * 0.12, w * (1 - 2 * inset), h * 0.76);
    ctx.restore();
  }
}
export function socialStudio(tool) {
  return (el, ctx) => {
    let active = true,
      image = null;
    const canvas = node("canvas", { className: "social-preview" }, el);
    const info = node("p", { className: "compatibility" }, el);
    const grid = node("div", { className: "field-grid" }, el),
      inputs = {};
    function control(key, label, type, val, options = [], min, max) {
      const l = node(
          "label",
          { textContent: label, className: "input-label" },
          grid,
        ),
        n = node(type === "select" ? "select" : "input", {}, l);
      n.setAttribute("aria-label", label);
      if (type !== "select") n.type = type;
      options.forEach((v) => node("option", { value: v, textContent: v }, n));
      if (type === "checkbox") n.checked = val;
      else n.value = val;
      if (min != null) n.min = min;
      if (max != null) n.max = max;
      inputs[key] = n;
      return n;
    }
    const dims = tool.fields
        .filter((f) => ["width", "height"].includes(f.key))
        .map((f) => f.value),
      preset =
        Object.keys(presets).find((k) => presets[k].join() === dims.join()) ||
        "Custom";
    const layout = control("preset", "Platform size", "select", preset, [
      ...Object.keys(presets),
      "Custom",
    ]);
    control("width", "Width (px)", "number", dims[0], [], 32, 4096);
    control("height", "Height (px)", "number", dims[1], [], 32, 4096);
    control("title", "Headline", "text", "");
    control("subtitle", "Subtitle", "text", "");
    control("align", "Alignment", "select", "Left", ["Left", "Center"]);
    control("textY", "Text position (%)", "range", 64, [], 0, 95);
    control("textSize", "Text size (%)", "range", 8, [], 1, 21);
    control("fg", "Text color", "color", "#ffffff");
    control("overlay", "Text backing", "select", "Dark", [
      "Dark",
      "Card",
      "None",
    ]);
    control("background", "Background", "select", "Solid", [
      "Solid",
      "Gradient",
    ]);
    [
      ["bg", "Color 1", "#445741"],
      ["second", "Color 2", "#60785b"],
      ["third", "Color 3", "#818e68"],
      ["fourth", "Color 4", "#b6ae89"],
    ].forEach(([k, l, val]) => control(k, l, "color", val));
    control("fit", "Photo fit", "select", "Fill", ["Fill", "Contain"]);
    control("zoom", "Photo scale (%)", "range", 100, [], 20, 300);
    control("x", "Horizontal alignment (%)", "range", 50, [], 0, 100);
    control("y", "Vertical alignment (%)", "range", 50, [], 0, 100);
    control(
      "round",
      "Circle crop",
      "checkbox",
      tool.id === "profile-picture-maker",
    );
    control("safe", "Show safe area guide", "checkbox", false);
    function values() {
      return Object.fromEntries(
        Object.entries(inputs).map(([k, n]) => [
          k,
          n.type === "checkbox" ? n.checked : n.value,
        ]),
      );
    }
    function paint() {
      if (!active) return;
      try {
        draw(canvas, values(), image, true);
        info.textContent =
          inputs.width.value +
          " × " +
          inputs.height.value +
          " px" +
          (image ? " · " + image.width + " × " + image.height + " source" : "");
      } catch (e) {
        info.textContent = e.message;
      }
    }
    const controls = node("div", { className: "button-row" }, el);
    function btn(s, fn) {
      const b = node(
        "button",
        { type: "button", className: "button", textContent: s },
        controls,
      );
      b.onclick = fn;
    }
    btn(image ? "Change photo" : "Choose photo", () => ctx.pickFiles());
    async function output(format) {
      try {
        const c = node("canvas", {});
        draw(c, values(), image, false);
        const blob = await new Promise((r) =>
          c.toBlob(r, format === "JPEG" ? "image/jpeg" : "image/png", 0.94),
        );
        check(blob, "Could not encode the image.");
        if (active) {
          ctx.setResult({
            blob,
            filename:
              "social-" +
              c.width +
              "x" +
              c.height +
              (format === "JPEG" ? ".jpg" : ".png"),
          });
          ctx.remember();
        }
      } catch (e) {
        ctx.setError(e.message);
      }
    }
    btn("Export PNG", () => output("PNG"));
    btn("Export JPEG", () => output("JPEG"));
    grid.oninput = (e) => {
      if (e.target === layout && presets[layout.value]) {
        [inputs.width.value, inputs.height.value] = presets[layout.value];
      } else if (e.target === inputs.width || e.target === inputs.height)
        layout.value = "Custom";
      paint();
    };
    paint();
    document.fonts.ready.then(paint);
    if (ctx.files?.length)
      createImageBitmap(ctx.files.at(-1))
        .then((bitmap) => {
          if (!active) {
            bitmap.close();
            return;
          }
          image = bitmap;
          paint();
        })
        .catch(() => {
          if (active) ctx.setError("The selected photo could not be decoded.");
        });
    return () => {
      active = false;
      image?.close();
    };
  };
}
