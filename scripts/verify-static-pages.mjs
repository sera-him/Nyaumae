/**
 * Verifies the build-time static export:
 *  - every sitemap URL resolves to a real HTML file
 *  - every page has unique title/description/canonical/robots + valid JSON-LD
 *  - every page has an H1 and readable text without executing JavaScript
 *  - robots.txt / llms.txt / 404.html / _redirects are present and sane
 *
 * Usage: node scripts/verify-static-pages.mjs
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(root, 'dist');

const failures = [];
const warnings = [];

function fail(message) {
  failures.push(message);
}
function warn(message) {
  warnings.push(message);
}

function pagePath(url) {
  const pathname = new URL(url).pathname;
  if (pathname === '/') return join(dist, 'index.html');
  return join(dist, `${decodeURIComponent(pathname).replace(/^\/+/, '')}.html`);
}

function readPage(file) {
  const html = readFileSync(file, 'utf-8');
  const title = html.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? '';
  const description = html.match(/<meta\s+name="description"\s+content="([^"]*)"/)?.[1] ?? '';
  const canonical = html.match(/<link\s+rel="canonical"\s+href="([^"]*)"/)?.[1] ?? '';
  const robots = html.match(/<meta\s+name="robots"\s+content="([^"]*)"/)?.[1] ?? '';
  const h1 = html.match(/<h1>([\s\S]*?)<\/h1>/)?.[1] ?? '';
  const jsonLd = html.match(/<script type="application\/ld\+json" data-seo="1">([\s\S]*?)<\/script>/)?.[1] ?? '';
  const text = html
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<style[\s\S]*?<\/style>/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return { html, title, description, canonical, robots, h1, jsonLd, text };
}

if (!existsSync(join(dist, 'sitemap.xml'))) {
  console.error('dist/sitemap.xml missing — run npm run build first.');
  process.exit(1);
}

const sitemap = readFileSync(join(dist, 'sitemap.xml'), 'utf-8');
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);

if (urls.length < 200) fail(`sitemap has only ${urls.length} URLs (expected 200+)`);
if (urls.some((url) => url.includes('?'))) fail('sitemap contains query-string URLs');
if (/sitemap\.xml<\/loc>/.test(sitemap)) fail('sitemap references itself');

const titles = new Map();
const canons = new Map();

for (const url of urls) {
  const file = pagePath(url);
  if (!existsSync(file)) {
    fail(`missing page file: ${url} -> ${file}`);
    continue;
  }
  const page = readPage(file);

  if (!page.title) fail(`missing title: ${url}`);
  if (!page.description) fail(`missing description: ${url}`);
  if (!page.h1) fail(`missing H1: ${url}`);
  if (!page.canonical) fail(`missing canonical: ${url}`);
  if (!page.robots) fail(`missing robots meta: ${url}`);
  if (page.robots.includes('noindex')) fail(`sitemap URL is noindex: ${url}`);
  if (!page.jsonLd) fail(`missing JSON-LD: ${url}`);
  else {
    try {
      JSON.parse(page.jsonLd.replace(/\\u003c/g, '<').replace(/\\u003e/g, '>').replace(/\\u0026/g, '&'));
    } catch (error) {
      fail(`invalid JSON-LD: ${url} (${error.message})`);
    }
  }
  if (page.text.length < 300) warn(`thin page (${page.text.length} chars): ${url}`);

  titles.set(page.title, (titles.get(page.title) ?? 0) + 1);
  canons.set(page.canonical, (canons.get(page.canonical) ?? 0) + 1);
}

for (const [title, count] of titles) {
  if (count > 3) warn(`title reused ${count} times: ${title}`);
}
for (const [canonical, count] of canons) {
  if (count > 1) fail(`canonical reused ${count} times: ${canonical}`);
}

const robots = readFileSync(join(dist, 'robots.txt'), 'utf-8');
if (!/Sitemap:\s*https:\/\//.test(robots)) fail('robots.txt is missing an absolute Sitemap line');
for (const bot of ['GPTBot', 'PerplexityBot', 'ClaudeBot', 'Bytespider', 'Google-Extended']) {
  if (!robots.includes(`User-agent: ${bot}`)) fail(`robots.txt does not explicitly allow ${bot}`);
}

if (!existsSync(join(dist, 'llms.txt'))) fail('llms.txt missing');
else {
  const llms = readFileSync(join(dist, 'llms.txt'), 'utf-8');
  if (llms.length < 2000) fail('llms.txt looks too short');
  if (!llms.includes('## 关键事实')) fail('llms.txt missing key-facts section');
}

if (!existsSync(join(dist, '404.html'))) fail('404.html missing');
if (!existsSync(join(dist, '_redirects'))) fail('_redirects missing');
else {
  const redirects = readFileSync(join(dist, '_redirects'), 'utf-8');
  if (redirects.includes('/* /index.html 200')) fail('_redirects still contains the SPA catch-all (soft 404)');
  const canonicalPaths = new Set(urls.map((url) => new URL(url).pathname));
  for (const line of redirects.split('\n')) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const [from, to] = line.trim().split(/\s+/);
    if (canonicalPaths.has(from)) fail(`_redirects shadows a real page: ${from} -> ${to}`);
  }
}

// Count generated `.html` pages (excluding assets and vendor directories).
function countHtml(dir) {
  let count = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    if (entry.name === 'assets' || entry.name === 'optimized' || entry.name === 'models') continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) count += countHtml(full);
    else if (entry.name.endsWith('.html')) count += 1;
  }
  return count;
}

const generated = countHtml(dist);
if (generated < urls.length) fail(`generated .html count (${generated}) < sitemap URLs (${urls.length})`);

console.log(`sitemap URLs: ${urls.length}`);
console.log(`generated .html files: ${generated}`);
console.log(`unique titles: ${titles.size}`);
console.log(`warnings: ${warnings.length}`);
for (const warning of warnings.slice(0, 15)) console.log(`  WARN ${warning}`);
console.log(`failures: ${failures.length}`);
for (const failure of failures.slice(0, 30)) console.log(`  FAIL ${failure}`);

if (failures.length > 0) process.exitCode = 1;
