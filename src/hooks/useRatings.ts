import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

type Ratings = Record<string, { avg: number; count: number }>;
let cache: Promise<Ratings> | null = null;

const load = (): Promise<Ratings> =>
  Promise.resolve(supabase.from('ecom_product_reviews' as any).select('product_id,rating').eq('approved', true))
    .then(({ data }) => {
      const sum: Ratings = {};
      for (const r of (data || []) as any[]) {
        const s = (sum[r.product_id] ||= { avg: 0, count: 0 });
        s.avg += r.rating; s.count += 1;
      }
      Object.values(sum).forEach((s) => (s.avg /= s.count));
      return sum;
    })
    .catch(() => ({}));

/** Real approved review averages, fetched once per visit. Empty until reviews exist. */
export function useRatings() {
  const [ratings, setRatings] = useState<Ratings>({});
  useEffect(() => {
    let live = true;
    (cache ||= load()).then((r) => { if (live) setRatings(r); });
    return () => { live = false; };
  }, []);
  return ratings;
}
