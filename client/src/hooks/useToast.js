import { useState, useCallback } from 'react';

let toastId = 0;
const listeners = new Set();

export function toast({ title, description, variant = 'default', duration = 4000 }) {
  const id = ++toastId;
  for (const fn of listeners) fn({ id, title, description, variant, duration });
}

export function useToastState() {
  const [toasts, setToasts] = useState([]);

  const subscribe = useCallback((fn) => {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }, []);

  return { toasts, setToasts, subscribe };
}
