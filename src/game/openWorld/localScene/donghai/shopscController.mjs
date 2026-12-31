import {PointLight} from 'three';
// Isolated region, not an alternate host controller. Use exactly bodyRadius and blocks in manifest.
export const bodyRadius=.27,spawn=[0,10.75],returnStand=[0,11.12];
export const floor=()=>.105;
export function hitsBlock(blocks,x,z,r=bodyRadius){if(x-r<=-7.17||x+r>=7.17||z-r<=-11.82||z+r>=11.82)return true;return blocks.some(([a,b,w,d])=>Math.hypot(Math.max(0,Math.abs(x-a)-w/2),Math.max(0,Math.abs(z-b)-d/2))<=r);}
export function mountFood(root,blocks){
 let seated=null;const chairs=new Set(['wg2a-0025','wg2a-0330','wg2a-0277']);
 const dynamicNames=['TowerSteam','SoySteam','WontonSteam','NoodleSteam','TofuSteam','WontonBoil'];const groups=dynamicNames.map((n,i)=>{const o=root.getObjectByName('W4C_C_'+n);if(!o)throw Error('Missing actual animated source node '+n);return{n,o,pos:o.position.clone(),scale:o.scale.clone(),rot:o.rotation.y,start:[5,5,5,7,5,5][i],end:[14,12,21,22,14,21][i]}});
 const mats=new Set();root.traverse(o=>{if(o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material])mats.add(m)});for(const m of mats)if(m.name==='W4C_C_glass'||m.name==='W4C_C_vapor'){m.depthWrite=false;m.transparent=true;}
 const lamps=[];for(const s of [-1,1])for(const z of [-8.4,-2.8,2.8,8.4]){const l=new PointLight(0xffe2ad,0,7.1,2);l.position.set(s*6.1,3.06,z);l.name='W4C_C_FoodLamp';root.add(l);lamps.push(l);}
 function update(frame){let hour=Number(frame?.hour??8),time=Number(frame?.time??0);for(let i=0;i<groups.length;i++){const g=groups[i],phase=time*(1.6+i*.09)+i*.71,boil=g.n==='WontonBoil';g.o.visible=hour>=g.start&&hour<g.end;g.o.position.copy(g.pos);g.o.scale.copy(g.scale);g.o.rotation.y=g.rot+(boil?.12*Math.sin(phase):.19*Math.sin(phase*.37));if(boil){g.o.position.y+=.005*Math.sin(phase*2.5);g.o.scale.y=.82+.24*Math.sin(phase*2.9);}else{g.o.position.y+=.022*Math.sin(phase);g.o.position.x+=.010*Math.sin(phase*.8);g.o.scale.set(.88+.10*Math.sin(phase*.7),.84+.14*Math.sin(phase*1.2),.92+.13*Math.sin(phase*.42));}}for(const l of lamps)l.intensity=(frame?.night??(hour<6||hour>=19?1:0))*20+2.0;}
 return {floor,blocked:(x,z,r)=>hitsBlock(blocks,x,z,r),update,
  act(id){if(!chairs.has(id))return null;if(seated===id){seated=null;return{kind:'stand',id,note:'起身，返回原站位。'}}if(seated)return null;seated=id;return{kind:'sit',id,note:'坐下休息；再按 E 起身。'}},
  diagnostics(){return{seated,thermal:groups.map(g=>({node:g.n,visible:g.o.visible,position:g.o.position.toArray(),scale:g.o.scale.toArray()}))}},
  dispose(){seated=null;for(const l of lamps){l.removeFromParent();l.dispose();}for(const g of groups){g.o.position.copy(g.pos);g.o.scale.copy(g.scale);g.o.rotation.y=g.rot;g.o.visible=true;}}};
}
