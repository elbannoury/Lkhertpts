import React, { useEffect, useState } from 'react';

/** Counts up to a number once, with an optional formatter. */
const CountUp: React.FC<{ value: number; format?: (n: number) => string }> = ({ value, format = String }) => {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setN(value); return; }
    let frame = 0;
    const start = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / 900);
      setN(k === 1 ? value : Math.round(value * (1 - Math.pow(1 - k, 3))));
      if (k < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    const done = setTimeout(() => setN(value), 1100);
    return () => { cancelAnimationFrame(frame); clearTimeout(done); };
  }, [value]);
  return <>{format(n)}</>;
};

export default CountUp;
