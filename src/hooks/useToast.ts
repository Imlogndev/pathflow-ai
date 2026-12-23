import { useCallback, useEffect, useRef, useState } from 'react';

export interface ToastMessage {
  id: number;
  text: string;
  type: 'success' | 'error';
  undoAction?: () => void;
  undoLabel?: string;
}

export function useToast() {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const seqRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const dismissToast = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback(
    (
      text: string,
      type: 'success' | 'error' = 'success',
      options?: { undoAction?: () => void; undoLabel?: string; durationMs?: number }
    ) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      const id = ++seqRef.current;
      setToast({
        id,
        text,
        type,
        undoAction: options?.undoAction,
        undoLabel: options?.undoLabel,
      });
      const ttl = options?.durationMs ?? (options?.undoAction ? 5000 : 3500);
      timerRef.current = setTimeout(() => {
        setToast((prev) => (prev?.id === id ? null : prev));
        timerRef.current = null;
      }, ttl);
    },
    []
  );

  return { toast, showToast, dismissToast };
}
