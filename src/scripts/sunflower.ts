// Shared helpers for the interactive sunflower figures.

/** The golden angle in degrees: 360° / φ² ≈ 137.508°. */
export const GOLDEN = 180 * (3 - Math.sqrt(5));

export const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Theme colours, read from the CSS variables so figures follow light/dark. */
export function palette() {
  const css = getComputedStyle(document.documentElement);
  const v = (name: string) => css.getPropertyValue(name).trim();
  return { fg: v('--fg'), muted: v('--muted'), faint: v('--faint'), gold: v('--gold'), moss: v('--moss'), bg: v('--bg') };
}

/** Redraw on light/dark switches. */
export function onThemeChange(fn: () => void) {
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', fn);
}

/** Run `fn` once, the first time `el` scrolls into view. */
export function onFirstVisible(el: Element, fn: () => void) {
  if (!('IntersectionObserver' in window)) return fn();
  const io = new IntersectionObserver((entries) => {
    if (entries.some((e) => e.isIntersecting)) { io.disconnect(); fn(); }
  }, { threshold: 0.35 });
  io.observe(el);
}

/** Vogel's model: seed k at radius c·√k and angle k·θ, on an N×N pixel canvas. */
export function drawSunflower(
  ctx: CanvasRenderingContext2D,
  N: number,
  opts: { angle: number; c: number; hole?: number; upto?: number; color: (k: number, r: number, R: number) => string },
) {
  const mid = (N - 1) / 2;
  const R = mid - 0.5;
  ctx.clearRect(0, 0, N, N);
  const max = opts.upto ?? Infinity;
  for (let k = 0; k <= max; k++) {
    const r = opts.c * Math.sqrt(k);
    if (r > R) break;
    if (r < (opts.hole ?? 0)) continue;
    const t = (k * opts.angle * Math.PI) / 180;
    ctx.fillStyle = opts.color(k, r, R);
    ctx.fillRect(Math.round(mid + r * Math.cos(t)), Math.round(mid + r * Math.sin(t)), 1, 1);
  }
}

/** Number of seeds that fit on an N×N canvas at spacing c. */
export const seedCount = (N: number, c: number) => Math.floor((((N - 1) / 2 - 0.5) / c) ** 2);

/** Animate a 0→1 progress value over `ms`, calling `frame(p)`; instant if motion is reduced. */
export function animate(ms: number, frame: (p: number) => void): () => void {
  if (reduceMotion()) { frame(1); return () => {}; }
  let id = 0;
  const t0 = performance.now();
  const step = (now: number) => {
    const p = Math.min(1, (now - t0) / ms);
    frame(1 - (1 - p) ** 3);
    if (p < 1) id = requestAnimationFrame(step);
  };
  id = requestAnimationFrame(step);
  return () => cancelAnimationFrame(id);
}
