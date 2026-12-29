import React from 'react';
import { CheckCircle2, Info, X, XCircle } from 'lucide-react';

export default function ToastStack({ toasts, onDismiss }) {
  if (!toasts.length) return null;
  return (
    <div className="toast-stack" role="status" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast ${toast.type || ''}`}>
          {toast.type === 'success' ? (
            <CheckCircle2 size={17} aria-hidden="true" />
          ) : toast.type === 'error' ? (
            <XCircle size={17} aria-hidden="true" />
          ) : (
            <Info size={17} aria-hidden="true" />
          )}
          <span>{toast.message}</span>
          <button type="button" onClick={() => onDismiss(toast.id)} aria-label="Dismiss notification">
            <X size={15} />
          </button>
        </div>
      ))}
    </div>
  );
}
