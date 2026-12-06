import { tool, num, pick, fmt, check, whole, round } from "./core.js";
const f = (k, l, v = 100, min = 0, max) => num(k, l, v, min, max);
const principal = f("p", "Starting amount", 10000),
  rate = f("r", "Annual rate (%)", 5),
  years = f("y", "Years", 10, 0.01, 100),
  monthly = f("m", "Monthly contribution", 100);
function loan({ p, r, y, term, extra = 0 }) {
  const months = Math.round(y * (term === "Months" ? 1 : 12)),
    i = r / 1200;
  check(months >= 1, "Choose a term of at least one month.");
  const due =
    i === 0 ? p / months : (p * i) / -Math.expm1(-months * Math.log1p(i));
  let balance = p,
    paid = 0;
  const rows = ["Month,Payment,Principal,Interest,Balance"];
  for (let m = 1; m <= months && balance > 0; m++) {
    const interest = balance * i;
    const payment = Math.min(balance + interest, due + extra);
    paid += payment;
    balance = Math.max(0, balance + interest - payment);
    rows.push(
      [m, payment, payment - interest, interest, balance]
        .map((x) => round(x))
        .join(","),
    );
  }
  return {
    text:
      "Monthly payment  " +
      fmt(round(due)) +
      "\nTotal interest  " +
      fmt(round(paid - p)) +
      "\nTotal paid  " +
      fmt(round(paid)),
    blob: new Blob([rows.join("\n")], { type: "text/csv" }),
    filename: "amortization.csv",
  };
}
const div = (a, b) => {
  check(b !== 0, "The denominator must be greater than zero.");
  return a / b;
};
const tip = ({ bill, tip, people }) => {
  whole(people, 1, 100000);
  return (
    "Tip  " +
    fmt(round((bill * tip) / 100)) +
    "\nTotal  " +
    fmt(round(bill * (1 + tip / 100))) +
    "\nPer person  " +
    fmt(round((bill * (1 + tip / 100)) / people))
  );
};
const money = (n) => fmt(round(n));
export const finance = [
  ...["loan-calculator", "emi-calculator", "mortgage-calculator"].map((id) =>
    tool(
      id,
      "Calculate a fixed monthly payment and export the full repayment schedule.",
      [
        principal,
        rate,
        num("y", "Term", 10, 0.01, 1200),
        pick("term", "Term unit", ["Years", "Months"]),
        f("extra", "Extra monthly payment", 0),
      ],
      loan,
    ),
  ),
  tool(
    "compound-interest",
    "Project growth with regular deposits and export the year-end balances.",
    [
      principal,
      rate,
      years,
      monthly,
      pick("frequency", "Compounding", [
        "Monthly",
        "Quarterly",
        "Yearly",
        "Daily",
      ]),
    ],
    ({ p, r, y, m, frequency }) => {
      whole(y, 1, 100);
      const periods = { Monthly: 12, Quarterly: 4, Yearly: 1, Daily: 365 }[
        frequency
      ];
      const monthlyRate = Math.expm1(
        (periods / 12) * Math.log1p(r / 100 / periods),
      );
      let balance = p;
      let rows = ["Year,Deposited,Balance"];
      for (let t = 1; t <= 12 * y; t++) {
        balance = balance * (1 + monthlyRate) + m;
        if (t % 12 === 0)
          rows.push([t / 12, p + t * m, round(balance)].join(","));
      }
      return {
        text:
          "Final balance  " +
          money(balance) +
          "\nContributions  " +
          money(p + m * 12 * y) +
          "\nInterest  " +
          money(balance - p - m * 12 * y),
        blob: new Blob([rows.join("\n")], { type: "text/csv" }),
        filename: "growth.csv",
      };
    },
  ),
  tool(
    "simple-interest",
    "Calculate interest without compounding.",
    [principal, rate, years],
    ({ p, r, y }) =>
      "Interest  " +
      money((p * r * y) / 100) +
      "\nTotal  " +
      money(p * (1 + (r * y) / 100)),
  ),
  tool(
    "sip-calculator",
    "Project the value of end-of-month deposits.",
    [monthly, rate, years],
    ({ m, r, y }) =>
      money(
        r
          ? (m * Math.expm1(Math.round(y * 12) * Math.log1p(r / 1200))) /
              (r / 1200)
          : m * Math.round(y * 12),
      ),
  ),
  tool(
    "cagr-calculator",
    "Annualize growth between two balances.",
    [f("a", "Initial value", 100, 0.000001), f("b", "Final value", 150), years],
    ({ a, b, y }) => fmt(((b / a) ** (1 / y) - 1) * 100) + "% per year",
  ),
  tool(
    "inflation-calculator",
    "Compare future cost and purchasing power.",
    [principal, rate, years],
    ({ p, r, y }) =>
      "Future cost  " +
      money(p * (1 + r / 100) ** y) +
      "\nPurchasing power  " +
      money(p / (1 + r / 100) ** y),
  ),
  tool(
    "savings-goal",
    "Estimate months to your target with monthly deposits and compounding.",
    [principal, monthly, rate, f("goal", "Target balance", 25000)],
    ({ p, m, r, goal }) => {
      if (goal <= p) return "Target reached";
      check(
        m > 0 || p * r > 0,
        "This target requires a positive deposit or return.",
      );
      const i = r / 1200;
      return (
        Math.ceil(
          i
            ? Math.log((goal + m / i) / (p + m / i)) / Math.log1p(i)
            : (goal - p) / m,
        ) + " months"
      );
    },
  ),
  tool(
    "rule-of-72",
    "Estimate doubling time and compare the exact compounding result.",
    [f("r", "Annual growth (%)", 8, 0.000001)],
    ({ r }) =>
      "Rule of 72  " +
      fmt(72 / r) +
      " years\nExact  " +
      fmt(Math.log(2) / Math.log1p(r / 100)) +
      " years",
  ),
  tool(
    "discount-calculator",
    "Apply up to two successive discounts.",
    [
      f("p", "List price"),
      f("a", "First discount (%)", 20, 0, 100),
      f("b", "Second discount (%)", 0, 0, 100),
    ],
    ({ p, a, b }) => {
      const sale = p * (1 - a / 100) * (1 - b / 100);
      return "Sale price  " + money(sale) + "\nSaved  " + money(p - sale);
    },
  ),
  ...["tip-calculator", "split-bill"].map((id) =>
    tool(
      id,
      "Split the total with gratuity.",
      [
        f("bill", "Bill"),
        f("tip", "Tip (%)", 15),
        f("people", "People", 2, 1, 100000),
      ],
      tip,
    ),
  ),
  tool(
    "unit-price",
    "Compare two packs in the same unit.",
    [
      f("p", "Pack A price", 4),
      f("q", "Pack A quantity", 250, 0.000001),
      f("s", "Pack B price", 6),
      f("t", "Pack B quantity", 500, 0.000001),
    ],
    ({ p, q, s, t }) =>
      "A  " +
      fmt(p / q) +
      " per unit\nB  " +
      fmt(s / t) +
      " per unit\n" +
      (p / q === s / t
        ? "Equal value"
        : p / q < s / t
          ? "Pack A costs less per unit"
          : "Pack B costs less per unit"),
  ),
  tool(
    "vat-calculator",
    "Add tax or recover the pre-tax price.",
    [
      f("p", "Price"),
      f("r", "Tax (%)", 18),
      pick("mode", "Calculation", ["Add tax", "Remove included tax"]),
    ],
    ({ p, r, mode }) => {
      let net = mode === "Add tax" ? p : p / (1 + r / 100);
      return (
        "Net  " +
        money(net) +
        "\nTax  " +
        money((net * r) / 100) +
        "\nGross  " +
        money(net * (1 + r / 100))
      );
    },
  ),
  tool(
    "salary-calculator",
    "Convert hourly, weekly and annual pay.",
    [
      pick("mode", "Input period", ["Hourly", "Annual", "Weekly"]),
      f("p", "Pay", 30),
      f("h", "Hours per week", 40, 0.01),
      f("w", "Paid weeks per year", 52, 0.01, 53),
    ],
    ({ mode, p, h, w }) => {
      const annual =
        mode === "Annual" ? p : mode === "Weekly" ? p * w : p * h * w;
      return (
        "Hourly  " +
        money(annual / (w * h)) +
        "\nWeekly  " +
        money(annual / w) +
        "\nAnnual  " +
        money(annual)
      );
    },
  ),
  tool(
    "roi-calculator",
    "Calculate total and annualized return.",
    [f("a", "Invested", 1000, 0.01), f("b", "Final value", 1250), years],
    ({ a, b, y }) =>
      "ROI  " +
      fmt((b / a - 1) * 100) +
      "%\nAnnualized  " +
      fmt(((b / a) ** (1 / y) - 1) * 100) +
      "%",
  ),
  tool(
    "freelance-rate-calculator",
    "Work backwards from take-home pay, costs and billable time.",
    [
      f("a", "Target annual take-home", 60000),
      f("b", "Annual costs", 6000),
      f("t", "Tax reserve (%)", 20, 0, 99.99),
      f("h", "Billable hours per week", 25, 0.01),
      f("w", "Working weeks", 46, 1, 53),
      f("d", "Billable hours per day", 5, 0.1, 24),
    ],
    ({ a, b, t, h, w, d }) => {
      const hourly = (a / (1 - t / 100) + b) / (h * w);
      return "Hourly  " + money(hourly) + "\nDay rate  " + money(hourly * d);
    },
  ),
  ...[
    [
      "profit-margin",
      "Revenue",
      "Cost",
      100,
      60,
      (r, c) =>
        "Profit  " +
        money(r - c) +
        "\nMargin  " +
        fmt(div(r - c, r) * 100) +
        "%",
    ],
    [
      "markup-calculator",
      "Cost",
      "Markup (%)",
      60,
      25,
      (c, p) =>
        "Sale price  " +
        money(c * (1 + p / 100)) +
        "\nProfit  " +
        money((c * p) / 100),
    ],
    [
      "revenue-calculator",
      "Price per unit",
      "Units sold",
      20,
      50,
      (a, b) => "Revenue  " + money(a * b),
    ],
    [
      "commission-calculator",
      "Sales",
      "Commission (%)",
      2000,
      8,
      (a, b) => "Commission  " + money((a * b) / 100),
    ],
    [
      "roas-calculator",
      "Attributed revenue",
      "Ad spend",
      4000,
      1000,
      (a, b) => "ROAS  " + fmt(div(a, b)) + "×",
    ],
    [
      "conversion-rate",
      "Conversions",
      "Visitors",
      20,
      1000,
      (a, b) => fmt(div(a, b) * 100) + "%",
    ],
    [
      "ctr-calculator",
      "Clicks",
      "Impressions",
      30,
      1000,
      (a, b) => fmt(div(a, b) * 100) + "%",
    ],
    [
      "cpm-calculator",
      "Spend",
      "Impressions",
      20,
      1000,
      (a, b) => money(div(a, b) * 1000) + " per thousand impressions",
    ],
    [
      "cpc-calculator",
      "Spend",
      "Clicks",
      20,
      50,
      (a, b) => money(div(a, b)) + " per click",
    ],
  ].map(([id, a, b, x, y, fn]) =>
    tool(
      id,
      "Calculate from " + a.toLowerCase() + " and " + b.toLowerCase() + ".",
      [f("a", a, x), f("b", b, y)],
      ({ a, b }) => fn(a, b),
    ),
  ),
  tool(
    "break-even-calculator",
    "Calculate the sales volume that covers fixed and variable costs.",
    [
      f("fixed", "Fixed costs", 1000),
      f("price", "Sale price", 25),
      f("cost", "Variable cost per unit", 10),
    ],
    ({ fixed, price, cost }) => {
      check(price > cost, "Sale price must exceed the variable cost.");
      return Math.ceil(fixed / (price - cost)) + " units";
    },
  ),
  tool(
    "fuel-cost-calculator",
    "Calculate fuel needed and split the trip cost using metric, US or UK fuel units.",
    [
      pick("units", "Units", [
        "km and L/100 km",
        "miles and MPG (US)",
        "miles and MPG (UK)",
      ]),
      f("km", "Trip distance in selected units", 200),
      f("litres", "Fuel economy in selected units", 7, 0.000001),
      f("price", "Price per litre or selected gallon", 1.6),
      f("people", "Split between", 1, 1, 10000),
    ],
    ({ units, km, litres, price, people }) => {
      check(Number.isInteger(people), "Enter a whole number of people.");
      const metric = units === "km and L/100 km",
        fuel = metric ? (km * litres) / 100 : km / litres;
      return (
        "Fuel  " +
        fmt(fuel) +
        (metric ? " L" : units.includes("US") ? " US gal" : " UK gal") +
        "\nCost  " +
        money(fuel * price) +
        "\nPer person  " +
        money((fuel * price) / people)
      );
    },
  ),
  tool(
    "electricity-cost-calculator",
    "Project device energy use and running cost.",
    [
      f("w", "Power (watts)", 100),
      f("h", "Hours per day", 4, 0, 24),
      f("p", "Price per kWh", 0.2),
    ],
    ({ w, h, p }) =>
      "Daily energy  " +
      fmt((w * h) / 1000) +
      " kWh\nDaily cost  " +
      money((w * h * p) / 1000) +
      "\n30 days  " +
      money((w * h * p * 30) / 1000) +
      "\nYear  " +
      money((w * h * p * 365) / 1000),
  ),
];
