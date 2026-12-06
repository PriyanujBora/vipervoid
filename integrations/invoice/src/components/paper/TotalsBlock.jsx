import { currencySymbol, formatMoney } from '../../utils/format';
import { fontStack, pt } from './styles';

// Subtotal, taxes, discount, round off and the total. Lines that are zero on a finished bill are
// left out (a discount nobody got, a total that needed no rounding).
export default function TotalsBlock({ element, totals, currency, mode, fill, raw }) {
  const money = (value) => formatMoney(value ?? 0, currency);
  const showAll = mode !== 'view';
  const style = { fontFamily: fontStack(element.fontFamily), fontSize: pt(element.fontSize), color: element.color };
  const { labels } = element;
  const sums = totals ?? { subtotal: 0, taxes: element.taxes.map((tax) => ({ ...tax, amount: 0 })), discount: 0, roundOff: 0, total: 0 };

  const discount = () => {
    if (mode === 'fill' && fill.inline) {
      return (
        <span className="totals__discount">
          − {currencySymbol(currency)}
          <input
            className={`spot__input num${fill.errors?.[`${element.id}.discount`] ? ' has-error' : ''}`}
            inputMode="decimal"
            placeholder="0"
            aria-label={labels.discount}
            value={raw?.discount ?? ''}
            onChange={(event) => fill.onDiscount(element.id, event.target.value)}
          />
        </span>
      );
    }
    if (mode === 'fill') {
      return (
        <button type="button" className="spot totals__tap" onClick={() => fill.onTap(element.id)}>
          {sums.discount ? `− ${money(sums.discount)}` : 'Add discount'}
        </button>
      );
    }
    return `− ${money(sums.discount)}`;
  };

  return (
    <div className="totals" style={style}>
      {element.subtotal && (
        <div className="totals__line">
          <span>{labels.subtotal}</span>
          <span>{money(sums.subtotal)}</span>
        </div>
      )}
      {sums.taxes.map((tax, index) => (
        <div key={index} className="totals__line">
          <span>{tax.label}</span>
          <span>{money(tax.amount)}</span>
        </div>
      ))}
      {element.discount && (showAll || sums.discount !== 0) && (
        <div className="totals__line">
          <span>{labels.discount}</span>
          <span>{discount()}</span>
        </div>
      )}
      {element.roundOff && (showAll || sums.roundOff !== 0) && (
        <div className="totals__line">
          <span>{labels.roundOff}</span>
          <span>{money(sums.roundOff)}</span>
        </div>
      )}
      <div className="totals__line totals__line--total" style={{ background: element.totalFill ?? 'transparent', color: element.totalColor }}>
        <span>{labels.total}</span>
        <span>{money(sums.total)}</span>
      </div>
    </div>
  );
}
