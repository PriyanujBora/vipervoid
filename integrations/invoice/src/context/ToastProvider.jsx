import { useCallback, useMemo, useRef, useState } from 'react';
import { CircleAlert, CircleCheck, Info } from 'lucide-react';
import { ToastContext } from './toast-context';

const ICONS = { success: CircleCheck, error: CircleAlert, info: Info };

// Short messages at the bottom of the screen ("Saved", "Copied") that go away by themselves.
export default function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id) => setToasts((current) => current.filter((toast) => toast.id !== id)), []);

  const toast = useCallback(
    (message, { tone = 'success', action, duration = 4000 } = {}) => {
      const id = ++nextId.current;
      setToasts((current) => [...current.slice(-2), { id, message, tone, action }]);
      setTimeout(() => dismiss(id), action ? duration + 3000 : duration);
    },
    [dismiss]
  );

  const value = useMemo(() => toast, [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map(({ id, message, tone, action }) => {
          const Icon = ICONS[tone];
          return (
            <div key={id} className={`toast toast--${tone}`}>
              <Icon size={18} />
              <span>{message}</span>
              {action && (
                <button
                  type="button"
                  className="toast__action"
                  onClick={() => {
                    action.onClick();
                    dismiss(id);
                  }}
                >
                  {action.label}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
