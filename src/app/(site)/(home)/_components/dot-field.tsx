'use client';

import { useEffect, useRef } from 'react';

const GAP = 22;

/**
 * A quiet field of dots behind the hero and the map: clear behind the text, denser toward the
 * sides. A few dots are "gyms" (a little larger, in the accent). Dots near the pointer grow and
 * take the accent colour; every few seconds a soft ring spreads from one of the gyms. With reduced
 * motion there are no rings and nothing eases.
 */
export function DotField({ children, className }: { children: React.ReactNode; className?: string }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!host || !canvas || !ctx) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // colours from the theme, so the field follows the accent and dark mode
    let ink = [18, 20, 26];
    let accent = [30, 91, 184];
    const readColours = () => {
      const css = getComputedStyle(document.documentElement);
      ink = hexToRgb(css.getPropertyValue('--foreground').trim()) ?? ink;
      accent = hexToRgb(css.getPropertyValue('--brand-600').trim()) ?? accent;
    };

    type Dot = { x: number; y: number; base: number; s: number; pin: boolean };
    let w = 0;
    let h = 0;
    let dots: Dot[] = [];
    let pins: Dot[] = [];
    let ripples: { x: number; y: number; t0: number }[] = [];
    const mouse = { x: -9999, y: -9999 };

    const build = () => {
      readColours();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = host.clientWidth;
      h = host.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      let seed = 11;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      dots = [];
      const cols = Math.ceil(w / GAP) + 1;
      const rows = Math.ceil(h / GAP) + 1;
      const ox = (w - (cols - 1) * GAP) / 2;
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const x = ox + i * GAP;
          const y = 14 + j * GAP;
          const side = Math.min(1, Math.abs(x - w / 2) / (w * 0.5));
          const fx = Math.max(0, (side - 0.2) / 0.8);
          const fy = y < 620 ? 1 : Math.max(0, 1 - (y - 620) / 700);
          dots.push({ x, y, base: Math.pow(fx, 1.1) * fy, s: 0, pin: false });
        }
      }
      for (const d of dots) if (d.base > 0.4 && rnd() < 0.045) d.pin = true;
      pins = dots.filter((d) => d.pin);
    };

    let raf = 0;
    // only animate while the field is on screen (phones scroll past it quickly; saves battery)
    let visible = true;
    const draw = (ms: number) => {
      if (!visible) {
        raf = 0;
        return;
      }
      const now = ms / 1000;
      ctx.clearRect(0, 0, w, h);
      ripples = ripples.filter((r) => now - r.t0 < 2.4);
      for (const d of dots) {
        const dist = Math.hypot(d.x - mouse.x, d.y - mouse.y);
        let target = dist < 140 ? Math.pow(1 - dist / 140, 1.4) : 0;
        for (const r of ripples) {
          const age = now - r.t0;
          const k = Math.abs(Math.hypot(d.x - r.x, d.y - r.y) - age * 150);
          if (k < 16) target = Math.max(target, (1 - k / 16) * 0.5 * (1 - age / 2.4));
        }
        d.s += (target - d.s) * (reduce ? 1 : 0.14);
        const alpha = Math.min(1, d.base * (d.pin ? 0.5 : 0.2) + d.s * (0.3 + 0.55 * d.base));
        if (alpha < 0.012) continue;
        const mix = Math.max(d.s, d.pin ? 0.75 : 0);
        const c = ink.map((v, i) => Math.round(v + (accent[i]! - v) * mix));
        ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, 1.15 + d.s * 2.2 + (d.pin ? 0.55 : 0), 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    };

    const onMove = (e: PointerEvent) => {
      const b = host.getBoundingClientRect();
      mouse.x = e.clientX - b.left;
      mouse.y = e.clientY - b.top;
    };
    const onLeave = () => {
      mouse.x = -9999;
      mouse.y = -9999;
    };
    host.addEventListener('pointermove', onMove);
    host.addEventListener('pointerleave', onLeave);
    const ro = new ResizeObserver(build);
    ro.observe(host);
    // re-read colours when the accent or dark mode changes
    const mo = new MutationObserver(readColours);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-accent'] });
    build();
    const timer = reduce
      ? 0
      : window.setInterval(() => {
          if (!pins.length || document.hidden) return;
          const p = pins[Math.floor(Math.random() * pins.length)]!;
          ripples.push({ x: p.x, y: p.y, t0: performance.now() / 1000 });
        }, 2600);
    raf = requestAnimationFrame(draw);
    const io = new IntersectionObserver(([e]) => {
      visible = !!e?.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(draw);
    });
    io.observe(host);

    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      window.clearInterval(timer);
      ro.disconnect();
      mo.disconnect();
      host.removeEventListener('pointermove', onMove);
      host.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return (
    <div ref={hostRef} className={`relative isolate overflow-hidden ${className ?? ''}`}>
      <canvas ref={canvasRef} aria-hidden className="pointer-events-none absolute inset-0 -z-10 size-full" />
      {children}
    </div>
  );
}

function hexToRgb(v: string): number[] | null {
  const m = /^#([0-9a-f]{6})$/i.exec(v);
  if (!m) return null;
  const n = parseInt(m[1]!, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
