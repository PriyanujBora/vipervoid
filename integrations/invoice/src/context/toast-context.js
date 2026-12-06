import { createContext } from 'react';

// toast(message, { tone: 'success' | 'error' | 'info', action: { label, onClick } })
// Provided by ToastProvider; read it with the useToast() hook.
export const ToastContext = createContext(null);
