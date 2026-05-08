'use client';

import Link from 'next/link';
import type { Board } from '@/db/schema';

type Props = { currentBoardId: string; boards: Board[] };

export function Sidebar({ currentBoardId, boards }: Props) {
  return (
    <aside
      className="overflow-y-auto px-2 pt-3.5 pb-6 flex flex-col gap-4"
      style={{
        gridArea: 'sidebar',
        borderRight: '1px solid rgba(255,255,255,0.05)',
        background: 'rgba(8,10,14,0.6)',
        backdropFilter: 'blur(14px)',
        WebkitBackdropFilter: 'blur(14px)',
      }}
    >
      <Section>
        <Item icon={<HomeIcon />} active>
          Inbox <Count>12</Count>
        </Item>
        <Item icon={<CheckIcon />}>
          My tasks <Count>{boards.length * 3}</Count>
        </Item>
        <Item icon={<ClockIcon />}>Cadence</Item>
        <Item icon={<CalendarIcon />}>Calendar</Item>
      </Section>

      <Section title="Boards">
        {boards.length === 0 && (
          <span className="px-2.5 text-[12px] text-[var(--silver-1)]">No boards yet.</span>
        )}
        {boards.map((b) => (
          <BoardItem key={b.id} board={b} active={b.id === currentBoardId} />
        ))}
      </Section>

      <Section title="Studio">
        <Item icon={<UsersIcon />}>Operators</Item>
        <Item icon={<SparkIcon />}>Capital</Item>
        <Item icon={<DocIcon />}>Documents</Item>
        <Item icon={<HouseIcon />}>Companies HQ</Item>
      </Section>

      <Section title="Personal">
        <Item icon={<HomeIcon />}>My boards</Item>
        <Item icon={<BookmarkIcon />}>Saved</Item>
        <Item icon={<GearIcon />}>Preferences</Item>
      </Section>
    </aside>
  );
}

function Section({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      {title && (
        <div className="flex justify-between items-center px-3 mt-1.5 font-[family-name:var(--font-mono)] text-[10px] tracking-[0.18em] uppercase text-[var(--silver-1)]">
          {title}
        </div>
      )}
      {children}
    </div>
  );
}

function Item({
  icon,
  active,
  children,
}: {
  icon: React.ReactNode;
  active?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      className="sb-item flex items-center gap-2.5 px-2.5 py-1.5 mx-0.5 rounded-md text-[13px] transition-colors"
      style={{
        background: active ? 'rgba(255,255,255,0.05)' : 'transparent',
        color: active ? 'var(--paper-1)' : 'var(--silver-2)',
        boxShadow: active ? 'inset 0 1px 0 rgba(255,255,255,0.04)' : undefined,
      }}
    >
      <span className="w-3.5 h-3.5 flex-shrink-0" style={{ color: active ? '#f0c894' : 'var(--silver-1)' }}>
        {icon}
      </span>
      {children}
    </button>
  );
}

function BoardItem({ board, active }: { board: Board; active: boolean }) {
  return (
    <Link
      href={`/app/boards/${board.id}`}
      className="sb-item flex items-center gap-2.5 px-2.5 py-1.5 mx-0.5 rounded-md text-[13px] transition-colors"
      style={{
        background: active ? 'rgba(255,255,255,0.05)' : 'transparent',
        color: active ? 'var(--paper-1)' : 'var(--silver-2)',
        boxShadow: active ? 'inset 0 1px 0 rgba(255,255,255,0.04)' : undefined,
      }}
    >
      <span
        className="w-2 h-2 rounded-md flex-shrink-0"
        style={{
          background: active ? '#e8b27a' : '#5a606b',
          boxShadow: active ? '0 0 6px rgba(232,178,122,0.7)' : undefined,
        }}
      />
      <span className="truncate">{board.name}</span>
    </Link>
  );
}

function Count({ children }: { children: React.ReactNode }) {
  return (
    <span
      className="ml-auto font-[family-name:var(--font-mono)] text-[10px] text-[var(--silver-1)] px-1.5 py-px rounded"
      style={{ background: 'rgba(255,255,255,0.03)' }}
    >
      {children}
    </span>
  );
}

const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.5 };
function HomeIcon() {
  return (
    <svg viewBox="0 0 14 14" {...stroke}>
      <path d="M2 4 L7 1.5 L12 4 L12 10 L7 12.5 L2 10 Z" />
      <path d="M2 4 L7 6.5 L12 4 M7 6.5 V12.5" />
    </svg>
  );
}
function CheckIcon() {
  return (
    <svg viewBox="0 0 14 14" {...stroke}>
      <path d="M3 7 L6 10 L11 4" />
    </svg>
  );
}
function ClockIcon() {
  return (
    <svg viewBox="0 0 14 14" {...stroke}>
      <circle cx="7" cy="7" r="5.5" />
      <path d="M7 4 V7 L9 8.5" />
    </svg>
  );
}
function CalendarIcon() {
  return (
    <svg viewBox="0 0 14 14" {...stroke}>
      <rect x="2" y="3" width="10" height="9" rx="1.5" />
      <path d="M2 6 H12 M5 1.5 V4 M9 1.5 V4" />
    </svg>
  );
}
function UsersIcon() {
  return (
    <svg viewBox="0 0 14 14" {...stroke}>
      <circle cx="7" cy="4" r="2.2" />
      <path d="M2.5 12 a4.5 4.5 0 0 1 9 0" />
    </svg>
  );
}
function SparkIcon() {
  return (
    <svg viewBox="0 0 14 14" {...stroke}>
      <path d="M2.5 7 L4 10 L6.5 6 L8.5 9 L11.5 4" />
    </svg>
  );
}
function DocIcon() {
  return (
    <svg viewBox="0 0 14 14" {...stroke}>
      <rect x="2.5" y="2.5" width="9" height="9" rx="1.2" />
      <path d="M5 5h4 M5 7h4 M5 9h2.5" />
    </svg>
  );
}
function HouseIcon() {
  return (
    <svg viewBox="0 0 14 14" {...stroke}>
      <path d="M3 5 L7 1.5 L11 5 V11 H3 Z M6 11 V7.5 H8 V11" />
    </svg>
  );
}
function BookmarkIcon() {
  return (
    <svg viewBox="0 0 14 14" {...stroke}>
      <path d="M3.5 2 H10.5 V12 L7 9 L3.5 12 Z" />
    </svg>
  );
}
function GearIcon() {
  return (
    <svg viewBox="0 0 14 14" {...stroke}>
      <circle cx="7" cy="7" r="2.5" />
      <path d="M7 1.5v1 M7 11.5v1 M1.5 7h1 M11.5 7h1" />
    </svg>
  );
}
