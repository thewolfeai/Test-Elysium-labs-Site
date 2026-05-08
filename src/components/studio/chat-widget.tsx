'use client';

import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport } from 'ai';
import { useEffect, useRef, useState } from 'react';

type Props = {
  boardId?: string;
  selectedCardId?: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

// Glassmorphic chat modal + floating bronze launcher. Open state is owned by
// the parent (StudioShell) so the topbar "Ask Studio" button and the bottom-
// right launcher both control the same modal.
//
// Streams from /api/chat. Server pulls live board state into the system prompt
// so the assistant can answer about current cards/columns/activity.

export function ChatWidget({ boardId, selectedCardId, open, onOpenChange }: Props) {
  const [input, setInput] = useState('');
  const messagesRef = useRef<HTMLDivElement | null>(null);

  // Re-mount the hook when context changes so the next request carries fresh
  // boardId/cardId. Cheap because conversation isn't persisted server-side.
  const { messages, sendMessage, status, stop, error } = useChat({
    transport: new DefaultChatTransport({
      api: '/api/chat',
      body: () => ({ context: { boardId, cardId: selectedCardId ?? undefined } }),
    }),
  });

  useEffect(() => {
    if (!open) return;
    const el = messagesRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages, open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) onOpenChange(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onOpenChange]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;
    setInput('');
    sendMessage({ text });
  };

  return (
    <>
      {/* Floating launcher */}
      {!open && (
        <button
          type="button"
          onClick={() => onOpenChange(true)}
          className="fixed bottom-5 right-5 z-[1500] inline-flex items-center gap-2.5 px-4 py-3 rounded-full text-[13px] font-semibold text-[#0a0c0f] hover:-translate-y-0.5 transition-transform"
          style={{
            background: 'linear-gradient(180deg, #f5d4a0, #c08a4d)',
            border: '1px solid rgba(255,220,180,0.5)',
            boxShadow:
              '0 1px 0 rgba(255,255,255,0.4) inset, 0 14px 36px -10px rgba(180,130,80,0.55)',
          }}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor">
            <path d="M7 1 L8.4 5.6 L13 7 L8.4 8.4 L7 13 L5.6 8.4 L1 7 L5.6 5.6 Z" />
          </svg>
          Ask Studio
        </button>
      )}

      {open && (
        <div
          className="fixed bottom-5 right-5 z-[1500] w-[min(420px,calc(100vw-40px))] h-[min(620px,calc(100vh-100px))] rounded-3xl flex flex-col overflow-hidden"
          style={{
            background: 'rgba(20,24,31,0.78)',
            border: '1px solid rgba(255,255,255,0.10)',
            backdropFilter: 'blur(28px) saturate(140%)',
            WebkitBackdropFilter: 'blur(28px) saturate(140%)',
            boxShadow:
              '0 1px 0 rgba(255,255,255,0.08) inset, 0 50px 100px -30px rgba(0,0,0,0.7), 0 30px 60px -30px rgba(180,130,80,0.25)',
          }}
        >
          <div
            className="flex items-center justify-between px-5 py-3.5"
            style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}
          >
            <div className="flex items-center gap-2.5">
              <span
                className="w-7 h-7 rounded-full flex items-center justify-center text-[#0a0c0f]"
                style={{
                  background: 'linear-gradient(180deg, #f5d4a0, #c08a4d)',
                  boxShadow: '0 1px 0 rgba(255,255,255,0.4) inset, 0 0 14px rgba(220,170,110,0.45)',
                }}
              >
                <svg width="12" height="12" viewBox="0 0 14 14" fill="currentColor">
                  <path d="M7 1 L8.4 5.6 L13 7 L8.4 8.4 L7 13 L5.6 8.4 L1 7 L5.6 5.6 Z" />
                </svg>
              </span>
              <div>
                <div className="font-[family-name:var(--font-serif)] text-[15px] text-[var(--paper-1)] leading-none">
                  Studio Assistant
                </div>
                <div className="font-[family-name:var(--font-mono)] text-[10px] tracking-[0.16em] uppercase text-[var(--silver-1)] mt-1">
                  {boardId ? 'context · current board' : 'general studio mode'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="w-7 h-7 rounded-md flex items-center justify-center text-[var(--silver-2)] hover:text-[var(--paper-1)] hover:bg-white/[0.06]"
            >
              <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M3 3 L11 11 M11 3 L3 11" />
              </svg>
            </button>
          </div>

          <div ref={messagesRef} className="flex-1 overflow-y-auto px-5 py-5 flex flex-col gap-3.5">
            {messages.length === 0 && (
              <div className="text-[13px] text-[var(--silver-2)] leading-relaxed">
                <p>
                  Ask anything about <em>this board</em> — what&apos;s blocking us, what&apos;s the
                  next priority, summarize today&apos;s activity. The assistant has live access to
                  cards, columns, and recent changes.
                </p>
                <div className="mt-4 flex flex-col gap-2">
                  {[
                    'What should I focus on this afternoon?',
                    'Summarize the In-progress work in 3 bullets',
                    'Anything blocking us right now?',
                  ].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => sendMessage({ text: s })}
                      className="text-left px-3 py-2 rounded-lg text-[12.5px] text-[var(--silver-3)] hover:text-[var(--paper-1)] hover:border-[rgba(220,170,110,0.3)] transition-colors"
                      style={{
                        background: 'rgba(255,255,255,0.025)',
                        border: '1px solid rgba(255,255,255,0.06)',
                      }}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((m) => (
              <ChatBubble key={m.id} message={m} />
            ))}
            {error && (
              <div className="text-[12px] text-[#e8a27a] px-3 py-2 rounded-lg" style={{ background: 'rgba(168,100,100,0.08)', border: '1px solid rgba(168,100,100,0.3)' }}>
                {error.message || 'Something went wrong. Try again?'}
              </div>
            )}
          </div>

          <form
            onSubmit={submit}
            className="px-3.5 pb-3.5 pt-2.5"
            style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}
          >
            <div
              className="flex items-end gap-2 p-2 rounded-2xl"
              style={{
                background: 'linear-gradient(145deg, rgba(8,10,14,0.9), rgba(15,18,24,0.9))',
                border: '1px solid rgba(255,255,255,0.06)',
                boxShadow: 'inset 3px 3px 8px rgba(0,0,0,0.6)',
              }}
            >
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    submit(e as unknown as React.FormEvent);
                  }
                }}
                rows={2}
                placeholder={status === 'streaming' ? 'Generating…' : 'Ask the studio…'}
                disabled={status === 'streaming'}
                className="flex-1 bg-transparent border-0 outline-none resize-none px-2 py-1.5 text-[13.5px] text-[var(--paper-1)] placeholder:text-[var(--silver-1)]"
              />
              {status === 'streaming' ? (
                <button
                  type="button"
                  onClick={() => stop()}
                  className="px-3 py-2 rounded-lg text-[12px] text-[var(--silver-2)] hover:text-[var(--paper-1)]"
                  style={{
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(255,255,255,0.08)',
                  }}
                >
                  Stop
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!input.trim()}
                  className="px-3.5 py-2 rounded-lg text-[12px] font-semibold text-[#0a0c0f] disabled:opacity-50"
                  style={{
                    background: 'linear-gradient(180deg, #f5d4a0, #c08a4d)',
                    border: '1px solid rgba(255,220,180,0.5)',
                    boxShadow:
                      '0 1px 0 rgba(255,255,255,0.4) inset, 0 8px 20px -8px rgba(180,130,80,0.5)',
                  }}
                >
                  Send
                </button>
              )}
            </div>
          </form>
        </div>
      )}
    </>
  );
}

type AnyMessage = { id: string; role: string; parts?: Array<{ type: string; text?: string }> };

function ChatBubble({ message }: { message: AnyMessage }) {
  const isUser = message.role === 'user';
  const text = (message.parts ?? [])
    .filter((p) => p.type === 'text')
    .map((p) => p.text ?? '')
    .join('');

  return (
    <div className={'flex ' + (isUser ? 'justify-end' : 'justify-start')}>
      <div
        className="max-w-[88%] px-3.5 py-2.5 rounded-2xl text-[13.5px] leading-relaxed whitespace-pre-wrap"
        style={
          isUser
            ? {
                background: 'linear-gradient(180deg, rgba(245,212,160,0.18), rgba(192,138,77,0.12))',
                border: '1px solid rgba(220,170,110,0.3)',
                color: 'var(--paper-1)',
                borderBottomRightRadius: '6px',
              }
            : {
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.06)',
                color: 'var(--silver-3)',
                borderBottomLeftRadius: '6px',
              }
        }
      >
        {text || <span className="text-[var(--silver-1)]">…</span>}
      </div>
    </div>
  );
}
