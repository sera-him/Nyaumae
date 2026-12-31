import{addShopLaneSigns}from './shopLaneSigns';
import type{Street}from './types';
import{TARGET_PAYLOADS}from './targetFiles.generated';
import{REGION_PACK_MEMBERS,FULL_MODEL_FALLBACK_REVISIONS}from './resourceRevisions.generated';
import{blocks,hitsBlock,mountAnnex}from './shopsController.mjs';
const shops:Street={file:'market-regions.nmpack.bin',packMember:REGION_PACK_MEMBERS.shops,fallback:{file:'shops.glb',targetFile:TARGET_PAYLOADS.shops,blocks,revisions:FULL_MODEL_FALLBACK_REVISIONS},spawn:[0,5.12,0],targets:[],targetFile:TARGET_PAYLOADS.shops,blocks,
 controls:[{id:'local-shops-shopsb',name:'老街修补果摊街（候选区）',at:[-2.7,1.19,5.55],stand:[-2.7,4.82],reach:1.6,action:'沿街进入修补果摊街'},{id:'local-shops-shopsc',name:'老街早点餐饮街（候选区）',at:[2.7,1.19,5.55],stand:[2.7,4.82],reach:1.6,action:'沿街进入早点餐饮街'},{id:'local-shops-market',name:'便利店片区 · 老街返回路口',at:[0,.035,5.84],stand:[0,5.18],reach:1.4,action:'沿街返回老街市集'}],
 links:[{id:'local-shops-shopsb',to:'shopsb',arrival:[0,10.8,0]},{id:'local-shops-shopsc',to:'shopsc',arrival:[0,10.75,0]},{id:'local-shops-market',to:'market',arrival:[0,12.45,0]}],
 mount(root){addShopLaneSigns(root);const c=mountAnnex(root);return {...c,blocked:(x,z,r)=>hitsBlock(x,z,r)||!!c.blocked?.(x,z,r)}}};
export default shops;
