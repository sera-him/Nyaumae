import * as THREE from 'three';
import type { Input } from '../../input';
import { atmosphere } from './atmosphere';
import { StreetAssets, prepareBlock, releaseTree } from './resources';
import { aimTarget, bodyRadius, eyeHeight, hitsBlock, sunset, type Place, type TripListener, type TripState, type Weather } from './travel';
import type { Focus, Street, StreetController, StreetFrame } from './types';
import { QICHAO_TRANSFER, QICHAO_TRANSFER_ID, type LocalPortPosition } from '../../qichaoTravel';
import { invalidateTreeGpu } from '../../gpuLifetime';
import { parseDistrictPayload, resolveDistrictLayout, type DistrictPayload, DISTRICT_TARGET_MAX_BYTES } from './targetData';

// Explicitly load just the eight district modules. Authoring/tool/helper files are not lazy renderer entries.
const modules=import.meta.glob<{default:Street}>(['./residence.ts','./market.ts','./shops.ts','./shopsb.ts','./shopsc.ts','./transit.ts','./port.ts','./ferry.ts','./campus.ts','./community.ts','./street.ts','./parking.ts','./bridge.ts']);
const BASE='/local-scene/donghai/';
import { MODEL_REVISIONS,DISTRICT_NAMES_REVISION } from './resourceRevisions.generated';
const modelURL=(file:string,legacy?:Record<string,string>)=>{const rev=(MODEL_REVISIONS as Record<string,string>)[file]??legacy?.[file];if(!rev)throw Error('Unknown district model '+file);return BASE+file+'?rev='+rev;};
interface DistrictOptimization{
 beforeRender?(camera:THREE.Camera,low:boolean,shadows:boolean,singleMainPass:boolean):void;
 restore?():void;dispose():void;info?():unknown;
}
async function loadDistrictOptimization(place:Place,root:THREE.Group,signal:AbortSignal):Promise<DistrictOptimization|undefined>{
 signal.throwIfAborted();
 try{
  if(place==='transit'&&(MODEL_REVISIONS as Record<string,string>)['transit.glb']==='9e8a2ba4a1b91a56cf97'){
   const {mountOpaqueBatches}=await import('./transit-exact-batches');signal.throwIfAborted();
   const opt=mountOpaqueBatches(root);return {dispose:opt.dispose,info:()=>({batches:opt.count,sourcePrimitiveCount:opt.sourcePrimitiveCount,drawReduction:opt.drawReduction})};
  }
  if(place==='market'&&MODEL_REVISIONS['market.glb']==='02fd78405524771ce8c7'){
   const {openMarketViewOptimization}=await import('./market-view-guard.mjs');return await openMarketViewOptimization(root,signal);
  }
 }catch{signal.throwIfAborted();}
 return undefined; // Optional optimization failure preserves the verified full original model.
}
interface Loaded {
  street:Street;
  scene:THREE.Scene;
  root:THREE.Group;
  controller:StreetController;
  light:ReturnType<typeof atmosphere>;
  block:ReturnType<typeof prepareBlock>;
  optimization?:DistrictOptimization;
  usingFallback?:boolean;
}

export class DonghaiWalk {
  private readonly assets=new StreetAssets();
  private readonly targetPayloads=new Map<string,DistrictPayload>();
  private readonly camera=new THREE.PerspectiveCamera(61,1,.018,255);
  private readonly foot=new THREE.Vector3();
  private readonly gaze=new THREE.Vector3();
  private readonly delta=new THREE.Vector3();
  private readonly input:Input;
  private readonly report:TripListener;
  private readonly state:TripState;
  private readonly click:()=>void;
  private request=new AbortController();
  private current?:Loaded;
  private yaw=0;
  private pitch=0;
  private time=0;
  private noteTime=0;
  private steps=0;
  private moving=0;
  private yawExtra=0;
  private pitchExtra=0;
  private locked:Focus|null=null;
  private previousMinute=-1;
  private dead=false;
  private gpuPaused=false;
  private aimTargets:Focus[]=[];
  private resume?:LocalPortPosition;
  private transferring=false;
  private localReturn:Array<{from:Place;to:Place;arrival:[number,number,number,number]}>=[];
  private preparingPack=false;
  private readonly transfer?: (state:LocalPortPosition)=>Promise<boolean>;
  private readonly flushReleasedGraphics?:()=>void;
  private readonly exit:()=>void;
  private readonly frame:StreetFrame={
    dt:0,time:0,hour:15.75,night:0,rain:0,wind:0,x:0,z:0,focus:null,seated:null,inspecting:false,low:false,muted:true,
  };
  constructor(input:Input,report:TripListener,exit:()=>void,click:()=>void,place:Place,low:boolean,muted:boolean,transfer?:(state:LocalPortPosition)=>Promise<boolean>,resume?:LocalPortPosition,flushReleasedGraphics?:()=>void){
    this.input=input; this.report=report; this.exit=exit; this.click=click;this.transfer=transfer;this.resume=resume;this.flushReleasedGraphics=flushReleasedGraphics;
    this.state={place,loading:true,failed:false,targets:[],names:{},current:null,
      seated:false,inspecting:false,hour:15.75,weather:'clear',auto:true,low,muted,note:'',help:false,visits:0};
    this.camera.rotation.order='YXZ';
    this.input.setEnabled(false); this.input.setEnabled(true);
    void this.visit(place);
  }
  private send(){
    const s=this.state,t=s.current;
    s.action=this.gpuPaused?undefined:s.seated?'起身':t?.seat?'坐下':t?(this.current?.controller.label?.(t.id)??t.action):undefined;
    s.alternateAction=this.gpuPaused||!t?undefined:s.seated?this.current?.controller.seatedAlternateLabel?.(t.id):this.current?.controller.alternateLabel?.(t.id);
    if(!this.dead)this.report({...s});
  }
  private release(){
    if(!this.current)return;
    const {scene,controller,light,optimization}=this.current;
    this.current=undefined;
    try{optimization?.dispose();}finally{try{controller.dispose?.();}finally{try{light.dispose();}finally{try{releaseTree(scene);}finally{this.flushReleasedGraphics?.();}}}}
  }
  private async districtPayload(file:string,place:Place,signal:AbortSignal):Promise<DistrictPayload>{
    if(!/^targets\/[a-z]+-[0-9a-f]{20}\.json$/.test(file))throw Error('Invalid district target path '+place);
    let data=this.targetPayloads.get(file);
    if(data){this.targetPayloads.delete(file);this.targetPayloads.set(file,data);return data;}
    // Layout coordinates are security-/collision-sensitive and only accepted from their exact revision.
    const response=await fetch(BASE+file,{signal,redirect:'error'});
    if(!response.ok||!/(?:application\/json|\+json)/i.test(response.headers.get('Content-Type')??'')||!response.body)throw Error('District target payload '+response.status+' '+place);
    const reader=response.body.getReader(),chunks:Uint8Array[]=[];let n=0;
    try{for(;;){signal.throwIfAborted();const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>DISTRICT_TARGET_MAX_BYTES)throw Error('District target payload too large');chunks.push(value);}}
    catch(e){await reader.cancel(e).catch(()=>{});throw e;}finally{reader.releaseLock();}
    const bytes=new Uint8Array(n);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.byteLength;}
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
    if(!file.endsWith('-'+hash.slice(0,20)+'.json'))throw Error('District target revision mismatch');
    data=parseDistrictPayload(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)),place);
    signal.throwIfAborted();this.targetPayloads.set(file,data);
    while(this.targetPayloads.size>11)this.targetPayloads.delete(this.targetPayloads.keys().next().value!);
    return data;
  }
  private async authoredTargets(street:Street,place:Place,signal:AbortSignal):Promise<Focus[]>{
    if(!street.targetFile)return [...street.targets,...(street.additionalTargets??[])];
    if(street.targets.length)throw Error('Invalid district target path '+place);
    const data=await this.districtPayload(street.targetFile,place,signal);
    return [...data.targets,...(street.additionalTargets??[])];
  }
  async visit(place:Place,arrival?:[number,number,number,number?]){
    if(this.dead||this.gpuPaused)return;
    if(!arrival)this.localReturn=[];
    this.request.abort();
    this.request=new AbortController();
    const {signal}=this.request;
    let prepared:{bytes:ArrayBuffer;member:import('./regionPack').RegionMember}|undefined;let directFallback=false;
    let preflight:Street|undefined;
    // Do not discard the currently playable scene before validating a migrated area's exact data.
    const module=modules['./'+place+'.ts'];
    if(!module)return false;
    try{
      const {default:street}=await module();signal.throwIfAborted();
      if(street.layoutExternal){
        this.preparingPack=true;this.input.setEnabled(false);
        if(!street.targetFile)throw Error('Missing district layout identity');
        preflight=resolveDistrictLayout(street,await this.districtPayload(street.targetFile,place,signal));
      }
    }catch{
      if(signal.aborted)return false;
      this.preparingPack=false;this.input.setEnabled(true);
      if(this.current){this.note('区域布局不可用，已保留原地');return false;}
      this.state.failed=true;this.state.loading=false;this.send();return false;
    }

    if(place==='shops'||place==='shopsb'||place==='shopsc'){
      const load=modules['./'+place+'.ts'];if(!load)return false;
      this.preparingPack=true;this.input.setEnabled(false);this.note('正在核验街区资源');
      try{const {default:street}=await load();const member=street.packMember;if(!member)throw Error('missing pack member');
        try{prepared={bytes:await this.assets.preparePack(modelURL(street.file),member,signal),member};}
        catch(error){const f=street.fallback;if(place!=='shops'||!f||signal.aborted)throw error;prepared={bytes:await this.assets.prepareDirectMember(modelURL(f.file,f.revisions),member,signal),member};directFallback=true}
        signal.throwIfAborted()}
      catch{if(!signal.aborted){this.input.setEnabled(true);this.note('街区资源不可用，已保留原地');}return false}
      finally{if(!signal.aborted)this.preparingPack=false;}
    }else this.preparingPack=false;
    const last=this.current?{place:this.state.place,arrival:[this.foot.x,this.foot.z,this.yaw,this.pitch]as[number,number,number,number]}:undefined;
    this.release();
    const state=this.state;
    // The guide disables movement while it owns focus. A district change also closes it.
    this.input.setEnabled(true);
    this.input.resetAll();
    this.yawExtra=this.pitchExtra=0;
    this.locked=null;
    Object.assign(state,{place,loading:true,failed:false,seated:false,inspecting:false,current:null,targets:[],help:false,note:''});
    this.send();
    let scene:THREE.Scene|undefined;
    let controller:StreetController|undefined;
    let light:ReturnType<typeof atmosphere>|undefined;
    let optimization:DistrictOptimization|undefined;
    try {
      const load=modules['./'+place+'.ts'];
      if(!load)throw new Error('Missing district '+place);
      let street=preflight??(await load()).default;
      let usingFallback=false;
      signal.throwIfAborted();
      if(!Object.keys(state.names).length) {
        const res=await fetch(BASE+'names.json?rev='+DISTRICT_NAMES_REVISION,{signal});
        if(!res.ok)throw new Error('District directory '+res.status);
        state.names=await res.json();
      }
      const assemble=async(s:Street,legacy?:Record<string,string>,verified=s.packMember?prepared:undefined)=>{
        if(s.packMember&&!verified)throw Error('unverified packed region');
        const root=await this.assets.load(modelURL(s.file,legacy),signal,verified);
        try{for(const extra of s.extras??[]){const detail=await this.assets.load(modelURL(extra.file,legacy),signal);detail.name='DistrictExtra:'+extra.file;detail.position.set(...extra.at);detail.rotation.y=extra.yaw??0;root.add(detail);}return root;}
        catch(error){releaseTree(root);throw error;}
      };
      let root:THREE.Group;
      try{if(directFallback)throw Error('exact full model prepared');root=await assemble(street);}
      catch(error){const f=street.fallback;if(!f||signal.aborted)throw error;const member=street.packMember;let fallbackBytes=directFallback?prepared:undefined;
        if(member&&!fallbackBytes)fallbackBytes={bytes:await this.assets.prepareDirectMember(modelURL(f.file,f.revisions),member,signal),member};
        street={...street,file:f.file,extras:f.extras,blocks:f.blocks,targetFile:f.targetFile,packMember:undefined,fallback:undefined};root=await assemble(street,f.revisions,fallbackBytes);usingFallback=true;}
      scene=new THREE.Scene();scene.add(root);
      const targets=await this.authoredTargets(street,place,signal);
      const ids=new Set<string>();for(const target of targets){if(ids.has(target.id)||!state.names[target.id])throw Error('Invalid named district target '+target.id);ids.add(target.id);}
      if(signal.aborted){releaseTree(scene);return;}
      const block=prepareBlock(root);
      light=atmosphere(scene,place,state.low,signal);
      controller=street.mount(root,targets,street.blocks);
      if(targets.some(t=>t.behavior?.kind==='clip-toggle')){const {mountClipBehaviors}=await import('./clipBehaviors');controller=mountClipBehaviors(root,controller,targets,street.clipAliases,street.walkDomain);}
      optimization=await loadDistrictOptimization(place,root,signal);signal.throwIfAborted();
      this.current={scene,root,controller,light,street,block,optimization,usingFallback};
      this.spawn();
      if(arrival){const [x,z,yaw,pitch]=arrival;if(!arrival.every(Number.isFinite)||this.blocked(x,z))throw Error('Blocked local physical connection '+place);this.foot.set(x,controller.floor?.(x,z)??0,z);this.yaw=yaw;this.pitch=pitch??-.078;}
      state.targets=targets;
      const controls=street.controls??[];
      for(const c of controls){if(ids.has(c.id)||!c.name)throw Error('Invalid local control '+c.id);ids.add(c.id);state.names[c.id]=c.name;}
      this.aimTargets=place==='port'?[...state.targets,...controls,QICHAO_TRANSFER]:[...state.targets,...controls];
      if(place==='port'){
        state.names={...state.names,[QICHAO_TRANSFER_ID]:'栖潮市 · 回澜湾（候选接驳）'};
        const resume=this.resume;this.resume=undefined;
        if(resume&&!this.blocked(resume.x,resume.z)){
          this.foot.set(resume.x,controller.floor?.(resume.x,resume.z)??0,resume.z);
          this.yaw=resume.yaw;this.pitch=resume.pitch;
          state.hour=resume.hour;state.weather=resume.weather;state.auto=resume.auto;
        }
      }
      state.loading=false;
      state.visits++;
      if(usingFallback)this.note(place==='shops'?'已使用原商店完整模型，物件和动作保持不变。':place==='street'?'已恢复原幸福巷 28 个原生观察点及动作，新增细节暂不可用。':place==='campus'?'已恢复此前85处校园原物件与动作；新增标语暂不可用。':"已启用完整旧住宅回退，新增候选暂不可用。");
      this.update(1/60,state.low,state.muted);
      this.send();return true;
    }catch(error){
      try{optimization?.dispose();}catch{/* Optional renderer cleanup must not prevent controller/light disposal and the existing scene fallback. */}
      controller?.dispose?.();
      light?.dispose();
      if(scene)releaseTree(scene);
      if(signal.aborted)return;
      this.current=undefined;
      if(prepared&&last&&!this.dead){await this.visit(last.place,last.arrival);this.note('街区资源装载失败，已恢复原地区');return false;}
      console.warn('Donghai scene unavailable',place,error);
      state.failed=true;state.loading=false;
      this.send();return false;
    }
  }
  private blocked(x:number,z:number) {
    const a=this.current;
    return !a||hitsBlock(x,z,bodyRadius,a.street.blocks,a.street.walkDomain)||!!a.controller.blocked?.(x,z,bodyRadius);
  }
  private spawn(){
    if(!this.current)return;
    const [x,z,yaw]=this.current.street.spawn;
    this.foot.set(x,this.current.controller.floor?.(x,z)??0,z);
    this.yaw=yaw; this.pitch=-.078; this.locked=null;
    this.state.current=null;
    this.state.inspecting=this.state.seated=false;
    this.moving=0;
  }
  changeWeather(value:Weather){if(this.gpuPaused)return;this.state.weather=value;this.send();}
  setTime(hour:number,auto=false){
    if(this.gpuPaused)return;
    this.state.hour=(hour+24)%24;
    this.state.auto=auto;
    this.send();
  }
  help(open:boolean){
    if(this.gpuPaused&&open)return;
    this.state.help=open;
    this.input.setEnabled(!open&&!this.gpuPaused);
    this.send();
  }
  turn(dx:number,dy:number){if(this.gpuPaused)return;this.yawExtra-=dx*.0047;this.pitchExtra-=dy*.0047;}
  move(x:number,z:number){if(!this.gpuPaused)this.input.setVirtualMove(x,z);}
  private aimAt(t:Focus){
    const [x,y,z]=t.at;
    this.yaw=Math.atan2(this.foot.x-x,this.foot.z-z);
    this.pitch=Math.atan2(y-this.foot.y-eyeHeight,Math.hypot(x-this.foot.x,z-this.foot.z));
  }
  guide(id:string,inspect=true) {
    if(this.gpuPaused)return false;
    const target=this.aimTargets.find(t=>t.id===id);
    if(!target||!this.current)return false;
    const [x,z]=target.stand;
    if(this.blocked(x,z)){
      this.note('这里暂时无法落脚，请从旁边靠近。');
      return false;
    }
    if(this.state.seated&&this.state.current?.seat&&this.current.controller.seatAllowed?.(this.state.current.id,false)===false)return false;
    this.foot.set(x,this.current.controller.floor?.(x,z)??0,z);
    this.state.seated=false;
    this.state.inspecting=inspect;
    this.state.current=this.locked=target;
    this.moving=0;
    this.input.resetAll();
    this.aimAt(target);
    this.state.note='';
    this.help(false);
    return true;
  }
  inspect() {
    if(this.gpuPaused)return;
    const s=this.state;
    if(!s.current||s.seated)return;
    s.inspecting=!s.inspecting;
    this.locked=s.current;
    this.aimAt(this.locked);
    this.send();
  }
  act(){
    if(this.gpuPaused)return;
    const s=this.state,t=s.current;
    if(!this.current||!t)return;
    const link=this.current.street.links?.find(l=>l.id===t.id);
    if(link){
      if(this.preparingPack||s.seated||Math.hypot(t.at[0]-this.foot.x,t.at[2]-this.foot.z)>(t.reach??2.35))return;
      this.click();const from=s.place,origin:[number,number,number,number]=[this.foot.x,this.foot.z,this.yaw,this.pitch];
      const prior=this.localReturn,top=prior.at(-1),back=top?.from===link.to&&top.to===from;
      const arrival=back?top!.arrival:link.arrival,next=back?prior.slice(0,-1):[...prior,{from,to:link.to,arrival:origin}];this.localReturn=next;
      void this.visit(link.to,arrival).then(ok=>{if(ok===false&&!this.dead&&this.localReturn===next){this.localReturn=prior;if(this.state.place===link.to)void this.visit(from,origin);}});
      return;
    }
    if(t.id===QICHAO_TRANSFER_ID){
      if(s.place!=='port'||s.seated||this.transferring||Math.hypot(t.at[0]-this.foot.x,t.at[2]-this.foot.z)>(t.reach??2.35))return;
      if(!this.transfer){this.note('候选接驳目前不可用。');return;}
      this.click();this.transferring=true;
      this.note('正在准备栖潮市接驳，原站进度保留。');
      const origin={x:this.foot.x,z:this.foot.z,yaw:this.yaw,pitch:this.pitch,hour:s.hour,weather:s.weather,auto:s.auto};
      void this.transfer(origin).then(ok=>{if(!ok&&!this.dead){this.transferring=false;this.note('接驳资源暂不可用，请稍后重试。');}}).catch(()=>{if(!this.dead){this.transferring=false;this.note('接驳资源暂不可用，请稍后重试。');}});
      return;
    }
    this.current.controller.syncPlayer?.(this.foot.x,this.foot.z,this.yaw);
    if(t.seat&&this.current.controller.seatAllowed?.(t.id,!s.seated)===false)return;
    this.click();
    if(t.seat){
      s.seated=!s.seated;
      s.inspecting=false;
      this.locked=t;
      if(s.seated){this.yaw=this.current.controller.seatYaw?.(t.id)??(this.yaw+Math.PI);this.pitch=-.11;}
      else this.aimAt(t);
    }
    if(s.action||t.seat) {
      const reply=this.current.controller.act?.(t.id);
      if(this.current.controller.actionView?.(t.id)&&!s.inspecting&&!s.seated)this.inspect();
      if(reply)this.note(reply);
      this.send();
    }else this.inspect();
  }
  alternateAct(){
    const s=this.state,t=s.current;if(this.gpuPaused||!t||!s.alternateAction||!this.current)return;
    this.current.controller.syncPlayer?.(this.foot.x,this.foot.z,this.yaw);
    if(s.seated){const reply=this.current.controller.seatedAlternateAct?.(t.id);if(reply){this.click();this.note(reply);this.send();}return;}
    if(Math.hypot(t.at[0]-this.foot.x,t.at[2]-this.foot.z)>(t.reach??2.35))return;
    this.click();const reply=this.current.controller.alternateAct?.(t.id);if(reply)this.note(reply);this.send();
  }
  back(){
    if(this.gpuPaused){this.exit();return;}
    if(this.state.help)this.help(false);
    else if(this.state.seated)this.act();
    else if(this.state.inspecting)this.inspect();
    else this.exit();
  }
  private note(text:string){this.state.note=text;this.noteTime=3.5;this.send();}
  update(dt:number,low:boolean,muted:boolean){
    const s=this.state,input=this.input;
    if(this.dead||this.gpuPaused)return;
    if(input.consumeAction('Escape')){this.back();return;}
    if(!this.current||s.help)return;
    const a=this.current;
    const look=input.consumeLook();
    const dyaw=look.yaw+this.yawExtra;
    const dpitch=look.pitch+this.pitchExtra;
    this.yawExtra=this.pitchExtra=0;
    input.consumeZoom();
    if(input.consumeAction('KeyM')){this.help(true);return;}
    if(input.consumeAction('KeyE')){this.act();if(this.current!==a||this.dead||s.loading)return;}
    if(input.consumeAction('KeyF'))this.inspect();
    if(input.consumeAction('KeyQ'))this.alternateAct();
    if(input.consumeAction('KeyR')){this.spawn();this.send();}
    if(s.low!==low||s.muted!==muted){s.low=low;s.muted=muted;this.send();}
    this.time+=dt;
    if(s.auto)s.hour=(s.hour+dt/75)%24;
    const minute=Math.floor(s.hour*60);
    if(this.previousMinute!==minute){this.previousMinute=minute;this.send();}
    if(s.note&&(this.noteTime-=dt)<=0){s.note='';this.send();}
    const moving=!!(input.moveX||input.moveZ);
    if(moving&&s.seated)this.act();
    if(moving&&s.inspecting)this.inspect();
    if(!s.inspecting) {
      if(!s.seated&&(dyaw||dpitch||moving))this.locked=null;
      this.yaw+=dyaw;
      this.pitch=THREE.MathUtils.clamp(this.pitch+dpitch,-1.48,1.43);
    }
    const speed=input.isDown('ShiftLeft')||input.isDown('ShiftRight')?4.2:2.37;
    this.moving+=(Number(moving)-this.moving)*Math.min(1,dt*12);
    if(!s.seated&&moving) {
      const {moveX:mx,moveZ:mz}=input, scale=speed*dt/Math.max(1,Math.hypot(mx,mz));
      const x=this.foot.x+(mx*Math.cos(this.yaw)-mz*Math.sin(this.yaw))*scale;
      const z=this.foot.z+(-mx*Math.sin(this.yaw)-mz*Math.cos(this.yaw))*scale;
      if(!this.blocked(x,this.foot.z))this.foot.x=x;
      if(!this.blocked(this.foot.x,z))this.foot.z=z;
      this.steps+=dt*speed*3.23;
    }
    const p=this.foot,c=this.camera;
    p.y=THREE.MathUtils.lerp(p.y,a.controller.floor?.(p.x,p.z)??0,Math.min(1,dt*13));
    c.position.copy(p);c.position.y+=eyeHeight+Math.sin(this.steps)*.018*this.moving;
    c.rotation.set(this.pitch,this.yaw,0,'YXZ');
    if(s.seated&&s.current?.seat) {
      c.position.set(...s.current.seat);c.position.y+=.78;
    } else if(s.inspecting&&s.current) {
      const t=a.controller.actionView?.(s.current.id)??s.current;
      this.delta.set(...t.at);
      if(t.eye)c.position.set(...t.eye);
      else c.position.lerp(this.delta,.4);
      c.lookAt(this.delta);
    }
    const fov=s.inspecting?46:65;
    if(c.fov!==fov){c.fov=fov;c.updateProjectionMatrix();}
    const t=this.locked??aimTarget(this.aimTargets,p.x,c.position.y,p.z,...c.getWorldDirection(this.gaze).toArray() as [number,number,number]);
    if(t!==s.current){s.current=t;this.send();}
    const f=this.frame;
    f.x=p.x; f.z=p.z; f.yaw=this.yaw; f.dt=dt;f.time=this.time;f.hour=s.hour;f.night=sunset(s.hour);
    f.focus=t?.id??null;f.seated=s.seated?f.focus:null;f.inspecting=s.inspecting;
    f.low=low;f.muted=muted;
    f.rain+=((s.weather==='rain'?1:0)-f.rain)*Math.min(1,dt*2.8);f.weather=s.weather;
    f.wind=Math.min(1,.28+.18*Math.sin(this.time*.79)+.48*f.rain);
    a.controller.update?.(f);
    const nextAction=s.seated?'起身':t?.seat?'坐下':t?(a.controller.label?.(t.id)??t.action):undefined;
    const nextAlternate=!t?undefined:s.seated?a.controller.seatedAlternateLabel?.(t.id):a.controller.alternateLabel?.(t.id);
    if(nextAction!==s.action||nextAlternate!==s.alternateAction)this.send();
    a.light(f,s.weather,c.position,a.controller.sheltered);
    a.block.cull(c.position,low,f.time,f.wind);
  }
  render(renderer:THREE.WebGLRenderer){
    if(!this.current||this.gpuPaused)return false;
    const aspect=renderer.domElement.width/Math.max(1,renderer.domElement.height);
    if(this.camera.aspect!==aspect){this.camera.aspect=aspect;this.camera.updateProjectionMatrix();}
    const exposure=renderer.toneMappingExposure;
    renderer.toneMappingExposure=1.11+this.frame.night*.22;
    try {this.current.optimization?.beforeRender?.(this.camera,this.state.low,renderer.shadowMap.enabled,true);renderer.render(this.current.scene,this.camera);}
    finally {renderer.toneMappingExposure=exposure;}
    return !renderer.getContext().isContextLost()&&renderer.info.render.calls>0;
  }
  debug(){
    const a=this.current;
    return {place:this.state.place,waiting:this.state.loading,failed:this.state.failed,targets:this.state.targets.map(t=>t.id),
      blocked:a?this.state.targets.filter(t=>this.blocked(t.stand[0],t.stand[1])).map(t=>t.id):undefined,
      focus:this.state.current?.id??null,seated:this.state.seated,inspecting:this.state.inspecting,
      hour:this.state.hour,weather:this.state.weather,wind:this.frame.wind,rain:this.frame.rain,transferTarget:this.state.place==='port'?QICHAO_TRANSFER_ID:null,
      ridge:a?.light.ridgeInfo(),camera:this.camera.position.toArray(),cameraDirection:this.camera.getWorldDirection(new THREE.Vector3()).toArray(),foot:this.foot.toArray(),triangles:a?.block.triangles,draws:a?.block.draws,targetPayload:a?.street.targetFile??null,modelFallback:!!a?.usingFallback,cachedTargetPayloads:this.targetPayloads.size,optimization:a?.optimization?.info?.(),...this.assets.info()};
  }
  pauseForGraphics(){
    try{this.current?.optimization?.restore?.();}catch{/* The graphics context may already be lost; continue pausing input so the preserved state can recover. */}
    this.gpuPaused=true;this.input.resetAll();this.input.setEnabled(false);
    this.note('图形上下文暂时丢失，正在等待恢复。位置与进度保留。');
  }
  resumeGraphics(){
    if(!this.gpuPaused)return;
    this.gpuPaused=false;this.input.setEnabled(!this.state.help);this.input.resetAll();
    this.note('图形已恢复，暂用低负载画质。');
  }
  invalidateGpu(){if(this.current)invalidateTreeGpu(this.current.scene);}
  dispose(){
    this.dead=true;this.request.abort();
    this.release();this.assets.dispose();this.targetPayloads.clear();
    this.input.setEnabled(false);this.input.setEnabled(true);
  }
}
