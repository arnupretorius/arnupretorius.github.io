// Builds public/cv.pdf from src/data/cv.yaml using the Typst template in cv/cv.typ.
// Runs automatically before `npm run dev` and `npm run build`.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeCompiler } from '@myriaddreamin/typst-ts-node-compiler';
import { fibonacciSpiral, toPath } from '../src/lib/pixel.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'public', 'cv.pdf');

// The Fibonacci mark, as an SVG the template can place in the header.
const f = fibonacciSpiral(3);
fs.mkdirSync(path.join(root, 'cv', 'build'), { recursive: true });
fs.writeFileSync(
  path.join(root, 'cv', 'build', 'fib.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f.w} ${f.h}" shape-rendering="crispEdges">` +
    `<path fill="#cdc5ae" d="${toPath(f.outline)}"/><path fill="#8c620e" d="${toPath(f.spiral)}"/></svg>`,
);

const compiler = NodeCompiler.create({
  workspace: root,
  fontArgs: [{ fontPaths: [path.join(root, 'cv', 'fonts')] }],
});

const args = {
  mainFilePath: path.join(root, 'cv', 'cv.typ'),
  inputs: {
    site: 'arnupretorius.github.io',
    updated: new Date().toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }),
  },
};

const result = compiler.compile(args);
if (result.hasError() || !result.result) {
  result.printErrors();
  console.error('✗ cv.pdf: Typst compile failed');
  process.exit(1);
}
const pdf = compiler.pdf(result.result);
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, pdf);
console.log(`✓ cv.pdf (${result.result.numOfPages} pages, ${(pdf.length / 1024).toFixed(0)} KB)`);
