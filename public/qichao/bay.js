import {gardens,courtDetails} from './courtyard.js'
import {southernPort} from './dockyard.js'
import {neighbourhood,instruments} from './neighbourhood.js'
import {landscape} from './shoreline.js'
import {walk,parcels} from './bay-plan.js'

// Architectural palette shared by the four builders. All walls use full extents,
// with collision in the same local frame. Small trim never inflates a doorway.
export function buildBay(api){
 const {layer,space,mat,quad,box,bar,curve,cyl,ball,pipe,block,plaque,hoop,wheel,pick,tint,R,r,grid}=api
 const {sin:S,cos:C,PI}=Math,tau=PI*2,duo=[-1,1]
 const bone=0xffefcd,white=0xf8f7e8,dark=0x1b3340,iron=0x304857,gold=0xe2a352,
  jade=0x166b70,blue=0x1b566c,lamp=0xffc378,oak=0x9e5633,red=0xba5131,walnut=0x693428,roof=0x365568
 function batch(name,fn,p,m){layer('Huilan / '+name,fn,p,m)}
 function wall(x,y,z,w,h,d,c,k=3){
  box(x,y,z,w,h,d,c,k)
  if(y-h/2<1.84&&y+h/2>.12)block(x,z,w/2,d/2)
 }
 function board(x,y,z,w,h,text,sub,style=2,rot=0){
  space(x,y,z,rot,()=>{
   box(0,0,0,w+.08,h+.08,.10,dark,2)
   box(0,0,.056,w+.029,h+.029,.021,gold,2)
   plaque(0,0,.073,w,h,text,sub,style)
  })
 }
 // Beams run along the local X axis; positive local Z is camera right of the travel line.
 function along(a,b,fn){
  const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)
  space(a[0]+dx/2,0,a[1]+dz/2,-Math.atan2(dz,dx),()=>fn(l))
 }
 function ground(x,z,w,d,c,k=21,y=.004){
  mat(c,k)
  grid(Math.max(1,Math.ceil(w/3.7)),Math.max(1,Math.ceil(d/3.7)),(i,j)=>[[x+(i-.5)*w,y,z+(.5-j)*d],[0,1,0]])
 }
 function slab(x,z,w,d,c=bone,k=3){ground(x,z,w,d,c,k,.025)}
 function window(x,y,z,w,h,colour=dark,k=18){
  box(x,y,z,w,h,.11,colour,2)
  box(x,y,z+.06,w-.141,h-.15,.055,blue,k)
  box(x,y+.18*h,z+.114,w-.094,.041,.055,colour,2)
  box(x,y,z+.11,.06,h-.084,.09,colour,2)
  box(x,y-h/2,z+.15,w+.21,.135,.43,bone,3)
 }
 function benches(x,z,a=0,w=2.4){
  space(x,0,z,a,()=>{
   block(0,0,w/2,.28)
   for(let s of duo)box(s*w*.391,.22,0,.135,.44,.52,iron,2)
   for(let j=-2;j<=2;j++)box(0,.445,j*.114,w,.078,.104,oak,1)
   for(let s of duo)bar([s*w*.39,.37,-.22],[s*w*.39,.91,-.31],.039,iron,2,5)
   for(let j=0;j<2;j++)box(0,.696+j*.155,-.226-j*.025,w,.136,.073,oak,1)
  })
 }
 // Branch forks, asymmetric crowns and folded leaf clusters. The canopy isn't billboarded.
 const greens=[0x49642f,0x86af41,0x4a893e,0x2f6b50,0x6ca353,0xabc54c]
 const copper=[0xb94429,0xdb752a,0xffbb40,0xd76724,0xffdb65]
 function foliage(x,y,z,w,h,d,pal=greens,detail=0){
  const c=pick(pal)
  ball(x,y,z,w,h,d,tint(c,.92),33,detail?8:6,detail?5:3)
  for(let i=0;i<detail;i++){
   let a=i*2.399,t=R(-.87,.93),rho=Math.sqrt(1-t*t)
   const u=x+w*S(a)*rho,v=y+h*t,b=z+d*C(a)*rho
   if(detail>7&&i%4===0){
    let d=w*(.214+.13*S(i*26))
    ball(u,v,b,d*1.46,d,d*1.26,tint(c,.88+.14*C(i)),33,5,3)
   }
   const size=R(.08,.24)*w,dx=C(a)*size,dz=-S(a)*size
   const tip=[u+.69*dz,v+R(-.41,.68)*size,b-.69*dx]
   mat(tint(pick(pal),R(.83,1.28)),29)
   quad([u-dx,v,b-dz],tip,[u+dx,v+.17*size,b+dz],[u-dz*.71,v-.74*size,b+dx*.71])
  }
 }
 function tree(x,z,h=6,lod=0,pal=greens){
  const w=h*.035, trunk=0x594337
  block(x,z,w*1.14)
  if(!lod){
   cyl(x,h*.293,z,w,h*.592,trunk,1,5,.58*w)
   foliage(x,h*.719,z,h*.32,h*.344,h*.32,pal,3)
   return
  }
  pipe([[x,0,z],[x-w*.31,h*.23,z+w*.18],[x+w*.4,h*.45,z-w*.19],[x-w,h*.74,z+w]],t=>w*(1.52-1.22*t),trunk,1,7)
  for(let j=0;j<lod*2+3;j++){
   const a=j*2.4+.8,k=j/(lod*2+3),t=h*R(.21,.34)*(1-k*.64)
   const dx=t*S(a),dz=t*C(a),y=h*(.505+.389*k)
   pipe([[x,h*(.26+k*.29),z],[x+dx*.54,y-.104*h,z+dz*.54],[x+dx,y,z+dz]],f=>w*(.62-.47*f),trunk,1,5)
   const d=h*R(.146,.211)
   foliage(x+dx,y,z+dz,d,d*R(.69,1.11),d,pal,lod===1?6:lod*19)
   if(lod>=2){
    for(let k of duo){
     const X=x+dx-.57*dz*k,Z=z+dz+dx*.57*k
     bar([x+dx*.54,y-.104*h,z+dz*.54],[X,y-.052*h,Z],w*.19,trunk,1,5)
     foliage(X,y-.041*h,Z,d*.67,d*.47,d*.68,pal,24)
    }
   }
  }
 }
 function bed(x,z,w,d,high=false){
  if(high)wall(x,.2,z,w,.4,d,0xb6ae9b,3)
  ground(x,z,w-.11,d-.11,0x799653,25,high?.405:.015)
  for(let i=0;i<Math.ceil(Math.min(w*d/2,26));i++){
   const a=x+R(-.43,.43)*w,b=z+R(-.38,.38)*d,s=R(.33,.94)
   ball(a,(high?.39:0)+s*.2,b,s,s*.58,s*.79,pick(greens),25,5,3)
   if(i%3===1)for(let k=0;k<6;k++)ball(a+R(-.39,.39),s*.68+(high?.4:0),b+R(-.3,.3),.075,.061,.075,pick([0xffedac,0xf6ae6a,0xf29995]),4,4,2)
  }
 }
 function lightpost(x,z,a=0){
  space(x,0,z,a,()=>{
   block(0,0,.135)
   cyl(0,2.13,0,.089,4.3,dark,2,6,.054)
   bar([0,3.85,0],[.71,4.47,0],.054,dark,2,5)
   box(.71,4.455,0,.71,.12,.235,iron,2)
   box(.71,4.375,0,.66,.044,.19,lamp,7)
   cyl(0,.36,0,.149,.72,jade,2,7,.121)
  })
 }
 function railLine(a,b,h=1.1){
  along(a,b,l=>{
   const n=Math.ceil(l/3.25)
   for(let j=0;j<=n;j++)box(-l/2+l*j/n,h/2,0,.101,h,.104,iron,2)
   for(let y of [.32,.68,1])box(0,h*y,0,l,.068,.084,y===1?gold:dark,2)
   block(0,0,l/2,.056)
  })
 }
 function awning(a,b,w=4.9,h=4.1){
  along(a,b,l=>{
   const n=Math.ceil(l/5.6)
   for(let s of duo){
    box(0,h-.09,s*(w/2-.29),l,.29,.2,jade,2)
    box(0,h-.21,s*w*.49,l,.057,.074,gold,2)
    space(0,h+.15,s*w*.25,0,()=>box(0,0,0,l,.163,w*.531,roof,19),s*.16)
    for(let j=0;j<=n;j++){
     let x=(l-3.28)*(j/n-.5),z=s*(w/2-.41)
     wall(x,h*.5,z,.19,h,.19,oak,1)
     bar([x,h-.94,z],[x,h,z-s*.84],.083,oak,1,5)
     box(x,h-.45,z,.24,.083,.24,gold,2)
    }
   }
   box(0,h+.438,0,l,.12,.21,iron,2)
   for(let i=0;i<n;i++){
    const x=l*((i+.5)/n-.5)
    box(x,h-.083,0,.14,.18,w,jade,2)
    if(i%2===0)cyl(x,h-.326,0,.214,.291,lamp,7,8)
   }
  })
 }
 const k={...api,glow:api.lamp,batch,wall,window,board,ground,slab,along,benches,foliage,tree,bed,lightpost,railLine,awning,
  greens,copper,duo,bone,white,dark,iron,gold,jade,blue,lamp,oak,red,walnut,roof,PI,tau,S,C,walk,parcels}
 k.piano=instruments(k);landscape(k);gardens(k);neighbourhood(k);southernPort(k);courtDetails(k)
}
