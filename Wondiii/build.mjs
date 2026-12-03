// Build:  node build.mjs   ->  dist/index.html (host anywhere) and dist/page.html (artifact body)
import { createRequire } from 'module';
const { build } = createRequire(import.meta.url)('esbuild');
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
const r = await build({ entryPoints: ['src/app.jsx'], loader: { '.jpg': 'dataurl' }, nodePaths: (process.env.NODE_PATH || '').split(':').filter(Boolean), bundle: true, minify: true, write: false, format: 'iife', jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' }, legalComments: 'inline' });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const css = readFileSync('src/styles.css', 'utf8');
const head = `<title>Wonderful-Grace's Birthday Gift</title>
<meta name="theme-color" content="#150a27">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Great+Vibes&family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600&family=Outfit:wght@300;400;500&display=swap">
<style>${css}</style>`;
const body = `<div id="root"></div>\n<noscript>Please turn on JavaScript to open your birthday surprise.</noscript>\n<script>${js}</script>`;
mkdirSync('dist', { recursive: true });
writeFileSync('dist/page.html', `${head}\n${body}\n`);
writeFileSync('dist/index.html', `<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n${head}\n</head>\n<body>\n${body}\n</body>\n</html>\n`);
console.log('built', (js.length / 1024 | 0) + ' kB js');
