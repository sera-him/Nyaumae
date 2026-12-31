// Optional lazy chunk. No automatic installation, canon mutation, network lookup or global listeners.
// Supply the host's existing three and a loader whose GLB resources it owns. Mount only in an authorized candidate scene.
export async function attachCampusCandidate(THREE, root, spec, fetchGLB, opt={}) {
  if(!spec.position && !opt.showcase)throw Error('Missing authorized office placement');
  if(!opt.showcase && opt.allowCandidate!==true)throw Error('Candidate region opt-in required');
  const gltf=await fetchGLB(spec.file), object=gltf.scene, clip=gltf.animations[0]||null;
  const anchor=object.getObjectByName(spec.root);if(!anchor)throw Error('Candidate geometry mismatch');
  if(!opt.showcase){object.position.fromArray(spec.position);object.rotation.y=spec.yaw||0;}
  root.add(object);const mixer=clip?new THREE.AnimationMixer(object):null;
  const action=mixer?.clipAction(clip);if(action){action.setLoop(THREE.LoopOnce,1);action.clampWhenFinished=true;action.play();action.paused=true;action.time=0;mixer.update(0);}
  let t=0,goal=0,removed=false;
  function update(dt){if(removed||!action)return;const step=Math.min(Math.max(dt,0),.1)*1.3; t+=Math.sign(goal-t)*Math.min(Math.abs(goal-t),step);action.time=t*clip.duration;mixer.update(0);}
  function act(){if(!action||removed)return false;goal=1-goal;return true;}
  function dispose(){if(removed)return;removed=true;mixer?.stopAllAction();mixer?.uncacheRoot(object);root.remove(object);if(opt.ownsResources){const g=new Set(),m=new Set();object.traverse(o=>{if(o.geometry)g.add(o.geometry);for(const a of (Array.isArray(o.material)?o.material:[o.material]))if(a)m.add(a)});for(const a of g)a.dispose();for(const a of m)a.dispose();}}
  return {object,anchor,act,update,dispose,get state(){return t},get label(){return goal?spec.back:spec.action}};
}
