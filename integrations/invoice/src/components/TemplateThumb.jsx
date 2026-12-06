import { useMemo } from 'react';
import PaperView from './paper/PaperView';
import { computeBill } from '../utils/bill';
import { initialBillValues } from '../utils/design';
import { todayDay } from '../utils/format';

// A small picture of a template, as a new bill from it would start.
export default function TemplateThumb({ design, business }) {
  const bill = useMemo(() => computeBill(design, initialBillValues(design), { numberLabel: '', issueDate: todayDay() }), [design]);

  return (
    <div className="thumb" aria-hidden="true" inert>
      <PaperView design={design} business={business} bill={bill} mode="design" maxScale={1} className="thumb__paper" />
    </div>
  );
}
