/** Native harbor A4.1 incremental behaviour. No shared controller or state mutation. */
import * as THREE from 'three';
export function mountPortA41(root:THREE.Group){
 const motion: Record<string,{node:string;at:[number,number,number];eye:[number,number,number]}>={"wg2a-0340":{"node":"PortA4_AnchorMark0_0340","at":[-0.21774463,0.66115811,-0.08381013],"eye":[-1.02289038,1.30176617,-0.38000013]},"wg2a-0489":{"node":"PortA4_ResidualLine_0489","at":[0.00281989,0.01828006,-0.01629969],"eye":[-0.19000011,0.68300006,0.27800031]},"wg2a-2288":{"node":"PortA4_WindNet_2288","at":[0.0327799,-0.66022998,-0.00225019],"eye":[-0.7000001,-0.29899998,0.06999981]},"wg2a-2386":{"node":"PortA4_WindFish_2386","at":[-0.04149746,-0.2535685,-0.02006027],"eye":[-0.67888768,0.23918079,-0.14000027]},"wg2a-2436":{"node":"PortA4_WindStrips_2436","at":[0.03526943,-0.33992434,0.36631011],"eye":[-0.68178275,0.08508881,0.46631011]},"wg2a-0081":{"node":"Trawler","at":[-0.38192313,0.68651525,1.32400363],"eye":[-0.3908785,1.22754199,1.83694171]},"wg2a-0082":{"node":"Trawler","at":[-1.65633808,1.83451007,0.71600307],"eye":[-1.5731909,2.26531219,1.4143658]}};
 const get=(n:string)=>{const o=root.getObjectByName(n);if(!o)throw Error('A41 missing '+n);return o};
 const readable=get('PortA4_ReadableRegister_0081');root.updateMatrixWorld(true);get('Trawler').attach(readable);
 const buoys=[0,1].map(i=>{const obj=get('PortA4_AnchorMark'+i+'_0340');return {obj,y:obj.position.y,rx:obj.rotation.x,rz:obj.rotation.z}});
 const debris=[0,1,2,3].map(i=>{const obj=get('PortA4_CleanableDrift'+i+'_0489');return {obj,base:obj.position.clone()}});
 const residual=get('PortA4_ResidualLine_0489'),resBase=residual.position.clone();
 const nets=['PortA4_WindNet_2288','PortA4_WindFish_2386','PortA4_WindStrips_2436'].map((n,i)=>{const obj=get(n);return {obj,phase:i*.73,base:obj.rotation.z}});
 return {
  actionView(id:string){
   const a=motion[id];if(!a)return undefined;const o=get(a.node);o.updateWorldMatrix(true,false);
   return {at:o.localToWorld(new THREE.Vector3(...a.at)).toArray() as [number,number,number],eye:o.localToWorld(new THREE.Vector3(...a.eye)).toArray() as [number,number,number]};
  },
  update({time,hour,wind}: {time:number;hour:number;wind:number}){
   buoys.forEach(({obj,y,rx,rz},i)=>{const t=time*1.23+i*1.2;obj.position.y=y+.031*Math.sin(t);obj.rotation.x=rx+.017*Math.sin(t*.83);obj.rotation.z=rz+.021*Math.cos(t)});
   const h=((hour%24)+24)%24;
   // Visual cleaning: during 06:00–07:00 groups gradually collect then disappear;
   // four independent cohorts return by afternoon. A tiny residual line is always observed.
   const season=h<6||h>=13?4:h<7?Math.max(0,Math.ceil((7-h)*4)):Math.min(4,Math.floor((h-7)*.75));
   debris.forEach(({obj,base},i)=>{const t=time*.96+i*1.4;obj.position.set(base.x+.018*Math.sin(t),base.y+.013*Math.cos(t),base.z+.025*Math.sin(t*.77));obj.rotation.y=.07*Math.sin(t*.81);obj.visible=i<season;});
   residual.position.set(resBase.x+.008*Math.sin(time),resBase.y+.012*Math.cos(time*1.1),resBase.z+.012*Math.cos(time*.73));
   nets.forEach(({obj,phase,base})=>{obj.rotation.z=base+.027*Math.sin(time*1.32+phase)*Math.max(.15,Math.min(1,wind));});
  }
 }
}