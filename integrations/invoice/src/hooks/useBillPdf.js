import { useEffect, useState } from 'react';
import { billPdf, pdfFileName } from '../utils/share';
import { toHost } from '../bridge';

// The bill's PDF, made as soon as the bill is on screen, so "Share" can open the share sheet straight
// from the tap (browsers only allow that right after a tap, not after a slow wait).
// Returns null while it is being made, then { blob, file } or { error }.
export default function useBillPdf(invoice, bill) {
  const [pdf, setPdf] = useState(null);

  useEffect(() => {
    if (!invoice || !bill) return undefined;
    const controller = new AbortController();
    const { signal } = controller;
    setPdf(null);
    billPdf({ design: invoice.design, business: invoice.business, bill, title: invoice.numberLabel, signal })
      .then((blob) => !signal.aborted && setPdf({ invoice, bill, blob, file: new File([blob], pdfFileName(invoice), { type: 'application/pdf' }) }))
      .catch((err) => {
        if (signal.aborted) return;
        setPdf({ invoice, bill, error: err.message });
        toHost('error', { message: err.message });
      });
    return () => controller.abort();
  }, [invoice, bill]);

  return pdf?.invoice === invoice && pdf?.bill === bill ? pdf : null;
}
