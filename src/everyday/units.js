import { tool, num, pick, check, fmt } from "./core.js";
const families = {
  Length: {
    m: 1,
    nm: 1e-9,
    µm: 1e-6,
    mm: 0.001,
    cm: 0.01,
    km: 1000,
    in: 0.0254,
    ft: 0.3048,
    yd: 0.9144,
    mi: 1609.344,
    nmi: 1852,
    pt: 0.0254 / 72,
    "CSS px": 0.0254 / 96,
  },
  Area: {
    "m²": 1,
    "mm²": 1e-6,
    "cm²": 1e-4,
    "km²": 1e6,
    "in²": 0.00064516,
    "ft²": 0.09290304,
    "yd²": 0.83612736,
    "mi²": 2589988.110336,
    acre: 4046.8564224,
    ha: 10000,
  },
  Volume: {
    L: 1,
    mL: 0.001,
    "m³": 1000,
    "US tsp": 0.00492892159375,
    "US tbsp": 0.01478676478125,
    "US fl oz": 0.0295735295625,
    "US cup": 0.2365882365,
    "US pint": 0.473176473,
    "US quart": 0.946352946,
    "US gal": 3.785411784,
    "UK gal": 4.54609,
  },
  Mass: {
    kg: 1,
    mg: 0.000001,
    g: 0.001,
    t: 1000,
    oz: 0.028349523125,
    lb: 0.45359237,
    st: 6.35029318,
    "US ton": 907.18474,
  },
  Temperature: { "°C": 1, "°F": 1, K: 1, "°R": 1 },
  Speed: {
    "m/s": 1,
    "km/h": 1 / 3.6,
    mph: 0.44704,
    knot: 1852 / 3600,
    "ft/s": 0.3048,
  },
  Time: {
    s: 1,
    ms: 0.001,
    µs: 1e-6,
    min: 60,
    h: 3600,
    day: 86400,
    week: 604800,
  },
  Data: {
    B: 1,
    bit: 0.125,
    kB: 1e3,
    MB: 1e6,
    GB: 1e9,
    TB: 1e12,
    PB: 1e15,
    KiB: 1024,
    MiB: 1024 ** 2,
    GiB: 1024 ** 3,
    TiB: 1024 ** 4,
  },
  Pressure: {
    Pa: 1,
    kPa: 1e3,
    MPa: 1e6,
    bar: 1e5,
    mbar: 100,
    hPa: 100,
    atm: 101325,
    psi: 6894.757293168,
    Torr: 101325 / 760,
  },
  Energy: {
    J: 1,
    kJ: 1000,
    MJ: 1e6,
    Wh: 3600,
    kWh: 36e5,
    cal: 4.184,
    kcal: 4184,
    BTU: 1055.05585262,
    eV: 1.602176634e-19,
  },
  Angle: {
    deg: 1,
    rad: 180 / Math.PI,
    grad: 0.9,
    turn: 360,
    arcmin: 1 / 60,
    arcsec: 1 / 3600,
  },
};
const preset = {
  "unit-converter": "Length",
  "length-converter": "Length",
  "area-converter": "Area",
  "volume-converter": "Volume",
  "weight-converter": "Mass",
  "temperature-converter": "Temperature",
  "speed-converter": "Speed",
  "bytes-converter": "Data",
};
export function convert(family, n, from, to) {
  const u = families[family];
  check(
    Number.isFinite(n) && u && Object.hasOwn(u, from) && Object.hasOwn(u, to),
    "Choose valid units and a finite number.",
  );
  if (family !== "Temperature") return (n * u[from]) / u[to];
  const c =
    from === "°C"
      ? n
      : from === "°F"
        ? ((n - 32) * 5) / 9
        : from === "°R"
          ? (n * 5) / 9 - 273.15
          : n - 273.15;
  return to === "°C"
    ? c
    : to === "°F"
      ? (c * 9) / 5 + 32
      : to === "K"
        ? c + 273.15
        : ((c + 273.15) * 9) / 5;
}
function precise(n) {
  return n !== 0 && (Math.abs(n) < 1e-7 || Math.abs(n) >= 1e14)
    ? n.toExponential(8)
    : fmt(n);
}
function mountUnits(family) {
  return (el, ctx) => {
    const node = (tag, attrs, parent) => {
      const n = document.createElement(tag);
      Object.assign(n, attrs);
      parent.append(n);
      return n;
    };
    const grid = node("div", { className: "field-grid" }, el);
    function control(label, kind) {
      const l = node(
        "label",
        { textContent: label, className: "input-label" },
        grid,
      );
      const n = node(kind, {}, l);
      n.setAttribute("aria-label", label);
      return n;
    }
    const familySelect = control("Measurement", "select"),
      n = control("Quantity", "input"),
      from = control("From", "select"),
      to = control("To", "select");
    n.type = "number";
    n.step = "any";
    n.value = "1";
    const swap = node(
      "button",
      { type: "button", textContent: "Swap units", className: "button" },
      grid,
    );
    const result = node("output", { className: "conversion-answer" }, el),
      table = node("dl", { className: "unit-equivalents" }, el);
    const use = node(
      "button",
      {
        type: "button",
        textContent: "Use result",
        className: "button primary",
      },
      el,
    );
    const option = (select, s) =>
      node("option", { value: s, textContent: s }, select);
    Object.keys(families).forEach((s) => option(familySelect, s));
    familySelect.value = family;
    function populate() {
      const keys = Object.keys(families[familySelect.value]);
      for (const select of [from, to]) {
        select.replaceChildren();
        keys.forEach((s) => option(select, s));
      }
      to.selectedIndex = 1;
      draw();
    }
    function draw() {
      table.replaceChildren();
      if (n.value === "" || !Number.isFinite(n.valueAsNumber)) {
        result.textContent = "Enter a quantity.";
        use.disabled = true;
        return;
      }
      use.disabled = false;
      const f = familySelect.value,
        calc = (t) => precise(convert(f, n.valueAsNumber, from.value, t));
      result.textContent = calc(to.value) + " " + to.value;
      for (const unit of Object.keys(families[f])) {
        node("dt", { textContent: unit }, table);
        node("dd", { textContent: calc(unit) }, table);
      }
    }
    familySelect.onchange = populate;
    n.oninput = draw;
    from.onchange = to.onchange = draw;
    swap.onclick = () => {
      const prev = from.value;
      from.value = to.value;
      to.value = prev;
      draw();
    };
    use.onclick = () => {
      ctx.setResult({ text: result.textContent });
      ctx.remember();
    };
    populate();
  };
}
export const units = Object.entries(preset).map(([id, family]) => {
  const keys = Object.keys(families[family]);
  return {
    ...tool(
      id,
      "Convert units and compare the same quantity across a complete measurement family.",
      [
        num("a", "Quantity", 1),
        pick("from", "From", keys),
        { ...pick("to", "To", keys), value: keys[1] },
      ],
      (v) => precise(convert(family, v.a, v.from, v.to)) + " " + v.to,
    ),
    mount: mountUnits(family),
  };
});
