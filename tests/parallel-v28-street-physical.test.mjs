/** Physical regression of exact W26 and lossless single-GLB+target append. Uses real geometry, same old controllers and old walk math. */
import fs from 'node:fs';import crypto from 'node:crypto';import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {parseDistrictTargetPayload} from '../src/game/openWorld/localScene/donghai/targetData.ts';
import {aimTarget,bounds,bodyRadius,eyeHeight,hitsBlock} from '../src/game/openWorld/localScene/donghai/travel.ts';
import {mountStreet,streetBlocks,streetSpawn,streetFloor,streetReturn} from '../src/game/openWorld/localScene/donghai/streetController.ts';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),oldFile=process.argv[2]||'public/local-scene/donghai/street-original-v26.glb',combinedFile=process.argv[3]||'public/local-scene/donghai/street-original-v28.glb',modelProof=JSON.parse(fs.readFileSync('world/donghai/wave8-street-details/append-proof.json')),targetProof=JSON.parse(fs.readFileSync('world/donghai/wave8-street-details/append-target-proof.json'));
const oldB=fs.readFileSync(oldFile),newB=fs.readFileSync(combinedFile),oldTB=fs.readFileSync('world/donghai/wave8-street-details/old-targets.json'),fullTB=fs.readFileSync('world/donghai/wave8-street-details/combined-targets-v1-exact.json');
if(sha(oldB)!==modelProof.exactOldGLBSha256||sha(newB)!==modelProof.combinedGLBSha256||sha(oldTB)!==targetProof.oldExactTargetSHA||sha(fullTB)!==targetProof.combinedTargetSHA)throw Error('wrong asset or target bytes');
const oldTargets=parseDistrictTargetPayload(JSON.parse(oldTB),'street'),fullTargets=parseDistrictTargetPayload(JSON.parse(fullTB),'street'),newTargets=fullTargets.slice(28);if(JSON.stringify(oldTargets)!==JSON.stringify(fullTargets.slice(0,28)))throw Error('old targets changed');
const addedBlocks=JSON.parse(fs.readFileSync('world/donghai/wave8-street-details/additional-blocks.json')),blocks=[...streetBlocks,...addedBlocks],expect=JSON.parse(fs.readFileSync('world/donghai/wave8-street-details/expected-mesh.json'));
const loaders=new GLTFLoader();loaders.register(()=>({name:'NO_BITMAP',loadTexture:async()=>new T.Texture()}));
const roots=await Promise.all([oldB,newB].map(async b=>(await loaders.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene));
const controllers=roots.map((root,i)=>mountStreet(root,i?fullTargets:oldTargets));const v=a=>new T.Vector3(...a),ray=new T.Raycaster(),fail=[];
const f0={dt:1/60,time:0,hour:12,night:0,rain:0,wind:.2,x:0,z:-12.45,focus:null,seated:null,inspecting:true,low:false,muted:true};let time=0;
function update(opts={},count=1){for(let j=0;j<count;j++){time+=1/60;for(const c of controllers)c.update({...f0,time,...opts});}for(const r of roots)r.updateMatrixWorld(true);}
function path(root,o){const p=[];while(o&&o!==root){p.push(o.name);o=o.parent}return p.join('/')}
function cast(root,eye,at){ray.set(v(eye),v(at).sub(v(eye)).normalize());const h=ray.intersectObject(root,true).find(h=>{for(let o=h.object;o;o=o.parent)if(!o.visible)return false;return true});return h&&{node:path(root,h.object),point:h.point.toArray().map(x=>+x.toFixed(5)),dist:+h.point.distanceTo(v(at)).toFixed(5),face:h.faceIndex,mat:h.object.material?.name};}
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);const cmp=(key,a,b)=>{if(!eq(a,b))fail.push({key,old:a,combined:b});return eq(a,b)};
const grid=new Set(),key=(i,j)=>i*1024+j,Q=[[Math.round(streetSpawn[0]*8),Math.round(streetSpawn[1]*8)]];
for(let k=0;k<Q.length;k++){const [i,j]=Q[k];if(grid.has(key(i,j))||Math.abs(i/8)>bounds.x||Math.abs(j/8)>bounds.z||hitsBlock(i/8,j/8,bodyRadius,blocks))continue;grid.add(key(i,j));Q.push([i+1,j],[i-1,j],[i,j+1],[i,j-1]);}
const walk=([x,z])=>!hitsBlock(x,z,bodyRadius,blocks)&&grid.has(key(Math.round(x*8),Math.round(z*8)));
function aim(targets,t){const [x,z]=t.stand,y=streetFloor(x,z)+eyeHeight,d=v(t.at).sub(v([x,y,z])).normalize();return {id:aimTarget([...targets,streetReturn],x,y,z,...d.toArray())?.id,pitch:Math.asin(d.y)};}
const oldAims=oldTargets.map(t=>{const a=aim(oldTargets,t),b=aim(fullTargets,t);cmp('old aim '+t.id,a,b);if(a.id!==t.id||!walk(t.stand))fail.push({id:t.id,why:'old aim or stand',a,b});return {id:t.id,old:a,combined:b,reachable:walk(t.stand)};});
const newAims=newTargets.map(t=>{const a=aim(fullTargets,t);if(a.id!==t.id||!walk(t.stand)||Math.abs(a.pitch)>1.47)fail.push({id:t.id,why:'new aim/stand',a});return {id:t.id,aim:a,reachable:walk(t.stand)};});
const phases=[{name:'clear-day',opts:{rain:0,wind:.15,hour:12},count:60},{name:'rain-day',opts:{rain:.85,wind:.9,hour:8},count:90},{name:'rain-night',opts:{rain:.6,wind:.66,hour:22,night:1},count:90},{name:'after-rain-dry',opts:{rain:0,wind:.23,hour:15},count:1600}];
let oldRays=0,newRays=0,oldSupports=0;const phaseProof=[],oldRayRows=[],newRayRows=[];
function dyn(root){const get=n=>root.getObjectByName('W26S_'+n);let rough;
 get('Asphalt_0001').traverse(o=>{if(o instanceof T.Mesh&&o.material.name.includes('Salt_worn'))rough=o.material.roughness;});
 return {wet:get('PuddleWet_0161').visible,ripple:get('RainRipple_0161').visible,rough,leaf:get('LooseLeaves_0011').position.toArray(),rippleScale:get('RainRipple_0161').scale.toArray(),waterRay:cast(root,[-2.57,.70,1.13],[-2.57,.004,1.13])};
}
for(const phase of phases){
 update(phase.opts,phase.count);
 const p0=dyn(roots[0]),p1=dyn(roots[1]);cmp('old weather/dynamics '+phase.name,p0,p1);phaseProof.push({name:phase.name,old:p0,combined:p1});
 for(const t of oldTargets){const a=cast(roots[0],t.eye,t.at),b=cast(roots[1],t.eye,t.at);if(a&&cmp('old ray '+phase.name+' '+t.id,a,b))oldRays++;oldRayRows.push({id:t.id,phase:phase.name,old:a,combined:b});
 const s0=cast(roots[0],[t.stand[0],.75,t.stand[1]],[t.stand[0],-.18,t.stand[1]]),s1=cast(roots[1],[t.stand[0],.75,t.stand[1]],[t.stand[0],-.18,t.stand[1]]);if(s0&&cmp('old support '+phase.name+' '+t.id,s0,s1))oldSupports++;}
 for(const t of newTargets){const h=cast(roots[1],t.eye,t.at);if(h?.node.includes('W28S_'+expect[t.id])&&h.dist<=.035)newRays++;else fail.push({id:t.id,phase:phase.name,hit:h});newRayRows.push({id:t.id,phase:phase.name,hit:h});}
}
const newSupports=newTargets.map(t=>{const h=cast(roots[1],[t.stand[0],.75,t.stand[1]],[t.stand[0],-.18,t.stand[1]]),f=streetFloor(...t.stand);if(!h||Math.abs(h.point[1]-f)>.045)fail.push({id:t.id,newSupport:h,f});return {id:t.id,stand:t.stand,floor:f,hit:h};});
const routeSpec={crossing:[[0,-12.45],[0,-8.8],[4.35,-8.8],[0,-8.8],[0,-12.45]],alley:[[0,-12.45],[0,2.09],[-5.1,2.09],[-9.5,2.09],[-5.1,2.09],[0,2.09],[0,-12.45]],shopSteps:[[0,-12.45],[0,-5.73],[4.52,-5.73],[5.39,-5.73],[4.52,-5.73],[0,-5.73],[0,-12.45]]};
function route(points){let count=0,maxFloorError=0;const changed=[],used=new Set();
 for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.04);
 for(let j=0;j<=n;j++){const x=a[0]+(b[0]-a[0])*j/n,z=a[1]+(b[1]-a[1])*j/n;
 const oldBlock=hitsBlock(x,z,bodyRadius,streetBlocks),newBlock=hitsBlock(x,z,bodyRadius,blocks),h=roots.map(r=>cast(r,[x,.74,z],[x,-.18,z]));
 if(!h[0]||oldBlock||newBlock||!eq(...h)){changed.push({x,z,oldBlock,newBlock,old:h[0],combined:h[1]});continue;}
 count++;used.add(h[0].node);maxFloorError=Math.max(maxFloorError,Math.abs(h[0].point[1]-streetFloor(x,z)));
 }}if(changed.length)fail.push({routeChanged:changed.slice(0,10),changedCount:changed.length});return {points,count,maxFloorError,changedCount:changed.length,touched:[...used]};}
const routes=Object.fromEntries(Object.entries(routeSpec).map(([k,p])=>[k,route(p)]));
const returnRay=roots.map(r=>cast(r,[0,.65,-12.45],streetReturn.at)),returnAim=[aim(oldTargets,streetReturn),aim(fullTargets,streetReturn)];cmp('old physical return',...returnRay);cmp('old return aim',...returnAim);if(!walk(streetReturn.stand)||returnAim[1].id!==streetReturn.id)fail.push({returnAim});
const seat=oldTargets.find(t=>t.id==='wg2a-0002').seat,seatHits=roots.map(r=>cast(r,[seat[0],seat[1]+1,seat[2]],[seat[0],seat[1]-.15,seat[2]])),seatYaw=controllers.map(c=>c.seatYaw('wg2a-0002'));cmp('old seat',...seatHits);cmp('old seat yaw',...seatYaw);
function binStage(){return roots.map((r,i)=>({label:controllers[i].label('wg2a-0010'),q:r.getObjectByName('W26S_BinLidGreen_0010').quaternion.toArray(),ray:cast(r,[-5.42,1.75,-8.04],[-5.42,.28,-8.04])}));}
const binProof=[{stage:'closed',values:binStage()}];controllers.forEach(c=>c.act('wg2a-0010'));update({},105);binProof.push({stage:'open',values:binStage()});controllers.forEach(c=>c.act('wg2a-0010'));update({},105);binProof.push({stage:'closed-again',values:binStage()});for(const s of binProof)cmp('old bin '+s.stage,...s.values);
const oldPetal=oldTargets.find(t=>t.id==='wg2a-0006');
function petalStage(){return roots.map((r,i)=>({visible:r.getObjectByName('W26S_PetalPickup_0006').visible,label:controllers[i].label('wg2a-0006'),ray:cast(r,[4.88,.8,-3.79],[4.88,.10,-3.79]),remaining:cast(r,oldPetal.eye,oldPetal.at)}));}
const petalProof=[{stage:'present',values:petalStage()}];controllers.forEach(c=>c.act('wg2a-0006'));update();petalProof.push({stage:'picked',values:petalStage()});for(const s of petalProof)cmp('old petal '+s.stage,...s.values);
const acAlias=roots.map(r=>cast(r,[4.95,5.31,7.20],[5.261,5.05,7.17]));cmp('old upper AC alias',...acAlias);
const closure= [-5.0,-2.6,0,2.6,5.0].map(x=>{const y=streetFloor(x,11.70)+.62,h=roots.map(r=>cast(r,[x,y,11.70],[x,y,12.26]));cmp('old southern closure '+x,...h);return {x,h,oldBlocked:hitsBlock(x,12.27,bodyRadius,streetBlocks),newBlocked:hitsBlock(x,12.27,bodyRadius,blocks)}});
const blockedNew=addedBlocks.map((b,i)=>({index:i,box:b,centerBlocked:hitsBlock(b[0],b[1],bodyRadius,blocks)}));if(blockedNew.some(x=>!x.centerBlocked))fail.push({blockedNew});
controllers.forEach(c=>c.dispose());roots.forEach(r=>r.updateMatrixWorld(true));
const dispose=roots.map(r=>({lid:r.getObjectByName('W26S_BinLidGreen_0010').quaternion.toArray(),petal:r.getObjectByName('W26S_PetalPickup_0006').visible,wet:r.getObjectByName('W26S_PuddleWet_0161').visible,ripple:r.getObjectByName('W26S_RainRipple_0161').visible,leaf:r.getObjectByName('W26S_LooseLeaves_0011').position.toArray()}));cmp('old controller restore',...dispose);
const out={modelProof,targetProof,oldCount:28,newCount:20,oldExactFirstRays:oldRays,oldExactStandSupports:oldSupports,newFirstRays:newRays,oldAims,newAims,oldRayRows,newRayRows,newSupports,walkGrid:grid.size,routes,routeTotal: Object.values(routes).reduce((a,b)=>a+b.count,0),return:{returnRay,returnAim,reachable:walk(streetReturn.stand)},seat:{seat,seatHits,seatYaw},phaseProof,binProof,petalProof,acAlias,closure,blockedNew,dispose,fail,fullSiteBrowser:false,referenceControllerSource:'unchanged previous W26 controller + verified old V23 walk/parser reference; production formal browser pending sole integrator'};
console.log(JSON.stringify(out,null,2));if(fail.length||oldRays!==112||oldSupports!==112||newRays!==80||out.routeTotal!==2228)process.exit(1)
