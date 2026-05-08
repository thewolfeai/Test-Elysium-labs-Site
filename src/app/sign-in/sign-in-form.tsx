'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

// Auth-bypass form: we no-op the credentials, navigate to /app, and let
// requireOrgContext() resolve to the seed user. When DEV_BYPASS_AUTH flips
// off, replace this with Clerk's <SignIn /> component or a real submit handler.

type Tab = 'signin' | 'signup';

export function SignInForm() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('signin');
  const [submitting, setSubmitting] = useState(false);

  const goStudio = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    router.push('/app');
  };

  return (
    <div
      className="w-full max-w-[460px] rounded-3xl p-9 relative overflow-hidden"
      style={{
        background: 'rgba(20,24,31,0.55)',
        border: '1px solid rgba(255,255,255,0.10)',
        backdropFilter: 'blur(28px) saturate(140%)',
        WebkitBackdropFilter: 'blur(28px) saturate(140%)',
        boxShadow:
          '0 1px 0 rgba(255,255,255,0.08) inset, 0 -1px 0 rgba(0,0,0,0.5) inset, 0 50px 100px -30px rgba(0,0,0,0.7), 0 30px 60px -30px rgba(180,130,80,0.25)',
      }}
    >
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at 50% -20%, rgba(232,178,122,0.10), transparent 60%)',
        }}
      />
      <div className="relative">
        <div className="flex justify-between items-center mb-2">
          <span className="font-[family-name:var(--font-mono)] text-[10px] tracking-[0.18em] uppercase text-[var(--silver-1)]">/ AUTHENTICATE</span>
          <span className="font-[family-name:var(--font-mono)] text-[10px] tracking-[0.18em] uppercase text-[var(--silver-1)]">step 01 / 02</span>
        </div>

        <div
          className="flex p-1 rounded-full mb-7 mt-4"
          style={{
            background: 'rgba(0,0,0,0.35)',
            border: '1px solid rgba(255,255,255,0.05)',
            boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.5)',
          }}
        >
          {(['signin', 'signup'] as const).map((t) => {
            const active = tab === t;
            return (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className="flex-1 py-2.5 text-[13px] font-medium rounded-full transition-all"
                style={
                  active
                    ? {
                        background:
                          'linear-gradient(180deg, rgba(255,255,255,0.10), rgba(255,255,255,0.04))',
                        color: 'var(--paper-1)',
                        border: '1px solid rgba(255,255,255,0.10)',
                        boxShadow:
                          '0 1px 0 rgba(255,255,255,0.10) inset, 0 6px 16px -6px rgba(0,0,0,0.6)',
                      }
                    : { color: 'var(--silver-2)', border: '1px solid transparent' }
                }
              >
                {t === 'signin' ? 'Sign in' : 'Request access'}
              </button>
            );
          })}
        </div>

        {tab === 'signin' ? (
          <form onSubmit={goStudio}>
            <h2 className="font-[family-name:var(--font-serif)] font-light text-[30px] tracking-[-0.015em] mb-2 text-[var(--paper-1)]">Enter the studio.</h2>
            <p className="text-[14px] text-[var(--silver-2)] mb-7">
              Auth is bypassed in this build — your click takes you straight to /app.
            </p>

            <Field label="Work email" type="email" placeholder="drake@elysium.studio" />
            <Field label="Password" type="password" placeholder="••••••••••" />

            <div className="flex justify-between items-center text-[12px] text-[var(--silver-2)] my-4">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <span
                  className="w-[14px] h-[14px] rounded"
                  style={{
                    background: 'linear-gradient(145deg, #0a0d12, #11151c)',
                    boxShadow: 'inset 2px 2px 4px rgba(0,0,0,0.6), inset -1px -1px 3px rgba(255,255,255,0.04)',
                  }}
                />
                Stay signed in
              </label>
              <a href="#" className="text-[var(--silver-3)] hover:text-[#f0c894] transition-colors">Forgot password?</a>
            </div>

            <BronzeButton submitting={submitting}>Continue to Studio OS</BronzeButton>

            <Divider />

            <div className="grid grid-cols-2 gap-2.5">
              <SsoButton onClick={(e) => goStudio(e)} icon={<GoogleIcon />} label="Google" />
              <SsoButton onClick={(e) => goStudio(e)} icon={<GitHubIcon />} label="GitHub" />
            </div>

            <div className="text-center mt-6 text-[13px] text-[var(--silver-2)]">
              New operator?{' '}
              <button
                type="button"
                onClick={() => setTab('signup')}
                className="text-[#f0c894] font-medium"
              >
                Request studio access →
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={goStudio}>
            <h2 className="font-[family-name:var(--font-serif)] font-light text-[30px] tracking-[-0.015em] mb-2 text-[var(--paper-1)]">Request access.</h2>
            <p className="text-[14px] text-[var(--silver-2)] mb-7">
              Studio OS is for portfolio operators and partners. Approval typically within 48 hours.
            </p>

            <Field label="Full name" type="text" placeholder="Drake Wolfe" />
            <Field label="Work email" type="email" placeholder="drake@elysium.studio" />
            <Field label="Company / Venture" type="text" placeholder="Halcyon Health" />
            <Field label="Password" type="password" placeholder="At least 12 characters" />

            <BronzeButton submitting={submitting}>Submit request</BronzeButton>

            <p className="text-center mt-5 text-[11px] text-[var(--silver-1)] leading-relaxed max-w-[36ch] mx-auto">
              By continuing you agree to our{' '}
              <a href="#" className="underline underline-offset-2 text-[var(--silver-2)]">Terms</a> and{' '}
              <a href="#" className="underline underline-offset-2 text-[var(--silver-2)]">Privacy Policy</a>.
              Access is provisioned manually by a Studio Partner.
            </p>

            <div className="text-center mt-6 text-[13px] text-[var(--silver-2)]">
              Already inside?{' '}
              <button
                type="button"
                onClick={() => setTab('signin')}
                className="text-[#f0c894] font-medium"
              >
                Sign in →
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

function Field({
  label,
  type,
  placeholder,
}: {
  label: string;
  type: string;
  placeholder: string;
}) {
  return (
    <div className="flex flex-col gap-2 mb-4">
      <label className="font-[family-name:var(--font-mono)] text-[10px] tracking-[0.18em] uppercase text-[var(--silver-1)]">
        {label}
      </label>
      <input
        type={type}
        placeholder={placeholder}
        className="w-full px-4 py-3.5 rounded-xl text-[15px] outline-none transition-all"
        style={{
          background: 'linear-gradient(145deg, rgba(8,10,14,0.9), rgba(15,18,24,0.9))',
          border: '1px solid rgba(255,255,255,0.06)',
          color: 'var(--paper-1)',
          boxShadow:
            'inset 3px 3px 8px rgba(0,0,0,0.6), inset -2px -2px 6px rgba(255,255,255,0.02)',
        }}
      />
    </div>
  );
}

function BronzeButton({
  children,
  submitting,
}: {
  children: React.ReactNode;
  submitting: boolean;
}) {
  return (
    <button
      type="submit"
      disabled={submitting}
      className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-xl text-[14px] font-semibold transition-transform hover:-translate-y-px disabled:opacity-70 disabled:translate-y-0"
      style={{
        color: '#0a0c0f',
        background: 'linear-gradient(180deg, #f5d4a0, #c08a4d)',
        border: '1px solid rgba(255,220,180,0.5)',
        boxShadow:
          '0 1px 0 rgba(255,255,255,0.4) inset, 0 14px 36px -10px rgba(180,130,80,0.55)',
      }}
    >
      <span>{submitting ? 'Routing…' : children}</span>
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M3 11 L11 3 M5 3 H11 V9" />
      </svg>
    </button>
  );
}

function Divider() {
  return (
    <div className="flex items-center gap-3 my-6 font-[family-name:var(--font-mono)] text-[10px] tracking-[0.2em] uppercase text-[var(--silver-1)]">
      <span className="flex-1 h-px bg-white/[0.06]" />
      or continue with
      <span className="flex-1 h-px bg-white/[0.06]" />
    </div>
  );
}

function SsoButton({
  onClick,
  icon,
  label,
}: {
  onClick: (e: React.FormEvent) => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={(e) => onClick(e as unknown as React.FormEvent)}
      className="flex items-center justify-center gap-2.5 px-3 py-2.5 rounded-xl text-[13px] text-[var(--silver-3)] hover:border-[rgba(220,200,170,0.3)] transition-colors"
      style={{
        background:
          'linear-gradient(145deg, rgba(255,255,255,0.04), rgba(255,255,255,0.015))',
        border: '1px solid rgba(255,255,255,0.06)',
      }}
    >
      {icon}
      {label}
    </button>
  );
}

function GoogleIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
      <path d="M21.35 11.1H12v2.96h5.35c-.23 1.5-1.7 4.4-5.35 4.4-3.22 0-5.85-2.66-5.85-5.96s2.63-5.96 5.85-5.96c1.84 0 3.07.78 3.77 1.46l2.57-2.48C16.95 3.99 14.7 3 12 3 6.96 3 2.85 7.1 2.85 12s4.11 9 9.15 9c5.28 0 8.78-3.71 8.78-8.93 0-.6-.06-1.05-.13-1.97z" />
    </svg>
  );
}
function GitHubIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 .3a12 12 0 0 0-3.79 23.4c.6.11.82-.26.82-.58v-2.04c-3.34.73-4.04-1.61-4.04-1.61-.55-1.39-1.34-1.76-1.34-1.76-1.09-.74.08-.73.08-.73 1.21.09 1.84 1.24 1.84 1.24 1.07 1.83 2.81 1.3 3.5 1 .11-.78.42-1.31.76-1.61-2.66-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.13-.31-.54-1.53.12-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.65.25 2.87.12 3.18.77.84 1.23 1.91 1.23 3.22 0 4.61-2.81 5.62-5.49 5.92.43.37.81 1.1.81 2.22v3.29c0 .32.22.7.83.58A12 12 0 0 0 12 .3z" />
    </svg>
  );
}
