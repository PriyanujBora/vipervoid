import { ArrowDownRight, ArrowUpRight } from 'lucide-react';

const RADIUS = 20;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

// A small ring with a percentage in the middle; full at 100% or more.
function Ring({ percent }) {
  const filled = Math.min(Math.max(percent, 0), 100) / 100;
  return (
    <span className="stat-card__ring">
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <circle className="stat-card__ring-track" cx="24" cy="24" r={RADIUS} />
        <circle
          className="stat-card__ring-value"
          cx="24"
          cy="24"
          r={RADIUS}
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - filled)}
          transform="rotate(-90 24 24)"
        />
      </svg>
      <span className="stat-card__ring-text">{Math.round(percent)}%</span>
    </span>
  );
}

/**
 * One figure on the Bills overview: a coloured icon, the number, what it is, and on the right a
 * badge or a ring (this period as a % of the one before). `change` adds "↑ 12% more than October";
 * `note` is a second, smaller line; `title` is the full amount behind a short one like ₹17.03K,
 * shown in a bubble when the amount is hovered (or tapped, on a phone).
 */
export default function StatCard({ icon: Icon, tone, value, title, label, note, badge, ring, change, changeLabel }) {
  return (
    <div className={`stat-card stat-card--${tone}`}>
      <span className="stat-card__icon">
        <Icon size={20} strokeWidth={1.8} />
      </span>
      <div className="stat-card__text">
        {title ? (
          <span className="stat-card__amount" tabIndex={0} aria-label={title}>
            <span className="stat-card__value">{value}</span>
            <span className="stat-card__tooltip" role="tooltip">
              {title}
            </span>
          </span>
        ) : (
          <span className="stat-card__value">{value}</span>
        )}
        <span className="stat-card__label">{label}</span>
        {note && <span className="stat-card__note">{note}</span>}
        {change !== null && change !== undefined && (
          <span className={`stat-card__change stat-card__change--${change >= 0 ? 'up' : 'down'}`}>
            {change >= 0 ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
            {Math.abs(Math.round(change))}% {changeLabel}
          </span>
        )}
      </div>
      {badge && <span className="stat-card__badge">{badge}</span>}
      {ring !== null && ring !== undefined && <Ring percent={ring} />}
    </div>
  );
}
