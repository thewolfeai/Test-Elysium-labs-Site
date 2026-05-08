'use client';

import { useEffect, useRef } from 'react';

type Variant = 'hero' | 'muted';

type Props = {
  variant?: Variant;
  showDome?: boolean;
  showBelt?: boolean;
  showShootingStars?: boolean;
  particleDensity?: 'high' | 'low';
};

function clearChildren(node: HTMLElement | null) {
  if (!node) return;
  while (node.firstChild) node.removeChild(node.firstChild);
}

// Drives every pixel of the ambient backdrop: noise field, particle network,
// shooting stars, asteroid belt, bronze dome, horizon line. Three pages share
// it; tune via props instead of forking the component.
export function SpaceBackground({
  variant = 'hero',
  showDome = true,
  showBelt = true,
  showShootingStars = true,
  particleDensity = 'high',
}: Props) {
  const particlesRef = useRef<HTMLCanvasElement | null>(null);
  const shootingRef = useRef<HTMLDivElement | null>(null);
  const beltRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const canvas = particlesRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const divisor = particleDensity === 'low' ? 28000 : 16000;
    const cap = particleDensity === 'low' ? 60 : 120;

    type P = { x: number; y: number; vx: number; vy: number; r: number; a: number; tone: 'b' | 's' };
    let w = 0, h = 0;
    let particles: P[] = [];
    const mouse = { x: -9999, y: -9999 };

    const seed = () => {
      const count = Math.min(cap, Math.floor((window.innerWidth * window.innerHeight) / divisor));
      particles = [];
      for (let i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.18 * dpr,
          vy: (Math.random() - 0.5) * 0.18 * dpr,
          r: (Math.random() * 1.4 + 0.3) * dpr,
          a: Math.random() * 0.5 + 0.2,
          tone: Math.random() < 0.18 ? 'b' : 's',
        });
      }
    };

    const resize = () => {
      w = canvas.width = Math.floor(window.innerWidth * dpr);
      h = canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = window.innerWidth + 'px';
      canvas.style.height = window.innerHeight + 'px';
      seed();
    };

    const onMove = (e: MouseEvent) => {
      mouse.x = e.clientX * dpr;
      mouse.y = e.clientY * dpr;
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', onMove, { passive: true });

    let raf = 0;
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < -10) p.x = w + 10;
        if (p.x > w + 10) p.x = -10;
        if (p.y < -10) p.y = h + 10;
        if (p.y > h + 10) p.y = -10;
        const dxm = mouse.x - p.x;
        const dym = mouse.y - p.y;
        const d2 = dxm * dxm + dym * dym;
        const reach = 160 * dpr;
        if (d2 < reach * reach) {
          const f = (1 - Math.sqrt(d2) / reach) * 0.8;
          p.x += dxm * 0.0014 * f;
          p.y += dym * 0.0014 * f;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        if (p.tone === 'b') {
          ctx.fillStyle = `rgba(220,170,110,${p.a * 0.9})`;
          ctx.shadowColor = 'rgba(220,170,110,0.6)';
          ctx.shadowBlur = 8 * dpr;
        } else {
          ctx.fillStyle = `rgba(220,225,235,${p.a * 0.6})`;
          ctx.shadowColor = 'rgba(220,225,235,0.3)';
          ctx.shadowBlur = 6 * dpr;
        }
        ctx.fill();
        ctx.shadowBlur = 0;
      }
      if (particleDensity === 'high') {
        for (let i = 0; i < particles.length; i++) {
          for (let j = i + 1; j < particles.length; j++) {
            const a = particles[i];
            const b = particles[j];
            const dx = a.x - b.x;
            const dy = a.y - b.y;
            const dd = dx * dx + dy * dy;
            const lim = 110 * dpr;
            if (dd < lim * lim) {
              const o = (1 - Math.sqrt(dd) / lim) * 0.18;
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.strokeStyle = `rgba(200,200,210,${o})`;
              ctx.lineWidth = 0.5 * dpr;
              ctx.stroke();
            }
          }
        }
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMove);
    };
  }, [particleDensity]);

  useEffect(() => {
    if (!showShootingStars) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const root = shootingRef.current;
    if (!root) return;

    let alive = true;
    let timeout: ReturnType<typeof setTimeout> | null = null;

    const spawn = () => {
      if (!alive || !root) return;
      const fromLeft = Math.random() < 0.5;
      const star = document.createElement('div');
      star.className = 'shoot';
      const sy = Math.random() * window.innerHeight * 0.6;
      const dist = window.innerWidth * (0.6 + Math.random() * 0.5);
      const drop = 200 + Math.random() * 240;
      const dur = 900 + Math.random() * 700;
      const sx = fromLeft ? -260 : window.innerWidth + 60;
      const ex = fromLeft ? sx + dist : sx - dist;
      const ey = sy + drop;
      star.style.left = sx + 'px';
      star.style.top = sy + 'px';
      const ang = (Math.atan2(ey - sy, ex - sx) * 180) / Math.PI;
      star.style.transform = `rotate(${fromLeft ? ang : ang + 180}deg)`;
      root.appendChild(star);
      const t0 = performance.now();
      const step = (now: number) => {
        const k = Math.min(1, (now - t0) / dur);
        const e = 1 - Math.pow(1 - k, 2);
        star.style.left = sx + (ex - sx) * e + 'px';
        star.style.top = sy + (ey - sy) * e + 'px';
        star.style.opacity = String(k < 0.1 ? k * 10 : k > 0.85 ? (1 - k) / 0.15 : 1);
        if (k < 1) requestAnimationFrame(step);
        else star.remove();
      };
      requestAnimationFrame(step);
    };

    const loop = () => {
      spawn();
      timeout = setTimeout(loop, 3000 + Math.random() * 5000);
    };
    timeout = setTimeout(loop, 1500);

    return () => {
      alive = false;
      if (timeout) clearTimeout(timeout);
      clearChildren(root);
    };
  }, [showShootingStars]);

  useEffect(() => {
    if (!showBelt) return;
    const root = beltRef.current;
    if (!root) return;
    const cx = 700, cy = 700;
    const radii = [660, 700, 680];
    const counts = [100, 80, 60];
    const frag = document.createDocumentFragment();
    for (let r = 0; r < radii.length; r++) {
      for (let i = 0; i < counts[r]; i++) {
        const ang = (i / counts[r]) * Math.PI * 2 + Math.random() * 0.05;
        const rr = radii[r] + (Math.random() - 0.5) * 30;
        const x = cx + Math.cos(ang) * rr;
        const y = cy + Math.sin(ang) * rr;
        const rock = document.createElement('span');
        rock.className = 'belt-rock';
        const s = 1 + Math.random() * 2.6;
        rock.style.width = s + 'px';
        rock.style.height = s + 'px';
        rock.style.left = (x / 1400) * 100 + '%';
        rock.style.top = (y / 1400) * 100 + '%';
        rock.style.opacity = (0.4 + Math.random() * 0.55).toFixed(2);
        if (Math.random() < 0.06) {
          rock.style.background = '#e8b27a';
          rock.style.boxShadow = '0 0 6px #e8b27a';
        }
        frag.appendChild(rock);
      }
    }
    root.appendChild(frag);
    return () => clearChildren(root);
  }, [showBelt]);

  return (
    <>
      <div className={'field' + (variant === 'muted' ? ' muted' : '')} aria-hidden />
      <canvas ref={particlesRef} className="particles" aria-hidden />
      <div ref={shootingRef} className="shooting" aria-hidden />
      {showBelt && <div ref={beltRef} className="belt" aria-hidden />}
      {showDome && (
        <>
          <div className="dome" aria-hidden>
            <div className="dome-aura" />
            <div className="dome-shape" />
          </div>
          <div className="horizon" aria-hidden />
        </>
      )}
    </>
  );
}
