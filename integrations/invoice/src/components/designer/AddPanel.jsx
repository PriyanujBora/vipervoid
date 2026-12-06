import { Check, Plus } from 'lucide-react';
import Tooltip from '../ui/Tooltip';
import { ADD_GROUPS, ADD_MIME, unavailable } from './add-items';

// Everything that can go on a template, in one calm column on the left.
// Hovering any item opens a rich tooltip explaining what it does; clicking adds it to the bill.
export default function AddPanel({ design, onAdd }) {
  return (
    <div className="add-panel">
      <div className="add-panel__intro">
        <h2 className="add-panel__heading">Add to your bill</h2>
        <p className="add-panel__sub">Click any item to place it on the page, or drag it where you want it.</p>
      </div>
      {ADD_GROUPS.map((group) => (
        <section key={group.title} className="add-panel__group">
          <h3 className="props__title">{group.title}</h3>
          {group.hint && <p className="add-panel__hint">{group.hint}</p>}
          <div className="add-panel__items">
            {group.items.map((item) => {
              const reason = unavailable(item, design);
              const alreadyOnPage = reason === 'Already on this bill';
              const Icon = item.icon;
              return (
                <Tooltip
                  key={item.id}
                  side="right"
                  title={item.label}
                  content={item.tooltip}
                  example={item.example}
                  badge={reason}
                >
                  <button
                    type="button"
                    className={`add-item${alreadyOnPage ? ' is-added' : ''}`}
                    disabled={Boolean(reason)}
                    draggable={!reason}
                    onDragStart={(event) => {
                      event.dataTransfer.setData(ADD_MIME, item.id);
                      event.dataTransfer.effectAllowed = 'copy';
                    }}
                    onClick={() => onAdd(item.id)}
                  >
                    <span className="add-item__icon" aria-hidden="true">
                      <Icon size={18} strokeWidth={1.9} />
                    </span>
                    <span className="add-item__body">
                      <span className="add-item__label">{item.label}</span>
                      <small className="add-item__summary">{reason ?? item.summary}</small>
                    </span>
                    <span className="add-item__status" aria-hidden="true">
                      {alreadyOnPage ? <Check size={15} /> : !reason ? <Plus size={16} /> : null}
                    </span>
                  </button>
                </Tooltip>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
