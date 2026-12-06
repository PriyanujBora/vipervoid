import { tool, field, pick, check, whole } from "./core.js";
const ops = new Set(["+", "-", "*", "/", "^", "%", "!"]);
const calls = new Set(
  "sin cos tan asin acos atan sqrt cbrt abs log ln log10 log2 exp round floor ceil min max".split(
    " ",
  ),
);
export async function calculate(expression, mode = "Radians", ans = 0) {
  check(
    expression.trim() && expression.length <= 400,
    "Use an expression between 1 and 400 characters.",
  );
  const { parse } = await import("mathjs");
  const root = parse(
    expression
      .replaceAll("×", "*")
      .replaceAll("÷", "/")
      .replaceAll("−", "-")
      .replaceAll("π", "pi"),
  );
  function evalNode(n) {
    if (n.isParenthesisNode) return evalNode(n.content);
    if (n.isConstantNode) {
      check(
        typeof n.value === "number" && Number.isFinite(n.value),
        "Enter a finite numeric value.",
      );
      return n.value;
    }
    if (n.isSymbolNode) {
      const symbols = { pi: Math.PI, e: Math.E, ans };
      check(Object.hasOwn(symbols, n.name), "Unknown constant: " + n.name);
      return symbols[n.name];
    }
    if (n.isOperatorNode && ops.has(n.op)) {
      const [a, b] = n.args.map(evalNode);
      if (n.op === "!") {
        whole(a, 0, 170);
        let f = 1;
        for (let i = 2; i <= a; i++) f *= i;
        return f;
      }
      if (b === undefined) return n.op === "-" ? -a : a;
      switch (n.op) {
        case "+":
          return a + b;
        case "-":
          return a - b;
        case "*":
          return a * b;
        case "/":
          return a / b;
        case "^":
          return a ** b;
        case "%":
          return a % b;
      }
    }
    if (n.isFunctionNode && n.fn.isSymbolNode && calls.has(n.name)) {
      const args = n.args.map(evalNode),
        f = n.name;
      if (["min", "max"].includes(f)) {
        check(args.length, "Supply one or more arguments.");
        return Math[f](...args);
      }
      check(args.length === 1, "This function expects one argument.");
      const rad = mode === "Degrees" ? Math.PI / 180 : 1;
      if (["sin", "cos", "tan"].includes(f)) return Math[f](args[0] * rad);
      if (["asin", "acos", "atan"].includes(f)) return Math[f](args[0]) / rad;
      return Math[f === "ln" ? "log" : f](args[0]);
    }
    throw Error(
      "Use arithmetic, numeric constants or one of the listed functions.",
    );
  }
  const value = evalNode(root);
  check(Number.isFinite(value), "The expression has no finite real result.");
  return value;
}
const keys = [
  ["sin", "sin("],
  ["cos", "cos("],
  ["tan", "tan("],
  ["(", "("],
  [")", ")"],
  ["⌫", "backspace"],
  ["sin⁻¹", "asin("],
  ["cos⁻¹", "acos("],
  ["tan⁻¹", "atan("],
  ["xʸ", "^"],
  ["√", "sqrt("],
  ["Clear", "clear"],
  ["ln", "ln("],
  ["log₁₀", "log10("],
  ["n!", "!"],
  ["7", "7"],
  ["8", "8"],
  ["9", "9"],
  ["π", "π"],
  ["e", "e"],
  ["mod", "%"],
  ["4", "4"],
  ["5", "5"],
  ["6", "6"],
  ["|x|", "abs("],
  ["eˣ", "exp("],
  ["÷", "/"],
  ["1", "1"],
  ["2", "2"],
  ["3", "3"],
  ["ANS", "ans"],
  ["×", "*"],
  ["−", "-"],
  ["0", "0"],
  [".", "."],
  ["+", "+"],
];
const scientific = tool(
  "scientific-calculator",
  "Calculate with a scientific keypad, degree or radian angles and session history.",
  [
    field("x", "Expression", "sqrt(3^2+4^2)"),
    pick("mode", "Angles", ["Radians", "Degrees"]),
  ],
  (v) => calculate(v.x, v.mode),
);
scientific.mount = (el, ctx) => {
  const node = (tag, props, parent) => {
      const n = document.createElement(tag);
      Object.assign(n, props);
      parent.append(n);
      return n;
    },
    l = node(
      "label",
      { className: "input-label", textContent: "Expression" },
      el,
    ),
    input = node(
      "input",
      {
        type: "text",
        value: "",
        placeholder: "sqrt(3² + 4²)",
        autocomplete: "off",
      },
      l,
    );
  const selectLabel = node(
      "label",
      { className: "input-label", textContent: "Angles" },
      el,
    ),
    mode = node("select", {}, selectLabel);
  for (const v of ["Degrees", "Radians"])
    node("option", { textContent: v, value: v }, mode);
  const display = node("output", { className: "conversion-answer" }, el),
    grid = node("div", { className: "scientific-keypad" }, el);
  const history = node("details", {}, el);
  node("summary", { textContent: "History" }, history);
  const list = node("ol", {}, history);
  let ans = 0,
    active = true;
  function insert(token) {
    const start = input.selectionStart ?? input.value.length,
      end = input.selectionEnd ?? start;
    if (token === "clear") {
      input.value = "";
      display.value = "";
    } else if (token === "backspace")
      input.setRangeText(
        "",
        start === end ? Math.max(0, start - 1) : start,
        end,
        "end",
      );
    else input.setRangeText(token, start, end, "end");
    input.focus();
  }
  async function run() {
    try {
      const expr = input.value,
        result = await calculate(expr, mode.value, ans);
      if (!active) return;
      ans = result;
      display.value = String(result);
      const li = document.createElement("li");
      const row = node(
        "button",
        {
          type: "button",
          className: "button",
          textContent: expr + " = " + result,
        },
        li,
      );
      row.onclick = () => {
        input.value = expr;
        input.focus();
      };
      list.prepend(li);
      if (list.children.length > 30) list.lastChild.remove();
      ctx.setResult({ text: String(result) });
      ctx.remember();
    } catch (e) {
      if (active) ctx.setError(e.message);
    }
  }
  for (const [label, tok] of keys)
    node(
      "button",
      {
        type: "button",
        textContent: label,
        className: "button",
        onclick: () => insert(tok),
      },
      grid,
    );
  node(
    "button",
    {
      type: "button",
      textContent: "=",
      className: "button primary",
      onclick: run,
    },
    grid,
  );
  input.onkeydown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      run();
    }
  };
  return () => {
    active = false;
  };
};
export { scientific };
