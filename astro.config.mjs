// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { unified } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

export default defineConfig({
  // Change this when you move to a custom domain.
  site: 'https://arnupretorius.github.io',
  trailingSlash: 'ignore',
  integrations: [mdx(), sitemap()],
  markdown: {
    // remark/rehype pipeline so posts can use $inline$ and $$display$$ maths.
    processor: unified({
      remarkPlugins: [remarkMath],
      rehypePlugins: [rehypeKatex],
    }),
    // Code colours come from CSS variables in global.css, so they follow the theme.
    shikiConfig: { theme: 'css-variables' },
  },
});
