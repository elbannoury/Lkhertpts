import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatMAD } from '@/data/catalog';
import { useI18n } from '@/contexts/I18nContext';
import { minPrice, sizeLabels } from '@/components/portal/product';

const GAP = 900; // depth between two paintings, px
const RINGS = 14;

/**
 * Scrolling flies the visitor down a wormhole, past real paintings.
 * The one in front always shows its name, price, sizes and a way to buy.
 */
const Wormhole: React.FC<{ products: any[] }> = ({ products }) => {
  const { lang } = useI18n();
  const en = lang === 'en';
  const list = products.filter((p) => p.images?.[0]).slice(0, 6);
  const track = useRef<HTMLElement>(null);
  const items = useRef<(HTMLAnchorElement | null)[]>([]);
  const rings = useRef<(HTMLSpanElement | null)[]>([]);
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (!list.length) return;
    let frame = 0;
    const paint = () => {
      frame = 0;
      const el = track.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const progress = Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - window.innerHeight)));
      const camera = progress * (list.length - 1) * GAP;
      const wide = window.innerWidth > 700;
      items.current.forEach((node, i) => {
        if (!node) return;
        const z = camera - i * GAP; // 0 = right in front of the visitor
        const side = (i % 2 ? 1 : -1) * Math.min(1, Math.abs(z) / GAP);
        node.style.transform = `translate(-50%, -50%) translate3d(${side * (wide ? 420 : 170)}px, ${side * -60}px, ${z}px) rotateY(${side * -28}deg)`;
        node.style.opacity = String(z > 0 ? Math.max(0, 1 - z / 380) : Math.max(0, 1 + z / (GAP * 2.6)));
        node.style.pointerEvents = Math.abs(z) < GAP / 2 ? 'auto' : 'none';
      });
      rings.current.forEach((node, i) => {
        if (!node) return;
        const span = RINGS * 260;
        const z = (((camera * 1.3 + i * 260) % span) + span) % span - span + 400;
        node.style.transform = `translate(-50%, -50%) translateZ(${z}px) rotate(${i * 17 + camera / 14}deg)`;
        node.style.opacity = String(Math.min(1, (z + span - 400) / 1200) * (z > 200 ? Math.max(0, (400 - z) / 200) : 1));
      });
      setActive(Math.round(progress * (list.length - 1)));
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(paint); };
    paint();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); cancelAnimationFrame(frame); };
  }, [list.length]);

  if (!list.length) return null;
  const now = list[Math.min(active, list.length - 1)];

  return (
    <section ref={track} className="al-worm" style={{ height: `${100 + (list.length - 1) * 75}vh` }} aria-label={en ? 'Wormhole gallery' : 'النفق الدودي'}>
      <div className="al-worm-view">
        <div className="al-worm-head">
          <p dir="ltr">SECTOR {String(active + 1).padStart(2, '0')} / {String(list.length).padStart(2, '0')}</p>
          <h2 className="font-serif">{en ? 'Through the wormhole' : 'عبر النفق الدودي'}</h2>
          <span>{en ? 'Scroll to fly' : 'هبط باش تطير'} ↓</span>
        </div>
        <div className="al-worm-space">
          {Array.from({ length: RINGS }, (_, i) => <span key={i} ref={(n) => (rings.current[i] = n)} className="al-ring" aria-hidden />)}
          {list.map((p, i) => (
            <Link key={p.id} ref={(n) => (items.current[i] = n)} to={`/products/${p.handle}`} className="al-art" tabIndex={i === active ? 0 : -1}>
              <img src={p.images[0]} alt={p.name} loading="lazy" />
            </Link>
          ))}
        </div>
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
