import type { Focus, XYZ, TargetBehavior, Block, Street } from './types';

// Data only. Never interpret loaded labels or behavior descriptors as executable code.
export const DISTRICT_TARGET_MAX_BYTES=1024*1024;
const ALLOWED=new Set(['id','at','stand','eye','action','seat','reach','behavior']);
function vector(value:unknown,length:number,label:string):number[]{
  if(!Array.isArray(value)||value.length!==length||!value.every(v=>typeof v==='number'&&Number.isFinite(v)))throw Error('Invalid target vector '+label);
  return value.slice();
}
function actionText(value:unknown,label:string):string{
  if(typeof value!=='string'||!value.trim()||value.length>200)throw Error('Invalid target behavior text '+label);
  return value;
}
function behavior(value:unknown,id:string):TargetBehavior{
  if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid target behavior '+id);
  const b=value as Record<string,unknown>,node=b.node;
  if(typeof node!=='string'||!(/^[A-Za-z][A-Za-z0-9_]{0,79}$/).test(node))throw Error('Invalid target behavior node '+id);
  if(b.kind==='spring-grip'){
    if(Object.keys(b).some(k=>!['kind','node','phase'].includes(k))||typeof b.phase!=='number'||!Number.isInteger(b.phase)||b.phase<0||b.phase>99)throw Error('Invalid spring grip '+id);
    return {kind:b.kind,node,phase:b.phase};
  }
  if(b.kind==='fixed-grip'){
    if(Object.keys(b).some(k=>!['kind','node','releaseAction','heldNote','releaseNote'].includes(k)))throw Error('Invalid fixed grip '+id);
    return {kind:b.kind,node,releaseAction:actionText(b.releaseAction,id),heldNote:actionText(b.heldNote,id),releaseNote:actionText(b.releaseNote,id)};
  }
  if(b.kind==='place-prop'){
    if(Object.keys(b).some(k=>!['kind','node','route','duration','removeAction','placedNote','removedNote'].includes(k))||
       !Array.isArray(b.route)||b.route.length!==3||typeof b.duration!=='number'||!Number.isFinite(b.duration)||b.duration<.2||b.duration>2.5)throw Error('Invalid placement '+id);
    const route=b.route.map((v,i)=>vector(v,3,id+'.route'+i)) as [XYZ,XYZ,XYZ];
    if(route.some((v,i)=>i>0&&Math.hypot(...v.map((x,j)=>x-route[i-1][j]))>2.5))throw Error('Placement route exceeds local space '+id);
    return {kind:b.kind,node,route,duration:b.duration,removeAction:actionText(b.removeAction,id),placedNote:actionText(b.placedNote,id),removedNote:actionText(b.removedNote,id)};
  }
  if(b.kind==='clip-toggle'){
    if(Object.keys(b).some(k=>!['kind','node','clip','mode','closeAction','openedNote','closedNote','gate'].includes(k))||
      typeof b.clip!=='string'||!(/^[A-Za-z][A-Za-z0-9_-]{0,99}$/).test(b.clip)||!['toggle','pulse'].includes(String(b.mode)))throw Error('Invalid physical clip '+id);
    let gate:Extract<TargetBehavior,{kind:'clip-toggle'}>['gate'];
    if(b.gate!==undefined){
      if(b.mode!=='toggle'||!b.gate||typeof b.gate!=='object'||Array.isArray(b.gate))throw Error('Invalid clip gate '+id);
      const g=b.gate as Record<string,unknown>,blocks=(value:unknown)=>{
        if(!Array.isArray(value)||value.length>12)throw Error('Invalid gate blocks '+id);
        return value.map(x=>{if(!Array.isArray(x)||![4,5].includes(x.length))throw Error('Invalid gate block '+id);const q=vector(x,x.length,id);if(Math.abs(q[0])>15||Math.abs(q[1])>14||q[2]<=0||q[3]<=0||q[2]>8||q[3]>8||Math.abs(q[4]??0)>7)throw Error('Invalid gate bounds '+id);return q as Block;});
      };
      if(Object.keys(g).some(k=>!['closed','open','sweep'].includes(k)))throw Error('Unknown gate key '+id);
      gate={closed:blocks(g.closed),open:blocks(g.open),sweep:blocks(g.sweep)};if(!gate.closed.length||!gate.sweep.length)throw Error('Missing actual gate sweep '+id);
    }
    return {kind:b.kind,node,clip:b.clip,mode:b.mode as 'toggle'|'pulse',closeAction:actionText(b.closeAction,id),openedNote:actionText(b.openedNote,id),closedNote:actionText(b.closedNote,id),...(gate?{gate}:{})};
  }
  throw Error('Unknown target behavior '+id);
}
export function parseStreetTargets(value:unknown):Focus[]{
  if(!Array.isArray(value)||!value.length||value.length>5000)throw Error('Invalid district target list');
  const ids=new Set<string>(),pivots=new Set<string>();
  return value.map((raw:unknown)=>{
    if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Invalid district target');
    const input=raw as Record<string,unknown>,id=input.id;
    if(typeof id!=='string'||!/^wg2[ab]-[0-9]{4}$/.test(id)||ids.has(id)||Object.keys(input).some(k=>!ALLOWED.has(k)))throw Error('Invalid or duplicate target '+String(id));
    ids.add(id);
    const focus:Focus={id,at:vector(input.at,3,id+'.at') as XYZ,stand:vector(input.stand,2,id+'.stand') as [number,number]};
    if(input.eye!==undefined)focus.eye=vector(input.eye,3,id+'.eye') as XYZ;
    if(input.action!==undefined){if(typeof input.action!=='string'||!input.action.trim()||input.action.length>200)throw Error('Invalid target action '+id);focus.action=input.action;}
    if(input.seat!==undefined)focus.seat=vector(input.seat,3,id+'.seat') as XYZ;
    if(input.reach!==undefined){if(typeof input.reach!=='number'||!Number.isFinite(input.reach)||input.reach<=0||input.reach>13)throw Error('Invalid target reach '+id);focus.reach=input.reach;}
    if(input.behavior!==undefined){
      if(!focus.action||focus.seat)throw Error('Grip action requires its own non-seat focus '+id);
      const config=behavior(input.behavior,id);
      if(pivots.has(config.node))throw Error('Duplicate target behavior node '+id);
      if(config.kind==='place-prop'&&Math.hypot(...config.route[2].map((x,i)=>x-focus.at[i]))>.5)throw Error('Placement destination too far from the original focus '+id);
      pivots.add(config.node);focus.behavior=config;
    }
    return focus;
  });
}
export type DistrictPayload={targets:Focus[];layout?:{blocks:Block[];fallbackBlocks?:Block[]}};
function layoutBlocks(value:unknown):Block[]{
  if(!Array.isArray(value)||!value.length||value.length>1024)throw Error('Invalid district layout length');
  return value.map(b=>{
    if(!Array.isArray(b)||!(b.length===4||b.length===5))throw Error('Invalid district layout block');
    const q=vector(b,b.length,'layout');
    if(Math.abs(q[0])>64||Math.abs(q[1])>64||q[2]<=0||q[3]<=0||q[2]>64||q[3]>64||Math.abs(q[4]??0)>7)throw Error('Invalid district layout bounds');
    return q as Block;
  });
}
export function parseDistrictPayload(value:unknown,district:string):DistrictPayload{
  if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid district payload');
  const data=value as Record<string,unknown>,v=data.version;
  if((v!==1&&v!==2)||data.district!==district||Object.keys(data).some(k=>!['version','district','targets',...(v===2?['layout']:[])].includes(k)))throw Error('Invalid district payload version or identity');
  const targets=parseStreetTargets(data.targets);
  if(v===1)return {targets};
  const raw=data.layout as Record<string,unknown>;
  if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).some(k=>!['blocks','fallbackBlocks'].includes(k)))throw Error('Invalid district layout');
  return {targets,layout:{blocks:layoutBlocks(raw.blocks),...(raw.fallbackBlocks!==undefined?{fallbackBlocks:layoutBlocks(raw.fallbackBlocks)}:{})}};
}
export function parseDistrictTargetPayload(value:unknown,district:string):Focus[]{return parseDistrictPayload(value,district).targets;}
export function resolveDistrictLayout(street:Street,payload:DistrictPayload):Street{
  const l=payload.layout;
  if(!street.layoutExternal){if(l)throw Error('Unexpected district layout');return street;}
  if(!l||street.blocks.length||Boolean(street.fallback)!==Boolean(l.fallbackBlocks)||street.fallback?.blocks.length)throw Error('Missing or inconsistent district layout');
  return {...street,blocks:l.blocks,...(street.fallback?{fallback:{...street.fallback,blocks:l.fallbackBlocks!}}:{})};
}
