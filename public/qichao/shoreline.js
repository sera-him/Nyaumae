import {seaWall,coastX} from './bay-plan.js'
export function landscape(k){
 const {batch,space,box,block,wall,plaque,board,tree,bed,bar,ball,cyl,grid,mat,quad,ground,along,
  walk,awning,lightpost,duo,iron,bone,jade,blue,dark,gold,white,red,roof,PI,S,C,pick,tint,R,r,railLine}=k
 batch('sea defences',()=>{
  // Keep the river open. The old quay already occupies the final 96 metres.
  for(let i=1;i<seaWall.length;i++){
   let [a,x]=seaWall[i-1],[b,y]=seaWall[i]
   if(a===-57)x=y=-144
   if(a!==b){
    mat(0x999885,28)
    grid(22,Math.ceil((b-a)/12),(u,v)=>[[-1110+u*(1110+y+(x-y)*v),-.073,b-v*(b-a)],[0,1,0]])
   }
   if(a===-57)continue
   along([x,a],[y,b],l=>{
    box(0,-2.27,0,l+.15,4.42,.814,0x6d7578,21)
    box(0,-.07,0,l+.13,.194,1.042,bone,3)
    if(a===406){
     for(const q of [-1,1]){
      const offset=q*(l/4+1.31)
      for(let dy of [.43,.89])box(offset,dy,0,l/2-2.62,.08,.064,iron,2)
      for(let j=0;j<=5;j++)box(q*(2.62+(l/2-2.62)*j/5),.452,0,.116,.93,.116,jade,2)
     }
    }else if(a!==440&&a!==580){
     for(let dy of [.43,.89])box(0,dy,0,l,.08,.064,iron,2)
     for(let j=0;j<l/3;j++)box(j*3-l/2,.452,0,.116,.93,.116,jade,2)
    }
   })
  }
  for(let z of [-57,57])box(-80,-2.2,z,65,4.32,1,0x666565,21)
  // The western bank and the far side of the tidal channel.
  box(-1123,-1.49,80,29,3.6,1160,iron,21)
  box(-665,-1.68,-491,1120,3.21,3,iron,21)
  box(-651,-1.19,-600,1190,4.24,142,0x567454,25)
  box(-647,-2.04,644,1001,4.02,9,iron,21)
  box(-502,-.11,651,1227,1.8,15,0x727358,25)
  for(let j=0;j<58;j++){
   let x=-1110+j*19,y=R(24,90)
   ball(x,-5,-632+S(j)*55,68,y,49,pick([0x4b7667,0x465d60,0x4b7965]),25,11,6)
  }
  for(let j=0;j<112;j++){
   let x=-1145,z=R(-520,560)
   if(j>41){x=R(-1050,-105);z=j%2===1?-557:711}
   let h=R(19,92),w=R(11,46)
   box(x,h/2,z,w,h,27,pick([iron,roof,blue,white]),22)
   box(x,h,z,w+1,.6,28,bone)
   if(j%2)cyl(x,h+1,z,.26,8,iron,2,6)
  }
 })
 // Extend the railway with a transition curve so the viaduct clears the quay's apron.
 batch('viaduct',()=>{
  for(let span of [[[-137,-485],[-137,-134.5]],[[-137,134.5],[-137,282]],[[-137,282],[-186,430]],[[-186,430],[-192,644]]]){
   along(...span,l=>{
    box(0,9.856,0,l+.15,.771,5.545,0xd6d3bc)
    for(let s of duo){
     box(0,10.214,s*2.62,l,.73,.239,bone,3)
     box(0,10.096,s*2.768,l,.127,.052,jade,2)
     box(0,10.3,s*1.04,l,.16,.1,iron,2)
    }
    const n=Math.ceil(l/23.8)
    for(let j=0;j<n;j++){
     const x=l*((j+.5)/n-.5)
     block(x,0,.8)
     cyl(x,4.777,0,.82,9.79,0xb3b7aa,3,8,.67)
     for(let s of duo)bar([x,7.18,0],[x,9.72,s*2.24],.428,bone,3,6)
    }
   })
  }
 })
 // Streets as contiguous tiled strips. The inset shop fronts are offset from the walking graph.
 const streets=walk.filter(e=>e.kind!=='walked'&&e.kind!=='public'&&!['dining','lab','studio','command','data','apron','glass','lot'].includes(e.b)&&!['lab','studio','data'].includes(e.a))
 for(let {a,b,points,kind} of streets){
  batch('street '+a+' '+b,()=>{
   for(let i=1;i<points.length;i++){
    const A=points[i-1],B=points[i]
    along(A,B,l=>{
     const direct=kind==='covered'||b==='west'&&a==='yard'
     const avenue=!direct&&l>73
     const w=direct?5.9:avenue?16.8:12.2
     let y=direct?.019:Math.abs(A[0]-B[0])>50?-.012:-.032
     ground(0,0,l+.086,w,0xbfb6a6,21,y)
     if(direct){
      for(let s of duo){
       box(0,.027,s*1.33,l,.008,.052,0xe2ae56,2)
       box(0,.023,s*2.32,l,.017,.21,blue,21)
      }
     }else{
      ground(0,0,l,4.4,0xaaa596,21,y+.011)
      for(let s of duo){
       box(0,y+.022,s*2.32,l,.013,.12,0xebc679,4)
       ground(0,s*4.27,l,3.56,0x555860,24,y+.014)
       box(0,y+.018,s*5.825,l,.023,.089,white)
       for(let j=4;j<l-3;j+=9)box(j-l/2,y+.027,s*4.32,1.77,.016,.091,bone,3)
       for(let j=11;j<l-9;j+=15){
        const x=j-l/2
        if(b==='west'&&s<0)continue
        if(j%30===11&&!(b==='west'&&s<0))lightpost(x,s*6.88,-s*PI/2)
        else if(avenue)tree(x,s*7.23,R(5.4,8),1)
       }
      }
     }
    })
    if(kind==='covered')awning(A,B,4.78,3.72)
   }
  })
 }
 // The service road and a fenced work site are outside the public footway.
 batch('freight route',()=>{
  ground(-454,548,568,14,0x4d5152,24,-.015)
  for(let j=-730;j< -180;j+=9)box(j,.017,548,3.8,.02,.14,gold)
  for(let j=-720;j<-238;j+=46)lightpost(j,539,0)
  railLine([-169,438],[-169,583]);railLine([-169,438],[29,438]);railLine([-169,582],[29,582])
 })
 // Blocks vary by land use. Cut out the street network, the extant street and all civic plots.
 const lots=[]
 const noBuild=[
 [-492,-421,-348,-295],[-717,-197,-541,-105],[-525,-136,-448,-81],[-224,-65,-139,65],
 [-362,299,-106,429],[-191,425,65,602],[-845,8,-664,158],[-377,75,-183,257],[-466,-279,-374,-85],
 [-428,254,-136,349],[-728,112,-408,246],[-200,-110,-118,118],[-1050,-407,-770,-307],[-763,528,-167,565]]
 const sep=(X,Z,W,D,[a,b,c,d],gap=1)=>X+W<a-gap||X-W>c+gap||Z+D<b-gap||Z-D>d+gap
 const clear=(x,z,w,d)=>{
  if(x+w>Math.min(coastX(z-d),coastX(z+d),-154)-8||z>608)return false
  if(noBuild.some(e=>!sep(x,z,w,d,e))||lots.some(e=>!sep(x,z,w,d,e,8)))return false
  for(const e of streets)for(let j=1;j<e.points.length;j++){
   const [u,v]=e.points[j-1],[a,b]=e.points[j],n=Math.ceil(Math.hypot(a-u,b-v)/6)
   for(let m=0;m<=n;m++)if(Math.abs(x-u-(a-u)*m/n)<w+11&&Math.abs(z-v-(b-v)*m/n)<d+11)return false
  }
  return true
 }
 // Group the distant skyline by 130 m cells for frustum culling.
 const buckets=new Map()
 function add(x,z,w,d){
  lots.push([x-w/2,z-d/2,x+w/2,z+d/2])
  const id=Math.floor((x+1120)/130)+'/'+Math.floor((z+500)/130)
  if(!buckets.has(id))buckets.set(id,[])
  buckets.get(id).push([x,z,w,d])
 }
 for(let j=0;j<3800;j++){
  let x=R(-1057,-152),z=R(-453,612)
  const w=R(24,56),d=R(14,28)
  if(clear(x,z,w/2,d/2))add(x,z,w,d)
 }
 for(const [id,lots] of buckets)batch('urban fabric '+id,()=>{
  for(const [x,z,w,d] of lots){
   const h=z>375?R(6,14):z< -314?R(8,16):Math.floor(R(3,8))*3.36
   const c=pick([0xe4d4b9,0xbfc6bb,0xe3bc91,0xcca995,0xd6c3ae,0xead7ae,0xb4b3aa])
   wall(x,h/2,z,w,h,d,c,z>375?31:30)
   box(x,h+.043,z,w+.76,.32,d+.76,pick([roof,bone,red]),3)
   box(x+w*.21,h+.87,z,w*.26,1.53,d*.7,bone,3)
   if(z>375)continue
   if(lots.length<11){
    box(x-w*.32,h*.51,z,w*.11,h+.51,d+.75,0xa45131,20)
    for(let s of duo)box(x,h*.5,z+s*d/2,w+.19,.48,.566,bone)
   }
   if(r()<.75)tree(x+R(-w*.35,w*.35),z+d/2+2.2,R(5.6,9.8),0)
  }
 })
 batch('river walk',()=>{
  for(let j=0;j<61;j++){
   const x=-1075+j*15.61
   tree(x,-470,R(5.6,11),j%3===1?1:0)
   if(j%4===0)lightpost(x,-480)
  }
  railLine([-1089,-489],[-96,-489])
  ground(-588,-479,990,16,0xd4c6ae,21,.003)
  ground(-574,405,309,194,0x8c9670,25,-.043)
 })
}
