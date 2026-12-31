import type { QichaoOrigin } from './qichaoTravel';
export function beginQichao(origin: QichaoOrigin, store?:Storage, nav?:Location, now?:number, beforeNavigate?:()=>void|Promise<void>): boolean;
export function peekDonghaiReturn(store?:Storage, now?:number): QichaoOrigin | null;
export function consumeDonghaiReturn(): QichaoOrigin | null;
