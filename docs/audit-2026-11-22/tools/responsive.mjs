import { chromium } from 'playwright-core';
import fs from 'node:fs';

const OUT = 'E:/app/docs/audit-2026-11-22/shots';
fs.mkdirSync(OUT, { recursive: true });
const BASE = 'http://127.0.0.1:5173';

const routes = [
  { path: '/', tag: 'home' },
  { path: '/characters', tag: 'characters' },
  { path: '/stories', tag: 'stories' },
  { path: '/world/settings', tag: 'world-settings' },
  { path: '/codex', tag: 'codex' },
  { path: '/analytics', tag: 'analytics' },
];
const viewports = [
  { width: 375, height: 812, tag: '375' },
  { width: 768, height: 1024, tag: '768' },
];

const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--no-proxy-server'] });
const report = [];

for (const vp of viewports) {
  const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
  const logs = [];
  page.on('console', (m) => { if (m.type() === 'error') logs.push(`[${m.type()}] ${m.text()}`); });

  for (const r of routes) {
    await page.goto(BASE + r.path, { waitUntil: 'commit' });
    await page.waitForTimeout(4200);
    // scroll through to trigger reveal/lazy content
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 400) { window.scrollTo(0, y); await new Promise(res => setTimeout(res, 60)); }
      window.scrollTo(0, 0);
    });
    await page.waitForTimeout(800);
    const metrics = await page.evaluate((vpWidth) => {
      const doc = document.documentElement;
      const offenders = [];
      document.querySelectorAll('*').forEach(el => {
        const rect = el.getBoundingClientRect();
        if (rect.width < 40 || rect.height < 10) return;
        if (rect.right > vpWidth + 1 || rect.left < -1) {
          const style = getComputedStyle(el);
          if (style.overflow === 'hidden' || style.overflowX === 'hidden') return;
          offenders.push({
            tag: el.tagName.toLowerCase(),
            cls: (el.className || '').toString().slice(0, 80),
            right: Math.round(rect.right), left: Math.round(rect.left), width: Math.round(rect.width),
            text: (el.innerText || '').trim().slice(0, 30),
          });
        }
      });
      return {
        scrollWidth: doc.scrollWidth,
        clientWidth: doc.clientWidth,
        bodyScrollWidth: document.body.scrollWidth,
        overflowX: doc.scrollWidth > vpWidth + 1,
        offenders: offenders.slice(0, 12),
        burgerVisible: !!document.querySelector('.aurora-menu-button') && document.querySelector('.aurora-menu-button').offsetParent !== null,
        primaryLinksVisible: Array.from(document.querySelectorAll('.aurora-primary-links a')).some(a => a.offsetParent !== null),
      };
    }, vp.width);
    const shot = `${OUT}/site-responsive-${r.tag}-${vp.tag}.png`;
    await page.screenshot({ path: shot });
    report.push({ vp: vp.tag, route: r.path, ...metrics, shot, logs: logs.slice(0, 5) });
    console.log(JSON.stringify({ vp: vp.tag, route: r.path, overflowX: metrics.overflowX, scrollWidth: metrics.scrollWidth, vw: vp.width, offenders: metrics.offenders.length, burger: metrics.burgerVisible, primary: metrics.primaryLinksVisible }));
  }
  await page.close();
}

fs.writeFileSync('E:/app/docs/audit-2026-11-22/tools/responsive.json', JSON.stringify(report, null, 2));
await browser.close();
console.log('DONE');
