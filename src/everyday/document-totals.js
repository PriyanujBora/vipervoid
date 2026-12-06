import Decimal from "decimal.js";

export function documentTotals({
  currency,
  items,
  discount = 0,
  discountMode,
  tax = 0,
  shipping = 0,
}) {
  let digits = 2;
  if (/^[A-Z]{3}$/.test(currency))
    digits = new Intl.NumberFormat("en", {
      style: "currency",
      currency,
    }).resolvedOptions().maximumFractionDigits;
  const rounded = (n) =>
    new Decimal(n).toDecimalPlaces(digits, Decimal.ROUND_HALF_UP);
  const amounts = items.map(([, quantity, rate]) =>
    rounded(new Decimal(quantity).times(rate || 0)),
  );
  const subtotal = amounts.reduce((a, b) => a.plus(b), new Decimal(0));
  const reduction = rounded(
    discountMode === "Amount"
      ? discount
      : subtotal.times(discount).dividedBy(100),
  );
  const taxable = subtotal.minus(reduction),
    levy = rounded(taxable.times(tax).dividedBy(100));
  return {
    lineTotals: amounts.map((n) => n.toNumber()),
    subtotal: subtotal.toNumber(),
    discount: reduction.toNumber(),
    tax: levy.toNumber(),
    shipping: rounded(shipping).toNumber(),
    total: taxable.plus(levy).plus(rounded(shipping)).toNumber(),
  };
}
