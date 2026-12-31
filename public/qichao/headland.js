// A walkable L-shaped breakwater connects the real-time port, survey desk and lantern room.
export const point={x:-5,z:101,r:7.68,y:13.86}
const d=(x,z)=>Math.hypot(x-point.x,z-point.z)
export function cape(x,z){
 if(z<83.8)return ''
 if(d(x,z)<7.18)return '双岬灯塔'
 if((x>8.49&&x<11.39&&z<102.37)||(x>0&&x<=8.5&&z>99.56&&z<102.35))return '望汐长堤'
 return ''
}
export const lanternWalk=(x,z)=>d(x,z)>1.874&&d(x,z)<3.305
export const beach=[
 ['澄湾港',11.76,76,-Math.PI/2,.049],
 ['望汐长堤',9.91,86,-3.064,.09],
 ['双岬灯塔',10.84,102.19,-1.524,.384],
 ['航海图台',-5,105.1,Math.PI,-.32],
 ['塔顶环廊',point.x+3.17,101,.914,-.45,point.y],
 ['渔市',-3.48,70.34,-Math.PI/2,.147]
]
export function portAction(x,z){
 if(d(x,z)<5.9&&x>-3.2&&Math.abs(z-101)<2.1)return '登上灯塔'
 if(Math.hypot(x+5,z-106.4)<2.35)return '查阅群岛海图'
 if(x< -3&&z<84.4)return z<73.3?'看今日渔获':z>78.7?'查看冷链货单':'查阅澄湾档案'
 return ''
}
export function buildCape({layer,space,box,bar,curve,pipe,mat,quad,ball,radial,cyl,disk,hoop,wheel,block,plaque,lamp,compass,tint,R,pick,unit,grid}){
 const {sin:S,cos:C,PI,abs:A}=Math,T=2*PI
 const iron=0x1a343f,blue=0x256b76,rust=0xae3b21,red=0xe8452a,oak=0xa7623a,rope=0xd6b98a,gold=0xffc266,cream=0xffefd1,sea=0x45bebe
 const both=[-1,1]
 function roping(len){
  let n=Math.ceil(len/2.2)
  for(let j=0;j<=n;j++){
   let x=len*(j/n-.5)
   cyl(x,-.31,0,.097,2.834,iron,2,9)
   for(let y of [.11,.82,1.05])cyl(x,y,0,.121,.071,y>1?gold:oak,2,9)
   if(j)for(let h of [.99,.55])
    curve(5,t=>[x-(t*len/n),h-.32*t*(1-t),0],.034,rope,4,5)
  }
 }
 function pier(x,z,a,len){
  space(x,0,z,a,()=>{
   const n=Math.round(len/.292)
   for(let i=0;i<n;i++){
    let u=len*((i+.5)/n-.5)
    box(u,-.116,0,len/n-.014,.22,3.53,tint(oak,R(.8,1.21)),1)
    if(i%2===0)for(let s of both)cyl(u,.003,s*1.24,.037,.008,iron,2,5)
   }
   for(let s of both){
    box(0,-.47,s*1.28,len,.62,.23,iron,2)
    for(let j=0;j<len;j+=2.96){
     let p=j-len/2+.35
     cyl(p,-2.22,1.26*s,.21,3.6,blue,2,10)
     for(let y of [-2.6,-.91])cyl(p,y,1.26*s,.227,.134,iron,2,10)
     if(j+2.96<len)bar([p,-2.83,s*1.26],[p+2.96,-.5,s*1.26],.119,oak,1,6)
    }
   }
  })
 }
 function string(x,y,z,dx,dz,fall,num){
  let pt=t=>[x+t*dx,y-4*fall*t*(1-t),z+t*dz]
  curve(22,pt,.019,iron,2,5)
  for(let j=0;j<num;j++){
   const a=pt((j+.16)/num),b=pt((j+.83)/num),m=pt((j+.5)/num)
   const c=[m[0]+.16*S(j*3),m[1]-.512,m[2]+.22*C(j)]
   mat([red,cream,sea,cream,gold][j%5],4)
   quad(a,b,[c[0]+.13,c[1]+.18,c[2]+.11]);quad(a,[c[0]+.13,c[1]+.18,c[2]+.11],c)
  }
 }
 layer('Chengwan / 望汐长堤',()=>{
  pier(9.94,93.84,PI/2,17.85);pier(5.01,101,0,6.33)
  for(let [x,z,a,len] of [[11.59,93.8,PI/2,17.8],[8.29,92.11,PI/2,14.44],[6.3,102.65,0,10.56],[4.85,99.35,0,6.87]]){
   space(x,0,z,a,()=>roping(len))
  }
  for(let j=0;j<4;j++){
   let z=85+j*4.69
   for(let s of both){
    let x=9.94+s*1.66
    cyl(x,1.97,z,.068,5.05,iron,2,9,.045)
    cyl(x,4.52,z,.084,.2,gold,2,8);ball(x,4.65,z,.11,.11,.11,gold,2,8)
    if(j<3)string(x,4.39,z,0,4.69,.59,8)
    box(x,1.36,z,.24,.32,.24,0xffdf99,8);box(x,1.54,z,.298,.074,.298,blue,2)
   }
   string(8.28,4.36,z,3.32,0,.47,7)
  }
  space(9.94,3.01,84.95,PI,()=>{
   box(0,0,0,3.43,.746,.139,blue,15)
   plaque(0,0,.08,3.36,.699,'双岬灯塔','LIGHTHOUSE')
  })
  // A carved wind rose at the turn, pointing west to the lantern gallery.
  space(9.89,.023,101,0,()=>compass(1.26))
 })
 layer('Chengwan / 双岬灯塔',()=>space(-5,0,101,0,()=>{
  for(let i=0;i<71;i++){
   let a=T*i/71,D=R(7.48,9.34)
   if(S(a)>.925)continue
   space(D*S(a),R(-3.67,-3.19),D*C(a),a,()=>{
    cyl(0,0,0,R(1.41,2.36),R(1.24,4.44),pick([0x344c54,0x5b6662,0x667a77]),12,6,R(.54,1.4))
   })
  }
  cyl(0,-2,0,7.98,3.85,0x69706b,20,64,7.52)
  disk(0,0,0,7.68,0xc3a690,11,96,18)
  block(0,0,2.68)
  for(let r of [3,3.08,4.77,7.23,7.51])hoop(0,0,0,r,.027,r<5?gold:blue,2,72,5)
  radial(28,7.46,0,(i,a)=>{
   if(i===7)return
   roping(1.682)
   if(i%4===0){
    cyl(0,.88,0,.086,1.79,blue,2,8)
    cyl(0,1.89,0,.161,.343,cream,8,8)
    cyl(0,2.135,0,.247,.18,iron,2,8,.056)
    lamp(0,1.9,0,1.17,2.6)
   }
  })
  // Wraparound brass gallery supported by curved brackets.
  cyl(0,13.69,0,3.21,.308,iron,2,40,3.64)
  disk(0,point.y,0,3.64,0xca9162,10,55,12)
  radial(32,3.55,point.y,()=>{
   cyl(0,.512,0,.044,1.08,blue,2,7)
   ball(0,1.104,0,.071,.071,.071,gold,2,7)
  })
  radial(12,1.26,11.22,()=>{
   curve(8,t=>[0,2.42*t,2.07*t*t],.102,blue,2,7)
   bar([0,1.64,.06],[0,2.39,2.01],.067,iron,2,6)
  })
  for(let y of [.32,.67,1.07])hoop(0,point.y+y,0,3.55,y>1?.066:.028,gold,2,60,6)
  radial(4,1.87,0,()=>{
   for(let i=0;i<3;i++){
    let y=4.24+i*3.17,z=.26-i*.256
    cyl(0,y,z,.451,.19,iron,2,16)
    wheel(0,y,z+.12,.406,.071,gold,2,24)
    ball(0,y,z+.1,.38,.38,.13,blue,18,12)
    for(let j of both)box(j*.148,y,z+.238,.018,.713,.035,gold,2)
   }
  },PI/4)
  space(0,0,0,PI/2,()=>{
   box(0,1.23,2.439,1.89,2.54,.24,iron,2)
   for(let i=-5;i<=5;i++)box(i*.145,1.153,2.576,.136,2.302,.126,blue,1)
   for(let y of [.26,1.98])box(0,y,2.65,1.61,.126,.06,iron,2)
   ball(.61,1.16,2.73,.09,.09,.09,gold,2)
   for(let i of both)box(i*.92,1.28,2.51,.156,2.574,.39,cream,3)
   box(0,2.68,2.45,2.16,.572,.473,iron,2)
   plaque(0,2.68,2.697,2,.478,'双岬灯塔','SIGNAL STATION')
   bar([0,3.02,2.08],[0,3.02,3.5],.066,iron,2)
   cyl(0,2.89,3.45,.146,.317,gold,8,9);lamp(0,2.88,3.45,2.9)
  })
  // Survey table with a meridian cage and a blue enamel globe.
  space(0,0,5.97,PI,()=>{
   block(0,0,1.11,.54)
   for(let i of both)box(i*.918,.5,0,.16,1,.9,iron,2)
   box(0,.95,0,2.44,.162,1.085,oak,1)
   box(0,1.04,0,2.36,.038,1,blue,15)
   space(-.52,1.632,0,.68,()=>{
    ball(0,0,0,.41,.41,.41,sea,6,24)
    for(let i=0;i<4;i++)space(0,0,0,i*PI/4,()=>wheel(0,0,0,.43,.012,gold,2,28))
    for(let y of [-.22,0,.22])hoop(0,y,0,y?.37:.43,.017,gold,2,28)
    wheel(0,0,0,.549,.029,gold,2,32)
   },0,.36)
   space(.51,1.315,.19,0,()=>{
    box(0,0,0,1.16,.64,.13,iron,2)
    plaque(0,0,.08,1.129,.579,'群岛海图','ATLAS')
   },-.58)
  })
 }))
 // Two rigged longliners moored off the lee side, built around tapered hull stations.
 for(let i=0;i<2;i++){
  const pivot=i?[13.3,-3.3,115]:[24.7,-3.3,98]
  layer('Chengwan / 归港 '+i,()=>space(...pivot,i?-1.42:.33,()=>{
   const paint=i?red:blue
   for(let s of both){
    function girth(u){return Math.max(.035,1-.77*Math.pow(1-u,7)-Math.pow(u,4))}
    for(let [start,end,col] of [[-.7,.37,iron],[.37,1.03,paint],[1.03,1.21,cream]]){
     mat(col,2)
     grid(30,2,(u,v)=>{
      let y=start+v*(end-start)
      return [[s*1.53*girth(u)*(.88+.12*y),y+.538*Math.pow(u,6),12*u-6],unit([s,-.17,3*Math.pow(u,3)-3*Math.pow(1-u,6)])]
     })
    }
    mat(oak,1)
    grid(30,1,(u,v)=>[[s*1.48*girth(u)*v,1.06+.538*Math.pow(u,6),12*u-6],[0,1,0]])
    for(let j=0;j<5;j++)space(s*1.47,.68,j*1.2-3,s*PI/2,()=>wheel(0,0,0,.365,.097,iron,2,14,5))
    bar([s*1.21,1,1.82],[0,7.6,.05],.021,iron,2,5)
    bar([0,6,.1],[s*3.73,4.2,1.41],.059,cream,2)
    bar([s*1.1,1.2,-2],[s*3.73,4.2,1.41],.025,iron,2)
    string(0,7.7,.1,s*1.17,-4.55,2.4,6)
    for(let j=0;j<6;j++)ball(s*1.42,1.36,j*.49-3.87,.22,.23,.22,j%2?red:cream,4,7)
   }
   box(0,1.94,-1.63,2.51,1.82,3.3,cream,3)
   box(0,2.55,-1.61,2.6,.739,3.42,iron,18)
   box(0,2.96,-1.61,2.81,.19,3.7,paint,2)
   for(let j of [-1,0,1])box(j*1.14,2.56,.123,.082,.79,.056,cream,2)
   cyl(0,4.6,.16,.091,7.2,cream,2,8)
   cyl(0,8.3,.16,.15,.28,0xffcb87,8,8)
   bar([0,7.96,.16],[0,1.67,5.8],.021,iron,2,5)
   bar([0,7.96,.16],[0,1.67,-5.8],.021,iron,2,5)
   for(let j=0;j<4;j++)box((j%2-.5)*.96,1.39+Math.floor(j/2)*.58,2.7,.89,.544,1.476,j%2?blue:gold,0)
  }),pivot,'trawler'+i)
 }
}

// Same coordinate system as the walkable harbour. The dashed track starts at the ferry.
export function portPlan(x,z,yaw){
 let houses=''
 for(let s of [-1,1])for(let i=0;i<(s>0?6:7);i++)
  houses+='<rect x="'+(-20+i*4.1)+'" y="'+(74+14*s)+'" width="3.74" height="4.1" rx=".25" fill="#788e84"/>'
 return `<svg viewBox="-23 54 49 59" aria-label="渔市在西，泊位在东，彩旗长堤向南通往双岬灯塔">
 <defs><pattern id="tides" width="4.9" height="4.9" patternUnits="userSpaceOnUse"><path d="M0 4.9V0H4.9" fill="none" stroke="#deebef21" stroke-width=".15"/></pattern></defs>
 <rect x="-23" y="54" width="49" height="59" fill="url(#tides)"/>
 <path d="M-23 57H11.53V67H13V85H11.53V94H-23Z" fill="#36566a"/>
 <path d="M-12 67H13V85H-12Z" fill="#508389"/>
 <path d="M9.94 83V101H0" fill="none" stroke="#7c9d99" stroke-width="3.45" stroke-linejoin="round"/>
 <circle cx="-5" cy="101" r="7.64" fill="#627d76" stroke="#99aaa1" stroke-width=".4"/>
 ${houses}
 <g fill="#c8966c"><rect x="-13" y="67.5" width="6.1" height="5.3"/><rect x="-13" y="73.2" width="6.1" height="5.3"/><rect x="-13" y="78.9" width="6.1" height="5.3"/></g>
 <path d="M-6 70.4H-2V76H10V101H-1A4 4 0 0 1 -5 105" fill="none" stroke="#ffce7d" stroke-dasharray="1 .83" stroke-width=".43"/>
 <circle cx="-5" cy="101" r="2.48" fill="#cb6340" stroke="#ffdf9e" stroke-width=".45"/>
 <path d="M15 69H17L18.4 78 16 82 13.6 78Z" fill="#ffffff90"/>
 <path d="M16 71V78" stroke="#236277" stroke-width="2"/>
 <g transform="translate(${x} ${z}) rotate(${yaw*180/Math.PI})" stroke="#071b29" stroke-width=".23">
 <circle r="1.36" fill="#123444" stroke="#ffc875"/><path d="M0-2L.99 1 0 .65 -.99 1Z" fill="#ffdf91"/></g>
 </svg>`
}
