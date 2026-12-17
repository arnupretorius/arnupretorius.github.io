# arnupretorius.github.io

Personal site: CV (with PDF download) and blog. Built with [Astro](https://astro.build), deployed to GitHub Pages by a GitHub Action.

## Run it

```sh
npm install
npm run dev       # http://localhost:4321, live reload
npm run build     # builds cv.pdf, then the site into dist/
npm run preview   # serve dist/ locally
npm run check     # type-check
```

Requires Node ≥ 22.23.

## Where things live

| To change…                   | Edit                                                       |
| ---------------------------- | ---------------------------------------------------------- |
| CV content (web **and** PDF) | `src/data/cv.yaml`                                         |
| CV PDF layout                | `cv/cv.typ` (Typst; built by `scripts/build-cv-pdf.mjs`)   |
| Blog posts                   | `src/content/blog/*.md` or `*.mdx`                         |
| Navigation                   | `src/lib/site.ts`                                          |
| Colours, type, spacing       | `src/styles/global.css` (CSS variables at the top)         |
| Home page                    | `src/pages/index.astro`                                    |

### Writing a post

Create `src/content/blog/my-post.md`:

```md
---
title: My post
description: One sentence that appears in lists and link previews.
date: 2027-01-15
tags: [rl]
draft: true   # visible in `npm run dev`, hidden from the built site
---

Text. Inline maths $e^{i\pi} + 1 = 0$, display maths with $$…$$.
```

Because maths is switched on, write dollar amounts as `\$100` (a bare `$` pair is read as maths).

Use `.mdx` when a post needs interactive components (that's also the route for future research pages). Interactive figures live in `src/components/blog/` and are imported at the top of the post; see `src/content/blog/golden-angle.mdx` for a worked example.

Series: add `series: { id: search, part: 3 }` to a post's frontmatter to give it the series map at the top and a "next in the series" link at the bottom. Series are defined in `src/lib/series.ts`; unpublished parts show as "coming soon".

Optional frontmatter for link previews: `image: ../../assets/blog/my-cover.png` (1200×630) and `imageAlt: …`. Posts without one fall back to the headshot.

### The CV PDF

`npm run build` and `npm run dev` regenerate `public/cv.pdf` from `src/data/cv.yaml`, so the web CV and the PDF never drift apart. `npm run cv:pdf` rebuilds just the PDF.

## Design notes

- **Type:** Departure Mono (pixel font, SIL OFL, self-hosted in `public/fonts`) for headings and labels; the visitor's system book serif for body text, so no body font is downloaded.
- **Motifs:** the home page iris is Vogel's sunflower model (click it to try other divergence angles); the blog header is the logistic map's bifurcation diagram; the logo and footer mark are the Fibonacci tiling; CV sections are numbered 1 1 2 3 5 8 13.
- **Themes:** night by default, day when the visitor's system is in light mode.
- **Weight:** the home page is about 4 KB of HTML, 10 KB of CSS and one 22 KB font, plus a small inline script for the iris.

## Deploying

The workflow in `.github/workflows/deploy.yml` builds and publishes on every push to `master`.
One-time setup: **Settings → Pages → Build and deployment → Source: GitHub Actions**.

### Custom domain (later)

1. Add the domain under Settings → Pages and set the DNS records GitHub shows.
2. Change `site` in `astro.config.mjs` and the URL in `public/robots.txt` and `scripts/build-cv-pdf.mjs`.
