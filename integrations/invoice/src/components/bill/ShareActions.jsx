import { Download, Printer, Share2 } from 'lucide-react';
import useToast from '../../hooks/useToast';
import { canShareFile, downloadBlob, shareMessage } from '../../utils/share';

export default function ShareActions({ invoice, pdf, onPrint }) {
  const toast = useToast();
  const fileShare = canShareFile(pdf?.file);
  const share = async () => {
    try {
      await navigator.share({ files: [pdf.file], title: invoice.numberLabel, text: shareMessage(invoice) });
    } catch (error) {
      if (error.name !== 'AbortError') toast("Couldn't open the share menu: " + error.message, { tone: 'error' });
    }
  };
  return (
    <div className="share">
      <div className="share__row">
        <button type="button" className="btn btn--secondary" disabled={!pdf?.blob}
          onClick={() => downloadBlob(pdf.blob, pdf.file.name)}>
          <Download size={16} /> {pdf?.blob || pdf?.error ? 'Download PDF' : 'Preparing PDF…'}
        </button>
        {fileShare && (
          <button type="button" className="btn btn--secondary" onClick={share}>
            <Share2 size={16} /> Share PDF
          </button>
        )}
        <button type="button" className="btn btn--secondary" onClick={onPrint}>
          <Printer size={16} /> Print
        </button>
      </div>
      {pdf?.error && <p className="error-text">Couldn&apos;t make the PDF: {pdf.error}</p>}
    </div>
  );
}
