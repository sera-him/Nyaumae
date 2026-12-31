import type {Plugin} from 'vite';
export const LIMIT:{files:number;entry:number;total:number};
export function collectDistrictRuntime(bundle:Record<string,unknown>):{version:number;total:number;resources:{path:string;bytes:number;sha256:string}[]};
export function districtRuntimeCachePlugin():Plugin;
