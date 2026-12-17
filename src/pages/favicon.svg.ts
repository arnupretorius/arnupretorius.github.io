// The favicon: a tiny sunflower head, generated at build time.
import { phyllotaxis, toPath } from '../lib/pixel';

export function GET() {
  const N = 32;
  const seeds = phyllotaxis(N, { c: 1.12, hole: 3 });
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${N} ${N}" shape-rendering="crispEdges">` +
    `<rect width="${N}" height="${N}" rx="7" fill="#0e0f0c"/>` +
    `<path fill="#d9a646" d="${toPath(seeds)}"/>` +
    `<path fill="#e8e3d3" d="M14 14h2v2h-2z"/>` +
    `</svg>`;
  return new Response(svg, { headers: { 'Content-Type': 'image/svg+xml' } });
}
