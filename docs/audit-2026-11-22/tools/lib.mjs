import { chromium } from 'playwright-core';

export const BASE = 'http://127.0.0.1:5173';
export const SHOTS = 'E:/app/docs/audit-2026-11-22/shots';

export async function launchAudit() {
  const browser = await chromium.launch({
    channel: 'msedge',
    headless: true,
    args: ['--no-proxy-server'],
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const consoleMsgs = [];
  const pageErrors = [];
  page.on('console', (m) => consoleMsgs.push({ type: m.type(), text: m.text() }));
  page.on('pageerror', (e) => pageErrors.push(String(e)));
  page.on('dialog', async (d) => { try { await d.accept(); } catch { /* noop */ } });
  return { browser, page, consoleMsgs, pageErrors };
}

export async function gotoAudit(page, path) {
  await page.goto(BASE + path, { waitUntil: 'commit' });
  await page.waitForTimeout(5000);
}

export function report(consoleMsgs, pageErrors, label) {
  const errors = consoleMsgs.filter(m => m.type === 'error');
  const warnings = consoleMsgs.filter(m => m.type === 'warning');
  console.log(`\n----- ${label} console -----`);
  console.log(`errors: ${errors.length}, warnings: ${warnings.length}, pageerrors: ${pageErrors.length}`);
  for (const e of errors) console.log(`  [console.error] ${e.text}`);
  for (const e of pageErrors) console.log(`  [pageerror] ${e}`);
  for (const w of warnings.slice(0, 10)) console.log(`  [warn] ${w.text}`);
}
