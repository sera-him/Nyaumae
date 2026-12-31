import * as THREE from 'three';
import{shareW4DMaps}from './w4d-maps.mjs';
import {shareStorageMaps,storageSheltered} from './d2-maps.mjs';
import {createResidentialSwitches,shareResidentialMaps} from './d-switches.mjs';
import { TARGET_PAYLOADS } from './targetFiles.generated';
import type { Street } from './types';
import{applyW4DExistingDrawerPose}from './w4d-reuse-state.mjs';
import{shareW4DEntryMaps}from './w4d-e-maps.mjs';

const previousExtras:NonNullable<Street['extras']>=[{file:'residence-storage-d2.glb',at:[0,0,0],targetIds:["wg2a-0100","wg2a-0700","wg2a-0446","wg2a-1000","wg2a-1100","wg2a-1200","wg2a-1250","wg2a-1300","wg2a-1350","wg2a-1400","wg2a-1450","wg2a-1500","wg2a-1550","wg2a-1600","wg2a-1850","wg2a-2150","wg2a-2250","wg2a-2350","wg2a-2500","wg2a-2592","wg2a-2600","wg2a-0396","wg2a-0246","wg2a-0443","wg2a-2355","wg2a-2455","wg2a-2705","wg2a-2505","wg2a-0551","wg2a-2756","wg2a-2555","wg2a-0044","wg2a-0141","wg2a-0247","wg2a-0050","wg2a-0094","wg2a-0392","wg2a-0144","wg2a-0242","wg2a-0047","wg2a-0048","wg2a-0049","wg2a-0146","wg2a-0196","wg2a-0694","wg2a-0250","wg2a-0699","wg2a-0346","wg2a-0850"]},{file:'residence-lived-in-d.glb',at:[0,0,0],targetIds:["wg2a-0191","wg2a-0241","wg2a-0200","wg2a-2499","wg2a-2393","wg2a-0199","wg2b-1347","wg2b-1447","wg2a-0349","wg2a-0449","wg2a-0248","wg2a-0596","wg2a-0791","wg2a-2342","wg2a-2392","wg2a-2542","wg2a-2442","wg2a-2692","wg2a-2492","wg2a-2642","wg2a-0450","wg2a-0400","wg2a-0794","wg2a-0795","wg2a-0894"]}];
const residence: Street = {
  file:'residence-combined-v17.glb', spawn:[.002,10.819,0], targets:[],targetFile:TARGET_PAYLOADS.residence,
  extras:[],blocks:[],layoutExternal:true,
  fallback:{file:'residence.glb',extras:previousExtras,blocks:[],targetFile:'targets/residence-c6602e5010117e322733.json',revisions:{'residence.glb':'1b24d5944057bea2e7c3','residence-lived-in-d.glb':'608e102f65efa0788950','residence-storage-d2.glb':'ffcc325ebbd7b3309b8c'}},
  mount(root) {
    shareResidentialMaps(root);
    shareStorageMaps(root);
    shareW4DMaps(root);
    const packed=root.getObjectByName('D2_D4_STORAGE');if(packed){applyW4DExistingDrawerPose(root);shareW4DEntryMaps(root);}
    const diningLamp=new THREE.PointLight(0xffdeb2,1.4,5,1.7);diningLamp.position.set(3.56,2.05,-2.49);root.add(diningLamp);
    const added=packed??root.getObjectByName('DistrictExtra:residence-storage-d2.glb')!;const breeze=(packed?root.animations:added.animations).find(a=>a.name==='W4D_ClothesBreeze');if(!breeze)throw Error('Missing W4D clothes animation');const breezeMixer=new THREE.AnimationMixer(added);breezeMixer.clipAction(breeze).play();
    const shedLamp=new THREE.PointLight(0xffe3ba,1.2,4.5,1.7);
    shedLamp.position.set(-8.43,2.01,-2.5);root.add(shedLamp);
    const switches=createResidentialSwitches(root,p=>{
      const l=new THREE.PointLight(0xffe2b0,0,5.5,1.7);l.position.set(...p);root.add(l);return l;
    });
    const obj=(s:string)=>root.getObjectByName(s)!;
    const mats:Record<string,THREE.MeshStandardMaterial>={};
    root.traverse(o=>{
      if (o instanceof THREE.Mesh) {
        for(const m of Array.isArray(o.material)?o.material:[o.material]) mats[m.name.replace(/[^a-z]/gi,'')]=m;
      }
    });
    const lamp=new THREE.PointLight(0xffad54,1.44,2.13,1.85);
    lamp.position.set(-2.584,.791,-4.87);
    root.add(lamp);
    const ceiling=new THREE.PointLight(0xffdeb0,4.1,6,1.27);
    ceiling.position.set(.683,2.127,-2.51);
    root.add(ceiling);
    let open=false, lit=true, curtain=1;
    const flaps=[1,5,6,8].map(i=>obj('MailFlap'+i));
    const isOpen=[false,false,false,false];
    const catches=[obj('Catch5'),obj('Catch6')];
    const order=['wg2b-0096','wg2b-0195','wg2b-0495','wg2b-0470'];
    const timers=[0,0,0,0];
    const tops=[obj('EastSeat'),obj('WestSeat')];
    const seatIds=['wg2b-0139','wg2b-0847']; // Same physical seat/ID ordering as the author data.
    let since=0, before:string|null=null;
    return {
      dispose(){switches.dispose();shedLamp.removeFromParent();shedLamp.dispose();diningLamp.removeFromParent();diningLamp.dispose();breezeMixer.stopAllAction();breezeMixer.uncacheRoot(added);},
      seatYaw(id){return id==='wg2a-0141'?0:id==='wg2a-0447'?Math.PI:id==='wg2a-0697'?-Math.PI/2:undefined;},
      act(id) {
        const d=switches.act(id);if(d)return d;
        if(id==='wg2a-2449')lit=!lit;
        if(id==='wg2a-0145')open=!open;
        const index=order.indexOf(id);
        if(index>=0) {
          isOpen[index]=!isOpen[index];
          if(index===1||index===2) timers[index]=.95;
        }
      },
      label(id) {
        const d=switches.label(id);if(d)return d;
        if(id==='wg2a-2449')return lit?'关掉台灯':'点亮台灯';
        if(id==='wg2a-0145')return open?'合上窗帘':'拉开窗帘';
        const index=order.indexOf(id);
        if(index===0||index===3)return isOpen[index]?'放下翻盖':'掀起翻盖';
      },
      sheltered(x,z) {return storageSheltered(x,z)|| x>-5.82&&x<4.76&&z<.21&&z>-5.47;},
      update({dt,time,night,seated}) {
        switches.update(dt);breezeMixer.update(dt);
        shedLamp.intensity=1.2+night*1.5;
        const ease=1-Math.exp(-dt*10);
        const emit=(key:string,col:number,k:number)=>{
          const m=mats[key];
          if(m){m.emissive.setHex(col);m.emissiveIntensity=k;}
        };
        lamp.intensity=lit?1.65:0;
        ceiling.intensity=3.4+night*4.3;
        emit('lighttable',0xffb25c,lit?2.16:0);
        emit('fabricshade',0xff8b34,lit?.41:0);
        emit('lightlane',0xffc783,night*3);
        emit('lightrooms',0xffd286,.24+night*1.7);
        curtain+=((open?.225:1)-curtain)*ease*.55;
        for(const name of ['CurtainL','CurtainR']) obj(name).scale.z=curtain+.006*Math.sin(time*1.39);
        flaps.forEach((o,i)=>{
          if(timers[i]>0&&(timers[i]-=dt)<=0) isOpen[i]=false;
          o.rotation.x+=((isOpen[i]?-1.31:0)-o.rotation.x)*ease;
        });
        catches.forEach((o,i)=>{o.position.x+=((isOpen[i+1]?.043:0)+(-.0685+.421*i)-o.position.x)*ease;});
        if(before!==seated) {before=seated;since=0;}
        since+=dt;
        tops.forEach((top,i)=>{
          const on=seatIds[i]===seated;
          const swing=on?Math.sin(21*since)*Math.exp(-4.6*since):0;
          top.position.y+=((.425-(on?.006:0)-swing*.022)-top.position.y)*ease;
          top.rotation.z=swing*.011;
        });
      },
    };
  },
};
export default residence;
