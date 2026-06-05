/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';

const ToastContext = createContext(null);

let nextId = 1;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef({});

  /* ---- dismiss a single toast ---- */
  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    if (timersRef.current[id]) {
      clearTimeout(timersRef.current[id]);
      delete timersRef.current[id];
    }
  }, []);

  /* ---- show a new toast ---- */
  const showToast = useCallback(
    ({ type = 'info', message, duration = 4000 }) => {
      const id = nextId++;
      const toast = { id, type, message, duration };

      setToasts((prev) => [...prev, toast]);

      if (duration > 0) {
        timersRef.current[id] = setTimeout(() => {
          dismiss(id);
        }, duration);
      }

      return id;
    },
    [dismiss],
  );

  /* ---- convenience helpers ---- */
  const success = useCallback((msg, duration) => showToast({ type: 'success', message: msg, duration }), [showToast]);
  const error = useCallback((msg, duration) => showToast({ type: 'error', message: msg, duration }), [showToast]);
  const warning = useCallback((msg, duration) => showToast({ type: 'warning', message: msg, duration }), [showToast]);
  const info = useCallback((msg, duration) => showToast({ type: 'info', message: msg, duration }), [showToast]);

  /* ---- context value ---- */
  const value = useMemo(
    () => ({
      toasts,
      showToast,
      success,
      error,
      warning,
      info,
      dismiss,
    }),
    [toasts, showToast, success, error, warning, info, dismiss],
  );

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within a ToastProvider');
  return ctx;
}

export default ToastContext;
