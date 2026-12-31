import {parcels} from './bay-plan.js'
export const upper=20.5
export const liftX=-304,liftZ=344.38
export function skyOffice(x,z){
 if(z<346.25)return z>=343.4&&Math.abs(x-liftX)<1.027
 if(z>365.45||x< -311.36||x>-272.6)return false
 if(Math.abs(x+292)<6.35&&Math.abs(z-354)<1.41)return false
 if(z>358.71&&z<362.07&&Math.abs(x+292)<14)return false
 return true
}
export function southernPort(k){
 const {batch,space,box,block,wall,board,window,ground,slab,mat,quad,grid,tree,lightpost,along,
  bar,cyl,hoop,wheel,ball,benches,pipe,curve,book,cup,pot,bed,radial,duo,PI,tau,S,C,white,bone,dark,
  iron,walnut,oak,jade,blue,gold,red,roof,lamp,R,pick,tint,glow,plaque,unit}=k
 const signal=0xee5922,bluegrey=0x7c98aa,glass=0x22576a,yellow=0xfcad33,mint=0x6fb3ae
 function emblem(x,y,z,r){
  space(x,y,z,PI,()=>{
   for(let q of [-1,0,1])curve(35,f=>[(f-.5)*r*1.52,(.192*S(f*PI*2)+q*.245)*r,.0],.058*r,q===0?lamp:mint,7,6)
   wheel(0,0,-.054,r,.061*r,white,2,48)
  })
 }
 function consoleBank(x,y,z,l,n){
  box(x,y+.83,z,l,.155,1.3,bluegrey,2)
  box(x,y+.411,z,l*.94,.821,1.01,iron,2)
  for(let j=0;j<n;j++){
   const a=x+l*((j+.5)/n-.5)
   space(a,y+1.15,z-.214,0,()=>{
    box(0,0,0,1.86,.727,.169,0x092537,2)
    box(0,0,.094,1.776,.668,.065,0x0d344c,7)
    for(let q=0;q<3;q++)curve(32,t=>[1.641*(t-.5),.074*S(t*15+q)+.162*(q-1),.134],.008,q===1?lamp:mint,7,4)
   },-.32)
   box(a,y+.928,z+.363,.72,.044,.202,dark)
   for(let q=0;q<7;q++)box(a+.427+q*.073,y+.937,z+.396,.039,.046,.056,q===5?signal:mint,7)
  }
 }
 batch('DEL · headquarters',()=>{
  ground(-270,375,120,90,0xc7c8b7,11,-.006)
  ground(-270,363,4.6,68,0x437477,21,.023)
  ground(-270,363,.118,68,0xe5b258,2,.032)
  space(-292,0,356,0,()=>{
   // A horizontal white frame around a recessed band of sunshades; a glass lift on the north.
   box(0,12.3,0,40,16.4,20,glass,22)
   wall(0,2.05,9.83,40,4.10,.34,dark,20)
   for(let s of duo){
    wall(19.856*s,2.05,0,.288,4.1,20,glass,22)
    for(let j=0;j<=8;j++){
     const x=-20+j*5
     if(!(s===-1&&j===4))wall(x,2.04,s*9.86,.451,4.12,.438,iron,2)
     if(s===-1&&x===-10)continue
     box(x,12.26,s*10.21,.175,16.412,.49,bluegrey,2)
    }
   }
   for(let f=1;f<=6;f++){
    const y=4.1*f
    box(0,y-.143,0,40.8,.28,20.6,bone)
    if(f===6)box(0,y+.256,0,43.1,.54,23.7,white)
    for(let s of duo){
     box(20.59*s,y,0,1.606,.161,22.35,white)
     for(let v of duo)box(v*10.2,y,10.76*s,20.6,.158,1.413,white)
     if(f<5)for(let j=0;j<4;j++){
      box(0,y+.53+j*.217,s*10.45,40.32,.077,.371,s===1?bluegrey:mint,2)
     }
    }
   }
   box(0,12.187,8.421,8.34,25.93,4.919,jade,22)
   for(let s of duo){
    for(let j=0;j<19;j++)box(20.51*s,12.274,9.73-j*1.082,.987,16.422,.138,j%4?white:gold,2)
    box(17.995*s,12.804,-10.813,2.16,25.72,1.183,white)
    // angled support legs, expressed as pairs on the entrance colonnade
    for(let q of duo)bar([15*s,0,9.96*q],[17.7*s,4.02,10.08*q],.288,white,3,8)
   }
   box(3,4.58,-11.632,21.51,.425,4.86,jade,2)
   box(3,4.38,-14,21.57,.121,.148,gold,2)
   for(let j=-10;j<=10;j++)box(3+j*.97,4.327,-11.77,.108,.13,4.3,oak,1)
   board(2,3.618,-13.85,10.12,1.25,'德澜思拓','DEEP SEA  ·  OPERATIONS',2,PI)
   // The lift passes outside the envelope and never clips through the intermediate slabs.
   for(let s of duo){
    wall(-12+s*1.54,12.43,-11.61,.227,24.86,3.22,iron,2)
    box(-12+s*1.54,12.43,-13.27,.073,24.86,.083,0x76e7ec,7)
   }
   box(-12,25.34,-11.62,3.512,1.015,3.723,jade,2)
   for(let f=0;f<7;f++)box(-12,f*4.1,-13.31,3.27,.094,.119,white,2)
   box(9.63,14.237,-10.91,7.17,20.6,1.1,blue,2)
   for(let q=0;q<27;q++)box(6.217+.267*q,14.41,-11.534,.061,20.02,.18,iron,2)
   emblem(9.63,19.91,-11.84,2.63)
   // Reception floor and the exchange counter
   ground(0,0,40,20,0x98b6b4,11,.016)
   wall(0,.603,4.77,12,1.181,1.387,iron,2)
   box(0,1.247,4.77,12.2,.085,1.56,white)
   for(let i=-3;i<=3;i++)box(i*1.45,.618,4.024,.047,.978,.073,gold,2)
   board(0,2.59,9.54,7,1.48,'航次交接','DISPATCH',2,PI)
   for(let s of duo)pot(s*6.86,0,4.56,1.33)
   for(let i=-3;i<=3;i++){
    box(i*4.3,3.742,0,.104,.046,11.273,0xe4fcf9,7)
    if(i%2===0)glow(i*4.3,3.49,-1,1.02,6.81,0xd9f5ff)
   }
   // Six-storey panorama: partial-height mullions around a north-facing night watch desk.
   for(let s of duo){
    for(let j=-10;j<=10;j++)if(s!==-1||j!==-6)box(j*1.967,22.55,9.86*s,.084,4.09,.15,iron,2)
    for(let j=-4;j<=4;j++)box(s*19.77,22.55,j*2.14,.096,4.08,.102,iron,2)
    for(let i of [.14,.999]){
     if(s===1)box(0,upper+i,9.9,40,.105,.166,iron,2)
     else {box(-16.68,upper+i,-9.9,6.64,.105,.166,iron,2);box(4.71,upper+i,-9.9,30.58,.105,.166,iron,2)}
     box(s*19.79,upper+i,0,.206,.105,20,iron,2)
    }
    for(let i=0;i<2;i++)box(-5.15+i*12.36,upper+3.592,0,.211,.099,15.6,0xbfe9ec,7)
   }
   // Leave an opening in both north rails at the lift.
   consoleBank(0,upper,-2,12,5)
   for(const q of duo)consoleBank(q*7,upper,4.34,12.68,5)
   for(let j=0;j<3;j++)glow(-9+j*9,upper+3.4,0,1.14,8.6,0xf0f4ff)
   box(0,upper+3.178,0,7.2,.167,3,iron,2)
   box(0,upper+3.084,0,6.874,.068,2.711,0xd3f5ff,7)
   box(0,25.816,0,20.61,1.77,12.668,bluegrey,2)
   for(let j=0;j<=4;j++){
    cyl(-8+4*j,27.141,3,1.21,1.269,white,2,10)
    hoop(-8+4*j,27.811,3,1.047,.045,iron,2,14)
   }
   cyl(-7,30.35,0,.138,8.527,white,2,8,.084)
   ball(-7,34.699,0,.155,.268,.155,signal,8,8)
  })
  bed(-319,365,9,37,true);bed(-288,396,44,19)
  for(let j=0;j<7;j++)tree(-318,348+j*5.2,6.67,1)
  for(let j=0;j<6;j++)tree(-307+j*7.1,392,7.98,1)
  for(let side of duo){
   lightpost(-270+side*5.57,337)
   lightpost(-270+side*5.57,372)
   bed(-270+side*15,334,17,4.1,true)
  }
  wall(-249,1.32,332,14,2.64,.96,iron,21)
  board(-249,1.537,331.435,12.21,1.713,'德澜思拓   海洋研究中心','OCEAN RESEARCH   /   VISITORS',2,PI)
 })
 batch('DEL · lift',()=>space(liftX,0,liftZ,0,()=>{
  box(0,-.091,0,2.977,.216,3.17,iron,2)
  box(0,2.884,0,2.977,.161,3.17,iron,2)
  box(0,2.78,0,2.196,.067,2.28,0xf8f1dc,7)
  for(let s of duo){
   box(s*1.38,1.429,0,.081,2.879,3,bluegrey,2)
   box(s*1.301,1.062,0,.072,.084,3.02,gold,2)
  }
  for(let j=0;j<2;j++)box(0,.173+j*.915,-1.398,2.833,.102,.097,iron,2)
  box(0,.42,-1.459,2.83,.842,.084,jade,2)
  board(1.246,1.534,.72,.761,.358,'中枢','06  /  01',2,-PI/2)
 }),[liftX,0,liftZ],'towerCar')
 batch('DEL · lab',()=>space(-244,0,388.5,0,()=>{
  box(0,8.27,0,40,8.277,25,glass,22)
  for(let i=0;i<=2;i++){
   box(0,4.075+i*4.09,0,41.9,.373,26.86,bone)
   box(0,3.927+i*4.09,0,42,.123,26.95,blue,2)
  }
  for(let s of duo){
   for(let j=0;j<=16;j++){
    const x=j*2.49-19.92
    box(x,8.39,s*12.822,.2,8.37,.82,j%5?mint:iron,2)
   }
   for(let j=-7;j<=7;j++)box(s*20.314,8.39,j*1.67,.841,8.37,.15,bone)
   wall(s*19.8,2,7.268,.33,4,10.206,blue,20)
   wall(s*19.8,2,-9.5,.33,4,6,blue,20)
   for(let j of [-18,-10,10,18])wall(j,2.02,s*12,.38,4.08,.372,dark,2)
  }
  wall(0,2,12.21,40,4,.42,jade,20)
  for(let j=0;j<18;j++)box(-17+j*2,3.79,0,.17,.021,18.2,0xc6f2f1,7)
  ground(0,0,40,25,0x86a3a7,21,.032)
  board(-4,3.34,-12.74,7.68,1.158,'联合阅图室','OPEN DATA   /   SOUNDINGS',2,PI)
  board(1,2.327,11.83,8.59,1.671,'海底地形   等深线','CONTOURS   /   STUDY MODEL',2,PI)
  for(const s of duo){
   // Cabinets of cores, grouped by colour and length.
   for(let j=0;j<4;j++){
    let x=s*(7+j*3.11)
    wall(x,1.544,11.218,2.95,3.08,.778,iron,2)
    for(let f=0;f<3;f++){
     box(x,.281+f*.854,10.624,2.85,.087,.827,bone)
     for(let q=-3;q<=3;q++){
      cyl(x+q*.344,.653+f*.854,10.68,.132,.683,pick([0x855837,0xc1915d,0xdfb977,0x93795e]),21,8)
      cyl(x+q*.344,.947+f*.854,10.68,.144,.093,white,2,8)
     }
    }
   }
   benches(s*10,4,PI,4);pot(s*14,0,4,1.24)
  }
  function ht(x,z){return .501*Math.exp(-1.27*((x-.49)**2+(z+.33)**2))+.218*C(3.65*x+z)*S(3*z-.884*x)+.076*C(x*5.21+z*7.2)}
  // Layered relief table with heights plotted in local coordinates. No live geodata.
  space(1,0,4,0,()=>{
   wall(0,.489,0,4.31,.941,2.813,blue,2)
   box(0,.938,0,4.49,.115,2.933,gold,2)
   box(0,1.001,0,4.38,.072,2.89,dark)
   mat(0x3f949a,32)
   grid(76,46,(f,g)=>{
    const x=(f-.5)*4.14,z=(.5-g)*2.59
    return [[x,1.364+ht(x,z),z],unit([ht(x-.016,z)-ht(x+.016,z),.032,ht(x,z-.016)-ht(x,z+.016)])]
   })
   for(let j=0;j<=10;j++)box(-2.07+.414*j,1.058,-1.385,.027,.023,.091,white,7)
   for(let s of duo)glow(1.4*s,2.8,-.27,1.37,5,0x99e9ff)
  })
 }))
 for(let i=0;i<2;i++)batch('DEL · ship hall '+i,()=>{
  const [,a,b,w,d]=parcels.wharf.buildings[i],h=i?10.85:14.91
  const x=-170+a+w/2,z=440+b+d/2
  space(x,0,z,0,()=>{
   wall(0,h/2,0,w,h,d,i?0x7fa39e:0xd5d9c8,31)
   for(let s of duo){
    for(let j=0;j<=12;j++)box(w*(j/12-.5),h*.5,s*d*.5,.41,h+.21,.836,blue,2)
    box(0,h*.794,s*(d/2+.41),w,2.05,.18,glass,22)
    box(0,h,s*(d/2+.44),w,.351,.256,signal,2)
    for(let j=0;j<4;j++)box(w*(j/4-.375),h*.329,s*(d/2+.24),w*.193,h*.631,.455,iron,24)
   }
   const n=i?4:6
   for(let j=0;j<n;j++){
    const u=w/n,xx=-w/2+(j+.5)*u
    box(xx,h+1,0,u-.12,2,d,glass,22)
    space(xx,h+1.23,0,0,()=>box(0,0,0,u+.86,.332,d+1.35,blue,2),0,.144)
   }
   board(0,h*.8,-d/2-.748,23.3,2.76,i?'装调与备件':'水下装备检修',i?'ASSEMBLY   02':'DEEP WATER WORKS   01',2,PI)
  })
 })
 batch('DEL · working apron',()=>{
  ground(-70,510,200,140,0x8a9295,24,.002)
  ground(-82,541.5,160,55,0xb5b4a8,21,.011)
  for(let j=0;j<20;j++)box(-159+j*7.8,.035,540,.13,.01,50,gold,4)
  for(let j=0;j<31;j++){
   let x=-152+(j%9)*14.5,z=516.41+Math.floor(j/9)*4
   const c=pick([red,blue,jade,bone,iron])
   box(x,1.348,z,11.777,2.68,2.56,c,31)
   for(let s of duo)box(x+s*5.83,1.368,z,.11,2.765,2.644,bone,2)
  }
  for(let j=0;j<13;j++){
   cyl(28,.31,445+10.84*j,.41,.67,iron,2,10)
   cyl(28,.678,445+10.84*j,.52,.135,yellow,2,10)
   box(30.372,-1.424,445+10.84*j,1.253,4.18,2.918,dark,4)
  }
  // A-frame lattice cranes. Each lift line actually ends in a travelling hook.
  for(let j=0;j<2;j++)space(14,0,465+j*84,-j*.73,()=>{
   for(let s of duo){
    for(let t of duo)bar([s*4.5,0,t*4.5],[s*1.2,10,t*1.21],.717,yellow,2,7)
    box(0,.64,4.5*s,11.31,1.29,1.47,iron,2)
   }
   cyl(0,10,0,3.31,1.72,signal,2,14)
   box(-2,12,0,10.44,2.55,4.49,yellow,2)
   box(2.8,14,0,4.11,3.389,3.95,white,3)
   box(3.13,14.4,0,3.83,2.11,4,glass,22)
   for(let s of duo){
    bar([-4,12,s*1.75],[1,25,s*1.35],.266,yellow,2)
    bar([1,25,s*1.35],[32,32,s],.066,iron,2)
    bar([1,25,s*1.35],[-9,14,s],.072,iron,2)
    for(let d of [0,2.44])bar([2,14+d,s*1.67],[32,30+d,s],.247,yellow,2)
    for(let i=0;i<14;i++){
     const p=q=>[2+30*q/14,14+16*q/14+(q%2)*2.44,s*(1.67-q*.67/14)]
     bar(p(i),p(i+1),.135,signal,2,6)
    }
    bar([32,32,s],[32,13.74,s*.28],.054,dark,2,5)
   }
   box(-8,12.01,0,5,5.48,6.14,iron,2)
   box(32,13.73,0,1.04,1.143,.92,yellow,2)
   wheel(32,12.702,0,.536,.126,dark,2,14,5)
  })
 })
 // Supply vessel, 86 metres overall. Cross-sections narrow into a flared bow.
 batch('DEL · vessel',()=>space(49,-3.3,508,0,()=>{
  const stations=[[-43,.01,7.36],[-40,3.54,6.83],[-32,7.58,5.6],[-21,9,5.1],[12,9,4.91],[35,8.53,4.8],[43,6.89,4.8]]
  for(let i=1;i<stations.length;i++){
   const [z,x,h]=stations[i-1],[Z,X,H]=stations[i]
   mat(0xb3bfb3,24);quad([-x,h,z],[x,h,z],[X,H,Z],[-X,H,Z])
   for(let s of duo){
    for(const [a,b,m,n,c] of [[-2,.74,.65,.89,red],[.74,1.1,.89,.91,white],[1.1,3.6,.91,.99,blue],[3.6,4,.99,1,gold],[4,null,1,1,jade]]){
     mat(c,2);quad([x*s*m,a,z],[X*s*m,a,Z],[X*s*n,b??H,Z],[x*s*n,b??h,z])
    }
    for(let dy of [.39,1.06])bar([s*x,h+dy,z],[s*X,H+dy,Z],.054,white,2,5)
    bar([s*x,h,z],[s*x,h+1.086,z],.051,white,2,5)
   }
  }
  box(0,2.46,42.92,13.819,4.91,.191,blue)
  for(let i=0;i<3;i++){
   let y=6.37+i*3.175,w=i===2?16.31:14.641
   box(0,y,-12,w,3.236,14.185,white)
   box(0,y+1.69,-12,w+1.26,.34,15.513,bone,3)
   for(let s of duo)for(let j=-3;j<=3;j++){
    box(s*w/2,y+.32,-12+j*1.946,.27,i===2?1.677:.945,i===2?1.618:1.346,blue,18)
    box(j*1.953,y+.34,-12+s*7.09,1.625,1.321,.226,glass,18)
   }
  }
  for(let s of duo){
   cyl(s*5,9.1,0,.963,7.86,signal,2,12)
   cyl(s*5,13.41,0,1.037,1.543,iron,2,12)
   ball(s*4.7,16.145,-13,1.61,1.61,1.61,white,3)
   for(let j=0;j<8;j++)space(s*9.12,3.2,-22+j*7,PI/2,()=>wheel(0,0,0,.85,.198,dark,4,14))
  }
  for(let j=0;j<5;j++){
   box(0,15.45+j*1.38,-11,9.556-j*1.615,.15,.49,bone,2)
   for(let s of duo)bar([s*(4-j*.71),15.45+j*1.38,-11],[s*(3.28-j*.71),16.83+j*1.38,-11],.124,bone,2)
  }
  cyl(0,20,-11,.183,10,iron,2,8,.074)
  for(let j=0;j<3;j++)box(0,6.35,9+j*3.01,12.1,2.819,2.668,j===1?red:jade,31)
  for(let s of duo)bar([s*6,4.73,32],[s*5,15,35],.563,yellow,2)
  box(0,15,35,11.38,1.294,1.89,yellow,2)
 }),[49,-3.3,508],'supply')
 // The quiet side of the harbour. A pile-supported timber walk leaves a clear
 // gap before the industrial quay. Three little shelters frame views of the cranes.
 batch('DEL · observation pier',()=>{
  const {railLine}=k
  box(-76.5,-.31,423,188,.54,5.28,bone,3)
  box(22.62,-.31,423,10.26,.54,10.26,bone,3)
  const timber=0xbc8253
  ground(-76.5,423,188,5.24,timber,1,.019)
  ground(22.62,423,10.25,10.25,timber,1,.019)
  for(let q of duo){
   const z=423+2.5*q
   railLine([-170,z],[17.62,z],1.03)
   railLine([17.62,z],[17.62,423+5*q],1.03)
   railLine([17.62,423+5*q],[27.62,423+5*q],1.03)
   box(-76.4,.024,z-.65*q,187.65,.014,.091,gold,2)
   box(-76.4,-.33,z+.16*q,187.78,.29,.09,jade,2)
   for(let j=0;j<24;j++){
    const x=-168+j*7.91
    cyl(x,-2.97,423+q*1.91,.383,5.41,iron,21,8)
    bar([x,-2.62,423+q*1.91],[x+3,-.46,423+q*1.91],.136,blue,2)
    if(j%4===1&&q<0)lightpost(x,z+.45,PI)
    if(j%4===3&&q>0){
     wheel(x,.67,z-.08,.364,.085,signal,2,24)
     for(let a=0;a<4;a++)ball(x+.364*C(a*PI/2),.67+.364*S(a*PI/2),z-.08,.097,.101,.099,white,3,6,4)
    }
   }
   for(let x of [18.6,26.6])cyl(x,-2.99,423+q*4,.52,5.54,iron,21,10)
  }
  railLine([27.62,418],[27.62,428],1.03)
  for(let x of [-135,-71.7,-8.4]){
   space(x,0,423,0,()=>{
    for(let q of duo){
     for(let j of duo){
      const u=q*4.47
      wall(u,1.64,j*2.117,.16,3.28,.16,jade,2)
      bar([u,2.04,j*2.117],[u-1.51*q,3.32,j*2.117],.074,bone,2)
     }
     curve(16,t=>[10.2*t-5.1,3.265+.61*S(t*PI),q*2.13],.109,gold,2,6)
    }
    for(let j=0;j<=30;j++){
     const h=.61*S(PI*j/30)
     box(10.2*j/30-5.1,3.36+h,0,.217,.104,5.87,j%4?white:mint,2)
    }
    benches(0,-1.85,0,4.21)
    board(0,3.21,-2.114,3.1,.514,'观船堤','EAST BREAKWATER',2)
   })
  }
  benches(20.56,418.77,0,3.77)
  // Twin objective tubes, brass lens rings, eyecups, grips and a pan hinge.
  space(23.36,0,424.52,.345,()=>{
   block(0,0,.36)
   cyl(0,.067,0,.395,.142,iron,2,16,.31)
   cyl(0,.689,0,.147,1.19,jade,2,18,.102)
   for(let h of [.16,1.06,1.195])cyl(0,h,0,.16,.04,gold,2,16)
   box(0,1.31,0,.421,.196,.21,bone,2)
   for(let s of duo){
    box(s*.18,1.436,0,.069,.325,.13,iron,2)
    bar([s*.157,1.55,0],[s*.251,1.55,0],.063,gold,2,12)
    bar([s*.25,1.55,0],[s*.298,1.34,-.154],.031,iron,2)
    bar([s*.298,1.34,-.154],[s*.298,1.23,-.186],.043,dark,4)
    space(s*.076,1.55,0,0,()=>{
     bar([0,0,-.213],[0,0,.245],.071,bone,2,16)
     bar([0,0,-.28],[0,0,-.155],.048,dark,4,16)
     bar([0,0,.144],[0,0,.27],.078,jade,2,16)
     for(let dz of [.17,.26,-.211])wheel(0,0,dz,.076,.009,gold,2,18,5)
     ball(0,0,.269,.062,.062,.009,blue,18,12,6)
    },-.099)
   }
  })
 })
}
