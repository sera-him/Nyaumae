// Check the actual standalone assets via file:// with no network access.
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { mkdir, readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const [dir, shots] = process.argv.slice(2);
assert.ok(dir, 'check-icons.mjs ICONS_DIR [SCREENSHOTS_DIR]');
const browser = await chromium.launch({
  ...(process.env.CHESS_BROWSER_PATH ? { executablePath: process.env.CHESS_BROWSER_PATH } :
    process.platform === 'win32' ? { channel: 'msedge' } : {}),
  headless: true, args:['--disable-gpu','--disable-background-networking'],
});
try {
  const page = await browser.newPage({ viewport:{width:1208,height:912}, offline:true, locale:'zh-CN' });
  await page.goto(pathToFileURL(join(dir,'pieces.svg')).href);
  assert.equal(await page.locator('parsererror').count(),0);
  const names = (await readFile(join(dir,'exchange.csv'),'utf8')).trim().split(/\r?\n/).slice(1)
    .map(row=>row.split(','));
  assert.equal(names.length,25);
  const cells = await page.locator('svg > g[transform]').evaluateAll(groups=>groups
    .filter(g=>g.parentNode === document.documentElement).map(g=>{
      const r = g.getBoundingClientRect();
      return { label:g.querySelector('text').textContent, pieces:g.querySelectorAll('svg').length,
        inside:r.left>=0 && r.top>=0 && r.right<=1208 && r.bottom<=912 };
    }));
  assert.equal(cells.length,25);
  for (const [i,cell] of cells.entries()) {
    assert.ok(cell.inside && cell.pieces === 2 && cell.label.includes(names[i][1]) && cell.label.includes(names[i][0]));
  }
  if (shots) {
    await mkdir(shots,{recursive:true});
    await page.screenshot({path:join(shots,'pieces.png')});
  }
  for (const side of ['white','black']) {
    assert.deepEqual((await readdir(join(dir,side))).sort(),names.map(([t])=>t+'.svg').sort());
    for (const [id,name] of names) {
      await page.goto(pathToFileURL(join(dir,side,id+'.svg')).href);
      assert.equal(await page.locator('parsererror').count(),0);
      assert.equal(await page.locator('svg > title').textContent(),(side==='white'?'白方':'黑方')+name);
      const bounds = await page.locator('svg').evaluate(svg=>{
        const {x,y,width,height} = svg.getBBox();
        return [x,y,x+width,y+height,width,height];
      });
      const [x,y,x1,y1,w,h] = bounds;
      assert.ok(x>=0 && y>=0 && x1<=40 && y1<=40 && w>=18 && h>=18,side+id+JSON.stringify(bounds));
    }
  }
  console.log('PASS 25 labeled pairs, 50 offline SVGs, all geometries visible', browser.version());
} finally {
  await browser.close();
}
