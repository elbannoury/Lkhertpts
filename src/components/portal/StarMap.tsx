import React, { useEffect, useState } from 'react';
import { useI18n } from '@/contexts/I18nContext';
import { SaucerIcon } from './Saucer';
import Starfield from './Starfield';

const AR: Record<string, string> = { pending: 'تم الطلب', paid: 'تم التأكيد', in_progress: 'كنوجدوها', shipped: 'فالطريق', delivered: 'وصلات' };
const PTS = [{ x: 10, y: 76 }, { x: 30, y: 30 }, { x: 50, y: 66 }, { x: 70, y: 26 }, { x: 90, y: 60 }];

/** Order status as a journey between planets; the saucer flies to the current one. */
const StarMap: React.FC<{ steps: { key: string; label: string; icon: React.ElementType }[]; current: number }> = ({ steps, current }) => {
  const { lang } = useI18n();
  const [at, setAt] = useState(0);
  useEffect(() => { const t = setTimeout(() => setAt(Math.max(0, current)), 350); return () => clearTimeout(t); }, [current]);
  const line = (n: number) => PTS.slice(0, n + 1).map((p) => `${p.x},${p.y}`).join(' ');
  return (
    <div dir="ltr" className="relative h-64 overflow-hidden rounded-2xl bg-[#0B0B0B] sm:h-72">
      <Starfield density={50} />
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
        <polyline points={line(PTS.length - 1)} fill="none" stroke="#D4A017" strokeOpacity=".35" strokeDasharray="4 5" vectorEffect="non-scaling-stroke" />
        {current > 0 && <polyline points={line(current)} fill="none" stroke="#F25E00" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />}
      </svg>
      <ol>
        {steps.map((s, i) => {
          const done = current >= i;
          const Icon = s.icon;
          return (
            <li key={s.key} aria-current={current === i ? 'step' : undefined} className="absolute flex w-20 -translate-x-1/2 -translate-y-1/2 flex-col items-center" style={{ left: `${PTS[i].x}%`, top: `${PTS[i].y}%` }}>
              <span className={`flex h-10 w-10 items-center justify-center rounded-full border-2 ${done ? 'border-[#F25E00] bg-[#F25E00] text-white' : 'border-[#D4A017]/40 bg-[#171310] text-[#D4A017]/60'} ${current === i ? 'dot-live' : ''}`}><Icon size={16} /></span>
              <span className={`mt-1 text-center text-[11px] ${done ? 'font-semibold text-white' : 'text-[#8D8D8D]'}`}>{lang === 'ar' ? AR[s.key] : s.label}</span>
            </li>
          );
        })}
      </ol>
      {current >= 0 && (
        <span className="pointer-events-none absolute -translate-x-1/2 -translate-y-full text-[#F4F1E9] transition-all duration-[1600ms] ease-in-out" style={{ left: `${PTS[at].x}%`, top: `calc(${PTS[at].y}% - 20px)` }}>
          <SaucerIcon size={38} className="pt-float drop-shadow-[0_0_10px_#F25E00]" />
        </span>
      )}
    </div>
  );
};

export default StarMap;
