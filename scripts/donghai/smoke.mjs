/** Exercise the real /open-world route in Edge, via the same controls players see. */
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { createServer,preview } from 'vite';

const args=new Set(process.argv.slice(2));
const flags=[...args];
const priority=new Set(Object.values(JSON.parse(readFileSync('scripts/scene-shape-reviews.json','utf8')).records)
  .filter(x=>['detail','behavior','composite','special'].includes(x.resolution)).map(x=>x.id));
assert.equal(priority.size,60);
const reviewed=[];
const value=(key,fallback)=>flags.find(a=>a.startsWith('--'+key+'='))?.slice(key.length+3)??fallback;
const places=value('places','residence,market,transit,port,campus').split(',');
const prod=args.has('--built');
const mobile=args.has('--mobile');
const port=Number(value('port','5329'));
const options={host:'127.0.0.1',port,strictPort:true,open:false};
const server=prod?await preview({preview:options,build:{outDir:value('out','dist')},logLevel:'error'}):await createServer({server:{...options,watch:null,hmr:false},optimizeDeps:{entries:['index.html']},logLevel:'error'});
if(!prod)await server.listen();
let browser;
const errors=[];
try{
  const base='http://127.0.0.1:'+port+'/';
  const out=value('shots','tmp/donghai/walk');
  mkdirSync(out,{recursive:true});
  console.log('Listening',base);
  browser=await chromium.launch({channel:'msedge',headless:true,timeout:60000,args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-extensions','--no-first-run']});
  console.log('Edge',browser.version());
  const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1220,height:740},hasTouch:mobile});
  console.log('Page created');
  page.on('pageerror',e=>{errors.push(e.message);console.log('PAGE ERROR',e.message.slice(0,720));});
  page.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.type(),m.text().slice(0,580));});
  page.on('response',res=>{if(res.status()>=400&&res.url().includes('local-scene'))errors.push(res.url()+' '+res.status());});
  page.setDefaultTimeout(90000);
  const pauseFrame=async(n=2)=>page.evaluate(k=>new Promise(resolve=>{const visit=()=>--k?requestAnimationFrame(visit):resolve(true);requestAnimationFrame(visit);}),n);
  const snapshot=()=>page.evaluate(()=>window.__openWorldTest.snapshot());
  const shot=async slug=>{
    await pauseFrame(3);
    await page.screenshot({path:out+'/'+slug+(mobile?'-mobile':'')+'.png',timeout:45000});
    console.log('captured',slug);
  };
  const click=async selector=>page.locator(selector).first().click();
  const ready=async place=>{
    await page.waitForFunction(p=>{const t=window.__openWorldTest.snapshot().district;return t?.place===p&&!t.waiting;},place);
    await pauseFrame();
    const {district:d,graphics:g}=await snapshot();
    console.log('Area',place,JSON.stringify({...d,targets:d.targets.length}),g);
    assert.equal(d.failed,false);
    if(!args.has('--draft'))assert.deepEqual(d.blocked,[],'unsafe starting poses');
    assert(g.triangles>1200);
  };
  const open=async()=>{await click('[data-dh-menu]');await page.locator('.dh-guide').waitFor();};
  const goto=async id=>{
    await open();
    await click('[data-guide="'+id+'"]');
    await page.locator('.dh-guide').waitFor({state:'detached',timeout:16000});
    await pauseFrame();
    const {district:d}=await snapshot();
    assert.equal(d.focus,id);assert(d.inspecting);
  };
  const save=()=>page.evaluate(()=>localStorage.getItem('neural-connection.open-world.v5'));
  await page.goto(base+'open-world?verify=1&localScene=1',{waitUntil:'domcontentloaded',timeout:120000});
  console.log('Game route loaded');
  await page.waitForFunction(()=>window.__openWorldTest&&window.__GAME_READY__);
  console.log('World ready');
  const initial=await save();
  if(args.has('--title'))await shot('title');
  if(args.has('--playing'))await page.evaluate(()=>window.__openWorldTest.startNew());
  const before=await snapshot();
  await click('[data-donghai]');
  await ready('residence');
  let location='residence';
  for(const place of places){
    if(place!==location){
      await open();
      await click('[data-place="'+place+'"]');
      await ready(place);
      location=place;
    }
    if(!args.has('--no-overview'))await shot(place+'-walk');
    if(args.has('--guide')){await open();await shot(place+'-guide');await click('[data-dh-close]');}
    if(place==='residence'&&!args.has('--quick')){
      const start=(await snapshot()).district.foot;
      await page.keyboard.down('w');await pauseFrame(4);await page.keyboard.up('w');
      const end=(await snapshot()).district.foot;
      assert(end[2]<start[2]-.01,'Walking did not move');
      await goto('wg2a-2449');
      await shot('residence-lamp');
      await click('[data-dh-act]');await pauseFrame();
      assert.equal(await page.locator('[data-dh-act]').innerText().then(s=>s.split('E')[0].trim()),'点亮台灯');
      await shot('residence-off');
      await goto('wg2b-0096');await click('[data-dh-act]');await shot('residence-letter');
      await goto('wg2b-0139');await click('[data-dh-act]');await pauseFrame();
      assert((await snapshot()).district.seated);
      await click('[data-dh-act]');await pauseFrame();assert(!(await snapshot()).district.seated);
      await page.keyboard.press('r');await pauseFrame();
      await click('[data-weather="rain"]');await pauseFrame(5);
      assert((await snapshot()).district.rain>0);await shot('residence-rain');
      await click('[data-weather="clear"]');
    }
    if(args.has('--night')){
      const slider=page.locator('[aria-label="时刻"]');
      await slider.focus();await slider.press('End');await pauseFrame();
      assert((await snapshot()).district.hour>23);await shot(place+'-night');
      await slider.press('Home');
      await slider.evaluate(el=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,'15.75');el.dispatchEvent(new Event('input',{bubbles:true}));});
    }
    const ids=(await snapshot()).district.targets;
    const requested=value('ids','').split(',');
    for(const id of ids.filter(id=>args.has('--all')||requested.includes(id)||args.has('--priority')&&priority.has(id))){
      await goto(id);
      await shot(place+'-'+id);
      const record={place,id,focus:(await snapshot()).district.focus,acted:false};
      if(args.has('--actions')&&await page.locator('[data-dh-act]').count()){
        await click('[data-dh-act]');await pauseFrame(5);await shot(place+'-'+id+'-used');
        record.acted=true;
      }
      reviewed.push(record);
      writeFileSync(out+'/captures.json',JSON.stringify(reviewed,null,2)+'\n');
    }
  }
  if(args.has('--priority')&&!flags.some(a=>a.startsWith('--places=')))assert.deepEqual([...priority].filter(id=>!reviewed.some(r=>r.id===id)),[]);
  await click('[data-dh-exit]');await page.locator('.dh').waitFor({state:'detached'});
  await pauseFrame();
  const after=await snapshot();
  for(const k of ['visited','stardust','shards','achievements','phase','x','y','z'])assert.deepEqual(after[k],before[k],k);
  if(!args.has('--playing'))assert.equal(await save(),initial);
  assert.equal(after.district,null);
  assert.deepEqual(errors,[]);
  console.log('OK. Returned to',after.phase,'progress',after.visited,after.stardust,'renderer',after.graphics);
}finally{
  await browser?.close();
  if(prod){server.httpServer.closeAllConnections();server.httpServer.close();}
  else await server.close();
}
