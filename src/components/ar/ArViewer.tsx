import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Camera, X, Loader2, Copy, ImagePlus } from 'lucide-react';
import '@google/model-viewer';
import QRCode from 'qrcode';
import { useI18n } from '@/contexts/I18nContext';
import { formatMAD } from '@/data/catalog';
import { parseSize } from '@/components/portal/product';
import { buildArt, ArtModel } from './buildArt';
import WallScanner from './WallScanner';
import { canScanWalls } from './xrWall';
import CornerEditor from './CornerEditor';
import { Quad, quadFromTags } from './artwork';

const ModelViewer = 'model-viewer' as unknown as React.FC<any>;

interface Choice { key: string; label: string; size: { w: number; h: number }; finish?: string; price: number }

/** Sizes that really exist for this artwork. No size means no true-to-scale view. */
const choicesOf = (p: any): Choice[] => {
  const fromVariants = (p?.variants || []).map((v: any) => {
    const size = parseSize(v.option1 || v.title || '');
    return size && { key: v.id || v.title, label: [v.option1 || v.title, v.option2].filter(Boolean).join(' · '), size, finish: v.option2 || v.title, price: v.price };
  }).filter(Boolean) as Choice[];
  if (fromVariants.length) return fromVariants;
  return ((p?.metadata?.sizes || []) as string[]).map((s) => {
    const size = parseSize(s);
    return size && { key: s, label: s, size, price: p.price };
  }).filter(Boolean) as Choice[];
};

export interface ArViewerProps {
  products: any[];
  productId?: string;
  variantId?: string;
  onClose: () => void;
  /** offered when the device has no AR */
  onPhotoMode?: () => void;
}

const ArViewer: React.FC<ArViewerProps> = ({ products, productId, variantId, onClose, onPhotoMode }) => {
  const { lang } = useI18n();
  const en = lang === 'en';
  const [pid, setPid] = useState(productId || products[0]?.id);
  const [choiceKey, setChoiceKey] = useState<string | undefined>(variantId);
  const [model, setModel] = useState<ArtModel | null>(null);
  const [error, setError] = useState(false);
  const [support, setSupport] = useState<'checking' | 'yes' | 'no'>('checking');
  const [qr, setQr] = useState('');
  const [copied, setCopied] = useState(false);
  const viewer = useRef<any>(null);
  // Android phones with WebXR use our own scanner; iPhones use Apple's viewer
  const [scanner, setScanner] = useState<boolean | null>(null);
  useEffect(() => { canScanWalls().then(setScanner); }, []);
  // corners the visitor set by hand, per product
  const [manual, setManual] = useState<Record<string, Quad>>({});
  const [editingCrop, setEditingCrop] = useState(false);

  const product = products.find((p) => p.id === pid) || products[0];
  const choices = choicesOf(product);
  const choice = choices.find((c) => c.key === choiceKey) || choices[0];
  const image = product?.images?.[0];
  const saved = manual[product?.id] || quadFromTags(product?.tags);
  const link = `${window.location.origin}/products/${product?.handle}?ar=1`;
  const touch = window.matchMedia('(pointer: coarse)').matches;

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', esc); document.body.style.overflow = ''; };
  }, [onClose]);

  // one 3D painting per artwork + size + finish
  useEffect(() => {
    let live = true;
    let url = '';
    setModel(null); setError(false); setSupport('checking');
    if (!image || !choice) return;
    buildArt(image, choice.size, choice.finish, { quad: saved, sizes: choices.map((c) => c.size) })
      .then((m) => { url = m.url; if (live) setModel(m); else URL.revokeObjectURL(m.url); })
      .catch(() => live && setError(true));
    return () => { live = false; if (url) URL.revokeObjectURL(url); };
  }, [image, choice?.key, manual[product?.id]]);

  useEffect(() => {
    const el = viewer.current;
    if (!el || !model) return;
    // hand iPhones our wall-anchored file instead of the automatic one
    el.prepareUSDZ = async () => URL.createObjectURL(model.usdz);
    // AR detection is asynchronous, so poll for a moment instead of trusting one event
    let tries = 0;
    const timer = window.setInterval(() => {
      if (el.canActivateAR) { setSupport('yes'); window.clearInterval(timer); }
      else if (el.loaded && ++tries >= 4) { setSupport('no'); window.clearInterval(timer); }
    }, 400);
    return () => window.clearInterval(timer);
  }, [model]);

  useEffect(() => {
    if (!touch) QRCode.toDataURL(link, { width: 220, margin: 1 }).then(setQr).catch(() => setQr(''));
  }, [link, touch]);

  const copy = () => navigator.clipboard?.writeText(link).then(() => setCopied(true)).catch(() => {});

  return createPortal(
    <div className="fixed inset-0 z-[85] overflow-y-auto bg-[#0B0B0B] p-4 text-[#F4F1E9]" role="dialog" aria-modal="true" dir={en ? 'ltr' : 'rtl'}>
      <div className="mx-auto max-w-xl">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h3 className="font-serif text-lg font-bold">{en ? 'On your wall, at real size' : 'على حيطك بالمقاس الحقيقي'}</h3>
          <button onClick={onClose} aria-label={en ? 'Close' : 'إغلاق'} className="p-2"><X /></button>
        </div>

        {editingCrop && image ? (
          <CornerEditor image={image} en={en} value={model?.quad || saved}
            onCancel={() => setEditingCrop(false)}
            onSave={(q) => { setManual((m) => ({ ...m, [product.id]: q })); setEditingCrop(false); }} />
        ) : (<>
        {products.length > 1 && (
          <select value={pid} onChange={(e) => { setPid(e.target.value); setChoiceKey(undefined); }} className="mb-3 w-full rounded-xl border border-white/20 bg-[#171310] p-3 text-sm">
            {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        )}

        <div className="relative h-[46vh] min-h-64 overflow-hidden rounded-2xl border border-[#D4A017]/30 bg-gradient-to-b from-[#2a2119] to-[#120e0a]">
          {model && (
            <ModelViewer
              ref={viewer}
              src={model.url}
              alt={product?.name}
              ar="" ar-modes="quick-look" ar-placement="wall" ar-scale="fixed" xr-environment=""
              camera-controls="" camera-orbit="-20deg 85deg auto" shadow-intensity="0.6" touch-action="pan-y"
              style={{ width: '100%', height: '100%' }}
            >
              <button slot="ar-button" style={{ position: 'absolute', left: 12, right: 12, bottom: 12 }} className="btn-pk flex items-center justify-center gap-2 py-4 text-base">
                <Camera size={20} /> {en ? 'Open the camera' : 'افتح الكاميرا'}
              </button>
            </ModelViewer>
          )}
          {!model && !error && choice && <Loader2 className="absolute inset-0 m-auto animate-spin text-[#F25E00]" size={32} />}
          {(error || !choice || !image) && (
            <p className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm">
              {!choice ? (en ? 'This artwork has no listed size yet, so it cannot be shown to scale.' : 'هاد اللوحة مازال ما عندهاش مقاس، ما نقدروش نعرضوها بالحجم الحقيقي.')
                : (en ? 'The image could not be loaded. Please try again.' : 'ما قدرناش نحمّلو التصويرة. عاود جرّب.')}
            </p>
          )}
        </div>

        {model && scanner && <WallScanner model={model} en={en} />}

        {model && (
          <p className="mt-2 text-center text-sm font-semibold text-[#D4A017]" dir="ltr">{model.widthCm} × {model.heightCm} cm</p>
        )}
        {model && (
          <div className="mt-2 flex items-center justify-center gap-3 rounded-xl border border-white/10 p-2 text-xs">
            <img src={model.preview} alt="" className="h-14 w-auto rounded" />
            <span className="text-[#bdb4a8]">{en ? 'This goes on your wall' : 'هادي اللي غادي تبان على الحيط'}</span>
            <button type="button" onClick={() => setEditingCrop(true)} className="rounded-lg border border-[#F25E00] px-3 py-1.5 font-bold text-[#FF8A3D]">{en ? 'Adjust crop' : 'صلّح القص'}</button>
          </div>
        )}
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          {choices.map((c) => (
            <button key={c.key} onClick={() => setChoiceKey(c.key)} aria-pressed={c.key === choice?.key}
              className={`rounded-xl border-2 px-4 py-2 text-sm ${c.key === choice?.key ? 'border-[#F25E00] bg-[#F25E00]/15' : 'border-white/15'}`}>
              <span dir="ltr">{c.label}</span> · <span className="text-[#FF8A3D]">{formatMAD(c.price)}</span>
            </button>
          ))}
        </div>

        {(scanner || support === 'yes') && (
          <p className="mt-4 text-center text-xs leading-relaxed text-[#bdb4a8]">
            {scanner
              ? (en ? 'The painting stays hidden until your wall is scanned. Then you choose the spot.' : 'اللوحة ما كتبانش حتى يتمسح الحيط بنجاح، ومن بعد كتختار البلاصة.')
              : (en ? 'Point at the wall from about 2 m and move slowly left and right; the painting appears once the wall is found. On a plain white wall, keep a socket, door frame or furniture edge in view.' : 'وقف على بعد تقريباً 2 متر وحرّك التيليفون بشوية يمين ويسار، اللوحة كتبان منين كيتلقى الحيط. إلا كان الحيط أبيض خاوي، خلّي معاه فالكادر شي بريز، باب ولا طرف ديال الأثاث.')}
          </p>
        )}

        {scanner === false && support === 'no' && (
          <div className="mt-4 rounded-2xl border border-white/15 p-4 text-center text-sm">
            {touch ? (
              <p>{en ? 'This browser cannot open AR. Copy the link and open it in Safari (iPhone) or Chrome (Android with AR support).'
                : 'هاد المتصفح ما كيدعمش AR. انسخ الرابط وحلّو ف Safari (آيفون) ولا Chrome (أندرويد كيدعم AR).'}</p>
            ) : (
              <>
                <p>{en ? 'Scan with your phone to see it on your wall.' : 'صوّر الرمز بالتيليفون باش تشوفها على حيطك.'}</p>
                {qr && <img src={qr} alt="QR" className="mx-auto mt-3 rounded-lg" />}
              </>
            )}
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <button onClick={copy} className="flex items-center gap-2 rounded-lg border border-white/20 px-4 py-2 text-xs"><Copy size={14} />{copied ? (en ? 'Copied' : 'تنسخ') : (en ? 'Copy link' : 'نسخ الرابط')}</button>
              {onPhotoMode && <button onClick={onPhotoMode} className="flex items-center gap-2 rounded-lg border border-white/20 px-4 py-2 text-xs"><ImagePlus size={14} />{en ? 'Use a photo instead' : 'استعمل تصويرة (تقريبي)'}</button>}
            </div>
          </div>
        )}
        </>)}
      </div>
    </div>,
    document.body,
  );
};

export default ArViewer;
