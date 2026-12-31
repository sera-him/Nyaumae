/** Actual Nyaumae candidate route, isolated on localhost. Use a build in a new E:/ directory.
 * Distinguishes native walking, guide closeups, and action state. No debug teleport calls.
 * Run after a production build; does not modify the user's browser profile or saved world.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import {chromium} from 'playwright-core';
const cwd=process.cwd();
const arg=(k,f)=>process.argv.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3)??f;
const build=path.resolve(arg('site','tmp/donghai/astra-resume-20261228/site'));
const out=path.resolve(arg('shots','tmp/donghai/astra-resume-20261228/native-proof'));
assert(/^[DE]:[\\/]/i.test(out));assert(fs.existsSync(path.join(build,'index.html')));
fs.mkdirSync(out,{recursive:false});
const folder=path.join(out,'edge-profile');fs.mkdirSync(folder);
const publicRoot=path.resolve(cwd,'public');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.glb':'model/gltf-binary','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.wasm':'application/wasm','.txt':'text/plain; charset=utf-8','.mp4':'video/mp4','.mp3':'audio/mpeg','.npz':'application/octet-stream'};
const inside=(r,p)=>p===r||p.startsWith(r+path.sep);
const server=http.createServer((req,res)=>{
  let pathname;
  try {pathname=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname)}catch{res.writeHead(400).end();return;}
  if(pathname.includes('\\')||pathname.includes('\0')){res.writeHead(400).end();return;}
  let file=[build,publicRoot].map(r=>path.resolve(r,'.'+pathname)).find((p,i)=>inside(i===0?build:publicRoot,p)&&fs.existsSync(p)&&fs.statSync(p).isFile());
  if(!file&&!path.extname(pathname))file=path.join(build,'index.html');
  if(!file){res.writeHead(404).end();return;}
  const size=fs.statSync(file).size; const type=mime[path.extname(file).toLowerCase()]??'application/octet-stream';
  const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range??'');
  if(range){const start=+range[1],end=range[2]?Math.min(size-1,+range[2]):size-1;if(start>end||start>=size){res.writeHead(416,{'Content-Range':'bytes */'+size}).end();return;}
    res.writeHead(206,{'Content-Type':type,'Content-Length':end-start+1,'Content-Range':`bytes ${start}-${end}/${size}`,'Accept-Ranges':'bytes'});fs.createReadStream(file,{start,end}).pipe(res);return;}
  res.writeHead(200,{'Content-Type':type,'Content-Length':size,'Cache-Control':'no-store','Accept-Ranges':'bytes'});if(req.method==='HEAD'){res.end();return;}fs.createReadStream(file).pipe(res);
});
await new Promise((ok,no)=>{server.once('error',no);server.listen(0,'127.0.0.1',ok)});
const origin='http://127.0.0.1:'+server.address().port;
const records=[],checks=[],areas=[],pageErrors=[],assetErrors=[],shots=[];
let context, page,final;
function check(n,ok){checks.push({name:n,pass:!!ok});assert.ok(ok,n)}
function saveReport(status,error){fs.writeFileSync(path.join(out,'native-proof.json'),JSON.stringify({generatedAt:new Date().toISOString(),status,error,areas,checks,records,shots,pageErrors,assetErrors,build,final},null,2)+'\n')}
try{
  const env={...process.env,TEMP:path.join(out,'edge-temp'),TMP:path.join(out,'edge-temp'),TMPDIR:path.join(out,'edge-temp')};
  fs.mkdirSync(env.TEMP);
  context=await chromium.launchPersistentContext(folder,{channel:'msedge',headless:true,locale:"zh-CN",viewport:{width:800,height:500},deviceScaleFactor:1,env,timeout:60000,
    args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-extensions','--no-first-run','--disable-sync','--disable-background-networking','--disk-cache-dir='+path.join(out,'edge-cache'),'--media-cache-dir='+path.join(out,'edge-cache')]});
  page=context.pages()[0]??await context.newPage();
  await page.route('**/*',r=>{const u=r.request().url();return /^https?:/.test(u)&&!u.startsWith(origin)?r.abort():r.continue()});
  page.on('pageerror',e=>pageErrors.push(e.message));
  page.on('response',r=>{if(r.status()>=400&&r.url().includes('local-scene'))assetErrors.push(r.status()+' '+r.url())});
  page.setDefaultTimeout(120000);
  const snap=()=>page.evaluate(()=>window.__openWorldTest.snapshot());
  const current=async()=> (await snap()).district;
  const frames=async(n=2)=>page.evaluate(k=>new Promise(resolve=>{const f=()=>--k?requestAnimationFrame(f):resolve(true);requestAnimationFrame(f);}),n);
  const shot=async n=>{await frames(3);const p=path.join(out,n+'.png');await page.screenshot({path:p,timeout:90000});shots.push(path.basename(p));console.log('SHOT',n);saveReport('running',null)};
  const click=async s=>page.locator(s).first().click();
  const ready=async place=>{
    await page.waitForFunction(p=>{const d=window.__openWorldTest?.snapshot().district;return d?.place===p&&!d.waiting},place,{timeout:150000});
    await frames();const d=await current();assert(!d.failed,place+' failed');assert.deepEqual(d.blocked,[],place+' blocked targets');
    areas.push({place,targets:d.targets.length,triangles:d.triangles,draws:d.draws,ridge:d.ridge});console.log('AREA',place,d.targets.length);
  };
  const visit=async place=>{await click('[data-dh-menu]');await click('[data-place="'+place+'"]');await ready(place)};
  const guide=async(id)=>{await click('[data-dh-menu]');await click('[data-guide="'+id+'"]');await page.locator('.dh-guide').waitFor({state:'detached'});await frames();const d=await current();assert.equal(d.focus,id);assert(d.inspecting);};
  const buttonText=()=>page.locator('[data-dh-act]').innerText().then(s=>s.split('E')[0].trim());
  const key=async k=>{await page.keyboard.press(k);await frames(4)};
  async function moveAxis(axis,target) {
    // Release on the same browser frame as target crossing, not after a
    // slow cross-process CDP round trip. Existing DOM keyboard handlers
    // perform actual collision and motion; no debug teleport/assignment.
    const result=await page.evaluate(async({axis,target})=>{
      const pos=()=>window.__openWorldTest.snapshot().district.foot.slice();
      const start=pos();let count=0,held=null,noChange=0,last=start[axis];
      const dispatch=(type,code)=>window.dispatchEvent(new KeyboardEvent(type,{code,key:code.slice(-1).toLowerCase(),bubbles:true,cancelable:true}));
      const tick=()=>new Promise(r=>requestAnimationFrame(r));
      const stop=()=>{if(held){dispatch('keyup',held);held=null}};
      const deadline=performance.now()+65000;
      try {
        while(performance.now()<deadline && count++<1500){
          const here=pos()[axis],diff=target-here;
          if(Math.abs(diff)<.14){stop();await tick();return {start,end:pos(),frames:count};}
          const code=axis===0?(diff>0?'KeyD':'KeyA'):(diff>0?'KeyS':'KeyW');
          if(code!==held){stop();dispatch('keydown',code);held=code;}
          await tick();
          const next=pos()[axis];
          noChange=Math.abs(next-last)<.0002?noChange+1:0;last=next;
          if(noChange>44)break;
        }
        return {start,end:pos(),frames:count,stalled:true};
      }finally{stop();}
    },{axis,target});
    console.log('WALK',axis,target,JSON.stringify(result));
    check('walked via actual keyboard axis '+axis+' '+result.start[axis].toFixed(2)+'→'+target,Math.abs(result.end[axis]-target)<.32);
    return result.end;
  }
  async function drag(dx,dy){
    const box=await page.locator('.dh-drag').boundingBox();assert(box);
    const x=box.x+box.width*.50-dx*.5,y=box.y+box.height*.50-dy*.5;
    await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+dx,y+dy,{steps:5});await page.mouse.up();await frames(3);
  }
  async function action(id,expected,slug){
    const before=await buttonText();await key('e');await page.waitForFunction(t=>document.querySelector('[data-dh-act]')?.innerText.includes(t),expected,{timeout:30000});
    const after=await buttonText();check(id+' action label changed',after!==before&&after.includes(expected));await shot(slug);
    records.push({id,observed:true,walked:false,acted:true,actionVerified:true,before,after,mode:'native key on existing guide position'});
    saveReport('running',null);
  }
  await page.goto(origin+'/open-world?verify=1&localScene=1',{waitUntil:'domcontentloaded',timeout:120000});
  await page.waitForFunction(()=>window.__openWorldTest&&window.__GAME_READY__,null,{timeout:150000});
  const before=await snap(),initialSave=await page.evaluate(()=>localStorage.getItem('neural-connection.open-world.v5'));
  await click('[data-donghai]');await ready('residence');
  const quality=page.locator('button[aria-label="切换画质"],button[aria-label="Quality"]').first();
  if((await quality.innerText()).includes('精细')||(await quality.innerText()).includes('High'))await quality.click();
  // Prior run already captured real residence entry. Prioritise pending campus and port in this light re-test.
  await frames(2);
  try{
  await visit('campus');await frames(2);
  await moveAxis(0,-2.05);await moveAxis(2,1.43);
  let d=await current();
  if(d.focus!=='wg2b-0009'){
    const yaw=Math.atan2(d.foot[0]+1.612,d.foot[2]-.05),pitch=Math.atan2(1.375-d.camera[1],Math.hypot(d.foot[0]+1.612,d.foot[2]-.05));
    await drag(-yaw/.0047,(-.078-pitch)/.0047);
    d=await current();
  }
  check('native walk reached classroom door and focused correct target',d.focus==='wg2b-0009');
  await frames(2);
  await key('e');
  await page.waitForFunction(()=>document.querySelector('[data-dh-act]')?.innerText.includes('关上教室门'));
  await frames(8);await shot('campus-native-door-opened');
  records.push({id:'wg2b-0009',observed:true,walked:true,acted:true,actionVerified:true,mode:'WASD from entrance, E opens existing door'});
  // Reset to entrance retains the scene controller's open door state. Walk straight, then cross the actual doorway.
  await key('r');await moveAxis(0,-2.05);await moveAxis(2,-.85);
  check('native walking actually crossed doorway into classroom',(await current()).foot[2]<-.55);await shot('campus-native-classroom-entry');
  await guide('wg2b-0010');await shot('campus-blackboard-inspect');records.push({id:'wg2b-0010',observed:true,walked:false,acted:false});
  await guide('wg2b-0011');await shot('campus-desk-inspect');records.push({id:'wg2b-0011',observed:true,walked:false,acted:false});
  await guide('wg2b-0308');await frames(2);
  await action('wg2b-0308','查看假期安排','campus-timetable-flipped-1');
  await action('wg2b-0308','查看上课日','campus-timetable-flipped-2');
  await action('wg2b-0308','查看周末安排','campus-timetable-restored');
  await key('r');await moveAxis(0,5.2);await moveAxis(2,-3.4);
  check('native walking reached gym interior',(await current()).foot[0]>3.8&&(await current()).foot[2]<-2);await shot('campus-native-gym-entry');
  await guide('wg2b-0060');await frames(2);await action('wg2b-0060','关上器材柜','campus-locker-open');
  await action('wg2b-0060','打开器材柜','campus-locker-closed');
  await guide('wg2b-0562');await frames(2);await action('wg2b-0562','翻回比分','campus-score-flipped');await action('wg2b-0562','翻看出场顺序','campus-score-restored');
  await guide('wg2b-0112');await key('e');check('actual gym bench seat',(await current()).seated);await shot('gym-seated');await key('e');check('actual gym bench stand',!(await current()).seated);
  records.push({id:'wg2b-0112',observed:true,walked:false,acted:true,actionVerified:true,mode:'native seat/stand from guide target'});
  await key('r');await moveAxis(2,9.6);
  }catch(e){
    checks.push({name:'campus native route',pass:false,error:String(e)});
    console.log('CAMPUS PARTIAL',String(e));saveReport('running',null);
    // Exit a possibly open guide via actual control, then continue another district.
    if(await page.locator('.dh-guide').count())await click('[data-dh-close]');
  }
  await visit('port');
  await page.waitForFunction(()=>window.__openWorldTest.snapshot().district.ridge?.status==='loaded',null,{timeout:100000});
  d=await current();check('actual port receives loaded ridge GLB and hides procedural fallback',d.ridge.status==='loaded'&&!d.ridge.fallbackVisible&&!!d.ridge.state?.visible);
  await drag(-335,0);await shot('port-west-ridge-clear');
  await click('[data-weather="mist"]');await frames(8);await shot('port-west-ridge-mist');
  await click('[data-weather="rain"]');await frames(8);check('native port rain active',(await current()).rain>0);await shot('port-west-ridge-rain');
  await visit('residence');check('port-specific ridge removed on district change',(await current()).ridge?.status==='not-requested');
  await click('[data-dh-exit]');await page.locator('.dh').waitFor({state:'detached'});await frames();
  final=await snap();
  for(const k of ['phase','visited','stardust','shards','achievements'])assert.deepEqual(final[k],before[k],k);
  check('no user save progression',await page.evaluate(()=>localStorage.getItem('neural-connection.open-world.v5'))===initialSave);
  check('no JS exceptions',pageErrors.length===0);check('no asset HTTP failures',assetErrors.length===0);
  const allPassed=checks.every(x=>x.pass);saveReport(allPassed?'passed':'partial',null);console.log('NATIVE',allPassed?'PASS':'PARTIAL',checks.length, 'records',records.length);if(!allPassed)process.exitCode=1;
}catch(e){saveReport('failed',String(e));console.error(String(e));process.exitCode=1}
finally{await context?.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve))}
