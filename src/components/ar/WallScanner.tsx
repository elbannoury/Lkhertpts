import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Camera, X } from 'lucide-react';
import { ArtModel } from './buildArt';
import { ScanHandle, ScanState, startWallScan } from './xrWall';

const TEXT: Record<string, [string, string]> = {
  search: ['وجّه الكاميرا للحيط وحرّك التيليفون بشوية', 'Point at the wall and move the phone slowly'],
  'not-wall': ['هادا ماشي حيط. طلّع الكاميرا للحيط', 'That is not a wall. Raise the camera'],
  hold: ['كنمسح الحيط… بقى موجّه ليه', 'Scanning the wall… keep pointing at it'],
  move: ['حرّك التيليفون خطوة لليمين ولا لليسر', 'Move the phone a step left or right'],
  ready: ['الحيط تأكد ✓ وجّه للبلاصة اللي بغيتي', 'Wall confirmed ✓ Aim where you want it'],
  aim: ['رجّع الكاميرا للحيط اللي مسحتي', 'Look back at the scanned wall'],
};

/** Button + camera overlay. The painting stays hidden until the wall is scanned and a spot chosen. */
const WallScanner: React.FC<{ model: ArtModel; en?: boolean }> = ({ model, en }) => {
  const overlay = useRef<HTMLDivElement>(null);
  const handle = useRef<ScanHandle | null>(null);
  const [state, setState] = useState<ScanState | null>(null);
  const [on, setOn] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => () => handle.current?.end(), []);

  const start = async () => {
    if (!overlay.current || on) return;
    setFailed(false); setState(null); setOn(true);
    overlay.current.style.display = 'flex';
    try {
      handle.current = await startWallScan({
        art: model.art, widthM: model.widthCm / 100, heightM: model.heightCm / 100, backM: model.backM,
        overlay: overlay.current, onState: setState,
        onEnd: () => { handle.current = null; setOn(false); if (overlay.current) overlay.current.style.display = 'none'; },
      });
    } catch {
      setFailed(true); setOn(false);
      overlay.current.style.display = 'none';
    }
  };

  const phase = state?.phase || 'scan';
  const msg = phase === 'placed'
    ? (en ? 'Hung at real size. Walk around to check it.' : 'اللوحة تعلقات بالمقاس الحقيقي. قرّب وبعّد باش تشوفها.')
    : TEXT[state?.hint || 'search'][en ? 1 : 0];

  return (
    <>
      <button type="button" onClick={start} className="btn-pk mt-3 flex w-full items-center justify-center gap-2 py-4 text-base">
        <Camera size={20} /> {en ? 'Scan your wall' : 'امسح الحيط ديالك'}
      </button>
      {failed && <p role="alert" className="mt-2 text-center text-xs text-[#FF8A3D]">{en ? 'The camera did not start. Allow camera access and try again.' : 'الكاميرا ما تحلاتش. سمح ليها وعاود جرّب.'}</p>}
      {createPortal(
        <div ref={overlay} style={{ display: 'none' }} dir={en ? 'ltr' : 'rtl'} className="fixed inset-0 z-[130] flex-col justify-between p-4 text-white">
          <div className="flex items-start gap-3">
            <div className="flex-1 rounded-2xl bg-black/70 p-3 text-center">
              <p className="text-sm font-bold" aria-live="polite">{msg}</p>
              {phase === 'scan' && (
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/20" role="progressbar" aria-valuenow={Math.round((state?.progress || 0) * 100)}>
                  <div className="h-full bg-[#F25E00]" style={{ width: `${(state?.progress || 0) * 100}%` }} />
                </div>
              )}
              <p className="mt-1 text-xs opacity-70" dir="ltr">{model.widthCm} × {model.heightCm} cm{state?.distance ? ` · ${state.distance.toFixed(1)} m` : ''}</p>
            </div>
            <button type="button" aria-label={en ? 'Close' : 'إغلاق'} onClick={() => handle.current?.end()} className="rounded-full bg-black/70 p-3"><X /></button>
          </div>
          <div className="mb-4 flex gap-2">
            {phase === 'choose' && (
              <button type="button" disabled={state?.hint !== 'ready'} onClick={() => handle.current?.place()} className="flex-1 rounded-xl bg-[#F25E00] py-4 font-bold disabled:opacity-40">
                {en ? 'Hang it here' : 'علّق اللوحة هنا'}
              </button>
            )}
            {phase === 'placed' && (
              <button type="button" onClick={() => handle.current?.move()} className="flex-1 rounded-xl bg-[#F25E00] py-4 font-bold">{en ? 'Move it' : 'بدّل البلاصة'}</button>
            )}
            {phase !== 'scan' && (
              <button type="button" onClick={() => handle.current?.rescan()} className="rounded-xl bg-black/70 px-5 py-4 text-sm">{en ? 'Rescan' : 'مسح من جديد'}</button>
            )}
          </div>
        </div>,
        document.body,
      )}
    </>
  );
};

export default WallScanner;
