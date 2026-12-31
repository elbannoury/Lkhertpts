import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The living sky behind every store page: stars with depth, warp streaks on scroll, distant craft. */
const Sky: React.FC = () => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const still = calm();
    const count = window.innerWidth < 700 ? 90 : 200;
    const stars = Array.from({ length: count }, (_, i) => ({ x: Math.random(), y: Math.random(), z: Math.random() * 0.9 + 0.1, c: i % 4 === 0 ? '#F25E00' : i % 4 === 1 ? '#D4A017' : '' }));
    let frame = 0, last = window.scrollY, speed = 0, craft = { x: -0.2, y: 0.25 };
    const draw = (t: number) => {
      // hidden behind the wormhole: skip the work
      if (document.documentElement.hasAttribute('data-in-worm')) { last = window.scrollY; speed = 0; if (!still) frame = requestAnimationFrame(draw); return; }
      const w = window.innerWidth, h = window.innerHeight;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      const dark = document.documentElement.classList.contains('dark');
      const y = window.scrollY;
      speed += (y - last - speed) * 0.12;
      last = y;
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        const py = ((((s.y * h - y * s.z * 0.25 - (still ? 0 : t * 0.004 * s.z)) % h) + h) % h);
        const streak = Math.max(-90, Math.min(90, speed * s.z * 2.2));
        ctx.strokeStyle = ctx.fillStyle = s.c || (dark ? '#FAF7F2' : '#8a6a1a');
        ctx.globalAlpha = (dark ? 0.75 : 0.45) * s.z;
        if (Math.abs(streak) > 3) {
          ctx.lineWidth = s.z * 1.6;
          ctx.beginPath(); ctx.moveTo(s.x * w, py); ctx.lineTo(s.x * w, py + streak); ctx.stroke();
        } else {
          ctx.beginPath(); ctx.arc(s.x * w, py, s.z * 1.7, 0, 6.29); ctx.fill();
        }
      }
      if (!still) {
        // a lone craft crossing now and then
        craft.x += 0.0009;
        if (craft.x > 2.6) craft = { x: -0.2, y: 0.1 + Math.random() * 0.6 };
        const cx = craft.x * w, cy = craft.y * h + Math.sin(t / 700) * 14;
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = '#D4A017';
        ctx.beginPath(); ctx.ellipse(cx, cy, 16, 4.5, -0.12, 0, 6.29); ctx.fill();
        ctx.beginPath(); ctx.ellipse(cx, cy - 4, 6, 4, -0.12, Math.PI, 0); ctx.fill();
        const tail = ctx.createLinearGradient(cx - 120, cy, cx - 16, cy);
        tail.addColorStop(0, 'rgba(242,94,0,0)'); tail.addColorStop(1, 'rgba(242,94,0,.8)');
        ctx.fillStyle = tail; ctx.fillRect(cx - 120, cy, 104, 1.5);
      }
      if (!still) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <>
      <div className="al-nebula" aria-hidden />
      <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 -z-10 h-full w-full" />
    </>
  );
};

/** Energy orb that trails the mouse, and a ripple wherever a finger lands. The real cursor stays. */
const Touch: React.FC = () => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const orb = ref.current;
    if (!orb || calm()) return;
    let x = -100, y = -100, ox = -100, oy = -100, frame = 0;
    const loop = () => {
      ox += (x - ox) * 0.18; oy += (y - oy) * 0.18;
      orb.style.transform = `translate(${ox}px, ${oy}px)`;
      frame = Math.abs(x - ox) + Math.abs(y - oy) > 0.5 ? requestAnimationFrame(loop) : 0;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      x = e.clientX; y = e.clientY;
      orb.dataset.hot = (e.target as Element).closest?.('a,button,[role=button]') ? '1' : '';
      orb.style.opacity = '1';
      if (!frame) frame = requestAnimationFrame(loop);
    };
    const down = (e: PointerEvent) => {
      const ring = document.createElement('span');
      ring.className = 'al-ripple';
      ring.style.left = `${e.clientX}px`;
      ring.style.top = `${e.clientY}px`;
      ring.addEventListener('animationend', () => ring.remove());
      document.body.appendChild(ring);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerdown', down);
    return () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerdown', down); cancelAnimationFrame(frame); };
  }, []);
  return <div ref={ref} className="al-orb" aria-hidden><i /></div>;
};

/** Headings "materialise" from a signal the first time they are seen. */
const useSignalHeadings = (path: string) => {
  useEffect(() => {
    if (calm() || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      (e.target as HTMLElement).dataset.signal = 'in';
      io.unobserve(e.target);
    }), { threshold: 0.4 });
    const scan = () => document.querySelectorAll<HTMLElement>('main h1:not([data-signal]), main h2:not([data-signal])').forEach((h) => { h.dataset.signal = 'wait'; io.observe(h); });
    scan();
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => { io.disconnect(); mo.disconnect(); };
  }, [path]);
};

/** A gate opens between pages. */
const Jump: React.FC = () => {
  const { pathname } = useLocation();
  const [key, setKey] = useState(0);
  const prev = useRef(pathname);
  useEffect(() => {
    if (prev.current === pathname) return;
    prev.current = pathname;
    if (!calm()) setKey((k) => k + 1);
  }, [pathname]);
  if (!key) return null;
  return <div key={key} className="al-jump" aria-hidden onAnimationEnd={(e) => e.target === e.currentTarget && setKey(0)}><i /><i /><i /></div>;
};

const AlienLayer: React.FC = () => {
  useSignalHeadings(useLocation().pathname);
  return (
    <>
      <Sky />
      <Touch />
      <Jump />
    </>
  );
};

export default AlienLayer;
