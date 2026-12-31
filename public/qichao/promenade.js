import {free} from './routes.js'
import {nodes,walk,parcels,route,seaWall} from './bay-plan.js'
import {liftX,liftZ,upper,skyOffice} from './dockyard.js'

export const targets=[
 ['榆树巷公寓','living',-750,-241],['哲华学校','orrery',-400,-437],
 ['德澜总部','elevator',-509,357],['阅图室','relief',-206,517],
 ['回澜街','paper',-167,76],['星界馆','paperwork',126,-108],['市民广场','square',-512,128],
 ['檐下长街','garden',-444,-112],['观船堤','lookout',105,335]
]
// Ease the gaze towards the exhibit over the last few steps, never the player's position.
const views=new Map([[nodes.lookout,[2.67,.044]],[nodes.orrery,[.582,.185]],
 [nodes.living,[0,-.126]],[nodes.relief,[Math.PI,-.067]],[nodes.elevator,[0,.055]]])
function dist(p,q){return Math.hypot(p[0]-q[0],p[1]-q[1])}
function length(p){return p.slice(1).reduce((n,q,i)=>n+dist(q,p[i]),0)}
function visible(a,b){
 const steps=Math.ceil(dist(a,b)/.108)
 for(let i=1;i<=steps;i++){
  let t=i/steps
  if(!free(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t))return false
 }
 return true
}
// Project onto a nearby clear sidewalk, preserving the polyline on either side of the projection.
// A wall is never a reason to pop the camera through it. Decline guidance if no pavement connects.
export function fromHere(x,z,to){
 const pos=[x,z],candidates=[]
 for(const {points:p,a,b} of walk){
  for(let i=1;i<p.length;i++){
   const [u,v]=p[i-1],[X,Z]=p[i],dx=X-u,dz=Z-v
   const t=Math.min(1,Math.max(0,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz||1)))
   const q=[u+dx*t,v+dz*t],n=dist(q,pos)
   if(n<=86)candidates.push({n,q,p,i,a,b})
  }
 }
 candidates.sort((a,b)=>a.n-b.n)
 for(let {q,p,i,a,b} of candidates){
  if(!visible(pos,q))continue
  const left=[q,...p.slice(1,i).reverse(),...route(a,to)]
  const right=[q,...p.slice(i,-1),...route(b,to)]
  return [pos,...(length(left)<length(right)?left:right)].filter((e,i,a)=>!i||dist(e,a[i-1])>.001)
 }
 return null
}
export function distanceLeft(s,trip){
 if(!trip?.length)return 0
 return length([[s.x,s.z],...trip])
}
export function advance(s,trip,dt){
 let step=dt*4.6
 while(step>.00001&&trip.length){
  const [u,v]=trip[0],dx=u-s.x,dz=v-s.z,n=Math.hypot(dx,dz)
  if(n<.0001){trip.shift();continue}
  const pace=Math.min(n,step,.084),t=pace/n
  const x=s.x+dx*t,z=s.z+dz*t
  if(!free(x,z))return false
  let dir=Math.atan2(dx,-dz)-s.yaw,pitch=.046
  const view=trip.length===1&&views.get(trip[0])
  if(view&&n<3.5){
   const a=view[0]-s.yaw-dir,t=Math.min(1,(3.5-n)/2.33)
   dir+=Math.atan2(Math.sin(a),Math.cos(a))*t
   pitch+=(view[1]-pitch)*t
  }
  s.yaw+=Math.atan2(Math.sin(dir),Math.cos(dir))*(1-Math.exp(-pace*1.6))
  s.pitch+=(pitch-s.pitch)*(1-Math.exp(-pace*1.32))
  s.x=x;s.z=z;step-=pace
  if(n<=pace+.0001)trip.shift()
 }
 return true
}
const paths=walk.map(({points,kind})=>'<polyline fill="none" points="'+points.join(' ')+'" stroke="'+(kind==='covered'?'#a2cb94':'#77a9a8')+'" stroke-width="'+(kind==='walked'?6:10)+'"/>').join('')
const forms=Object.values(parcels).map(({rect:[x,z],buildings:b})=>b.map(([,a,y,w,d])=>'<rect x="'+(x+a)+'" y="'+(z+y)+'" width="'+w+'" height="'+d+'" fill="#e4b077"/>').join('')).join('')
const leaders=targets.map(([,key,x,z])=>{
 const [u,v]=nodes[key]
 return '<path d="M'+u+' '+v+'L'+x+' '+z+'" stroke="#ffcf87" stroke-width="2.5"/><circle cx="'+u+'" cy="'+v+'" r="8.5" fill="#ffcf87"/>'
}).join('')
const chart='<path fill="#274949" d="M-1130 -492L'+seaWall.map(([z,x])=>x+' '+z).join(' ')+'H-1130Z"/>'+
 '<path d="M-170 420.4H17.5V418H27.6V428H17.5V425.6H-170Z" fill="#b08a64"/>'+
 '<path d="M-112 -55H-48V55H-112Z M-48 -3H36V3H-48Z M36 -32H121V-12Q146 0 121 12V32H36Z" fill="#809586"/><circle cx="0" cy="0" r="16" fill="#baa36b"/>'+
 '<path d="M-137 -495V282L-186 430L-192 641" stroke="#b0d5c7" fill="none" stroke-width="6" stroke-dasharray="14 5"/>'+
 '<path d="M-669 -153h39v15h-39Z M-705 -163h25v24h-25Z M-620 -170h62v24h-62Z M-797 20h77v78h-77Z" fill="#b78468"/>'+forms+paths
export function bayMap(s,mini,trip){
 const {x,z,yaw}=s
 const routeLine=trip?.length?'<polyline points="'+[ [x,z],...trip].join(' ')+'" stroke="#ffce77" fill="none" stroke-width="'+(mini?4:8)+'"/>':''
 return '<svg viewBox="'+(mini?[x-78,z-78,156,156].join(' '):'-935 -527 1220 1150')+'" role="img" aria-label="栖潮市回澜湾街道图，北朝上">'+chart+(mini?'':leaders)+routeLine+
 '<g transform="translate('+x+' '+z+') rotate('+yaw*180/Math.PI+') scale('+(mini?1:3.8)+')"><circle r="7" fill="#162e43" stroke="#ffd383"/><path d="M0-10 5 5 0 2 -5 5Z" fill="#ffe6a2"/></g></svg>'
}

export const inOffice=s=>s.officeLift>upper-.05
export function apparatus(s){
 if(s.boat>50||s.lift)return
 const near=(x,z,d)=>Math.hypot(s.x-x,s.z-z)<=d
 if(near(liftX,liftZ,1.3)||near(liftX,liftZ+1.54,1.38))
  return ['lift',inOffice(s)?'乘电梯回到大堂':'乘观景电梯到六层']
 if(inOffice(s))return
 if(near(23.36,424.52,2.05))return ['scope','用望远镜看补给船']
 if(near(-243,392.5,3.36))return ['contour',s.lines?'收起等深线':'点亮等深线']
 if(near(-647,-139.21,1.82)&&s.z<-138.16)return ['globe','拨动地球仪']
 if(near(-411,-365,4.95))return ['dial','转动黄道仪']
}
export function operate(s,id){
 if(id==='lift'){
  s.x=liftX;s.z=liftZ;s.pitch=.04;s.yaw=0
  return {office:true,from:s.officeLift||0,t:0}
 }
 if(id==='globe')s.turnGlobe=(s.turnGlobe||0)+Math.PI*1.61
 if(id==='dial')s.turnDial=(s.turnDial||0)+Math.PI*.81
 if(id==='contour')s.lines=!s.lines
}
export function motors(s,dt){
 const t=1-Math.exp(-dt*2.88)
 s.soundings=(s.soundings||0)+((s.lines?1:0)-(s.soundings||0))*t
 for(const [name,target] of [['globe','turnGlobe'],['dial','turnDial']])
  s[name]=(s[name]||0)+((s[target]||0)-(s[name]||0))*t
}
export function officeRide(s,ride,dt){
 ride.t+=dt
 const t=Math.min(ride.t/6,1)
 s.officeLift=ride.from+(upper-2*ride.from)*t*t*(3-2*t)
 return t>=1
}
export {skyOffice}
