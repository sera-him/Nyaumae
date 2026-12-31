import type{Street}from './types';
import{TARGET_PAYLOADS}from './targetFiles.generated';
import{ferrySpawn,ferryBlocks,ferryReturn,mountFerry}from './ferryController';
// The original 0007 candidate landing is reached only by the real local port approach.
const ferry:Street={file:'ferry-original-v24.glb',spawn:ferrySpawn,targets:[],targetFile:TARGET_PAYLOADS.ferry,blocks:ferryBlocks,
 controls:[{...ferryReturn,action:'沿海堤步道返回渔港'}],links:[{id:'local-ferry-port',to:'port',arrival:[0,12.45,0]}],mount:mountFerry};
export default ferry;
