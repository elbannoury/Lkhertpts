import React, { useEffect, useRef } from 'react';
import { useTheme } from '@/components/theme-provider';

const NIGHT = ['#F25E00', '#FF8A3D', '#D4A017', '#FFE3A3', '#FAF7F2'];
// light backgrounds need deeper tones and normal blending
const DAY = ['#F25E00', '#C24A00', '#D4A017', '#9C7410', '#5a2c08'];
const TAU = Math.PI * 2;
const ARMS = 4;
const TWIST = 7.5;

/** Soft spiral arms, painted once and then only rotated each frame. */
const paintArms = (size: number, inner: number, day: boolean) => { // inner is a share of the disc radius
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  const half = size / 2;
  if (!day) g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 1100; i++) {
    const k = Math.random();
    const r = inner + Math.pow(k, 1.4) * (0.98 - inner);
    const a = ((i % ARMS) / ARMS) * TAU + r * TWIST + (Math.random() - 0.5) * 0.7;
    const x = half + Math.cos(a) * r * half, y = half + Math.sin(a) * r * half;
    const rad = size * (0.008 + Math.random() * 0.028);
    const grad = g.createRadialGradient(x, y, 0, x, y, rad);
    const hue = k < 0.3 ? (day ? '242,130,20' : '255,190,110') : k < 0.65 ? '242,94,0' : '212,160,23';
    grad.addColorStop(0, `rgba(${hue},${0.13 * (1 - k * 0.7)})`);
    grad.addColorStop(1, `rgba(${hue},0)`);
    g.fillStyle = grad;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  return c;
};

interface Props {
  /** radius of the dark centre that swallows everything, as a share of the half-size */
  inner?: number;
  speed?: number;
  /** artwork thumbnails that get pulled into the galaxy */
  prey?: string[];
  className?: string;
  /** vertical squash of the disc: 1 is face-on, smaller is more tilted */
  tilt?: number;
  /** sideways lean of the disc, radians */
  roll?: number;
  /** outer radius in units; 1 unit = half the canvas width divided by `bleed` */
  outer?: number;
  bleed?: number;
  /** second canvas, stacked above the portal, that receives the near half of the disc */
  frontRef?: React.RefObject<HTMLCanvasElement>;
}

/** A spiral galaxy falling into its centre. Pauses off-screen; static for reduced motion. */
const Vortex: React.FC<Props> = ({ inner = 0.6, speed = 1, prey = [], className = '', tilt = 1, roll = 0, outer = 1, bleed = 1, frontRef }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const day = useTheme().theme === 'light';
  const preyKey = prey.join('|');

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const small = window.innerWidth < 640;
    const front = frontRef?.current;
    const fctx = front?.getContext('2d') || null;
    const arms = paintArms(small ? 600 : 900, inner / outer, day);
    const palette = day ? DAY : NIGHT;
    const span = outer - inner;

    const spawn = (r = inner + span * (0.65 + Math.random() * 0.35)) => ({
      r, a: (Math.floor(Math.random() * ARMS) / ARMS) * TAU + (r / outer) * TWIST + (Math.random() - 0.5) * 0.9,
      w: Math.random() * 1.7 + 0.5, c: palette[Math.floor(Math.random() * palette.length)], v: 0.6 + Math.random() * 0.8,
      lift: tilt < 1 ? (Math.random() - 0.5) * 0.07 : 0, // disc thickness
    });
    const dust = Array.from({ length: small ? 380 : 900 }, () => spawn(inner + Math.random() * span));
    const meals = (preyKey ? preyKey.split('|') : []).map((src, i, all) => {
      const img = new Image();
      img.src = src;
      return { img, r: inner + ((i + 0.5) / all.length) * span, a: (i / all.length) * TAU };
    });

    const cr = Math.cos(roll), sr = Math.sin(roll);
    let frame = 0, last = 0, turn = 0, visible = true;
    const draw = (t: number) => {
      const dt = still ? 0 : Math.min(0.05, (t - (last || t)) / 1000) * speed;
      last = t;
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
      for (const el of [canvas, front]) if (el && (el.width !== w || el.height !== h)) { el.width = w; el.height = h; }
      const cx = w / 2, cy = h / 2, R = Math.min(cx / bleed, cy);
      ctx.clearRect(0, 0, w, h);
      fctx?.clearRect(0, 0, w, h);

      // the soft arms: far half behind the portal, near half in front of it
      turn -= dt * 0.35;
      const discs: [CanvasRenderingContext2D, number, number][] = fctx ? [[ctx, -1, 1], [fctx, 0, 0.75]] : [[ctx, -1, 1]];
      for (const [g, from, alpha] of discs) {
        g.save();
        g.translate(cx, cy);
        g.rotate(roll);
        g.scale(1, tilt);
        if (fctx) { g.beginPath(); g.rect(-R * outer, from * R * outer, R * outer * 2, R * outer); g.clip(); }
        g.rotate(turn);
        g.globalAlpha = alpha;
        g.drawImage(arms, -R * outer, -R * outer, R * outer * 2, R * outer * 2);
        g.restore();
        g.globalCompositeOperation = day ? 'source-over' : 'lighter';
        g.lineCap = 'round';
      }

      for (let i = 0; i < dust.length; i++) {
        const p = dust[i];
        // closer to the centre: spins and falls faster
        const pull = Math.pow(inner / p.r, 2.2);
        const spin = (0.25 + 1.5 * pull) * p.v;
        p.a -= spin * dt;
        p.r -= (0.025 + 0.12 * pull) * p.v * dt;
        if (p.r <= inner * 0.97) { dust[i] = spawn(); continue; }
        const tail = 0.05 + 0.3 * pull;
        const depth = Math.sin(p.a + tail / 2); // -1 far, +1 near
        const near = tilt < 1 ? 1 + depth * 0.45 : 1;
        const g = fctx && depth > 0 ? fctx : ctx;
        const lift = p.lift * R;
        g.globalAlpha = Math.max(0, Math.min(1, (outer - p.r) * 5, (p.r - inner * 0.97) * 14)) * Math.min(1, 0.4 + near * 0.6) * (g === fctx ? 0.72 : 1);
        g.strokeStyle = p.c;
        g.lineWidth = p.w * dpr * near;
        g.beginPath();
        g.ellipse(cx - sr * lift, cy + cr * lift, p.r * R, p.r * R * tilt, roll, p.a, p.a + tail);
        g.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
      if (fctx) fctx.globalCompositeOperation = 'source-over';

      for (const m of meals) {
        const pull = Math.pow(inner / m.r, 2);
        m.a -= (0.18 + 0.7 * pull) * dt;
        m.r -= (0.018 + 0.04 * pull) * dt;
        if (m.r <= inner * 0.98) m.r = outer - 0.03;
        if (!m.img.complete || !m.img.naturalWidth) continue;
        const close = Math.max(0, Math.min(1, (m.r - inner) / span));
        const depth = Math.sin(m.a);
        const g = fctx && depth > 0 ? fctx : ctx;
        const s = R * (0.04 + 0.09 * close) * (tilt < 1 ? 1 + depth * 0.45 : 1);
        const x = Math.cos(m.a) * m.r * R, y = depth * m.r * R * tilt;
        g.save();
        g.globalAlpha = Math.max(0, Math.min(1, close * 2.5, (outer - m.r) * 10));
        g.translate(cx + x * cr - y * sr, cy + x * sr + y * cr);
        g.rotate(tilt < 1 ? roll + Math.cos(m.a) * 0.35 : m.a * 2);
        g.scale(tilt < 1 ? 0.55 + 0.45 * Math.abs(Math.sin(m.a * 1.5)) : 1, 1); // flips as it orbits
        g.drawImage(m.img, -s / 2, -s * 0.65, s, s * 1.3);
        g.strokeStyle = '#D4A017';
        g.lineWidth = 2 * dpr;
        g.strokeRect(-s / 2, -s * 0.65, s, s * 1.3);
        g.restore();
      }
      ctx.globalAlpha = 1;
      if (fctx) fctx.globalAlpha = 1;
      frame = !still && visible ? requestAnimationFrame(draw) : 0;
      if (!frame) last = 0;
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !frame) frame = requestAnimationFrame(draw);
    });
    io.observe(canvas);
    return () => { io.disconnect(); cancelAnimationFrame(frame); };
  }, [inner, speed, preyKey, tilt, roll, outer, bleed, frontRef, day]);

  return <canvas ref={ref} aria-hidden className={`pointer-events-none ${className}`} />;
};

export default Vortex;
