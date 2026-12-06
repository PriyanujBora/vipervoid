import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { fileToImageDataUrl } from '../utils/image';

export const emptyBusiness = { name: '', phone: '', address: '', email: '', taxId: '', logo: null, signature: null };

// An optional picture (logo, signature): a preview, Upload / Change, and remove.
function PicturePicker({ label, value, onChange, wide = false }) {
  const fileInput = useRef(null);
  const revision = useRef(0);
  const [error, setError] = useState(null);
  useEffect(() => () => { revision.current += 1; }, []);

  const pick = async (file) => {
    const current = ++revision.current;
    setError(null);
    try {
      const { src } = await fileToImageDataUrl(file, 600);
      if (current === revision.current) onChange(src);
    } catch (err) {
      if (current === revision.current) setError(err.message);
    }
  };

  return (
    <div className="field">
      <span className="field__label">{label}</span>
      <div className="logo-picker">
        {value ? (
          <span className={`logo-picker__preview${wide ? ' logo-picker__preview--wide' : ''}`} style={{ backgroundImage: `url("${value}")` }} />
        ) : (
          <span className={`logo-picker__preview logo-picker__preview--empty${wide ? ' logo-picker__preview--wide' : ''}`}>
            <ImagePlus size={20} />
          </span>
        )}
        <button type="button" className="btn btn--secondary btn--sm" onClick={() => fileInput.current.click()}>
          {value ? 'Change' : 'Upload'}
        </button>
        {value && (
          <button type="button" className="icon-button" aria-label={`Remove ${label.toLowerCase()}`} onClick={() => {
            revision.current += 1;
            setError(null);
            onChange(null);
          }}>
            <Trash2 size={16} />
          </button>
        )}
        <input
          ref={fileInput}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          hidden
          onChange={(event) => {
            const file = event.target.files[0];
            event.target.value = '';
            if (file) pick(file);
          }}
        />
      </div>
      {error && <p className="error-text">{error}</p>}
    </div>
  );
}

// The business details printed on every bill: used by the welcome step and Settings.
// `value` / `onChange` hold { name, phone, address, email, taxId, logo, signature }.
export default function BusinessForm({ value, onChange, compact = false }) {
  const change = (field, next) => onChange((current) => ({ ...current, [field]: next }));
  const set = (field) => (event) => change(field, event.target.value);

  return (
    <div className="form">
      <label className="field">
        <span className="field__label">Business name</span>
        <input className="input" value={value.name} onChange={set('name')} maxLength={150} placeholder="e.g. Bora Rentals" autoFocus={!compact} />
      </label>
      <div className="form__row">
        <label className="field">
          <span className="field__label">Phone</span>
          <input className="input" type="tel" inputMode="tel" value={value.phone} onChange={set('phone')} maxLength={20} />
        </label>
        <label className="field">
          <span className="field__label">GSTIN (optional)</span>
          <input className="input" value={value.taxId} onChange={set('taxId')} maxLength={30} />
        </label>
      </div>
      <label className="field">
        <span className="field__label">Address</span>
        <textarea className="input" rows={2} value={value.address} onChange={set('address')} maxLength={500} />
      </label>
      {!compact && (
        <label className="field">
          <span className="field__label">Email (optional)</span>
          <input className="input" type="email" value={value.email} onChange={set('email')} maxLength={254} />
        </label>
      )}
      <div className="form__row">
        <PicturePicker label="Logo (optional)" value={value.logo} onChange={(logo) => change('logo', logo)} />
        {!compact && (
          <PicturePicker
            label="Signature (put on new bills)"
            value={value.signature}
            onChange={(signature) => change('signature', signature)}
            wide
          />
        )}
      </div>
    </div>
  );
}

// What the API wants: empty details left out.
export const businessPayload = (business) =>
  Object.fromEntries(
    Object.entries(business)
      .map(([key, detail]) => [key, typeof detail === 'string' ? detail.trim() : detail])
      .filter(([, detail]) => detail)
  );
