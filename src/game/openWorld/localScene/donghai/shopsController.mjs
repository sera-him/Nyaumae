import * as T from 'three';
/** Independent physical annex; caller owns asset disposal, travel and target payload.
 * No original-market replacement, no payment, no inventory. */
export const spawn=[0,5.12,0],bounds={x:7.48,zMin:-6.08,zMax:5.67},bodyRadius=.27;
export const blocks=[
 [-5.78,-1.76,.18,9.1],[5.78,-1.76,.18,9.1],[0,-6.30,11.72,.18],
 [-3.41,2.85,4.62,.22],[3.41,2.85,4.62,.22],
 [-4.86,-.04,.56,2.44],[-.92,-.82,.70,2.44],[4.83,-.25,.82,2.11],
 [.60,1.18,.40,.31],[-4.86,-3.52,.56,2.46],[-3.57,-5.48,2.08,.67],
 [-1.33,-5.29,1.75,.84],[.50,-5.31,1.51,.80],[3.47,-5.10,2.89,1.04],
 [3.57,1.84,1.87,.70],[-2.73,1.82,.67,.47],[-4.55,3.14,1.64,.46],[4.46,3.64,1.36,.74],[5.42,3.57,.32,.32],[5.39,4.00,.4,.32]
];
export function hitsBlock(x,z,r=bodyRadius){
 if(Math.abs(x)>bounds.x-r||z<bounds.zMin+r||z>bounds.zMax-r)return true;
 if(z<2.7&&Math.abs(x)>5.64-r)return true;
 return blocks.some(([a,b,w,d])=>Math.hypot(Math.max(0,Math.abs(x-a)-w/2),Math.max(0,Math.abs(z-b)-d/2))<r);
}
const ID=n=>'wg2a-'+String(n).padStart(4,'0');
export function mountAnnex(root){
 const names=new Map(),mats=new Set();
 root.traverse(o=>{names.set(o.name,o);if(o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material]){mats.add(m);if(m.map)m.map.anisotropy=4;}});
 const node=n=>{const a=names.get(n);if(!a)throw Error('missing physical C4 pivot '+n);return a;};
 const L=node('W4C_A_DoorLeft'),R=node('W4C_A_DoorRight'),fl=node('W4C_A_FridgeLeft'),fr=node('W4C_A_FridgeRight'),chest=node('W4C_A_ChestLid'),steam=node('W4C_A_OdenSteam'),fog=node('W4C_A_FridgeFog'),chestFog=node('W4C_A_ChestFog'),scanner=node('W4C_A_ScannerLight'),receipt=node('W4C_A_Receipt');
 const bases=new Map();for(const p of [L,R,fl,fr,chest,steam,fog,chestFog,scanner,receipt])bases.set(p,p.position.clone());
 const picks=new Map([[ID(17),{o:node('W4C_A_FoodPick'),shift:[.35,.13,.024],angle:.10}], [ID(27),{o:node('W4C_A_BreadPick'),shift:[.37,.15,-.04],angle:.09}], [ID(126),{o:node('W4C_A_BasketLift'),shift:[.04,.29,-.21],angle:-.10}]]);
 for(const p of picks.values()){p.base=p.o.position.clone();p.turn=p.o.rotation.clone();p.held=false;p.t=0;}
 let door=0,detected=false,cold=false,freezer=false,coldT=0,freezerT=0,coldPuff=0,chestPuff=0,scan=0,paperT=0,clock=0,audio=null,disposed=false,marketOpen=true,muted=true,lastX=0,lastZ=5.12;
 const lamp=new T.PointLight(0xfff0d0,9.6,11,2);lamp.position.set(0,2.68,-1.7);root.add(lamp);
 const back=new T.PointLight(0xffe8b8,6.6,6.2,2);back.position.set(3.0,2.62,-4.5);root.add(back);
 const front=new T.PointLight(0xffefc7,3.4,5.1,2);front.position.set(0,2.61,1.88);root.add(front);
 receipt.scale.z=.035;scanner.visible=fog.visible=chestFog.visible=false;glassPolicy();
 function glassPolicy(){for(const m of mats)if(m.name==='W4C_A_glass'||m.name==='W4C_A_vapor'){m.depthWrite=false;m.transparent=true;}}
 function beep(){
  if(muted||typeof globalThis.AudioContext!=='function')return;
  try{audio??=new AudioContext();if(audio.state==='suspended'){void audio.resume().catch(()=>{});if(audio.state!=='running')return;}
   const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;o.type='sine';o.frequency.setValueAtTime(665,t);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.025,t+.018);g.gain.exponentialRampToValueAtTime(.0001,t+.145);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.15);
  }catch{}
 }
 function update(f){
  if(disposed)return;clock=f.time??clock+(f.dt??1/60);const dt=Math.min(.15,Math.max(0,f.dt??1/60)),smooth=1-Math.exp(-dt*8);
  lastX=f.x;lastZ=f.z;muted=f.muted!==false;marketOpen=f.hour>=6.5&&f.hour<=22.5;
  const near=Math.abs(f.x)<1.65&&Math.abs(f.z-2.88)<1.78&&(marketOpen||f.z<2.88);
  if(near&&!detected)beep();detected=near;door+=(Number(near)-door)*smooth;
  L.position.copy(bases.get(L));R.position.copy(bases.get(R));L.position.x-=door*.94;R.position.x+=door*.94;
  coldT+=(Number(cold)-coldT)*smooth;fl.rotation.y=-coldT*1.21;fr.rotation.y=coldT*1.21;
  freezerT+=(Number(freezer)-freezerT)*smooth;chest.position.copy(bases.get(chest));chest.position.x+=freezerT*.59;
  coldPuff=Math.max(0,coldPuff-dt);chestPuff=Math.max(0,chestPuff-dt);
  fog.visible=cold&&coldPuff>.04;fog.position.copy(bases.get(fog));fog.position.x-=.14*(1-coldPuff/2.4);fog.rotation.y=.26+clock*.12;fog.scale.set(1+.18*Math.sin(clock*1.2),.67+.22*Math.sin(clock*2),1.0);
  chestFog.visible=freezer&&chestPuff>.04;chestFog.position.copy(bases.get(chestFog));chestFog.rotation.y=.4+clock*.15;chestFog.scale.set(1.0,.62+.31*Math.sin(clock*2.1),.8);
  steam.visible=marketOpen;steam.position.copy(bases.get(steam));steam.position.y+=.026*Math.sin(clock*2.4);steam.rotation.y=.35+clock*.27;steam.scale.set(.86+.12*Math.sin(clock*1.6),.78+.16*Math.sin(clock*3.3),1.);
  scan=Math.max(0,scan-dt);scanner.visible=scan>.02;paperT+=(Number(scan>.08)-paperT)*(scan>.08?smooth:smooth*.32);receipt.scale.z=.035+.965*paperT;
  for(const p of picks.values()){p.t+=(Number(p.held)-p.t)*smooth;p.o.position.copy(p.base).addScaledVector(new T.Vector3(...p.shift),p.t);p.o.rotation.copy(p.turn);p.o.rotation.z+=p.angle*p.t;}
  lamp.intensity=marketOpen?(f.low?7.4:9.6):1.3;back.intensity=marketOpen?(f.low?3.5:6.5):.65;front.intensity=(f.night??0)*3.4+1.7;
 }
 function act(id){
  if(id===ID(16))return detected?'感应门已打开，请通行。':'靠近感应范围，门扇会自动滑开。';
  if(picks.has(id)){const p=picks.get(id);p.held=!p.held;return p.held?'只提起看看，物品仍属于小店。':'已放回原处，不进入库存。';}
  if(id===ID(19)){scan=3.4;beep();return '候选演示：扫描枪亮起，打印小票。没有付款或库存变化。';}
  if(id===ID(20)){if(!fridgeSweepClear(lastX,lastZ))return '请退到冷柜前安全位置，再操作玻璃门。';cold=!cold;if(cold)coldPuff=2.4;return cold?'双玻璃门打开，短暂凉气溢出。':'冷柜门已关闭。';}
  if(id===ID(77)){freezer=!freezer;if(freezer)chestPuff=2.4;return freezer?'冰柜玻璃滑盖打开，冷饮不可占有。':'冰柜玻璃盖已合上。';}
  if(id===ID(26))return '候选海报：第二件半价，今日特惠；不是正式售价。';
  if(id===ID(29))return '候选营业时间6:30–22:30；招夜班店员，到店详谈。';
 }
 function label(id){if(picks.has(id))return picks.get(id).held?'放回原处':'提起看看';if(id===ID(20))return cold?'关闭冷柜门':'打开冷柜门';if(id===ID(77))return freezer?'合上冰柜盖':'打开冰柜盖';}
 // Physical collision for both door leaves and two swinging fridge panels.
 function segmentDistance(px,pz,ax,az,bx,bz){const dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((px-ax)*dx+(pz-az)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(px-ax-t*dx,pz-az-t*dz);}
 function fridgeSweepClear(x,z){for(const p of [fl,fr]){
  const side=p===fl?-1:1,dir=-side;
  for(let j=0;j<=20;j++){const angle=side*1.21*j/20,ax=p.position.x,az=p.position.z,bx=ax+Math.sin(angle)*dir*.955,bz=az+Math.cos(angle)*dir*.955;if(segmentDistance(x,z,ax,az,bx,bz)<bodyRadius+.060)return false;}
 }return true;}
 function blocked(x,z,r=bodyRadius){
  for(const p of [L,R])if(Math.hypot(Math.max(0,Math.abs(x-p.position.x)-.465),Math.max(0,Math.abs(z-p.position.z)-.073))<r)return true;
  for(const p of [fl,fr]){const side=p===fl?-1:1,sign=-side;const angle=p.rotation.y;const ax=p.position.x,az=p.position.z,bx=ax+Math.sin(angle)*sign*.955,bz=az+Math.cos(angle)*sign*.955;if(segmentDistance(x,z,ax,az,bx,bz)<r+.041)return true;}
  return false;
 }
 return {update,act,label,blocked,syncPlayer(x,z){lastX=x;lastZ=z;},floor(x,z){if(z>=3.02)return .092;if(z<=2.65)return .175;return .175-(z-2.65)/.37*.083;},sheltered(x,z){return Math.abs(x)<5.73&&z<3.58&&z>-6.25;},
  diagnostics(){return {door,coldT,freezerT,marketOpen,scan,held:[...picks].filter(([,p])=>p.held).map(([id])=>id),lightCount:3};},
  dispose(){disposed=true;lamp.removeFromParent();back.removeFromParent();front.removeFromParent();lamp.dispose();back.dispose();front.dispose();try{audio?.close();}catch{}}
 };
}
