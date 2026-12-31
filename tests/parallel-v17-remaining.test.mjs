import {hydrateDistrict} from './donghai-target-fixture.mjs';
import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import * as T from 'three';import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {parseDistrictTargetPayload} from '../src/game/openWorld/localScene/donghai/targetData.ts';import {prepareBlock,releaseTree} from '../src/game/openWorld/localScene/donghai/resources.ts';import {bodyRadius,hitsBlock,aimTarget,eyeHeight} from '../src/game/openWorld/localScene/donghai/travel.ts';import {mountClipBehaviors} from '../src/game/openWorld/localScene/donghai/clipBehaviors.ts';
const dir='public/local-scene/donghai/',survey=JSON.parse(fs.readFileSync('tests/wave4-remaining-survey.json','utf8')),V15={port:['port-7eeca2f9a2eaa8cbec8a.json',130],transit:[null,143],shops:[null,0],residence:['residence-f6b259c8f2340b2fb307.json',73],campus:['campus-d60d7342100356fe034d.json',22]};
const prior=JSON.parse(fs.readFileSync('tests/wave4-v16-prefix.json','utf8')),finalCounts={port:164,transit:203,shops:17,residence:122,campus:85};
const l=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);l.register(()=>({name:'BlankSourceTextures',loadTexture:async()=>new T.Texture()}));
const load=async f=>{const b=fs.readFileSync(dir+f),g=await l.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');g.scene.animations=g.animations;return g.scene;};
for(const [area,src] of Object.entries(survey))test(area+' Wave4 actual original meshes, standing, physical behavior and preserved prior targets',async()=>{
 const {default:rawStreet}=await import('../src/game/openWorld/localScene/donghai/'+area+'.ts'),s=hydrateDistrict(rawStreet,area),targets=parseDistrictTargetPayload(JSON.parse(fs.readFileSync(dir+s.targetFile,'utf8')),area),[old,n]=V15[area];assert.equal(prior[area][1]+src.length,finalCounts[area]);assert.equal(targets.length,finalCounts[area]+(area==="transit"||area==="residence"?2:area==="campus"?1:0));assert.deepEqual(targets.slice(0,prior[area][1]),JSON.parse(fs.readFileSync(dir+"targets/"+prior[area][0],"utf8")).targets);if(old)assert.deepEqual(targets.slice(0,n),JSON.parse(fs.readFileSync(dir+'targets/'+old,'utf8')).targets);
 const root=await load(s.file);for(const e of s.extras??[]){const o=await load(e.file);o.name='DistrictExtra:'+e.file;o.position.set(...e.at);o.rotation.y=e.yaw??0;root.add(o)}const m=prepareBlock(root),base=s.mount(root,targets),ctrl=targets.some(t=>t.behavior?.kind==='clip-toggle')?mountClipBehaviors(root,base,targets,s.clipAliases):base;
 const f={dt:1/60,time:0,hour:13,night:0,rain:0,wind:0,x:s.spawn[0],z:s.spawn[1],focus:null,seated:null,inspecting:false,low:true,muted:true,yaw:0};
 function tick(n=60,x=f.x,z=f.z){f.x=x;f.z=z;ctrl.syncPlayer?.(x,z,0);for(let i=0;i<n;i++){f.time+=f.dt;ctrl.update(f)}root.updateMatrixWorld(true)}
 function block(x,z){return hitsBlock(x,z,bodyRadius,s.blocks)||!!ctrl.blocked?.(x,z,bodyRadius)}
 if(area==='transit')f.rain=1;tick(120);
 if(area==='campus'){tick(2,2.79,-10.32);assert(ctrl.act('campus-canteen-door'));tick(140);assert(!block(3.408,-10.32))}
 if(area==='shops'){assert(block(0,2.938));tick(120,0,4.14);assert(!block(0,2.938),'actual sensor doors did not open')}
 function hits(from,to){const p=new T.Vector3(...from),r=new T.Raycaster(p,new T.Vector3(...to).sub(p).normalize());return r.intersectObject(root,true).filter(h=>{for(let o=h.object;o;o=o.parent)if(!o.visible)return false;return true;})}
 function matches(hit,nodes){return !!hit&&nodes.some(name=>name&&root.getObjectByName(name)?.getObjectById(hit.object.id))}
 const failed=[],proof=[];
 for(const t of targets){const[x,z]=t.stand;tick(1,x,z);const y=(ctrl.floor?.(x,z)??0)+eyeHeight,vec=new T.Vector3(...t.at).sub(new T.Vector3(x,y,z)).normalize();if(block(x,z)||aimTarget([...targets,...s.controls??[]],x,y,z,...vec.toArray())?.id!==t.id)failed.push(t.id+' current stand or aim');}

 for(const sv of src){const t=targets.find(t=>t.id===sv.id);if(!t){failed.push(sv.id+' missing');continue}const [x,z]=t.stand;tick(1,x,z);const y=(ctrl.floor?.(x,z)??0)+eyeHeight,v=new T.Vector3(...t.at).sub(new T.Vector3(x,y,z)).normalize(),aim=aimTarget([...targets,...s.controls??[]],x,y,z,...v.toArray())?.id;
  if(block(x,z))failed.push(t.id+' blocked');if(aim!==t.id)failed.push(t.id+' reticle '+aim);
  const view=ctrl.actionView?.(t.id)??t,ray=hits(view.eye,view.at),opaque=ray.find(h=>!h.object.material?.transparent),pass=matches(ray[0],sv.nodes)||matches(opaque,sv.nodes);
  if(!pass)failed.push(t.id+' close-first '+ray[0]?.object.name+' opaque '+opaque?.object.name+' expected '+sv.nodes.join(','));
  proof.push({id:t.id,aim,first:ray[0]?.object.name,opaque:opaque?.object.name,stand:[x,z],pass});
 }
 if(area!=='port')for(const t of targets.slice(prior[area][1]).filter(x=>x.behavior?.kind==='clip-toggle')){const b=t.behavior,clip=root.animations.find(c=>c.name===b.clip);assert(clip,t.id);const nodes=clip.tracks.map(tr=>root.getObjectByName(T.PropertyBinding.parseTrackName(tr.name).nodeName));assert(nodes.every(Boolean));const [x,z]=t.stand;tick(2,x,z);const originals=nodes.map(node=>node.matrix.clone());assert(ctrl.act(t.id));tick(Math.max(2,Math.floor(clip.duration*60*(b.mode==='pulse'?.35:1.2))),x,z);assert(nodes.some((node,i)=>!node.matrix.equals(originals[i])),t.id+' actual clip motion');if(b.mode==='toggle')assert(ctrl.act(t.id));tick(Math.ceil(clip.duration*60)+7,x,z);assert(nodes.every((node,i)=>node.matrix.elements.every((v,j)=>Math.abs(v-originals[i].elements[j])<.003)),t.id+' actual clip returns');}
 if(area==='campus'){const t=targets.find(t=>t.id==='wg2b-1759'),base=targets.find(t=>t.id==='wg2b-1058'),node=root.getObjectByName(base.behavior.node),start=node.matrix.clone();tick(2,...t.stand);assert(ctrl.act(t.id));tick(140,...t.stand);assert(!node.matrix.equals(start));assert(ctrl.act(base.id));tick(140,...t.stand);assert(node.matrix.elements.every((v,j)=>Math.abs(v-start.elements[j])<.003));}
 if(area==='port')for(const t of targets.slice(prior[area][1]).filter(t=>t.seat)){assert(!block(...t.stand));assert(Number.isFinite(ctrl.seatYaw(t.id)));}

 console.log(JSON.stringify({area,metrics:{triangles:m.triangles,draws:m.draws},count:src.length,proof,failed}));ctrl.dispose?.();releaseTree(root);assert.deepEqual(failed,[]);
});
