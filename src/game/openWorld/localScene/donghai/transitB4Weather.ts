import type { Group } from 'three';
import type { StreetFrame } from './types';
/** Real continuous environmental differences only; discrete bin and bell
 * interactions use actual authored glTF clips handled by the shared integrator. */
export function mountTransitB4Weather(root:Group){
 const node=(name:string)=>{const n=root.getObjectByName(name);if(!n)throw Error('Missing W4B environment '+name);return n};
 const drip=node('W4B_RainDrips'),pool=node('W4B_RunoffPuddle'),binPool=node('W4B_BinPuddle'),fill=node('W4B_BinFill');
 const homes=[drip,pool,binPool,fill].map(n=>({n,visible:n.visible,y:n.position.y,scale:n.scale.clone()}));const y=drip.position.y;
 let t=0,wet=0;
 return {update(f:Pick<StreetFrame,'dt'|'rain'|'hour'>){
  t+=Math.max(0,f.dt);wet=Math.min(1,Math.max(0,wet+(f.rain-wet)*Math.min(1,f.dt*2.5)));
  drip.visible=wet>.04;drip.position.y=y-(t*3.0%2.48);drip.scale.setScalar(.75+.25*wet);
  for(const n of [pool,binPool]){n.visible=wet>.04;n.scale.set(0.45+.55*wet,1,.45+.55*wet);}
  fill.visible=f.hour>=12&&f.hour<23;fill.scale.set(1,Math.min(1,.68+.32*Math.max(0,f.hour-12)/10),1);
 },dispose(){for(const h of homes){h.n.visible=h.visible;h.n.position.y=h.y;h.n.scale.copy(h.scale);}}};
}
