'use client';

import { useState } from 'react';
import type { Card, Column } from '@/db/schema';

type Props = {
  card: Card | null;
  columns: Column[];
  canWrite: boolean;
  onUpdateTitle: (cardId: string, title: string) => void;
  onDelete: (cardId: string) => void;
  onClose: () => void;
};

export function TaskRail({ card, columns, canWrite, onUpdateTitle, onDelete, onClose }: Props) {
  // Reset the editable draft whenever the selected card or its server-side
  // title changes. Using the React 19 "adjust state from props" idiom:
  // compare-and-set during render, no useEffect cascade.
  const [titleDraft, setTitleDraft] = useState(card?.title ?? '');
  const [lastSig, setLastSig] = useState<string>(`${card?.id ?? ''}|${card?.title ?? ''}`);
  const sig = `${card?.id ?? ''}|${card?.title ?? ''}`;
  if (sig !== lastSig) {
    setLastSig(sig);
    setTitleDraft(card?.title ?? '');
  }

  if (!card) {
    return (
      <aside
        className="overflow-y-auto flex flex-col items-center justify-center text-center p-8"
        style={{
          gridArea: 'rail',
          borderLeft: '1px solid rgba(255,255,255,0.05)',
          background: 'rgba(8,10,14,0.6)',
          backdropFilter: 'blur(14px)',
        }}
      >
        <p className="font-[family-name:var(--font-mono)] text-[11px] tracking-[0.18em] uppercase text-[var(--silver-1)] mb-2">
          No selection
        </p>
        <p className="text-[13px] text-[var(--silver-2)] max-w-[28ch]">
          Click a card to inspect it. Hit <kbd className="px-1.5 py-0.5 rounded bg-white/[0.05]">N</kbd> or the New task button to create one.
        </p>
      </aside>
    );
  }

  const column = columns.find((c) => c.id === card.column_id);
  const idShort = card.id.replace(/-/g, '').slice(0, 6).toUpperCase();

  const commitTitle = () => {
    const next = titleDraft.trim();
    if (!next || next === card.title) return;
    onUpdateTitle(card.id, next);
  };

  return (
    <aside
      className="overflow-y-auto flex flex-col"
      style={{
        gridArea: 'rail',
        borderLeft: '1px solid rgba(255,255,255,0.05)',
        background: 'rgba(8,10,14,0.6)',
        backdropFilter: 'blur(14px)',
      }}
    >
      <div
        className="px-5 py-3.5 sticky top-0 z-[2] flex justify-between items-center font-[family-name:var(--font-mono)] text-[11px] tracking-[0.14em] uppercase text-[var(--silver-1)] backdrop-blur-md"
        style={{
          background: 'rgba(8,10,14,0.85)',
          borderBottom: '1px solid rgba(255,255,255,0.05)',
        }}
      >
        <span className="text-[var(--silver-3)]">ELW-{idShort}</span>
        <div className="flex gap-2">
          <RailIcon onClick={() => navigator.clipboard?.writeText(card.title).catch(() => {})} title="Copy title">
            <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="3" y="3" width="7" height="7" rx="1" />
              <path d="M5 1.5h7v7" />
            </svg>
          </RailIcon>
          <RailIcon
            onClick={() => {
              if (canWrite && confirm('Delete this task?')) onDelete(card.id);
            }}
            title="Delete"
            disabled={!canWrite}
          >
            <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M3 4 H11 M5 4 V2.5 H9 V4 M4 4 V12 H10 V4" />
            </svg>
          </RailIcon>
          <RailIcon onClick={onClose} title="Close">
            <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M3 3 L11 11 M11 3 L3 11" />
            </svg>
          </RailIcon>
        </div>
      </div>

      <div className="px-5 pt-4 pb-16 flex flex-col gap-4">
        <span
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-[family-name:var(--font-mono)] text-[10px] tracking-[0.16em] uppercase self-start"
          style={{
            color: '#f0c894',
            background: 'rgba(180,130,80,0.08)',
            border: '1px solid rgba(220,170,110,0.3)',
          }}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-current" />
          {column?.name ?? '—'}
        </span>

        <textarea
          value={titleDraft}
          onChange={(e) => setTitleDraft(e.target.value)}
          onBlur={commitTitle}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              commitTitle();
            }
          }}
          disabled={!canWrite}
          rows={2}
          className="bg-transparent border-0 outline-none resize-none p-0 m-0 font-[family-name:var(--font-serif)] font-light text-[24px] leading-tight tracking-[-0.015em] text-[var(--paper-1)]"
          style={{ width: '100%' }}
        />

        <div
          className="grid gap-x-4 gap-y-2.5 py-3.5"
          style={{
            gridTemplateColumns: 'auto 1fr',
            borderTop: '1px solid rgba(255,255,255,0.05)',
            borderBottom: '1px solid rgba(255,255,255,0.05)',
          }}
        >
          <RailKey>Column</RailKey>
          <RailVal>{column?.name ?? '—'}</RailVal>

          <RailKey>Position</RailKey>
          <RailVal className="font-[family-name:var(--font-mono)] text-[12px]">{card.position.toFixed(2)}</RailVal>

          <RailKey>Due</RailKey>
          <RailVal>{card.due_at ? new Date(card.due_at).toLocaleString() : '—'}</RailVal>

          <RailKey>Created</RailKey>
          <RailVal>{new Date(card.created_at).toLocaleString()}</RailVal>

          <RailKey>Updated</RailKey>
          <RailVal>{new Date(card.updated_at).toLocaleString()}</RailVal>

          <RailKey>Labels</RailKey>
          <RailVal>
            {card.labels.length === 0 ? (
              <span className="text-[var(--silver-1)]">—</span>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {card.labels.map((l) => (
                  <span
                    key={l}
                    className="font-[family-name:var(--font-mono)] text-[10px] tracking-[0.1em] uppercase px-1.5 py-0.5 rounded text-[var(--silver-2)]"
                    style={{
                      background: 'rgba(255,255,255,0.03)',
                      border: '1px solid rgba(255,255,255,0.05)',
                    }}
                  >
                    {l}
                  </span>
                ))}
              </div>
            )}
          </RailVal>
        </div>

        {card.description && (
          <div className="text-[13.5px] leading-relaxed text-[var(--silver-2)] whitespace-pre-wrap">
            {card.description}
          </div>
        )}

        <div
          className="flex gap-2.5 p-3 rounded-xl"
          style={{
            background: 'linear-gradient(145deg, rgba(8,10,14,0.9), rgba(15,18,24,0.9))',
            border: '1px solid rgba(255,255,255,0.05)',
            boxShadow: 'inset 3px 3px 8px rgba(0,0,0,0.6)',
          }}
        >
          <span
            className="w-6 h-6 rounded-full flex-shrink-0"
            style={{ background: 'linear-gradient(145deg, #d8c2a8, #5a4630)' }}
          />
          <textarea
            disabled
            placeholder="Comments coming when card_comments wires up…"
            className="flex-1 bg-transparent border-0 outline-none text-[13px] leading-snug min-h-[50px] resize-none text-[var(--paper-1)] placeholder:text-[var(--silver-1)] disabled:opacity-60"
          />
        </div>
      </div>
    </aside>
  );
}

function RailIcon({
  children,
  onClick,
  title,
  disabled,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  title?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      className="w-6 h-6 rounded-md flex items-center justify-center text-[var(--silver-2)] hover:text-[var(--paper-1)] hover:bg-white/[0.05] disabled:opacity-40 transition-colors"
    >
      {children}
    </button>
  );
}

function RailKey({ children }: { children: React.ReactNode }) {
  return (
    <span className="font-[family-name:var(--font-mono)] text-[10px] tracking-[0.16em] uppercase text-[var(--silver-1)] self-center">
      {children}
    </span>
  );
}

function RailVal({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <span className={`text-[13px] text-[var(--silver-3)] flex items-center gap-2 ${className}`}>{children}</span>;
}
