'use client';

import { useEffect, useRef, useState } from 'react';
import type { Column } from '@/db/schema';

type Props = {
  columns: Column[];
  initialColumnId: string | null;
  onClose: () => void;
  onSubmit: (vals: { column_id: string; title: string; description?: string }) => Promise<void>;
};

export function NewTaskDialog({ columns, initialColumnId, onClose, onSubmit }: Props) {
  const [columnId, setColumnId] = useState(initialColumnId ?? columns[0]?.id ?? '');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (!title.trim() || !columnId) return;
    setSubmitting(true);
    try {
      await onSubmit({
        column_id: columnId,
        title: title.trim(),
        description: description.trim() || undefined,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center p-6"
      style={{ background: 'rgba(5,6,8,0.65)', backdropFilter: 'blur(8px)' }}
      onClick={onClose}
    >
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[520px] p-6 rounded-3xl relative"
        style={{
          background: 'rgba(20,24,31,0.78)',
          border: '1px solid rgba(255,255,255,0.10)',
          backdropFilter: 'blur(28px) saturate(140%)',
          boxShadow:
            '0 1px 0 rgba(255,255,255,0.08) inset, 0 50px 100px -30px rgba(0,0,0,0.7), 0 30px 60px -30px rgba(180,130,80,0.25)',
        }}
      >
        <div className="flex justify-between items-center mb-5">
          <h2 className="font-[family-name:var(--font-serif)] font-light text-[24px] tracking-[-0.015em] m-0 text-[var(--paper-1)]">
            New task
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-md flex items-center justify-center text-[var(--silver-2)] hover:text-[var(--paper-1)] hover:bg-white/[0.06]"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M3 3 L11 11 M11 3 L3 11" />
            </svg>
          </button>
        </div>

        <Field label="Title">
          <input
            ref={inputRef}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="What are you shipping?"
            maxLength={280}
            required
            className="w-full px-4 py-3 rounded-xl text-[15px] outline-none"
            style={{
              background: 'linear-gradient(145deg, rgba(8,10,14,0.9), rgba(15,18,24,0.9))',
              border: '1px solid rgba(255,255,255,0.06)',
              color: 'var(--paper-1)',
              boxShadow:
                'inset 3px 3px 8px rgba(0,0,0,0.6), inset -2px -2px 6px rgba(255,255,255,0.02)',
            }}
          />
        </Field>

        <Field label="Description (optional)">
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            maxLength={20_000}
            className="w-full px-4 py-3 rounded-xl text-[14px] outline-none resize-none"
            style={{
              background: 'linear-gradient(145deg, rgba(8,10,14,0.9), rgba(15,18,24,0.9))',
              border: '1px solid rgba(255,255,255,0.06)',
              color: 'var(--paper-1)',
              boxShadow:
                'inset 3px 3px 8px rgba(0,0,0,0.6), inset -2px -2px 6px rgba(255,255,255,0.02)',
            }}
          />
        </Field>

        <Field label="Column">
          <div className="flex flex-wrap gap-1.5">
            {columns.map((c) => {
              const active = c.id === columnId;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setColumnId(c.id)}
                  className="font-[family-name:var(--font-mono)] text-[10.5px] tracking-[0.08em] uppercase px-2.5 py-1.5 rounded-md transition-colors"
                  style={
                    active
                      ? {
                          color: '#f0c894',
                          background: 'rgba(180,130,80,0.12)',
                          border: '1px solid rgba(220,170,110,0.4)',
                        }
                      : {
                          color: 'var(--silver-2)',
                          background: 'rgba(255,255,255,0.03)',
                          border: '1px solid rgba(255,255,255,0.06)',
                        }
                  }
                >
                  {c.name}
                </button>
              );
            })}
          </div>
        </Field>

        <div className="flex justify-end gap-2 mt-5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl text-[13px] text-[var(--silver-3)] hover:text-[var(--paper-1)]"
            style={{
              background: 'rgba(255,255,255,0.03)',
              border: '1px solid rgba(255,255,255,0.06)',
            }}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || !title.trim()}
            className="px-5 py-2.5 rounded-xl text-[13px] font-semibold text-[#0a0c0f] disabled:opacity-50"
            style={{
              background: 'linear-gradient(180deg, #f5d4a0, #c08a4d)',
              border: '1px solid rgba(255,220,180,0.5)',
              boxShadow:
                '0 1px 0 rgba(255,255,255,0.4) inset, 0 14px 36px -10px rgba(180,130,80,0.55)',
            }}
          >
            {submitting ? 'Creating…' : 'Create task'}
          </button>
        </div>
      </form>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mb-4">
      <label className="block font-[family-name:var(--font-mono)] text-[10px] tracking-[0.18em] uppercase text-[var(--silver-1)] mb-2">
        {label}
      </label>
      {children}
    </div>
  );
}
