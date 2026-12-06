import { Link } from 'react-router';
import { ChevronRight } from 'lucide-react';
import { formatDay, formatMoney } from '../utils/format';

// Bills as a simple list: who, which number and when on the left, how much on the right.
export default function BillList({ bills }) {
  return (
    <ul className="list">
      {bills.map((bill) => (
        <li key={bill.id}>
          <Link to={`/bills/${bill.id}`} className={`list__row${bill.status === 'void' ? ' is-void' : ''}`}>
            <span className="avatar" aria-hidden="true">
              {(bill.customerName ?? '#').slice(0, 1).toUpperCase()}
            </span>
            <span className="list__main">
              <span className="list__title">{bill.customerName || 'No name'}</span>
              <span className="list__sub">
                {bill.numberLabel} · {formatDay(bill.issueDate)}
              </span>
            </span>
            <span className="list__end">
              {bill.status === 'void' ? <span className="badge badge--muted">Cancelled</span> : bill.total !== null && formatMoney(bill.total, bill.currency)}
            </span>
            <ChevronRight size={16} className="list__chevron" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
