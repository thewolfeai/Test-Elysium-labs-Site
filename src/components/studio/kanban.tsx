'use client';

import { useState } from 'react';
import type { Card, Column } from '@/db/schema';

type Props = {
  columns: Column[];
  cardsByColumn: Map<string, Card[]>;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onMove: (cardId: string, columnId: string, position: number) => void;
  onAddTo: (columnId: string) => void;
  canWrite: boolean;
};

export function KanbanBoard({
  columns,
  cardsByColumn,
  selectedId,
  onSelect,
  onMove,
  onAddTo,
  canWrite,
}: Props) {
  const [dragId, setDragId] = useState<string | null>(null);
  const [overCol, setOverCol] = useState<string | null>(null);

  // Drop position math:
  //  - dropping onto an empty column → 1024
  //  - dropping above the first card → first.position / 2
  //  - between two cards            → (a + b) / 2
  //  - dropping at the bottom        → last + 1024
  const computeDropPosition = (columnId: string, dropY: number, listEl: HTMLElement) => {
    const cards = cardsByColumn.get(columnId) ?? [];
    if (cards.length === 0) return 1024;

    const cardEls = Array.from(listEl.querySelectorAll<HTMLElement>('[data-card-id]'));
    let insertIndex = cardEls.length;
    for (let i = 0; i < cardEls.length; i++) {
      const r = cardEls[i].getBoundingClientRect();
      const mid = r.top + r.height / 2;
      if (dropY < mid) {
        insertIndex = i;
        break;
      }
    }

    if (insertIndex === 0) return cards[0].position / 2 || 512;
    if (insertIndex >= cards.length) return cards[cards.length - 1].position + 1024;
    return (cards[insertIndex - 1].position + cards[insertIndex].position) / 2;
  };

  return (
    <div className="flex-1 overflow-auto px-7 pt-4 pb-7">
      <div className="grid grid-flow-col auto-cols-[300px] gap-3.5 h-full">
        {columns.map((col) => {
          const cards = cardsByColumn.get(col.id) ?? [];
          const isOver = overCol === col.id;
          return (
            <div
              key={col.id}
              data-col={col.name.toLowerCase()}
              className="flex flex-col gap-2 rounded-xl p-2.5 min-h-[520px] h-full"
              style={{
                background: isOver ? 'rgba(220,170,110,0.04)' : 'rgba(255,255,255,0.012)',
                border: isOver
                  ? '1px solid rgba(220,170,110,0.25)'
                  : '1px solid rgba(255,255,255,0.04)',
                transition: 'background .2s ease, border-color .2s ease',
              }}
            >
              <div className="flex items-center justify-between px-1.5 pb-2 border-b border-white/[0.04]">
                <div className="flex items-center gap-2 font-[family-name:var(--font-mono)] text-[11px] tracking-[0.16em] uppercase text-[var(--silver-2)]">
                  <span
                    className="w-2 h-2 rounded-sm"
                    style={{
                      background: pipColor(col.name),
                      boxShadow: pipColor(col.name) === '#e8b27a' ? '0 0 8px rgba(232,178,122,0.5)' : undefined,
                    }}
                  />
                  {col.name}
                </div>
                <div className="flex items-center gap-1.5">
                  <span
                    className="font-[family-name:var(--font-mono)] text-[10px] text-[var(--silver-1)] px-1.5 py-px rounded"
                    style={{ background: 'rgba(255,255,255,0.04)' }}
                  >
                    {cards.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => onAddTo(col.id)}
                    disabled={!canWrite}
                    className="w-5 h-5 rounded flex items-center justify-center text-[var(--silver-1)] hover:bg-white/[0.05] hover:text-[var(--paper-1)] disabled:opacity-40"
                    title="Add card"
                  >
                    <svg width="9" height="9" viewBox="0 0 9 9" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M4.5 1V8 M1 4.5H8" />
                    </svg>
                  </button>
                </div>
              </div>

              <div
                className="flex flex-col gap-2 overflow-y-auto flex-1 pr-0.5"
                onDragOver={(e) => {
                  if (!canWrite || !dragId) return;
                  e.preventDefault();
                  setOverCol(col.id);
                }}
                onDragLeave={(e) => {
                  if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node)) {
                    setOverCol((c) => (c === col.id ? null : c));
                  }
                }}
                onDrop={(e) => {
                  if (!canWrite || !dragId) return;
                  e.preventDefault();
                  const listEl = e.currentTarget as HTMLElement;
                  const pos = computeDropPosition(col.id, e.clientY, listEl);
                  onMove(dragId, col.id, pos);
                  setOverCol(null);
                  setDragId(null);
                }}
              >
                {cards.map((card) => (
                  <KCard
                    key={card.id}
                    card={card}
                    selected={card.id === selectedId}
                    canWrite={canWrite}
                    onClick={() => onSelect(card.id)}
                    onDragStart={() => setDragId(card.id)}
                    onDragEnd={() => {
                      setDragId(null);
                      setOverCol(null);
                    }}
                  />
                ))}
                {cards.length === 0 && (
                  <button
                    type="button"
                    onClick={() => onAddTo(col.id)}
                    disabled={!canWrite}
                    className="px-3 py-3 rounded-lg text-[12px] text-[var(--silver-1)] hover:text-[var(--paper-1)] hover:bg-white/[0.02] disabled:opacity-40 text-left"
                  >
                    + Add a task
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function pipColor(name: string): string {
  const n = name.toLowerCase();
  if (n.includes('doing') || n.includes('progress')) return '#e8b27a';
  if (n.includes('review')) return '#9aa1ac';
  if (n.includes('done')) return '#c8ccd3';
  if (n.includes('block')) return '#a86464';
  return '#6b7280';
}

function KCard({
  card,
  selected,
  canWrite,
  onClick,
  onDragStart,
  onDragEnd,
}: {
  card: Card;
  selected: boolean;
  canWrite: boolean;
  onClick: () => void;
  onDragStart: () => void;
  onDragEnd: () => void;
}) {
  const [dragging, setDragging] = useState(false);
  const idShort = card.id.replace(/-/g, '').slice(0, 6).toUpperCase();

  return (
    <div
      data-card-id={card.id}
      draggable={canWrite}
      onClick={onClick}
      onDragStart={(e) => {
        if (!canWrite) {
          e.preventDefault();
          return;
        }
        try {
          e.dataTransfer.setData('text/plain', card.title);
        } catch {
          /* noop */
        }
        e.dataTransfer.effectAllowed = 'move';
        setDragging(true);
        onDragStart();
      }}
      onDragEnd={() => {
        setDragging(false);
        onDragEnd();
      }}
      className="kcard flex flex-col gap-2.5 rounded-xl p-3 transition-transform"
      style={{
        background: 'linear-gradient(160deg, rgba(255,255,255,0.05), rgba(255,255,255,0.02))',
        border: selected
          ? '1px solid rgba(220,170,110,0.5)'
          : '1px solid rgba(255,255,255,0.06)',
        boxShadow: dragging
          ? '0 20px 50px -10px rgba(0,0,0,0.7), 0 0 30px rgba(220,170,110,0.2)'
          : selected
          ? 'inset 0 1px 0 rgba(255,255,255,0.04), 0 0 0 1px rgba(220,170,110,0.3), 0 6px 18px -8px rgba(0,0,0,0.7)'
          : 'inset 0 1px 0 rgba(255,255,255,0.04), 0 6px 16px -8px rgba(0,0,0,0.6)',
        transform: dragging ? 'rotate(1.5deg) scale(1.02)' : undefined,
        cursor: canWrite ? 'grab' : 'pointer',
      }}
    >
      <div className="flex justify-between items-center font-[family-name:var(--font-mono)] text-[9.5px] tracking-[0.14em] uppercase text-[var(--silver-1)]">
        <span className="text-[var(--silver-2)]">ELW-{idShort}</span>
        <span className="text-[var(--silver-1)]">
          {card.due_at ? new Date(card.due_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '—'}
        </span>
      </div>
      <h5 className="font-[family-name:var(--font-sans)] text-[13.5px] font-medium text-[var(--paper-1)] m-0 tracking-[-0.005em] leading-snug">
        {card.title}
      </h5>
      {card.labels.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {card.labels.slice(0, 3).map((l) => (
            <span
              key={l}
              className="font-[family-name:var(--font-mono)] text-[9.5px] tracking-[0.1em] uppercase px-1.5 py-0.5 rounded text-[var(--silver-2)]"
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
    </div>
  );
}
