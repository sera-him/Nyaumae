import * as T from 'three';
import {readingConfig,readingSeatYaw} from './campusReadingConfig';
import {mountReadingCorner} from './campusReadingHost.mjs';
import {hitsBlock} from './travel';
import type{StreetFrame}from './types';
const ix=(id:string,type:string)=>id.startsWith('campus-reading-'+type+'-')?Number(id.slice(-1))-1:-1;
export function mountCampusReading(root:T.Group){
 const host=mountReadingCorner(T,root,readingConfig,hitsBlock),state=()=>host.report();
 const call=(key:string,i?:number)=>host.act(key,i).ok;
 const lamp=(id:string)=>id==='wg2b-0762'?2:ix(id,'lamp');
 const seat=(id:string)=>ix(id,'seat');
 return {
  syncPlayer(x:number,z:number,yaw:number){host.syncPlayer(x,z,yaw);},
  blocked(x:number,z:number,r:number){return host.blocked(x,z,r);},
  sheltered(x:number,z:number){const [a,,b]=readingConfig.position;return x>a-2.7&&x<a+2.7&&z>b-2.45&&z<b+2.36;},
  seatYaw(id:string){return readingSeatYaw(seat(id));},
  seatAllowed(id:string,seating:boolean){const n=seat(id);return n<0||call(seating?'sit':'stand',n);},
  label(id:string){
   const n=lamp(id),r=state();
   if(n>=0)return r.lights[n]?'关阅览灯':'开阅览灯';
   if(id==='campus-reading-door')return r.doorGoal?'关闭阅读角门':'打开阅读角门';
   if(id==='wg2b-0111')return r.pageGoal?'复位练习页':'翻练习页';
   if(id==='campus-reading-basket')return r.bookState==='basket'?'复位练习本':'归还练习本';
  },
  act(id:string){
   const n=lamp(id),j=seat(id);
   if(n>=0)return call('lamp',n)?(state().lights[n]?'台灯已开启':'台灯已关闭'):'请靠近对应台灯';
   if(j>=0)return state().seated===j?'已在候选阅读角座位坐下':'已离座';
   const key=id==='campus-reading-door'?'door':id==='wg2b-0111'?'folio':id==='wg2b-1258'?'returnLamp':id==='campus-reading-loan'?'take':id==='campus-reading-basket'?(state().bookState==='basket'?'resetBook':'return'):undefined;
   if(!key)return;
   if(!call(key))return '请靠近对应物件，或先完成本次借还操作';
   return ({door:state().doorGoal?'正在推开阅读角门':'正在关闭阅读角门',folio:'已翻动候选练习页',returnLamp:'正在调整还书台灯头',take:'已拿起练习借阅本',return:'正在归还练习本',resetBook:'练习本已复位'} as Record<string,string>)[key];
  },
  seatedAlternateLabel(id:string){const n=seat(id);if(n<0)return;if(n===2)return state().pageGoal?'复位练习页':'翻练习页';return state().lights[n]?'关本席台灯':'开本席台灯';},
  seatedAlternateAct(id:string){const n=seat(id);if(n<0)return;if(!call(n===2?'folio':'lamp',n))return '请在对应座位操作';return n===2?'已翻动候选练习页':state().lights[n]?'本席台灯已开启':'本席台灯已关闭';},
  update(f:StreetFrame){host.syncPlayer(f.x,f.z,f.yaw??0);if(!f.seated&&state().seated>=0)call('stand');host.setNight(f.night);host.update(f.dt);},
  dispose(){host.dispose();},debug:()=>state(),
 };
}
