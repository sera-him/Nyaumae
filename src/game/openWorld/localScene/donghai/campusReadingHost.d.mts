import type * as THREE from 'three';
import type {Block} from './types';
export interface ReadingReport{doorAngle:number;doorGoal:number;pageAngle:number;pageGoal:number;seated:number;lights:boolean[];returnLamp:number[];bookState:string;bookAt:number[]}
export function mountReadingCorner(T:typeof THREE,parent:THREE.Group,cfg:unknown,hitBlock:(x:number,z:number,r:number,blocks:Block[])=>boolean):{act(key:string,index?:number):{ok:boolean};syncPlayer(x:number,z:number,yaw?:number):void;blocked(x:number,z:number,r:number):boolean;setNight(n:number):void;update(dt:number):void;dispose():void;report():ReadingReport};
