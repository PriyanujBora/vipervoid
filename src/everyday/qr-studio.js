import { check, html } from "./core.js";
const modes = [
  "Link",
  "Text",
  "Wi-Fi",
  "Email",
  "Phone",
  "SMS",
  "Contact",
  "Location",
];
const fields = {
  Link: [["url", "URL", "https://example.org"]],
  Text: [["text", "Content", ""]],
  "Wi-Fi": [
    ["network", "Network name", ""],
    ["key", "Wi-Fi password", ""],
    ["security", "Security", "WPA"],
    ["hidden", "Hidden network", false],
  ],
  Email: [
    ["address", "Email address", ""],
    ["subject", "Subject", ""],
    ["message", "Message", ""],
  ],
  Phone: [["phone", "Phone number", ""]],
  SMS: [
    ["phone", "Phone number", ""],
    ["message", "Message", ""],
  ],
  Contact: [
    ["name", "Full name", ""],
    ["org", "Organization", ""],
    ["phone", "Phone number", ""],
    ["address", "Email address", ""],
  ],
  Location: [
    ["latitude", "Latitude", "0"],
    ["longitude", "Longitude", "0"],
  ],
};
const node = (tag, props, parent) => {
  const n = document.createElement(tag);
  Object.assign(n, props);
  parent?.append(n);
  return n;
};
const wesc = (s) => s.replace(/([\\;,:"])/g, "\\$1"),
  vesc = (s) =>
    s
      .replace(/\\/g, "\\\\")
      .replace(/\r?\n/g, "\\n")
      .replace(/([,;])/g, "\\$1");
function payload(mode, v) {
  const need = (k) => {
    check(
      v[k]?.trim(),
      "Enter " + fields[mode].find((f) => f[0] === k)[1].toLowerCase() + ".",
    );
    return v[k];
  };
  if (mode === "Link") return need("url");
  if (mode === "Text") return need("text");
  if (mode === "Phone") return "tel:" + need("phone");
  if (mode === "SMS")
    return "sms:" + need("phone") + "?body=" + encodeURIComponent(v.message);
  if (mode === "Email")
    return (
      "mailto:" +
      need("address") +
      "?subject=" +
      encodeURIComponent(v.subject) +
      "&body=" +
      encodeURIComponent(v.message)
    );
  if (mode === "Wi-Fi")
    return (
      "WIFI:T:" +
      v.security +
      ";S:" +
      wesc(need("network")) +
      ";" +
      (v.security === "nopass" ? "" : "P:" + wesc(v.key) + ";") +
      "H:" +
      Boolean(v.hidden) +
      ";;"
    );
  if (mode === "Location") {
    check(
      v.latitude.trim() &&
        v.longitude.trim() &&
        Math.abs(Number(v.latitude)) <= 90 &&
        Math.abs(Number(v.longitude)) <= 180,
      "Enter valid latitude and longitude.",
    );
    return "geo:" + Number(v.latitude) + "," + Number(v.longitude);
  }
  return [
    "BEGIN:VCARD",
    "VERSION:3.0",
    "FN:" + vesc(need("name")),
    "N:" + vesc(v.name) + ";;;;",
    "TEL:" + vesc(v.phone),
    "EMAIL:" + vesc(v.address),
    "ORG:" + vesc(v.org),
    "END:VCARD",
  ].join("\r\n");
}
function drawCode(matrix, style) {
  const side = matrix.size,
    extra = Number(style.margin),
    width = Number(style.width);
  check(
    Number.isInteger(width) &&
      width >= 128 &&
      width <= 2048 &&
      Number.isInteger(extra) &&
      extra >= 0 &&
      extra <= 32,
    "Choose a width from 128–2048 px and a quiet zone from 0–32 modules.",
  );
  const size = side + extra * 2,
    back = html(style.bg),
    color = html(style.fg),
    rects = [],
    circles = [];
  for (let y = 0; y < side; y++)
    for (let x = 0; x < side; x++)
      if (matrix.get(y, x)) {
        const finder =
          (x < 7 && y < 7) ||
          (x >= side - 7 && y < 7) ||
          (x < 7 && y >= side - 7);
        if (style.round && !finder)
          circles.push(
            '<circle cx="' +
              (x + extra + 0.5) +
              '" cy="' +
              (y + extra + 0.5) +
              '" r=".49"/>',
          );
        else rects.push("M" + (x + extra) + " " + (y + extra) + "h1v1h-1z");
      }
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    width +
    '" height="' +
    width +
    '" viewBox="0 0 ' +
    size +
    " " +
    size +
    '"><rect width="' +
    size +
    '" height="' +
    size +
    '" fill="' +
    back +
    '"/><g fill="' +
    color +
    '"><path shape-rendering="crispEdges" d="' +
    rects.join("") +
    '"/>' +
    circles.join("") +
    "</g></svg>"
  );
}
export function qrEditor(id) {
  return (el, ctx) => {
    let live = true,
      revision = 0,
      values = {},
      currentSvg = "",
      url;
    const preview = node(
        "img",
        { className: "qr-preview", alt: "QR code preview" },
        el,
      ),
      meta = node("p", { className: "compatibility" }, el),
      grid = node("div", { className: "field-grid" }, el);
    function add(root, label, type, initial, options = [], key) {
      const l = node(
        "label",
        { textContent: label, className: "input-label" },
        root,
      );
      const n = node(
        type === "select"
          ? "select"
          : type === "textarea"
            ? "textarea"
            : "input",
        {},
        l,
      );
      n.setAttribute("aria-label", label);
      if (n.tagName === "INPUT") n.type = type;
      if (key) n.name = key;
      options.forEach((s) => node("option", { textContent: s, value: s }, n));
      if (type === "checkbox") n.checked = initial;
      else n.value = initial;
      return n;
    }
    const mode = add(
      grid,
      "Content type",
      "select",
      id === "wifi-qr" ? "Wi-Fi" : id === "vcard-qr" ? "Contact" : "Link",
      modes,
      "mode",
    );
    const body = node("div", { className: "field-grid qr-body" }, el),
      style = node("div", { className: "field-grid" }, el);
    const controls = {
      ecc: add(style, "Error correction", "select", "M", ["L", "M", "Q", "H"]),
      fg: add(style, "Foreground", "color", "#101710"),
      bg: add(style, "Background", "color", "#ffffff"),
      margin: add(style, "Quiet zone (modules)", "number", 4),
      width: add(style, "Width (px)", "number", 600),
      round: add(style, "Round dots", "checkbox", false),
    };
    const get = (n) => (n.type === "checkbox" ? n.checked : n.value);
    async function render() {
      const task = ++revision;
      currentSvg = "";
      try {
        const data = payload(
          mode.value,
          Object.fromEntries(
            Object.entries(values).map(([k, n]) => [k, get(n)]),
          ),
        );
        const style = Object.fromEntries(
          Object.entries(controls).map(([k, n]) => [k, get(n)]),
        );
        const { default: QR } = await import("qrcode");
        const matrix = QR.create(data, {
          errorCorrectionLevel: style.ecc,
        }).modules;
        const svg = drawCode(matrix, style);
        if (!live || task !== revision) return;
        if (url) URL.revokeObjectURL(url);
        currentSvg = svg;
        url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
        preview.hidden = false;
        preview.src = url;
        meta.textContent = matrix.size + " × " + matrix.size + " modules";
      } catch (e) {
        if (live && task === revision) {
          preview.hidden = true;
          meta.textContent = e.message;
        }
      }
    }
    function fill() {
      body.replaceChildren();
      values = {};
      for (const [key, l, val] of fields[mode.value]) {
        const type =
          key === "security"
            ? "select"
            : key === "key"
              ? "password"
              : key === "hidden"
                ? "checkbox"
                : key === "text" || key === "message"
                  ? "textarea"
                  : "text";
        values[key] = add(
          body,
          l,
          type,
          val,
          ["WPA", "WEP", "nopass"].filter(() => key === "security"),
          key,
        );
      }
      render();
    }
    const actions = node("div", { className: "button-row" }, el);
    function btn(name, action) {
      node(
        "button",
        {
          type: "button",
          className: "button",
          textContent: name,
          onclick: action,
        },
        actions,
      );
    }
    btn("Export SVG", () => {
      if (!currentSvg) {
        ctx.setError(meta.textContent);
        return;
      }
      ctx.setResult({
        blob: new Blob([currentSvg], { type: "image/svg+xml" }),
        filename: "qr-code.svg",
      });
      ctx.remember();
    });
    btn("Export PNG", async () => {
      if (!currentSvg) {
        ctx.setError(meta.textContent);
        return;
      }
      try {
        await preview.decode();
        const canvas = node("canvas", {
          width: Number(controls.width.value),
          height: Number(controls.width.value),
        });
        canvas
          .getContext("2d")
          .drawImage(preview, 0, 0, canvas.width, canvas.height);
        const blob = await new Promise((r) => canvas.toBlob(r));
        if (live) {
          ctx.setResult({ blob, filename: "qr-code.png" });
          ctx.remember();
        }
      } catch (e) {
        ctx.setError(e.message);
      }
    });
    btn("Show encoded content", () => {
      try {
        ctx.setResult({
          text: payload(
            mode.value,
            Object.fromEntries(
              Object.entries(values).map(([k, n]) => [k, get(n)]),
            ),
          ),
        });
      } catch (e) {
        ctx.setError(e.message);
      }
    });
    mode.onchange = fill;
    body.oninput = style.oninput = render;
    fill();
    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
  };
}
export function qrCamera(tool) {
  return (el, ctx) => {
    let active = true,
      stream,
      frameId,
      running = false;
    const spot = node("div", { className: "button-row" }, el),
      video = node(
        "video",
        {
          muted: true,
          autoplay: true,
          playsInline: true,
          hidden: true,
          className: "social-preview",
        },
        el,
      ),
      message = node(
        "p",
        {
          className: "compatibility",
          textContent: "Choose an image or scan using the camera.",
        },
        el,
      );
    const file = node(
      "button",
      {
        type: "button",
        className: "button",
        textContent: "Choose QR image",
        onclick: () => ctx.pickFiles(),
      },
      spot,
    );
    const camera = node(
      "button",
      { type: "button", className: "button", textContent: "Use camera" },
      spot,
    );
    function stop() {
      stream?.getTracks().forEach((t) => t.stop());
      stream = null;
      cancelAnimationFrame(frameId);
      video.srcObject = null;
      video.hidden = true;
      running = false;
      camera.textContent = "Use camera";
    }
    camera.onclick = async () => {
      if (running) {
        stop();
        return;
      }
      camera.disabled = true;
      try {
        check(
          navigator.mediaDevices?.getUserMedia,
          "Camera capture is unavailable. Choose an image instead.",
        );
        const next = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: "environment" } },
        });
        if (!active) {
          next.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = next;
        video.srcObject = next;
        video.hidden = false;
        await video.play();
        running = true;
        camera.textContent = "Stop camera";
        const { default: read } = await import("jsqr");
        const c = node("canvas", {}),
          drawing = c.getContext("2d", { willReadFrequently: true });
        let last = 0;
        function scan(now) {
          if (!active || !running) return;
          if (now - last > 180 && video.videoWidth) {
            last = now;
            const scale = Math.min(1, 850 / video.videoWidth);
            c.width = Math.round(scale * video.videoWidth);
            c.height = Math.round(scale * video.videoHeight);
            drawing.drawImage(video, 0, 0, c.width, c.height);
            const code = read(
              drawing.getImageData(0, 0, c.width, c.height).data,
              c.width,
              c.height,
            );
            if (code) {
              stop();
              ctx.setResult({ text: code.data });
              ctx.remember();
              message.textContent = "Code read.";
              return;
            }
          }
          frameId = requestAnimationFrame(scan);
        }
        frameId = requestAnimationFrame(scan);
        message.textContent = "Point the camera at the code.";
      } catch (e) {
        stop();
        if (active)
          ctx.setError(
            e.name === "NotAllowedError"
              ? "Camera permission was declined. Choose an image or allow the camera in your browser."
              : e.message,
          );
      } finally {
        if (active) camera.disabled = false;
      }
    };
    if (ctx.files?.length) {
      tool
        .run({ files: [ctx.files.at(-1)], values: {} })
        .then((out) => {
          if (active) {
            ctx.setResult(out);
            ctx.remember();
            message.textContent = "Code read.";
          }
        })
        .catch((e) => {
          if (active) ctx.setError(e.message);
        });
    }
    return () => {
      active = false;
      stop();
    };
  };
}
