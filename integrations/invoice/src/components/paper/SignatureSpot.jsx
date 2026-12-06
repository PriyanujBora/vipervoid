import { useRef } from 'react';
import { ImageUp, PenLine, RotateCcw, X } from 'lucide-react';

/**
 * The signature on a bill being filled in. It starts as the saved signature; it can be swapped for
 * another picture or left off, for this bill only. With no signature saved yet, the one uploaded here
 * is also saved for the next bills (see BillEditor).
 */
export default function SignatureSpot({ element, src, hasSaved, fill }) {
  const fileInput = useRef(null);
  const pick = () => fileInput.current.click();
  const error = fill.errors?.[element.id];

  return (
    <div className={`signature-spot${src ? '' : ' is-empty'}${error ? ' has-error' : ''}`} title={error}>
      {src ? (
        <button type="button" className="signature-spot__picture" style={{ backgroundImage: `url("${src}")` }} aria-label="Change the signature" onClick={pick} />
      ) : (
        <button type="button" className="signature-spot__add" onClick={pick}>
          <PenLine size={14} /> Add signature
        </button>
      )}
      <div className="signature-spot__actions">
        {src && (
          <button type="button" title="Use another signature" aria-label="Use another signature" onClick={pick}>
            <ImageUp size={14} />
          </button>
        )}
        {src && (
          <button type="button" title="No signature on this bill" aria-label="No signature on this bill" onClick={() => fill.onSignature(element.id, 'none')}>
            <X size={14} />
          </button>
        )}
        {!src && hasSaved && (
          <button type="button" title="Use my saved signature" aria-label="Use my saved signature" onClick={() => fill.onSignature(element.id, '')}>
            <RotateCcw size={14} />
          </button>
        )}
      </div>
      <input
        ref={fileInput}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        hidden
        onChange={(event) => {
          const file = event.target.files[0];
          event.target.value = '';
          if (file) fill.onSignatureFile(element.id, file);
        }}
      />
    </div>
  );
}
