import { scientific } from "./scientific.js";
import {
  tool,
  num,
  field,
  pick,
  area,
  fmt,
  gcd,
  check,
  list,
  whole,
} from "./core.js";
const a = num("a", "First value", 12),
  b = num("b", "Second value", 8);
const nz = (n) => {
  check(n !== 0, "Division by zero is undefined.");
  return n;
};
function fraction(s) {
  const parts = String(s)
    .trim()
    .match(/^([+-]?\d+)(?:\s*\/\s*([+-]?\d+))?$/);
  check(parts, "Enter a fraction such as 3/4.");
  const d = BigInt(parts[2] || 1);
  check(d !== 0n, "Denominator cannot be zero.");
  return [BigInt(parts[1]), d];
}
const romans = [
  [1000, "M"],
  [900, "CM"],
  [500, "D"],
  [400, "CD"],
  [100, "C"],
  [90, "XC"],
  [50, "L"],
  [40, "XL"],
  [10, "X"],
  [9, "IX"],
  [5, "V"],
  [4, "IV"],
  [1, "I"],
];
function roman(n) {
  whole(n, 1, 3999);
  let s = "";
  for (const [v, l] of romans)
    while (n >= v) {
      s += l;
      n -= v;
    }
  return s;
}
function factors(n) {
  let a = [];
  for (let p = 2; p * p <= n; p += p === 2 ? 1 : 2) {
    while (n % p === 0) {
      a.push(p);
      n /= p;
    }
  }
  if (n > 1) a.push(n);
  return a;
}
export const math = [
  tool(
    "percentage-calculator",
    "Calculate a percentage, share, change or percent difference.",
    [
      a,
      b,
      pick("mode", "Operation", [
        "Percent of",
        "What percent",
        "Change",
        "Difference",
      ]),
    ],
    ({ a, b, mode }) =>
      mode === "Percent of"
        ? fmt((a * b) / 100)
        : fmt(
            mode === "What percent"
              ? (a / nz(b)) * 100
              : mode === "Change"
                ? ((b - a) / nz(Math.abs(a))) * 100
                : (Math.abs(a - b) / nz((Math.abs(a) + Math.abs(b)) / 2)) * 100,
          ) + "%",
  ),
  tool(
    "percentage-change",
    "Find the relative change from the first value to the second.",
    [a, b],
    ({ a, b }) => fmt(((b - a) / nz(Math.abs(a))) * 100) + "%",
  ),
  ...["ratio-calculator", "proportion-calculator"].map((id) =>
    tool(
      id,
      "Reduce a ratio and solve a proportional pair.",
      [num("a", "A", 16, 1), num("b", "B", 9, 1), num("c", "C", 1280, 0)],
      ({ a, b, c }) => {
        whole(a, 1, 1e12);
        whole(b, 1, 1e12);
        let d = gcd(a, b);
        return (
          "Ratio  " +
          a / d +
          " : " +
          b / d +
          "\nFor " +
          c +
          " : x, x = " +
          fmt((c * b) / a)
        );
      },
    ),
  ),
  tool(
    "average-calculator",
    "Find count, sum and arithmetic mean.",
    [area("values", "Numbers", "12, 8, 16")],
    ({ values }) => {
      let a = list(values),
        s = a.reduce((a, b) => a + b, 0);
      return (
        "Mean  " +
        fmt(s / a.length) +
        "\nSum  " +
        fmt(s) +
        "\nCount  " +
        a.length
      );
    },
  ),
  tool(
    "weighted-average",
    "Calculate the average using one weight for each value.",
    [area("values", "Values", "70, 90"), area("weights", "Weights", "1, 3")],
    ({ values, weights }) => {
      let a = list(values),
        w = list(weights);
      check(
        w.length === a.length && w.every((v) => v >= 0),
        "Supply one nonnegative weight per value.",
      );
      return (
        a.reduce((s, v, i) => s + v * w[i], 0) /
        nz(w.reduce((a, b) => a + b, 0))
      );
    },
  ),
  tool(
    "prime-checker",
    "Check primality, factor the integer and find its next prime.",
    [num("n", "Integer", 97, 1, 1e12)],
    ({ n }) => {
      whole(n, 1, 1e12);
      let f = factors(n);
      let next = n + 1;
      while (factors(next).length !== 1) next++;
      return (
        (f.length === 1
          ? "Prime"
          : n === 1
            ? "Neither prime nor composite"
            : "Composite") +
        "\nFactors  " +
        (f.join(" × ") || "1") +
        "\nNext prime  " +
        next
      );
    },
  ),
  tool(
    "gcd-lcm",
    "Compute the greatest common divisor and least common multiple.",
    [a, b],
    ({ a, b }) => {
      whole(a, -1e9, 1e9);
      whole(b, -1e9, 1e9);
      const d = gcd(a, b);
      return (
        "GCD  " +
        d +
        "\nLCM  " +
        (d ? String(BigInt(Math.abs(a) / d) * BigInt(Math.abs(b))) : "0")
      );
    },
  ),
  tool(
    "factorial-calculator",
    "Calculate an exact factorial.",
    [num("n", "Integer", 20, 0, 5000)],
    ({ n }) => {
      whole(n, 0, 5000);
      let f = 1n;
      for (let i = 2n; i <= BigInt(n); i++) f *= i;
      return String(f);
    },
  ),
  tool(
    "exponent-calculator",
    "Raise a base to a power or take an nth root.",
    [a, b, pick("mode", "Operation", ["Power", "Root"])],
    ({ a, b, mode }) =>
      mode === "Power"
        ? a ** b
        : a < 0 && Number.isInteger(b) && Math.abs(b % 2) === 1
          ? -((-a) ** (1 / nz(b)))
          : a ** (1 / nz(b)),
  ),
  tool(
    "logarithm-calculator",
    "Calculate a logarithm to a positive base.",
    [
      num("x", "Value", 100, Number.MIN_VALUE),
      num("base", "Base", 10, Number.MIN_VALUE),
    ],
    ({ x, base }) => Math.log(x) / nz(Math.log(base)),
  ),
  tool(
    "modulo-calculator",
    "Compare remainder, mathematical modulo and integer quotient.",
    [a, b],
    ({ a, b }) =>
      "Modulo  " +
      fmt(((a % nz(b)) + b) % b) +
      "\nRemainder  " +
      fmt(a % b) +
      "\nQuotient  " +
      Math.trunc(a / b),
  ),
  tool(
    "quadratic-solver",
    "Find real or complex roots of ax² + bx + c = 0.",
    [num("a", "a", 1), num("b", "b", -3), num("c", "c", 2)],
    ({ a, b, c }) => {
      if (!a)
        return b
          ? "x = " + fmt(-c / b)
          : c
            ? "No solution"
            : "Every x is a solution";
      const d = b * b - 4 * a * c;
      if (d < 0)
        return (
          "x = " +
          fmt(-b / (2 * a)) +
          " ± " +
          fmt(Math.sqrt(-d) / (2 * Math.abs(a))) +
          "i"
        );
      return (
        "x₁ = " +
        fmt((-b + Math.sqrt(d)) / (2 * a)) +
        "\nx₂ = " +
        fmt((-b - Math.sqrt(d)) / (2 * a))
      );
    },
  ),
  tool(
    "fraction-calculator",
    "Combine two exact fractions and reduce the result.",
    [
      field("x", "First fraction", "3/4"),
      pick("op", "Operation", ["+", "−", "×", "÷"]),
      field("y", "Second fraction", "1/3"),
    ],
    ({ x, y, op }) => {
      let [a, b] = fraction(x),
        [c, d] = fraction(y);
      let n =
        op === "+"
          ? a * d + b * c
          : op === "−"
            ? a * d - b * c
            : op === "×"
              ? a * c
              : a * d;
      let m = op === "÷" ? b * c : b * d;
      check(m !== 0n, "Division by zero is undefined.");
      if (m < 0n) {
        n = -n;
        m = -m;
      }
      let i = n < 0n ? -n : n,
        j = m;
      while (j) [i, j] = [j, i % j];
      return m / i === 1n ? String(n / i) : String(n / i) + "/" + String(m / i);
    },
  ),
  tool(
    "roman-numerals",
    "Convert canonical Roman numerals and integers from 1 to 3999.",
    [field("x", "Number or Roman numeral", "1994")],
    ({ x }) => {
      let s = x.trim().toUpperCase();
      if (/^\d+$/.test(s)) return roman(Number(s));
      let n = 0,
        t = s;
      for (const [v, l] of romans)
        while (t.startsWith(l)) {
          n += v;
          t = t.slice(l.length);
        }
      check(
        !t && n > 0 && n <= 3999 && roman(n) === s,
        "Enter a canonical Roman numeral such as MCMXCIV.",
      );
      return n;
    },
  ),
  tool(
    "aspect-ratio",
    "Reduce pixel dimensions and scale to a new width.",
    [
      num("w", "Width (px)", 1920, 1),
      num("h", "Height (px)", 1080, 1),
      num("newW", "Target width (px)", 1280, 1),
    ],
    ({ w, h, newW }) => {
      whole(w, 1, 1e9);
      whole(h, 1, 1e9);
      let d = gcd(w, h);
      return (
        w / d +
        " : " +
        h / d +
        "\n" +
        newW +
        " × " +
        Math.round((newW * h) / w) +
        " px"
      );
    },
  ),
  tool(
    "dpi-calculator",
    "Convert between print size, resolution and pixels.",
    [
      num("value", "Dimension", 3000, 0),
      num("dpi", "Pixels per inch", 300, 0.01),
      pick("mode", "Convert", [
        "Pixels to inches",
        "Inches to pixels",
        "Pixels to cm",
        "Centimeters to pixels",
      ]),
    ],
    ({ value, dpi, mode }) =>
      mode === "Pixels to inches"
        ? fmt(value / dpi) + " in"
        : mode === "Pixels to cm"
          ? fmt((value / dpi) * 2.54) + " cm"
          : Math.round(
              (value * dpi) / (mode === "Centimeters to pixels" ? 2.54 : 1),
            ) + " px",
  ),
  tool(
    "resolution-calculator",
    "Measure pixel density and megapixels for a display.",
    [
      num("w", "Width (px)", 1920, 1),
      num("h", "Height (px)", 1080, 1),
      num("d", "Diagonal (in)", 24, 0.001),
    ],
    ({ w, h, d }) =>
      fmt((w * h) / 1e6) + " MP\n" + fmt(Math.hypot(w, h) / d) + " PPI",
  ),
  scientific,
];
