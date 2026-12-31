import type * as THREE from 'three';
export interface MarketViewOptimization{
beforeRender(camera:THREE.Camera,low:boolean,shadows:boolean,singleMainPass:boolean):void;restore():void;dispose():void;info():unknown;
}
export function openMarketViewOptimization(root:THREE.Group,signal:AbortSignal):Promise<MarketViewOptimization|undefined>;
