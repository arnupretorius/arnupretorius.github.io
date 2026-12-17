/**
 * Tiny pixel-art helpers. Everything here runs at build time and produces
 * crisp SVG paths, so the decorations cost no JavaScript in the browser.
 */

export type Pixel = [number, number];

const key = (x: number, y: number) => `${x},${y}`;

/** Merge pixels into horizontal runs and emit one compact SVG path. */
export function toPath(pixels: Iterable<Pixel>): string {
  const rows = new Map<number, number[]>();
  const seen = new Set<string>();
  for (const [x, y] of pixels) {
    const k = key(x, y);
    if (seen.has(k)) continue;
    seen.add(k);
    if (!rows.has(y)) rows.set(y, []);
    rows.get(y)!.push(x);
  }
  let d = '';
  for (const [y, xs] of [...rows.entries()].sort((a, b) => a[0] - b[0])) {
    xs.sort((a, b) => a - b);
    let start = xs[0];
    let prev = xs[0];
    for (let i = 1; i <= xs.length; i++) {
      const x = xs[i];
      if (x === prev + 1) { prev = x; continue; }
      const len = prev - start + 1;
      d += `M${start} ${y}h${len}v1h-${len}z`;
      start = prev = x;
    }
  }
  return d;
}

/** Pixels from ASCII art: any of `on` characters becomes a pixel. */
export function fromRows(rows: string[], on = '#'): { pixels: Pixel[]; w: number; h: number } {
  const pixels: Pixel[] = [];
  rows.forEach((row, y) => [...row].forEach((c, x) => { if (on.includes(c)) pixels.push([x, y]); }));
  return { pixels, w: Math.max(...rows.map((r) => r.length)), h: rows.length };
}

/**
 * The Fibonacci tiling (1, 1, 2, 3, 5, 8) with its quarter-circle spiral,
 * rasterised at `u` pixels per unit. Returns the square outlines and the
 * spiral as separate pixel sets so they can take different colours.
 */
export function fibonacciSpiral(u = 3) {
  const sizes = [1, 1, 2, 3, 5, 8];
  type Dir = 'right' | 'up' | 'left' | 'down';
  const cycle: Dir[] = ['right', 'up', 'left', 'down'];
  const squares: { x: number; y: number; s: number; dir: Dir }[] = [{ x: 0, y: 0, s: 1, dir: 'down' }];
  const box = { x0: 0, y0: 0, x1: 1, y1: 1 };
  for (let i = 1; i < sizes.length; i++) {
    const s = sizes[i];
    const dir = cycle[(i - 1) % 4];
    let x = 0, y = 0;
    if (dir === 'right') { x = box.x1; y = box.y0; box.x1 += s; }
    if (dir === 'up') { x = box.x0; y = box.y0 - s; box.y0 -= s; }
    if (dir === 'left') { x = box.x0 - s; y = box.y0; box.x0 -= s; }
    if (dir === 'down') { x = box.x0; y = box.y1; box.y1 += s; }
    squares.push({ x, y, s, dir });
  }
  const W = (box.x1 - box.x0) * u;
  const H = (box.y1 - box.y0) * u;
  const clampX = (v: number) => Math.min(W - 1, Math.max(0, v));
  const clampY = (v: number) => Math.min(H - 1, Math.max(0, v));

  const outline: Pixel[] = [];
  const spiral: Pixel[] = [];
  // Arc centre (as a corner of the square) and angle range for each placement.
  const arc: Record<Dir, { cx: 0 | 1; cy: 0 | 1; a0: number; a1: number }> = {
    right: { cx: 0, cy: 0, a0: 0, a1: 90 },
    up: { cx: 0, cy: 1, a0: -90, a1: 0 },
    left: { cx: 1, cy: 1, a0: 180, a1: 270 },
    down: { cx: 1, cy: 0, a0: 90, a1: 180 },
  };
  for (const sq of squares) {
    const px = (sq.x - box.x0) * u;
    const py = (sq.y - box.y0) * u;
    const side = sq.s * u;
    for (let i = 0; i <= side; i++) {
      outline.push([clampX(px + i), clampY(py)], [clampX(px + i), clampY(py + side)]);
      outline.push([clampX(px), clampY(py + i)], [clampX(px + side), clampY(py + i)]);
    }
    const a = arc[sq.dir];
    const cx = px + a.cx * side;
    const cy = py + a.cy * side;
    const steps = Math.max(8, side * 4);
    for (let i = 0; i <= steps; i++) {
      const t = ((a.a0 + ((a.a1 - a.a0) * i) / steps) * Math.PI) / 180;
      spiral.push([clampX(Math.round(cx + side * Math.cos(t))), clampY(Math.round(cy + side * Math.sin(t)))]);
    }
  }
  return { outline, spiral, w: W, h: H };
}

/** Vogel's model of a sunflower head: seed k sits at r = c·√k, θ = k·angle. */
export function phyllotaxis(size: number, { c = 1, angle = 137.508, hole = 0 } = {}) {
  const pixels: (Pixel & { k?: number })[] = [];
  const mid = (size - 1) / 2;
  const R = size / 2 - 0.5;
  for (let k = 0; ; k++) {
    const r = c * Math.sqrt(k);
    if (r > R) break;
    if (r < hole) continue;
    const t = (k * angle * Math.PI) / 180;
    pixels.push([Math.round(mid + r * Math.cos(t)), Math.round(mid + r * Math.sin(t))]);
  }
  return pixels;
}
