import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatMAD } from '@/data/catalog';
import { useI18n } from '@/contexts/I18nContext';
import { minPrice, sizeLabels } from '@/components/portal/product';

const GAP = 900; // depth between two paintings
const FOCAL = 900;
const RINGS = 9;
const SCREENS_PER_ART = 0.42; // scroll distance from one painting to the next

/**
 * Scrolling flies the visitor down a wormhole, past real paintings.
 * The one in front always shows its name, price, sizes and a way to buy.
 *
 * Kept light on purpose: the rings are plain strokes on one canvas, the paintings only
 * change transform and opacity, and nothing is drawn while the visitor is not moving.
 */
const Wormhole: React.FC<{ products: any[] }> = ({ products }) => {
  const { lang } = useI18n();
  const en = lang === 'en';
  const list = products.filter((p) => p.images?.[0]).slice(0, 6);
  const track = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const items = useRef<(HTMLAnchorElement | null)[]>([]);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const el = track.current;
    const cv = canvas.current;
    const ctx = cv?.getContext('2d');
    if (!el || !cv || !ctx || !list.length) return;
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0, camera = -1, target = 0, last = 0, w = 0, h = 0;

    const measure = () => {
      w = cv.clientWidth; h = cv.clientHeight;
      cv.width = w; cv.height = h; // one pixel per CSS pixel is enough for soft rings
      camera = -1;
      aim();
    };

    const draw = () => {
      const cx = w / 2, cy = h / 2, span = RINGS * 300;
      const base = Math.max(w, h) * 0.34;
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < RINGS; i++) {
        const d = ((((i * 300 - camera * 1.2) % span) + span) % span) - 150; // depth ahead of the visitor
        const s = FOCAL / (FOCAL + d);
        const alpha = Math.max(0, Math.min(1, (span - 150 - d) / 900)) * Math.min(1, (d + 150) / 300);
        const turn = i * 0.5 + camera / 700;
        ctx.strokeStyle = i % 3 === 0 ? '#D4A017' : '#F25E00';
        ctx.setLineDash(i % 3 === 0 ? [] : [base * s * 0.35, base * s * 0.12]);
        ctx.beginPath();
        ctx.arc(cx, cy, base * s, turn, turn + 6.283);
        ctx.globalAlpha = alpha * 0.14; ctx.lineWidth = 14 * s; ctx.stroke(); // soft glow
        ctx.globalAlpha = alpha * 0.7; ctx.lineWidth = 2.5 * s; ctx.stroke();
      }
    };

    const place = () => {
      const reach = w > 700 ? w * 0.3 : w * 0.42;
      items.current.forEach((node, i) => {
        if (!node) return;
        const d = i * GAP - camera; // 0 = right in front
        const s = d >= 0 ? FOCAL / (FOCAL + d) : 1 + -d / 500;
        const alpha = d < 0 ? 1 + d / 380 : 1 - d / (GAP * 2.6);
        if (alpha <= 0.02) { node.style.visibility = 'hidden'; return; }
        const side = (i % 2 ? 1 : -1) * Math.min(1, Math.abs(d) / GAP);
        node.style.visibility = 'visible';
        node.style.zIndex = String(100 - i);
        node.style.opacity = String(Math.min(1, alpha));
        node.style.transform = `translate3d(calc(-50% + ${(side * reach).toFixed(1)}px), calc(-50% + ${(-side * 40).toFixed(1)}px), 0) scale(${s.toFixed(4)})`;
        node.style.pointerEvents = Math.abs(d) < GAP / 2 ? 'auto' : 'none';
      });
    };

    const tick = (t: number) => {
      const dt = Math.min(64, last ? t - last : 16);
      last = t;
      // ease towards the scroll position so wheel steps do not look like jumps
      camera = camera < 0 || !smooth ? target : camera + (target - camera) * (1 - Math.exp(-dt / 70));
      if (Math.abs(target - camera) < 0.6) camera = target;
      draw();
      place();
      setActive(Math.round(camera / GAP));
      if (camera !== target) frame = requestAnimationFrame(tick);
      else { frame = 0; last = 0; }
    };

    function aim() {
      const r = el!.getBoundingClientRect();
      const progress = Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - h)));
      const next = progress * (list.length - 1) * GAP;
      // while the tunnel fills the screen, the sky behind it can rest
      document.documentElement.toggleAttribute('data-in-worm', r.top <= 0 && r.bottom >= window.innerHeight);
      if (next === target && camera >= 0) return;
      target = next;
      if (!frame) frame = requestAnimationFrame(tick);
    }

    measure();
    window.addEventListener('scroll', aim, { passive: true });
    window.addEventListener('resize', measure);
    return () => {
      window.removeEventListener('scroll', aim);
      window.removeEventListener('resize', measure);
      cancelAnimationFrame(frame);
      document.documentElement.removeAttribute('data-in-worm');
    };
  }, [list.length]);

  if (!list.length) return null;
  const index = Math.max(0, Math.min(active, list.length - 1));
  const now = list[index];

  return (
    <section ref={track} className="al-worm" style={{ height: `${100 + (list.length - 1) * SCREENS_PER_ART * 100}vh` }} aria-label={en ? 'Wormhole gallery' : 'النفق الدودي'}>
      <div className="al-worm-view">
        <canvas ref={canvas} aria-hidden className="absolute inset-0 h-full w-full" />
        <div className="al-worm-head">
          <p dir="ltr">SECTOR {String(index + 1).padStart(2, '0')} / {String(list.length).padStart(2, '0')}</p>
          <h2 className="font-serif">{en ? 'Through the wormhole' : 'عبر النفق الدودي'}</h2>
          <span>{en ? 'Scroll to fly' : 'هبط باش تطير'} ↓</span>
        </div>
        {list.map((p, i) => (
          <Link key={p.id} ref={(n) => (items.current[i] = n)} to={`/products/${p.handle}`} className="al-art" tabIndex={i === index ? 0 : -1}>
            <img src={p.images[0]} alt={p.name} decoding="async" />
          </Link>
        ))}
        <div className="al-worm-hud">
          <div className="min-w-0">
            <p className="truncate font-serif font-bold">{now.name}</p>
            <p className="truncate text-xs opacity-70" dir="ltr">{sizeLabels(now).join(' · ')}</p>
          </div>
          <p className="shrink-0 text-lg font-extrabold text-[#FF8A3D]">{(now.variants?.length || 0) > 1 ? (en ? 'From ' : 'من ') : ''}{formatMAD(minPrice(now))}</p>
          <Link to={`/products/${now.handle}`} className="btn-pk shrink-0 px-5 py-3 text-sm">{en ? 'Buy' : 'شري دابا'}</Link>
        </div>
      </div>
    </section>
  );
};

export default Wormhole;
