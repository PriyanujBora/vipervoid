import DatePicker from '../ui/DatePicker';
import Dropdown from '../ui/Dropdown';
import Suggest from '../ui/Suggest';
import { currencySymbol, formatMonth } from '../../utils/format';
import { blankDisplay, textStyle } from './styles';

// The months offered for a month blank: two years back to one ahead, newest first.
export const monthOptions = () => {
  const now = new Date();
  return Array.from({ length: 36 }, (_, i) => {
    const date = new Date(now.getFullYear(), now.getMonth() + 12 - i, 1);
    const value = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    return { value, label: formatMonth(value) };
  });
};

/**
 * A blank while a bill is being filled in.
 *   inline: typed straight into the page (computer)
 *   otherwise: a tap target that opens the fill-in panel (phone)
 */
export default function BlankSpot({ element, raw, value, currency, fill }) {
  const { inline, onBlank, onTap, active, errors, customers, onPickCustomer } = fill;
  const error = errors?.[element.id];
  const className = `spot${active === element.id ? ' is-active' : ''}${error ? ' has-error' : ''}`;
  const style = textStyle(element);
  const prefix = element.prefix && <span className="spot__prefix">{element.prefix}</span>;

  // The bill number is given when the bill is saved.
  if (element.role === 'billNumber') {
    return (
      <div className="paper__text spot spot--auto" style={style} title="Given automatically">
        {element.prefix}
        {value}
      </div>
    );
  }

  if (!inline) {
    // What was typed shows even when it isn't valid yet, so it can be fixed.
    const shown = blankDisplay(element, value, currency) || (raw ?? '');
    return (
      <button type="button" className={`paper__text ${className}${shown ? '' : ' is-empty'}`} style={style} onClick={() => onTap(element.id)}>
        {element.prefix}
        {shown || element.label}
      </button>
    );
  }

  const set = (next) => onBlank(element.id, next);
  const common = {
    className: 'spot__input',
    placeholder: element.label,
    'aria-label': element.label || 'Fill in',
    'data-spot': element.id,
  };

  let input;
  // The pickers open in the app's own calendar and list, floating above the page.
  if (element.kind === 'date') {
    input = <DatePicker value={raw ?? ''} onChange={set} label={element.label || 'Date'} placeholder={element.label} triggerClassName="spot__input spot__choice" />;
  } else if (element.kind === 'month') {
    input = (
      <Dropdown
        value={raw ?? ''}
        onChange={set}
        options={monthOptions()}
        label={element.label || 'Month'}
        placeholder={element.label || 'Month'}
        triggerClassName="spot__input spot__choice"
      />
    );
  } else if (element.role === 'customerName') {
    input = (
      <Suggest
        {...common}
        value={raw}
        onChange={set}
        options={customers.map((customer) => ({ key: customer.id, label: customer.name, detail: customer.phone, customer }))}
        onPick={(option) => onPickCustomer(option.customer)}
      />
    );
  } else if (element.kind === 'multiline') {
    input = <textarea {...common} value={raw ?? ''} onChange={(event) => set(event.target.value)} />;
  } else {
    const numeric = element.kind === 'amount' || element.kind === 'number';
    input = (
      <>
        {element.kind === 'amount' && <span className="spot__prefix">{currencySymbol(currency)}</span>}
        <input
          {...common}
          type={element.kind === 'phone' ? 'tel' : 'text'}
          inputMode={numeric ? 'decimal' : element.kind === 'phone' ? 'tel' : undefined}
          value={raw ?? ''}
          onChange={(event) => set(event.target.value)}
        />
      </>
    );
  }

  return (
    <div className={`${className} spot--inline${element.kind === 'multiline' ? ' spot--multiline' : ''}`} style={style} title={error}>
      {prefix}
      {input}
    </div>
  );
}
