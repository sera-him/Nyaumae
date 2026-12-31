/** Real combined-model foot rays on all 20 new stand approaches; old street floor, no new controller. */
import fs from 'node:fs';import crypto from 'node:crypto';import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {hitsBlock,bodyRadius} from '../src/game/openWorld/localScene/donghai/travel.ts';
import {mountStreet,streetBlocks,streetFloor,streetSpawn} from '../src/game/openWorld/localScene/donghai/streetController.ts';
const b=fs.readFileSync('public/local-scene/donghai/street-original-v28.glb'),hash=crypto.createHash('sha256').update(b).digest('hex'),expected=JSON.parse(fs.readFileSync('world/donghai/wave8-street-details/append-proof.json')).combinedGLBSha256;if(hash!==expected)throw Error('wrong combined asset');
const full=JSON.parse(fs.readFileSync('world/donghai/wave8-street-details/combined-targets-v1-exact.json')).targets,additional=JSON.parse(fs.readFileSync('world/donghai/wave8-street-details/additional-blocks.json')),blocks=[...streetBlocks,...additional];
const l=new GLTFLoader();l.register(()=>({name:'NO_BITMAP',loadTexture:async()=>new T.Texture()}));const root=(await l.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;const ctrl=mountStreet(root,full);ctrl.update({dt:1/60,time:0,hour:12,night:0,rain:0,wind:0,x:0,z:-12.45,focus:null,seated:null,inspecting:true,low:false,muted:true});root.updateMatrixWorld(true);
const ray=new T.Raycaster(),v=a=>new T.Vector3(...a);
function path(o){const p=[];while(o&&o!==root){p.push(o.name);o=o.parent}return p.join('/')}
function cast(from,to){ray.set(v(from),v(to).sub(v(from)).normalize());const h=ray.intersectObject(root,true).find(h=>{for(let o=h.object;o;o=o.parent)if(!o.visible)return false;return true});return h&&{node:path(h.object),point:h.point.toArray().map(x=>+x.toFixed(5)),face:h.faceIndex,mat:h.object.material?.name};}
const fail=[],results=[];
function route(t){const [x,z]=t.stand,spawn=streetSpawn.slice(0,2),id=t.id.slice(-4);
 if(x< -5.8)return [spawn,[0,2.09],[-5.10,2.09],[x,2.09],[x,z]];
 if(id==='0261')return [spawn,[-4.50,-12.45],[x,z]];
 if(id==='0155')return [spawn,[0,-8.8],[-4.20,-8.8],[x,z]];
 if(id==='0305'||id==='0154'){const pts=[spawn,[0,5.8],[4.25,5.8]];return id==='0154'?[...pts,[5.13,5.8],[5.13,7.87],[x,z]]:[...pts,[x,z]];}
 return [spawn,[0,z],[x,z]];
}
for(const t of full.slice(28)){
 let count=0,maxFloorError=0;const points=route(t),touched=new Set(),problems=[];
 for(let k=1;k<points.length;k++){const a=points[k-1],bb=points[k],n=Math.max(1,Math.ceil(Math.hypot(a[0]-bb[0],a[1]-bb[1])/.04));
 for(let j=0;j<=n;j++){const x=a[0]+(bb[0]-a[0])*j/n,z=a[1]+(bb[1]-a[1])*j/n;
 const h=cast([x,.74,z],[x,-.18,z]),f=streetFloor(x,z),blocked=hitsBlock(x,z,bodyRadius,blocks),dy=h?Math.abs(h.point[1]-f):Infinity;
 if(blocked||!h||dy>.055){problems.push({x,z,blocked,hit:h,f,dy});continue;}count++;maxFloorError=Math.max(maxFloorError,dy);touched.add(h.node);
 }}if(problems.length)fail.push({id:t.id,count:problems.length,first:problems.slice(0,5)});results.push({id:t.id,points,count,maxFloorError,touched:[...touched],failCount:problems.length});
}
const blockExpected=['EntryLineBox_0109','PoleGuyAnchor_0261','RainpipeElbow_0404','AlleyRearStep_0259','CinderHeap_0510','BrickStack_0602','BasketStack_0705','StreetHydrant_0555'];
const guardProof=additional.map((b,i)=>{const rayY=i===0?2.36:1.6,h=cast([b[0],rayY,b[1]],[b[0],-.15,b[1]]),ok=h?.node.includes('W28S_'+blockExpected[i])&&hitsBlock(b[0],b[1],bodyRadius,blocks);if(!ok)fail.push({guard:i,expected:blockExpected[i],hit:h});return {block:b,expected:blockExpected[i],actualHit:h,blocked:!!ok};});
console.log(JSON.stringify({exactCombinedSHA:hash,routeCount:results.length,physicalNewLegSamples:results.reduce((a,b)=>a+b.count,0),results,guardProof,fail},null,2));if(fail.length)process.exit(1)
