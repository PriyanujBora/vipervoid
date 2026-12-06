import assert from "node:assert/strict";
import test from "node:test";
import { math } from "../src/everyday/math.js";
import { units, convert } from "../src/everyday/units.js";
import { finance } from "../src/everyday/finance.js";
import { time } from "../src/everyday/time.js";
import { codes } from "../src/everyday/random-codes.js";
import { design } from "../src/everyday/design.js";
import { social } from "../src/everyday/social.js";
import { documentTotals } from "../src/everyday/document-totals.js";

test("invoice line amounts, taxes and discounts round in the currency's minor unit", () => {
  const options = {
    currency: "USD",
    items: [
      ["Proof", 3, 0.335],
      ["Copy", 1, 1.005],
    ],
    tax: 10,
    discountMode: "Amount",
    discount: 0.02,
    shipping: 1,
  };
  const proof = documentTotals(options);
  assert.deepEqual(proof.lineTotals, [1.01, 1.01]);
  assert.equal(proof.tax, 0.2);
  assert.equal(proof.total, 3.2);
  assert.deepEqual(
    documentTotals({ ...options, currency: "JPY" }).lineTotals,
    [1, 1],
  );
  assert.deepEqual(
    documentTotals({ ...options, currency: "KWD" }).lineTotals,
    [1.005, 1.005],
  );
});
const all = [
  ...units,
  ...math,
  ...finance,
  ...time,
  ...codes,
  ...design,
  ...social,
];
const run = (id, values = {}, text = "") =>
  all.find((t) => t.id === id).run({ values, files: [], text });
test("unit families preserve dimensions, tiny quantities and temperature offsets", async () => {
  assert.equal(convert("Temperature", -40, "°F", "°C"), -40);
  assert.equal(convert("Temperature", 0, "°R", "K"), 0);
  assert.equal(convert("Length", 1, "mi", "m"), 1609.344);
  assert.equal(convert("Data", 1, "MiB", "B"), 1048576);
  assert.ok(
    Math.abs(convert("Energy", 1, "eV", "J") - 1.602176634e-19) < 1e-30,
  );
  assert.throws(() => convert("Time", 1, "kg", "s"));
});
test("neutral and accelerated loan schedules clear the remaining principal", async () => {
  let result = await run("loan-calculator", {
    p: 1200,
    r: 0,
    y: 12,
    term: "Months",
    extra: 20,
  });
  let rows = (await result.blob.text()).split("\n");
  assert.equal(rows.length, 11);
  assert.equal(rows.at(-1), "10,120,120,0,0");
  result = await run("mortgage-calculator", {
    p: 200000,
    r: 4,
    y: 30,
    extra: 0,
  });
  rows = (await result.blob.text()).split("\n");
  assert.equal(rows.length, 361);
  assert.equal(rows.at(-1).split(",").at(-1), "0");
  assert.match(result.text, /954\.83/);
});
test("fixed finance and business calculations agree with worked examples", async () => {
  assert.match(
    (
      await run("vat-calculator", {
        p: 118,
        r: 18,
        mode: "Remove included tax",
      })
    ).text,
    /Net  100\nTax  18\nGross  118/,
  );
  assert.match(
    (await run("cagr-calculator", { a: 100, b: 121, y: 2 })).text,
    /10%/,
  );
  assert.match(
    (await run("markup-calculator", { a: 60, b: 25 })).text,
    /Sale price  75/,
  );
  await assert.rejects(
    run("break-even-calculator", { fixed: 10, price: 1, cost: 1 }),
  );
});
test("math functions preserve big integers and distinguish invalid domains", async () => {
  assert.equal(
    (await run("fraction-calculator", { x: "1/6", y: "1/3", op: "+" })).text,
    "1/2",
  );
  assert.equal(
    (await run("factorial-calculator", { n: 20 })).text,
    "2432902008176640000",
  );
  assert.equal((await run("roman-numerals", { x: "MCMXCIV" })).text, "1994");
  await assert.rejects(run("roman-numerals", { x: "IM" }));
  assert.equal(
    (await run("scientific-calculator", { x: "sqrt(3^2+4^2)" })).text,
    "5",
  );
  await assert.rejects(run("scientific-calculator", { x: "x = 1" }));
  await assert.rejects(run("fraction-calculator", { x: "3/0" }));
});
test("calendar arithmetic crosses leap day and ISO week years", async () => {
  assert.equal(
    (await run("add-days", { day: "2024-02-28", n: 1 })).text,
    "2024-02-29",
  );
  assert.match(
    (await run("week-number", { day: "2021-01-01" })).text,
    /2020-W53/,
  );
  assert.equal(
    (
      await run("working-days", {
        start: "2024-05-03",
        end: "2024-05-06",
        holidays: "2024-05-06",
        offset: 1,
      })
    ).text,
    "1 working day (inclusive)\n1 working days from 2024-05-03  2024-05-07",
  );
  assert.match(
    (
      await run("timezone-converter", {
        instant: "2025-03-09T07:30:00Z",
        a: "America/New_York",
        b: "UTC",
      })
    ).text,
    /03:30:00/,
  );
});
test("random draws, text representation and color results preserve contracts", async () => {
  const result = await run("random-number", {
    min: 1,
    max: 10,
    count: 10,
    unique: true,
    order: "Ascending",
  });
  assert.deepEqual(
    result.text.split("\n").map(Number),
    Array.from({ length: 10 }, (_, i) => i + 1),
  );
  assert.match(
    (await run("amount-in-words", { n: "1.50", locale: "US (USD)" })).text,
    /one/i,
  );
  assert.match(
    (await run("contrast-checker", { fg: "#000000", bg: "#ffffff" })).text,
    /^21.00:1/,
  );
  const counted = await run("social-character-counter", { limit: 4 }, "👩‍🔬é");
  assert.match(counted.text, /^2 visible/);
});
