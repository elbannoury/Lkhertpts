/** Small helpers shared by the portal sections. Everything comes from real catalog data. */
export const minPrice = (p: any): number =>
  p.variants?.length ? Math.min(...p.variants.map((v: any) => v.price)) : p.price;

export const sizeLabels = (p: any): string[] =>
  Array.from(new Set<string>((p.variants || []).map((v: any) => v.option1 || v.title).filter(Boolean)));

/** "30x40", "50 × 70 cm" -> centimetres. Returns null when the label has no size. */
export const parseSize = (label: string): { w: number; h: number } | null => {
  const m = String(label || '').match(/(\d{2,3})\s*[x×*]\s*(\d{2,3})/i);
  return m ? { w: Number(m[1]), h: Number(m[2]) } : null;
};

/** Owner sets the launch end by tagging a limited product, e.g. drop-end:2027-01-15 */
export const dropEnd = (products: any[]): number | null => {
  const times = products
    .flatMap((p) => (Array.isArray(p.tags) ? p.tags : []))
    .map((t: string) => /^drop-end:\s*(\d{4}-\d{2}-\d{2})$/.exec(String(t).trim())?.[1])
    .filter(Boolean)
    .map((d) => new Date(`${d}T23:59:59+01:00`).getTime())
    .filter((t) => t > Date.now());
  return times.length ? Math.min(...times) : null;
};
