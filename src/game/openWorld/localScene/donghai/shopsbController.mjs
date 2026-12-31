import {PointLight} from 'three';
// W4C-B isolated test/integration contract: read-only display, only the two original sit targets act.
export const bodyRadius=.27,spawn=[0,10.8],returnStand=[0,11.15];
export const floor=()=>.105;
export function hitsBlock(blocks,x,z,r=bodyRadius){
 if(x-r<=-7.17||x+r>=7.17||z-r<=-11.82||z+r>=11.82)return true;
 return blocks.some(([a,b,w,d])=>Math.hypot(Math.max(0,Math.abs(x-a)-w/2),Math.max(0,Math.abs(z-b)-d/2))<=r);
}
export function mountCraft(root,blocks){
 let seated=null;const lamps=[];
 for(const side of [-1,1])for(const z of [-8,-2.5,3,8.5]){const lamp=new PointLight(0xffedc2,0,7.0,2);lamp.position.set(side*6.55,2.58,z);lamp.name='W4C_B_ArcadeLamp';root.add(lamp);lamps.push(lamp);}
 // Existing host seat system owns camera movement and return. This adapter can either request seat or stand.
 const chairs=new Set(['wg2a-0373','wg2a-0130']);
 return {floor,blocked:(x,z,r)=>hitsBlock(blocks,x,z,r),update(frame){const night=frame?.night??(frame?.hour<6||frame?.hour>=19?1:0);for(const light of lamps)light.intensity=night*15.5;},
  act(id){if(!chairs.has(id))return null;if(seated===id){seated=null;return{kind:'stand',id,note:'起身，回到原站位。'}}if(seated)return null;seated=id;return{kind:'sit',id,note:'坐下休息；再按 E 起身。'}},
  diagnostics(){return{seated}},dispose(){seated=null;for(const lamp of lamps){lamp.removeFromParent();lamp.dispose();}}};
}
