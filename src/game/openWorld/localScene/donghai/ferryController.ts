/** W24F original 0007 independent candidate, region-local only.
 * No route, shared loader, state schema or actual sailing logic in this file.
 */
import * as THREE from 'three';
import type {Block,Focus,StreetController,StreetFrame,XYZ} from './types';
type CandidateFrame=StreetFrame&{weather?:'clear'|'rain'|'mist'};
export const ferrySpawn:[number,number,number]=[0,-11.8,Math.PI];
export const ferryBlocks:Block[]=[
 [9.3,0,10.9,27.2],[-9.3,0,10.9,27.2],
 [0,11.8,8,4.0],[-2.8,-11.78,2.60,3.56],[2.8,-11.78,2.60,3.56],
 [-1.53,-9.74,.34,.34],[1.53,-9.74,.34,.34],
 [-1.98,-8.40,1.14,.20],[2.14,-8.40,1.14,.20],[-3.32,5.64,.20,.81],
 ...[-4.44,.42,5.17].flatMap(z=>[[-3.68,z,.23,.23],[-.92,z,.23,.23]] as Block[]),
 [-3.03,-6.08,.51,1.44],[-3.03,-7.66,.51,1.44],
 [-3.02,-.60,.63,1.94],[-3.03,3.02,.53,1.28],[-3.03,4.45,.53,1.35],
 [-3.31,5.18,.40,.39],[-2.95,7.12,.64,.64],[-2.95,8.07,.64,.64],[-1.87,8.72,.62,.62],
 [-3.04,-3.46,.64,1.10],
 [.80,-1.725,.28,6.02],[2.91,-2.56,.27,7.90],
 [3.42,1.21,.48,.48],[3.43,7.45,.37,.37],
];
export const ferryReturn={id:'local-ferry-port',name:'返回渔港的海堤步道',at:[0,.008,-13.3] as XYZ,stand:[0,-12.45] as [number,number],reach:1.45};
export const ferrySeatYaw:Readonly<Record<string,number>>={'wg2b-0058':-Math.PI/2,'wg2b-0203':-Math.PI/2,'wg2b-0703':-Math.PI/2,'wg2b-0853':-Math.PI/2,'wg2b-0857':-Math.PI/2};
export function ferryFloor(x:number,z:number){return Math.abs(x)<=.91&&z>=-11.03&&z<=-10.20?.040:Math.abs(x)<=1.40&&Math.abs(z+13.3)<.045?.008:0;}
export function ferrySheltered(x:number,z:number){return x>=-3.75&&x<=-.79&&z>=-4.53&&z<=5.28;}
export function mountFerry(root:THREE.Group,_targets:readonly Focus[]):StreetController{
 const get=(name:string)=>{const o=root.getObjectByName('W24F_'+name);if(!o)throw Error('Ferry candidate missing '+name);return o;};
 const boat=get('FerryBoat'),moor=get('MoorLine_0558'),gang=get('Gangplank_1203'),endM=get('BoatMoorEnd'),endG=get('BoatGangEnd');
 const baseBoat=boat.position.clone(),baseBoatQ=boat.quaternion.clone();
 root.updateMatrixWorld(true);
 const worldToLocal=(o:THREE.Object3D)=>root.worldToLocal(o.getWorldPosition(new THREE.Vector3()));
 const connector=(obj:THREE.Object3D,marker:THREE.Object3D)=>{
    const start=obj.position.clone(),vec=worldToLocal(marker).sub(start),base=obj.quaternion.clone(),scale=obj.scale.clone();
    return {obj,marker,start,vec,base,scale};
 };
 const lines=[connector(moor,endM),connector(gang,endG)];
 // Real calibrated frontmost gangplank mesh point in its local frame; guide eye stays on dry deck.
 const gangPoint=new THREE.Vector3(.19184126347325847,.046580910349400095,-.0014982652657122841);
 const primary=Array.from({length:6},(_,i)=>get('RainDrop'+i));
 // second drop reuses the exact editable GLB geometry/material at each eave, no encoded model/texture growth.
 const second=primary.map((o,i)=>{const d=o.clone();d.name='W24F_RainDropSecondary'+i;root.add(d);return d;});
 const drops=[...primary,...second];const dropBase=drops.map(o=>o.position.clone());const puddles=get('RainPuddles_0353');
 const tap=get('DrinkTapPivot'),stream=get('DrinkStream'),tapBase=tap.quaternion.clone(),streamBase=stream.scale.clone();
 let open=false,weatherLabel='待同步',lastWeather='',canvas:HTMLCanvasElement|undefined,texture:THREE.CanvasTexture|undefined;
 const weather=get('BoardFace_0104') as THREE.Mesh,weatherMat=weather.material as THREE.MeshStandardMaterial,originalMap=weatherMat.map;
 if(typeof document!=='undefined'){
   canvas=document.createElement('canvas');canvas.width=512;canvas.height=320;
 }
 function board(label:string){
   if(label===lastWeather)return;lastWeather=label;weatherLabel=label;
   if(!canvas)return;const c=canvas.getContext('2d');if(!c)return;
   c.fillStyle='#e2d9bd';c.fillRect(0,0,512,320);c.strokeStyle='#546b65';c.lineWidth=3;c.strokeRect(13,13,486,294);
   c.fillStyle='#405d5c';c.fillRect(21,21,470,60);c.textAlign='center';c.textBaseline='middle';c.fillStyle='#f8edd2';c.font='bold 33px "Noto Sans CJK SC",sans-serif';c.fillText('天气公告',256,51);
   c.fillStyle='#294b4a';c.font='27px "Noto Sans CJK SC",sans-serif';
   ['当前场景天气：'+label,'海况风力：待现场确认','不据此判断启航'].forEach((v,i)=>c.fillText(v,256,112+i*49));
   c.strokeStyle='#7b8b77';c.beginPath();c.moveTo(38,264);c.lineTo(474,264);c.stroke();
   c.fillStyle='#685c45';c.font='16px "Noto Sans CJK SC",sans-serif';c.fillText('东海候船平台 · 候选公告',256,286);
   if(!texture){texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.flipY=false;weatherMat.map=texture;weatherMat.needsUpdate=true;}
   else texture.needsUpdate=true;
 }
 function drink(v:boolean){open=v;stream.visible=v;tap.quaternion.copy(tapBase);if(v)tap.rotateY(Math.PI*.36);}
 drops.forEach(o=>o.visible=false);puddles.visible=false;drink(false);
 return {
  floor:ferryFloor,sheltered:ferrySheltered,seatYaw(id){return ferrySeatYaw[id];},
  actionView(id){if(id==='wg2b-1203'){gang.updateWorldMatrix(true,false);return {at:root.worldToLocal(gang.localToWorld(gangPoint.clone())).toArray() as XYZ,eye:[3.34,2.02,4.36]};}},
  label(id){
   if(id==='wg2b-0708')return open?'关闭饮水龙头':'打开饮水龙头';
   if(id==='wg2b-0104')return '查看天气公告 · 当前场景：'+weatherLabel;
   return undefined;
  },
  act(id){if(id==='wg2b-0104')return '当前场景天气：'+weatherLabel+'。班次信息待核定，不据此判断启航。';if(id==='wg2b-0708'){drink(!open);return open?'龙头已打开，可见接水台水流。':'龙头已关闭，水流停止。';}},
  update(f0:StreetFrame){
   const f=f0 as CandidateFrame,t=f.time,wet=f.rain>.06;
   const amp=.024+.018*THREE.MathUtils.clamp(f.wind,0,1);
   boat.position.set(baseBoat.x+.008*Math.sin(t*.89),baseBoat.y+amp*Math.sin(t*1.19),baseBoat.z+.009*Math.cos(t*.76));
   boat.quaternion.copy(baseBoatQ);boat.rotateX(.006*Math.sin(t*.85));boat.rotateZ(.008*Math.cos(t*.91));
   root.updateMatrixWorld(true);
   for(const {obj,marker,start,vec,base,scale}of lines){
      const newVec=worldToLocal(marker).sub(start);
      const q=new THREE.Quaternion().setFromUnitVectors(vec.clone().normalize(),newVec.clone().normalize());
      obj.quaternion.copy(q).multiply(base);obj.scale.copy(scale).multiplyScalar(newVec.length()/vec.length());
   }
   drops.forEach((o,i)=>{const p=((t*(.77+.09*f.rain)+(i%6)*.13+(i>=6?.47:0))%1+1)%1;o.visible=wet;o.position.set(dropBase[i].x+.018*p*Math.sin(i+t*.3),dropBase[i].y-2.09*p,dropBase[i].z+.012*p);});
   puddles.visible=wet;
   if(open)stream.scale.set(streamBase.x,streamBase.y*(.975+.025*Math.sin(t*8.3)),streamBase.z);
   const w=f.weather??(wet?'rain':undefined);
   board(w==='rain'?'雨':w==='mist'?'雾':w==='clear'?'晴':'待同步');
  },
  dispose(){if(texture){weatherMat.map=originalMap;weatherMat.needsUpdate=true;texture.dispose();texture=undefined;}second.forEach(o=>root.remove(o));drink(false);}
 };
}
