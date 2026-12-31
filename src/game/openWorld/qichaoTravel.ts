import type { Focus } from './localScene/donghai/types';
import type { Weather } from './localScene/donghai/travel';
import * as runtime from './qichaoBridgeRuntime.js';

/** Candidate inter-city transfer; not a fabricated boarding action on the fishing vessels. */
export const QICHAO_TRANSFER_ID='qichao-connection';
export const QICHAO_TRANSFER: Focus={
  id:QICHAO_TRANSFER_ID,at:[-.85,1.40,9.35],stand:[-.85,11.02],eye:[-.85,1.58,10.42],reach:2.45,
  action:'前往栖潮市 · 候选接驳',
};
export interface LocalPortPosition {
  x:number;z:number;yaw:number;pitch:number;hour:number;weather:Weather;auto:boolean;
}
export interface QichaoOrigin extends LocalPortPosition { atlasPhase:'title'|'playing';atlasCandidateScenes:boolean }
interface Bridge {beginQichao(origin:QichaoOrigin,store?:Storage,nav?:Location,now?:number,beforeNavigate?:()=>void|Promise<void>):boolean;peekDonghaiReturn():QichaoOrigin|null;consumeDonghaiReturn():QichaoOrigin|null}
/** Only a validated same-tab token and explicit route flag can request a lower peak return renderer. */
export function isPendingQichaoReturn(search:string,store?:Storage,now?:number):boolean {
  return new URLSearchParams(search).get('returnFrom')==='qichao'&&runtime.peekDonghaiReturn(store,now)!==null;
}
export async function loadQichaoBridge():Promise<Bridge>{
  // The canonical runtime is bundled by Vite; forge emits its byte-identical
  // mirror for the independent Qichao native renderer (no public-dir import).
  return runtime as Bridge;
}
