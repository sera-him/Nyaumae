// Adapted from delivered E3 host and E2 lights/hinge: all three original models are preloaded from one exact assembled GLB.
// Native releaseTree owns resources; this controller only stops behavior, never detaches the loaded model.
function bindReadingE2(T,root,glow,clip){
 const get=n=>{const o=root.getObjectByName(n);if(!o)throw Error('Missing reading prop '+n);return o};
 const lights=glow.map(name=>{
  const o=get(name),lamp=new T.PointLight(0xffdfa0,0,2.4,2),m=new Set();
  o.traverse(n=>{if(n.isMesh)for(const mat of Array.isArray(n.material)?n.material:[n.material])m.add(mat)});
  const fresh=new Map([...m].map(mat=>[mat,mat.clone()]));
  o.traverse(n=>{if(n.isMesh)n.material=Array.isArray(n.material)?n.material.map(mat=>fresh.get(mat)):fresh.get(n.material)});
  const center=new T.Box3().setFromObject(o).getCenter(new T.Vector3());o.worldToLocal(center);lamp.position.copy(center);lamp.position.y-=.06;o.add(lamp);
  return {lamp,materials:[...fresh.values()],on:false};
 });
 const mixer=clip?new T.AnimationMixer(root):null,action=mixer?.clipAction(clip);
 if(action){action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;action.play();action.paused=true;action.time=0;mixer.update(0)}
 let state=0,goal=0;
 return {root,get,act(index){if(clip){goal=1-goal;return true}const l=lights[index];if(!l)return false;l.on=!l.on;l.lamp.intensity=l.on?2.8:0;for(const m of l.materials){m.emissive?.set(0xffd281);m.emissiveIntensity=l.on?1.25:0;}return true;},
 update(dt){if(action){const step=Math.min(.10,Math.max(0,dt));state+=Math.sign(goal-state)*Math.min(Math.abs(goal-state),1.45*step);action.time=state*clip.duration;mixer.update(0);}},
 report(){return {lights:lights.map(l=>l.on),moving:clip?get('ReturnLamp_Pivot').quaternion.toArray():null};},
 dispose(){mixer?.stopAllAction();mixer?.uncacheRoot(root);}
 };
}
export function mountReadingCorner(T,parent,cfg,hitBlock){
 const group=parent.getObjectByName('DistrictExtra:extras/campus-reading/E3-0059-assembled.glb');
 if(!group||group.animations.length!==1)throw Error('Missing exact assembled campus reading candidate');
 const root=group.getObjectByName('E3HostSource'),tableRoot=group.getObjectByName('E3TableSource'),returnRoot=group.getObjectByName('E3ReturnLampSource');
 if(!root||!tableRoot||!returnRoot)throw Error('Missing source roots in exact E3 assembly');
 let table=bindReadingE2(T,tableRoot,Array.from({length:6},(_,i)=>'SeatLamp'+(i+1)+'_Glow'),null);
 let returnDesk=bindReadingE2(T,returnRoot,[],group.animations[0]),dead=false;
 const get=n=>{const o=root.getObjectByName(n);if(!o)throw Error('Missing host node '+n);return o};
 const hinge=get('LibraryDoorHinge'),page=get('StudyPagePivot'),book=get('PracticeLoanBook'),home=book.position.clone(),bookRot=book.quaternion.clone();
 // Reuse E2's real lamp hinge; the light cone follows that moving head.
 const returnHead=returnDesk.get('ReturnLamp_Pivot'),returnBeam=new T.SpotLight(0xffdfa7,.30,2.0,.42,.48,2);
 returnBeam.name='E3ReturnDeskLight';returnBeam.position.set(0,-.068,0);returnBeam.target.position.set(0,-.88,0);returnHead.add(returnBeam,returnBeam.target);
 const ceiling=new T.PointLight(0xffdfb3,.45,5.5,1.8);ceiling.position.set(0,2.41,0);group.add(ceiling);
 const w3=p=>group.localToWorld(new T.Vector3(...p)).toArray(),xz=p=>{const q=w3([p[0],0,p[1]]);return [q[0],q[2]]};
 const local=(x,z)=>group.worldToLocal(new T.Vector3(x,cfg.position[1],z));const staticBlocks=cfg.blocks.map(([x,z,w,d,a=0])=>{const c=xz([x,z]);return [c[0],c[1],w,d,a]});
 const swing=a=>{const [cx,cz]=cfg.door.hinge,w=cfg.door.width;const c=xz([cx+cfg.door.direction*Math.cos(a)*w/2,cz-cfg.door.direction*Math.sin(a)*w/2]);return [c[0],c[1],w,cfg.door.depth,a]};
 let doorGoal=0,doorAngle=0,pageGoal=0,pageAngle=0,seated=-1,bookState='shelf',returnT=0,returnedStart=null,position={x:Infinity,z:Infinity,yaw:0},detached=0;
 let night=0;
 function live(){return !dead}
 function near(p,r){if(!Number.isFinite(position.x)||!Number.isFinite(position.z))return false;const q=local(position.x,position.z);return Math.hypot(q.x-p[0],q.z-p[2])<r}
 function syncPlayer(x,z,yaw=0){if(!Number.isFinite(x)||!Number.isFinite(z))return;position={x,z,yaw:Number.isFinite(yaw)?yaw:0};const p=local(x,z);const inside=p.x>-2.7&&p.x<2.7&&p.z>-2.45&&p.z<2.36;
   if(bookState==='carried'&&!inside&&p.z>2.45){bookState='shelf';book.position.copy(home);book.quaternion.copy(bookRot);}
 }
 function blocked(x,z,r=.27){if(dead)return false;return hitBlock(x,z,r,[...staticBlocks,swing(doorAngle)])}
 const worldFocus=(k)=>{const t=cfg.hostTargets[k];return t&&{...t,at:w3(t.at),stand:xz(t.stand),eye:t.eye?w3(t.eye):undefined}};
 function seatData(i){const a=cfg.seats[i];if(!a)return null;return {seat:w3(a.seat),stand:xz(a.stand),lookAt:w3(a.lookAt),lamp:i,index:i}}
 const good=(extra={})=>({ok:true,...extra}),bad=reason=>({ok:false,reason});
 function act(key,index){
   if(dead)return bad('disposed');
   if(key==='door'){
     if(seated>=0||!near(cfg.door.actionAt,cfg.door.reach))return bad('out-of-reach');
     doorGoal=doorGoal?0:cfg.door.opening;return good()
   }
   if(key==='sit'){
     if(seated>=0)return bad('already seated');
     const seat=cfg.seats[index];if(!seat||!near(seat.seat,1.16))return bad('out-of-reach seat');
     const p=xz(seat.stand);if(blocked(p[0],p[1]))return bad('seat exit blocked');
     seated=index;return good({seat:seatData(index)})
   }
   if(key==='stand'){
     if(seated<0)return bad('not seated');const p=seatData(seated);
     if(blocked(...p.stand))return bad('stand blocked');seated=-1;return good({stand:p.stand})
   }
   if(key==='lamp'){
     if(!Number.isInteger(index)||index<0||index>=6)return bad('unknown lamp');
     const name='SeatLamp'+(index+1)+'_Pivot',o=table.root.getObjectByName(name);if(!o)return bad('missing lamp');
     const q=group.worldToLocal(o.getWorldPosition(new T.Vector3())).toArray();
     if(seated!==index&&!near(q,1.24))return bad('out-of-reach lamp');
     return good({changed:table.act(index)})
   }
   if(key==='folio'){
     if(seated!==2&&!near(cfg.hostTargets.table.at,1.50))return bad('out-of-reach folio');
     pageGoal=pageGoal?0:Math.PI*.925;return good()
   }
   if(key==='returnLamp'){
     if(seated>=0||!near(cfg.hostTargets.returns.at,cfg.hostTargets.returns.reach))return bad('out-of-reach desk');
     return good({changed:returnDesk.act()})
   }
   if(key==='take'){
     if(seated>=0||bookState!=='shelf'||!near(cfg.hostTargets.loan.at,cfg.hostTargets.loan.reach))return bad('out-of-reach loan or unavailable');
     bookState='carried';return good()
   }
   if(key==='return'){
     if(seated>=0||bookState!=='carried'||!near(cfg.hostTargets.basket.at,cfg.hostTargets.basket.reach))return bad('out-of-reach basket or not carrying');
     bookState='returning';returnT=0;returnedStart=book.position.clone();return good()
   }
   if(key==='resetBook'){
     if(bookState!=='basket'||!near(cfg.hostTargets.basket.at,cfg.hostTargets.basket.reach))return bad('practice reset unavailable');
     book.position.copy(home);book.quaternion.copy(bookRot);bookState='shelf';return good()
   }
   return bad('unknown action')
 }
 function setNight(n){night=Math.max(0,Math.min(1,Number(n)||0));ceiling.intensity=.45+night*3.1;returnBeam.intensity=.30+night*4.8}
 function update(dt){
   if(dead)return;dt=Math.max(0,Math.min(.10,Number(dt)||0));
   let next=doorAngle+(doorGoal-doorAngle)*(1-Math.exp(-7*dt));
   if(Math.abs(next-doorGoal)<.002)next=doorGoal;
   // No closing/swinging leaf through the player's collision capsule.
   const steps=Math.max(1,Math.ceil(Math.abs(next-doorAngle)/.025));let clear=true;if(Number.isFinite(position.x)){for(let i=1;i<=steps;i++){const a=doorAngle+(next-doorAngle)*i/steps;if(hitBlock(position.x,position.z,.28,[swing(a)])){clear=false;break}}}if(clear){doorAngle=next;hinge.rotation.y=next}
   pageAngle+=(pageGoal-pageAngle)*(1-Math.exp(-7.4*dt));if(Math.abs(pageAngle-pageGoal)<.002)pageAngle=pageGoal;page.rotation.z=pageAngle;
   table.update(dt);returnDesk.update(dt);
   if(bookState==='carried'&&Number.isFinite(position.x)){
     const p=local(position.x,position.z),y=position.yaw;book.position.set(p.x+.19*Math.cos(y)-.38*Math.sin(y),1.03,p.z-.19*Math.sin(y)-.38*Math.cos(y));book.rotation.set(-.23,y,.08)
   }
   if(bookState==='returning'){
     returnT=Math.min(1,returnT+dt*2.2);const k=returnT*returnT*(3-2*returnT);
     book.position.lerpVectors(returnedStart,new T.Vector3(2.13,.082,-1.66),k);book.position.y+=.23*Math.sin(Math.PI*k);
     if(returnT>=1){bookState='basket';book.position.set(2.13,.082,-1.66);book.rotation.set(0,.08,0)}
   }
 }
 function dispose(){if(dead)return;dead=true;table.dispose();returnDesk.dispose();seated=-1;bookState='shelf';detached++;}
 group.updateMatrixWorld(true);
 return {group,root,table,returnDesk,get,blocked,act,syncPlayer,update,setNight,dispose,seatData,worldFocus,
   doorBlock:()=>swing(doorAngle),staticBlocks,
   report:()=>({doorAngle,doorGoal,pageAngle,pageGoal,seated,lights:table.report().lights,returnLamp: returnDesk.report().moving,returnLight:returnBeam.intensity,returnDirection:returnBeam.target.getWorldPosition(new T.Vector3()).sub(returnBeam.getWorldPosition(new T.Vector3())).normalize().toArray(),bookState,bookAt:book.position.toArray(),night,ceiling:ceiling.intensity,detached,alive:live()})}
}
