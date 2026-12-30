import React from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '@/contexts/I18nContext';
import Reveal from './Reveal';
import Starfield from './Starfield';

export interface PlanetItem { title: string; handle: string; image?: string; count?: number }

const TEXTURES: [RegExp, string][] = [
  [/kid|child|أطفال/i, 'kids'], [/modern|minimal|مودرن/i, 'modern'], [/nature|طبيعة/i, 'nature'],
  [/abstract|تجريد/i, 'abstract'], [/islam|إسلام|اسلام/i, 'islamic'], [/moroc|maroc|مغرب/i, 'moroccan'],
];

/** Categories as slowly orbiting planets. */
const Planets: React.FC<{ items: PlanetItem[] }> = ({ items }) => {
  const { lang } = useI18n();
  const en = lang === 'en';
  return (
    <section className="pt-space relative overflow-hidden">
      <Starfield density={130} />
      <div className="relative mx-auto max-w-[1400px] px-5 py-20 lg:px-10">
      <Reveal className="text-center">
        <p className="keep-tracking inline-block rounded-full border border-[#F25E00]/40 px-5 py-1.5 text-[11px] uppercase tracking-[0.3em]" dir="ltr">✦ Categories ✦</p>
        <h2 className="mt-5 font-serif text-4xl font-extrabold md:text-6xl">
          {en ? 'Shop by ' : 'تسوق حسب '}<span className="text-[#F25E00]">{en ? 'planet' : 'الكوكب'}</span>
        </h2>
        <p className="mt-4 text-sm text-[#6f6a62] dark:text-[#bdb9ad]">{en ? 'Pick your planet and dress your walls.' : 'اختر كوكبك وزيّن جدرانك.'}</p>
      </Reveal>
      <Reveal>
        <ul className="mt-12 flex flex-wrap justify-center gap-x-6 gap-y-10">
          {items.map((c, i) => {
            const texture = TEXTURES.find(([re]) => re.test(`${c.handle} ${c.title}`))?.[1];
            const src = texture ? `/portal/planet-${texture}.webp` : c.image;
            return (
              <li key={c.handle + c.title} className="w-[40%] sm:w-[28%] lg:w-[14%]">
                <Link to={`/collections/${c.handle}`} className="block text-center">
                  <span className="pt-planet pt-float block" style={{ animationDelay: `${i * 0.7}s` }}>
                    <span className="pt-planet-body block bg-[#171310]">
                      {src ? <img className="pt-planet-img" src={src} alt="" loading="lazy" /> : <span className="block h-full w-full" style={{ background: 'radial-gradient(circle at 30% 30%, #ffb36b, #F25E00 45%, #2a1204)' }} />}
                    </span>
                    <span className="pt-orbit block" />
                    <span className="pt-orbit-wrap block" dir="ltr">
                      <span className="pt-moon block" style={{ animationDelay: `-${i * 2.3}s`, background: i % 2 ? '#D4A017' : '#F25E00' }} />
                    </span>
                  </span>
                  <span className="mt-3 block font-serif text-lg font-bold">{c.title}</span>
                  {!!c.count && <span className="block text-xs text-[#8D8D8D]">{c.count} {en ? 'artworks' : 'لوحة'}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </Reveal>
      <div className="mt-12 text-center">
        <Link to="/collections" className="inline-block border-b-2 border-[#F25E00] pb-1 text-sm font-semibold">{en ? 'View all categories' : 'عرض كل الفئات'}</Link>
      </div>
      </div>
    </section>
  );
};

export default Planets;
