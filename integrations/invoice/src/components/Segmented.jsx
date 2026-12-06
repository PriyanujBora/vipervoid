// A row of mutually exclusive buttons. options: [{ value, label }]
export default function Segmented({ options, value, onChange, label }) {
  return (
    <div className="segmented" role="radiogroup" aria-label={label}>
      {options.map((option, index) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          tabIndex={value === option.value || (index === 0 && !options.some((item) => item.value === value)) ? 0 : -1}
          className="segmented__option"
          onClick={() => onChange(option.value)}
          onKeyDown={(event) => {
            if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
            event.preventDefault();
            const step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : -1;
            const next = (index + step + options.length) % options.length;
            onChange(options[next].value);
            event.currentTarget.parentNode.children[next]?.focus();
          }}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
