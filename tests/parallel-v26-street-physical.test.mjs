import {test} from 'node:test';import assert from 'node:assert/strict';import{releaseTree}from '../src/game/openWorld/localScene/donghai/resources.ts';
/** Exact source model + original verified V23 travel/target parser, new regional controller. Real mesh rays. */
import fs from 'node:fs';import crypto from 'node:crypto';import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {parseDistrictTargetPayload} from '../src/game/openWorld/localScene/donghai/targetData.ts';
import {aimTarget,bounds,bodyRadius,eyeHeight,hitsBlock} from '../src/game/openWorld/localScene/donghai/travel.ts';
import {mountStreet,streetBlocks,streetSpawn,streetFloor,streetReturn} from '../src/game/openWorld/localScene/donghai/streetController.ts';
test('V26 actual production street all 112 phase rays, old V25 geometry paths, actual seat, rain, waste-bin and petal, northern return and southern barriers',async()=>{
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),src=fs.readFileSync('public/local-scene/donghai/street-original-v26.glb'),payload=fs.readFileSync('public/local-scene/donghai/targets/street-f5c70bf8dbae0923676d.json');
const expected=JSON.parse(fs.readFileSync('tests/v26-street-expected-mesh.json'));
if(sha(src)!=='f7ba2ab0f1ebbc7acf90c3f51d9102dc58884705bdad61fdf7e72ca517a854d7')throw Error('GLB bytes mismatch');
const targets=parseDistrictTargetPayload(JSON.parse(payload),'street');
const l=new GLTFLoader();l.register(()=>({name:'NO_BITMAP',loadTexture:async()=>new T.Texture()}));const root=(await l.parseAsync(src.buffer.slice(src.byteOffset,src.byteOffset+src.byteLength),'')).scene;const get=n=>root.getObjectByName('W26S_'+n);
const asph=get('Asphalt_0001'),matOriginal=[];asph.traverse(o=>{if(o instanceof T.Mesh&&o.material.name.includes('Salt_worn'))matOriginal.push([o,o.material]);});
const ctrl=mountStreet(root,targets);const f0={dt:1/60,time:0,hour:12,night:0,rain:0,wind:.2,x:0,z:-12.45,focus:null,seated:null,inspecting:true,low:false,muted:true};
const fail=[];let t=0;
function update(opts={},count=1){for(let i=0;i<count;i++){t+=1/60;ctrl.update({...f0,time:t,...opts});}root.updateMatrixWorld(true);}
const v=a=>new T.Vector3(...a),r=new T.Raycaster();
function path(o){const p=[];while(o&&o!==root){p.push(o.name);o=o.parent}return p.join('/')}
function cast(eye,at){r.set(v(eye),v(at).sub(v(eye)).normalize());const h=r.intersectObject(root,true).find(h=>{for(let o=h.object;o;o=o.parent)if(!o.visible)return false;return true});return h&&{node:path(h.object),point:h.point.toArray().map(x=>+x.toFixed(5)),dist:+h.point.distanceTo(v(at)).toFixed(5),face:h.faceIndex,mat:h.object.material?.name};}
const grid=new Set(),key=(i,j)=>i*1024+j,Q=[[Math.round(streetSpawn[0]*8),Math.round(streetSpawn[1]*8)]];
for(let k=0;k<Q.length;k++){const [i,j]=Q[k];if(grid.has(key(i,j))||Math.abs(i/8)>bounds.x||Math.abs(j/8)>bounds.z||hitsBlock(i/8,j/8,bodyRadius,streetBlocks))continue;grid.add(key(i,j));Q.push([i+1,j],[i-1,j],[i,j+1],[i,j-1]);}
const walk=([x,z])=>!hitsBlock(x,z,bodyRadius,streetBlocks)&&grid.has(key(Math.round(x*8),Math.round(z*8)));
const all=[...targets,streetReturn],aim=q=>{const [x,z]=q.stand,y=streetFloor(x,z)+eyeHeight,d=v(q.at).sub(v([x,y,z])).normalize();return {id:aimTarget(all,x,y,z,...d.toArray())?.id,pitch:Math.asin(d.y)}};
const wet=get('PuddleWet_0161'),ripple=get('RainRipple_0161'),loose=get('LooseLeaves_0011'),lid=get('BinLidGreen_0010'),petal=get('PetalPickup_0006');
const lidBase=lid.quaternion.clone(),leafBase=loose.position.clone();
const phases=[{name:'clear-day',opts:{rain:0,wind:.15,hour:12},count:60},{name:'rain-day',opts:{rain:.85,wind:.9,hour:8},count:90},{name:'rain-night',opts:{rain:.6,wind:.66,hour:22,night:1},count:90},{name:'after-rain-dry',opts:{rain:0,wind:.23,hour:15},count:1600}];
let rayCount=0;const results=targets.map(q=>({id:q.id,focus:q,expected:expected[q.id],aim:aim(q),walk:walk(q.stand),hits:[]}));
const phasesProof=[];
for(const p of phases){update(p.opts,p.count);for(let i=0;i<results.length;i++){const q=targets[i],h=cast(q.eye,q.at),matches=h?.node.includes('W26S_'+expected[q.id])||(q.id==='wg2a-0161'&&/W26S_(PuddleWet|RainRipple)_0161/.test(h?.node||''));
 if(matches&&h.dist<=.04)rayCount++;else fail.push({id:q.id,phase:p.name,h});
 results[i].hits.push({phase:p.name,hit:h});
}
 const wetRay=cast([-2.57,.70,1.13],[-2.57,.004,1.13]),rough=matOriginal[0][0].material.roughness;
 phasesProof.push({name:p.name,wet:wet.visible,ripple:ripple.visible,wetRay,roadRoughness:rough,leafOffset:loose.position.distanceTo(leafBase),rippleScale:ripple.scale.toArray()});
}
if(phasesProof[0].wet||!phasesProof[1].wet||!phasesProof[1].ripple||!phasesProof[2].wet||phasesProof[3].wet||phasesProof[3].ripple||!(phasesProof[0].roadRoughness>phasesProof[1].roadRoughness)||!phasesProof[1].wetRay.node.includes('PuddleWet')||phasesProof[1].leafOffset<.01)fail.push({phasesProof});
for(const q of results){const x=q.focus,s=cast([x.stand[0],.75,x.stand[1]],[x.stand[0],-.18,x.stand[1]]);q.standSupport=s;q.floor=streetFloor(...x.stand);if(!q.walk||q.aim.id!==q.id||Math.abs(q.aim.pitch)>1.47||!s||Math.abs(s.point[1]-q.floor)>.045)fail.push({id:q.id,aim:q.aim,walk:q.walk,s,floor:q.floor});}
const seat=targets.find(x=>x.id==='wg2a-0002').seat,seatHit=cast([seat[0],seat[1]+1,seat[2]],[seat[0],seat[1]-.15,seat[2]]);
if(!seatHit?.node.includes('Paving_0002')||Math.abs(seatHit.point[1]-seat[1])>.01||ctrl.seatYaw('wg2a-0002')!==-Math.PI/2)fail.push({seatHit});
const floorPoss=/Asphalt_0001|Paving_0002|Crosswalk_0014|CurbRamp_0164|Lightwell_0204|Threshold_0156|StoreStep_0207|PuddleResidue_0161/;
function route(points){let count=0,max=0;const touched=new Set();for(let i=1;i<points.length;i++){
 const a=points[i-1],b=points[i],n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.04);
 for(let j=0;j<=n;j++){const x=a[0]+(b[0]-a[0])*j/n,z=a[1]+(b[1]-a[1])*j/n;if(hitsBlock(x,z,bodyRadius,streetBlocks)){fail.push({route:'blocked',x,z});continue}
 const h=cast([x,.74,z],[x,-.18,z]),f=streetFloor(x,z);if(!h||!floorPoss.test(h.node)||Math.abs(h.point[1]-f)>.055){fail.push({route:'bad floor',x,z,h,f});continue}count++;max=Math.max(max,Math.abs(h.point[1]-f));touched.add(h.node);
 }}return {points,count,maxFloorError:max,touched:[...touched]};}
const routes={
 crossing:route([[0,-12.45],[0,-8.8],[4.35,-8.8],[0,-8.8],[0,-12.45]]),
 alley:route([[0,-12.45],[0,2.09],[-5.1,2.09],[-9.5,2.09],[-5.1,2.09],[0,2.09],[0,-12.45]]),
 shopSteps:route([[0,-12.45],[0,-5.73],[4.52,-5.73],[5.39,-5.73],[4.52,-5.73],[0,-5.73],[0,-12.45]])
};
for(const [k,n]of [['crossing','CurbRamp_0164'],['alley','Threshold_0156'],['shopSteps','StoreStep_0207']])if(!routes[k].touched.some(x=>x.includes(n)))fail.push({route:k,missing:n});
const returnHit=cast([0,.66,-12.45],streetReturn.at),returnAim=aim(streetReturn);
if(returnAim.id!==streetReturn.id||!walk(streetReturn.stand)||returnHit?.dist>.001||!returnHit?.node.includes('Asphalt_0001'))fail.push({returnHit,returnAim});
const binRay=()=>cast([-5.42,1.75,-8.04],[-5.42,.28,-8.04]);
const binProof=[{state:'closed',ray:binRay(),angle:lid.quaternion.angleTo(lidBase),label:ctrl.label('wg2a-0010')}];
ctrl.act('wg2a-0010');update({},105);binProof.push({state:'opened',ray:binRay(),angle:lid.quaternion.angleTo(lidBase),label:ctrl.label('wg2a-0010')});
ctrl.act('wg2a-0010');update({},105);binProof.push({state:'closed-again',ray:binRay(),angle:lid.quaternion.angleTo(lidBase),label:ctrl.label('wg2a-0010')});
if(!binProof[0].ray?.node.includes('BinLidGreen')||!binProof[1].ray?.node.includes('WasteBins')||binProof[1].angle<1.3||!(binProof[1].ray.point[1]<.55)||!binProof[2].ray?.node.includes('BinLidGreen')||binProof[2].angle>.001)fail.push({binProof});
const petalRay=()=>cast([4.88,.8,-3.79],[4.88,.10,-3.79]),petalProof=[{state:'present',visible:petal.visible,ray:petalRay()}];
ctrl.act('wg2a-0006');update();petalProof.push({state:'picked',visible:petal.visible,ray:petalRay(),remainingFocus:cast(targets.find(x=>x.id==='wg2a-0006').eye,targets.find(x=>x.id==='wg2a-0006').at)});
if(!petalProof[0].ray?.node.includes('PetalPickup')||petalProof[1].visible||petalProof[1].ray?.node.includes('PetalPickup')||!petalProof[1].remainingFocus?.node.includes('SophoraPetals'))fail.push({petalProof});
const acAlias={id:'wg2a-0203',primary:'wg2a-0055',eye:[4.95,5.31,7.20],at:[5.261,5.05,7.17],firstHit:cast([4.95,5.31,7.20],[5.261,5.05,7.17])};
if(!acAlias.firstHit?.node.includes('ACArray_0055'))fail.push({acAlias});
const boundary=[];for(const x of [-5.0,-2.6,0,2.6,5.0]){
 const y=streetFloor(x,11.70)+.62,h=cast([x,y,11.70],[x,y,12.26]),blocked=hitsBlock(x,12.27,bodyRadius,streetBlocks);boundary.push({x,y,blocked,hit:h});if(!blocked||!h?.node.includes('StreetContinuation'))fail.push({boundary:x,blocked,h});
}
ctrl.dispose();root.updateMatrixWorld(true);
const restored={lidClosed:lid.quaternion.angleTo(lidBase)<.001,petalVisible:petal.visible,wetHidden:!wet.visible,rippleHidden:!ripple.visible,leafOrigin:loose.position.distanceTo(leafBase)<1e-6,materialOriginal:matOriginal.every(([o,m])=>o.material===m)};
if(!Object.values(restored).every(Boolean))fail.push({restored});
console.log(JSON.stringify({exactAssetSHA:sha(src),payloadSHA:sha(payload),targetCount:targets.length,rayCount,walkGrid:grid.size,results,phasesProof,routes,seat:{seat,seatHit,yaw:-Math.PI/2},return:{focus:streetReturn,aim:returnAim,hit:returnHit},binProof,petalProof,acAlias,boundary,restored,fail,fullSiteBrowser:false,originalTravelScope:'actual current production V26 travel and target parser'},null,2));assert.deepEqual(fail,[]);assert.equal(rayCount,targets.length*phases.length);assert.equal(rayCount,112);releaseTree(root);});
