// Biomorphs: tree-like creatures grown from nine genes by one recursive rule,
// after the program Richard Dawkins describes in The Blind Watchmaker (1986).
//
// Genes 1–8 set the x and y steps of eight drawing directions (mirrored, so
// every creature is left–right symmetric). Gene 9 sets the depth: how many
// times the tree branches. Each branch splits in two, one direction to the
// left and one to the right, and each generation of branches is one unit
// shorter than the last.

export type Genome = number[]; // [g1 … g8, depth]
export type Segment = [number, number, number, number];

export const GENE_MIN = -9;
export const GENE_MAX = 9;
export const DEPTH_MIN = 1;
export const DEPTH_MAX = 8;

/** A single upright twig: the simplest creature worth looking at. */
export const TWIG: Genome = [1, 1, 1, -1, -1, 0, 1, 1, 1];

/** Grow a genome into its body: a list of line segments (y points down). */
export function develop(g: Genome): Segment[] {
  const dx = new Array(8).fill(0);
  const dy = new Array(8).fill(0);
  dx[3] = g[0]; dx[4] = g[1]; dx[5] = g[2];
  dx[1] = -dx[3]; dx[0] = -dx[4]; dx[7] = -dx[5];
  dy[2] = g[3]; dy[3] = g[4]; dy[4] = g[5]; dy[5] = g[6]; dy[6] = g[7];
  dy[0] = dy[4]; dy[1] = dy[3]; dy[7] = dy[5];

  const segs: Segment[] = [];
  const grow = (x: number, y: number, length: number, dir: number) => {
    dir = ((dir % 8) + 8) % 8;
    const x2 = x + length * dx[dir];
    const y2 = y + length * dy[dir];
    segs.push([x, y, x2, y2]);
    if (length > 0) {
      grow(x2, y2, length - 1, dir - 1);
      grow(x2, y2, length - 1, dir + 1);
    }
  };
  grow(0, 0, g[8], 2);
  return segs;
}

export function bounds(segs: Segment[]) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [a, b, c, d] of segs) {
    x0 = Math.min(x0, a, c); x1 = Math.max(x1, a, c);
    y0 = Math.min(y0, b, d); y1 = Math.max(y1, b, d);
  }
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 };
}

export interface Mutation { gene: number; from: number; to: number }

/** Eight offspring, each differing from the parent by +1 or −1 in one gene. */
export function litter(parent: Genome, size = 8, rand = Math.random): { child: Genome; mutation: Mutation }[] {
  const options: Mutation[] = [];
  parent.forEach((v, gene) => {
    const lo = gene === 8 ? DEPTH_MIN : GENE_MIN;
    const hi = gene === 8 ? DEPTH_MAX : GENE_MAX;
    for (const step of [-1, 1]) if (v + step >= lo && v + step <= hi) options.push({ gene, from: v, to: v + step });
  });
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return options.slice(0, size).map((m) => {
    const child = parent.slice();
    child[m.gene] = m.to;
    return { child, mutation: m };
  });
}

export function randomGenome(rand = Math.random): Genome {
  const g = Array.from({ length: 8 }, () => Math.round(rand() * 10 - 5));
  g.push(4 + Math.floor(rand() * 4));
  return g;
}

/** Pixel-perfect line (Bresenham), so creatures look drawn on an old screen. */
function line(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number) {
  let dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    ctx.fillRect(x0, y0, 1, 1);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}

/** Scale that fits every body in `bodies` into a square of `size` pixels. */
export function fitScale(bodies: Segment[][], size: number, pad = 3, max = 6) {
  let extent = 0;
  for (const s of bodies) { const b = bounds(s); extent = Math.max(extent, b.w, b.h); }
  return Math.min(max, (size - 2 * pad - 1) / Math.max(extent, 1e-9));
}

/** Draw one body centred in a size×size canvas region at (ox, oy). */
export function drawBody(ctx: CanvasRenderingContext2D, segs: Segment[], scale: number, size: number, ox = 0, oy = 0) {
  const b = bounds(segs);
  const cx = ox + size / 2 - ((b.x0 + b.x1) / 2) * scale;
  const cy = oy + size / 2 - ((b.y0 + b.y1) / 2) * scale;
  for (const [a, bb, c, d] of segs) {
    line(ctx, Math.round(cx + a * scale), Math.round(cy + bb * scale), Math.round(cx + c * scale), Math.round(cy + d * scale));
  }
}

/** Simple, automatic "selectors" for letting the computer do the choosing. */
export const SELECTORS: Record<string, (segs: Segment[]) => number> = {
  taller: (s) => { const b = bounds(s); return b.h - 0.5 * b.w; },
  wider: (s) => { const b = bounds(s); return b.w - 0.5 * b.h; },
  bushier: (s) => s.reduce((t, [a, b, c, d]) => t + Math.hypot(c - a, d - b), 0),
  random: () => Math.random(),
};
