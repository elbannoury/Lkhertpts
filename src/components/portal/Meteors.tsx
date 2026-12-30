import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ProductCard from '@/components/ProductCard';
import { useI18n } from '@/contexts/I18nContext';
import Starfield from './Starfield';
import Reveal from './Reveal';
import { dropEnd } from './product';

const Grid = ({ products }: { products: any[] }) => (
  <div className="mt-12 grid grid-cols-2 gap-3 md:gap-6 lg:grid-cols-4">
    {products.map((p, i) => (
      <div key={p.id} className="pt-meteor" style={{ animationDelay: `-${i * 1.7}s` }}><ProductCard product={p} /></div>
    ))}
  </div>
);

/** Product cards drifting like meteors on the black section. */
export const MeteorProducts: React.FC<{ products: any[] }> = ({ products }) => {
  const { lang } = useI18n();
  const en = lang === 'en';
  if (!products.length) return null;
  return (
    <section className="relative overflow-hidden bg-[#0B0B0B] px-4 py-20 lg:px-10">
      <Starfield density={110} />
      <div className="relative mx-auto max-w-[1300px]">
        <Reveal className="text-center">
          <h2 className="font-serif text-4xl font-extrabold text-[#F4F1E9] md:text-5xl">{en ? 'Art in ' : 'لوحات فـ'}<span className="text-[#F25E00]">{en ? 'orbit' : 'المدار'}</span></h2>
        </Reveal>
        <Grid products={products.slice(0, 8)} />
        <div className="mt-12 text-center"><Link to="/shop" className="btn-pk inline-block px-12 py-4 text-sm">{en ? 'View all products' : 'عرض كل المنتجات'}</Link></div>
      </div>
    </section>
  );
};

const Countdown: React.FC<{ end: number }> = ({ end }) => {
  const { lang } = useI18n();
  const en = lang === 'en';
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  const left = Math.max(0, Math.floor((end - now) / 1000));
  if (!left) return null;
  const parts = [
    [Math.floor(left / 86400), en ? 'days' : 'يوم'], [Math.floor(left / 3600) % 24, en ? 'hours' : 'ساعة'],
    [Math.floor(left / 60) % 60, en ? 'min' : 'دقيقة'], [left % 60, en ? 'sec' : 'ثانية'],
  ] as const;
  return (
    <div className="mx-auto mt-10 flex max-w-2xl flex-wrap items-center justify-center gap-4 rounded-2xl border border-[#F25E00]/40 bg-white/[0.03] p-4">
      <span className="pt-rocket text-3xl" aria-hidden>🚀</span>
      <span className="font-serif font-bold text-[#F4F1E9]">{en ? 'Launch ends in' : 'الإطلاق ينتهي خلال'}</span>
      <span className="flex gap-2">
        {parts.map(([v, label]) => (
          <span key={label} className="w-16 rounded-xl border border-[#D4A017]/40 py-2 text-center">
            <span key={v} className="pt-tick block text-2xl font-extrabold text-white tabular-nums">{String(v).padStart(2, '0')}</span>
            <span className="block text-[10px] text-[#9a9a9a]">{label}</span>
          </span>
        ))}
      </span>
    </div>
  );
};

export const LimitedEditions: React.FC<{ products: any[] }> = ({ products }) => {
  const { t, lang } = useI18n();
  const en = lang === 'en';
  const limited = products.filter((p) => p.tags?.includes('limited'));
  const end = dropEnd(limited);
  return (
    <section className="relative overflow-hidden border-t border-[#D4A017]/25 bg-[#0B0B0B] px-4 py-20 text-center lg:px-10">
      <Starfield density={60} />
      <div className="relative mx-auto max-w-[1300px]">
        <p className="keep-tracking text-xs uppercase tracking-[0.3em] text-[#D4A017]">{t('limited.eyebrow')}</p>
        <h2 className="mt-3 font-serif text-4xl font-extrabold text-[#F4F1E9] md:text-6xl">{en ? 'Editions from ' : 'إصدارات من '}<span className="text-[#F25E00]">{en ? 'space' : 'الفضاء'}</span></h2>
        <p className="mx-auto mt-4 max-w-md text-[#9a9a9a]">{t('limited.sub')}</p>
        {end && <Countdown end={end} />}
        {limited.length > 0 && <Grid products={limited.slice(0, 4)} />}
        <Link to="/collections/limited-editions" className="btn-pk mt-10 inline-block px-10 py-4 text-sm">{t('limited.cta')}</Link>
      </div>
    </section>
  );
};
