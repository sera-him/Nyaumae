import * as T from 'three';
import {bodyRadius,hitsBlock} from './travel';
import type{Focus,StreetController,TargetBehavior,WalkDomain}from './types';
type Config=Extract<TargetBehavior,{kind:'clip-toggle'}>;
/** Actual authored GLTF tracks only. Never interpret loaded text as code. */
export function mountClipBehaviors(root:T.Group,base:StreetController,targets:readonly Focus[],aliases:Readonly<Record<string,string>>={},domain?:WalkDomain):StreetController{
 const mixers=new Map<T.Object3D,T.AnimationMixer>();
 type Entry={b:Config;action:T.AnimationAction;clip:T.AnimationClip;label:string;open:boolean;goal:boolean;busy:boolean};
 const entries=new Map<string,Entry>(),trackOwners=new Set<string>();let x=0,z=0,disposed=false;
 for(const t of targets){
  const b=t.behavior;if(b?.kind!=='clip-toggle')continue;
  const matches:{owner:T.Object3D;clip:T.AnimationClip}[]=[];
  root.traverse(o=>{for(const clip of o.animations??[])if(clip.name===b.clip)matches.push({owner:o,clip})});
  if(matches.length!==1||!t.action)throw Error('Missing or ambiguous physical clip '+t.id);
  const {owner,clip}=matches[0],node=owner.getObjectByName(b.node);
  if(!node||clip.duration<.1||clip.duration>20||!Number.isFinite(clip.duration))throw Error('Invalid original animation '+t.id);
  let changed=false;const bindings=new Set<string>();
  for(const track of clip.tracks){
   const path=T.PropertyBinding.parseTrackName(track.name),key=path.nodeName;
   if(!key||!['position','quaternion','scale','morphTargetInfluences'].includes(path.propertyName)||path.objectName||!track.times.length||!track.values.length)throw Error('Unsupported physical track '+t.id);
   const nodes:T.Object3D[]=[];owner.traverse(o=>{if(o.name===key||o.uuid===key)nodes.push(o)});
   if(nodes.length!==1)throw Error('Nonunique physical pivot '+key);
   const token=nodes[0].uuid+':'+path.propertyName;if(trackOwners.has(token))throw Error('Overlapping physical actions '+t.id);bindings.add(token);
   const size=track.getValueSize(),v=track.values;for(let j=size;j<v.length;j++)if(Math.abs(v[j]-v[j%size])>1e-5)changed=true;
   if(b.mode==='pulse')for(let j=0;j<size;j++)if(Math.abs(v[j]-v[v.length-size+j])>1e-4)throw Error('Pulse must return actual pose '+t.id);
  }
  if(!changed)throw Error('Static animation cannot be claimed '+t.id);
  for(const token of bindings)trackOwners.add(token);
  let mixer=mixers.get(owner);if(!mixer){mixer=new T.AnimationMixer(owner);mixers.set(owner,mixer)}
  const action=mixer.clipAction(clip).setLoop(T.LoopOnce,1);action.clampWhenFinished=true;action.play();action.paused=true;action.time=0;
  entries.set(t.id,{b,action,clip,label:t.action,open:false,goal:false,busy:false});
 }
 for(const [alias,id] of Object.entries(aliases))if(!targets.some(t=>t.id===alias&&t.action)||entries.has(alias)||!entries.has(id))throw Error("Invalid physical clip alias "+alias);
 for(const m of mixers.values())m.update(0);
 return {...base,
  label(id){const e=entries.get(aliases[id]??id);return e?e.goal&&e.b.mode==='toggle'?e.b.closeAction:e.label:base.label?.(id)},
  act(id){const e=entries.get(aliases[id]??id);if(!e)return base.act?.(id);if(e.busy)return '正在完成动作';const g=e.b.gate;if(g&&hitsBlock(x,z,bodyRadius,g.sweep,domain))return '请先离开运动范围';
   e.goal=e.b.mode==='pulse'||!e.open;e.busy=true;e.action.reset();e.action.setEffectiveTimeScale(e.goal?1:-1);e.action.time=e.goal?0:e.clip.duration;e.action.play();return e.goal?e.b.openedNote:e.b.closedNote;},
  blocked(px,pz,r){if(base.blocked?.(px,pz,r))return true;for(const e of entries.values()){const g=e.b.gate;if(g&&hitsBlock(px,pz,r,e.busy?g.sweep:e.open?g.open:g.closed,domain))return true;}return false;},
  syncPlayer(px,pz,yaw){x=px;z=pz;base.syncPlayer?.(px,pz,yaw);},
  update(f){x=f.x;z=f.z;base.update?.(f);for(const m of mixers.values())m.update(f.dt);for(const e of entries.values())if(e.busy&&e.action.paused){e.busy=false;e.open=e.b.mode==='toggle'&&e.goal;if(e.b.mode==='pulse')e.goal=false;}},
  dispose(){if(disposed)return;disposed=true;try{for(const [owner,m] of mixers){m.stopAllAction();m.uncacheRoot(owner)}entries.clear();mixers.clear()}finally{base.dispose?.()}},
 };
}