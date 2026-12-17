// The MIU puzzle (from Douglas Hofstadter's Gödel, Escher, Bach, 1979): a tiny
// formal system. Start from the "axiom" MI and apply four rules:
//   1. if a string ends in I, you may add a U:            MxI  → MxIU
//   2. you may double everything after the M:              Mx   → Mxx
//   3. you may replace any III with U:                     xIIIy → xUy
//   4. you may delete any UU:                              xUUy → xy
// Every string you can reach is a "theorem"; the list of steps is its proof.

export const AXIOM = 'MI';
export const RULES = [
  'add U after a final I',
  'double what follows M',
  'replace III with U',
  'delete UU',
];

export interface Step { to: string; rule: number; at: number }

/** Every string reachable from `s` in one step (optionally capped in length). */
export function moves(s: string, maxLen = Infinity): Step[] {
  const out: Step[] = [];
  if (s.endsWith('I')) out.push({ to: s + 'U', rule: 1, at: s.length - 1 });
  out.push({ to: 'M' + s.slice(1) + s.slice(1), rule: 2, at: 1 });
  for (let i = 1; i + 3 <= s.length; i++) if (s.slice(i, i + 3) === 'III') out.push({ to: s.slice(0, i) + 'U' + s.slice(i + 3), rule: 3, at: i });
  for (let i = 1; i + 2 <= s.length; i++) if (s.slice(i, i + 2) === 'UU') out.push({ to: s.slice(0, i) + s.slice(i + 2), rule: 4, at: i });
  const seen = new Set<string>();
  return out.filter((m) => m.to.length <= maxLen && !seen.has(m.to) && seen.add(m.to));
}

export const count = (s: string, c: string) => s.split(c).length - 1;

/** Edit distance: how many single-letter changes turn a into b. */
export function editDistance(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length];
}

/** Two "intuitions" for how far a string is from a target. */
export const GUIDES: Record<string, { label: string; h: (s: string, t: string) => number; weight: number }> = {
  rough: {
    label: 'rough intuition',
    // compares only how many I's, U's and letters there are
    h: (s, t) => Math.abs(count(s, 'I') - count(t, 'I')) / 3 + Math.abs(count(s, 'U') - count(t, 'U')) / 2 + Math.abs(s.length - t.length) / 4,
    weight: 1,
  },
  sharp: {
    label: 'sharper intuition',
    // compares the strings letter by letter, and knows the I-count rule
    h: (s, t) => editDistance(s, t) + (count(s, 'I') % 3 === count(t, 'I') % 3 ? 0 : 2),
    weight: 3,
  },
};

/** Size of the I-count × U-count grid used to map where a search looked. */
export const GRID = 40;

export interface SearchResult {
  found: boolean;
  looked: number;
  /** Number of steps in the route found (0 if none). */
  steps: number;
  /** The route itself; empty for the blind search, which doesn't keep it. */
  path: string[];
  /** How many words were looked at, by (number of I's, number of U's). */
  hist: Uint32Array;
}

const mark = (hist: Uint32Array, s: string) =>
  hist[Math.min(GRID - 1, count(s, 'U')) * GRID + Math.min(GRID - 1, count(s, 'I'))]++;

/**
 * Breadth-first search: look at everything one step away, then everything two
 * steps away, and so on. Runs in slices so a page can animate the count. To
 * keep memory down it remembers only which words it has seen, layer by layer,
 * not how it reached them.
 */
export function* blindSearch(target: string, { cap = 40, limit = 1_000_000, slice = 4000 } = {}): Generator<number, SearchResult> {
  const seen = new Set<string>([AXIOM]);
  const hist = new Uint32Array(GRID * GRID);
  mark(hist, AXIOM);
  let layer = [AXIOM];
  let depth = 0;
  let work = 0;
  while (layer.length) {
    const next: string[] = [];
    for (const s of layer) {
      if (s === target) return { found: true, looked: seen.size, steps: depth, path: [], hist };
      for (const m of moves(s, cap)) {
        if (!seen.has(m.to)) { seen.add(m.to); mark(hist, m.to); next.push(m.to); }
      }
      if (seen.size >= limit) return { found: false, looked: seen.size, steps: 0, path: [], hist };
      if (++work % slice === 0) yield seen.size;
    }
    layer = next;
    depth++;
  }
  return { found: false, looked: seen.size, steps: 0, path: [], hist };
}

/** Guided (best-first) search: always expand the string the guide likes best. */
export function guidedSearch(target: string, guide: keyof typeof GUIDES, { cap = 40, limit = 200_000 } = {}): SearchResult {
  const { h, weight } = GUIDES[guide];
  const g = new Map<string, number>([[AXIOM, 0]]);
  const parent = new Map<string, string | null>([[AXIOM, null]]);
  const closed = new Set<string>();
  // a simple binary heap on f = g + weight·h
  const heap: [number, string][] = [];
  const push = (f: number, s: string) => {
    heap.push([f, s]);
    for (let i = heap.length - 1; i > 0;) {
      const p = (i - 1) >> 1;
      if (heap[p][0] <= heap[i][0]) break;
      [heap[p], heap[i]] = [heap[i], heap[p]];
      i = p;
    }
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      for (let i = 0; ;) {
        const l = 2 * i + 1, r = l + 1;
        let m = i;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i], heap[m]];
        i = m;
      }
    }
    return top;
  };
  push(weight * h(AXIOM, target), AXIOM);
  while (heap.length) {
    const [, s] = pop();
    if (s === target) {
      const path = trace(parent, s);
      return { found: true, looked: parent.size, steps: path.length - 1, path, hist: histOf(parent.keys()) };
    }
    if (closed.has(s)) continue;
    closed.add(s);
    const gs = g.get(s)!;
    for (const m of moves(s, cap)) {
      const ng = gs + 1;
      if (!g.has(m.to) || ng < g.get(m.to)!) {
        g.set(m.to, ng);
        parent.set(m.to, s);
        push(ng + weight * h(m.to, target), m.to);
      }
    }
    if (parent.size >= limit) break;
  }
  return { found: false, looked: parent.size, steps: 0, path: [], hist: histOf(parent.keys()) };
}

function histOf(words: Iterable<string>) {
  const hist = new Uint32Array(GRID * GRID);
  for (const w of words) mark(hist, w);
  return hist;
}

function trace(parent: Map<string, string | null>, s: string): string[] {
  const path: string[] = [];
  for (let x: string | null = s; x; x = parent.get(x) ?? null) path.unshift(x);
  return path;
}
