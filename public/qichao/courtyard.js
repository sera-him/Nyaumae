export function gardens(k){
 const {batch,space,wall,window,board,ground,slab,benches,tree,bed,box,bar,pipe,ball,grid,mat,quad,curve,cyl,
  hoop,wheel,radial,lantern,vines,block,plaque,fern,pot,lightpost,deskLamp,book,cup,stool,
  pick,tint,unit,R,duo,bone,white,dark,iron,gold,jade,blue,lamp,oak,red,walnut,roof,PI,tau,S,C,copper,parcels}=k
 const base=(name,fn)=>batch('Zhihua · '+name,()=>space(-480,0,-410,0,fn))
 function veranda(x,z,w,n){
  space(x,0,z,0,()=>{
   box(0,3.51,0,w+.62,.196,4.4,jade,2)
   box(0,3.657,0,w+.84,.107,4.61,roof,19)
   for(let s of duo){
    box(0,3.354,s*2.04,w+.64,.21,.23,oak,1)
    box(0,3.5,s*2.22,w+.81,.065,.058,gold,2)
    for(let j=0;j<=n;j++){
     const a=(j/n-.5)*w
     wall(a,1.7,s*1.82,.218,3.4,.218,walnut,1)
     box(a,.387,s*1.82,.32,.771,.32,bone,3)
     for(let t of duo)bar([a,2.56,s*1.82],[a+t*.95,3.34,s*1.82],.077,oak,1,6)
     if(s===-1&&j!==n)lantern(a+w/n/2,2.953,s*1.79,.74)
    }
   }
   for(let j=0;j<=n*6;j++)box((j/n/6-.5)*w,3.344,0,.085,.16,4.13,oak,1)
  })
 }
 function hall([name,x,z,w,d,levels],idx){
  base(name,()=>space(x+w/2,0,z+d/2,0,()=>{
   const face=idx===4?jade:idx%2?0xc86739:0xb95a38
   const h=levels*4.1+.32,L=w/2,D=d/2
   // Open the studio and institute hall on three sides, keep the upper structure intact.
   const open=idx<2||idx===4
   if(open){
    wall(0,2,-D+.16,w,4.28,.32,face,20)
    for(let s of duo){
     if(idx!==1)wall(s*(L-.18),2,0,.36,4,d,bone)
     else for(let v of duo)wall(s*(L-.18),2,v*(D-.825),.36,4,1.65,bone)
    }
    slab(0,0,w,d,0xc78c60,10)
    box(0,4.1,0,w,.29,d,0xc2a276,1)
    for(let j=0;j<Math.floor(w/3);j++)box(j*3-L+2,3.83,0,.198,.296,d,walnut,1)
    for(let j=0;j<5;j++)box((j-2)*w*.173,3.706,-1,1.75,.041,.18,lamp,7)
   }else wall(0,2,0,w,4,d,face,20)
   box(0,(h+4)/2,0,w,h-4,d,bone,3)
   for(const s of duo)space(0,0,s*D,s===1?0:PI,()=>{
    const n=Math.round(w/4)
    for(let j=0;j<=n;j++){
     const a=w*(j/n-.5),piers=j===0||j===n||j%3===0
     if(s===1&&open&&Math.abs(a)>1.05)wall(a,2.04,0,.304,4.09,.38,walnut,1)
     if(piers)box(a,h/2+.14,-.08,.664,h+.41,1.21,face,20)
     else box(a,h*.5+2,.42,.135,h-4,.54,oak,1)
     if(j===n)break
     const q=a+w/n/2
     for(let l=0;l<levels;l++){
      if(!l&&open&&s===1)continue
      window(q,2.11+l*4.1,.053,w/n-.79,2.6,iron,(l+j)%5?18:26)
      if(idx===1||idx===0&&j%3){
       for(let b of [-1,0,1])box(q+b*.92,2.12+l*4.1,.47,.085,2.65,.56,oak,1)
      }
     }
    }
    for(let l=1;l<=levels;l++){
     box(0,l*4.1,.35,w+.7,.35,1.23,bone,3)
     box(0,l*4.1-.144,.99,w+.7,.068,.15,gold,2)
    }
    if(s===1){
     box(0,3.984,1.12,9.54,.24,2.8,roof,19)
     board(0,3.442,2.22,6.1,.966,name,['INSTITUTE OF SCIENCE','OBSERVATORY OF ARTS','COMMON ROOMS','WORKSHOP','REFECTORY'][idx],idx%2?3:2)
    }
   })
   for(const s of duo)space(s*L,0,0,s*PI/2,()=>{
    for(let j=1;j<levels;j++)for(let i of [-1,0,1])window(d*i*.272,j*4.1+2,.06,d*.19,2.34)
    for(let j=0;j<8;j++)box((j-3.5)*d/9,h*.5+2,.33,.135,h-4,.41,face,20)
   })
   // Shallow, swept eaves. The ridge rises slightly at the gables.
   for(const s of duo){
    const pt=(u,v)=>[(L+1.4)*u,h+.08+1.45*(1-v)**1.6+.75*u**6*(.26+.74*v),s*(D+1.35)*v]
    mat(roof,19)
    grid(30,7,(f,t)=>[pt(2*f-1,t),unit([-.116*(2*f-1)**5,1,s*.23*(1-t)])])
    curve(28,f=>pt(f*2-1,1),.147,jade,2)
    curve(28,f=>{const [x,y,z]=pt(f*2-1,1);return [x,y+.13,z]},.04,gold,2)
    for(let v of duo)curve(8,f=>pt(v,f),.146,jade,2)
    for(let i=-8;i<=8;i++)curve(6,f=>pt(i/8,f),.051,dark,2,4)
   }
   box(0,h-.125,0,w+1.74,.36,d+1.49,walnut,1)
   if(idx===0){
    // Chalk curves and a tea cup sit inside the shaded teaching bay.
    box(0,1.856,-8.69,10.38,2.579,.18,walnut,1)
    box(0,1.85,-8.58,10.21,2.418,.079,0x1a4840,4)
    for(let j=1;j<=4;j++)curve(68,t=>[-4.65+9.3*t,1.872+.83*S(t*PI*2*j)*C(t*PI),-8.524],.011,j===3?lamp:bone,4,4)
    for(let a of [-12,-6,0,6,12])for(let b of [-2,2]){
     wall(a,.733,b,3.12,.09,1.24,oak,1)
     for(let t of duo)box(a+t*1.32,.355,b,.127,.71,1.15,dark,2)
     for(let t of duo){book(a+t*.88,.78,b,.14*t,pick([red,blue,jade]));stool(a+t*.86,b+.94,PI)}
    }
    cup(-.26,.781,2.08);deskLamp(.661,.78,2.19)
   }
   if(idx===1){
    // Rehearsal room, movable music stands and the scalloped acoustic wall.
    for(let j=-26;j<=26;j++)box(j*.65,1.9,-7.5,.43,3.77,.43+.35*S(j*.68),j%2?walnut:oak,1)
    for(let j=-4;j<=4;j++)for(let m of [0,1]){
     const a=j*2.64,b=-5.33+m*2.17
     if(!j)continue
     stool(a,b,PI)
     bar([a,0,b+.75],[a,1.11,b+.75],.027,dark,2,5)
     space(a,1.1,b+.75,0,()=>box(0,0,0,.542,.37,.048,iron,2),-.44)
    }
    k.piano(0,-5.4,0)
   }
   if(idx===4)for(let a of [-12,-8,-4,4,8,12]){
    wall(a,.726,-3,2.44,.096,1,oak,1)
    for(let s of duo){box(a+s,.367,-3,.12,.74,.82,jade,2);benches(a,-3+s, s===1?PI:0,2.33)}
   }
  }))
 }
 parcels.school.buildings.forEach(hall)
 base('garden',()=>{
  ground(60,50,120,100,0xcfc0a0,21,.009)
  ground(60,70,10,60,0xb3a796,11,.016)
  for(let s of duo){
   for(let dz of [44,88])bed(60+s*39,dz===88?89:5,35,4)
   for(let j=0;j<6;j++)tree(60+s*(9+j*8.6),90+S(j)*2,6.3+ramp(j),1)
   for(let i=0;i<6;i++)tree(60+s*55,10+i*13,7.5,1)
   for(let i=0;i<3;i++){
    const z=48+12*i,x=60+s*10
    if(i>0){tree(x,z,6+i,2,i===2?copper:undefined);bed(x,z,5,4,true)}
    if(i)benches(x-s*2.92,z, s===1?-PI/2:PI/2)
   }
   for(let j=0;j<3;j++)lightpost(60+s*5,55+j*15,PI*.5)
  }
  function ramp(i){return .91*C(i*3)}
  for(let a of [22,31,40,48,89,99])tree(a,31,6.9,1)
  veranda(28,58,40,8)
  veranda(88,63,32,6)
  // The path splits around an old camphor, with a flush stone compass in the shade.
  space(53,0,44,0,()=>{
   for(let i of [4.32,5.21,5.43])hoop(0,.023,0,i,.026,gold,2,60,4)
   cyl(0,.15,0,3.25,.3,iron,21,32)
   cyl(0,.326,0,3.12,.124,0x5c7235,25,32)
   block(0,0,3.24)
   radial(32,3.2,.44,()=>box(0,0,0,.597,.083,.56,oak,1))
   radial(14,2.2,.38,()=>fern(0,0,0,.8,10))
   tree(0,0,15.7,5)
   for(let j=0;j<9;j++){
    let a=j*2.399
    pipe([[0,1.87,0],[.75*S(a),.69,.75*C(a)],[2.05*S(a),.3,2.05*C(a)]],f=>.31-.29*f,walnut,1,7)
   }
  })
  for(let i of [-1,1]){
   wall(60+i*32.7,1.11,99.4,54.5,2.22,.46,bone)
   box(60+i*32.7,2.29,99.4,54.6,.173,.818,roof,19)
   for(let j=0;j<7;j++){
    const x=60+i*(8+j*8.35)
    wall(x,1.22,99.4,.82,2.45,.82,red,20)
    window(x+i*3,1.45,99.69,2.15,.76)
   }
   wall(60+i*5.35,2.51,98,1.19,5.02,2.53,red,20)
   box(60+i*5.35,1.997,99.31,.12,3.83,.115,gold,2)
   box(60+i*5.35,.36,98,1.49,.72,2.83,iron,21)
   lantern(60+i*4.24,3.684,99.02,1.1)
  }
  // A split arch of laminated timber over the public threshold.
  for(let j=-5;j<=5;j++){
   curve(23,f=>[60+(f-.5)*15.7,4.91+1.13*Math.pow(2*f-1,4)+.43*C(j*.38),98+.39*j],.192,j===5?gold:oak,1,6)
  }
  for(let s of duo)board(60,4.38,98+s*2.04,6.413,1.172,'哲华学校','ZHEHUA SCHOOL   /   2018',2,s===1?0:PI)
  bed(45,96.6,13,3,true);bed(76,96.6,13,3,true)
 })
}

export function courtDetails(k){
 const {batch,space,wall,board,ground,tree,bed,box,bar,pipe,ball,grid,mat,quad,curve,cyl,hoop,wheel,radial,
  lantern,vines,block,plaque,fern,pot,benches,pick,tint,unit,R,duo,bone,white,dark,iron,gold,jade,
  blue,lamp,oak,red,walnut,roof,PI,tau,S,C,copper}=k
 batch('Zhihua · orrery',()=>space(-411,0,-365,0,()=>{
  // Ecliptic dial in the eastern court. The shadow of the brass ring describes a second circle.
  cyl(0,.124,0,3.153,.253,iron,21,44)
  cyl(0,.29,0,2.836,.134,bone,3,44)
  cyl(0,.786,0,1.31,.843,jade,15,16,.814)
  cyl(0,1.275,0,1.151,.178,walnut,1,18)
  block(0,0,3.16)
  board(0,.787,1.157,1.27,.391,'黄道仪','ECLIPTIC',2)
  for(let i of [.377,.84,1.163])hoop(0,i,0,1.266-.297*i,.043,gold,2,32)
  hoop(0,.38,0,2.7,.024,gold,2,50)
  radial(48,2.51,.38,j=>box(0,0,0,.055,.028,j%4?.21:.404,iron,2))
  for(let i of duo){
   bar([i*.633,1.298,0],[i*1.751,2.83,0],.073,iron,2)
   ball(i*1.784,2.83,0,.155,.155,.155,gold,2,10)
  }
  wheel(0,2.834,0,1.78,.075,gold,2,58)
  for(let j=0;j<24;j++)bar([C(j*PI/12)*1.7,2.834+S(j*PI/12)*1.7,0],[C(j*PI/12)*1.92,2.834+S(j*PI/12)*1.92,0],.022,dark,2,4)
 }))
 batch('Zhihua · solstice',()=>space(-411,2.834,-365,0,()=>{
  for(let i=0;i<3;i++)space(0,0,0,i*.8,()=>{
   const d=1.51-.31*i
   hoop(0,0,0,d,.043,i===1?jade:gold,2,48)
   ball(d,0,0,.144,.144,.144,[red,mint(),bone][i],2,12)
  },i*.83+.4)
  function mint(){return 0x53b9b4}
  ball(0,0,0,.498,.498,.498,lamp,7,22)
  wheel(0,0,0,.77,.049,gold,2)
 }),[-411,2.834,-365],'solarDial')
 batch('Zhihua · flowering beds',()=>{
  // Rain gardens define a smaller room around the large court.
  for(const [x,z,w,d] of [[-436,-343,5,17],[-402,-339,8,7],[-393,-391,22,8],[-448,-320,27,6],[-457,-378,20,2.8],[-388,-353,24,7],[-470,-347,5,6],[-433,-360,3,13],[-410,-386,6,8],[-388,-318,24,4]]){
   bed(x,z,w,d,true)
   for(let j=0;j<7;j++)fern(x+R(-.41,.41)*w,.391,z+R(-.36,.36)*d,R(.52,.87),8)
  }
  for(let [x,z,s] of [[-420,-396,11],[-402,-390,11],[-388,-390,10],[-385,-353,8],[-436,-341,7],[-461,-320,6],[-367,-324,6]]){
   tree(x,z,s,2)
  }
  for(let j=0;j<9;j++){
   const y=-315-j*11.1
   tree(-357,y,8.9+S(j)*1.3,1)
   if(j!==4)bed(-362,y,2.79,8.7)
  }
  for(let s of duo){
   for(let j=0;j<6;j++){
    const x=-420+s*(8+j*8.74)
    tree(x,-302,7.4+2*S(j),1)
    if(j%2===0)bed(x,-302,7.33,4.67,true)
   }
   for(let i=0;i<4;i++){
    const x=-420+4.51*s,z=-326-i*5.42
    wall(x,.238,z,.384,.476,.384,iron,21)
    cyl(x,.594,z,.124,.24,lamp,7,8)
    cyl(x,.754,z,.198,.105,gold,2,8)
   }
   ground(-420+s*3.812,-335,.131,47,0xa66534,2,.033)
   ground(-420+s*4.093,-335,.42,47,0x376b6c,21,.033)
   for(let j=0;j<4;j++){
    let z=-325-j*5.31,x=-420+s*5.51
    if(s===-1||j>=1)bed(x,z,1.64,4.94)
   }
  }
  // A canvas ribbon of student work, with a different folded paper kite at each clip.
  for(let j=0;j<2;j++){
   const x=-427-j*8.6
   const at=t=>[x+t*15,6.17-1.75*S(t*PI),-344-j*9.56+1.12*t]
   curve(24,at,.022,walnut,1,4)
   for(let i=0;i<18;i++){
    let [a,h,b]=at((i+.5)/18)
    space(a,h,b,.63*S(i),()=>{
     const c=pick([red,jade,bone,0xd77e3f,0xf8bc5a])
     mat(c,4)
     quad([-.238,0,0],[0,-.56,.132],[0,0,.078])
     mat(tint(c,1.17),4);quad([0,0,.078],[0,-.56,.132],[.238,0,0])
    },S(i)*.136)
   }
   for(let t of [0,1]){
    const [a,h,b]=at(t)
    bar([a,0,b],[a,h+.23,b],.071,iron,2)
    block(a,b,.071)
    ball(a,h+.24,b,.128,.158,.128,gold,2,8)
   }
  }
 })
}
