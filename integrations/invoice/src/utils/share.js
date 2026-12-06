import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import Paper from '../components/paper/Paper';
import { PX_PER_PT } from './design';
import { formatDay, formatMoney } from './format';
import { toHost } from '../bridge';

// Export the local bill design and let the browser initiate intentional file sharing.

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

// The bill drawn off screen at its real size and photographed at 3× for a sharp PDF. The same Paper
// component as on screen draws it, so the PDF matches what was filled in.
const photographBill = async ({ design, business, bill, signal }) => {
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;left:-30000px;top:0;pointer-events:none;';
  host.inert = true;
  host.setAttribute('aria-hidden', 'true');
  document.body.append(host);
  const root = createRoot(host);
  try {
    root.render(createElement(Paper, { design, business, bill, mode: 'view' }));
    if (document.fonts?.ready) await document.fonts.ready;
    signal?.throwIfAborted();
    // Let it render, the items table settle the page height and long names shrink to fit.
    await nextFrame();
    await nextFrame();
    await nextFrame();
    signal?.throwIfAborted();
    const paper = host.firstElementChild;
    if (!paper) throw new Error('The bill could not be drawn');
    const { default: html2canvas } = await import('html2canvas');
    signal?.throwIfAborted();
    const canvas = await html2canvas(paper, { scale: 3, backgroundColor: design.page.background, logging: false });
    return { canvas, width: paper.offsetWidth / PX_PER_PT, height: paper.offsetHeight / PX_PER_PT };
  } finally {
    try {
      root.unmount();
    } finally {
      host.remove();
    }
  }
};

/** The bill as a one-page PDF Blob, the size of its page (a receipt roll as long as its items). */
export const billPdf = async ({ design, business, bill, title, signal }) => {
  const [{ canvas, width, height }, { jsPDF }] = await Promise.all([photographBill({ design, business, bill, signal }), import('jspdf')]);
  signal?.throwIfAborted();
  const pdf = new jsPDF({ unit: 'pt', format: [width, height], orientation: width > height ? 'landscape' : 'portrait', compress: true });
  pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, width, height);
  pdf.setProperties({ title, creator: 'Invoice Maker' });
  return pdf.output('blob');
};

/** "RENT-0006 Anil Das.pdf" */
export const pdfFileName = (invoice) =>
  `${invoice.numberLabel}${invoice.customerName ? ` ${invoice.customerName}` : ''}`.replace(/[\\/:*?"<>|]+/g, '-').slice(0, 100) + '.pdf';

export const shareMessage = (invoice) => {
  const currency = invoice.currency ?? invoice.design.settings?.currency ?? 'INR';
  const greeting = invoice.customerName ? `Hello ${invoice.customerName}, here` : 'Here';
  const amount = invoice.total !== null ? ` for ${formatMoney(invoice.total, currency)}` : '';
  const from = invoice.business?.name ? ` from ${invoice.business.name}` : '';
  return `${greeting} is your bill ${invoice.numberLabel}${amount}${from}, dated ${formatDay(invoice.issueDate)}.`;
};

export const canShareFile = (file) => Boolean(file && navigator.canShare?.({ files: [file] }));

export const downloadBlob = (blob, fileName) => {
  toHost('export', { blob, filename: fileName });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
};

/**
 * Prints the page in `paperElement` (rendered in a .print-area, see index.css) on paper of its own
 * size: A4 on A4, an 80 mm receipt on a receipt printer.
 */
export const printPaper = (paperElement) => {
  if (!paperElement) return;
  document.getElementById('invoice-print-size')?.remove();
  const style = document.createElement('style');
  style.id = 'invoice-print-size';
  const width = paperElement.offsetWidth / PX_PER_PT;
  const height = paperElement.offsetHeight / PX_PER_PT;
  style.textContent = `@page { size: ${width}pt ${height}pt; margin: 0; }`;
  document.head.append(style);
  const cleanup = () => style.remove();
  window.addEventListener('afterprint', cleanup, { once: true });
  try {
    window.print();
  } catch (error) {
    window.removeEventListener('afterprint', cleanup);
    cleanup();
    throw error;
  }
};
