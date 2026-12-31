/** W26S original street region; isolated physical effects only. */
import * as THREE from 'three';
import type {Focus,StreetController,StreetFrame,XYZ,Block} from './types';
export const streetSpawn:[number,number,number]=[0,-12.45,Math.PI];
export const streetReturn={id:'local-street-community',name:'沿幸福巷步道返回旧住宅区',at:[0,.008,-13.3] as XYZ,stand:[0,-12.45] as [number,number],reach:1.45};
export const streetBlocks:Block[]=[
 [-10.15,-6.32,8.96,14.36],[-10.15,8.48,8.96,10.28],[-12.63,2.10,4.03,3.05],
 [10.15,0,8.96,27.2],[0,12.41,29.2,.40],
 [-4.18,-5.65,1.18,1.18],[4.22,7,1.18,1.18],[4.25,-3.30,1.18,1.18],
 [-5.42,-7.75,.56,1.25],[-3.94,6.80,.26,.26],[-3.94,-11.7,.26,.26],
 [-4.05,-10.64,.31,.31],[5.37,-7.08,.17,.20],
 [-5.41,8.94,.69,3.72],[-5.07,7.16,.34,.34],
 [-5.37,4.51,.77,1.83,-.15],[5.48,5.11,.20,.20],[5.61,10.76,.35,1.34],
 ...[-1.66,.19,2.03,3.87].map(z=>[5.30,z,.67,1.81] as Block),
];
export function streetFloor(x:number,z:number){
 const a=Math.abs(x);
 if(Math.abs(x)<=1.40&&Math.abs(z+13.3)<.045)return .008;
 if(x>=5.315&&x<=5.77&&Math.abs(z+5.73)<.805)return .296;
 if(x>=5.025&&x<5.315&&Math.abs(z+5.73)<.805)return .235;
 if(x>=-6.075&&x<=-5.805&&Math.abs(z-2.09)<1.22)return .182;
 if(x< -5.8&&z>.92&&z<3.28)return .118;
 if(a>=3.3&&a<3.64&&(Math.abs(z+8.8)<.67||Math.abs(z-5.8)<.67))return (a-3.3)/.34*.12;
 return a>=3.3?.12:0;
}
export function mountStreet(root:THREE.Group,_targets:readonly Focus[]):StreetController{
 const get=(n:string)=>{const o=root.getObjectByName('W26S_'+n);if(!o)throw Error('Missing original street node '+n);return o;};
 const lid=get('BinLidGreen_0010'),petal=get('PetalPickup_0006'),loose=get('LooseLeaves_0011'),wet=get('PuddleWet_0161'),ripple=get('RainRipple_0161');
 const lidBase=lid.quaternion.clone(),leafBase=loose.position.clone(),rippleBase=ripple.scale.clone();
 const asphalt=get('Asphalt_0001'),matPairs:{mesh:THREE.Mesh,original:THREE.Material,copy:THREE.MeshStandardMaterial}[]=[];
 asphalt.traverse(o=>{if(o instanceof THREE.Mesh&&o.material instanceof THREE.MeshStandardMaterial&&o.material.name.includes('Salt_worn')){const original=o.material,copy=original.clone();o.material=copy;matPairs.push({mesh:o,original,copy});}});
 let open=false,picked=false,angle=0,damp=0;
 wet.visible=ripple.visible=false;
 return {floor:streetFloor,seatYaw(id){return id==='wg2a-0002'?-Math.PI/2:undefined;},
 label(id){if(id==='wg2a-0010')return open?'合上绿色垃圾桶盖':'打开绿色垃圾桶盖';if(id==='wg2a-0006'&&picked)return '查看其余落瓣';},
 act(id){if(id==='wg2a-0010'){open=!open;return open?'打开绿色垃圾桶盖':'合上绿色垃圾桶盖';}
 if(id==='wg2a-0006'){if(!picked){picked=true;petal.visible=false;return '拾起一片落瓣；其余保留。';}return '这片落瓣已经拾起。';}},
 update(f:StreetFrame){angle=THREE.MathUtils.lerp(angle,open?Math.PI*.45:0,Math.min(1,f.dt*10));if(Math.abs(angle-(open?Math.PI*.45:0))<.001)angle=open?Math.PI*.45:0;lid.quaternion.copy(lidBase);lid.rotateZ(angle);
 loose.position.set(leafBase.x+Math.sin(f.time*.66)*f.wind*.085,leafBase.y,leafBase.z+Math.cos(f.time*.41)*f.wind*.075);
 damp=f.rain>.06?Math.min(1,damp+f.dt*3):Math.max(0,damp-f.dt*.045);
 wet.visible=damp>.03;ripple.visible=f.rain>.06;
 const q=.6+(f.time%1.1)*.62;ripple.scale.set(rippleBase.x*q,rippleBase.y,rippleBase.z*q);
 for(const {copy} of matPairs)copy.roughness=.92-.55*damp;
 },
 dispose(){lid.quaternion.copy(lidBase);petal.visible=true;loose.position.copy(leafBase);wet.visible=ripple.visible=false;ripple.scale.copy(rippleBase);for(const {mesh,original,copy}of matPairs){mesh.material=original;copy.dispose();}}
 };
}
