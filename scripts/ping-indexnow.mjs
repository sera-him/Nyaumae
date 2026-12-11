/**
 * Notifies Bing/Yandex (IndexNow) about every URL in the deployed sitemap.
 *
 * Run after a successful deployment:
 *   node scripts/ping-indexnow.mjs
 *   node scripts/ping-indexnow.mjs --dry-run
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(root, 'dist');
const INDEXNOW_KEY = '9f2c7a4e6b1d8c3f5a0e7b2d4c6a8f01';

const dryRun = process.argv.includes('--dry-run');
const sitemapPath = resolve(dist, 'sitemap.xml');
if (!existsSync(sitemapPath)) {
  console.error('dist/sitemap.xml missing — run npm run build first.');
  process.exit(1);
}

const sitemap = readFileSync(sitemapPath, 'utf-8');
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
const host = new URL(urls[0]).host;
const origin = `${new URL(urls[0]).protocol}//${host}`;

const payload = {
  host,
  key: INDEXNOW_KEY,
  keyLocation: `${origin}/${INDEXNOW_KEY}.txt`,
  urlList: urls,
};

if (dryRun) {
  console.log(`[dry-run] host=${host} urls=${urls.length}`);
  console.log(JSON.stringify(payload, null, 2).slice(0, 1200));
  process.exit(0);
}

// api.indexnow.org can answer 403 SiteVerificationNotCompleted for young
// subdomains while Bing's own endpoint accepts the same payload immediately.
const endpoints = ['https://www.bing.com/indexnow', 'https://api.indexnow.org/indexnow'];
let accepted = false;
for (const endpoint of endpoints) {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
  });
  console.log(`IndexNow ${endpoint}: ${response.status} ${response.statusText}`);
  if (response.ok || response.status === 202) {
    accepted = true;
    break;
  }
  console.log((await response.text()).slice(0, 500));
}
if (!accepted) process.exitCode = 1;
console.log(`${accepted ? 'Submitted' : 'Failed'}: ${urls.length} URLs, host ${host}`);
