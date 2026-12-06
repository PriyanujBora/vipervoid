import { Plus, X } from 'lucide-react';
import Suggest from '../ui/Suggest';
import { EMPTY_ROW, typedAmount, withSavedItem } from '../../utils/bill-rows';
import { formatNumber } from '../../utils/format';
import { fontStack, formatAmount, pt } from './styles';

/**
 * The list of things billed. It grows downwards as rows are added (Paper moves what is below it).
 *   view / design: printed rows
 *   fill, inline: every cell typed in place, rows added and removed here
 *   fill, phone: tapping the table opens the fill-in panel
 */
export default function ItemsTable({ element, rows, raw, mode, fill }) {
  const { columns, labels } = element;
  const template = `1fr${columns.qty ? ' 13%' : ''}${columns.rate ? ' 19%' : ''} 22%`;
  const style = { fontFamily: fontStack(element.fontFamily), fontSize: pt(element.fontSize), color: element.color, '--line': element.lineColor };
  const rowStyle = { gridTemplateColumns: template };
  const inline = mode === 'fill' && fill.inline;
  const tappable = mode === 'fill' && !fill.inline;

  const header = (
    <div className="items__row items__row--head" style={{ ...rowStyle, background: element.headerFill ?? 'transparent', color: element.headerColor }}>
      <span>{labels.description}</span>
      {columns.qty && <span className="num">{labels.qty}</span>}
      {columns.rate && <span className="num">{labels.rate}</span>}
      <span className="num">{labels.amount}</span>
    </div>
  );

  if (inline) {
    const list = raw ?? [];
    const setRows = (next) => fill.onRows(element.id, next);
    const setCell = (index, key, value) => setRows(list.map((row, i) => (i === index ? { ...row, [key]: value } : row)));
    const error = (index, key) => fill.errors?.[`${element.id}.${index}.${key}`];
    const cell = (index, key, props) => (
      <input
        className={`items__input${props?.numeric ? ' num' : ''}${error(index, key) ? ' has-error' : ''}`}
        value={list[index][key] ?? ''}
        inputMode={props?.numeric ? 'decimal' : undefined}
        placeholder={props?.placeholder}
        aria-label={`${labels[key]} ${index + 1}`}
        title={error(index, key)}
        onChange={(event) => setCell(index, key, event.target.value)}
      />
    );

    return (
      <div className={`items items--fill${fill.errors?.[element.id] ? ' has-error' : ''}`} style={style} title={fill.errors?.[element.id]}>
        {header}
        {list.map((row, index) => (
          <div key={index} className="items__row" style={rowStyle}>
            <Suggest
              className="items__input"
              value={row.description}
              placeholder="Item"
              aria-label={`Item ${index + 1}`}
              onChange={(value) => setCell(index, 'description', value)}
              options={fill.savedItems.map((item) => ({
                key: item.id,
                label: item.description,
                detail: item.rate === null ? '' : formatAmount(item.rate),
                item,
              }))}
              onPick={({ item }) => setRows(list.map((current, i) => (i === index ? withSavedItem(element, current, item) : current)))}
            />
            {columns.qty && cell(index, 'qty', { numeric: true, placeholder: '1' })}
            {columns.rate && cell(index, 'rate', { numeric: true, placeholder: '0.00' })}
            {columns.rate ? <span className="num items__amount">{formatAmount(typedAmount(element, row))}</span> : cell(index, 'amount', { numeric: true, placeholder: '0.00' })}
            <button type="button" className="items__remove" aria-label={`Remove item ${index + 1}`} onClick={() => setRows(list.filter((_, i) => i !== index))}>
              <X size={14} />
            </button>
          </div>
        ))}
        <button type="button" className="items__add" onClick={() => setRows([...list, EMPTY_ROW])}>
          <Plus size={14} /> Add item
        </button>
      </div>
    );
  }

  const shown = rows ?? [];
  const body = (
    <>
      {header}
      {shown.map((row, index) => (
        <div key={index} className="items__row" style={rowStyle}>
          <span className="items__description">{row.description}</span>
          {columns.qty && <span className="num">{row.qty === null ? '' : formatNumber(row.qty)}</span>}
          {columns.rate && <span className="num">{formatAmount(row.rate)}</span>}
          <span className="num">{formatAmount(row.amount)}</span>
        </div>
      ))}
      {mode === 'design' && shown.length === 0 && (
        <div className="items__row items__row--sample" style={rowStyle}>
          <span>Items are added on each bill</span>
          {columns.qty && <span className="num">1</span>}
          {columns.rate && <span className="num">0.00</span>}
          <span className="num">0.00</span>
        </div>
      )}
    </>
  );

  if (tappable) {
    return (
      <button
        type="button"
        className={`items items--tap${fill.active === element.id ? ' is-active' : ''}${fill.errors?.[element.id] ? ' has-error' : ''}`}
        style={style}
        onClick={() => fill.onTap(element.id)}
      >
        {body}
        <span className="items__add">
          <Plus size={14} /> {shown.length ? 'Add or change items' : 'Add items'}
        </span>
      </button>
    );
  }

  return (
    <div className="items" style={style}>
      {body}
    </div>
  );
}
