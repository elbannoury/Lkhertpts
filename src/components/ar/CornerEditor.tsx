import React, { useEffect, useRef, useState } from 'react';
import { findPainting, FULL, loadImage, Quad } from './artwork';

const COMMON = [{ w: 30, h: 40 }, { w: 50, h: 70 }, { w: 60, h: 90 }, { w: 70, h: 100 }];

/** Drag the four corners onto the edges of the painting. */
const CornerEditor: React.FC<{ image: string; value: Quad | null; onSave: (q: Quad) => void; onCancel: () => void; en?: boolean }> = ({ image, value, onSave, onCancel, en }) => {
  const [q, setQ] = useState<Quad>(value || FULL);
  const touched = useRef(false);
  // nothing saved yet: start from what the detector finds, so "confirm" never stores the whole room by accident
  useEffect(() => {
    if (value) return;
    let live = true;
    loadImage(image).then((img) => {
      const found = findPainting(img, COMMON);
      if (live && found && !touched.current) setQ(found);
    }).catch(() => {});
    return () => { live = false; };
  }, [image, value]);
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<number | null>(null);

  const move = (e: React.PointerEvent) => {
    if (drag.current === null || !box.current) return;
    const r = box.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    const y = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
    const i = drag.current;
    setQ((old) => old.map((p, n) => (n === i ? [x, y] : p)) as Quad);
  };

  return (
    <div dir="ltr">
      <p className="mb-3 text-center text-sm" dir={en ? 'ltr' : 'rtl'}>{en ? 'Drag the four circles onto the corners of the painting.' : 'جرّ الدوائر الأربعة لأركان اللوحة.'}</p>
      <div className="flex justify-center px-4">
        <div ref={box} className="relative inline-block touch-none select-none" onPointerMove={move} onPointerUp={() => (drag.current = null)} onPointerCancel={() => (drag.current = null)}>
          <img src={image} crossOrigin="anonymous" alt="" draggable={false} className="block max-h-[60vh] max-w-full" />
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
            <polygon points={q.map(([x, y]) => `${x * 100},${y * 100}`).join(' ')} fill="rgba(242,94,0,.18)" stroke="#F25E00" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          </svg>
          {q.map(([x, y], i) => (
            <button key={i} type="button" aria-label={`corner ${i + 1}`} style={{ left: `${x * 100}%`, top: `${y * 100}%` }}
              className="absolute h-9 w-9 -translate-x-1/2 -translate-y-1/2 touch-none rounded-full border-2 border-white bg-[#F25E00]/60"
              onPointerDown={(e) => { touched.current = true; drag.current = i; box.current?.setPointerCapture(e.pointerId); }} />
          ))}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap justify-center gap-2 text-sm">
        <button type="button" onClick={() => onSave(q)} className="rounded-lg bg-[#F25E00] px-6 py-2.5 font-bold text-white">{en ? 'Use this' : 'تأكيد'}</button>
        <button type="button" onClick={() => setQ(FULL)} className="rounded-lg border border-current px-4 py-2.5">{en ? 'Whole image' : 'التصويرة كاملة'}</button>
        <button type="button" onClick={onCancel} className="rounded-lg px-4 py-2.5 opacity-70">{en ? 'Cancel' : 'إلغاء'}</button>
      </div>
    </div>
  );
};

export default CornerEditor;
