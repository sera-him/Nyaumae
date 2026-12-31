import * as T from 'three';
import {mountCanteen} from './canteenPreloaded.mjs';
import {canteenConfig as cfg} from './canteenConfig';
import {hitsBlock} from './travel';
import type{Focus,StreetFrame}from './types';
export const canteenControl:Focus&{name:string}={"id":"campus-canteen-door","name":"候选校园食堂入口","at":[3.38,1.03,-10.760000000000002],"stand":[2.79,-10.32],"reach":1.7,"action":"打开食堂候选门"};
const keys:Record<string,string>={'campus-canteen-door':'door','wg2b-0811':'suggest','wg2b-1107':'number','wg2b-1207':'gauze','wg2b-1257':'dust','wg2b-1558':'returnPlate','wg2b-1608':'cloth','wg2b-0378':'serve'};
const texts:Record<string,[string,string]>={door:['打开食堂候选门','关闭食堂候选门'],number:['翻看号牌','翻回号牌'],gauze:['撩开纱帘','放回纱帘'],cloth:['掀开布帘','放回布帘'],dust:['掀起菜盆盖布','盖回防尘布'],suggest:['投入匿名意见条样件','已投入样件'],returnPlate:['放置餐具回收样件','重置回收样件'],serve:['观察一次匿名打饭周期','结束候选打饭动作']};
export function mountCampusCanteen(root:T.Group){
 const h=mountCanteen(T,root,cfg,hitsBlock),state=()=>h.report();
 function label(id:string){const k=keys[id];if(!k)return;const s=state(),v={door:!!s.doorGoal,number:s.numberT>.5,gauze:s.gauzeT>.5,cloth:s.clothT>.5,dust:s.dustT>.5,suggest:s.slipVisible,returnPlate:s.plateT>.5,serve:s.active}[k];return texts[k][Number(!!v)];}
 return{
 blocked:h.blocked,syncPlayer:h.syncPlayer,
 sheltered(x:number,z:number){return Math.abs(x-cfg.position[0])<cfg.bounds.x&&Math.abs(z-cfg.position[2])<cfg.bounds.z;},
 seatAllowed(id:string,sit:boolean){if(id!=='wg2b-0160')return;return h.act(sit?'sit':'stand',0).ok;},
 seatYaw(id:string){if(id!=='wg2b-0160')return;const s=h.seatData(0)!;return Math.atan2(s.seat[0]-s.lookAt[0],s.seat[2]-s.lookAt[2]);},
 label,
 act(id:string){if(id==='wg2b-0160')return state().seated>=0?'已坐在食堂长凳':'已离座';const k=keys[id];if(!k)return;const a=h.act(k);if(!a.ok)return '请在安全位置操作此候选物件';return k==='serve'?(a.active?'开始匿名打饭候选动作':'动作已复位'):k==='suggest'?'匿名样件已投入，不记录个人信息':'正在执行候选物件的真实动作';},
 update(f:StreetFrame){h.syncPlayer(f.x,f.z,f.yaw??0);h.setNight(f.night);h.update(f.dt);},
 dispose:h.dispose,
 };
}
