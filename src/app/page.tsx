import Link from 'next/link';
import { SpaceBackground } from '@/components/space-background';

// Long-scroll marketing landing. The hero is the showpiece — bronze dome,
// horizon, particles, asteroid belt — everything the design committed to.
// Sections below the hero are intentionally restrained so the site reads as
// "studio, not lookbook." Real content lands when CMS comes online.

export default function Home() {
  return (
    <>
      <SpaceBackground showDome showBelt showShootingStars particleDensity="high" />

      {/* Top nav */}
      <header className="fixed inset-x-0 top-0 z-30 flex items-center justify-between px-8 py-5 backdrop-blur-md bg-[rgba(10,12,16,0.45)] border-b border-white/[0.05]">
        <Link href="/" className="flex items-center gap-3 font-[family-name:var(--font-serif)] text-[18px] tracking-tight text-[var(--paper-1)]">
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
        </Link>
        <nav className="hidden md:flex items-center gap-7 text-[13px] text-[var(--silver-2)]">
          <a href="#manifesto" className="hover:text-[var(--paper-1)] transition-colors">Manifesto</a>
          <a href="#ventures" className="hover:text-[var(--paper-1)] transition-colors">Ventures</a>
          <a href="#thesis" className="hover:text-[var(--paper-1)] transition-colors">Thesis</a>
          <a href="#team" className="hover:text-[var(--paper-1)] transition-colors">Team</a>
        </nav>
        <Link
          href="/sign-in"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-[12px] font-medium tracking-wide text-[#0a0c0f]"
          style={{
            background: 'linear-gradient(180deg,#f5d4a0,#c08a4d)',
            border: '1px solid rgba(255,220,180,0.5)',
            boxShadow: '0 1px 0 rgba(255,255,255,0.4) inset, 0 12px 30px -10px rgba(180,130,80,0.5)',
          }}
        >
          Enter Studio
          <svg width="11" height="11" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.7">
            <path d="M3 11 L11 3 M5 3 H11 V9" />
          </svg>
        </Link>
      </header>

      {/* HERO */}
      <section className="relative z-10 min-h-screen flex flex-col justify-center items-center px-6 pt-32 pb-40 text-center">
        <div className="font-[family-name:var(--font-mono)] text-[11px] tracking-[0.22em] uppercase text-[var(--silver-1)] flex items-center gap-3 mb-8">
          <span className="live-dot" /> SF · NYC · Lisbon · 2026
        </div>
        <h1 className="font-[family-name:var(--font-serif)] font-light text-[clamp(54px,8vw,128px)] leading-[0.95] tracking-[-0.025em] text-balance max-w-[18ch] mx-auto">
          The studio for the <em className="text-[var(--silver-3)] font-light italic">quiet machinery</em> of what comes next.
        </h1>
        <p className="mt-8 max-w-[58ch] text-[17px] leading-relaxed text-[var(--silver-2)] text-pretty">
          Elysium Labs originates, capitalizes, and operates AI-native ventures from zero. We are the co-founder you will not have to fire.
        </p>
        <div className="mt-12 flex flex-wrap items-center gap-4 justify-center">
          <Link
            href="/sign-in"
            className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-xl text-[14px] font-semibold text-[#0a0c0f]"
            style={{
              background: 'linear-gradient(180deg,#f5d4a0,#c08a4d)',
              border: '1px solid rgba(255,220,180,0.5)',
              boxShadow: '0 1px 0 rgba(255,255,255,0.4) inset, 0 14px 36px -10px rgba(180,130,80,0.55)',
            }}
          >
            Enter Studio OS
            <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.7">
              <path d="M3 11 L11 3 M5 3 H11 V9" />
            </svg>
          </Link>
          <a
            href="#manifesto"
            className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-xl text-[14px] font-medium text-[var(--silver-3)] hover:text-[var(--paper-1)] transition-colors"
            style={{
              background: 'rgba(255,255,255,0.03)',
              border: '1px solid rgba(255,255,255,0.08)',
              backdropFilter: 'blur(14px)',
            }}
          >
            Read the manifesto
          </a>
        </div>
      </section>

      {/* MANIFESTO */}
      <section id="manifesto" className="relative z-10 px-6 pb-32 pt-12">
        <div className="max-w-6xl mx-auto grid gap-16 md:grid-cols-[1fr_1.4fr]">
          <div className="font-[family-name:var(--font-mono)] text-[11px] tracking-[0.22em] uppercase text-[var(--silver-1)]">
            <span className="live-dot inline-block mr-3 align-middle" /> Manifesto · 01
          </div>
          <div>
            <h2 className="font-[family-name:var(--font-serif)] font-light text-[clamp(34px,4.6vw,58px)] leading-[1.05] tracking-[-0.015em] text-balance">
              We don&apos;t write checks. We <em className="text-[var(--silver-3)] italic">co-found</em>.
            </h2>
            <p className="mt-8 text-[16px] leading-relaxed text-[var(--silver-2)] max-w-[60ch]">
              An AI venture studio is the missing primitive between a fund and an accelerator. We originate
              the company, anchor the capital, and operate it day-one — until it can stand alone.
            </p>
            <p className="mt-5 text-[16px] leading-relaxed text-[var(--silver-2)] max-w-[60ch]">
              Our edge is not the deck. It is the daily instrument we use to run the studio — the same
              one we are letting you peek at, by clicking that bronze button.
            </p>
          </div>
        </div>
      </section>

      {/* VENTURES (placeholder) */}
      <section id="ventures" className="relative z-10 px-6 pb-32">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-end justify-between mb-10">
            <h2 className="font-[family-name:var(--font-serif)] font-light text-[clamp(28px,3.6vw,46px)] tracking-[-0.015em]">Active ventures</h2>
            <span className="font-[family-name:var(--font-mono)] text-[11px] tracking-[0.16em] uppercase text-[var(--silver-1)]">02 · Portfolio</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {VENTURES.map((v) => (
              <article
                key={v.name}
                className="rounded-2xl p-6 backdrop-blur-md"
                style={{
                  background: 'linear-gradient(160deg, rgba(255,255,255,0.04), rgba(255,255,255,0.015))',
                  border: '1px solid rgba(255,255,255,0.06)',
                  boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.04), 0 16px 40px -20px rgba(0,0,0,0.7)',
                }}
              >
                <div
                  className="h-32 rounded-xl mb-5"
                  style={{
                    background:
                      'linear-gradient(135deg, rgba(255,255,255,0.06), rgba(255,255,255,0.01)), repeating-linear-gradient(45deg, rgba(255,255,255,0.02) 0 12px, transparent 12px 24px)',
                    border: '1px solid rgba(255,255,255,0.04)',
                  }}
                />
                <div className="font-[family-name:var(--font-mono)] text-[10px] tracking-[0.18em] uppercase text-[var(--silver-1)] mb-2">
                  {v.sector}
                </div>
                <h3 className="font-[family-name:var(--font-serif)] text-[22px] font-light tracking-[-0.01em] text-[var(--paper-1)]">{v.name}</h3>
                <p className="mt-2 text-[13.5px] text-[var(--silver-2)] leading-relaxed">{v.line}</p>
                <div className="mt-5 flex justify-between font-[family-name:var(--font-mono)] text-[10px] tracking-[0.14em] uppercase text-[var(--silver-1)]">
                  <span>{v.stage}</span>
                  <span>{v.year}</span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* THESIS */}
      <section id="thesis" className="relative z-10 px-6 pb-32">
        <div className="max-w-5xl mx-auto">
          <div className="font-[family-name:var(--font-mono)] text-[11px] tracking-[0.22em] uppercase text-[var(--silver-1)] mb-6">03 · Thesis</div>
          <div className="grid gap-10 md:grid-cols-3">
            {[
              { t: 'Originate', p: 'We start companies the market hasn\'t asked for yet — opinionated, unfashionable, defensible.' },
              { t: 'Capitalize', p: 'We anchor the round at conviction, not consensus. Studio economics, partner-only check size.' },
              { t: 'Operate', p: 'We run inside the company until it can run without us. Not advisory. Operating.' },
            ].map((b, i) => (
              <div key={b.t}>
                <div className="font-[family-name:var(--font-mono)] text-[10px] tracking-[0.2em] uppercase text-[#f0c894] mb-3">
                  {String(i + 1).padStart(2, '0')}
                </div>
                <h3 className="font-[family-name:var(--font-serif)] text-[28px] font-light tracking-[-0.01em] mb-3">{b.t}</h3>
                <p className="text-[14.5px] leading-relaxed text-[var(--silver-2)]">{b.p}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FOOTER — bronze crescendo */}
      <footer
        id="team"
        className="relative z-10 mt-20 px-6 pt-24 pb-16 text-center overflow-hidden"
        style={{
          background:
            'radial-gradient(ellipse at 50% 0%, rgba(232,178,122,0.18), transparent 55%), linear-gradient(180deg, transparent, rgba(180,130,80,0.06))',
        }}
      >
        <h2 className="font-[family-name:var(--font-serif)] italic font-light text-[clamp(64px,12vw,180px)] leading-[0.9] tracking-[-0.04em] text-[var(--paper-1)] opacity-90">
          Elysium
        </h2>
        <div className="mt-8 font-[family-name:var(--font-mono)] text-[11px] tracking-[0.22em] uppercase text-[var(--silver-1)]">
          MMXXVI · The studio for the quiet machinery
        </div>
        <div className="mt-12 flex justify-center gap-10 text-[13px] text-[var(--silver-2)]">
          <Link href="/sign-in" className="hover:text-[#f0c894] transition-colors">Studio OS</Link>
          <a href="mailto:hello@elysiumlabs.com" className="hover:text-[#f0c894] transition-colors">Contact</a>
          <a href="#" className="hover:text-[#f0c894] transition-colors">Press</a>
        </div>
      </footer>
    </>
  );
}

const VENTURES = [
  { name: 'Halcyon', sector: 'Healthcare · ambient', line: 'Ambient transcription for clinicians. Pilots at 3 health systems.', stage: 'Seed · Active', year: '2025' },
  { name: 'Ferrum', sector: 'Industrial · vision', line: 'Computer vision for heavy manufacturing line defect detection.', stage: 'Pre-seed', year: '2025' },
  { name: 'Margin', sector: 'Fintech · CFO tooling', line: 'Autonomous spend controls for series B → D operators.', stage: 'Seed · Active', year: '2025' },
  { name: 'Drift', sector: 'Logistics · routing', line: 'Real-time fleet routing under cost-of-fuel uncertainty.', stage: 'Incubating', year: '2026' },
  { name: 'Aether', sector: 'Climate · grid', line: 'Distributed energy resource orchestration for utilities.', stage: 'Seed', year: '2025' },
  { name: 'Quorum', sector: 'Civic · governance', line: 'AI-assisted policy modeling for municipal governments.', stage: 'Stealth', year: '2026' },
];
