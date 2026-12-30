import React, { useEffect, useRef, useState } from 'react';
import { useI18n } from '@/contexts/I18nContext';
import Starfield from './Starfield';
import Vortex from './Vortex';
import Ship from './Ship';

const SEEN = 'pts_trip_seen';
const seen = () => { try { return sessionStorage.getItem(SEEN) === '1'; } catch { return false; } };

/** The entrance: once per visit, a ship waits in space until the visitor takes the trip. */
const TripIntro: React.FC = () => {
  const { lang } = useI18n();
  const en = lang === 'en';
  const [phase, setPhase] = useState<'wait' | 'launch' | 'gone' | 'done'>(() => (seen() ? 'done' : 'wait'));
  const button = useRef<HTMLButtonElement>(null);
  const timers = useRef<number[]>([]);

  const finish = () => {
    try { sessionStorage.setItem(SEEN, '1'); } catch { /* private mode */ }
    setPhase('gone');
    timers.current.push(window.setTimeout(() => setPhase('done'), 500));
  };
  const go = () => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return finish();
    setPhase('launch');
    timers.current.push(window.setTimeout(finish, 1100));
  };

  useEffect(() => () => timers.current.forEach(window.clearTimeout), []);
  const open = phase === 'wait' || phase === 'launch';
  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = 'hidden';
    button.current?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') finish(); if (e.key === 'Tab') e.preventDefault(); };
    window.addEventListener('keydown', key);
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', key); };
  }, [open]);

  if (phase === 'done') return null;
  return (
    <div className={`pt-space pt-trip ${phase === 'launch' ? 'launch' : ''} ${phase === 'gone' ? 'gone' : ''}`} role="dialog" aria-modal="true" aria-label={en ? 'Take a trip' : 'خذ رحلة'}>
      <Starfield density={220} />
      {phase !== 'wait' && <Vortex inner={0.12} speed={5} className="absolute inset-0 h-full w-full" />}
      <span className="pt-comet" /><span className="pt-comet pt-comet-2" />
      <div className="relative"><Ship /></div>
      <div className="pt-trip-text relative">
        <h2 className="font-serif text-5xl font-extrabold leading-[1.5] md:text-7xl md:leading-[1.5]">{en ? 'Take a ' : 'خذ '}<span className="pt-title-glow text-[#F25E00]">{en ? 'trip' : 'رحلة'}</span></h2>
        <p className="text-sm opacity-80 md:text-base">{en ? 'Your walls are about to leave this planet.' : 'جدرانك غادي تسافر لكوكب آخر.'}</p>
        <button ref={button} onClick={go} className="btn-pk mt-6 px-12 py-4 text-base">{en ? 'Launch' : 'انطلق'} 🚀</button>
        <button onClick={finish} className="mx-auto mt-4 block text-xs underline opacity-60 hover:opacity-100">{en ? 'Skip' : 'تخطي'}</button>
      </div>
    </div>
  );
};

export default TripIntro;
