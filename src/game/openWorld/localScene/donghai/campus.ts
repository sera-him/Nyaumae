import * as THREE from 'three';
import{mountCampusCanteen,canteenControl}from './campusCanteenController';
import {campusE2} from './campusE2Config';
import {mountCampusE2} from './campusE2Controller';
import {campusReadingTargets,campusReadingControls,readingConfig,READING_FILE} from './campusReadingConfig';
import {mountCampusReading} from './campusReadingController';
import { TARGET_PAYLOADS } from './targetFiles.generated';
import { hitsBlock } from './travel';
import type { Block, Street } from './types';

const previousCampusExtras:NonNullable<Street['extras']>=[{"file":"extras/campus-e/E-0062.glb","at":[-7.12,0,-5.14],"yaw":0,"targetIds":["wg2b-0062"]},{"file":"extras/campus-e/E-0109.glb","at":[-10.16,0,-1.08],"yaw":1.5707963267948966,"targetIds":["wg2b-0109"]},...campusE2.map(x=>({file:x.file,at:x.position,yaw:x.yaw,targetIds:x.ids})),{file:READING_FILE,at:[...readingConfig.position],targetIds:campusReadingTargets.map(t=>t.id)}];
export function bindCampusEmbeddedExtras(root:THREE.Group){
  if(!root.getObjectByName('CampusPackedExtra_0'))return;
  const clips=root.animations.filter(c=>c.name.startsWith('CampusPackedClip_'));
  if(clips.length!==3)throw Error('Incomplete packed campus clips');
  root.animations=root.animations.filter(c=>!c.name.startsWith('CampusPackedClip_'));
  for(const [i,spec] of previousCampusExtras.entries()){
    const group=root.getObjectByName('CampusPackedExtra_'+i);
    if(!group)throw Error('Missing exact campus source wrapper '+spec.file);
    group.name='DistrictExtra:'+spec.file;
    const clip=clips.find(c=>c.name==='CampusPackedClip_'+i);
    group.animations=clip?[clip]:[];if(clip)clip.name='Animation';
  }
}
const campus:Street={
  file:'campus-combined-v20.glb',
  spawn:[-.018,10.18,0],
  walkDomain:{minX:-14.6,maxX:14.6,minZ:-13.6,maxZ:21.75},
  extras:[],
  controls:[...campusReadingControls,canteenControl],
  clipAliases:{"wg2b-1759":"wg2b-1058"},
  blocks:[],layoutExternal:true,
  targets:[],targetFile:TARGET_PAYLOADS.campus,
  mount(root){
    bindCampusEmbeddedExtras(root);
    const round2=mountCampusE2(root);
    const reading=mountCampusReading(root);const canteen=mountCampusCanteen(root);
    // Candidate extras own the native GLTF clips. Their original pivots drive
    // real page/door motion; no animation is synthesized from button labels.
    const props=new Map(['wg2b-0062','wg2b-0109'].map(id=>{
      const file='extras/campus-e/E-'+id.slice(-4)+'.glb';
      const object=root.getObjectByName('DistrictExtra:'+file);
      if(!object||object.animations.length!==1)throw Error('Missing campus candidate clip '+id);
      const clip=object.animations[0],mixer=new THREE.AnimationMixer(object),action=mixer.clipAction(clip);
      action.setLoop(THREE.LoopOnce,1);action.clampWhenFinished=true;action.play();action.paused=true;action.time=0;mixer.update(0);
      const state={object,clip,mixer,action,t:0,goal:0}; return [id,state] as const;
    }));

    const door=root.getObjectByName('ClassDoor')!;
    const cabinet=root.getObjectByName('GearDoor')!;
    const pages=[0,1].map(i=>root.getObjectByName('ScorePage'+i)!);
    const cards=[0,1,2].map(i=>root.getObjectByName('Course'+i)!);
    cards.forEach(o=>o.position.y=0);
    pages[1].position.copy(pages[0].position);
    const lights=[[-5.51,2.903,-3.01],[6.365,3.98,-4.751]].map(([x,y,z])=>{
      const l=new THREE.PointLight(0xffe2b9,5.2,10,1.42);
      l.position.set(x,y,z);root.add(l);return l;
    });
    let open=false,locker=false,card=0,page=0,pageTurn=0,switching=0;
    let x=0,z=0;
    function swing(cx:number,cz:number,w:number,angle:number):Block{
      return [cx+Math.cos(angle)*w*.5,cz-Math.sin(angle)*w*.5,w,.074,angle];
    }
    function obstructed(cx:number,cz:number,w:number,angle:number) {
      return hitsBlock(x,z,.28,[swing(cx,cz,w,angle)]);
    }
    return {
      blocked(px,pz,r){
        // The authored southern public frontage has no old interior moving doors.
        // Main walk domain and physical gate clips still guard this exterior.
        if(pz>13.6)return false;
        return canteen.blocked(px,pz,r)||reading.blocked(px,pz,r)||hitsBlock(px,pz,r,[swing(-2.525,.024,.95,door.rotation.y),swing(7.117,-.624,.67,cabinet.rotation.y)]);
      },
      sheltered(px,pz){return canteen.sheltered(px,pz)||reading.sheltered(px,pz)||px> -10.866&&px<.032&&pz<1.929&&pz> -6.121||px>.93&&px<11.795&&pz<.032&&pz> -9.02;},
      actionView(id){
        // The logbook is on the west side of the entrance. The moving cabinet
        // is over five metres away across the aisle, outside that close-up.
        if(id==='wg2b-0060'&&(locker||cabinet.rotation.y>.025)){
          return {at:[7.48,.86,-.44],eye:[7.96,1.19,-2.83]};
        }
      },
      seatYaw(id){return id==="wg2b-1208"?0:id==="wg2b-0761"?-Math.PI/2:canteen.seatYaw(id)??reading.seatYaw(id)??round2.seatYaw(id);},
      seatAllowed(id,sit){return canteen.seatAllowed(id,sit)??reading.seatAllowed(id,sit);},syncPlayer(x,z,yaw){canteen.syncPlayer(x,z,yaw);reading.syncPlayer(x,z,yaw);},seatedAlternateLabel:reading.seatedAlternateLabel,seatedAlternateAct:reading.seatedAlternateAct,
      alternateLabel(id){return round2.alternateLabel(id);},
      alternateAct(id){return round2.alternateAct(id);},
      label(id){
        const r4=canteen.label(id);if(r4)return r4;const r3=reading.label(id);if(r3)return r3;
        const r2=round2.label(id);if(r2)return r2;
        const prop=props.get(id);if(prop)return id==='wg2b-0062'?(prop.goal?'翻回点名册':'翻点名册'):(prop.goal?'将柜门掩回':'推开清洁柜门');

        if(id==='wg2b-0009')return open?'关上教室门':'推开教室门';
        if(id==='wg2b-0060')return locker?'关上器材柜':'打开器材柜';
        if(id==='wg2b-0308')return ['查看周末安排','查看假期安排','查看上课日'][card];
        if(id==='wg2b-0562')return page?'翻回比分':'翻看出场顺序';
      },
      act(id) {
        const r4=canteen.act(id);if(r4)return r4;const r3=reading.act(id);if(r3)return r3;
        const r2=round2.act(id);if(r2)return r2;
        const prop=props.get(id);if(prop){prop.goal=1-prop.goal;return id==='wg2b-0062'?(prop.goal?'点名册翻到下一页。':'点名册已翻回。'):(prop.goal?'清洁柜门已推开，露出扫把、拖把和簸箕。':'清洁柜门已掩回。');}

        if(id==='wg2b-0009')open=!open;
        if(id==='wg2b-0060')locker=!locker;
        if(id==='wg2b-0308'){card=(card+1)%3;switching=1;}
        if(id==='wg2b-0562'){page=1-page;pageTurn=1;}
      },
      update(f) {
        canteen.update(f);reading.update(f);
        round2.update(f.dt,f.night);
        for(const prop of props.values()){
          const step=Math.min(Math.max(f.dt,0),.1)*1.3;
          prop.t+=Math.sign(prop.goal-prop.t)*Math.min(Math.abs(prop.goal-prop.t),step);
          prop.action.time=prop.t*prop.clip.duration;prop.mixer.update(0);
        }

        x=f.x;z=f.z;
        const ease=1-Math.exp(-7*f.dt);
        const angle=door.rotation.y+((open?1.535:0)-door.rotation.y)*ease;
        if(!obstructed(-2.525,.024,.95,angle))door.rotation.y=angle;
        const next=cabinet.rotation.y+((locker?1.36:0)-cabinet.rotation.y)*ease;
        if(!obstructed(7.117,-.624,.67,next))cabinet.rotation.y=next;
        switching=Math.max(0,switching-f.dt*2.9);
        pageTurn=Math.max(0,pageTurn-f.dt*1.76);
        for(let i=0;i<3;i++){cards[i].visible=i===card;cards[i].position.y=.164*switching;}
        for(let i=0;i<2;i++){pages[i].visible=i===page;pages[i].rotation.x=-pageTurn*1.73;}
        lights[0].intensity=3.76+4.5*f.night;
        lights[1].intensity=8.34+9.2*f.night;
      },
      dispose(){canteen.dispose();reading.dispose();round2.dispose();for(const p of props.values()){p.mixer.stopAllAction();p.mixer.uncacheRoot(p.object);}props.clear();},

    };
  },
};
campus.fallback={file:'campus.glb',targetFile:'targets/campus-592bbb25d4e59e694167.json',extras:previousCampusExtras,blocks:[],revisions:{"campus.glb":"6e39991dadd89fd99718","extras/campus-e/E-0062.glb":"b651ee4ed50c7932f770","extras/campus-e/E-0109.glb":"d64a406a78e4b7ade2f9","extras/campus-e2/E2-0459.glb":"f5b17fe9a28f738d7478","extras/campus-e2/E2-1206.glb":"8e66f1b1d8fb0d112d8e","extras/campus-e2/E2-0911.glb":"5a8bf0496e1b0c20d0e5","extras/campus-e2/E2-0913.glb":"8b93b27624c8d9d2441c","extras/campus-e2/E2-0065.glb":"f4fb563fce9fb3b301b5","extras/campus-e2/E2-1672.glb":"0ae83cd4012cf08527ef","extras/campus-reading/E3-0059-assembled.glb":"be37bdf04a03b882d8f1"}};
export default campus;
