import {human} from './dimensions.js'
// 星界馆 · 星潮书院. Built in local metres from the same survey as the walk mesh.
import {body,galleries,flights,stair,corner,seats,shipX,shipZ,shipH} from './pavilion-plan.js'

export function buildPavilion(g){
 const {layer,space,mat,quad,box,grid,radial,curve,bar,ball,hoop,wheel,cyl,lamp,plaque,
 block,deskLamp,book,cup,stool,ship,shelf,fern,pot,lantern,vines,arch,rail,unit,R,pick,tint}=g
 const {sin:S,cos:C,PI,abs:A}=Math, tau=PI*2, sides=[-1,1]
 const {west,east,rise,half,window:bay}=body
 const ink=0x132e38,blue=0x1b5961,leaf=0x388078,oak=0xaa643c,eb=0x412221,
 walnut=0x663423,gold=0xe8ad58,brass=0xf8cb80,light=0xffcd86,cream=0xffefca,
 sand=0xe4c89e,ox=0x983d2e,peach=0xe39b68,mint=0x62ada1,stone=0xf1dfbd
 const push=(label,build)=>layer('Pavilion / '+label,build)
 const pane=build=>layer('Pavilion / glazing',build,[0,0,0],'glass')
 const rect=(a,b,c,d,y,h,color,k=3)=>box((a+b)/2,y-h/2,(c+d)/2,b-a,h,d-c,color,k)
 function surface(a,b,c,d,y,wood){
  // Tessellate the upper surface to retain contact shadows in the bake.
  rect(a,b,c,d,y-.013,.31,sand)
  mat(wood?0xd79963:0xe8d5b9,wood?10:11)
  grid(Math.ceil((b-a)*1.36),Math.ceil((d-c)*1.36),(u,v)=>[[a+u*(b-a),y,d-v*(d-c)],[0,1,0]])
 }
 // Straight guardrails with a continuous hardwood cap and brass pickets.
 function guard(x,y,z,a,len){
  space(x,y,z,a,()=>{
   for(const h of [.12,.26,.88,human.rail])box(0,h,0,len,h>1?.088:.032,h>1?.137:.044,h>1?walnut:gold,h>1?1:2)
   const n=Math.ceil(len/.62)
   for(let j=0;j<=n;j++)box((j/n-.5)*len,.54,0,j%4?.032:.078,1.08,.056,ink,2)
  })
 }
 function facade(){
  // Western lantern porch and the two inhabited wings.
  for(const s of sides){
   space(79,0,s*half,s===1?0:PI,()=>bays(12,86))
   space(west,0,17.5*s,-PI/2,()=>bays(4,29))
   space(east,0,22*s,PI/2,()=>bays(3,20))
   for(const x of [west,east]){
    box(x,8,half*s,.96,16,.96,stone,3)
    for(let y of [.3,5.35,10.75,15.99])box(x,y,half*s,1.27,.49,1.27,gold,2)
   }
   box(79,16.14,s*20.2,87.5,.38,25.2,blue,15)
   for(let i=0;i<4;i++)box(79,16.38+i*.14,s*20.26,87.42-i*.32,.16,25-i*.36,i===0?gold:blue,15)
   for(let i=0;i<34;i++)box(36.89+i*2.54,16.94,s*20.3,.08,.061,23.65,ink,2)
   for(let x of [49,72,95,114])space(x,17,s*22,0,()=>{
    box(0,.32,0,5.4,.72,3.34,leaf,15)
    for(let i=0;i<6;i++)box(0,.16*i,0,5.52-i*.16,.09,3.46-i*.12,i%2?gold:ink,2)
    box(0,1,0,4.6,.24,2.6,blue,15)
   })
  }
  for(let [a,b] of [[36,52],[106,122]])rect(a,b,-8,8,16.27,.43,blue,15)
  for(let y of [5.4,10.8,16])box(west,y,0,.43,.33,6.7,ink,2)
  for(let z of sides){
   box(west,8,3.15*z,.91,16,.78,stone,3)
   box(west-.52,8,3.15*z,.18,16,.25,blue,15)
   space(west-1.7,0,3.14*z,0,()=>{
    cyl(0,3.76,0,.24,7.52,leaf,15,12,.172)
    for(let y of [.2,.45,7.28,7.49])cyl(0,y,0,.35,.15,gold,2,12)
    lantern(0,2.6,0,.92)
   })
  }
  space(west-.38,0,0,-PI/2,()=>{
   arch(4.15,3,0,2.81)
   box(0,4.49,.16,6.34,1.31,.29,ink,2)
   plaque(0,4.49,.32,5.73,1.14,'星 界 馆','THE STAR PAVILION',2)
   for(let s of sides){
    box(2.66*s,1.95,0,.62,3.9,.3,blue,15)
    box(2.36*s,1.95,.14,.063,3.9,.057,gold,2)
    for(let y of [9,14])box(s*1.12,y,0,.11,4.3,.14,blue,15)
   }
   for(let j of [0,1,2])box(0,7.5+j*.18,1.09,8.7-j*.31,.19,3.27-j*.3,j===1?gold:blue,15)
   for(let j=0;j<3;j++)wheel(0,12.31,.36,2.34-j*.18,.09,j===1?brass:blue,2,60)
   for(let j=0;j<24;j++)space(0,12.31,.38,0,()=>box(0,1.96,0,.07,j%3?.19:.44,.16,gold,2),0,j*PI/12)
   for(let k of [.55,-.42])space(0,12.31,.53,0,()=>box(0,.88,0,.095,1.86,.1,gold,2),0,k)
   cyl(0,12.31,.54,.23,.27,gold,2)
  })
  // Floor-to-ceiling mullions at the unbroken coastal end of the reading room.
  for(let j=0;j<=16;j++){
   let a=PI*j/16
   space(east+bay*S(a),0,bay*C(a),a,()=>{
    box(0,8.09,0,.184,16.18,.34,ink,2)
    box(.006,8.09,-.183,.055,16.18,.05,brass,2)
    for(const h of [.21,5.41,10.79,15.89])box(0,h,0,.33,.25,.5,gold,2)
   })
  }
  for(let j=0;j<16;j++){
   let a=PI*(j+.5)/16
   space(east+bay*S(a)*C(PI/32),0,bay*C(a)*C(PI/32),a,()=>{
    for(let y of [.18,3.01,5.4,8.41,10.8,14.78,15.95])
     box(0,y,0,2.389,y===.18?.36:.093,.173,y===.18?oak:blue,2)
    box(0,8.04,0,.046,15.99,.066,gold,2)
    curve(9,t=>[1.173*C(PI*t),14.81+.98*S(PI*t),-.079],.052,gold,2,5)
   })
  }
  for(let y of [15.88,16.24,16.52])
   curve(48,t=>[east+12.22*S(t*PI),y,12.22*C(t*PI)],.21,y===16.24?brass:blue,2,8)
  // Central barrel roof; high, narrow brass seams cast a changing grid of shadows.
  for(let j=0;j<=12;j++){
   const x=52+4.5*j
   for(let h of [0,.58])curve(28,t=>[x,15.66+(5.25-h)*S(t*PI),8.28*C(t*PI)],h?.085:.165,h?gold:ink,2,8)
   for(let k=0;k<16;k++)bar([x,15.66+5.25*S(k*PI/16),8.28*C(k*PI/16)],[x,15.66+4.67*S((k+1)*PI/16),8.28*C((k+1)*PI/16)],.036,blue,2,5)
  }
  for(let j=1;j<12;j++)box(79,15.66+5.27*S(j*PI/12),8.28*C(j*PI/12),54.4,.097,.107,gold,2)
  for(let a of [0,1])box(79,20.96+.19*a,0,55,.23,.57-.21*a,a?gold:blue,2)
  for(let x of [52,106]){
   bar([x,20.84,0],[x,23.7,0],.086,gold,2)
   for(let y of [21.47,23.41])ball(x,y,0,.195,.269,.195,gold,2)
   space(x,22.4,0,PI/2,()=>wheel(0,0,0,.71,.067,gold,2,28))
  }
  // Fan trusses over the sea window. The apex is a second high window above the shelves.
  for(let j=0;j<=16;j++){
   let a=PI*j/16
   curve(20,t=>[east+12.16*S(a)*C(1.55*t),16.3+3.77*S(t*1.55),12.16*C(a)*C(t*1.55)],.129,blue,2)
  }
  for(let j=1;j<6;j++)curve(48,t=>[east+12.16*S(t*PI)*C(j*.26),16.3+3.77*S(j*.26),12.16*C(t*PI)*C(j*.26)],.066,gold,2)
 }
 function bays(n,width){
  let d=width/n
  for(let j=0;j<=n;j++){
   let x=(j/n-.5)*width
   box(x,8,0,.45,16,.52,stone,3)
   box(x,8,.279,.16,15.84,.132,blue,15)
   if(!j)continue
   x-=d/2
   for(let k=0;k<3;k++){
    let y=k*rise
    box(x,y+.28,0,d,.63,.32,cream,3)
    box(x,y+4.95,.06,d,.89,.47,blue,15)
    box(x,y+4.51,.06,d,.074,.55,gold,2)
    box(x,y+5.24,.04,d,.108,.63,oak,1)
    box(x,y+.6,0,d,.13,.57,walnut,1)
    for(let s of [-1,0,1])box(x+s*d*.23,y+2.55,0,.103,4.1,.152,ink,2)
    box(x,y+3.57,0,d,.128,.136,blue,15)
    curve(10,t=>[x+(d/2-.22)*C(t*PI),y+3.56+.88*S(t*PI),.05],.067,gold,2,5)
   }
  }
 }
 function glass(){
  const a=16.21
  mat(blue,3)
  for(const s of sides){
   quad([36,0,32*s],[122,0,32*s],[122,a,32*s],[36,a,32*s])
   for(const [x,d] of [[west,2.42],[east,12]])quad([x,0,d*s],[x,0,32*s],[x,a,32*s],[x,a,d*s])
   let x=s<0?52:106
   grid(28,1,(t,v)=>[[x,16+4.93*v*S(t*PI),8.28*C(t*PI)],[s,0,0]])
  }
  quad([36,4,-3],[36,4,3],[36,a,3],[36,a,-3])
  grid(16,1,(f,v)=>[[east+12*S(f*PI),v*16.3,12*C(f*PI)],[S(f*PI),0,C(f*PI)]])
  grid(28,1,(t,f)=>[[52+54*f,15.66+5.27*S(t*PI),8.28*C(t*PI)],[0,S(t*PI),C(t*PI)]])
  grid(16,16,(f,t)=>[[east+12.16*S(f*PI)*C(PI*t/2),16.3+3.77*S(t*PI/2),12.16*C(f*PI)*C(t*PI/2)],[0,1,0]])
  grid(28,1,(t,f)=>[[east,16+4.1*f*S(t*PI),12.13*C(t*PI)],[1,0,0]])
 }
 function deck(){
  // The old observatory is retained as a belvedere on the connecting pier.
  surface(29.25,36,-2.59,2.59,0,false)
  for(let s of sides){
   guard(32.61,0,s*2.53,0,6.92)
   cyl(31,-1.96,s*2.1,.38,3.9,ink,2)
   for(let x of [30.1,32.05,33.99]){
    box(x,.49,2.52*s,.15,1.14,.15,leaf,15)
    ball(x,1.21,2.52*s,.124,.149,.124,light,7,10)
   }
  }
  rect(36,122,-32,32,-.25,3.85,stone,3)
  cyl(east,-2,0,bay,3.9,stone,3,64)
  for(let s of sides){
   for(let y of [-.24,-2.1,-2.46])box(79,y,32*s,86.2,.29,.56,blue,15)
   for(let j=0;j<14;j++)box(36+j*86/13,-1.9,32*s,.79,4.15,.87,ink,2)
  }
  surface(36,122,-32,32,0,true)
  mat(0xd79963,10)
  grid(72,28,(f,r)=>[[east+r*bay*S(PI*f),0,r*bay*C(PI*f)],[0,1,0]])
  for(const n of [1,2]){
   for(const [a,b,c,d] of galleries)surface(a,b,c,d,rise*n,true)
  }
  for(let s of sides){
   for(let z of [1.68,1.78,3.75,4.01,8.99,18.01,18.1,26.8])box(73,.009,s*z,74,.014,.039,gold,2)
   if(s===1)for(let x of [43,79,107])space(x,.019,0,0,()=>{
    for(let r of [2.43,2.56,2.91])hoop(0,0,0,r,.021,brass,2,66,4)
    radial(12,0,0,i=>{
     mat(i%2?blue:eb,1);quad([-.17,0,0],[0,0,i%2?1.38:2.27],[.17,0,0])
    })
   })
   for(let i=0;i<=8;i++){
    let x=40+i*9.6
    for(let z of [9.13,24.43]){
     space(x,0,(i===8&&z<10?10.1:z)*s,0,()=>{
      for(let j=0;j<3;j++)space(0,j*rise,0,0,()=>block(0,0,.51))
      cyl(0,7.98,0,.35,16,blue,15,12,.29)
      for(let k=0;k<3;k++){
       for(let h of [.17,.44,4.75,4.97,5.27])cyl(0,h+k*rise,0,h===4.97?.56:.47,.14,h===.44||h===4.75?gold:ink,2,10)
      }
      for(let j=0;j<6;j++){
       const t=j*PI/3
       bar([.352*C(t),.3,.352*S(t)],[.294*C(t),15.9,.294*S(t)],.024,gold,2,4)
      }
     })
    }
   }
  }
 }
 function stairs(){
  const {run,steps,landing,offset,half:w}=stair
  for(const {start,dir,side} of flights)space(start,0,side*offset,dir===1?0:PI,()=>{
   // Local -Z always points to a side gallery.
   for(let i=0;i<2;i++)space((run+landing)*i,rise*i,0,0,()=>{
    for(let j=0;j<steps;j++){
     let x=(j+.5)*run/steps,y=(j+1)*rise/steps
     box(x,y-.107,0,run/steps+.004,.214,w*2,walnut,1)
     box(x,y-.028,0,run/steps+.016,.056,w*2+.028,oak,1)
     box(x-run/(2*steps),y-.022,0,.049,.038,w*2+.036,brass,2)
     if(j%4===0)for(const s of sides){
      box(x,y+.43,s*w,.063,1.33,.063,blue,2)
      box(x,y-.057,s*w,.097,.14,.089,gold,2)
     }
    }
    for(const s of sides){
     for(let h of [-.23,.23,.98,human.rail])
      bar([0,h,s*w],[run,rise+h,s*w],h<0?.161:h===human.rail?.076:.039,h<0?blue:h===.98?gold:oak,2,8)
     for(const x of [0,run]){
      let y=x?rise:0
      cyl(x,y+.576,s*w,.086,1.152,blue,15,10)
      ball(x,y+1.2,s*w,.11,.16,.11,brass,2,8)
     }
     if(!i){
      // Closed skirt under the first flight only. The level above is a bridge.
      mat(walnut,1);quad([0,0,s*w],[run,rise,s*w],[run,0,s*w])
      for(let k=0;k<22;k++){
       const x=.25+.5*k,h=x*rise/run
       box(x,h/2,s*(w+.015),.042,h,.043,walnut,1)
      }
     }
    }
    if(!i)box(run-.06,rise/2,0,.12,rise,2*w,blue,15)
    surface(run,run+landing,-w,w,rise,true)
    guard(run+landing/2,rise,w,0,landing)
    if(i)guard(run+landing,rise,0,PI/2,w*2)
    for(let s of sides)box(run+landing/2,rise-.29,s*w,landing,.34,.19,blue,15)
   })
  })
  for(let n=1;n<=2;n++){
   let y=n*rise
   for(let s of sides){
    let {start,dir}=flights.find(f=>f.side===s)
    const a=start+dir*((run+landing)*(n-1)+run+landing/2)
    for(let [l,r] of [[52,a-2],[a+2,106]])guard((l+r)/2,y,8*s,0,r-l)
    guard(116,y,12*s,0,12)
    for(let x of [52,106])box(x,y-.21,0,.26,.48,16,blue,15)
   }
   for(let x of [52,106,110])guard(x,y,0,PI/2,x===110?24:16)
  }
 }
 // Suspended cetacean made from bent brass, translucent gaps and inlaid stars.
 // Every rib is swept around its own transverse section of a tapered spine.
 function tideWhale(){
  function backbone(t){return [67+24*t,11.46+1.24*S(t*5.9+.14)+1.88*t*t,.92*S(5*t)]}
  function rib(t,a){
   let [x,y,z]=backbone(t),d=Math.pow(Math.max(0,S(PI*Math.pow(t,.62))),.66)*(1.007-.66*t)
   return [x,y+d*2.66*C(a),z+d*3.21*S(a)]
  }
  for(let i=1;i<33;i++){
   let t=i/34
   curve(26,u=>rib(t,u*tau),i%3?.038:.062,i%3?brass:blue,2,6,true)
   if(i%3===2){
    let [x,y,z]=rib(t,0)
    bar([x,y,z],[x,20.76,z],.018,ink,2,5)
    ball(x,y,z,.09,.123,.09,light,8,8)
   }
  }
  for(let j=0;j<16;j++){
   curve(50,t=>rib(t,j*PI/8),j%2?.019:.043,j%4?brass:mint,j%4?2:7,6)
  }
  for(let s of sides){
   const [x,y,z]=rib(.123,s*1.68)
   ball(x,y,z,.152,.152,.152,light,9)
   for(let j=0;j<=8;j++){
    let u=j/8,a=rib(.23+u*.125,s*1.985)
    curve(14,t=>[a[0]+(5.2-1.61*u)*t+2.12*u*t,a[1]-1.1*S(t*2.168)-t*u,a[2]+s*((1.86-.63*u)*t+.79*S(PI*t))],.043,j%3?brass:leaf,2)
    curve(12,t=>[89.63+u*1.46+(2.9+.1*u)*t+u*S(t*PI),12.73+u*.39+.79*t-.37*S(PI*t),-.89+s*(3.48*t-u*.6*t)],.047,j%3?gold:blue,2)
   }
  }
  for(let j=0;j<44;j++){
   const x=R(56,102),z=pick(sides)*R(2.1,4.14),y=R(7.8,14.9)
   bar([x,15.75+5.16*Math.sqrt(1-(z/8.28)**2),z],[x,y,z],.011,walnut,2,4)
   ball(x,y,z,.087,.119,.087,j%4?light:mint,8,7)
   if(j%4===0)space(x,y,z,PI/2,()=>wheel(0,0,0,.284,.023,gold,2,14,5))
  }
  for(let x of [55,66,78,90,102]){
   lamp(x,5.03,0,3.85,9,0xffc689)
   for(let z of [-9,9])lamp(x,13.36,z,3.27,8,light)
  }
 }
 // Close shelves are individually constructed. Recessed stock runs use a spine shader
 // on their face behind real dividers to keep the upper levels affordable.
 function stack(x,z,angle,length,hue){
  space(x,0,z,angle,()=>{
   let w=length/2
   block(0,0,w+.05,.39)
   box(0,1.134,0,length,2.09,.56,hue,27)
   for(let k=0;k<=6;k++)box(0,.094+k*.35,0,length+.08,.044,.73,walnut,1)
   for(let t=0;t<=length/1.5;t++)box(t*1.5-w,1.1,0,.081,2.23,.77,oak,1)
   box(0,2.22,0,length+.147,.11,.826,walnut,1)
   box(0,2.18,0,length+.17,.033,.839,gold,2)
   for(const s of sides)box(w*s,1.43,0,.094,.275,.38,blue,15)
  })
 }
 function table(x,z,angle,n,withLight=false){
  space(x,0,z,angle,()=>{
   let w=n*1.32
   const y=human.desk
   box(0,y-.048,0,w,.096,1.24,oak,1)
   box(0,y-.075,0,w+.01,.015,1.25,brass,2)
   block(0,0,w/2,.62)
   for(let s of sides){
    box((w/2-.27)*s,.36,0,.11,.72,1.07,walnut,1)
    for(let i=0;i<n;i++){
     const px=1.32*(i-(n-1)/2),pz=s*R(.876,1.04)
     box(px,human.seat-.061,pz,.5,.076,.49,walnut,1)
     box(px,human.seat-.025,pz,.47,.05,.45,pick([leaf,blue,ox]),4)
     box(px,.72,pz+s*.227,.474,.44,.066,walnut,1)
     for(let a of sides)box(px+a*.193,.204,pz,.052,.409,.415,blue,15)
     block(px,pz,.265,.26)
    }
   }
   for(let a=-1;a<=1;a+=2){
    const px=w*.31*a
    cyl(px,1.002,0,.019,.501,gold,2,6)
    box(px,1.289,0,.51,.15,.204,blue,15)
    box(px,1.204,0,.498,.026,.221,light,7)
   }
   if(withLight){
    book(-.27,.752,.35,.29,ox);book(.38,.752,-.34,-.08,blue)
    lamp(0,1.66,0,1.3,3.3)
   }
  })
 }
 function readingWing(n,s){
  // Different activities, desk depths and clearances along each facade.
  space(0,n*rise,0,0,()=>{
   const z=v=>s*v
   const hue=n===2?blue:s>0?ox:leaf
   for(let i=0;i<8;i++){
    let x=42.4+9.66*i
    box(x,4.56,z(20),5.16,.089,.38,ink,2)
    box(x,4.49,z(20),5.08,.052,.28,cream,7)
    for(let q of sides)box(x+q*2.23,4.84,z(20),.035,.74,.032,gold,2)
    lamp(x,3.96,z(20),3.54,8.4,0xffdda8)
    if(i%2===0)lamp(x,3.86,z(12),2.92,6.74,light)
    if(n===2){
     // Individual writing bays face the open water, with semi-enclosed backs.
     for(let k of [0,4.36]){
      table(x+k,z(29.03),0,2,i===4)
      box(x+k,1.05,z(27.26),3.42,2.1,.149,blue,15)
      block(x+k,z(27.26),1.71,.077)
      box(x+k,2.112,z(27.26),3.51,.084,.19,gold,2)
     }
    }else table(x+1.25,z(28.41),0,n?4:3,i%3===1)
   }
   if(n===1){
    // The circulating collection, in runs with two cross aisles.
    for(let i=0;i<3;i++)for(let j=0;j<5;j++){
     const x=42+26.5*i+4.04*j
     stack(x,z(19.46),PI/2,7.5,j%2?hue:walnut)
     if(j%2===0)table(x,z(12.18),0,2,i===1)
    }
   }else if(n===2){
    for(let i=0;i<5;i++){
     let x=46+i*16
     stack(x,z(22.31),0,10.5,blue)
     stack(x,z(12.01),0,7.5,hue)
     table(x,z(17.05),0,4,true)
    }
   }else{
    for(let i=0;i<6;i++){
     let x=41.7+i*13.71
     stack(x,z(21.93),0,7.5,hue)
     if(i<4||s<0)table(x,z(13.64),0,i%2?3:4,i%2===1)
     if(i<5)stack(x+4.7,z(17.011),PI/2,4.5,i%2?walnut:hue)
    }
   }
   // Quiet ends of the stacks, window planters and shelf cards.
   for(let a of [39,74,117]){
    pot(a,0,z(25.86),.82);block(a,z(25.86),.39)
   }
   const signs=[['自然科学','文学与艺术'],['地方文献','馆藏书廊'],['个人研读','学术阅览']]
   space(82,3.47,z(10),s>0?PI:0,()=>{
    for(let u of [-1.35,1.35])bar([u,0,0],[u,1.68,0],.021,walnut,2)
    box(0,0,0,3.63,.79,.107,ink,2)
    plaque(0,0,.06,3.48,.73,signs[n][+(s>0)],['READING','COLLECTIONS','STUDY'][n])
   })
  })
 }
 function counterSeat(x,z){
  cyl(x,.3,z,.067,.6,blue,15,12)
  cyl(x,.055,z,.227,.081,walnut,1,16,.175)
  cyl(x,.63,z,.216,.086,ox,4,20)
  for(let y of [.25,.595])hoop(x,y,z,.218,.013,gold,2,20)
  for(let s of sides)bar([x,.16,z],[x+s*.217,.25,z],.013,gold,2)
  block(x,z,.232)
 }
 function coffee(){
  space(103,0,13.88,0,()=>{
   // Carved counter with a foot rail, a lit pastry case, cups and a copper espresso machine.
   box(0,.48,0,8.13,.96,1.16,walnut,1)
   for(let j=-36;j<=36;j++)box(j*.11,.48,-.59,.076,.91,.064,j%4?oak:gold,1)
   box(0,.965,0,8.33,.095,1.28,stone,3)
   box(0,.886,0,8.26,.027,1.22,gold,2)
   bar([-4,.19,-.74],[4,.19,-.74],.031,brass,2)
   block(0,0,4.16,.65)
   for(let j=0;j<4;j++)counterSeat(-3.4+j*.94,-1.263)
   for(let s of sides){
    box(2.9*s,3.5,0,.051,3.2,.058,ink,2)
    box(0,1.94,s*.335,7.9,.099,.062,gold,2)
   }
   box(0,1.99,0,7.9,.066,.79,walnut,1)
   box(0,1.945,0,7.66,.023,.67,light,7)
   space(0,2.56,0,PI,()=>{
    box(0,0,0,4.5,.88,.19,blue,2)
    plaque(0,0,.106,4.4,.82,'七 月 咖 啡','COFFEE  &  COOKIES',3)
   })
   for(let i=0;i<4;i++){
    let x=1+i*.68
    for(let j of [0,1]){
     box(x,1.061+.35*j,0,.655,.052,.68,walnut,1)
     for(let n=0;n<9;n++){
      const u=x+(n%3-1)*.21,v=(Math.floor(n/3)-1)*.21,y=1.124+.35*j
      cyl(u,y,v,.093,.068,j?0xde9958:0xad5831,4,10,.081)
      for(let k of [-1,1])ball(u+.039*k,y+.034,v+.016*k,.015,.011,.017,eb,1,6,4)
     }
    }
    bar([x-.333,1,0],[x-.333,1.94,0],.016,brass,2)
   }
   box(-1.89,1.303,0,1.26,.578,.67,blue,15)
   for(let s of sides){
    cyl(-1.89+.37*s,1.722,0,.148,.27,walnut,1,14,.181)
    for(let y of [1.614,1.855])cyl(-1.89+.37*s,y,0,.172,.037,gold,2,16)
    wheel(-1.89+.37*s,1.467,-.348,.096,.012,gold,2,18)
   }
   for(let x of [-3.34,-3,-.71,.14])cup(x,1.014,-.26)
   for(let x of [-3.46,-2.62,2.62,3.46])lantern(x,2.74,-.41,.74)
   for(let x of [-6.85,6.85])for(let z of [-3.57,3.42]){
    cyl(x,.375,z,.083,.75,blue,15,10)
    cyl(x,.751,z,.637,.069,oak,1,22)
    hoop(x,.78,z,.632,.016,gold,2,22)
    cup(x+.28,.787,z)
    block(x,z,.65)
    for(let d of sides)stool(x+d*.995,z,-d*PI/2)
   }
  })
 }
 function storyCorner(){
  // Latitude of the summer window. The ship has its own moving mesh so that
  // the borrowing card remains on the low stand after the phase change.
  space(corner.x,0,corner.z,corner.a,()=>{
   const [dx,dz]=seats.screen
   space(dx,0,dz,0,()=>{
    box(0,.706,0,2.18,.088,.88,oak,1);block(0,0,1.09,.44)
    for(let s of sides){
     box(.91*s,.332,0,.067,.664,.709,walnut,1)
     box(.91*s,.143,0,.08,.028,.73,gold,2)
    }
    stool(-.12,.897,PI)
    deskLamp(-.887,.75,-.252)
    book(-.66,.75,.113,-.29,blue);book(.769,.75,.074,.17,ox);book(.76,.82,.081,-.14,leaf)
    cup(.516,.75,-.194)
    space(0,.75,0,.439,()=>{
     box(0,.013,0,.54,.026,.348,ink,2)
     for(let i=-6;i<7;i++)for(let j=0;j<5;j++)box(i*.037,.031,-.117+.029*j,.029,.007,.021,stone,2)
     box(0,.184,-.19,.539,.342,.022,ink,2)
     plaque(0,.185,-.175,.496,.297,'','',1)
    })
   })
   let [bx,bz]=seats.bean
   space(bx,0,bz,-.43,()=>{
    // Individually sewn, slightly slumped beanbag. The seat dips towards the centre.
    const pos=(a,t)=>{
     let d=(.57+.018*S(a*9))*Math.pow(S(t*PI),.43)
     return [d*S(a),.021+t*.77-.4*t*t+.51*Math.max(0,C(a))*S(t*PI*.85)*t,d*C(a)+.086*t]
    }
    mat(0xda813e,4)
    grid(48,16,(u,t)=>{
     const a=tau*u,p=pos(a,t),b=pos(a,Math.max(0,t-.01)),d=pos(a,Math.min(1,t+.01))
     const r=C(a)*(b[2]-d[2])+S(a)*(b[0]-d[0])
     return [p,unit([S(a)*(d[1]-b[1]),r,C(a)*(d[1]-b[1])])]
    },false,true)
    for(let i=0;i<9;i++)curve(19,t=>pos(i*tau/9,t),.0068,cream,4,4)
    block(0,.04,.55)
   })
   const [sx,sz]=seats.model
   cyl(sx,.226,sz,.129,.452,blue,15,16,.089)
   cyl(sx,.436,sz,.439,.057,oak,1,28);block(sx,sz,.422)
   bar([sx,.465,sz],[sx,.597,sz],.019,gold,2)
   for(let i=0;i<11;i++)box(sx+R(-.235,.235),.479,sz+R(-.236,.21),.047,.034,.043,pick([ox,stone,leaf]),2)
   bar([sx-.31,.483,sz-.18],[sx-.245,.482,sz+.083],.012,cream,3)
   ball(sx-.31,.492,sz-.18,.059,.059,.059,0xee5142,3)
   const [ax,az]=seats.album
   space(ax,0,az,0,()=>{
    box(0,.017,0,3.27,.033,1.92,mint,4)
    for(let i=0;i<3;i++){
     const w=1.522-i*.042,h=.858-i*.042
     for(let s of sides){
      box(0,.035,s*h,2*w,.004,.023,i===1?blue:cream,4)
      box(s*w,.035,0,.023,.004,2*h,i===1?blue:cream,4)
     }
    }
    for(let s of sides){
     for(let t=0;t<29;t++)box(s*1.682,.017,t*.059-.826,.106,.015,.021,cream,4)
     for(let i=0;i<3;i++){
      box(s*.244,.05+i*.018,0,.483,.017,.65,i===0?ox:cream,4)
     }
     for(let j=0;j<3;j++)box(s*.249,.097,.249+j*.017,.311,.002,.005,walnut,1)
     // Folded paper canopy with a little winged animal.
     for(let i=0;i<4;i++){
      const x=s*(.395-i*.058),z=-.195+i*.064
      mat(i%2?leaf:blue,4)
      quad([x-.064,.096,z],[x,.35-.041*i,z-.028],[x+.069,.096,z])
     }
     mat(0xe48539,4)
     quad([s*.018,.21,0],[s*.217,.36,-.011],[s*.126,.193,.033])
     quad([s*.126,.193,.033],[s*.217,.36,-.011],[s*.304,.289,-.04])
     ball(s*.09,.196,.011,.016,.016,.016,light,7,8)
    }
    bar([0,.091,0],[0,.24,0],.025,ox,4)
    ball(0,.246,0,.084,.067,.056,peach,4)
    block(0,0,.493,.32)
    space(-.658,.05,.23,.2,()=>{
     ball(0,0,0,.081,.013,.059,brass,2,14)
     for(let s of sides){
      mat(gold,2);quad([s*.018,.009,-.036],[s*.056,.004,-.077],[s*.063,.007,-.02])
      ball(s*.026,.014,0,.006,.004,.011,ink,2,8)
     }
     ball(0,.015,.011,.01,.006,.009,ox,2,8)
    })
   })
   const [cx,cz]=seats.shelf
   space(cx,0,cz,0,()=>{
    shelf(1.78,.072,2,.354);block(0,0,.903,.256)
    for(let s of sides){
     bar([.118*s,.858,-.205],[.118*s,1.073,-.196],.012,gold,2)
     bar([.118*s,.858,.2],[.118*s,1.073,-.196],.014,gold,2)
     box(.118*s,.871,.207,.066,.048,.042,walnut,1)
    }
    deskLamp(.651,.852,0)
    book(-.607,.852,0,-.11,0x1c3964)
   })
  })
 }
 function ring(){
  for(let d of [2.99,3.11,7.39,7.44,10.56])hoop(east,.013,0,d,.019,gold,2,96,4)
  // A clear six-metre circle on the parquet. No immovable centrepiece.
  for(let j=0;j<24;j++)space(east,.016,0,j*PI/12,()=>{
    mat(j%3?gold:blue,2);quad([0,0,3.14],[-.096,0,3.29],[0,0,j%3?3.54:3.99],[.096,0,3.29])
  })
  space(east,0,0,0,()=>radial(24,9.8,0,(i,a)=>{
   if(i<6||i===17||i===18||i===19||i===23)return
   if(i%4===0){
    pot(0,0,0,1.3);block(0,0,.59);return
   }
   if(i>11){
    space(0,0,0,PI,()=>{shelf(2.13,.11,3,.353);block(0,0,1.11,.249)})
   }else{
    box(0,.211,0,2.27,.416,.78,walnut,1)
    box(0,.46,0,2.32,.138,.81,blue,4)
    box(0,.703,.367,2.31,.571,.177,i%3?leaf:ox,4)
    for(let s of sides)ball(s*.814,.666,.012,.231,.207,.177,peach,4)
    block(0,0,1.18,.423)
   }
  }))
  for(let s of sides){
   for(let x of [110,114,118,122]){
    space(x,0,s*12,0,()=>{
     cyl(0,8,0,.228,16,blue,2,12);for(let i=0;i<3;i++)space(0,i*rise,0,0,()=>block(0,0,.29))
     for(let j of [1,2,3])cyl(0,rise*j-.52,0,.356,.479,gold,2,10)
     lantern(0,2.97,-s*.49,.83)
    })
   }
   for(let j of [1,2]){
    for(let x of [112,116,120]){
     space(x,rise*j,12*s,0,()=>{
      arch(3.38,2,0,1.5,false)
      if(j===2)vines(.3,.08,-s*.26,1.55,5)
     })
    }
   }
  }
  for(let j of [1,2,3]){
   hoop(east,12.76+j*.56,0,6.13+j*.73,.062,j%2?gold:blue,2,100)
  }
  for(let i=0;i<36;i++){
   const a=i*PI/18,x=east+7.55*S(a),z=7.55*C(a)
   let y=10.9+1.5*C(3*a)
   bar([x,y,z],[x,x<east?16:19.01,z],.012,gold,2,4)
   ball(x,y,z,.098,.184,.098,light,8,8)
   if(i%3===0)space(x,y,z,a,()=>wheel(0,0,0,.36,.017,brass,2,20))
  }
  for(let y of [5.1,10.51]){
   space(110,y,0,PI/2,()=>{
    box(0,0,0,24,.32,.27,blue,15)
    box(0,-.18,0,24,.036,.29,gold,2)
    for(let j of [-10,-6,-2,2,6,10]){
     arch(-1.57,2,.054,1.366,false)
    }
   })
  }
  for(let x of [116,124,130])for(let z of sides)lamp(x,4.4,z*5.43,3.3,7.81,0xffc997)
 }
 function reception(){
  for(let s of sides){
   // Curved oak reference counters with separate workstations and task lighting.
   space(45,0,8.2*s,s<0?0:PI,()=>{
    for(let i=-3;i<=3;i++){
     let a=i*.219
     space(4.85*S(a),0,-3.4+4.85*C(a),a,()=>{
      box(0,.512,0,1.078,1.024,.826,walnut,1);block(0,0,.56,.446)
      box(0,1.034,0,1.198,.075,1,oak,1)
      box(0,.827,.422,1.174,.04,.026,gold,2)
      for(let j=-3;j<=3;j++)box(j*.146,.444,.421,.043,.674,.037,oak,1)
      if(i===-2||i===2)deskLamp(0,1.074,0)
      if(!i){
       plaque(0,.506,.461,1.046,.407,s<0?'借 阅':'还 书',s<0?'BORROW':'RETURN')
       book(0,1.079,0,.3,leaf)
      }
     })
    }
   })
   for(let x of [39.1,50.21,83.19,107.99]){
    space(x,0,3.78*s,0,()=>{pot(0,0,0,1.26);block(0,0,.57)})
   }
   for(let x of [52,106])space(x,0,7.84*s,0,()=>{
    cyl(0,8,0,.31,16,blue,15,14);block(0,0,.35)
    for(let y of [.26,4.95,10.35,15.75])cyl(0,y,0,.396,.32,gold,2,16)
    lantern(0,2.93,-.52*s,.96)
   })
  }
  for(let x of [52,106])for(let j=0;j<3;j++){
   space(x,j*rise,0,-PI/2,()=>{
    for(let s of sides)curve(12,f=>[s*(7.84-3.65*f*f),2.35+2.67*f,0],.137,blue,15)
    if(!j){
     for(let s of sides)bar([s*2.16,3.88,0],[s*2.16,5.31,0],.021,gold,2)
     box(0,3.93,0,5.48,.81,.182,ink,2)
     plaque(0,3.93,.099,5.32,.77,x===52?'中 庭  ·  环 形 阅 览 区':'环 形 阅 览 区',x===52?'ATRIUM    /    READING BAY':'THE READING BAY')
     space(0,3.93,-.099,PI,()=>plaque(0,0,0,5.32,.77,'穹 顶 前 厅  ·  出 口','DOME     /     EXIT'))
    }
   })
  }
 }
 // The two planted benches break up the long aisle without interrupting the view
 // along its centre line. Keep the lower branches inside the raised planters.
 function winterGarden(){
  for(let side of sides)space(side>0?60:97,0,side*3.74,side>0?0:PI,()=>{
   cyl(0,.226,0,1.76,.452,blue,15,36,1.83)
   cyl(0,.426,0,2.079,.087,oak,1,48)
   cyl(0,.607,0,1.46,.318,ink,2,44)
   cyl(0,.784,0,1.4,.044,walnut,1,44)
   for(let [h,r] of [[.14,1.82],[.49,1.92],[.647,1.471],[.773,1.43]])hoop(0,h,0,r,.026,gold,2,44)
   block(0,0,2.078)
   for(let i=0;i<12;i++)fern(1.05*S(i*PI/6),.794,1.05*C(i*PI/6),.47,6)
   curve(13,t=>[.36*S(t*6),.67+4.7*t,.16*S(PI*t)],t=>.226-.182*t,walnut,1,9)
   for(let n=0;n<12;n++){
    const a=n*2.4+.34,b=.245+.051*n,h=R(1.43,2.37),len=3.05-2.64*b
    const stem=t=>[.36*S(b*6)+S(a)*len*t,.67+4.7*b+h*t*(1.51-.51*t),.16*S(PI*b)+C(a)*len*t]
    curve(7,stem,t=>.091-.081*t,oak,1,6)
    for(let k=0;k<4;k++){
     const j=.54+.117*k,[x,y,z]=stem(j),q=a+(k%2?.83:-.83)
     const u=x+.61*S(q),v=y+R(.11,.64),w=z+.61*C(q)
     bar([x,y,z],[u,v,w],.021,walnut,1,5)
     for(let m=0;m<29;m++){
      const t=R(0,tau),l=R(.1,.75),r=R(.08,.216)
      const dx=u+l*S(t),dy=v+R(-.26,.35)-.13*l,dz=w+l*C(t)
      mat(pick([0x3a7760,0x236357,0x6e9647,0xb3b847,0x5f942f,0xd2ae45,0x94ab4d]),5)
      quad([dx-r*S(t),dy-.04,dz-r*C(t)],
           [dx-r*.48*C(t),dy+.05,dz+r*.48*S(t)],
           [dx+r*S(t),dy+R(-.093,.126),dz+r*C(t)],
           [dx+r*.48*C(t),dy+.069,dz-r*.48*S(t)])
     }
    }
   }
   for(let a of [0,PI/2,PI,PI*1.5])ball(1.574*S(a),.63,1.574*C(a),.089,.127,.089,light,7,8)
   lamp(0,3.9,0,2.31,6,0xbbe4a2)
  })
  for(let s of sides){
   for(let h of [rise,2*rise]){
    // Coffered edges integrated with the edge of the upper slabs.
    box(79,h-.195,s*8,54.17,.425,.312,blue,15)
    for(let y of [-.38,-.12,-.03])box(79,h+y,s*7.818,54.06,.051,.087,gold,2)
    for(let j=0;j<6;j++){
     const x=56.5+9*j
     space(x,h,s*8.66,0,()=>{
      for(let k of sides)curve(10,t=>[k*(4.5-1.69*t*t),-2.15+1.72*t,0],.107,leaf,15,7)
      box(0,-.572,0,9,.166,.474,walnut,1)
      box(0,-.675,0,7.92,.024,.16,light,7)
     })
    }
    // No hanging planters within a stair or landing.
    for(let [x,l] of s>0?[[56,5.88],[65,5.88],[109,1.55]]:[[49.33,1.55],[92,5.88],[102,4.21]]){
     space(x,h,s*8,s>0?PI:0,()=>{
      box(0,.245,.19,l,.353,.502,blue,15)
      box(0,.397,.198,l+.05,.041,.55,gold,2)
      for(let k=0;k<Math.floor(l/.37);k++)fern(-l/2+.21+k*.373,.401,.162,.396,5)
      for(let k of [-.29,0,.29])vines(k*l,.58,.511,R(1.18,2.56),6)
     })
    }
   }
   for(let i=0;i<6;i++)space(55.88+9.6*i,0,s*9.13,0,()=>{
    for(let j=0;j<2;j++){
     const y=rise*(j+1)
     for(let q of sides)box(q*3.69,y-.778,0,.038,1.33,.074,gold,2)
    }
   })
  }
 }
 function eaves(){
  // Scaled fins and patinated caps give the ends of the long wings a silhouette.
  for(let s of sides){
   for(let x of [36,122])space(x,0,s*32,0,()=>{
    cyl(0,8.08,0,1.02,16.23,blue,15,8)
    for(let k of [0,1,2]){
     for(let i=0;i<8;i++)space(0,k*rise,0,i*PI/4,()=>{
      box(0,2.8,1,.093,4.86,.124,gold,2)
      box(0,.22,1,.21,.34,.141,brass,2)
     })
     for(let y of [.4,4.87,5.25])cyl(0,k*rise+y,0,1.246,.188,y===4.87?gold:ink,2,8)
    }
    cyl(0,17.03,0,1.39,1.82,leaf,15,8,1.22)
    for(let i=0;i<=6;i++)cyl(0,17.86+.38*i,0,1.86-i*.237,.427,blue,15,8,1.58-i*.237)
    for(let y of [16.5,17.84,20.4])cyl(0,y,0,y>20?.39:1.72,.12,brass,2,8)
    bar([0,20,0],[0,21.9,0],.047,gold,2)
    ball(0,21.13,0,.21,.39,.21,brass,2,10)
    block(0,0,1.06)
    for(let k of [1,2])space(0,k*rise,0,0,()=>block(0,0,1.06))
   })
   for(let x of [36,122])space(x===36?35.58:122.42,0,s*(x===36?17.5:22),x===36?-PI/2:PI/2,()=>{
    const w=x===36?29:20
    for(let y of [5.12,10.52,16.22]){
     box(0,y,0,w,.267,.758,ink,2)
     box(0,y+.121,.04,w+.03,.067,.81,gold,2)
     for(let i=-4;i<=4;i++)bar([w*i/10,y-.69,-.32],[w*i/10,y-.05,.31],.059,brass,2,5)
    }
    for(let i of [-.245,0,.245]){
     box(w*i,8.02,0,.37,16.04,.526,stone,3)
     box(w*i,8.02,.279,.13,16.04,.143,leaf,15)
    }
   })
  }
 }
 push('terraces',deck)
 push('winter garden',winterGarden)
 push('corner lanterns',eaves)
 push('colonnade',facade)
 push('steps',stairs)
 push('brass & stars',tideWhale)
 push('reference desks',reception)
 for(let n=0;n<3;n++)for(let s of sides)push('rooms '+n+' '+s,()=>readingWing(n,s))
 push('bakery',coffee)
 push('summer light',ring)
 push('five readers',storyCorner)
 pane(glass)
 layer('Memory / ship',()=>space(shipX,shipH,shipZ,corner.a,ship),[shipX,shipH,shipZ],'ship')
}
