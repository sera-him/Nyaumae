import * as T from 'three';
import type {StreetFrame} from './types';
const START=-1,END=12.60,CZ=6.45,R=1.20,W=END-START,ARC=Math.PI*R,L=2*(W+ARC);
const start={x:2,y:.012,z:7.65};const Y=new T.Vector3(0,1,0);
export const cycleRouteLength=L;
export function cycleRoute(s:number){
 let t=((s%L)+L)%L;
 if(t<W)return {x:START+t,z:CZ+R,dx:1,dz:0,curved:false};
 t-=W;if(t<ARC){const a=t/R;return{x:END+R*Math.sin(a),z:CZ+R*Math.cos(a),dx:Math.cos(a),dz:-Math.sin(a),curved:true}}
 t-=ARC;if(t<W)return{x:END-t,z:CZ-R,dx:-1,dz:0,curved:false};
 t-=W;const a=t/R;return{x:START-R*Math.sin(a),z:CZ-R*Math.cos(a),dx:-Math.cos(a),dz:Math.sin(a),curved:true}
}
function capsule(p:ReturnType<typeof cycleRoute>,x:number,z:number){
 const vx=x-p.x,vz=z-p.z,offset=Math.max(-.72,Math.min(.72,vx*p.dx+vz*p.dz));
 return Math.hypot(vx-offset*p.dx,vz-offset*p.dz)
}
export function cycleLeg(sign:number,phase:number){
 const hip=new T.Vector3(-.22,1.024,sign*.115),a=phase+(sign<0?Math.PI:0);
 const ankle=new T.Vector3(-.15+.145*Math.cos(a),.405+.145*Math.sin(a)+.029,sign*.175);
 const d=ankle.clone().sub(hip),len=d.length(),unit=d.clone().normalize(),half=len*.5,offset=Math.sqrt(Math.max(0,.39*.39-half*half));
 const forward=new T.Vector3(-unit.y,unit.x,0).normalize(),knee=hip.clone().addScaledVector(unit,half).addScaledVector(forward,offset);
 return {hip,knee,ankle};
}
/** Actual procedural local vehicle path, pedal joints and physical player avoidance.
 * No teleport, scene time advancement, user-state mutation, additional targets, or shared loader changes.
 * Optional B6 only after B4 lane exists; visible model advances continuously along the dedicated lane and returns via clear roadway.
 */
export function mountTransitB6Cycle(root:T.Group){
 const names=['CycleBody','RiderBody','FrontWheel','RearWheel','Crank','ThighL','ShinL','ShoeL','ThighR','ShinR','ShoeR'];
 const n=Object.fromEntries(names.map(k=>{const v=root.getObjectByName('W6B_'+k);if(!v)throw Error('missing W6B mesh '+k);return[k,v]})) as Record<string,T.Object3D>;
 const rig=new T.Group();rig.name='W6B_CyclistRealRig';root.add(rig);
 const original=Object.values(n).map(v=>({v,parent:v.parent!,p:v.position.clone(),q:v.quaternion.clone(),s:v.scale.clone()}));
 for(const o of original){rig.add(o.v);o.v.position.sub(new T.Vector3(start.x,start.y,start.z));}
 let s=3,travelled=0,speed=0;
 const seg=(node:T.Object3D,a:T.Vector3,b:T.Vector3)=>{node.position.copy(a);const d=b.clone().sub(a);node.quaternion.setFromUnitVectors(Y,d.clone().normalize());node.scale.set(1,d.length()/.385,1)};
 const pose=()=>{const f=cycleRoute(s);rig.position.set(f.x,start.y,f.z);rig.rotation.y=-Math.atan2(f.dz,f.dx);
   const angle=-travelled/.355,phase=-travelled/(.355*1.85);
   n.FrontWheel.rotation.z=angle;n.RearWheel.rotation.z=angle;n.Crank.rotation.z=phase;
   for(const [sign,side] of [[-1,'L'],[1,'R']] as const){
     const {hip,knee,ankle}=cycleLeg(sign,phase);
     seg(n['Thigh'+side],hip,knee);seg(n['Shin'+side],knee,ankle);n['Shoe'+side].position.copy(ankle);n['Shoe'+side].quaternion.identity();
   }
   rig.updateMatrixWorld(true);
 };
 function update(f:Pick<StreetFrame,'dt'|'x'|'z'>){
  let remain=Math.max(0,Math.min(.2,f.dt));
  while(remain>1e-6){
   const dt=Math.min(.035,remain);remain-=dt;
   const here=cycleRoute(s),ahead=[.25,.55,.95,1.30].map(d=>cycleRoute(s+d));
   let target=here.curved?.95:1.5;
   const distance=Math.min(capsule(here,f.x,f.z),...ahead.map(z=>capsule(z,f.x,f.z)));
   if(distance<.94)target=0;else if(distance<1.35)target*=Math.max(0,Math.min(1,(distance-.94)/.41));
   speed+=Math.max(-dt*3.6,Math.min(dt*1.5,target-speed));
   const advance=speed*dt,candidate=cycleRoute(s+advance);
   // Never advance into visitor capsule. A visitor already overlapping (debug/reset)
   // freezes rather than creates a new collision; normal walk is blocked by same physical capsule.
   if(capsule(candidate,f.x,f.z)<.60){speed=0;continue}
   travelled+=advance;s=(s+advance)%L;
  }
  pose();
 }
 pose();
 return {update,blocked(x:number,z:number,radius:number){return capsule(cycleRoute(s),x,z)<radius+.30},
   observe(){const f=cycleRoute(s);return {...f,s,travelled,speed,crank:n.Crank.rotation.z,front:n.FrontWheel.rotation.z}},
   dispose(){for(const o of original){o.parent.add(o.v);o.v.position.copy(o.p);o.v.quaternion.copy(o.q);o.v.scale.copy(o.s)}rig.removeFromParent()}};
}
