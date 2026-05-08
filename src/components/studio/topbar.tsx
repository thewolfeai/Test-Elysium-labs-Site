'use client';

import Link from 'next/link';

type Props = {
  boardName: string;
  onOpenNew: () => void;
  onOpenChat: () => void;
};

export function TopBar({ boardName, onOpenChat }: Props) {
  return (
    <header
      className="flex items-center gap-3.5 px-4 relative z-10"
      style={{
        gridArea: 'topbar',
        background: 'rgba(10,12,16,0.65)',
        borderBottom: '1px solid rgba(255,255,255,0.05)',
        backdropFilter: 'blur(18px) saturate(140%)',
        WebkitBackdropFilter: 'blur(18px) saturate(140%)',
        boxShadow: '0 1px 0 rgba(255,255,255,0.04) inset',
      }}
    >
      <Link
        href="/"
        className="flex items-center gap-2.5 font-[family-name:var(--font-serif)] text-[15px] tracking-tight text-[var(--paper-1)] pr-3.5 h-full content-center"
        style={{ borderRight: '1px solid rgba(255,255,255,0.05)' }}
      >
        <span
          className="inline-block w-[18px] h-[18px] relative rounded-full"
          style={{
            background: 'radial-gradient(circle at 30% 30%, var(--silver-3), var(--ink-3) 70%)',
            boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.15), 0 0 12px rgba(220,170,110,0.35)',
          }}
        >
          <span
            className="absolute inset-[5px] rounded-full"
            style={{
              background: 'radial-gradient(circle at 30% 30%, #f5d4a0, #7a4f24 70%)',
              boxShadow: '0 0 6px rgba(220,170,110,0.6)',
            }}
          />
        </span>
        Elysium Labs
      </Link>

      <div
        className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[13px] text-[var(--silver-3)]"
        style={{
          background: 'rgba(255,255,255,0.03)',
          border: '1px solid rgba(255,255,255,0.05)',
        }}
      >
        <span
          className="w-[18px] h-[18px] rounded-md"
          style={{
            background: 'linear-gradient(145deg, #f5d4a0, #7a4f24)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.3)',
          }}
        />
        <span className="truncate max-w-[200px]">Studio · {boardName}</span>
        <svg width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M3 5 L6 8 L9 5" />
        </svg>
      </div>

      <div
        className="flex-1 max-w-[520px] mx-auto flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-[13px] text-[var(--silver-2)]"
        style={{
          background: 'rgba(0,0,0,0.4)',
          border: '1px solid rgba(255,255,255,0.05)',
          boxShadow: 'inset 2px 2px 5px rgba(0,0,0,0.5), inset -1px -1px 3px rgba(255,255,255,0.03)',
        }}
      >
        <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-[var(--silver-1)]">
          <circle cx="6" cy="6" r="4" />
          <path d="M9.5 9.5 L12 12" />
        </svg>
        <input
          placeholder="Search tasks, ventures, people…"
          className="flex-1 bg-transparent border-0 outline-none text-[13px] text-[var(--paper-1)]"
        />
        <kbd
          className="font-[family-name:var(--font-mono)] text-[10px] px-1.5 py-0.5 rounded"
          style={{
            color: 'var(--silver-1)',
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.05)',
          }}
        >
          ⌘K
        </kbd>
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onOpenChat}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-[12px] font-semibold text-[#0a0c0f]"
          style={{
            background: 'linear-gradient(180deg, #f5d4a0, #c08a4d)',
            border: '1px solid rgba(255,220,180,0.4)',
            boxShadow: '0 1px 0 rgba(255,255,255,0.4) inset, 0 8px 20px -8px rgba(180,130,80,0.5)',
          }}
        >
          <svg width="11" height="11" viewBox="0 0 14 14" fill="currentColor">
            <path d="M7 1 L8.4 5.6 L13 7 L8.4 8.4 L7 13 L5.6 8.4 L1 7 L5.6 5.6 Z" />
          </svg>
          Ask Studio
        </button>
        <IconBtn label="Activity">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M2 7h2l1.5-4 3 8L10 7h2" />
          </svg>
        </IconBtn>
        <IconBtn label="Notifications" badge>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M3.5 6 a3.5 3.5 0 0 1 7 0 V9 l1 1.5 H2.5 L3.5 9 Z" />
            <path d="M5.5 11 a1.5 1.5 0 0 0 3 0" />
          </svg>
        </IconBtn>
        <IconBtn label="Settings">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.3">
            <circle cx="7" cy="7" r="2" />
            <path d="M7 1.5v1.8 M7 10.7v1.8 M1.5 7h1.8 M10.7 7h1.8 M3 3l1.3 1.3 M9.7 9.7L11 11 M3 11l1.3-1.3 M9.7 4.3L11 3" />
          </svg>
        </IconBtn>
        <div
          className="flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full text-[12px] text-[var(--silver-3)]"
          style={{
            background: 'rgba(255,255,255,0.02)',
            border: '1px solid rgba(255,255,255,0.05)',
          }}
        >
          <span
            className="w-6 h-6 rounded-full"
            style={{
              background: 'linear-gradient(145deg, #c8ccd3, #3a4150)',
              border: '1px solid rgba(255,255,255,0.1)',
            }}
          />
          Drake
        </div>
      </div>
    </header>
  );
}

function IconBtn({
  children,
  label,
  badge,
}: {
  children: React.ReactNode;
  label: string;
  badge?: boolean;
}) {
  return (
    <button
      type="button"
      title={label}
      className="iconbtn relative w-8 h-8 rounded-lg flex items-center justify-center text-[var(--silver-2)] hover:text-[var(--paper-1)] transition-colors hover:bg-white/[0.04] border border-transparent hover:border-white/[0.06]"
    >
      {children}
      {badge && (
        <span
          className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full"
          style={{ background: '#e8b27a', boxShadow: '0 0 6px #e8b27a' }}
        />
      )}
    </button>
  );
}
