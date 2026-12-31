/** Finding the painting inside a product photo, and flattening it. */
export type Point = [number, number]; // fractions of the image, 0..1
export type Quad = [Point, Point, Point, Point]; // top-left, top-right, bottom-right, bottom-left

export const FULL: Quad = [[0, 0], [1, 0], [1, 1], [0, 1]];
const TAG = /^ar-crop:\s*([\d./]+)$/;

/** The owner's saved corners, stored as a product tag: ar-crop:x1/y1/x2/y2/x3/y3/x4/y4 (percent). */
export const quadFromTags = (tags: unknown): Quad | null => {
  const list = Array.isArray(tags) ? tags : String(tags || '').split(',');
  for (const t of list) {
    const n = TAG.exec(String(t).trim())?.[1].split('/').map(Number);
    if (n?.length === 8 && n.every((v) => v >= 0 && v <= 100)) {
      return [0, 2, 4, 6].map((i) => [n[i] / 100, n[i + 1] / 100]) as Quad;
    }
  }
  return null;
};

export const quadToTag = (q: Quad) => `ar-crop:${q.flat().map((v) => +(v * 100).toFixed(1)).join('/')}`;

export const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((ok, fail) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => ok(img);
    img.onerror = () => fail(new Error('image'));
    img.src = src;
  });

/**
 * Looks for a framed rectangle hanging on a calm wall: four straight edges, a shape close to
 * one of the sizes on sale, and little detail just outside it. Returns null when unsure, so a
 * flat artwork file is used whole.
 */
export function findPainting(img: HTMLImageElement, sizes: { w: number; h: number }[]): Quad | null {
  const k = 360 / Math.max(img.naturalWidth, img.naturalHeight);
  const W = Math.round(img.naturalWidth * k), H = Math.round(img.naturalHeight * k);
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, W, H);
  const px = ctx.getImageData(0, 0, W, H).data;

  const V = new Uint8Array(W * H), Hz = new Uint8Array(W * H);
  const diff = (a: number, b: number) => Math.max(Math.abs(px[a] - px[b]), Math.abs(px[a + 1] - px[b + 1]), Math.abs(px[a + 2] - px[b + 2]));
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = (y * W + x) * 4;
    if (diff(i - 4, i + 4) > 28) V[y * W + x] = 1;
    if (diff(i - W * 4, i + W * 4) > 28) Hz[y * W + x] = 1;
  }
  // running totals along each column / row, tolerant to one pixel of wobble
  const colSum = new Int32Array(W * (H + 1)), rowSum = new Int32Array((W + 1) * H);
  for (let x = 1; x < W - 1; x++) for (let y = 0; y < H; y++) {
    const i = y * W + x;
    colSum[(y + 1) * W + x] = colSum[y * W + x] + (V[i - 1] | V[i] | V[i + 1]);
  }
  for (let y = 1; y < H - 1; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    rowSum[y * (W + 1) + x + 1] = rowSum[y * (W + 1) + x] + (Hz[i - W] | Hz[i] | Hz[i + W]);
  }
  const down = (x: number, y1: number, y2: number) => (colSum[y2 * W + x] - colSum[y1 * W + x]) / (y2 - y1);
  const across = (y: number, x1: number, x2: number) => (rowSum[y * (W + 1) + x2] - rowSum[y * (W + 1) + x1]) / (x2 - x1);

  // strongest candidate lines: the longest unbroken edge in each column / row
  const lines = (n: number, m: number, at: (line: number, pos: number) => number) => {
    const out: { i: number; run: number }[] = [];
    for (let i = 2; i < n - 2; i++) {
      let run = 0, best = 0, gap = 0;
      for (let j = 0; j < m; j++) {
        if (at(i, j)) { run += 1 + gap; gap = 0; if (run > best) best = run; }
        else if (run && gap < 2) gap++;
        else { run = 0; gap = 0; }
      }
      if (best > m * 0.1) out.push({ i, run: best });
    }
    out.sort((a, b) => b.run - a.run);
    const picked: number[] = [];
    for (const l of out) {
      if (picked.every((p) => Math.abs(p - l.i) > 2)) picked.push(l.i);
      if (picked.length === 36) break;
    }
    return picked.sort((a, b) => a - b);
  };
  const xs = lines(W, H, (x, y) => V[y * W + x] | V[y * W + x + 1]);
  const ys = lines(H, W, (y, x) => Hz[y * W + x] | Hz[(y + 1) * W + x]);

  // how busy a thin band just outside the rectangle is
  const clutter = (x1: number, y1: number, x2: number, y2: number) => {
    let hits = 0, total = 0;
    const probe = (x: number, y: number) => {
      if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) return;
      total++; hits += V[y * W + x] | Hz[y * W + x];
    };
    for (let d = 7; d <= 13; d += 2) {
      for (let x = x1; x <= x2; x += 3) { probe(x, y1 - d); probe(x, y2 + d); }
      for (let y = y1; y <= y2; y += 3) { probe(x1 - d, y); probe(x2 + d, y); }
    }
    return total ? hits / total : 1;
  };

  const ratios = sizes.map((s) => Math.min(s.w, s.h) / Math.max(s.w, s.h));
  let best: { score: number; box: number[] } | null = null;
  for (let a = 0; a < xs.length; a++) for (let b = a + 1; b < xs.length; b++) {
    const x1 = xs[a], x2 = xs[b], w = x2 - x1;
    if (w < W * 0.12) continue;
    for (let p = 0; p < ys.length; p++) for (let q = p + 1; q < ys.length; q++) {
      const y1 = ys[p], y2 = ys[q], h = y2 - y1;
      if (h < H * 0.12) continue;
      const area = (w * h) / (W * H);
      if (area < 0.04 || area > 0.82) continue;
      const shape = Math.min(w, h) / Math.max(w, h);
      const off = Math.min(1, ...ratios.map((r) => Math.abs(shape - r) / r), Math.abs(shape - 1));
      if (off > 0.16) continue;
      const sides = [down(x1, y1, y2), down(x2, y1, y2), across(y1, x1, x2), across(y2, x1, x2)];
      const weakest = Math.min(...sides);
      if (weakest < 0.72) continue;
      const calm = 1 - clutter(x1, y1, x2, y2);
      if (calm < 0.78) continue;
      const mean = (sides[0] + sides[1] + sides[2] + sides[3]) / 4;
      const score = mean * mean * Math.pow(calm, 3) * Math.pow(area, 0.35) * (1 - off);
      if (!best || score > best.score) best = { score, box: [x1, y1, x2, y2] };
    }
  }
  if (!best) return null;
  const [x1, y1, x2, y2] = best.box;
  const l = (x1 + 0.5) / W, r = (x2 + 0.5) / W, t = (y1 + 0.5) / H, b = (y2 + 0.5) / H;
  return [[l, t], [r, t], [r, b], [l, b]];
}

/** Straightens the four corners into a flat picture (handles photos taken at an angle). */
export function flatten(img: HTMLImageElement, quad: Quad, maxPx = 2048): HTMLCanvasElement {
  const P = quad.map(([x, y]) => [x * img.naturalWidth, y * img.naturalHeight]);
  const len = (a: number, b: number) => Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]);
  let w = Math.max(len(0, 1), len(3, 2)), h = Math.max(len(0, 3), len(1, 2));
  const k = Math.min(1, maxPx / Math.max(w, h));
  w = Math.max(2, Math.round(w * k)); h = Math.max(2, Math.round(h * k));
  const out = document.createElement('canvas');
  out.width = w; out.height = h;
  const o = out.getContext('2d')!;

  const square = P[0][1] === P[1][1] && P[2][1] === P[3][1] && P[0][0] === P[3][0] && P[1][0] === P[2][0];
  if (square) {
    o.drawImage(img, P[0][0], P[0][1], P[1][0] - P[0][0], P[3][1] - P[0][1], 0, 0, w, h);
    return out;
  }

  // perspective mapping from the unit square to the four corners
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = P;
  const dx1 = x1 - x2, dx2 = x3 - x2, sx = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, sy = y0 - y1 + y2 - y3;
  const den = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / den, hh = (dx1 * sy - sx * dy1) / den;
  const a = x1 - x0 + g * x1, b = x3 - x0 + hh * x3, d = y1 - y0 + g * y1, e = y3 - y0 + hh * y3;

  const srcK = Math.min(1, 3000 / Math.max(img.naturalWidth, img.naturalHeight));
  const sc = document.createElement('canvas');
  sc.width = Math.round(img.naturalWidth * srcK); sc.height = Math.round(img.naturalHeight * srcK);
  const sctx = sc.getContext('2d', { willReadFrequently: true })!;
  sctx.drawImage(img, 0, 0, sc.width, sc.height);
  const src = sctx.getImageData(0, 0, sc.width, sc.height).data;
  const dst = o.createImageData(w, h);
  for (let j = 0; j < h; j++) {
    const v = (j + 0.5) / h;
    for (let i = 0; i < w; i++) {
      const u = (i + 0.5) / w, z = g * u + hh * v + 1;
      const X = Math.max(0, Math.min(sc.width - 1.001, ((a * u + b * v + x0) / z) * srcK));
      const Y = Math.max(0, Math.min(sc.height - 1.001, ((d * u + e * v + y0) / z) * srcK));
      const xi = X | 0, yi = Y | 0, fx = X - xi, fy = Y - yi;
      const n = (yi * sc.width + xi) * 4, s = n + sc.width * 4, t = (j * w + i) * 4;
      for (let ch = 0; ch < 3; ch++) {
        dst.data[t + ch] = (src[n + ch] * (1 - fx) + src[n + 4 + ch] * fx) * (1 - fy) + (src[s + ch] * (1 - fx) + src[s + 4 + ch] * fx) * fy;
      }
      dst.data[t + 3] = 255;
    }
  }
  o.putImageData(dst, 0, 0);
  return out;
}
