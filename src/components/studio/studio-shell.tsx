'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import type { Board, BoardRole, Card, Column } from '@/db/schema';
import {
  createCard,
  deleteCard,
  moveCard,
  updateCard,
} from '@/lib/actions/cards';
import { TopBar } from './topbar';
import { Sidebar } from './sidebar';
import { KanbanBoard } from './kanban';
import { TaskRail } from './task-rail';
import { Toasts, useToasts } from './toasts';
import { NewTaskDialog } from './new-task-dialog';
import { ChatWidget } from './chat-widget';

// Stitches the Studio OS together. Holds optimistic kanban state, dispatches
// every server action through useTransition, and surfaces toast feedback.
//
// Optimistic strategy: mutate local state immediately, kick the server action,
// then on failure roll back + toast. router.refresh() pulls fresh server data
// once a transition lands, which catches anything we drifted on.

type Props = {
  boardId: string;
  boardName: string;
  role: BoardRole;
  columns: Column[];
  cards: Card[];
  boards: Board[];
};

export function StudioShell({ boardId, boardName, role, columns, cards, boards }: Props) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const { toasts, push } = useToasts();

  const [localCards, setLocalCards] = useState<Card[]>(cards);
  const [selectedId, setSelectedId] = useState<string | null>(
    cards.find((c) => c.column_id === columns[1]?.id)?.id ?? cards[0]?.id ?? null,
  );
  const [showNew, setShowNew] = useState(false);
  const [newTaskColumnId, setNewTaskColumnId] = useState<string | null>(null);
  const [chatOpen, setChatOpen] = useState(false);

  const cardsByColumn = useMemo(() => {
    const map = new Map<string, Card[]>();
    for (const c of columns) map.set(c.id, []);
    for (const c of localCards) {
      if (!map.has(c.column_id)) map.set(c.column_id, []);
      map.get(c.column_id)!.push(c);
    }
    for (const list of map.values()) list.sort((a, b) => a.position - b.position);
    return map;
  }, [columns, localCards]);

  const selectedCard = useMemo(
    () => localCards.find((c) => c.id === selectedId) ?? null,
    [localCards, selectedId],
  );

  const canWrite = role === 'admin' || role === 'member';

  // Card move — optimistic, then server.
  const onMove = (cardId: string, columnId: string, position: number) => {
    if (!canWrite) {
      push({ kind: 'warn', text: 'Read-only access — moves disabled' });
      return;
    }
    const before = localCards;
    setLocalCards((prev) =>
      prev.map((c) => (c.id === cardId ? { ...c, column_id: columnId, position } : c)),
    );
    startTransition(async () => {
      const r = await moveCard({ card_id: cardId, column_id: columnId, position });
      if (!r.ok) {
        setLocalCards(before);
        push({ kind: 'error', text: `Move failed · ${r.message}` });
        return;
      }
      push({ kind: 'ok', text: 'Card moved · changes saved' });
      router.refresh();
    });
  };

  const onCreate = async (input: { column_id: string; title: string; description?: string }) => {
    if (!canWrite) {
      push({ kind: 'warn', text: 'Read-only access — create disabled' });
      return;
    }
    const tempId = `temp_${Date.now()}`;
    const targetCol = columns.find((c) => c.id === input.column_id);
    if (!targetCol) return;
    const colCards = (cardsByColumn.get(input.column_id) ?? []);
    const lastPos = colCards.at(-1)?.position ?? 0;
    const optimistic: Card = {
      id: tempId,
      board_id: boardId,
      column_id: input.column_id,
      title: input.title,
      description: input.description ?? null,
      position: lastPos + 1024,
      assignee_id: null,
      due_at: null,
      labels: [],
      created_by: '00000000-0000-0000-0000-000000000000',
      archived_at: null,
      created_at: new Date(),
      updated_at: new Date(),
    };
    setLocalCards((prev) => [...prev, optimistic]);

    startTransition(async () => {
      const r = await createCard({
        board_id: boardId,
        column_id: input.column_id,
        title: input.title,
        description: input.description,
      });
      if (!r.ok) {
        setLocalCards((prev) => prev.filter((c) => c.id !== tempId));
        push({ kind: 'error', text: `Create failed · ${r.message}` });
        return;
      }
      // Replace temp with server card.
      setLocalCards((prev) => prev.map((c) => (c.id === tempId ? r.data : c)));
      setSelectedId(r.data.id);
      push({ kind: 'ok', text: 'Task created' });
      router.refresh();
    });
  };

  const onDelete = (cardId: string) => {
    if (!canWrite) {
      push({ kind: 'warn', text: 'Read-only access — delete disabled' });
      return;
    }
    const before = localCards;
    setLocalCards((prev) => prev.filter((c) => c.id !== cardId));
    if (selectedId === cardId) setSelectedId(null);

    startTransition(async () => {
      const r = await deleteCard({ card_id: cardId });
      if (!r.ok) {
        setLocalCards(before);
        push({ kind: 'error', text: `Delete failed · ${r.message}` });
        return;
      }
      push({ kind: 'ok', text: 'Task deleted' });
      router.refresh();
    });
  };

  const onUpdateTitle = (cardId: string, title: string) => {
    if (!canWrite) return;
    const before = localCards;
    setLocalCards((prev) => prev.map((c) => (c.id === cardId ? { ...c, title } : c)));

    startTransition(async () => {
      const r = await updateCard({ card_id: cardId, title });
      if (!r.ok) {
        setLocalCards(before);
        push({ kind: 'error', text: `Update failed · ${r.message}` });
      }
    });
  };

  const openNew = (columnId?: string) => {
    setNewTaskColumnId(columnId ?? columns[0]?.id ?? null);
    setShowNew(true);
  };

  return (
    <div
      className="relative z-[5] h-screen grid"
      style={{
        gridTemplateRows: '54px 1fr',
        gridTemplateColumns: 'var(--sidebar-w,240px) 1fr 380px',
        gridTemplateAreas: '"topbar topbar topbar" "sidebar main rail"',
      }}
    >
      <TopBar
        boardName={boardName}
        onOpenNew={() => openNew()}
        onOpenChat={() => setChatOpen(true)}
      />
      <Sidebar currentBoardId={boardId} boards={boards} />

      <main
        className="overflow-hidden flex flex-col min-w-0"
        style={{ gridArea: 'main', background: 'rgba(5,6,8,0.4)' }}
      >
        <BoardHeader
          boardName={boardName}
          role={role}
          totalTasks={localCards.length}
          onOpenNew={() => openNew()}
        />
        <ViewTabs total={localCards.length} />
        <Stats cards={localCards} columns={columns} />
        <KanbanBoard
          columns={columns}
          cardsByColumn={cardsByColumn}
          selectedId={selectedId}
          onSelect={setSelectedId}
          onMove={onMove}
          onAddTo={openNew}
          canWrite={canWrite}
        />
      </main>

      <TaskRail
        card={selectedCard}
        columns={columns}
        canWrite={canWrite}
        onUpdateTitle={onUpdateTitle}
        onDelete={onDelete}
        onClose={() => setSelectedId(null)}
      />

      {showNew && (
        <NewTaskDialog
          columns={columns}
          initialColumnId={newTaskColumnId}
          onClose={() => setShowNew(false)}
          onSubmit={async (vals) => {
            await onCreate(vals);
            setShowNew(false);
          }}
        />
      )}

      <Toasts toasts={toasts} />
      <BackToMarketing />
      <ChatWidget
        boardId={boardId}
        selectedCardId={selectedId}
        open={chatOpen}
        onOpenChange={setChatOpen}
      />
    </div>
  );
}

function BoardHeader({
  boardName,
  role,
  totalTasks,
  onOpenNew,
}: {
  boardName: string;
  role: BoardRole;
  totalTasks: number;
  onOpenNew: () => void;
}) {
  return (
    <div className="px-7 pt-5 pb-4 flex flex-col gap-4 border-b border-white/[0.04]">
      <div className="flex items-center gap-2 font-[family-name:var(--font-mono)] text-[11px] tracking-[0.12em] uppercase text-[var(--silver-1)]">
        <span>Studio</span>
        <span className="opacity-40">/</span>
        <span>Halcyon</span>
        <span className="opacity-40">/</span>
        <b className="text-[var(--silver-3)] font-normal">{boardName}</b>
      </div>
      <div className="flex justify-between items-center gap-5">
        <div className="flex items-center gap-3 min-w-0">
          <h1 className="font-[family-name:var(--font-serif)] font-light text-[32px] tracking-[-0.015em] m-0 leading-none truncate text-[var(--paper-1)]">
            {boardName}
          </h1>
          <Pill bronze>
            <span className="w-1.5 h-1.5 rounded-full bg-current" />
            ON TRACK
          </Pill>
          <Pill>
            <span className="w-1.5 h-1.5 rounded-full bg-current" />
            {totalTasks} TASKS · ROLE {role.toUpperCase()}
          </Pill>
        </div>
        <div className="flex items-center gap-2">
          <Members />
          <button
            type="button"
            onClick={() => alert('Invite flow lands when board_members actions wire up.')}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-[12px] font-medium text-[var(--silver-3)] hover:text-[var(--paper-1)] transition-colors"
            style={{
              background: 'rgba(255,255,255,0.03)',
              border: '1px solid rgba(255,255,255,0.06)',
            }}
          >
            <svg width="11" height="11" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M3 7 H11 M7 3 V11" />
            </svg>
            Invite
          </button>
          <button
            type="button"
            onClick={onOpenNew}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-[12px] font-semibold text-[#050608]"
            style={{
              background: 'linear-gradient(180deg, #f4f4f6, #c8ccd3)',
              border: '1px solid rgba(255,255,255,0.4)',
              boxShadow: '0 1px 0 rgba(255,255,255,0.3) inset',
            }}
          >
            <svg width="11" height="11" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.7">
              <path d="M3 7 H11 M7 3 V11" />
            </svg>
            New task
          </button>
        </div>
      </div>
    </div>
  );
}

function Pill({ children, bronze = false }: { children: React.ReactNode; bronze?: boolean }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-[family-name:var(--font-mono)] text-[10px] tracking-[0.16em] uppercase"
      style={
        bronze
          ? {
              color: '#f0c894',
              background: 'rgba(180,130,80,0.08)',
              border: '1px solid rgba(220,170,110,0.3)',
            }
          : {
              color: 'var(--silver-2)',
              background: 'rgba(255,255,255,0.03)',
              border: '1px solid rgba(255,255,255,0.06)',
            }
      }
    >
      {children}
    </span>
  );
}

function Members() {
  const items = ['b1', 'b2', 'b3', 'b4'] as const;
  return (
    <div className="flex items-center gap-1">
      {items.map((b, i) => (
        <span
          key={b}
          className="w-6 h-6 rounded-full"
          style={{
            background:
              b === 'b1'
                ? 'linear-gradient(145deg, #d8c2a8, #5a4630)'
                : b === 'b2'
                ? 'linear-gradient(145deg, #b8b8c0, #1f2530)'
                : b === 'b3'
                ? 'linear-gradient(145deg, #8a8a92, #2a2e36)'
                : 'linear-gradient(145deg, #e0c8a8, #7a4f24)',
            border: '2px solid var(--ink-1)',
            marginLeft: i ? -6 : 0,
          }}
        />
      ))}
      <span
        className="w-6 h-6 rounded-full flex items-center justify-center font-[family-name:var(--font-mono)] text-[9px] text-[var(--silver-1)]"
        style={{
          background: 'rgba(255,255,255,0.04)',
          border: '2px solid var(--ink-1)',
          marginLeft: -6,
        }}
      >
        +9
      </span>
    </div>
  );
}

function ViewTabs({ total }: { total: number }) {
  return (
    <div className="px-7 h-[42px] flex items-center justify-between gap-4 border-b border-white/[0.04]">
      <div className="flex h-full items-end gap-0">
        <Tab active label="Board" count={total} />
        <Tab label="List" />
        <Tab label="Timeline" />
        <Tab label="Calendar" />
        <Tab label="Insights" />
      </div>
      <div className="flex items-center gap-1.5">
        <ChipBtn>Filters</ChipBtn>
        <ChipBtn bronze>Assignee · Drake</ChipBtn>
        <ChipBtn>Group: Status</ChipBtn>
        <ChipBtn>Sort: Position</ChipBtn>
      </div>
    </div>
  );
}

function Tab({ label, count, active }: { label: string; count?: number; active?: boolean }) {
  return (
    <button
      type="button"
      className="vt px-3.5 h-[42px] flex items-center gap-2 text-[13px] -mb-px transition-colors"
      style={{
        color: active ? 'var(--paper-1)' : 'var(--silver-2)',
        borderBottom: active ? '2px solid #e8b27a' : '2px solid transparent',
      }}
    >
      {label}
      {typeof count === 'number' && (
        <span
          className="font-[family-name:var(--font-mono)] text-[10px] text-[var(--silver-1)] px-1.5 py-px rounded"
          style={{ background: 'rgba(255,255,255,0.03)' }}
        >
          {count}
        </span>
      )}
    </button>
  );
}

function ChipBtn({ children, bronze = false }: { children: React.ReactNode; bronze?: boolean }) {
  return (
    <button
      type="button"
      className="chip-btn inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md font-[family-name:var(--font-mono)] text-[10.5px] tracking-[0.08em] uppercase transition-colors"
      style={
        bronze
          ? {
              color: '#f0c894',
              background: 'rgba(180,130,80,0.08)',
              border: '1px solid rgba(220,170,110,0.3)',
            }
          : {
              color: 'var(--silver-2)',
              background: 'rgba(255,255,255,0.025)',
              border: '1px solid rgba(255,255,255,0.05)',
            }
      }
    >
      {children}
    </button>
  );
}

function Stats({ cards, columns }: { cards: Card[]; columns: Column[] }) {
  const total = cards.length || 1;
  // Heuristic: anything in the last column is "done."
  const lastColId = columns.at(-1)?.id;
  const doneCount = cards.filter((c) => c.column_id === lastColId).length;
  const progress = Math.round((doneCount / total) * 100);

  return (
    <div className="grid grid-cols-4 gap-3.5 px-7 py-4 border-b border-white/[0.04]">
      <Stat label="Sprint progress" value={`${progress}`} suffix="%" delta="+14% this week" deltaUp>
        <div
          className="h-1.5 rounded mt-1 overflow-hidden"
          style={{ background: 'rgba(255,255,255,0.04)', boxShadow: 'inset 1px 1px 2px rgba(0,0,0,0.5)' }}
        >
          <div
            className="h-full"
            style={{
              width: `${progress}%`,
              background: 'linear-gradient(90deg, #c8ccd3, #f0c894)',
            }}
          />
        </div>
      </Stat>
      <Stat label="Active tasks" value={String(cards.length)} delta={`${doneCount} done`} />
      <Stat label="Cycle time · median" value="3.2" suffix=" d" delta="−0.8 d vs last sprint" deltaUp />
      <Stat label="Velocity" value="42" delta="pts shipped · 7-day rolling" />
    </div>
  );
}

function Stat({
  label,
  value,
  suffix,
  delta,
  deltaUp,
  children,
}: {
  label: string;
  value: string;
  suffix?: string;
  delta?: string;
  deltaUp?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div
      className="px-4 py-3.5 rounded-2xl flex flex-col gap-1"
      style={{
        background: 'linear-gradient(160deg, rgba(255,255,255,0.04), rgba(255,255,255,0.015))',
        border: '1px solid rgba(255,255,255,0.05)',
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.04), 0 12px 30px -16px rgba(0,0,0,0.7)',
      }}
    >
      <span className="font-[family-name:var(--font-mono)] text-[10px] tracking-[0.16em] uppercase text-[var(--silver-1)]">
        {label}
      </span>
      <span className="font-[family-name:var(--font-serif)] text-[28px] font-light tracking-[-0.02em] leading-none text-[var(--paper-1)]">
        {value}
        {suffix && <span className="text-[18px] text-[var(--silver-2)]">{suffix}</span>}
      </span>
      {delta && (
        <span
          className="font-[family-name:var(--font-mono)] text-[10px]"
          style={{ color: deltaUp ? '#f0c894' : 'var(--silver-2)' }}
        >
          {delta}
        </span>
      )}
      {children}
    </div>
  );
}

function BackToMarketing() {
  return (
    <Link
      href="/"
      className="fixed bottom-5 left-5 z-30 inline-flex items-center gap-2 px-3 py-2 rounded-full font-[family-name:var(--font-mono)] text-[10px] tracking-[0.18em] uppercase text-[var(--silver-2)] hover:text-[var(--paper-1)] transition-colors"
      style={{
        background: 'rgba(10,12,16,0.6)',
        border: '1px solid rgba(255,255,255,0.06)',
        backdropFilter: 'blur(14px)',
      }}
    >
      <svg width="9" height="9" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M11 3 L3 11 M3 5 V11 H9" />
      </svg>
      Marketing
    </Link>
  );
}
