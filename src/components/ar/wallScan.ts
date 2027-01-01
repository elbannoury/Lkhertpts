/**
 * Decides when we really have a wall. Fed one hit-test result per camera frame.
 * A wall is accepted only after many vertical hits that lie on one same plane, seen while the
 * phone moved a little (that movement is what lets the phone measure distance correctly).
 */
export type Vec = [number, number, number];
export interface Hit { point: Vec; normal: Vec }
export interface Wall { normal: Vec; point: Vec } // any point on the plane + its outward normal
export type Hint = 'search' | 'not-wall' | 'move' | 'hold' | 'ready';

export const NEEDED = 45; // consistent vertical hits
export const TRAVEL = 0.12; // metres the phone must move while scanning

const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const norm = (a: Vec): Vec => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mean = (v: Vec[]): Vec => [0, 1, 2].map((i) => v.reduce((s, p) => s + p[i], 0) / v.length) as Vec;

export const isVertical = (n: Vec) => Math.abs(n[1]) < 0.25;

export class WallScan {
  private hits: Hit[] = [];
  private camMin: Vec | null = null;
  private camMax: Vec | null = null;
  private misses = 0;
  wall: Wall | null = null;

  reset() { this.hits = []; this.camMin = this.camMax = null; this.misses = 0; this.wall = null; }

  /** 0..1 for the progress bar */
  get progress() {
    if (this.wall) return 1;
    return Math.min(0.99, 0.65 * Math.min(1, this.hits.length / NEEDED) + 0.35 * Math.min(1, this.travel / TRAVEL));
  }

  private get travel() {
    return this.camMin && this.camMax ? Math.hypot(...sub(this.camMax, this.camMin)) : 0;
  }

  update(hit: Hit | null, camera: Vec): Hint {
    if (this.wall) return 'ready';
    if (!hit || !isVertical(hit.normal)) {
      // short dropouts are normal; a long one means the visitor looked away
      if (++this.misses > 20) this.reset();
      return hit ? 'not-wall' : 'search';
    }
    this.misses = 0;
    if (this.hits.length) {
      const n = norm(mean(this.hits.map((h) => h.normal)));
      const p = mean(this.hits.map((h) => h.point));
      // another surface (different angle or depth): start again on this one
      if (dot(n, hit.normal) < 0.96 || Math.abs(dot(sub(hit.point, p), n)) > 0.05) this.reset();
    }
    this.hits.push(hit);
    if (this.hits.length > 90) this.hits.shift();
    this.camMin = (this.camMin ? this.camMin.map((v, i) => Math.min(v, camera[i])) : [...camera]) as Vec;
    this.camMax = (this.camMax ? this.camMax.map((v, i) => Math.max(v, camera[i])) : [...camera]) as Vec;

    if (this.hits.length < NEEDED) return 'hold';
    if (this.travel < TRAVEL) return 'move';
    const n = mean(this.hits.map((h) => h.normal));
    this.wall = { normal: norm([n[0], 0, n[2]]), point: mean(this.hits.map((h) => h.point)) };
    return 'ready';
  }
}

/** Where the ray from the camera meets the scanned wall, or null when not looking at it. */
export function aimAt(wall: Wall, origin: Vec, direction: Vec): Vec | null {
  const facing = dot(direction, wall.normal);
  if (Math.abs(facing) < 0.2) return null;
  const t = dot(sub(wall.point, origin), wall.normal) / facing;
  if (t < 0.3 || t > 8) return null;
  return [origin[0] + direction[0] * t, origin[1] + direction[1] * t, origin[2] + direction[2] * t];
}
