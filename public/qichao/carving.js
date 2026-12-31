// Woodturning profiles and hand-built finials, measured in squares.
import * as T from './three.js'
import {pigment} from './bindery.js'
import {chessPieces,coordName} from './chess-logic.js'
const tau=Math.PI*2,brass=0xda9e44,coal=0x1b1717,oak=0x603329
const lathe=(...p)=>new T.LatheGeometry(p.map(([x,y])=>new T.Vector2(x,y)),24)
const forms={
 box:new T.BoxGeometry(),cyl:new T.CylinderGeometry(1,1,1,28),cone:new T.ConeGeometry(1,1,24),orb:new T.SphereGeometry(1,16,10),
 ring:new T.TorusGeometry(1,.082,6,26).rotateX(Math.PI/2),
 foot:lathe([0,0],[.34,0],[.361,.048],[.351,.078],[.318,.112],[.32,.143],[.258,.175],[.215,.178],[.164,.247],[.136,.36],[.136,.398],[.2,.42],[.208,.465],[.173,.49],[0,.49])
}
const solid=new T.MeshStandardMaterial({roughness:.46,metalness:.08})
const luminous=new T.MeshBasicMaterial()
const token=new T.Object3D()
function batch(parent){
 const calls=new Map()
 function stamp(geo,c,x,y,z,w,h=w,d=w,rx=0,ry=0,rz=0,unlit=false){
  const k=geo+(unlit?'*':'')
  if(!calls.has(k))calls.set(k,{geo,unlit,all:[]})
  token.position.set(x,y,z);token.rotation.set(rx,ry,rz);token.scale.set(w,h,d);token.updateMatrix()
  calls.get(k).all.push([token.matrix.clone(),new T.Color(c)])
 }
 function end(){
  for(const {geo,unlit,all} of calls.values()){
   const mesh=new T.InstancedMesh(forms[geo],unlit?luminous:solid,all.length)
   all.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
   parent.add(mesh)
  }
 }
 return {stamp,end}
}
export function discard(g){
 g.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.userData.print){o.geometry.dispose();o.material.map.dispose();o.material.dispose()}})
 g.clear()
}
export function sculpt(stamp,x,z,v,highlight=false){
 if(typeof v==='string'){
  stamp('cone',({CY:0xffca3e,CO:0xff6e33,CB:0x2f95cc,CP:0xd67bd7,CK:0x393546,CM:0xa4d166})[v]||0x9b40ac,x,.12,z,.28,.24,.28)
  return
 }
 const {type:k,owner}=v,white=owner==='white',iv=white?0xffecd1:0x164147
 const band=highlight?0x23ffc7:white?0xac522f:0xffbd59
 const scale=k==='P'?.64:['K','Q','G'].includes(k)?1.19:.94
 const dir=white?1:-1
 function part(shape,color,a,y,b,w,h=w,d=w,rx=0,ry=0,rz=0){
  stamp(shape,color,x+a*dir,y*scale,z+b*dir,w,h*scale,d,rx,ry+(white?0:Math.PI),rz)
 }
 const ball=(a,y,b,r,h=r,d=r,c=iv)=>part('orb',c,a,y,b,r,h,d)
 const spire=(a,y,b,r,h,c=iv,t=0)=>part('cone',c,a,y,b,r,h,r,0,0,t)
 const disc=(y,r,h,c=band)=>part('cyl',c,0,y,0,r,h,r)
 const bar=(a,y,b,w,h,d,c=iv,t=0)=>part('box',c,a,y,b,w,h,d,0,0,t)
 part('foot',iv,0,.012,0,1);disc(.127,.331,.035);disc(.454,.212,.029)
 switch(k){
  case 'K':
   disc(.59,.174,.19,iv);disc(.684,.205,.052);bar(0,.831,0,.088,.32,.102);bar(0,.862,0,.264,.084,.098);ball(0,.984,0,.049,.047,.046,band);break
  case 'Q':
   ball(0,.605,0,.199,.164);disc(.676,.225,.053)
   for(let i=0;i<6;i++){const a=i*tau/6,x=.177*Math.cos(a),z=.177*Math.sin(a);spire(x,.773,z,.089,.23);ball(x,.89,z,.044,.044,.044,band)}
   ball(0,.784,0,.083);break
  case 'R':
   disc(.603,.243,.24,iv);disc(.719,.29,.09,iv)
   for(let i=0;i<6;i++){const a=i*tau/6;part('box',iv,.21*Math.cos(a),.802,.21*Math.sin(a),.132,.132,.146,0,-a)}
   disc(.768,.12,.02,band);break
  case 'B':
   ball(0,.654,0,.2,.232);spire(0,.82,0,.161,.23);ball(0,.957,0,.059,.059,.059,band);bar(0,.741,.171,.037,.227,.032,band,-.44);break
  case 'G':case 'Y':case 'T':
   if(k==='Y')for(let i=-3;i<=3;i++)spire(i*.071,.614,.012,.096,.36,band,-i*.267)
   ball(0,.69,0,.241,.214,.201)
   for(let a of [-1,1]){spire(a*.142,.863,.017,.118,.257,iv,-a*.22);ball(a*.089,.714,-.18,.039,.031,.028,band)}
   if(k==='G')disc(.961,.21,.04,band)
   break
  case 'RB':case 'M':case 'E':
   ball(0,.669,0,.21,.202,.197)
   for(let a of [-1,1]){ball(a*(k==='RB'?.105:.195),k==='RB'?.884:.747,.025,k==='RB'?.074:.144,k==='RB'?.236:.143,.08);ball(a*.096,.711,-.165,.037,.036,.03,band)}
   if(k==='E')ball(0,.572,-.192,.066,.217,.069);else ball(0,.63,-.184,.116,.078,.121)
   break
  case 'J':case 'N':
   ball(0,.685,.043,.171,.277,.173);ball(0,.831,-.101,.148,.14,.255)
   for(let a of [-1,1]){spire(a*.079,.96,.012,.054,.193);ball(a*.13,.848,-.152,.033,.035,.032,band)}
   if(k==='J')spire(0,.984,-.183,.066,.273,band)
   break
  case 'L':bar(-.092,.739,0,.128,.455,.19);bar(.079,.571,0,.255,.119,.19);break
  case 'A':
   disc(.692,.048,.38,iv);ball(0,.91,0,.095,.095,.095,band)
   for(let a of [-1,1])bar(a*.103,.722,0,.047,.345,.07,iv,-a*.64);break
  case 'C':
   part('cyl',iv,0,.658,-.062,.126,.568,.126,-1.05)
   part('cyl',band,0,.787,-.287,.158,.092,.158,-1.05)
   part('cyl',coal,0,.814,-.334,.103,.02,.103,-1.05)
   for(let a of [-1,1])ball(.154*a,.593,.06,.06,.152,.152)
   break
  case 'IW':case 'W':
   ball(0,.608,0,.158);disc(.705,.289,.05,iv);spire(.035,.892,0,.216,.469,iv,-.21);disc(.778,.186,.04)
   if(k==='IW')disc(.881,.137,.041);break
  case 'Z':case 'IZ':
   ball(0,.716,0,.231,.217,.195);bar(0,.566,-.066,.264,.171,.154)
   for(let a of [-1,1])ball(a*.09,.698,-.171,.065,.075,.034,coal)
   if(k==='IZ')disc(.92,.209,.037);break
  case 'H':
   ball(.05,.653,0,.301,.212,.196);ball(-.249,.702,0,.135,.083,.071)
   for(let a of [-1,1]){ball(-.329,.755,a*.08,.061,.11,.116);ball(.162,.663,a*.175,.035,.04,.03,band)}
   break
  case 'U':ball(0,.706,0,.221);ball(0,.737,-.133,.183,.146,.137,band);break
  case 'X':case 'S':
   disc(.676,.138,.394,iv);spire(0,.986,0,.143,.28,band)
   for(let a of [-1,1])spire(.18*a,.64,0,.113,k==='S'?.496:.283,iv,a*.2);break
  case 'O':ball(0,.561,0,.216,.168,.235);ball(0,.729,-.127,.055,.231,.055);ball(0,.993,-.116,.112);ball(0,.98,-.23,.057,.037,.074,band);break
  case 'P':ball(0,.677,0,.212,.218);break
  default:throw Error('Uncarved piece '+k)
 }
}
function printed(parent,canvas,size,y){
 const m=new T.Mesh(new T.PlaneGeometry(size,size),new T.MeshBasicMaterial({map:pigment(canvas),transparent:true,depthWrite:false}))
 m.rotation.x=-Math.PI/2;m.position.y=y;m.userData.print=true;parent.add(m)
}
export function frame(board){
 const {stamp:b,end}=batch(board)
 b('box',oak,0,-.21,0,13.35,.39,13.35)
 b('box',brass,0,-.155,0,13.406,.056,13.406)
 b('box',0x412520,0,-.056,0,13.436,.105,13.436)
 b('box',brass,0,-.012,0,12.162,.052,12.162)
 b('box',oak,0,.006,0,12.067,.039,12.067)
 for(let r=0;r<12;r++)for(let c=0;c<12;c++)
  b('box',(r+c)%2?0x937359:0xf0d2a1,c-5.5,.022,r-5.5,.986,.04,.986)
 for(const x of [-1,1])for(const z of [-1,1]){
  b('box',brass,x*6.39,.011,z*6.39,.29,.049,.29,0,.785)
  b('orb',0x26928a,x*6.39,.052,z*6.39,.124,.063,.124)
 }
 end()
 const plate=document.createElement('canvas');plate.width=plate.height=1536
 const g=plate.getContext('2d')
 g.scale(1536/13.44,1536/13.44);g.translate(6.72,6.72)
 g.fillStyle='#f8d78c';g.textAlign='center';g.textBaseline='middle';g.font='bold 0.282px Georgia'
 for(let j=0;j<2;j++){
  for(let i=0;i<12;i++){
   const n=j?11-i:i
   g.fillText(String.fromCharCode(65+n),i-5.5,6.349)
   g.fillText(String(n+1),-6.348,i-5.5)
  }
  g.rotate(Math.PI)
 }
 g.strokeStyle='#48200b16';g.lineWidth=.01
 for(let i=0;i<370;i++){g.beginPath();for(let j=0;j<=48;j++)g.lineTo(j/4-6,i/31-5.96+.028*Math.sin(j*.47+i*.83)+.023*Math.cos(.91*j+i*.03));g.stroke()}
 printed(board,plate,13.44,.044)
}
export function figures(group,s,moving,flight,flat,flip){
 discard(group);discard(flight)
 const stationary=batch(group),loose=batch(flight)
 const {board,history}=s.gameState,last=history.at(-1)?.move
 const same=(a,r,c)=>a?.row===r&&a?.col===c
 let labels,ink
 if(flat){
  labels=document.createElement('canvas');labels.width=labels.height=1024
  ink=labels.getContext('2d');ink.scale(1024/12,1024/12)
  ink.font='bold .32px system-ui';ink.textAlign='center';ink.textBaseline='middle'
 }
 const b=stationary.stamp
 for(let r=0;r<12;r++)for(let c=0;c<12;c++){
  const v=board[r][c],x=c-5.5,z=r-5.5,chosen=same(s.selectedPos,r,c)
  const legal=s.legalMoves.find(m=>same(m.to,r,c))||s.antennaPushTargets.find(m=>same(m.from,r,c))
  if(chosen||legal||same(last?.from,r,c)||same(last?.to,r,c)){
   const color=chosen?0x08e4df:legal?legal.isCapture?0xff4a31:0x3af6ad:0xffc35a
   b('box',color,x,.054,z,.947,.016,.947,0,0,0,true)
   if(!chosen)b('box',0x6a5040,x,.068,z,.795,.012,.795)
   if(legal&&!v)b('cyl',color,x,.083,z,.143,.027,.143,0,0,0,true)
  }
  if(!v)continue
  const travelling=same(moving?.to,r,c)
  b('cyl',0x463126,x+.039,.083,z+.038,.382,.013,.378)
  const stamp=travelling?loose.stamp:b
  if(!flat||typeof v==='string')sculpt(stamp,x,z,v,chosen)
  else{
   stamp('cyl',v.owner==='white'?0xffefd1:0x143239,x,.184,z,.393,.179,.393)
   stamp('ring',brass,x,.282,z,.355,.25,.355)
   ink.save();ink.translate(c+.5,r+.5);if(flip)ink.rotate(Math.PI)
   ink.fillStyle=v.owner==='white'?'#62291b':'#ffde99';ink.fillText(v.type,0,0,.61);ink.restore()
  }
 }
 stationary.end();loose.end()
 if(flat)printed(group,labels,12,.315)
 group.position.y=.086;flight.position.y=.086
}
export function describe(v){return chessPieces.find(p=>p.letter===v?.type)}
export {coordName}
