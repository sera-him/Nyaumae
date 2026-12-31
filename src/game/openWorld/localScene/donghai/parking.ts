import type { Street, Block, StreetController } from './types';
import { TARGET_PAYLOADS } from './targetFiles.generated';
import { mountParkingRepair } from './parkingRepairController.mjs';
// The novel establishes the bowl, tin, wrapped notebook and canopy, not an exact
// site plan. This is a walkable local excerpt of the large former parking lot.
const previousBlocks:Block[]=[[-13.3,0,.31,26],[13.3,0,.31,26],[0,-12.8,27,.31],
    [-8.9,-8.6,.30,.30],[8.9,-8.6,.30,.30],[-8.9,2.8,.30,.30],[8.9,2.8,.30,.30],
    [-3.2,-7.53,1.22,.74]];
const parking:Street={
  file:'parking-repair-v23.glb',spawn:[0,11.5,0],
  targets:[],targetFile:TARGET_PAYLOADS.parking,
  blocks:[...previousBlocks,...([[4.2,-3.2,1.34,2.7],[5.25,-3.775,0.96,1.2]] as Block[])],
  fallback:{file:'parking-observation.glb',targetFile:'targets/parking-af313bb9193a181971d0.json',blocks:previousBlocks,revisions:{'parking-observation.glb':'6557d7dafc6d9b2e44dd'}},
  mount(root,targets){
    const base:StreetController={
      act(id){if(id==='wg2b-0043')return '不锈钢碗、还钱罐和包好本子的防水布。只观察，不拾取。';},
      sheltered(x,z){return Math.abs(x)<9&&z>-8.6&&z<2.8;},
    };
    return targets.some(t=>t.id==='wg2b-0029')?mountParkingRepair(root,base):base;
  },
};
export default parking;
