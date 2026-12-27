// Build the self-contained promo page (promo.html) from promo-src.
// All fonts, equipment icons and the favicon are inlined as data URIs.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'promo-src');
const read = (p) => fs.readFileSync(p);
const readText = (p) => fs.readFileSync(p, 'utf8');

const FONTS = {
  'manrope-variable': 'manrope-variable.woff2',
  'instrument-serif-regular': 'instrument-serif-regular.woff2',
  'instrument-serif-italic': 'instrument-serif-italic.woff2',
  'noto-serif-sc-900': 'noto-serif-sc-900.woff2',
};

let css = readText(path.join(src, 'style.css'));
for (const [token, file] of Object.entries(FONTS)) {
  const b64 = read(path.join(src, 'assets', 'fonts', file)).toString('base64');
  const marker = `@@FONT:${token}@@`;
  if (!css.includes(marker)) throw new Error(`Missing font token in style.css: ${marker}`);
  css = css.split(marker).join(b64);
}

let html = readText(path.join(src, 'template.html'));
html = html.replace('@@STYLE@@', () => css);
html = html.replace('@@SCRIPT@@', () => readText(path.join(src, 'app.js')));

const favicon = read(path.join(src, 'assets', 'favicon.svg')).toString('base64');
html = html.split('@@FAVICON@@').join(`data:image/svg+xml;base64,${favicon}`);

const iconDir = path.join(src, 'assets', 'icons');
const iconFiles = fs.readdirSync(iconDir).filter((f) => f.endsWith('.svg'));
for (const file of iconFiles) {
  const name = file.replace(/\.svg$/, '');
  const b64 = read(path.join(iconDir, file)).toString('base64');
  html = html.split(`@@ICON:${name}@@`).join(`data:image/svg+xml;base64,${b64}`);
}

const leftover = [...new Set(html.match(/@@[A-Z]+(?::[\w-]+)?@@/g) || [])];
if (leftover.length) throw new Error(`Unresolved tokens: ${leftover.join(', ')}`);

const outArgIndex = process.argv.indexOf('--out');
const out = outArgIndex > -1 ? path.resolve(process.argv[outArgIndex + 1]) : path.join(root, 'promo.html');
fs.writeFileSync(out, html, 'utf8');
console.log(`Built ${path.relative(root, out)} (${(Buffer.byteLength(html) / 1024).toFixed(1)} KB)`);
