import assert from 'node:assert/strict';
import{test}from'node:test';
import {attemptAsyncModuleRecovery,clearAsyncModuleRecoveryMarker,forceAsyncModuleReload,installAsyncModuleRecovery} from '../src/lib/asyncModuleRecovery.ts';
test('offline preload failure never reloads a valid cached app; online once-per-token and explicit manual recovery stay intact',()=>{
 const old=globalThis.window,map=new Map(),marker='aurora:async-module-recovery';let reloads=0;
 const storage={get length(){return map.size},getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)};
 const win=new EventTarget();Object.assign(win,{navigator:{onLine:false},sessionStorage:storage,localStorage:storage,location:{pathname:'/open-world',search:'?localScene=1',hash:'',reload(){reloads++}}});globalThis.window=win;
 const dispose=installAsyncModuleRecovery();try{
  assert.equal(attemptAsyncModuleRecovery(),false);assert.equal(map.has(marker),false);assert.equal(reloads,0);
  for(let i=0;i<4;i++){let e=new Event('vite:preloadError',{cancelable:true});win.dispatchEvent(e);assert.equal(e.defaultPrevented,false);clearAsyncModuleRecoveryMarker();}
  const rejection=new Event('unhandledrejection',{cancelable:true});Object.defineProperty(rejection,'reason',{value:new Error('failed to fetch dynamically imported module')});win.dispatchEvent(rejection);assert.equal(reloads,0);assert.equal(map.size,0);
  win.navigator.onLine=true;const e=new Event('vite:preloadError',{cancelable:true});win.dispatchEvent(e);assert(e.defaultPrevented);assert.equal(reloads,1);assert.equal(JSON.parse(map.get(marker)).attempts,1);
  assert.equal(attemptAsyncModuleRecovery(),false);assert.equal(reloads,1);
  clearAsyncModuleRecoveryMarker();assert.equal(map.has(marker),false);assert.equal(attemptAsyncModuleRecovery(),true);assert.equal(reloads,2);
  win.navigator.onLine=false;assert.equal(attemptAsyncModuleRecovery(),false);assert.equal(JSON.parse(map.get(marker)).attempts,1);
  forceAsyncModuleReload();assert.equal(reloads,3);assert.equal(map.has(marker),false);
 }finally{dispose();if(old===undefined)delete globalThis.window;else globalThis.window=old;}
});
