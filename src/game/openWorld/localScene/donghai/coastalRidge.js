// Optional, placement-neutral Three.js r180 scenery. No changes to the host's camera, lighting, fog, UI, saves or colliders.
import {Group,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

function release(root){
  const gs=new Set(),ms=new Set();
  root.traverse(o=>{if(!o.isMesh)return;gs.add(o.geometry);for(const m of (Array.isArray(o.material)?o.material:[o.material]))ms.add(m)});
  gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());root.removeFromParent();
}
// Sources: URL or ArrayBuffer. Only LOW is requested initially. HIGH is lazy, cached, never displayed alongside LOW.
// Update after the host's normal camera movement, and dispose when leaving the zone. Units: metres, Y-up; view toward -Z.
export async function createCoastalRidge(parent,options={}){
  const {low,high,enterDistance=80,exitDistance=105,signal,onError=()=>{}}=options;
  if(!parent?.isObject3D||!low||!high||!(enterDistance>=0&&exitDistance>enterDistance))throw new TypeError('A scene parent, two GLB sources, and ordered distances are required.');
  if(signal?.aborted)throw new DOMException('Cancelled','AbortError');
  const layer=new Group();layer.name='Donghai_Ridge_Study';layer.userData.environmentStudy=true;
  if(options.position) layer.position.fromArray(options.position);
  if(options.yaw) layer.rotation.y=options.yaw;
  layer.scale.setScalar(options.scale??1);
  const loader=new GLTFLoader(), fetchCtl=new AbortController(),cache={},pending={},issues={},a=new Vector3(),b=new Vector3();
  let dead=false,quality='auto',desired='low',visible=null,lastDist=Infinity,fail=null;
  const read=async src=>{
    if (src instanceof ArrayBuffer) return loader.parseAsync(src,'');
    const res=await fetch(src,{signal:fetchCtl.signal});if(!res.ok)throw new Error('Ridge GLB '+res.status);return loader.parseAsync(await res.arrayBuffer(),'');
  };
  const show=()=>{
    if(dead)return;const next=cache[desired]?desired:(cache.low?'low':null);
    if(next===visible)return;visible=next;for(const [k,m] of Object.entries(cache))m.visible=k===visible;
  };
  function acquire(k){
    if(dead||cache[k]||pending[k]||issues[k])return pending[k]||Promise.resolve();
    pending[k]=read(k==='low'?low:high).then(g=>{
      if(dead){release(g.scene);return}cache[k]=g.scene;g.scene.name='Ridge_'+k;
      g.scene.visible=false;layer.add(g.scene);show();
    }).catch(e=>{if(!dead){issues[k]=e;fail=e.message;onError(e,k)}if(k==='low'&&!dead)throw e}).finally(()=>{delete pending[k]});
    return pending[k];
  }
  function pick(){
    desired=quality==='auto'?(desired==='high'?(lastDist>exitDistance?'low':'high'):(lastDist<enterDistance?'high':'low')):quality;
    const p=acquire(desired);show();return p;
  }
  function dispose(){if(dead)return;dead=true;fetchCtl.abort();signal?.removeEventListener('abort',dispose);Object.values(cache).forEach(release);layer.removeFromParent()}
  signal?.addEventListener('abort',dispose,{once:true});
  try{await acquire('low');if(dead)throw new DOMException('Cancelled','AbortError');parent.add(layer);show()}
  catch(e){dispose();throw e}
  return {group:layer,
    update(camera){if(dead)return;layer.getWorldPosition(b);camera.getWorldPosition(a);lastDist=a.distanceTo(b);pick()},
    async setQuality(q){if(!['auto','low','high'].includes(q))throw new RangeError('quality');quality=q;await pick();show()},
    getState(){return {requested:desired,visible,quality,loaded:Object.keys(cache),distance:lastDist,disposed:dead,error:fail}},
    dispose};
}

