import * as THREE from 'three';
import type { Street, Block } from './types';
import { TARGET_PAYLOADS } from './targetFiles.generated';

const previousBlocks:Block[]=[[-3.765,-6.15,4.60,6.35],[3.765,-6.15,4.60,6.35],[0,-8.75,2.92,1.1],[8,3.1,4.24,4.29]];
// Thin painted walking arrow on old CommunityPaving; no new original ID or GLB bytes.
function markStreetApproach(root:THREE.Group){
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([
 -.10,.022,12.38,.10,.022,12.38,.10,.022,12.65,-.10,.022,12.38,.10,.022,12.65,-.10,.022,12.65,
 -.28,.022,12.61,.28,.022,12.61,0,.022,12.85,
 -.40,.022,12.38,-.36,.022,12.38,-.36,.022,12.78,-.40,.022,12.38,-.36,.022,12.78,-.40,.022,12.78,
 .36,.022,12.38,.40,.022,12.38,.40,.022,12.78,.36,.022,12.38,.40,.022,12.78,.36,.022,12.78],3));g.computeVertexNormals();const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:0xc8bc85,roughness:.90,side:THREE.DoubleSide}));m.name='OriginalStreetApproachPaint';root.add(m)
}
const community:Street={
  file:'community-wave5-v23.glb',spawn:[0,11.8,0],targets:[],targetFile:TARGET_PAYLOADS.community,
  blocks:[...previousBlocks,...([[-12.55,3.525,0.22,9.649999999999999],[-11.83,2.11,0.85,0.85],[-8.55,2.6,2.05,3.15],[-11.83,4.55,0.6,1.6],[-11.75,6.28,0.92,0.78],[-11.63,7.61,0.68,0.66],[-4.95,2.9,2.79,2.0],[-6.38,6.92,1.65,1.55],[-7.48,-0.47,1.62,1.62],[-4.52,7.5,1.23,1.25],[-3.06,8.85,0.62,0.62],[3.72,-0.64,1.43,0.32]] as Block[])],
  fallback:{file:'community.glb',targetFile:'targets/community-dc4b94898e563157f9ee.json',blocks:previousBlocks,revisions:{'community.glb':'714cb5436c18dcadb7b9'}},
  controls:[{id:'local-community-street',name:'旧住宅区步道 · 幸福巷临街（候选）',at:[0,.022,12.65],stand:[0,12],reach:1.4,action:'沿幸福巷通往临街路段'}],
  links:[{id:'local-community-street',to:'street',arrival:[0,-12.45,Math.PI]}],
  mount(root){
    markStreetApproach(root);
    const part=(name:string)=>{
      const node=root.getObjectByName(name);if(!node)throw new Error('Missing '+name);return node;
    };
    const birds=Array.from({length:7},(_,i)=>{
      const bird=part('ResidentPigeon'+i),l=part('PigeonWing'+i+'L'),r=part('PigeonWing'+i+'R');
      return {bird,l,r,base:bird.rotation.y,left:l.rotation.z,right:r.rotation.z};
    });
    let count=6, pulse=0;
    birds[6].bird.visible=false;
    return {
      update(f){
        count=f.night>.85?6:6+Number(Math.floor(f.time/24)%2===1);
        pulse=Math.max(0,pulse-f.dt);
        for(let i=0;i<7;i++){
          const {bird,l,r,base,left,right}=birds[i];
          bird.visible=i<count;
          bird.rotation.y=base+.065*Math.sin(f.time*.78+i*1.3);
          const flap=pulse>0?Math.sin(f.time*14+i*1.2)*Math.min(.18,pulse*.12):0;
          l.rotation.z=left+flap;r.rotation.z=right-flap;
        }
      },
      act(id){if(id==='wg2b-0041'){pulse=1.6;return '在这里安静观察到'+count+'只鸽子（候选）。';}},
      label(id){return id==='wg2b-0041'?'安静数鸽':undefined;},
      seatYaw(id){return id==='wg2a-0507'?Math.PI:undefined;},
      sheltered(x,z){return Math.abs(x)<1.45&&z<-3.15&&z>-8.2;},
    };
  },
};
export default community;
