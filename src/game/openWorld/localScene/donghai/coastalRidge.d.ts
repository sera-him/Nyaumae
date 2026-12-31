import type {Object3D,Group} from 'three';
export interface CoastalRidgeState {
  requested:'low'|'high'; visible:'low'|'high'|null; quality:'auto'|'low'|'high';
  loaded:('low'|'high')[]; distance:number; disposed:boolean; error:string|null;
}
export interface CoastalRidge {
  group:Group;
  update(camera:Object3D):void;
  setQuality(q:'auto'|'low'|'high'):Promise<void>;
  getState():CoastalRidgeState;
  dispose():void;
}
export function createCoastalRidge(parent:Object3D,options:{
  low:string|ArrayBuffer; high:string|ArrayBuffer;
  enterDistance?:number; exitDistance?:number; signal?:AbortSignal;
  position?:[number,number,number]; yaw?:number; scale?:number;
  onError?:(error:unknown,level:'low'|'high')=>void;
}):Promise<CoastalRidge>;
