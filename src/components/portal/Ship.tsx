import React, { useEffect, useRef } from 'react';

const still = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** 8-point zellige star */
const STAR = Array.from({ length: 16 }, (_, i) => {
  const r = i % 2 ? 6.2 : 11;
  const a = (i / 16) * Math.PI * 2;
  return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`;
}).join(' ');

/** Points on the front half of a band that wraps the hull */
const band = (cx: number, cy: number, rx: number, ry: number, n: number) =>
  Array.from({ length: n }, (_, i) => {
    const a = Math.PI * (0.08 + (0.84 * i) / (n - 1));
    return { x: cx - Math.cos(a) * rx, y: cy + Math.sin(a) * ry, s: 0.45 + 0.55 * Math.sin(a) };
  });

const RIM = 'M 40 214 A 260 62 0 1 0 560 214 A 260 62 0 1 0 40 214';
const HALO = 'M 12 222 A 288 86 0 1 1 588 222 A 288 86 0 1 1 12 222';

/** The PITSIKY flagship: gold hull, zellige belt, crystal dome with the deer on board. */
const Ship: React.FC = () => {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => { if (still()) ref.current?.pauseAnimations?.(); }, []);

  return (
    <svg ref={ref} viewBox="0 0 600 420" className="pt-ship" aria-hidden>
      <defs>
        <linearGradient id="sh-gold" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#3b2603" /><stop offset=".14" stopColor="#9a6f0d" /><stop offset=".3" stopColor="#FFF0BE" />
          <stop offset=".45" stopColor="#D4A017" /><stop offset=".68" stopColor="#8a5f08" /><stop offset=".82" stopColor="#F4CE5E" /><stop offset="1" stopColor="#2e1d02" />
        </linearGradient>
        <linearGradient id="sh-shade" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".35" /><stop offset=".4" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".7" />
        </linearGradient>
        <linearGradient id="sh-black" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#3a332c" /><stop offset=".35" stopColor="#14110f" /><stop offset="1" stopColor="#050505" />
        </linearGradient>
        <radialGradient id="sh-glass" cx=".36" cy=".28" r=".85">
          <stop offset="0" stopColor="#FFF6DC" stopOpacity=".75" /><stop offset=".3" stopColor="#FFB066" stopOpacity=".35" />
          <stop offset=".75" stopColor="#7a2f00" stopOpacity=".6" /><stop offset="1" stopColor="#1a0a00" stopOpacity=".9" />
        </radialGradient>
        <radialGradient id="sh-core">
          <stop offset="0" stopColor="#fff" /><stop offset=".25" stopColor="#FFE3A3" /><stop offset=".6" stopColor="#F25E00" /><stop offset="1" stopColor="#F25E00" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="sh-beam" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#FFC266" stopOpacity=".65" /><stop offset=".5" stopColor="#F25E00" stopOpacity=".2" /><stop offset="1" stopColor="#F25E00" stopOpacity="0" />
        </linearGradient>
        <filter id="sh-glow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="5" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        <filter id="sh-soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="9" /></filter>
        <clipPath id="sh-rimclip"><path d="M40 214C90 160 190 148 300 148s210 12 260 66c-40 46-150 66-260 66S80 260 40 214z" /></clipPath>
      </defs>

      {/* tractor beam */}
      <g className="pt-beamfall">
        <path d="M252 290h96l88 130H164z" fill="url(#sh-beam)" filter="url(#sh-soft)" />
        <path d="M278 290h44l26 130h-96z" fill="url(#sh-beam)" />
      </g>

      {/* orbit halo, far side */}
      <path d="M12 222A288 86 0 0 1 588 222" fill="none" stroke="#D4A017" strokeOpacity=".3" strokeWidth="1.2" />

      {/* belly */}
      <path d="M92 232c30 52 118 70 208 70s178-18 208-70z" fill="url(#sh-black)" />
      <path d="M150 268c36 26 90 34 150 34s114-8 150-34" fill="none" stroke="url(#sh-gold)" strokeWidth="5" />
      <ellipse cx="300" cy="296" rx="62" ry="17" fill="url(#sh-gold)" />
      <ellipse className="pt-core" cx="300" cy="300" rx="52" ry="22" fill="url(#sh-core)" />

      {/* main saucer */}
      <path d="M40 214C90 160 190 148 300 148s210 12 260 66c-40 46-150 66-260 66S80 260 40 214z" fill="url(#sh-gold)" />
      <path d="M40 214C90 160 190 148 300 148s210 12 260 66c-40 46-150 66-260 66S80 260 40 214z" fill="url(#sh-shade)" />
      <g clipPath="url(#sh-rimclip)">
        <rect className="pt-shine" x="-160" y="120" width="90" height="190" fill="#fff" opacity=".35" filter="url(#sh-soft)" />
      </g>
      {[[188, 34, 190], [148, 25, 187]].map(([rx, ry, cy]) => (
        <ellipse key={rx} cx="300" cy={cy} rx={rx} ry={ry} fill="none" stroke="#FFF0BE" strokeOpacity=".45" strokeWidth="1" />
      ))}

      {/* zellige belt */}
      <path d="M46 217C100 254 196 268 300 268s200-14 254-51v17c-54 34-150 48-254 48S100 268 46 234z" fill="url(#sh-black)" stroke="#D4A017" strokeWidth="1.6" />
      {band(300, 228, 236, 47, 15).map((p, i) => (
        <g key={i} transform={`translate(${p.x} ${p.y}) scale(${p.s} ${0.45 + p.s * 0.35})`}>
          <polygon points={STAR} fill={i % 2 ? '#F25E00' : '#D4A017'} stroke="#FFF0BE" strokeWidth="1" />
          <circle r="2.6" fill="#FFF0BE" />
        </g>
      ))}

      {/* lights running around the rim */}
      <g filter="url(#sh-glow)">
        {Array.from({ length: 18 }, (_, i) => (
          <circle key={i} r="3.6" fill={i % 3 ? '#FFE3A3' : '#F25E00'}>
            <animateMotion dur="9s" begin={`-${(i * 0.5).toFixed(1)}s`} repeatCount="indefinite" path={RIM} />
          </circle>
        ))}
      </g>

      {/* collar */}
      <ellipse cx="300" cy="172" rx="118" ry="27" fill="url(#sh-black)" />
      <ellipse cx="300" cy="167" rx="112" ry="24" fill="url(#sh-gold)" />
      <ellipse cx="300" cy="165" rx="96" ry="18" fill="#1a1005" />

      {/* crystal dome with the deer */}
      <ellipse cx="300" cy="162" rx="70" ry="14" fill="url(#sh-core)" opacity=".8" />
      <image href="/portal/deer.png" x="258" y="76" width="84" height="88" preserveAspectRatio="xMidYMid meet" />
      <path d="M204 166c0-68 42-112 96-112s96 44 96 112c-26 20-166 20-192 0z" fill="url(#sh-glass)" opacity=".62" />
      <path d="M204 166c0-68 42-112 96-112s96 44 96 112" fill="none" stroke="url(#sh-gold)" strokeWidth="4" />
      <path d="M300 54c-34 22-48 62-48 124M300 54c34 22 48 62 48 124" fill="none" stroke="#D4A017" strokeOpacity=".45" strokeWidth="1.3" />
      <path d="M224 136c4-34 24-60 50-70" fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="5" strokeLinecap="round" />

      {/* finial */}
      <path d="M288 56h24l-6-10h-12z" fill="url(#sh-gold)" />
      <path d="M300 46V20" stroke="#D4A017" strokeWidth="3" />
      <g transform="translate(300 16)" filter="url(#sh-glow)"><polygon className="pt-core" points={STAR} fill="#FFE3A3" /></g>

      {/* orbit halo, near side, with escorts */}
      <path d="M12 222A288 86 0 0 0 588 222" fill="none" stroke="#D4A017" strokeOpacity=".55" strokeWidth="1.4" />
      <g filter="url(#sh-glow)">
        {[0, 4, 8].map((d, i) => (
          <circle key={d} r={i === 0 ? 6 : 4} fill={i === 1 ? '#D4A017' : '#F25E00'}>
            <animateMotion dur="12s" begin={`-${d}s`} repeatCount="indefinite" path={HALO} />
          </circle>
        ))}
      </g>
    </svg>
  );
};

export default Ship;
