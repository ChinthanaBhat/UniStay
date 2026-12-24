import { useCallback, useMemo, useState } from "react";
import { ToastContext } from "./toastContext";
import { CloseIcon } from "../components/Icons";

export default function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message, tone = "info") => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="pointer-events-none fixed left-4 right-4 top-20 z-50 flex flex-col items-center gap-2 sm:bottom-5 sm:left-5 sm:right-auto sm:top-auto sm:items-start"
        >
          {toasts.map((t) => (
            <div
              key={t.id}
              role="status"
              className={`ui-fade-up pointer-events-auto flex max-w-sm items-center gap-3 rounded-btn border px-4 py-2.5 text-xs font-semibold shadow-lg ${
                t.tone === "error"
                  ? "border-red-300 bg-red-50 text-red-900"
                  : t.tone === "success"
                    ? "border-green-300 bg-green-50 text-verified"
                    : "border-brand/25 bg-white text-ink"
              }`}
            >
              <span className="flex-1">{t.message}</span>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                aria-label="Dismiss notification"
                className="rounded p-0.5 text-muted hover:text-ink"
              >
                <CloseIcon className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </ToastContext.Provider>
  );
}

