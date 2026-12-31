import type { Street } from './types';
import { TARGET_PAYLOADS } from './targetFiles.generated';
// One mother and four unopened-eye kittens, source-reviewed. This is not the
// later, different rescued kitten. Keep a physical observation distance.
const bridge:Street={
  file:'bridge-observation.glb',spawn:[0,11.5,0],
  targets:[],targetFile:TARGET_PAYLOADS.bridge,
  blocks:[[-11.9,-.4,4.2,26],[-9.75,0,.29,26],[-5.05,0,1.58,7],[5.05,0,1.58,7],
    [3.59,-1.90,1.2,1.0]],
  mount(root){
    const cat=root.getObjectByName('MotherCat'),head=root.getObjectByName('MotherCatHead'),tail=root.getObjectByName('MotherCatTail');
    if(!cat||!head||!tail)throw new Error('Missing articulated mother cat');
    const y=cat.position.y, yaw=head.rotation.y, base=tail.rotation.y;
    let alert=0;
    return {
      update(f){
        const near=Math.hypot(f.x-3.56,f.z+1.94)<3.2?1:0;
        alert+=(near-alert)*Math.min(1,f.dt*2.5);
        cat.position.y=y+.011*alert;
        head.rotation.y=yaw-alert*.30+.022*Math.sin(f.time*.67);
        tail.rotation.y=base+.10*alert*Math.sin(f.time*1.4);
      },
      act(id){if(id==='wg2b-0042')return '一只母猫、四只小猫。保持距离，不触碰幼猫。';},
      sheltered(x,z){return Math.abs(x)<4.1&&Math.abs(z)<3.42;},
    };
  },
};
export default bridge;
