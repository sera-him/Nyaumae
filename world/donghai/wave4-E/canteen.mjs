// One additive E4 campus campus-canteen candidate. No production module or global loader changes.
// Caller owns the exact campus_v15 checks, scene lifecycle and any author approval.
export async function mountCanteen(T,parent,cfg,load,hitBlock,options={}){
 if(options.allowCandidate!==true||!cfg.candidateOnly||options.baseSHA!==cfg.base.campusGLB||options.targetSHA!==cfg.base.v15TargetSHA256)throw Error('Explicit candidate placement and exact V15 campus target/base required');
 const gltf=await load(cfg.asset),group=new T.Group();group.name='E4CampusCanteenAdditive';group.position.fromArray(cfg.position);group.add(gltf.scene);parent.add(group);
 const root=gltf.scene;if(!root.getObjectByName(cfg.root)){parent.remove(group);throw Error('Missing E4 root')}
 const get=n=>{const o=root.getObjectByName(n.startsWith('W4E_')?n:'W4E_'+n);if(!o)throw Error('Missing '+n);return o};
 const door=get('E4DoorSlide'),num=get('NumberClipPivot'),gauze=get('GauzeCurtainPivot'),cloth=get('CanvasCurtainPivot'),dust=get('DustCoverPivot'),slip=get('SuggestionSlip'),plate=get('ReturnPracticePlate');
 const actor=get('CanteenWorker'),head=get('WorkerHead'),tool=get('ServingScoop'),food=get('ScoopPortion'),tray=get('ServingSampleTray'),served=get('TrayRicePortion');
 const R={upper:get('ServeRShoulder'),elbow:get('ServeRElbow')},L={upper:get('ServeLShoulder'),elbow:get('ServeLElbow')};
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),world=p=>group.localToWorld(V(...p)).toArray(),local=(x,z)=>group.worldToLocal(V(x,cfg.position[1],z)),xz=p=>{const a=world([p[0],0,p[1]]);return [a[0],a[2]]};
 group.updateMatrixWorld(true);
 const staticBlocks=cfg.blocks.map(([x,z,w,d,a=0])=>[...xz([x,z]),w,d,a]);
 const doorRest=door.position.clone(),slipRest=slip.position.clone(),plateStart=plate.position.clone(),plateEnd=V(2.85,.843,-.78),trayStart=tray.position.clone();
 const lamp=new T.PointLight(0xffe2b6,.45,7.5,2);lamp.position.set(0,2.41,0);group.add(lamp);
 let player={x:Infinity,z:Infinity,yaw:0};let dead=false,seated=-1,doorT=0,doorGoal=0,numberT=0,numberGoal=0,gauzeT=0,gauzeGoal=0,clothT=0,clothGoal=0,dustT=0,dustGoal=0,slipT=0,slipGoal=0,plateT=0,plateGoal=0,active=false,serveT=0,stage='idle',loop=false;
 const near=(a,r)=>{if(!Number.isFinite(player.x)||!Number.isFinite(player.z))return false;const p=local(player.x,player.z);return Math.hypot(p.x-a[0],p.z-a[2])<=r};
 const focus=id=>cfg.targets.find(t=>t.id===id);
 const nearSource=(id,def,r=1.6)=>{const f=focus(id);return near(f?.at??def,f?.reach??r)};
 function slideBlock(t){const a=xz([cfg.door.center[0],cfg.door.center[1]+cfg.door.offset*t]);return [...a,cfg.door.depth,cfg.door.width]}
 function blocked(x,z,r=.27){return !dead&&hitBlock(x,z,r,[...staticBlocks,slideBlock(doorT)])}
 function syncPlayer(x,z,yaw=0){if(Number.isFinite(x)&&Number.isFinite(z))player={x,z,yaw}}
 function setNight(n){const x=Math.max(0,Math.min(1,Number(n)||0));lamp.intensity=.45+3.4*x}
 function seatData(i){const s=cfg.seats[i];return s&&{index:i,seat:world(s.seat),stand:xz(s.stand),lookAt:world(s.lookAt)}}
 const ok=(x={})=>({ok:true,...x}),no=reason=>({ok:false,reason});
 function act(key,index=0){
  if(dead)return no('disposed');
  if(key==='stand'){if(seated<0)return no('not seated');const s=seatData(seated);if(blocked(...s.stand))return no('stand obstructed');seated=-1;return ok({stand:s.stand})}
  if(key==='sit'){const s=cfg.seats[index];if(seated>=0||!s||!near(s.seat,1.17))return no('seat unavailable or too far');const p=xz(s.stand);if(blocked(...p))return no('seat access obstructed');seated=index;return ok({seat:seatData(index)})}
  if(seated>=0)return no('stand first');
  if(key==='door'){if(!near(cfg.door.at,cfg.door.reach))return no('door out of reach');doorGoal=1-doorGoal;return ok()}
  if(key==='number'){if(!nearSource('wg2b-1107',[-1.92,1.80,-.70]))return no('out-of-reach number');numberGoal=1-numberGoal;return ok()}
  if(key==='gauze'){if(!nearSource('wg2b-1207',[-3.28,1.58,-.805],1.9))return no('out-of-reach gauze');gauzeGoal=1-gauzeGoal;return ok()}
  if(key==='cloth'){if(!nearSource('wg2b-1608',[-.60,1.58,-.805],1.9))return no('out-of-reach cloth');clothGoal=1-clothGoal;return ok()}
  if(key==='dust'){if(!nearSource('wg2b-1257',[-.95,.88,-1.22],2.2))return no('out-of-reach dust cover');dustGoal=1-dustGoal;return ok()}
  if(key==='suggest'){if(!nearSource('wg2b-0811',[-3.92,1.22,-.02],1.5))return no('suggestion box out of reach');if(slipGoal)return no('anonymous sample already inserted');slipGoal=1;return ok()}
  if(key==='returnPlate'){if(!nearSource('wg2b-1558',[2.2,.79,-.648],1.7))return no('out-of-reach counter');plateGoal=1-plateGoal;return ok()}
  if(key==='serve'){if(!nearSource('wg2b-0012',[-2.7,1.5,-.7],2.0)&&!nearSource('wg2b-0378',[-2.75,1.3,-1.37],2.0))return no('serving view out of reach');if(active){active=false;serveT=0;cycle(0);return ok({active:false})}active=true;serveT=0;cycle(0);return ok({active:true})}
  return no('unknown candidate action')
 }
 // Two real joint chains, each 0.335m. Tool grip is the actual reachable wrist target.
 function ik(chain,target,sign=1){
  const org=chain.upper.position.clone(),u=target.clone().sub(org);const d=Math.max(.025,Math.min(.668,u.length()));u.normalize();const clamped=org.clone().addScaledVector(u,d);
  const side=V(sign*.85,-.42,0);side.addScaledVector(u,-u.dot(side)).normalize();
  const e=org.clone().addScaledVector(u,d/2).addScaledVector(side,Math.sqrt(Math.max(0,.335*.335-d*d*.25)));
  chain.upper.quaternion.setFromUnitVectors(V(0,-1,0),e.clone().sub(org).normalize());
  const v=clamped.clone().sub(e).normalize().applyQuaternion(chain.upper.quaternion.clone().invert());chain.elbow.quaternion.setFromUnitVectors(V(0,-1,0),v);
  return clamped;
 }
 const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
 const lerp=(a,b,t)=>V(...a).lerp(V(...b),ease(t));
 function cycle(t){
  let hand=V(.19,.83,.14),left=V(-.18,.81,.18),pitch=0,slide=0,showFood=false,showTray=false,headPitch=0;
  if(t<.8){stage=t>0?'approach':'idle';hand=lerp([.19,.83,.14],[.03,.91,.061],t/.8)}
  else if(t<1.55){stage='scoop';const k=(t-.8)/.75;hand=V(.03+.022*Math.sin(k*Math.PI),.91+.015*Math.sin(k*Math.PI),.061+.016*Math.sin(k*2*Math.PI));showFood=t>1.07}
  else if(t<2.55){stage='lift-and-transfer';hand=lerp([.03,.91,.061],[.253,.89,.236],(t-1.55));hand.y+=.10*Math.sin(Math.PI*ease(t-1.55));showFood=true}
  else if(t<3.25){stage='release-portion';hand=V(.253,.89,.236);pitch=.50*Math.sin(Math.PI*ease((t-2.55)/.70));showFood=t<2.94;showTray=t>=2.94}
  else if(t<4.10){stage='check-tray';hand=lerp([.253,.89,.236],[.19,.84,.14],(t-3.25)/.85);left=lerp([-.18,.81,.18],[.16,.85,.33],(t-3.25)/.85);headPitch=.16*Math.sin(Math.PI*ease((t-3.25)/.85));showTray=true}
  else if(t<5.15){stage='slide-to-window';slide=.17*ease((t-4.10)/1.05);left=V(.16,.85,.33+slide);showTray=true}
  else if(t<6.30){stage='window-presentation';slide=.17;left=V(.16,.85,.50);showTray=true}
  else if(t<7.45){stage='retract-tray';slide=.17*(1-ease((t-6.30)/1.15));left=V(.16,.85,.33+slide);showTray=t<7.28}
  else{stage='reset';left=lerp([.16,.85,.33],[-.18,.81,.18],(t-7.45)/.40)}
  tool.position.copy(ik(R,hand,1));tool.rotation.set(pitch,0,0);
  ik(L,left,-1);food.visible=showFood;food.scale.setScalar(showFood?1:.001);served.visible=showTray;served.scale.setScalar(showTray?1:.001);tray.position.copy(trayStart);tray.position.z+=slide;head.rotation.x=headPitch;
 }
 function update(dt){
  if(dead)return;const d=Math.max(0,Math.min(.10,Number(dt)||0)),blend=(t,g,s=6.8)=>Math.abs(t-g)<.002?g:t+(g-t)*(1-Math.exp(-s*d));let n=blend(doorT,doorGoal);
  const k=Math.max(1,Math.ceil(Math.abs(n-doorT)*Math.abs(cfg.door.offset)/.024));let safe=true;
  if(Number.isFinite(player.x))for(let i=1;i<=k;i++)if(hitBlock(player.x,player.z,.28,[slideBlock(doorT+(n-doorT)*i/k)])){safe=false;break}
  if(safe){doorT=n;door.position.copy(doorRest);door.position.z+=cfg.door.offset*doorT}
  numberT=blend(numberT,numberGoal,7);num.rotation.y=numberT*Math.PI;
  gauzeT=blend(gauzeT,gauzeGoal,6);gauze.scale.x=1-gauzeT*.73;
  clothT=blend(clothT,clothGoal,6);cloth.scale.x=1-clothT*.77;
  dustT=blend(dustT,dustGoal,6.2);dust.rotation.x=-1.14*dustT;
  slipT=blend(slipT,slipGoal,4.9);slip.position.copy(slipRest);slip.position.y-=.25*slipT;slip.visible=slipT<.92;
  plateT=blend(plateT,plateGoal,5.3);plate.position.lerpVectors(plateStart,plateEnd,plateT);plate.position.y+=.16*Math.sin(Math.PI*plateT);
  if(active){serveT+=d;if(serveT>=7.85){if(loop)serveT=0;else{active=false;serveT=0}}cycle(serveT)}
 }
 function axeDist(){
  const w=V(0,-.335,0).applyMatrix4(R.elbow.matrixWorld),l=V(0,-.335,0).applyMatrix4(L.elbow.matrixWorld),g=tool.getWorldPosition(V());
  return {toolGrip:w.distanceTo(g),leftWrist:l.toArray(),panPortion:food.getWorldPosition(V()).toArray(),trayPortion:served.getWorldPosition(V()).toArray(),tool:g.toArray()};
 }
 function report(){group.updateMatrixWorld(true);return {alive:!dead,doorT,doorGoal,seated,numberT,gauzeT,clothT,dustT,slipT,slipVisible:slip.visible,plateT,platePosition:plate.position.toArray(),active,stage,serveT,foodVisible:food.visible,servedVisible:served.visible,trayPosition:tray.position.toArray(),head:head.rotation.x,light:lamp.intensity,joints:axeDist()}}
 function dispose(){if(dead)return;dead=true;active=false;parent.remove(group);if(options.ownsResources!==false){const G=new Set(),M=new Set(),X=new Set();root.traverse(o=>{if(o.geometry)G.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])if(m){M.add(m);for(const v of Object.values(m))if(v?.isTexture)X.add(v)}});for(const a of G)a.dispose();for(const a of M)a.dispose();for(const a of X)a.dispose()}seated=-1}
 cycle(0);group.updateMatrixWorld(true);
 return {root,group,get,world,xz,staticBlocks,blocked,doorBlock:()=>slideBlock(doorT),syncPlayer,act,update,setNight,report,seatData,dispose,startLoop(enabled){loop=!!enabled;if(loop&&!active){active=true;serveT=0}}}
}
