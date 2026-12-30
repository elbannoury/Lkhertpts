import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Truck, Wallet, RotateCcw } from 'lucide-react';
import { useI18n } from '@/contexts/I18nContext';
import { useSiteSettings } from '@/hooks/useSiteSettings';
import { formatMAD } from '@/data/catalog';
import Starfield from './Starfield';
import Vortex from './Vortex';
import Warp from './Warp';
import { minPrice, sizeLabels } from './product';

const SPOTS = ['top-[2%] left-0 -rotate-3', 'bottom-[2%] left-[2%] rotate-2', 'bottom-[8%] right-0 rotate-3'];
const PortalHero: React.FC<{ products: any[] }> = ({ products }) => {
  const { lang } = useI18n();
  const en = lang === 'en';
  const { settings, loaded } = useSiteSettings();
  const cards = products.filter((p) => p.images?.[0]).slice(0, 3);
  const Arrow = en ? ArrowRight : ArrowLeft;
  const navigate = useNavigate();
  const frontDisc = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  // the portal leans toward the pointer
  const lean = (e: React.PointerEvent) => {
    const el = stage.current;
    if (!el || e.pointerType === 'touch') return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    el.style.setProperty('--my', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  };
  const level = () => { stage.current?.style.removeProperty('--mx'); stage.current?.style.removeProperty('--my'); };
  const [warping, setWarping] = useState(false);
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Plain clicks get the swallow transition; new-tab clicks and reduced motion go straight through.
  const enter = (e: React.MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    e.preventDefault();
    if (warping) return;
    setWarping(true);
    timer.current = window.setTimeout(() => { window.scrollTo(0, 0); navigate('/shop'); }, 1100);
  };

  const Card = ({ p, className = '', delay = 0 }: { p: any; className?: string; delay?: number }) => (
    <Link to={`/products/${p.handle}`} style={{ animationDelay: `${delay}s` }}
      className={`pt-float block rounded-2xl border border-[#D4A017]/35 bg-white/85 p-2 text-[#141414] dark:bg-[#0B0B0B]/75 dark:text-[#F4F1E9] shadow-[0_0_30px_-8px_rgba(242,94,0,.6)] backdrop-blur-md ${className}`}>
      <img src={p.images[0]} alt={p.name} className="aspect-square w-full rounded-xl object-cover" />
      <span className="mt-2 block truncate text-xs font-semibold">{p.name}</span>
      {sizeLabels(p)[0] && <span className="block text-[10px] text-[#8D8D8D]" dir="ltr">{sizeLabels(p)[0]}</span>}
      <span className="block text-sm font-extrabold text-[#F25E00]">{formatMAD(minPrice(p))}</span>
    </Link>
  );

  return (
    <section className="pt-space relative overflow-hidden">
      {warping && <Warp />}
      <Starfield density={200} />
      <span className="pt-comet" /><span className="pt-comet pt-comet-2" />
      <div className="relative mx-auto grid max-w-[1400px] items-center gap-8 px-5 py-8 lg:min-h-[calc(100vh-5rem)] lg:grid-cols-[5fr_6fr] lg:px-10 lg:py-6">
        {/* Words and buy path first in the DOM: visible immediately on phones */}
        <div className="text-center lg:text-start">
          <p className="reveal-up inline-block rounded-full border border-[#D4A017]/50 bg-white/60 px-5 py-2 text-xs font-medium text-[#7a5708] dark:bg-white/5 dark:text-[#FFE3A3] backdrop-blur">
            {en ? 'Luxury wall art · An authentic Moroccan touch' : 'لوحات جدارية فاخرة • لمسة مغربية أصيلة'}
          </p>
          <h1 className="reveal-up d1 mt-5 font-serif text-5xl font-extrabold leading-[1.4] sm:text-6xl sm:leading-[1.4] xl:text-7xl xl:leading-[1.4]">
            {en ? 'Your walls…' : 'جدرانك...'}<br />
            {en ? 'from another ' : 'من كوكب '}<span className="pt-title-glow text-[#F25E00]">{en ? 'planet' : 'آخر'}</span>
          </h1>
          <p className="reveal-up d2 mx-auto mt-5 max-w-md text-base leading-loose text-[#3c3a37] dark:text-[#cfcabd] lg:mx-0">
            {en ? 'Moroccan wall art that turns your room into another world.' : 'اكتشف لوحات جدارية مغربية تحوّل غرفتك إلى عالم آخر.'}
          </p>
          <div className="reveal-up d3 mt-7 flex flex-wrap items-center justify-center gap-4 lg:justify-start">
            <Link to="/shop" onClick={enter} className="btn-pk inline-flex items-center gap-4 px-10 py-4 text-base">
              {en ? 'Enter the portal' : 'ادخل البوابة'} <Arrow size={18} />
            </Link>
            <Link to="/collections" className="border-b-2 border-[#D4A017] pb-1 text-sm font-semibold">
              {en ? 'Explore collections' : 'اكتشف المجموعة'}
            </Link>
          </div>
          <ul className="reveal-up d4 mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-xs font-medium lg:justify-start">
            <li className="flex items-center gap-2"><Truck size={15} className="text-[#F25E00]" />{en ? 'Free delivery in Morocco' : 'توصيل مجاني فالمغرب'}</li>
            <li className="flex items-center gap-2"><Wallet size={15} className="text-[#F25E00]" />{en ? '50% on delivery' : '50% عند الاستلام'}</li>
            <li className="flex items-center gap-2"><RotateCcw size={15} className="text-[#F25E00]" />{en ? '7-day exchange' : 'استبدال خلال 7 أيام'}</li>
          </ul>
        </div>

        <div className="relative mx-auto w-full max-w-[46rem]" dir="ltr">
          <div ref={stage} className="pt-portal" onPointerMove={lean} onPointerLeave={level}>
            <Vortex inner={0.75} outer={1.24} bleed={1.24} tilt={0.4} roll={-0.24} frontRef={frontDisc}
              prey={products.filter((p) => p.images?.[0]).slice(0, 6).map((p) => p.images[0])} className="pt-disc" />
            <div className="pt-tilt">
              <div className="pt-depth pt-depth-2" />
              <div className="pt-depth" />
              <div className="pt-glow" />
              <div className="pt-portal-view">
                {loaded && <img className="pt-room" src={settings.hero_image || '/portal/room.webp'} alt={en ? 'Moroccan living room seen through a space portal' : 'صالون مغربي من داخل بوابة فضائية'} />}
                {loaded && !settings.hero_image && <div className="pt-beam" />}
                <div className="pt-horizon" />
              </div>
              <div className="pt-ring" />
            </div>
            <canvas ref={frontDisc} aria-hidden className="pt-disc pt-disc-front" />
            {cards.map((p, i) => (
              <div key={p.id} className={`absolute z-20 hidden w-28 sm:block xl:w-32 ${SPOTS[i]}`} dir={en ? 'ltr' : 'rtl'}>
                <Card p={p} delay={i * 1.4} />
              </div>
            ))}
          </div>
        </div>
      </div>
      {cards.length > 0 && (
        <div className="relative grid grid-cols-3 gap-2 px-4 pb-6 sm:hidden">
          {cards.map((p, i) => <Card key={p.id} p={p} delay={i} />)}
        </div>
      )}
    </section>
  );
};

export default PortalHero;
