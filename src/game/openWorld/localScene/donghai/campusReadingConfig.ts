import type {Focus,XYZ} from './types';
export const readingConfig={"position":[-5.7,0,-10.15],"blocks":[[-2.73,-0.05,0.16,4.96],[2.73,-0.05,0.16,4.96],[0,-2.45,5.58,0.16],[-0.86,2.35,3.74,0.16],[2.527,2.35,0.455,0.16],[-0.11,-2.19,4.44,0.425],[-0.48,-0.15,2.55,2.04],[2.15,0.35,0.62,1.19],[2.13,-1.66,0.49,0.46]],"door":{"hinge":[2.289,2.339],"width":1.231,"depth":0.109,"opening":-1.535,"actionAt":[1.2,1.04,2.39],"stand":[1.77,2.96],"reach":1.6,"direction":-1},"hostTargets":{"corner":{"id":"wg2b-0059","at":[0,0.76,-2.02],"stand":[0,-1.58],"eye":[0.68,1.54,-1.6],"reach":1.8},"table":{"id":"wg2b-0111","at":[0.33,0.803,0.19],"stand":[0.3,1.49],"eye":[0.5,1.34,1.35],"reach":1.55},"lamps":{"id":"wg2b-0762","at":[0.686,1.08,0.16],"stand":[0.36,1.46],"eye":[0.68,1.42,1.25],"reach":1.6},"returns":{"id":"wg2b-1258","at":[2.21,1.09,0.696],"stand":[1.28,0.36],"eye":[1.2,1.35,0.97],"reach":1.65},"basket":{"at":[2.13,0.327,-1.66],"stand":[1.35,-1.55],"reach":1.45},"loan":{"at":[0.54,1.23,-2.18],"stand":[0.52,-1.56],"reach":1.3}},"seats":[{"seat":[-1.31,0.463,0.66],"stand":[-1.31,1.48],"lookAt":[-1.31,0.8,-0.15],"lamp":0},{"seat":[-0.48,0.463,0.66],"stand":[-0.48,1.48],"lookAt":[-0.48,0.8,-0.15],"lamp":1},{"seat":[0.35,0.463,0.66],"stand":[0.35,1.48],"lookAt":[0.35,0.8,-0.15],"lamp":2},{"seat":[-1.31,0.463,-0.96],"stand":[-1.31,-1.58],"lookAt":[-1.31,0.8,-0.15],"lamp":3},{"seat":[-0.48,0.463,-0.96],"stand":[-0.48,-1.58],"lookAt":[-0.48,0.8,-0.15],"lamp":4},{"seat":[0.35,0.463,-0.96],"stand":[0.35,-1.58],"lookAt":[0.35,0.8,-0.15],"lamp":5}],"tablePlacement":[-0.48,0,-0.15],"returnPlacement":[2.15,0,0.35],"returnYaw":-1.5707963267948966} as const;

export const READING_FILE='extras/campus-reading/E3-0059-assembled.glb';
const wp=(p:readonly number[]):XYZ=>[p[0]+readingConfig.position[0],p[1]+readingConfig.position[1],p[2]+readingConfig.position[2]];
const wz=(p:readonly number[]):[number,number]=>[p[0]+readingConfig.position[0],p[1]+readingConfig.position[2]];
const original=(key:'corner'|'table'|'lamps'|'returns',action?:string):Focus=>{
 const t=readingConfig.hostTargets[key];return {id:t.id,at:wp(t.at),stand:wz(key==='lamps'?[.36,1.22]:t.stand),eye:wp(t.eye),reach:t.reach,...(action?{action}:{})};
};
export const campusReadingTargets:Focus[]=[original('corner'),original('table','翻练习页'),original('lamps','开关阅览灯'),original('returns','调整还书台灯')];
type Control=Focus&{name:string};
const ctl=(id:string,name:string,at:number[],stand:number[],reach:number,action?:string,seat?:XYZ):Control=>({id:'campus-reading-'+id,name,at:wp(at),stand:wz(stand),reach,...(action?{action}:{}),...(seat?{seat}:{})});
const door=readingConfig.door;
export const campusReadingControls:Control[]=[
 ctl('door','候选阅读角门',door.actionAt as unknown as number[],door.stand as unknown as number[],1.5,'打开阅读角门'),
 ctl('loan','练习借阅本',readingConfig.hostTargets.loan.at as unknown as number[],readingConfig.hostTargets.loan.stand as unknown as number[],1.28,'拿起练习本'),
 ctl('basket','练习还书筐',readingConfig.hostTargets.basket.at as unknown as number[],readingConfig.hostTargets.basket.stand as unknown as number[],1.4,'归还练习本'),
];
readingConfig.seats.forEach((s,i)=>{
 campusReadingControls.push(ctl('seat-'+(i+1),'阅览长桌座位 '+(i+1),s.seat as unknown as number[],s.stand as unknown as number[],1.1,undefined,wp(s.seat)));
 if(i!==2){const x=[-.494,.336,1.166][i%3]+readingConfig.tablePlacement[0],z=(i<3?.31:-.31)+readingConfig.tablePlacement[2];
 campusReadingControls.push(ctl('lamp-'+(i+1),'阅览台灯 '+(i+1),[x,1.081,z],[s.stand[0],i<3?1.22:-1.54],1.2,'开关台灯'));}
});
export function readingSeatYaw(index:number){const s=readingConfig.seats[index];return s?Math.atan2(s.seat[0]-s.lookAt[0],s.seat[2]-s.lookAt[2]):undefined;}
