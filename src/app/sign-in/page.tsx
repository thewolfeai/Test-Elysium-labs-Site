import Link from 'next/link';
import { SpaceBackground } from '@/components/space-background';
import { SignInForm } from './sign-in-form';

// In DEV_BYPASS_AUTH=1 the form just navigates to /app — no Clerk call.
// The Clerk-real path is wired to fall in here later (replace SignInForm).

export const metadata = { title: 'Enter Studio' };

export default function SignInPage() {
  return (
    <div className="relative min-h-screen overflow-hidden">
      <SpaceBackground showDome showBelt showShootingStars particleDensity="high" />

      <Link
        href="/"
        className="absolute top-6 left-6 z-30 inline-flex items-center gap-2 px-4 py-2 rounded-full font-[family-name:var(--font-mono)] text-[11px] tracking-[0.18em] uppercase text-[var(--silver-2)] hover:text-[var(--paper-1)] transition-colors"
        style={{
          background: 'rgba(10,12,16,0.55)',
          border: '1px solid rgba(255,255,255,0.06)',
          backdropFilter: 'blur(14px)',
        }}
      >
        <svg width="10" height="10" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M11 3 L3 11 M3 5 V11 H9" />
        </svg>
        Return
      </Link>

      <main className="relative z-10 grid min-h-screen md:grid-cols-[1.05fr_1fr]">
        <section className="flex flex-col justify-between p-12 md:p-16 border-r border-white/[0.05]">
          <div className="flex items-center gap-3 font-[family-name:var(--font-serif)] text-[18px] tracking-tight text-[var(--paper-1)]">
            <span className="brand-mark inline-block w-[22px] h-[22px] relative rounded-full"
              style={{
                background: 'radial-gradient(circle at 30% 30%, var(--silver-3), var(--ink-3) 70%)',
                boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.15), 0 0 14px rgba(220,170,110,0.35)',
              }}
            >
              <span className="absolute inset-[6px] rounded-full"
                style={{
                  background: 'radial-gradient(circle at 30% 30%, #f5d4a0, #7a4f24 70%)',
                  boxShadow: '0 0 8px rgba(220,170,110,0.6)',
                }}
              />
            </span>
            Elysium Labs
          </div>

          <div className="max-w-[520px] flex flex-col gap-7 my-12">
            <div className="font-[family-name:var(--font-mono)] text-[11px] tracking-[0.22em] uppercase text-[var(--silver-1)] flex items-center gap-3">
              <span className="w-6 h-px bg-gradient-to-r from-transparent to-[oklch(55%_0.05_60)]" />
              Studio OS · Restricted Access
            </div>
            <h1 className="font-[family-name:var(--font-serif)] font-light text-[clamp(44px,5.4vw,76px)] leading-[0.96] tracking-[-0.025em] text-balance">
              Welcome back to the <em className="text-[var(--silver-3)] italic">quiet machinery</em>.
            </h1>
            <p className="text-[17px] leading-relaxed text-[var(--silver-2)] max-w-[48ch] text-pretty">
              Studio OS is the operating system for our portfolio. Every venture, every cadence,
              every decision — on one instrument, used daily.
            </p>

            <blockquote
              className="mt-6 p-6 rounded-2xl backdrop-blur-md max-w-[480px]"
              style={{
                background: 'rgba(14,17,22,0.4)',
                border: '1px solid rgba(255,255,255,0.05)',
              }}
            >
              <p className="font-[family-name:var(--font-serif)] italic font-light text-[18px] leading-snug text-[var(--paper-1)] m-0">
                &ldquo;It is the most opinionated tool I have ever been forced to love. We use it every day. It is the studio.&rdquo;
              </p>
              <div className="mt-3 font-[family-name:var(--font-mono)] text-[10px] tracking-[0.18em] uppercase text-[var(--silver-1)]">
                — Iris Chen · Partner, Infra &amp; Eng
              </div>
            </blockquote>
          </div>

          <div className="flex justify-between items-center font-[family-name:var(--font-mono)] text-[11px] tracking-[0.18em] uppercase text-[var(--silver-1)]">
            <div className="flex items-center gap-2">
              <span className="live-dot" />
              SOC2 Type II · MFA Enforced
            </div>
            <div>v0.5.0</div>
          </div>
        </section>

        <section className="flex items-center justify-center p-8 md:p-16">
          <SignInForm />
        </section>
      </main>
    </div>
  );
}
