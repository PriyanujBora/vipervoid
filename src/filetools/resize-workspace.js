import { image } from "./shared.js";

const presets = {
  Original: null,
  "25%": 0.25,
  "50%": 0.5,
  "75%": 0.75,
  "4K": [3840, 2160],
  "1080p": [1920, 1080],
  "720p": [1280, 720],
  Square: [1080, 1080],
  "Portrait 4:5": [1080, 1350],
  "Story 9:16": [1080, 1920],
  "OG image": [1200, 630],
  Avatar: [512, 512],
};
function add(parent, tag, props) {
  const el = document.createElement(tag);
  Object.assign(el, props);
  parent.append(el);
  return el;
}
function control(grid, label, tag, props, options) {
  const wrap = add(grid, "label", {
      textContent: label,
      className: "input-label",
    }),
    field = add(wrap, tag, props);
  field.setAttribute("aria-label", label);
  for (const [value, title] of options || [])
    add(field, "option", { value, textContent: title });
  return field;
}
export function resizeEditor(tool) {
  return (root, ctx) => {
    const file = ctx.files[0];
    if (!file) {
      const choose = add(root, "button", {
        textContent: "Choose an image",
        type: "button",
        className: "button primary",
      });
      choose.onclick = ctx.pickFiles;
      return;
    }
    let disposed = false,
      ratio = 1,
      original;
    const preview = add(root, "canvas", {
      className: "resize-preview",
      ariaLabel: "Resized image preview",
    });
    const info = add(root, "output", { className: "resize-dimensions" });
    const grid = add(root, "div", { className: "field-grid" });
    const preset = control(grid, "Size preset", "select", {}, [
      ...Object.keys(presets).map((k) => [k, k]),
      ["Custom", "Custom"],
    ]);
    const w = control(grid, "Width (px)", "input", {
        type: "number",
        min: "1",
        max: "16384",
        step: "1",
      }),
      h = control(grid, "Height (px)", "input", {
        type: "number",
        min: "1",
        max: "16384",
        step: "1",
      });
    const pct = control(grid, "Scale from original (%)", "input", {
      type: "number",
      min: ".01",
      step: "any",
    });
    const lock = control(grid, "Lock proportions", "input", {
      type: "checkbox",
      checked: true,
    });
    const format = control(
      grid,
      "Output format",
      "select",
      {},
      ["png", "jpeg", "webp", "avif"].map((k) => [k, k.toUpperCase()]),
    );
    format.value =
      ["png", "jpeg", "webp", "avif"].find(
        (type) => file.type === "image/" + type,
      ) || "png";
    const quality = control(grid, "Quality (%)", "input", {
      type: "number",
      min: "1",
      max: "100",
      step: "1",
      value: "85",
    });
    const save = add(root, "button", {
      className: "button primary",
      type: "button",
      textContent: "Export image",
      disabled: true,
    });
    function draw() {
      if (!original || disposed) return;
      const width = Number(w.value),
        height = Number(h.value);
      const valid =
        [width, height].every(
          (n) => Number.isInteger(n) && n >= 1 && n <= 16384,
        ) && width * height <= 64000000;
      quality.disabled = format.value === "png";
      save.disabled = !valid || (!quality.disabled && !quality.checkValidity());
      if (!valid) {
        info.textContent =
          "Choose dimensions up to 16,384 px per side and 64 megapixels.";
        return;
      }
      const s = Math.min(1, 800 / width, 500 / height);
      preview.width = Math.max(1, Math.round(width * s));
      preview.height = Math.max(1, Math.round(height * s));
      const g = preview.getContext("2d");
      if (format.value === "jpeg") {
        g.fillStyle = "#fff";
        g.fillRect(0, 0, preview.width, preview.height);
      }
      g.drawImage(original, 0, 0, preview.width, preview.height);
      info.textContent =
        original.naturalWidth +
        " × " +
        original.naturalHeight +
        " → " +
        width +
        " × " +
        height +
        " px";
    }
    image(file)
      .then((img) => {
        if (disposed) return;
        original = img;
        ratio = img.naturalWidth / img.naturalHeight;
        w.value = img.naturalWidth;
        h.value = img.naturalHeight;
        pct.value = "100";
        draw();
      })
      .catch((err) => {
        if (!disposed) ctx.setError(err.message);
      });
    preset.onchange = () => {
      if (!original || preset.value === "Custom") return;
      const target = presets[preset.value];
      if (Array.isArray(target)) {
        [w.value, h.value] = target;
        ratio = target[0] / target[1];
        pct.value = "";
      } else {
        const s = target || 1;
        w.value = Math.max(1, Math.round(original.naturalWidth * s));
        h.value = Math.max(1, Math.round(original.naturalHeight * s));
        pct.value = s * 100;
        ratio = original.naturalWidth / original.naturalHeight;
      }
      draw();
    };
    for (const [field, other, multiplier] of [
      [w, h, () => 1 / ratio],
      [h, w, () => ratio],
    ]) {
      field.oninput = () => {
        preset.value = "Custom";
        if (lock.checked && Number(field.value) > 0)
          other.value = Math.max(
            1,
            Math.round(Number(field.value) * multiplier()),
          );
        pct.value = "";
        draw();
      };
    }
    lock.onchange = () => {
      if (Number(w.value) > 0 && Number(h.value) > 0)
        ratio = Number(w.value) / Number(h.value);
    };
    pct.oninput = () => {
      if (!original) return;
      preset.value = "Custom";
      const scale = Number(pct.value) / 100;
      if (!Number.isFinite(scale) || scale <= 0) {
        w.value = "";
        h.value = "";
        draw();
        return;
      }
      ratio = original.naturalWidth / original.naturalHeight;
      w.value = Math.max(1, Math.round(original.naturalWidth * scale));
      h.value = Math.max(1, Math.round(original.naturalHeight * scale));
      draw();
    };
    format.onchange = quality.oninput = draw;
    save.onclick = async () => {
      save.disabled = true;
      try {
        const result = await tool.run({
          files: [file],
          values: {
            width: +w.value,
            height: +h.value,
            format: format.value,
            quality: +quality.value,
          },
        });
        if (!disposed) {
          ctx.setResult(result);
          ctx.remember();
        }
      } catch (e) {
        if (!disposed) ctx.setError(e.message);
      } finally {
        if (!disposed) draw();
      }
    };
    return () => {
      disposed = true;
      preview.width = preview.height = 1;
    };
  };
}
