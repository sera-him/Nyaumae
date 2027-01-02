import {chess,human} from './dimensions.js'
import {volumes} from './placements.js'
// Qichao waterfront, generated in the same coordinate system as the academy.
import {river,tower,deck,bridges,span,hump,arcades,shopX,shopSide} from './district.js'
export function buildCity({layer,space,grid,mat,quad,box,floor,disk,pipe,curve,bar,ball,hoop,wheel,radial,cyl,lamp,block,plaque,compass,fern,streetlamp,rail,tint,unit,R,pick,r}){
 const {PI,sin:S,cos:C,abs:A}=Math,T=2*PI,side=[-1,1]
 const coal=0x222b38,iron=0x2c414b,indigo=0x21435a,brick=0xb25236,cinnabar=0xbb3721,lacquer=0x803228,rust=0x8b432b,walnut=0x63342b,honey=0xffba64,gold=0xe4a245,ivory=0xfff0cc,lime=0xeedabb,silver=0xb7d4cf,sea=0x147c83,slate=0x374957,leaf=0x377050
 // 18 shop glass, 19 roof tile, 20 brick, 21 granite, 22 curtain wall, 23 paper lamp, 24 asphalt, 25 leaf, 26 glowing window.
 function fence(length,h=1,colour=iron){
  const n=Math.ceil(length/1.98)
  for(let j=0;j<=n;j++){
   let x=length*(j/n-.5)
   box(x,h*.52,0,.11,h*1.04,.11,colour,2)
   box(x,h+.05,0,.155,.066,.155,gold,2)
  }
  for(let i of [.19,.44,.71,1])box(0,h*i,0,length,i===1?.078:.032,i===1?.11:.037,i===1?gold:colour,2)
 }
 function bench(x,z,a){
  space(x,0,z,a,()=>{
   block(0,0,1,.31)
   for(let j=-2;j<=2;j++)box(0,.45,j*.123,2.03,.064,.115,rust,1)
   for(let s of side){
    box(.76*s,.22,0,.09,.45,.51,iron,2)
    bar([s*.76,.36,-.19],[s*.76,.99,-.348],.055,iron,2)
   }
   for(let j=0;j<3;j++)box(0,.62+j*.145,-.24-j*.04,2.04,.126,.06,rust,1)
  })
 }
 function paper(x,y,z,b=1,cord=.36){
  space(x,y,z,0,()=>{
   bar([0,.37,0],[0,.37+cord,0],.019,coal,2,5)
   ball(0,0,0,.328,.432,.328,0xf4401e,23,13,8)
   for(let s of side){cyl(0,s*.393,0,.168,.089,walnut,1,10);cyl(0,s*.354,0,.202,.034,honey,2,10)}
   cyl(0,-.6,0,.057,.32,0xc31e0c,4,7,.033)
   ball(0,-.464,0,.072,.079,.072,gold,2,6,4)
  },0,0,b)
 }
 function gardenBox(x,z,w,d){
  block(x,z,w*.5,d*.5)
  box(x,.227,z,w,.47,d,0xbda997,21)
  box(x,.445,z,w+.08,.11,d+.08,lime,3)
  box(x,.502,z,w-.14,.05,d-.14,0x553c2c)
  for(let i=0;i<w*d*2;i++){
   let u=x+R(.23-w/2,w/2-.23),v=z+R(.23-d/2,d/2-.23)
   ball(u,.66,v,.38,.33,.43,pick([0x3c7946,0x507339,0x73a137]),25,6,4)
   if(i%2===0)for(let j=0;j<4;j++)ball(u+R(-.27,.27),R(.86,1.08),v+R(-.27,.27),.082,.054,.079,pick([0xffae8a,0xffdd65,0xf05c75,ivory]),4,5,3)
  }
 }
 function tree(x,z,k=1,willow=false){
  block(x,z,.26*k)
  space(x,0,z,R(-PI,PI),()=>{
   pipe([[0,0,0],[.11,1.68,.03],[-.19,2.72,.13],[0,4.12,0]],f=>.229-.154*f,0x694437,1,9)
   for(let j=0;j<9;j++){
    const a=j*2.4,l=R(1.42,2.25)*(1-.45*(j/9)),y=R(3.3,4.1)+j*.215,tx=l*S(a),tz=l*C(a)
    pipe([[0,1.87+j*.22,.04],[tx*.59,y-.8,tz*.59],[tx,y,tz]],f=>.126-f*.09,walnut,1,5)
    const c=pick([0x649141,0x39804b,0x79a942,0x416f43,0x34764a])
    ball(tx,y+.18,tz,1.49,.86,1.43,c,25,7,4)
    // Angular clusters break up the silhouette without using a foliage billboard.
    for(let i=0;i<47;i++){
     const u=r()*T,t=R(-.88,1),v=Math.sqrt(1-t*t),X=tx+v*S(u)*1.54,Y=y+.24+.93*t,Z=tz+v*C(u)*1.48
     mat(tint(c,R(.65,1.4)),25)
     quad([X-.32,Y,Z+.06],[X+.03,Y+R(.04,.42),Z-.29],[X+.4,Y+.03,Z+.17],[X+.11,Y-.12,Z+.29])
    }
    if(willow&&j<6)for(let t=0;t<14;t++){
     let ax=a+R(-1.38,1.38),m=R(.8,1.44),h=R(1.76,3.518),bx=tx+m*S(ax),bz=tz+m*C(ax)
     mat(tint(c,R(.8,1.21)),25)
     grid(1,5,(u,v)=>[[bx+.33*S(3*v)+.115*u*(1-v),y+.34-h*v,bz+.15*v+.106*u*(1-v)],[S(ax),.4,C(ax)]])
    }
   }
  },0,0,k)
 }
 function bike(x,z,a,col){
  space(x,0,z,a,()=>{
   block(0,0,.94,.213)
   for(let s of side){
    let X=s*.59
    wheel(X,.357,0,.34,.031,coal,0,20,5);wheel(X,.357,0,.305,.019,silver,2,20,4)
    for(let i=0;i<7;i++)bar([X-.29*S(i*PI/7),.357-.29*C(i*PI/7),0],[X+.29*S(i*PI/7),.357+.29*C(i*PI/7),0],.006,silver,2,4)
   }
   for(let [u,v] of [[[-.59,.357,0],[-.21,.84,0]],[[-.59,.357,0],[0,.326,0]],[[0,.326,0],[-.23,.918,0]],[[0,.326,0],[.43,.779,0]],[[.59,.357,0],[.38,1.02,0]],[[-.19,.8,0],[.435,.792,0]]])bar(u,v,.029,col,2,6)
   wheel(0,.326,.04,.112,.023,iron,2,12,4)
   box(-.22,.94,0,.265,.062,.145,coal,1)
   bar([.38,1.03,-.26],[.38,1.03,.26],.031,iron,2)
   box(.681,.859,0,.328,.217,.363,0xbc885e,1)
  })
 }
 layer('Qichao / quay and stone paths',()=>{
  for(let [x,w] of [[-66,36],[-120,48]]){
   floor(x,-.018,0,w,4.41,114,0xbaad99,21,w,95)
   for(let i of side){
    const run=(u,L)=>{space(u,0,i*56,0,()=>fence(L));box(u,.037,i*56,L,.108,.41,ivory,3)}
    if(x===-120){run(-112.25,32.5)}
    else run(x,w)
   }
  }
  for(let [x,s] of [[-48,1],[-84,-1],[-96,1]]){
   const seaSide=x===-48
   for(let [a,b] of seaSide?[[-56,-2.49],[2.49,32.5],[37.5,56]]:[[-56,-35.16],[-30.84,-3.36],[3.36,30.84],[35.16,56]]){
    let z=(a+b)/2
    space(x-s*.24,0,z,PI/2,()=>fence(b-a,.92))
    box(x-s*.29,.034,z,.646,.126,b-a,0xe1d4bc,3)
   }
   for(let j=-14;j<=14;j++){
    box(x+s*.08,-1.91,j*3.94,.31,3.89,.452,slate,21)
    box(x+s*.06,-.41,j*3.94,.41,.216,.68,0xd4c7bc,21)
    if(j%2===0)space(x+s*.21,-2.26,j*3.94,s*PI/2,()=>wheel(0,0,0,.5,.139,coal,0,14,6))
   }
  }
  // Sidewalk panels, a worked stone weave and a drain on each edge of the main street.
  floor(-66,-.009,0,32,.14,6,0x8f8c86,21,32,6)
  for(let s of side){
   for(let n of [-1,1])box(-66,-.003,s*3+n*.14,32,.022,.092,slate,3)
   for(let i=0;i<80;i++)box(-50-i*.4,.002,3*s,.275,.009,.064,iron)
   for(let j=0;j<12;j++){
    const x=-51.88-j*2.61
    space(x,.006,0,PI/4,()=>box(0,0,0,.476,.01,.476,slate,21))
    space(x,.016,0,PI/4,()=>box(0,0,0,.331,.01,.331,gold,2))
   }
  }
  floor(-38.5,-.014,0,20.1,.65,5.05,0xbf966c,10,36,8)
  for(let s of side){
   space(-38.81,0,s*2.465,0,()=>rail(19.56,1.065))
   for(let j=0;j<3;j++){
    let x=-32.6-j*6.41
    cyl(x,-1.99,s*2.32,.34,4.26,slate,3,10)
    streetlamp(x,s*2.32)
   }
   box(-38.52,-.409,2.515*s,19.39,.61,.166,indigo,2)
  }
  for(let x of [-32.6,-39.01,-45.42]){
   curve(18,u=>[x,3.66+.62*S(u*PI),4.62*(u-.5)],.069,sea,2,6)
   for(let s of side)bar([x,.03,2.31*s],[x,3.66,2.31*s],.095,sea,2)
  }
  for(let [x,a,s,e] of [[-30.5,PI/2,'回澜街','QICHAO'],[-47.51,-PI/2,'星界馆','PAVILION']]){
   space(x,0,0,a,()=>{
    for(let s of side)box(2.31*s,1.903,0,.155,3.812,.169,indigo,2)
    box(0,3.59,0,4.77,.86,.26,coal,2)
    plaque(0,3.59,.139,4.67,.81,s,e)
   })
  }
  for(let z of bridges){
   const w=span(z)
   mat(0xcaba99,21)
   grid(32,8,(u,v)=>{let x=river-8+u*16;return[[x,hump(x,z),z+w*(1-2*v)],unit([.032*(x-river),1,0])]})
   for(let s of side){
    let Z=z+w*s
    mat(0xb5a087,21)
    grid(32,1,(u,v)=>{let x=river-8+u*16;return[[x,v?hump(x,z):hump(x,z)-.65-3.38*(2*u-1)**4,Z],[0,0,s]]})
    for(let h of [.37,.564,.93,-.62]){
     curve(32,u=>[river+(u-.5)*16,hump(river-8+u*16,z)+h-(h<0?3.38*(2*u-1)**4:0),Z],h<0?.187:h<.6?.049:.081,h<0?lime:h>.6?rust:iron,h<0?3:1,6)
    }
    for(let j=-8;j<=8;j++){
     let x=river+j,y=hump(x,z)
     box(x,y+.52,Z,.145,1.08,.145,lime,3);box(x,y+1.08,Z,.21,.12,.21,slate,3)
     if(!(j%4))ball(x,y+1.215,Z,.098,.14,.098,gold,2,7,5)
    }
    if(!z)for(let j of side){
     let x=river+7.6*j
     box(x,1.45,Z,.21,2.97,.21,rust,1)
     bar([x,2.87,Z],[x-j*.963,2.87,Z],.065,walnut,1,6)
     paper(x-j*.68,2.21,Z,1.08)
    }
   }
  }
  for(let x of [-82.78,-97.22]){
   for(let z of [-49,-39,-27,-17,-7,7,17,27,39,49])streetlamp(x,z)
  }
 })
 // The quay holds eight independently addressed shop houses. Local +Z faces the street.
 function sash(x,y,z,w,h,frame=walnut,k=18,bars=3){
  box(x,y,z,w,h,.138,frame,1)
  box(x,y,z+.079,w-.155,h-.169,.036,indigo,k)
  for(let j=1;j<bars;j++)box(x+w*(j/bars-.5),y,z+.112,.061,h,.049,frame,1)
  box(x,y+h*.226,z+.108,w,.062,.055,frame,1)
  box(x,y-h/2,z+.078,w+.152,.107,.324,lime,3)
 }
 function shutters(x,y,z,w,h,c){
  for(let s of side){
   box(x+s*(w/2+.21),y,z,.398,h,.096,c,1)
   for(let i=-4;i<=4;i++)box(x+s*(w/2+.207),y+h*i/10,z+.062,.332,.062,.037,tint(c,.72),1)
  }
 }
 function canopy(x,y,z,w,c){
  space(x,y,z,0,()=>{
   let n=Math.ceil(w/.34)
   for(let j=0;j<n;j++){
    let u=w*((j+.5)/n-.5),col=j%4===0?ivory:c
    box(u,0,.801,w/n,.086,1.72,col,4)
    box(u,-.113,1.631,w/n,.222,.051,col,4)
    ball(u,-.207,1.635,w/n/2,.108,.031,col,4,6,4)
   }
  },.205)
  for(let s of side)bar([x+s*(w*.5-.065),y-1.045,z],[x+s*(w*.5-.065),y-.332,z+1.56],.034,iron,2,5)
 }
 function terrace(x,y,z,w,c){
  box(x,y,z+.499,w,.18,1.159,lime,3)
  box(x,y+.98,z+1.024,w,.084,.081,c,1)
  box(x,y+.247,z+1.024,w,.136,.071,c,1)
  for(let i=0;i<=16;i++)box(x+w*(i/16-.5),y+.513,z+1.024,.059,.926,.066,c,1)
  for(let s of side){
   box(x+s*w/2,y+.98,z+.538,.067,.074,.998,c,1)
   bar([x+s*w*.41,y-.65,z],[x+s*w*.41,y-.062,z+.89],.067,c,1,5)
  }
 }
 function ac(x,y,z){
  box(x,y,z+.25,1.11,.703,.496,0xdbcdb0,3)
  for(let i=-3;i<=3;i++)box(x-.32,y+i*.069,z+.51,.313,.036,.03,slate,2)
  for(let j=1;j<=3;j++)wheel(x+.178,y,z+.51,.089*j,.026,slate,2,12,4)
  pipe([[x-.53,y,z+.135],[x-.74,y-.065,z+.136],[x-.752,y-1.11,z+.143],[x-.842,y-1.23,z]],.045,ivory,0,5)
 }
 function bookWall(w){
  box(0,1.473,0,w,2.946,.32,walnut,1)
  for(let j=0;j<6;j++){
   const y=.135+.456*j
   box(0,y,.101,w,.054,.397,rust,1)
   for(let l=-w/2+.126;l<w/2-.1;l+=.117){
    const d=R(.247,.416)
    if(r()<.084)continue
    box(l,y+.027+d/2,.2,.106,d,R(.17,.235),pick([ivory,brick,indigo,leaf,sea,gold,walnut,0x6085a5]),14)
   }
  }
 }
 function shopInside(i){
  box(0,1.98,-8.88,6.6,3.99,.25,0xe3bc86,3);block(0,-8.88,3.3,.125)
  box(0,.008,-4.33,6.53,.035,8.68,0xa56b48,10)
  for(let s of side){
   box(s*3.21,1.98,-4.47,.18,4,8.89,0xe6cfa3,3);block(s*3.21,-4.47,.09,4.45)
   box(s*2.012,1.817,0,2.557,3.64,.136,walnut,1);block(s*2.012,0,1.279,.068)
   sash(s*1.946,1.682,.06,2.077,2.337,walnut,18)
   box(s*.754,1.701,.053,.106,3.45,.268,rust,1)
   for(let z of [-2.05,-5.88]){
    box(s*1.499,3.95,z,.15,.21,4,rust,1)
    bar([s*1.5,3.94,z],[s*1.5,3.207,z],.014,coal)
    cyl(s*1.5,3.151,z,.394,.247,i?sea:brick,2,16,.09)
    ball(s*1.5,3.018,z,.188,.14,.188,honey,8,9)
    lamp(s*1.5,2.63,z,1.74,4.2,i?0x62ecff:0xffbf85)
   }
  }
  for(let z of [-1,-4,-7])box(0,3.824,z,6.38,.297,.22,walnut,1)
  if(i===0){
   space(0,0,-8.49,0,()=>bookWall(5.9));block(0,-8.49,2.95,.36)
   for(let s of side)space(s*2.73,0,-3.36,-s*PI/2,()=>{bookWall(5.26);block(0,0,2.63,.36)})
   // Binding bench with book press, loose signatures, spools and a worn leather blotter.
   box(0,.48,-6.8,4,.96,1.13,walnut,1);block(0,-6.8,2.07,.626)
   box(0,1,-6.8,4.18,.106,1.3,0xb67745,1)
   box(.33,1.06,-6.7,1.61,.022,.8,leaf,14)
   for(let j=0;j<6;j++)box(.41,1.076+j*.018,-6.65,.469,.016,.53,lime,4)
   for(let j=0;j<7;j++)cyl(.99+j*.107,1.166,-6.62,.044,.226,j%2?cinnabar:sea,4,9)
   for(let x of [-1.66,-.92])cyl(x,1.47,-6.8,.04,.89,iron,2,10)
   for(let y of [1.15,1.341,1.836])box(-1.29,y,-6.8,.92,.087,.548,iron,2)
   cyl(-1.29,1.73,-6.8,.066,.791,gold,2);bar([-1.63,2.093,-6.8],[-.96,2.093,-6.8],.043,rust,1)
   plaque(0,2.91,-8.086,3.13,.55,'旧书修补  ·  装帧','BOOK REPAIR',2)
   for(const a of volumes.filter(b=>b.room.startsWith('潮生书局 · ')))space(a.x+58.9,0,a.z+6.2,a.face,()=>{
    const h=a.y
    block(0,0,.534,.327)
    box(0,h-.066,0,1.076,.112,.622,walnut,1)
    box(0,h-.02,0,1.09,.028,.65,gold,2)
    box(0,h-.007,0,1.05,.015,.61,sea,14)
    box(0,.15,0,1,.086,.533,rust,1)
    for(let x of side)for(let z of side)cyl(x*.451,h/2,z*.227,.042,h,walnut,1,9)
    for(let x of [-.134,.134]){
     bar([x,h,-.23],[x,h+.39,-.106],.018,gold,2,6)
     box(x,h+.016,.127,.095,.039,.081,gold,2)
    }
    for(let j=0;j<3;j++)box(-.084,.233+j*.069,0,.481,.057,.37,j%2?lime:brick,14)
    // Hand-built objects on each display refer to the work beside it.
    space(.368,h,0,0,()=>{
     if(a.motif==='foam'){
      for(let j=0;j<4;j++)ball(0,.056+j*.09,0,.056,.056,.056,[honey,sea,ivory,cinnabar][j],13,10)
      wheel(0,.268,0,.117,.009,gold,2,19)
     }else if(a.motif==='stars'){
      cyl(0,.095,0,.022,.184,gold,2)
      ball(0,.21,0,.076,.076,.076,honey,8)
      for(let j=0;j<3;j++)space(0,.21,0,j*1.1,()=>wheel(0,0,0,.13,.007,gold,2,28),.36*j)
     }else if(a.motif==='stride'){
      box(0,.295,0,.106,.59,.047,ivory,4)
      for(let j=0;j<24;j++)box(-.024,.021+j*.024,.025,j%5?.045:.094,.006,.005,iron)
      box(.061,.034,.065,.118,.067,.113,brick)
     }else if(a.motif==='kiln'){
      cyl(0,.126,0,.118,.252,brick,20,10,.057);cyl(0,.301,0,.054,.122,iron,2,9)
      for(let j=0;j<4;j++)box(0,.056+j*.031,.108-j*.008,.075,.017,.015,honey,8)
     }else if(a.motif==='lattice'){
      for(let j=0;j<6;j++)space(0,.151,0,j*.443,()=>{for(let k of side)box(k*.097,0,0,.008,.232,.012,gold,2);for(let k of side)box(0,k*.11,0,.209,.013,.011,ivory)},j*.14)
     }else{
      cyl(0,.141,0,.106,.245,gold,2,16,.084)
      ball(0,.256,0,.085,.077,.087,gold,2);wheel(0,.136,.103,.043,.008,iron,2,18);ball(0,.136,.098,.04,.04,.023,sea,13)
     }
    })
   })
  }else{
   // Local +Z points out to the street. The only board stands in the middle of the room.
   const z=-3.86
   box(0,.036,z,4.46,.018,5.11,0x7b3231,4)
   for(let k of side)for(let j of [0,.078]){
    box(k*(2.16-j),.049,z,.026,.01,4.97,gold,4)
    box(0,.049,z+k*(2.49-j),4.334,.01,.026,gold,4)
   }
   const {width,depth,height,seatDistance}=chess
   block(0,z,width/2,depth/2)
   box(0,height-.049,z,width,.092,depth,walnut,1)
   box(0,height-.004,z,width+.008,.009,depth+.008,gold,2)
   for(let x of side)for(let v of side){
    const px=x*(width/2-.12),pz=z+v*(depth/2-.11)
    cyl(px,.333,pz,.045,.666,walnut,1,12,.067)
    for(let y of [.15,.58])cyl(px,y,pz,.066,.028,gold,2)
   }
   for(let k of side){
    space(k*2.908,0,z,-k*PI/2,()=>{
     box(0,1.62,0,5.86,3.24,.205,indigo,1)
     for(let j=-9;j<=9;j++)box(j*.309,1.62,.158,.034,3.21,.05,walnut,1)
     for(let j=0;j<6;j++)box(0,.17+j*.565,.192,5.86,.034,.045,rust,1)
     for(let j of [-1.77,1.77]){
      box(j,1.85,.23,.97,2.49,.06,ivory,4)
      for(let y of [.623,3.064])bar([j-.565,y,.265],[j+.565,y,.265],.042,rust,1)
      for(let t=0;t<5;t++)wheel(j,1.85,.278,.089+t*.064,.009,k>0?indigo:cinnabar,2,27)
     }
    })
    // Face the opponent across the ranks. Leave a clear aisle on each side.
    space(0,0,z+seatDistance*k,0,()=>{
     block(0,0,.254)
     cyl(0,.211,0,.192,.35,walnut,1,10,.142)
     cyl(0,human.seat-.045,0,.231,.09,k>0?leaf:brick,4)
     hoop(0,human.seat-.06,0,.232,.011,gold,2,26)
    })
   }
   space(0,0,-8.69,0,()=>{
    disk(0,0,0,.02,gold,2,8,2)
    for(let s of side)for(let j=0;j<4;j++){
     box(s*1.97,.59+j*.61,.21,1.95,.46,.395,walnut,1)
     for(let t of side)ball(s*1.97+t*.396,.59+j*.61,.432,.054,.054,.041,gold,2)
    }
    box(0,2.09,.03,2.025,2.68,.093,indigo,1)
    wheel(0,2.353,.147,.83,.042,gold,2,52)
    for(let j=-4;j<=4;j++)box(j*.148,2.358,.12,.014,1.546-A(j)*.08,.022,gold,2)
    plaque(0,1.11,.238,2.37,.546,'复合象棋','TWELVE BY TWELVE',6)
   })
   for(let i=-1;i<=1;i++){
    let x=i*.426,y=2.161+.147*A(i)
    bar([x,3.94,z],[x,y,z],.009,iron)
    cyl(x,y,z,.187,.29,sea,2,12,.075)
    ball(x,y-.151,z,.106,.093,.106,0xffda9f,8)
   }
   lamp(0,2.41,z,2.02,3.8,0xffd19e)
  }
 }
 function shophouse(i){
  const [name,sub,c]=arcades[i],h=(i%3===1?7.94:10.98)+R(-.13,.26),b=pick([0xf5dfb5,0xf1e7d7,0xffe4c9,0xe2d9c9]),open=i===0||i===4
  if(open)shopInside(i)
  else{
   box(0,2,-4.5,6.583,4,9,i%3?walnut:brick,i%3?1:20)
   block(0,-4.5,3.289,4.5)
   for(let s of side){
    sash(1.968*s,1.479,.07,2.28,2.213,walnut,18,4)
    box(.375*s,1.447,.096,.751,2.86,.208,c,1)
    box(.375*s,1.865,.212,.574,1.708,.033,indigo,18)
    box(.145*s,1.256,.26,.047,.379,.051,gold,2)
   }
  }
  box(0,4+(h-4)*.5,-4.5,6.593,h-4,9,b,i===2||i===5?20:3)
  for(let s of side){
   box(s*3.115,1.967,.162,.252,3.933,.404,walnut,1)
   box(s*3.115,.225,.162,.34,.465,.47,slate,3)
   block(s*3.115,.155,.144,.233)
   box(s*2.995,(h+4)/2,.071,.122,h-4,.122,rust,1)
   for(let j=0;j<2;j++)box(s*3.257,2.17+j*1.615,-4.51,.14,.146,8.927,c,1)
   // Courtyard facades continue around both corners.
   space(s*3.305,0,-4.51,s*PI/2,()=>{
    for(let j of [-2.21,2.21])for(let y=5.81;y<h-.63;y+=3.12)sash(j,y,0,2.07,1.912,c)
    if(open){sash(0,1.889,0,2.46,1.698,c);box(0,3.58,.043,9,.145,.27,walnut,1)}
    else for(let j of [-2.32,.15,2.57])sash(j,1.95,0,1.67,1.95,c)
   })
  }
  for(let y=5.81;y<h-.63;y+=3.12){
   for(let j of [-1.37,1.37]){
    sash(j,y,.082,1.864,2,c,i%3===0?26:18,3)
    if(i%2===1)shutters(j,y,.193,1.83,1.93,c)
   }
   box(0,y-1.43,.023,6.63,.181,.49,b,3)
   if(i%3!==1)terrace(0,y-1.14,.182,5.51,c)
   if(i%2===0)ac(i===4?2.38:-2.361,y-.677,1.047)
   if(i%3===2){
    bar([-2.67,y+.53,1.318],[2.67,y+.65,1.318],.017,iron,2,4)
    for(let j=-2;j<3;j++)box(j*.779,y+.153+j*.012,1.333,.635,.88,.044,[ivory,0x5387b6,brick,lime,0x4c887b][j+2],4)
   }
  }
  space(0,0,-9.04,PI,()=>{
   for(let y=2;y<h;y+=3.36)for(let j of side)sash(j*1.465,y,.02,1.62,1.815,iron)
   for(let s of side)cyl(s*2.69,h/2,.254,.067,h,0x878681,2,7)
   ac(1.84,3.19,.162)
  })
  box(0,h,.025,6.77,.297,.72,walnut,1)
  // Zhejiang grey tiles. End walls project above the ridge in steps.
  for(let s of side){
   space(0,h+.802,-4.489+s*2.666,0,()=>box(0,0,0,6.782,.224,5.672,slate,19),s*.344)
   for(let j=0;j<3;j++)for(let sideZ of side){
    let hh=1+j*.606
    box(s*3.214,h+hh/2-.164,-4.51+sideZ*(3.95-j*1.558),.216,hh,1.606,b,3)
    box(s*3.214,h+hh-.131,-4.51+sideZ*(3.95-j*1.558),.408,.15,1.704,slate,19)
   }
  }
  bar([-3.4,h+1.806,-4.5],[3.4,h+1.806,-4.5],.163,coal,2,9)
  for(let j=-11;j<=11;j++)bar([j*.284,h+1.869,-4.5],[j*.284,h+.036,.861],.053,slate,3,5)
  let signY=3.635
  box(0,signY,.299,6.135,.918,.247,c,1)
  plaque(0,signY,.433,5.909,.834,name,sub,2+i)
  for(let y of [3.176,4.095])box(0,y,.328,6.239,.049,.282,gold,2)
  if(i%3!==1)canopy(0,3.087,.164,5.996,c)
  else for(let j=0;j<9;j++){
   box((j-4)*.641,2.757,.302,.618,.722,.074,j%2?c:ivory,4)
   box((j-4)*.641,2.483,.35,.537,.04,.022,gold,4)
  }
  for(let s of side){
   let x=s*2.72
   bar([x,3.243,0],[x,3.243,2.14],.043,walnut,1,7)
   paper(x,2.485,1.98,.863,.504)
   if(i%3!==2){
    cyl(x,.263,.902,.281,.541,rust,3,9,.37)
    fern(x,.494,.902,.71,9);block(x,.902,.318)
   }
  }
  // Perpendicular signs, visible approaching the storefront along the street.
  if(i%4!==3){
   let x=shopSide(i)*1.99
   for(let y of [4.6,6.68])bar([x,y,.07],[x,y,2.069],.043,iron,2)
   box(x,5.6,1.766,.243,2.379,.986,c,2)
   for(let s of side)space(x+s*.127,5.6,1.766,s*PI/2,()=>plaque(0,0,0,.905,2.304,name.slice(-2),sub,12+i))
  }
  if(i===3||i===5){
   box(0,.476,1.216,3.47,.879,.773,rust,1)
   block(0,1.216,1.744,.398)
   for(let j=-3;j<=3;j++)for(let t=0;t<6;t++)ball(j*.446+t%3*.128-.13,.974,1.087+Math.floor(t/3)*.24,.105,.126,.115,i===3?honey:0xff883a,4,6,4)
  }
 }
 for(let i=0;i<8;i++)layer('Qichao / '+arcades[i][0],()=>space(shopX(i),0,6.2*shopSide(i),i<4?0:PI,()=>shophouse(i)))
 layer('Qichao / festival and street furniture',()=>{
  for(let x of [-61.8,-74.84]){
   let sag=t=>5.57-1.24*S(PI*t)
   curve(22,t=>[x+t*1.83,sag(t),12.639*(t-.5)],.021,coal,2,5)
   for(let j=0;j<9;j++){
    let t=(j+.5)/9
    paper(x+t*1.83,sag(t)-.449,12.639*(t-.5),.702,.269)
   }
  }
  for(let s of side){
   for(let x of [-54.31,-68.79,-81.42]){
    gardenBox(x,s*4.74,1.547,1.04)
    if(x!==-68.79)tree(x,s*4.74,.838)
    else streetlamp(x,s*4.74)
   }
   bike(-63.739,4.073*s,s*.187,s===1?0x24babc:0xffa718)
   bike(-76.57,4.61*s,-s*.24,s===1?brick:sea)
   bench(-56.612,s*3.89,s<0?0:PI)
   // Ceramic cables and insulators.
   for(let x of [-56,-70,-80]){
    cyl(x,4.691,s*3.88,.097,9.38,0xa69987,21,9,.063)
    block(x,s*3.88,.1)
    box(x,8.819,s*3.88,.123,.103,1.431,iron,2)
    for(let j of [-.53,0,.53])cyl(x,8.94,s*3.88+j,.066,.242,lime,3,6)
   }
   for(let j of [-.53,0,.53])for(let [a,b]of [[-56,-70],[-70,-80]])curve(13,t=>[a+(b-a)*t,9-.835*S(PI*t),s*3.88+j],.018,coal,0,4)
  }
 })
 // Sea-watch tower. A layered, curved octagon with raised hips and exposed rafters.
 function eaves(y,w,rise){
  function tile(u,v,lift=0){
   const d=w*(1-v*.54)
   return [(u-.5)*2*.414214*d,y+rise*(.73*v*v+.27*v)+(.11+.17*rise)*(2*u-1)**4*(1-.75*v)+lift,d]
  }
  radial(8,0,0,()=>{
   for(let l of [0,-.189]){
    mat(l?walnut:0x26636a,l?1:19)
    grid(16,5,(u,v)=>[tile(u,v,l),unit([-.83*(2*u-1)**3,(l?-1:1),.38+v*.5])])
   }
   for(let f of [0,.095])curve(14,u=>tile(u,f,-.056),f?.049:.106,f?gold:0x305961,2,6)
   curve(7,v=>tile(0,v,.116),.107,gold,2,7)
   for(let j=0;j<12;j++){
    if(j%2===0)curve(4,t=>tile((j+.5)/12,t,-.21),.061,brick,1,5)
    curve(5,t=>tile((j+.5)/12,t,.034),.043,0x38737a,3,4)
   }
   const [a,b,c]=tile(0,0)
   pipe([[a+.124,b-.067,c-.32],[a,b+.06,c],[a-.12,b+.335,c+.208],[a-.137,b+.723,c+.251]],t=>.13-.113*t,gold,2,7)
   ball(a,b-.243,c,.073,.087,.073,gold,2,7)
   bar([a,b-.03,c],[a,b-.523,c],.02,iron)
   cyl(a,b-.557,c,.129,.23,honey,2,8,.045)
  })
 }
 layer('Qichao / 照海楼',()=>space(tower,0,0,0,()=>{
  block(0,0,4.864)
  disk(0,.001,0,11,0x988574,21,80,8)
  compass(10.51)
  cyl(0,.36,0,5.096,.72,slate,21,16)
  cyl(0,.696,0,5.019,.188,lime,3,16)
  for(let j=0;j<4;j++){
   let y=[.79,5.02,8.72,12.18][j],w=4.29-j*.445,h=[4.23,3.7,3.46,3.12][j],roof=y+h-.69
   cyl(0,y+h/2,0,w*.98,h,cinnabar,1,16)
   radial(8,w,y,()=>{
    let L=w*.82
    box(0,h*.472,-.218,L,h*.958,.48,j?lime:rust,3)
    sash(0,h*.42,.074,L*.796,h*.582,lacquer,j%2?26:18,6)
    box(0,h*.737,.193,L,.149,.207,indigo,1)
    for(let x of [-.36,-.12,.12,.36])box(x*L,h*.797,.33,.287,.196,.537,gold,2)
    cyl(-L*.5,h/2,.061,.156,h,cinnabar,1,10)
    for(let v of [.172,h-.41])cyl(-L*.5,v,.061,.172,.113,gold,2,10)
    for(let k=0;k<3;k++)box(-L*.5,h-.998+k*.186,.353+k*.127,.356+k*.227,.141,.662+k*.411,k===1?sea:rust,1)
    if(j>0){
     box(0,.092,.35,L+1.01,.182,1.32,walnut,1)
     box(0,.86,.968,L+.842,.095,.102,brick,1)
     for(let k=-4;k<=4;k++)box((L+.75)*k/9,.457,.968,.068,.78,.08,brick,1)
    }else{
     paper(1.23,2.377,.562,.891)
     lamp(0,2.579,1.126,1.5,4.4)
    }
   })
   eaves(roof,w+1.492,j===0?1.369:1.109)
  }
  space(4.76,0,0,PI/2,()=>{
   box(0,3.689,.043,3.313,.848,.205,indigo,2);plaque(0,3.689,.154,3.213,.798,'照海楼','TIDE OBSERVATORY')
   for(let s of side){
    box(s*.416,1.59,.02,.8,3.074,.103,lacquer,1)
    wheel(s*.21,1.55,.127,.115,.029,gold,2,12)
    for(let j=0;j<4;j++)for(let k=0;k<2;k++)ball(s*(.15+k*.51),.48+j*.67,.083,.039,.045,.041,gold,2,6,4)
   }
  })
  cyl(0,deck-.208,0,5.335,.414,walnut,1,40)
  disk(0,deck+.014,0,5.304,0xb65f38,10,64,8)
  hoop(0,deck+.02,0,4.29,.027,gold,2,60,5)
  radial(16,5.174,deck,()=>fence(2.055,.986,lacquer))
  radial(8,3.35,deck,()=>{
   cyl(-1.381,1.941,0,.139,3.89,lacquer,1,10)
   box(0,3.426,0,2.888,.318,.37,sea,2)
   paper(-1.156,2.794,.317,.746)
  })
  cyl(0,deck+1.739,0,2.31,3.532,sea,18,16)
  eaves(18.974,5.38,1.983)
  cyl(0,21.038,0,2.779,.312,lacquer,1,16)
  cyl(0,21.524,0,2.21,1.05,0xffac51,23,16,1.74)
  eaves(22.014,3.237,1.632)
  cyl(0,24.05,0,1.81,1.284,sea,19,16,.489)
  bar([0,23.68,0],[0,29.217,0],.103,gold,2,8)
  ball(0,29.322,0,.163,.338,.163,honey,8,8)
 }))
 layer('Qichao / tide dial',()=>space(tower,26.3,0,0,()=>{
  for(let j=0;j<3;j++)space(0,0,0,j*PI/3,()=>wheel(0,0,0,1.74,.055,j===0?honey:gold,j===0?7:2),.38)
  hoop(0,0,0,2.277,.073,gold)
  ball(0,0,0,.63,.63,.63,0x8dfcff,8,14)
  ball(2.277,0,0,.25,.25,.25,honey,8,10)
 }),[tower,26.3,0],'spin')
 function home(x,z,a,stories,c,modern=false){
  space(x,0,z,a,()=>{
   let h=stories*3.156,w=modern?15.2:10.667,D=modern?9:7.69
   block(0,0,w/2,D/2)
   box(0,h/2,0,w,h,D,c,modern?3:20)
   box(0,h+.18,0,w+.41,.39,D+.46,lime,3)
   for(let j=0;j<stories;j++){
    let y=1.54+j*3.156
    for(let i=-1;i<=1;i++){
     let X=i*w*.302
     if(!i&&!j){
      box(0,1.358,D/2+.1,2.13,2.712,.219,sea,18)
      box(0,2.79,D/2+.645,3.292,.17,1.698,ivory,3)
      box(0,1.312,D/2+.237,.078,2.624,.084,iron,2)
     }else{
      sash(X,y,D/2+.052,modern?2.814:1.922,1.657,iron,r()>.62?26:18)
      if(j>0&&(i===0||!modern&&i===-1)&&j<5)terrace(X,y-1.274,D/2+.169,modern?4.06:2.782,iron)
      else if(i===1&&j<4)ac(X+.82,y-1.136,D/2)
     }
     box(X,y,-D/2-.047,2.168,1.82,.112,indigo,18)
    }
    for(let s of side){
     for(let i of side)box(s*(w/2+.042),y,i*D*.23,.108,1.719,1.78,indigo,r()>.68?26:18)
     box(s*(w/2+.086),y-1.451,0,.18,.153,D+.14,ivory,3)
    }
   }
   if(!modern){
    for(let s of side){
     space(0,h+1.05,s*2.08,0,()=>box(0,0,0,w+.668,.178,4.58,slate,19),s*.395)
     for(let m of side)box(s*w*.49,h+.702,m*.819,.293,1.324,1.879,c,3)
    }
    bar([-w/2,h+1.978,0],[w/2,h+1.978,0],.139,coal,3)
    cyl(-w*.326,h+2.184,0,.368,1.245,brick,20,8)
    bar([w*.331,h+1.482,0],[w*.331,h+3.862,0],.034,slate,2)
    for(let j=0;j<3;j++)bar([w*.331-.774,h+3.817-j*.213,0],[w*.331+.774,h+3.817-j*.213,0],.03,iron,2)
   }else{
    box(-w*.21,h+1.17,0,6.53,2.41,4.498,silver,3)
    for(let x of [2.44,5])cyl(x,h+1.783,0,1.082,2.769,slate,2,12)
   }
  })
 }
 for(let s of side){
  layer('Qichao / 榆荫里 '+s,()=>{
   for(let j=0;j<2;j++){
    home(-61.019-14.726*j,s*22.798,s<0?PI:0,j?3:2,j?0xe9bd86:0xe6d6bb)
    home(-62.82-13.578*j,s*44.36,s<0?0:PI,j?4:3,j?0xffcd94:0xf0dbba)
   }
   for(let j=0;j<3;j++)home(-126,s*(19.8+14.61*j),PI/2,5+j,[0xeec296,0xa5b9c0,0xffe6c9][j],false)
   for(let x of [-58,-70.217,-79]){
    for(let z of [29,37.188]){
     gardenBox(x,s*z,2.098,1.756);tree(x,s*z,.86)
    }
    bike(x+1.516,s*27.658,.23,sea)
   }
   for(let x of [-59,-65,-76])bench(x,s*37.93,s<0?0:PI)
   for(let z of [11,21,44,52]){
    gardenBox(-50.88,s*z,1.297,2.023)
    tree(-50.88,s*z,1.003,true)
    streetlamp(-48.71,s*(z-3.76))
   }
   for(let z of [11,22,42,49]){
    tree(-99.749,s*z,.909,true)
    gardenBox(-99.749,s*z,2.479,2.181)
   }
  })
 }
 layer('Qichao / 榆荫里公告栏',()=>{
  space(-66,0,28,0,()=>{
   block(0,0,1.432,.208)
   for(let s of side)box(1.32*s,1.161,0,.155,2.32,.195,walnut,1)
   box(0,1.566,0,2.72,1.533,.123,sea,1)
   box(0,2.399,0,3.106,.191,.621,slate,19)
   plaque(0,2.096,.069,2.46,.429,'榆荫里','COMMUNITY')
   for(let j=-2;j<=2;j++)box(j*.452,1.412,.069,.406,.646,.029,j%2?lime:0xe99b68,4)
  })
 })
 // Philosophy and engineering face the water across a public court.
 layer('Qichao / 哲华 · 临河讲堂',()=>space(-111,0,-30,0,()=>{
  for(let s of side){
   space(s*6.187,0,-9.68,-s*.154,()=>{
    block(0,0,3.191,7.366)
    box(0,6.18,0,6.397,12.283,14.831,0x247581,22)
    for(let j=0;j<4;j++){
     const y=3.65+j*3.28
     box(0,y-.38,0,7.737,.434,16.392,ivory,3)
     box(0,y-.106,0,7.536,.143,16.191,sea,2)
     for(let i=-3;i<=3;i++)box(i*.979,y-1.994,7.582,.11,3.1,.344,ivory,3)
    }
    for(let x of side)for(let j=0;j<14;j++){
     let z=j*1.092-7.14
     bar([x*3.509,0,z],[x*3.509,13.474,z+.67],.085,lime,3,6)
    }
    box(0,4.12,7.979,5.832,.887,.29,indigo,2)
    plaque(0,4.12,8.144,5.648,.793,s<0?'科照真学院':'观学院',s<0?'KEZHAOZHEN':'GUAN')
   })
   gardenBox(s*7.27,1.13,3.523,1.759)
   tree(s*7.27,1.13,.931)
  }
  box(0,8.42,-16.14,17.829,16.814,5.021,indigo,22)
  block(0,-16.14,9,2.519)
  for(let y of [5.34,10.87,16.74])box(0,y,-16.1,18.09,.412,5.862,ivory,3)
  box(0,8.561,-5.659,12.41,2.071,2.67,indigo,18)
  for(let y of [7.499,9.627])box(0,y,-5.659,12.641,.198,2.769,ivory,3)
  for(let x=-6;x<=6;x++)box(x,8.561,-4.28,.062,2.134,.087,gold,2)
  for(let s of side){
   curve(37,t=>[(t-.5)*22,3.46+4.87*S(t*PI),s*.64],.174,ivory,3,8)
   cyl(s*11,1.754,s*.64,.201,3.51,ivory,3,11)
   block(s*11,s*.64,.218)
  }
  for(let i=0;i<=23;i++){
   let t=i/23
   bar([(t-.5)*22,3.46+4.87*S(t*PI),-.67],[(t-.5)*22,3.46+4.87*S(t*PI),.67],.082,sea,2,7)
  }
  box(0,7.543,.658,5.808,1.313,.401,indigo,2)
  plaque(0,7.543,.866,5.613,1.208,'哲华 · 临河讲堂','RIVERSIDE LECTURE HALL')
  // A double helix. The steps compress visually at the edges.
  cyl(0,.251,-2.77,2.319,.523,lime,3,32);block(0,-2.77,2.283)
  cyl(0,.517,-2.77,2.018,.057,sea,13,32)
  for(let s of side)curve(64,t=>[1.199*s*S(t*8),.532+t*5.79,1.199*s*C(t*8)-2.77],.115,s>0?sea:gold,2,8)
  for(let j=0;j<=17;j++){
   let t=j/17,y=.532+t*5.79,x=1.199*S(t*8),z=1.199*C(t*8)
   bar([x,y,z-2.77],[-x,y,-z-2.77],.042,0x65cdd9,7,6)
  }
 }))
 function crane(x,z,a,k=1){
  space(x,0,z,a,()=>{
   block(0,0,2.02*k,1.412*k)
   for(let s of side)for(let u of side){
    bar([s*2.09,0,u*1.367],[s*.9,8.24,u*.968],.269,cinnabar,2)
    bar([s*2.09,0,u*1.367],[s*.91,4.47,-u*1.15],.105,gold,2)
   }
   box(0,4.372,0,3.655,.346,2.734,brick,2)
   box(0,8.62,0,3.655,.845,2.734,cinnabar,2)
   cyl(0,9.23,0,1.126,.487,iron,2,12)
   box(0,9.874,-1.159,2.907,1.393,4.945,gold,2)
   box(.787,10.862,.475,1.41,1.233,1.668,indigo,18)
   for(let s of side){
    bar([s*.819,10,-1.67],[s*.746,16.516,-1.782],.122,cinnabar,2)
    bar([s*.746,16.516,-1.782],[s*.918,10.5,1.178],.115,cinnabar,2)
    bar([s*.75,16.5,-1.78],[s*.875,10,-3.46],.056,coal,2,5)
    bar([s*.75,16.5,-1.78],[s*.61,14.824,9.97],.047,coal,2,5)
    for(let j of [0,1])bar([s*.617,9.972+j*1.059,1.45],[s*.617,14.584+j*1.059,12.653],.088,gold,2,6)
    for(let j=0;j<12;j++)bar([s*.617,9.972+j*.384+(j%2)*1.059,1.45+j*.933],[s*.617,10.356+j*.384+((j+1)%2)*1.059,2.383+j*.933],.057,gold,2,5)
    bar([s*.266,14.584,12.653],[s*.266,8.513,12.653],.036,coal,2,5)
   }
   box(0,14.594,12.632,1.668,.431,.48,cinnabar,2)
   box(0,8.35,12.638,1.116,.475,.4,iron,2)
   box(0,16.658,-1.77,1.665,.236,.362,honey,7)
  },0,0,k)
 }
 layer('Qichao / 德澜思拓',()=>space(-110,0,34,PI,()=>{
  block(0,-8.844,9.517,7.146)
  box(0,4.36,-8.844,19.034,8.721,14.292,0xa6bbb5,3)
  box(0,6.942,-1.572,18.923,2.09,.35,indigo,18)
  for(let x=-9;x<=9;x++)box(x,6.949,-1.344,.08,2.202,.113,ivory,3)
  for(let h of [4.84,8.42])box(0,h,-1.426,19.396,.371,1.68,sea,2)
  for(let x of [-6.4,0,6.4]){
   box(x,2.346,-1.638,5.925,4.684,.219,iron,2)
   for(let j=1;j<=19;j++)box(x,.227*j,-1.473,5.825,.028,.05,silver,2)
  }
  for(let j=0;j<9;j++){
   let x=(j-4)*2.342,y=8.522
   curve(20,t=>[x,y+2.248*S(PI*t),-1.066-15*t],.141,sea,2,6)
  }
  box(0,5.563,-.814,9.263,1.541,.213,indigo,2)
  plaque(0,5.563,-.701,9.068,1.428,'德澜思拓  ·  深海装备站','DEEP SEA RESEARCH')
  // Retired manned survey submersible on its cradle.
  block(0,2.366,3.1,1.234)
  box(0,.19,2.366,6.14,.38,2.32,slate,3)
  ball(0,1.631,2.366,3.027,1.134,1.149,0xffb51c,2,24)
  for(let x of [-1.499,1.499]){
   box(x,.579,2.366,.274,.491,2.071,iron,2)
   space(x,1.631,2.366,PI/2,()=>wheel(0,0,0,1.022,.069,iron,2,19))
  }
  cyl(0,2.937,2.366,.696,.693,ivory,2,16,.427)
  bar([.501,2.633,2.366],[.501,3.739,2.366],.048,coal,2)
  for(let x of [-1,0,1]){
   wheel(x,1.659,3.465,.306,.077,coal,2,18)
   ball(x,1.659,3.458,.297,.295,.131,0x14659c,18,14)
  }
  for(let s of side)ball(s*2.021,1.754,3.173,.149,.149,.155,0xa2eefe,8,8)
 }))
 layer('Qichao / cargo cranes',()=>{
  crane(-102,47,PI/2)
  crane(-54,50,PI/2,.88)
  for(let x of [-116,-108,-62,-73]){
   for(let n=0;n<3;n++){
    const y=1.246+(n===2?2.5:0),z=53.59-(n===1?2.954:0)
    if(n!==2)block(x,z,3.78,1.22)
    const c=pick([brick,indigo,honey,sea])
    box(x,y,z,7.56,2.482,2.441,c,2)
    for(let s of side)for(let i=0;i<20;i++)box(x+(i-9.5)*.376,y,z+s*1.211,.096,2.446,.09,c,2)
   }
  }
  floor(-40.678,-.017,35,14.94,1.095,5.18,0xbe9358,10,24,8)
  for(let s of side){
   space(-40.76,0,35+s*2.436,0,()=>fence(14.825))
   for(let j=0;j<5;j++)cyl(-46.645+3.321*j,-1.93,35+s*2.41,.192,4.36,walnut,1,10)
   streetlamp(-34.362,35+s*2.287)
  }
  space(-49.01,0,35,-PI/2,()=>{
   for(let s of side){box(s*2.344,1.87,0,.216,3.743,.215,indigo,2);block(s*2.344,0,.13)}
   box(0,3.56,0,4.989,.921,.314,coal,2)
   plaque(0,3.56,.172,4.782,.818,'栖潮埠','QICHAO WHARF')
  })
 })
 function boat(x,z,a,k){
  space(x,-3.312,z,a,()=>{
   const hull=(u,v)=>[u*11-5.5,-.65+v*1.971+.5*u**6,(.65+v*.35)*(1.78-1.736*u**4)]
   for(let s of side){
    for(let j=0;j<3;j++){
     mat([indigo,cinnabar,ivory][j],3)
     grid(12,1,(u,v)=>{let [a,b,c]=hull(u,(j+v)/3);return [[a,b,c*s],unit([u**3*.68,-.15,s])]})
    }
    for(let h of [1.34,1.862])curve(12,t=>{let [a,b,c]=hull(t,1);return [a,b+h-1.31,s*c]},.058,iron,2,5)
    for(let i=0;i<=11;i++){
     let [a,b,c]=hull(i/11,1)
     bar([a,b,s*c],[a,b+.58,s*c],.025,iron,2,5)
     if(i%2===1)wheel(a,b-.67,s*c,.275,.093,coal,0,12,5)
    }
    for(let j=0;j<3;j++)box(-2.741+j*1.111,2.628,1.243*s,.851,.833,.074,indigo,18)
   }
   mat(0x9d7952,1)
   grid(12,1,(u,v)=>{let [a,b,c]=hull(u,1);return [[a,b,c*(1-2*v)],[0,1,0]]})
   box(-5.532,.388,0,.164,1.84,3.503,sea,2)
   box(-1.631,2.326,0,3.712,2.082,2.444,ivory,3)
   box(-1.592,3.394,0,4.032,.231,2.875,sea,2)
   box(.248,2.717,0,.103,.833,2.003,indigo,18)
   cyl(-.83,4.85,0,.081,3.05,ivory,3,8)
   bar([-2.05,5.82,0],[.43,5.82,0],.06,iron,2)
   for(let s of side)bar([-.83,6.235,0],[3.903,1.789,s*.897],.02,iron,2,4)
   cyl(-3.252,4.019,0,.366,1.48,cinnabar,2,10)
   box(2.619,1.717,0,2.132,.771,2.076,0xb17849,1)
   for(let j=-2;j<=2;j++)box(2.62+j*.448,2.114,0,.074,.071,2.201,walnut,1)
  },0,0,k)
 }
 layer('Qichao / trawlers',()=>{
  boat(-39.51,41.065,0,1.097);boat(-43.25,29.55,0,.812)
  for(let [z,a] of [[-45,1],[-16,-1],[16,1],[45,-1]])boat(-90+a*1.99,z,a*PI/2,.731)
 })
 // West skyline: faceted glass, two sail-shaped towers and a sky gallery over the railway.
 layer('Qichao / western edge',()=>{
  floor(-154,-.04,0,30,5.896,199,slate,21,7,34)
  floor(-135,-.012,0,13,1.824,113,0x46474c,24,10,57)
  for(let s of side){
   for(let x of [-130.07,-140.03])box(x,.007,0,.081,.021,111,ivory,3)
   for(let j=-10;j<=10;j++)box(-134.105,.012,j*5,.135,.022,2.852,0xffc26a,4)
   for(let i=-6;i<=6;i++)box(-134.99,.012,s*6.9+i*.546,9.59,.023,.299,ivory,4)
   for(let i=0;i<4;i++){
    let z=s*(7.8+i*13.61)
    tree(-128,z,.977)
    streetlamp(-129,z+2.393)
   }
   home(-125,s*6.21,PI/2,4,0xe5c1a6)
   for(let i=0;i<3;i++)home(-149,s*(11.14+i*17.99),PI/2,5+i,0xe3ccb6,true)
  }
  for(const side of [-1,1])space(-140.79,0,side*29,PI/2,()=>{fence(44);block(0,0,22,.05)})
 })
 layer('Qichao / coastal rail',()=>{
  box(-137,9.856,0,5.545,.771,269,lime,3)
  for(let s of side){
   box(-137+s*2.643,10.264,0,.213,.839,268,silver,2)
   box(-137+s*2.757,10.065,0,.061,.134,268,sea,2)
   box(-137+s*1.046,10.292,0,.103,.153,268,iron,2)
  }
  for(let j=-7;j<=7;j++){
   let z=j*17+1
   block(-137,z,1)
   cyl(-137,2.854,z,.891,10.615,0xb2b7aa,21,9,.647)
   for(let s of side)bar([-137,7.133,z],[-137+s*2.159,9.697,z],.49,lime,3,8)
  }
 })
 layer('Qichao / 海城线',()=>{
  for(let h=-1;h<=1;h++){
   let z=10.956*h
   box(0,1.773,z,3.322,2.774,10.669,ivory,3)
   box(0,2.146,z,3.394,1.285,10.718,0x1b364e,18)
   box(0,1.322,z,3.499,.293,10.686,sea,2)
   box(0,.494,z,3.082,.676,10.365,coal,2)
   for(let s of side){
    for(let i=-4;i<=4;i++)box(1.723*s,2.136,z+i*1.119,.076,1.343,.081,sea,2)
    box(0,3.217,z+s*2.111,2.309,.391,2.83,silver,2)
    box(0,.12,z+s*3.333,2.761,.324,1.609,coal,2)
   }
  }
  for(let s of side){
   ball(0,1.588,s*16.198,1.646,1.454,1.618,ivory,3,10)
   ball(0,2.05,s*16.383,1.606,.724,1.596,indigo,18,10)
   for(let i of side)ball(i*.791,1.121,s*17.506,.191,.129,.13,honey,8,6)
  }
 },[0,0,0],'metro')
 layer('Qichao / skyline',()=>{
  for(let s of side){
   let z=s*34,x=-195,h=s>0?69:83
   block(x,z,9.4,12.3)
   function skin(t,u,rim=0){
    let a=t*T+u*.693,d=9.213*(1-.45*u*u)+rim
    return [x+S(a)*d+u*4,u*(h+6.209*S(a)),z+C(a)*d*1.311+u*u*s*6.203]
   }
   mat(0x33738a,22)
   grid(26,14,(t,u)=>[skin(t,u),unit([S(t*T+u*.693),.13,C(t*T+u*.693)])],false,true)
   for(let j=0;j<13;j++)curve(11,u=>skin(j/13,u,.189),.231,ivory,3,5)
   for(let t of [.39,.711,.968,1])curve(26,v=>skin(v,t,.146),.32,t===1?honey:silver,t===1?7:2,6,true)
   curve(38,t=>[-191+2.7*S(PI*t),24+3.1*S(t*PI),z*(1-t)],1.506,sea,18,8)
  }
 })
 for(let i=0;i<8;i++)layer('Qichao / gull '+i,()=>{
  ball(0,0,0,.101,.11,.325,ivory,3,7,4)
  ball(0,.087,.218,.096,.099,.122,ivory,3,7,4)
  for(let s of side){
   mat(0xf1f3ed,3)
   quad([0,0,-.157],[s*.452,.197,-.196],[s*.51,.212,.071],[0,0,.111])
   mat(0x81909a,3)
   quad([s*.452,.197,-.196],[s*.974,.075,-.224],[s*.51,.212,.071])
  }
 },[0,0,0],'gull'+i)
}
