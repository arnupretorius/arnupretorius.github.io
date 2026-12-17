import { parse } from 'yaml';
import raw from '../data/cv.yaml?raw';

export interface Link { label: string; url: string }
export interface Item {
  role?: string; org?: string; place?: string; start?: string; end?: string;
  notes?: string[]; degree?: string; thesis?: string; advisors?: string; url?: string;
}
export interface Entry { year: string; what: string }
export interface Software { name: string; url: string; blurb: string; selected?: number }
export interface Publication {
  title: string;
  authors: string[];
  venue: string;
  year: number;
  kind: 'conference' | 'journal' | 'workshop' | 'preprint' | 'thesis' | 'patent';
  note?: string;
  /** Rank on the home page (1 first); leave out to keep it CV-only. */
  selected?: number;
  links?: { arxiv?: string; code?: string; doi?: string; pdf?: string };
}
export interface CV {
  name: string; role: string; org: string; location?: string; email?: string;
  links: Link[]; tagline: string; summary: string; interests: string[];
  experience: Item[]; education: Item[]; software: Software[];
  awards: Entry[]; talks: Entry[]; service: Entry[];
  publications: Publication[];
}

export const cv = parse(raw) as CV;

/** The name to highlight in author lists. */
export const SELF = cv.name;

export function span(start?: string, end?: string): string {
  if (!start) return end ?? '';
  if (!end || end === start) return start;
  return `${start}–${end}`;
}

export function byYear(pubs: Publication[]): [number, Publication[]][] {
  const groups = new Map<number, Publication[]>();
  for (const p of pubs) {
    if (!groups.has(p.year)) groups.set(p.year, []);
    groups.get(p.year)!.push(p);
  }
  return [...groups.entries()].sort((a, b) => b[0] - a[0]);
}

function picked<T extends { selected?: number }>(items: T[]): T[] {
  return items.filter((x) => x.selected).sort((a, b) => a.selected! - b.selected!);
}

export const selectedPublications = picked(cv.publications);
export const selectedSoftware = picked(cv.software);
