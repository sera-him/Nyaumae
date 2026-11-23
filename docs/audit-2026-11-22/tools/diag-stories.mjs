import { chromium } from 'playwright-core';
const BASE = 'http://127.0.0.1:5173';
const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

const targets = [
  ['fox-penguin', 1], ['fox-penguin', 9],
  ['zhenhai-refining', 1], ['zhenhai-refining', 8],
  ['mia-world', 1], ['mia-world', 3],
  ['delan-succession', 1], ['delan-succession', 5],
];

for (const [id, ch] of targets) {
  await page.goto(`${BASE}/stories/${id}/chapters/${ch}`, { waitUntil: 'commit' });
  await page.waitForTimeout(3800);
  const dump = await page.evaluate(() => {
    const nav = Array.from(document.querySelectorAll('.story-reader-nav')).map(b => ({
      text: b.innerText.trim(), cls: b.className, href: b.getAttribute('href') || null,
    }));
    const tabs = Array.from(document.querySelectorAll('.story-reader-chapter-tabs a, .story-reader-chapter-tabs button')).map(t => t.innerText.trim());
    const h2 = document.querySelector('h2')?.innerText.trim();
    return { h2, nav, tabs, tabCount: tabs.length };
  });
  console.log(JSON.stringify({ id, ch, ...dump }));
}
await browser.close();
