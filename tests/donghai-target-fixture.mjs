import {readFileSync} from 'node:fs';
import {parseDistrictTargetPayload,parseDistrictPayload,resolveDistrictLayout} from '../src/game/openWorld/localScene/donghai/targetData.ts';
export const shippedTargets=(street,place)=>parseDistrictTargetPayload(JSON.parse(readFileSync(new URL('../public/local-scene/donghai/'+street.targetFile,import.meta.url),'utf8')),place);

export function hydrateDistrict(street,place){
 if(!street.layoutExternal)return street;
 const data=parseDistrictPayload(JSON.parse(readFileSync(new URL('../public/local-scene/donghai/'+street.targetFile,import.meta.url),'utf8')),place);
 const resolved=resolveDistrictLayout(street,data);
 return {...resolved,mount(root,targets){return street.mount(root,targets,resolved.blocks)}};
}
