import type {Object3D,PointLight} from 'three';
export function shareResidentialMaps(root:Object3D):number;
export function createResidentialSwitches(root:Object3D,makeLight:(p:[number,number,number])=>PointLight):{act(id:string):string|undefined;label(id:string):string|undefined;update(dt:number):void;dispose():void};
