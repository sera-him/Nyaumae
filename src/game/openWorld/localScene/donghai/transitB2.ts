import * as T from 'three';
import { makeDisplay } from './transitService';
/** Second-pass local behavior. No world or player-state mutation. */
export function mountTransitB2(root:T.Group,credit:()=>number) {
  const get=(name:string)=>{const o=root.getObjectByName(name);if(!o)throw Error('Transit B2 missing '+name);return o};
  const doorLight=get('B2_DoorLight');
  const card=get('B2_LookupCard'),lid=get('B2_KeyLid'),readout=makeDisplay(root,'B2_ChargeReadout',256,160),countdown=makeDisplay(root,'B2_Countdown_0',128,62);
  const red=Array.from({length:4},(_,i)=>get('B2_CrossingRed_'+i)),green=Array.from({length:4},(_,i)=>get('B2_CrossingGreen_'+i));
  const keys=Array.from({length:4},(_,i)=>get('B2_CrossingKey_'+i)),keyHomes=keys.map(k=>k.position.z);
  const cloned:{mesh:T.Mesh;material:T.MeshStandardMaterial;original:T.MeshStandardMaterial}[]=[];
  for(const o of [get('B2_DoorLight'),...red,...green])o.traverse(n=>{
    if(n instanceof T.Mesh&&n.material instanceof T.MeshStandardMaterial&&n.material.name==='Transit_Amber'){
      const original=n.material,material=original.clone();material.emissive.setHex(0xe2cf8f);n.material=material;cloned.push({mesh:n,material,original});
    }
  });
  let queried=false,keyOpen=false,pending=false,phase=0,t=0,pressed=1;const originalCard=card.position.z,originalLid=lid.rotation.y;
  const signal=(id:T.Object3D,on:boolean)=>{for(const c of cloned)if(id.getObjectById(c.mesh.id)){c.material.emissiveIntensity=on?1.8:.01;c.material.color.setScalar(on?1:.055);if(id.name.includes("Red"))c.material.emissive.setHex(0xe7523c);if(id.name.includes("Green"))c.material.emissive.setHex(0x50ed9f);}};
  function update(dt:number,arrival:boolean) {
    pressed=Math.min(1,pressed+dt);t+=dt;
    // Pedestrian request is latched; after the stable red interval, 14s walk followed by 4s flashing clearance.
    if(phase===0&&pending&&t>=7){phase=1;t=0;pending=false;}
    if(phase===1&&t>=14){phase=2;t=0;}
    if(phase===2&&t>=4){phase=0;t=0;}
    // A request not served immediately remains queued through the next red period.
    const go=phase===1||(phase===2&&Math.floor(t*2)%2===0);
    red.forEach(o=>signal(o,phase===0));green.forEach(o=>signal(o,go));
    const sec=phase===1?Math.ceil(14-t):phase===2?Math.ceil(4-t):pending?Math.ceil(Math.max(0,7-t)):0;
    countdown.write(phase===0?(pending?String(sec):'—'):String(Math.max(0,sec)),go?'#8affbd':'#ff976c');
    const keyOffset=pressed<.3?.008*Math.sin(pressed/.3*Math.PI):0;
    keys[0].position.z=keyHomes[0]-keyOffset;
    lid.rotation.y=T.MathUtils.damp(lid.rotation.y,keyOpen?-1.46:originalLid,10,dt);
    card.position.z=T.MathUtils.damp(card.position.z,queried?originalCard-.034:originalCard,15,dt);
    readout.write(queried?'余额 '+credit().toFixed(2):'请插体验卡','#88eccc');
    signal(doorLight,arrival);
  }
  return {
    update,
    act(id:string){switch(id){
      case 'wg2b-0154':queried=!queried;return queried?'候选体验卡余额 '+credit().toFixed(2)+' 元（不扣费、不充值）':'体验卡已退出。';
      case 'wg2b-1055':keyOpen=!keyOpen;return keyOpen?'打开原钥匙扣盒，钥匙留在固定挂钩。':'扣盖已合上。';
      case 'wg2b-0008':pending=true;pressed=0;return phase===0?'已申请过街；请按人行信号灯等待。':'当前过街周期，下一次申请已排队。';
    }},
    label(id:string){return id==='wg2b-0154'?(queried?'退出体验卡':'插卡查余额'):id==='wg2b-1055'?(keyOpen?'合上小扣盒':'掀开小扣盒'):undefined},
    // expose pure observed state only to the existing independent regression/fixture
    dispose(){readout.dispose();countdown.dispose();card.position.z=originalCard;lid.rotation.y=originalLid;keys.forEach((k,i)=>k.position.z=keyHomes[i]);for(const c of cloned){c.mesh.material=c.original;c.material.dispose();}}
  };
}
