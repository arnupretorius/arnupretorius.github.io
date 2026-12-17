import type { Post } from './posts';

// Multi-part series. Posts join one with `series: { id, part }` in their frontmatter.
// Parts that aren't published yet show as "coming soon", so later titles stay hidden.
export const SERIES: Record<string, { title: string; blurb: string; total: number }> = {
  search: {
    title: 'Search',
    blurb: 'A series on how simple steps, taken one at a time, find remarkable things.',
    total: 6,
  },
};

/** The parts of a series, in order; missing (unpublished) parts are undefined. */
export function seriesParts(posts: Post[], id: string): (Post | undefined)[] {
  const s = SERIES[id];
  if (!s) return [];
  return Array.from({ length: s.total }, (_, i) =>
    posts.find((p) => p.data.series?.id === id && p.data.series.part === i + 1),
  );
}
