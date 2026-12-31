import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Camera, X, Ruler, Move, ImagePlus } from 'lucide-react';
import { useI18n } from '@/contexts/I18nContext';
import { formatMAD } from '@/data/catalog';
import Reveal from './Reveal';
import { parseSize } from './product';

const ArViewer = lazy(() => import('@/components/ar/ArViewer'));

const Glyph = ({ className = '' }: { className?: string }) => (
  <svg viewBox="0 0 40 40" className={`pt-glyph absolute h-9 w-9 ${className}`} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
    <path d="M5 8h30L20 34z" /><circle cx="15" cy="17" r="3" /><circle cx="25" cy="17" r="3" /><path d="M17 25h6M9 8 4 2M31 8l5-6" />
  </svg>
);

/**
 * Wall preview: the customer photographs their wall, gives its visible width,
 * and the painting is drawn to that scale. The photo never leaves the device.
 */
const Preview: React.FC<{ products: any[]; onClose: () => void }> = ({ products, onClose }) => {
  const { lang } = useI18n();
  const en = lang === 'en';
  const [photo, setPhoto] = useState('');
  const [pid, setPid] = useState(products[0]?.id);
  const [vi, setVi] = useState(0);
  const [wallCm, setWallCm] = useState(300);
  const [pos, setPos] = useState({ x: 50, y: 38 });
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef(false);

  const product = products.find((p) => p.id === pid) || products[0];
  const variants: any[] = product?.variants || [];
  const variant = variants[vi] || variants[0];
  const size = parseSize(variant?.option1 || variant?.title || '') || { w: 50, h: 70 };
  const known = !!parseSize(variant?.option1 || variant?.title || '');

  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo); }, [photo]);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', esc); document.body.style.overflow = ''; };
  }, [onClose]);

  const move = (e: React.PointerEvent) => {
    if (!drag.current || !stage.current) return;
    const r = stage.current.getBoundingClientRect();
    const clamp = (n: number) => Math.min(100, Math.max(0, n));
    setPos({ x: clamp(((e.clientX - r.left) / r.width) * 100), y: clamp(((e.clientY - r.top) / r.height) * 100) });
  };

  return (
    <div className="fixed inset-0 z-[70] overflow-y-auto bg-[#0B0B0B]/95 p-4 text-[#F4F1E9]" role="dialog" aria-modal="true">
      <div className="mx-auto max-w-2xl">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-serif text-xl font-bold">{en ? 'Try it on your wall' : 'جرّبها على حيطك'}</h3>
          <button onClick={onClose} aria-label={en ? 'Close' : 'إغلاق'} className="p-2"><X /></button>
        </div>

        {!photo ? (
          <label className="flex h-72 cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-[#F25E00]/60 text-center">
            <ImagePlus size={34} className="text-[#F25E00]" />
            <span className="font-semibold">{en ? 'Take or choose a photo of your wall' : 'صوّر الحيط أو اختار تصويرة'}</span>
            <span className="text-xs text-[#9a9a9a]">{en ? 'The photo stays on your phone.' : 'التصويرة كتبقى فالتيليفون ديالك.'}</span>
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) setPhoto(URL.createObjectURL(f)); }} />
          </label>
        ) : (
          <div ref={stage} dir="ltr" onPointerMove={move} onPointerUp={() => (drag.current = false)} onPointerLeave={() => (drag.current = false)}
            className="relative select-none overflow-hidden rounded-2xl">
            <img src={photo} alt="" className="block w-full" draggable={false} />
            <img
              src={product?.images?.[0]} alt={product?.name} draggable={false}
              onPointerDown={(e) => { e.preventDefault(); drag.current = true; }}
              className="absolute cursor-move touch-none border-[3px] border-[#D4A017] object-cover shadow-[0_14px_30px_rgba(0,0,0,.45)]"
              style={{ width: `${(size.w / wallCm) * 100}%`, aspectRatio: `${size.w}/${size.h}`, left: `${pos.x}%`, top: `${pos.y}%`, transform: 'translate(-50%,-50%)' }}
            />
            <span className="pointer-events-none absolute bottom-2 left-2 flex items-center gap-1 rounded-full bg-black/70 px-3 py-1 text-[11px]"><Move size={12} /> {en ? 'Drag' : 'حرّك اللوحة'}</span>
          </div>
        )}

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <select value={pid} onChange={(e) => { setPid(e.target.value); setVi(0); }} className="rounded-xl border border-white/20 bg-[#171310] p-3 text-sm">
            {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          {variants.length > 0 && (
            <select value={vi} onChange={(e) => setVi(Number(e.target.value))} className="rounded-xl border border-white/20 bg-[#171310] p-3 text-sm">
              {variants.map((v, i) => <option key={v.id} value={i}>{v.title || v.option1} · {formatMAD(v.price)}</option>)}
            </select>
          )}
        </div>
        <label className="mt-4 block text-sm">
          <span className="flex items-center gap-2"><Ruler size={15} className="text-[#F25E00]" />{en ? 'Width of wall visible in the photo' : 'عرض الحيط اللي باين فالتصويرة'}: <b>{wallCm} cm</b></span>
          <input type="range" min={100} max={600} step={10} value={wallCm} onChange={(e) => setWallCm(Number(e.target.value))} className="mt-2 w-full accent-[#F25E00]" />
        </label>
        <p className="mt-1 text-xs text-[#9a9a9a]">
          {en ? 'Approximate preview: accuracy depends on the width you enter.' : 'معاينة تقريبية: الدقة على حساب العرض اللي دخلتي.'}
          {!known && (en ? ' This artwork has no listed size; 50×70 cm is assumed.' : ' هاد اللوحة ما فيهاش مقاس، حسبنا 50×70 سم.')}
        </p>
        <Link to={`/products/${product?.handle}`} className="btn-pk mt-4 block py-4 text-center text-sm">
          {en ? 'Order this artwork' : 'طلب هاد اللوحة'} · {formatMAD(variant?.price ?? product?.price)}
        </Link>
      </div>
    </div>
  );
};

const ArWall: React.FC<{ products: any[] }> = ({ products }) => {
  const { lang } = useI18n();
  const en = lang === 'en';
  const [open, setOpen] = useState<false | 'ar' | 'photo'>(false);
  const usable = products.filter((p) => p.images?.[0]);
  if (!usable.length) return null;
  const art = usable[0];

  return (
    <section className="bg-[#F4EDE2] px-5 py-20 dark:bg-[#111]">
      <div className="mx-auto grid max-w-[1200px] items-center gap-12 lg:grid-cols-2">
        <Reveal className="text-center lg:text-start">
          <p className="inline-block rounded-lg border border-[#F25E00]/50 px-4 py-1.5 text-xs font-semibold text-[#F25E00]">{en ? 'Wall preview' : 'معاينة على الحيط'}</p>
          <h2 className="mt-5 font-serif text-4xl font-extrabold leading-snug md:text-5xl">
            {en ? <>See the art <span className="text-[#F25E00]">on your wall</span> before you buy</> : <>شوف اللوحة <span className="text-[#F25E00]">على حيطك</span> قبل ما تشريها</>}
          </h2>
          <p className="mx-auto mt-4 max-w-md leading-loose text-[#57524a] dark:text-[#bdb9ad] lg:mx-0">
            {en ? 'Open your camera and hang the painting on your wall at its real size. No app to install.' : 'حلّ الكاميرا وعلّق اللوحة على حيطك بالمقاس الحقيقي ديالها. بلا ما تنزّل حتى تطبيق.'}
          </p>
          <button onClick={() => setOpen('ar')} className="btn-pk mt-7 inline-flex items-center gap-3 px-10 py-4">
            <Camera size={18} /> {en ? 'Try it now' : 'جرّب دابا'}
          </button>
        </Reveal>
        <Reveal>
          <button onClick={() => setOpen('ar')} aria-label={en ? 'Open wall preview' : 'فتح المعاينة'}
            className="relative block aspect-[4/3] w-full overflow-hidden rounded-3xl border border-[#D4A017]/40 bg-gradient-to-b from-[#f6efe4] to-[#e6d8c4]">
            <span className="absolute left-1/2 top-[16%] w-[34%] -translate-x-1/2">
              <img src={art.images[0]} alt={art.name} className="pt-float aspect-[5/7] w-full border-4 border-[#D4A017] object-cover shadow-2xl" />
            </span>
            <span className="absolute bottom-[8%] left-[14%] right-[14%] h-[14%] rounded-t-3xl bg-[#FAF7F2] shadow-lg" />
            <span className="pt-scan" />
            <Glyph className="left-[10%] top-[14%]" /><Glyph className="right-[9%] top-[30%] [animation-delay:1.1s]" /><Glyph className="left-[18%] top-[52%] [animation-delay:2s]" />
          </button>
        </Reveal>
      </div>
      {open === 'photo' && <Preview products={usable} onClose={() => setOpen(false)} />}
      {open === 'ar' && (
        <Suspense fallback={null}>
          <ArViewer products={usable} onClose={() => setOpen(false)} onPhotoMode={() => setOpen('photo')} />
        </Suspense>
      )}
    </section>
  );
};

export default ArWall;
