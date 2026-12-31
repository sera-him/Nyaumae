// Local-only candidate components. Inject existing THREE and GLTF loader; no remote dependencies or global state.
// Integration must approve actual candidate host, keep original source IDs, and add exact collision envelopes.
export async function attachCampusE2(T, parent, spec, load, opt={}) {
  if(!opt.showcase&&(!opt.allowCandidate||!spec.position))throw Error('Candidate host not approved or absent');
  const gltf=await load(spec.file),root=gltf.scene;
  if(!root.getObjectByName(spec.root))throw Error('Root mismatch '+spec.id);
  if(!opt.showcase){root.position.fromArray(spec.position);root.rotation.y=spec.yaw||0}
  parent.add(root);
  const get=n=>{const a=root.getObjectByName(n);if(!a)throw Error('Missing '+n);return a}
  const V=(...x)=>new T.Vector3(...x);
  const lights=(spec.glow||[]).map(name=>{
    const o=get(name),lamp=new T.PointLight(0xffdfa0,0,2.4,2),m=new Set();
    o.traverse(n=>{if(n.isMesh){const arr=Array.isArray(n.material)?n.material:[n.material];for(const mat of arr)m.add(mat)}});
    const fresh=new Map([...m].map(mat=>[mat,mat.clone()]));o.traverse(n=>{if(n.isMesh)n.material=Array.isArray(n.material)?n.material.map(mat=>fresh.get(mat)):fresh.get(n.material)});
    const material=[...fresh.values()];const bb=new T.Box3().setFromObject(o),p=bb.getCenter(V());o.worldToLocal(p);lamp.position.copy(p);lamp.position.y-=.06;o.add(lamp);
    return {lamp,materials:material,on:false};
  });
  const mixer=gltf.animations.length?new T.AnimationMixer(root):null,clip=gltf.animations[0],action=clip?mixer.clipAction(clip):null;
  if(action){action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;action.play();action.paused=true;action.time=0;mixer.update(0)}
  let state=0,goal=0,poster=-1,dead=false,water=null,elapsed=0,cycle=false,marks=[],arm=null;
  if(spec.type==='water'){water=get('WaterStream');water.visible=false}
  const posterKeys=['art','music','sports','reading','craft'];
  const captions=['美术｜一起观察颜色｜招募信息待定','音乐｜合奏与练习｜招募信息待定','体育｜跑步和球类｜招募信息待定','阅读｜分享一本书｜招募信息待定','手工｜材料和制作｜招募信息待定'];
  if(spec.type==='wipe') {
    arm={upper:get('DutyShoulder'),elbow:get('DutyElbow'),eraser:get('DutyEraser')};
    const brush=new T.MeshBasicMaterial({color:0xdcd7bf,transparent:true,opacity:.78,side:T.DoubleSide});
    const g=new T.PlaneGeometry(.047,.009);
    for(let i=0;i<12;i++){
      const m=new T.Mesh(g,brush);m.name='E2TemporaryChalk'+i;m.position.set(.11+(i%4)*.05,1.22+Math.floor(i/4)*.034,.486);m.rotation.z=(i%2?.09:-.07);root.add(m);marks.push(m);
    }
  }
  function lampAt(i,on,intensity=1){const l=lights[i];if(!l)return false;l.on=!!on;l.lamp.intensity=l.on?2.8*intensity:0;for(const m of l.materials){if(m.emissive)m.emissive.set(0xffd281);m.emissiveIntensity=l.on?1.25*intensity:0}return true}
  function setNight(n){if(spec.type==='light')lampAt(0,n>.05,Math.max(0,Math.min(1,n)))}
  function read(i){if(spec.type!=='posters'||!Number.isInteger(i)||i<0||i>=posterKeys.length)return null;poster=i;return {node:get('Poster_'+posterKeys[i]),text:captions[i]}}
  function seatWorld(){if(!spec.seat)return null;const p=V(...spec.seat);root.localToWorld(p);return p.toArray()}
  function wipePose(x,y,z){
    const a=arm.upper,b=arm.elbow,origin=a.position.clone(),w=V(x,y,z-.047); // glTF local coords; arm bones point -Y by construction
    const target=w.clone().sub(origin),d=Math.min(.529,Math.max(.035,target.length())),u=target.clone().normalize(),v=V(.8,-.65,0);
    v.addScaledVector(u,-u.dot(v)).normalize();const len1=.265,len2=.265;const mid=origin.clone().addScaledVector(u,d/2).addScaledVector(v,Math.sqrt(Math.max(0,len1*len1-d*d/4)));
    const fore=w.clone().sub(mid).normalize();a.quaternion.setFromUnitVectors(V(0,-1,0),mid.clone().sub(origin).normalize());
    const localFore=fore.applyQuaternion(a.quaternion.clone().invert());b.quaternion.setFromUnitVectors(V(0,-1,0),localFore);
    arm.eraser.position.set(x,y,z);arm.eraser.rotation.set(0,0,.05*Math.sin(x*12));
    for(const mark of marks)if(mark.visible&&Math.abs(mark.position.x-x)<.073&&Math.abs(mark.position.y-y)<.037&&Math.abs(mark.position.z-z)<.057)mark.visible=false;
  }
  function act(index){
    if(dead)return null;
    if(spec.type==='posters')return read(Number.isInteger(index)?index:(poster+1)%5);
    if(spec.type==='seat')return {seat:seatWorld()};
    if(spec.type==='light'||spec.type==='lights'){const i=index??0;return !!lights[i]&&lampAt(i,!lights[i].on)}
    if(spec.type==='water'){goal=1-goal;water.visible=!!goal;return true}
    if(spec.type==='hinge'){goal=1-goal;return true}
    if(spec.type==='wipe'){cycle=!cycle;if(cycle){elapsed=0;for(const m of marks)m.visible=true}return true}
    return null;
  }
  function update(dt){
    if(dead)return;
    const step=Math.min(.10,Math.max(0,dt));
    if(spec.type==='water'&&water){elapsed+=step;if(goal){water.scale.y=.89+.10*Math.sin(elapsed*15);water.position.y=-.009+.008*Math.sin(elapsed*12)}state=goal}
    if(action){state+=Math.sign(goal-state)*Math.min(Math.abs(goal-state),1.45*step);action.time=state*clip.duration;mixer.update(0)}
    if(arm){
      if(cycle){
        elapsed+=step;
        if(elapsed<1.1){const k=Math.min(1,elapsed/1.1);wipePose(.168,1.11+k*.12,.448*k+.18*(1-k))}
        else if(elapsed<5.3){const t=elapsed-1.1;wipePose(.192+.109*Math.sin(t*3.15),1.232+.046*(t/4.2),.448)}
        else if(elapsed<7.0){const t=(elapsed-5.3)/1.7;wipePose(.17+.10*Math.sin(t*2*Math.PI),1.008+.24*(1-Math.min(1,t*2)),.448)}
        else if(elapsed<8.1){const k=(elapsed-7)/1.1;wipePose(.168,1.008-k*.34,.448*(1-k)+.09*k)}
        else cycle=false;
      }else wipePose(.166,.633,.10)
    }
  }
  // No gameplay time invented; a host may trigger one action when approved by its own actual schedule and visibility.
  function dispose(){if(dead)return;dead=true;mixer?.stopAllAction();mixer?.uncacheRoot(root);parent.remove(root);const gs=new Set(),ms=new Set(),tex=new Set();root.traverse(o=>{if(o.geometry)gs.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m){ms.add(m);for(const v of Object.values(m))if(v?.isTexture)tex.add(v)}});
    if(opt.ownsResources!==false){for(const x of gs)x.dispose();for(const x of ms)x.dispose();for(const x of tex)x.dispose()}
  }
  root.updateMatrixWorld(true);update(0);
  return {root,get,act,read,seatWorld,setNight,update,dispose,report(){return {state,goal,poster,lights:lights.map(l=>l.lamp.intensity),waterVisible:water?.visible??null,elapsed,cycle,marks:marks.filter(m=>m.visible).length,eraser:arm?.eraser.position.toArray()||null,arm:arm?.upper.quaternion.toArray()||null,elbow:arm?.elbow.quaternion.toArray()||null,moving:action?root.getObjectByName('ReturnLamp_Pivot').quaternion.toArray():null}}};
}
