// Same-origin physical candidate transport between the two native worlds.
// Never board either modeled fishing vessel. The only destinations are the
// Qichao passenger quay and the exact recorded Donghai departure.
export const BRIDGE_KEY='nyaumae.qichao.transport.v1'
export const QICHAO_ARRIVAL='/qichao/index.html#terminal'
export const DONGHAI_RETURN='/open-world?returnFrom=qichao'
export const DONGHAI_RETURN_CANDIDATES='/open-world?returnFrom=qichao&localScene=1'
const MAX_AGE=12*60*60*1000
const num=(x,min,max)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max
export function validOrigin(v){
 return !!v&&num(v.x,-14.6,14.6)&&num(v.z,-13.6,13.6)&&num(v.yaw,-1e6,1e6)&&num(v.pitch,-1.48,1.43)&&
 num(v.hour,0,23.999999999)&&['clear','rain','mist'].includes(v.weather)&&typeof v.auto==='boolean'&&
 ['title','playing'].includes(v.atlasPhase)&&typeof v.atlasCandidateScenes==='boolean'
}
function browserStorage(){try{return globalThis.sessionStorage}catch{return undefined}}
function read(store,now=Date.now()){
 try{
  const o=JSON.parse(store?.getItem(BRIDGE_KEY)||'null')
  if(o?.v!==1||!['outbound','return'].includes(o.stage)||!num(o.createdAt,now-MAX_AGE,now+60000)||!validOrigin(o.origin))return null
  return o
 }catch{return null}
}
export function beginQichao(origin,store=browserStorage(),nav=globalThis.location,now=Date.now(),beforeNavigate){
 if(!store||!nav||!validOrigin(origin))return false
 try{
  const state={v:1,stage:'outbound',createdAt:now,origin:{x:origin.x,z:origin.z,yaw:origin.yaw,pitch:origin.pitch,hour:origin.hour,weather:origin.weather,auto:origin.auto,atlasPhase:origin.atlasPhase,atlasCandidateScenes:origin.atlasCandidateScenes}}
  store.setItem(BRIDGE_KEY,JSON.stringify(state))
  if(!read(store,now))return false
  const ready=beforeNavigate?.()
  const navigate=()=>nav.replace(QICHAO_ARRIVAL)
  if(ready&&typeof ready.then==='function')Promise.resolve(ready).then(navigate).catch(()=>{})
  else navigate()
  return true
 }catch{return false}
}
export function canReturnToDonghai(store=browserStorage(),now=Date.now()){
 return read(store,now)?.stage==='outbound'
}
export function returnToDonghai(store=browserStorage(),nav=globalThis.location,now=Date.now(),beforeNavigate){
 const state=read(store,now)
 if(!state||state.stage!=='outbound'||!nav)return false
 try{
  store.setItem(BRIDGE_KEY,JSON.stringify({...state,stage:'return'}))
  const ready=beforeNavigate?.()
  const navigate=()=>nav.replace(state.origin.atlasCandidateScenes?DONGHAI_RETURN_CANDIDATES:DONGHAI_RETURN)
  if(ready&&typeof ready.then==='function')Promise.resolve(ready).then(navigate).catch(()=>{try{store.setItem(BRIDGE_KEY,JSON.stringify(state))}catch{}})
  else navigate()
  return true
 }catch{
  try{store.setItem(BRIDGE_KEY,JSON.stringify(state))}catch{}
  return false
 }
}
export function peekDonghaiReturn(store=browserStorage(),now=Date.now()){
 const state=read(store,now);return state?.stage==='return'?state.origin:null
}
export function consumeDonghaiReturn(store=browserStorage(),now=Date.now()){
 const data=peekDonghaiReturn(store,now)
 if(data){try{store.removeItem(BRIDGE_KEY)}catch{}}
 return data
}
