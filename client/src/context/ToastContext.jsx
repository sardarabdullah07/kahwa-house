import { createContext, useCallback, useContext, useState } from 'react';
import { Link } from 'react-router-dom';

const ToastContext = createContext(() => {});

// Notifications that slide in at the corner of the screen.
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = (id) => setToasts((t) => t.filter((x) => x.id !== id));

  const push = useCallback(({ title, text, tone = 'ok', link, duration = 4500 }) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t.slice(-3), { id, title, text, tone, link }]);
    setTimeout(() => dismiss(id), duration);
  }, []);

  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast--${t.tone}`}>
            <div>
              <strong>{t.title}</strong>
              {t.text && <p>{t.text}</p>}
              {t.link && <Link to={t.link.to} onClick={() => dismiss(t.id)}>{t.link.label}</Link>}
            </div>
            <button className="icon-btn" aria-label="Dismiss notification" onClick={() => dismiss(t.id)}>
              <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
