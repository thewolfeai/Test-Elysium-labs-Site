'use client';

import { useCallback, useEffect, useState } from 'react';

export type Toast = { id: number; kind: 'ok' | 'warn' | 'error'; text: string };

export function useToasts() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((t: Omit<Toast, 'id'>) => {
    setToasts((prev) => [...prev, { ...t, id: Date.now() + Math.random() }]);
  }, []);
  return { toasts, push };
}

export function Toasts({ toasts }: { toasts: Toast[] }) {
  return (
    <div className="fixed right-5 bottom-5 z-[2000] flex flex-col gap-2">
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} />
      ))}
    </div>
  );
}

function ToastItem({ toast }: { toast: Toast }) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const fade = setTimeout(() => setVisible(false), 2200);
    return () => clearTimeout(fade);
  }, []);

  const dotColor =
    toast.kind === 'error' ? '#a86464' : toast.kind === 'warn' ? '#9aa1ac' : '#e8b27a';

  return (
    <div
      className="toast-anim flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-[12.5px] text-[var(--paper-1)] backdrop-blur-md"
      style={{
        background: 'rgba(15,18,24,0.85)',
        border: '1px solid rgba(255,255,255,0.08)',
        boxShadow: '0 12px 30px -10px rgba(0,0,0,0.7)',
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateY(0)' : 'translateY(8px)',
        transition: 'opacity .4s ease, transform .4s ease',
      }}
    >
      <span
        className="w-1.5 h-1.5 rounded-full"
        style={{ background: dotColor, boxShadow: `0 0 6px ${dotColor}` }}
      />
      <span>{toast.text}</span>
    </div>
  );
}
