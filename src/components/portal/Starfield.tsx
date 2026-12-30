import React, { useEffect, useRef } from 'react';

/** Slow gold/orange starfield. Stops when off-screen and for reduced-motion users. */
const Starfield: React.FC<{ density?: number; className?: string }> = ({ density = 90, className = '' }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const stars = Array.from({ length: density }, (_, i) => ({
      x: Math.random(), y: Math.random(), r: Math.random() * 1.4 + 0.4, s: Math.random() * 0.00018 + 0.00004,
      c: i % 3 === 0 ? '#F25E00' : '#D4A017', p: Math.random() * 6.28,
    }));
    let frame = 0;
    let visible = true;
    const draw = (t: number) => {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        if (!still) s.y = (s.y + s.s) % 1;
        ctx.globalAlpha = 0.45 + 0.45 * Math.sin(t / 900 + s.p);
        ctx.fillStyle = s.c;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, 6.29);
        ctx.fill();
      }
      frame = !still && visible ? requestAnimationFrame(draw) : 0;
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !frame) frame = requestAnimationFrame(draw);
    });
    io.observe(canvas);
    return () => { io.disconnect(); cancelAnimationFrame(frame); };
  }, [density]);
  return <canvas ref={ref} aria-hidden className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} />;
};

export default Starfield;
