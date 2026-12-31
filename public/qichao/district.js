import {inland} from './bay-plan.js'
// A fictional extension of the shore. Metres, east +x, south +z.
export const river=-90, tower=-111, deck=15.3, bridges=[-33,0,33]
export const span=z=>z===0?3.36:2.16
export const hump=(x,z)=>Math.max(0,1-((x-river)/8)**2)*(z===0?1.28:.69)
export const stairHeight=(x,z)=>Math.abs(x-river)<8?Math.max(0,...bridges.map(v=>Math.abs(z-v)<=span(v)?hump(x,v):0)):0
export const arcades=[
 ['潮生书局','BOOKBINDERY',0x286969],
 ['海风照相馆','PORTRAITS',0x934535],
 ['九章纸铺','STATIONERY',0x2e576e],
 ['灯影戏社','THEATRE',0xb4473b],
 ['因派棋社','CHESS CLUB',0xb73a28],
 ['七月冰室','SHAVED ICE',0x247a81],
 ['远洋邮局','POST OFFICE',0x225540],
 ['栖潮商报','CITY PRESS',0x714050]
]
export const shopX=i=>-58.9-(i%4)*6.6
export const shopSide=i=>i<4?-1:1
export const shops=arcades.map(([title],i)=>({title,x:shopX(i),z:shopSide(i)*6.18}))
export const sites=[
 {title:'照海楼',action:'登楼望海',x:tower+5.59,z:0,r:3.8,id:'tower'},
 {title:'哲华讲堂',action:'看门房的便条',x:-111,z:-28,r:4.5,id:'campus'},
 {title:'深海装备站',action:'阅读下潜记录',x:-110,z:29,r:4.5,id:'research'},
 {title:'栖潮埠',action:'阅读码头告示',x:-52,z:35,r:4,id:'quay'},
 {title:'榆荫里',action:'阅读住户留言',x:-66,z:29,r:3.1,id:'lane'}
]
export function interaction(x,z){
 if(x>-47)return
 let hit,d=Infinity
 for(let a of sites){
 const r=Math.hypot(x-a.x,z-a.z)
 if(r<a.r&&r<d){hit=a;d=r}
 }
 return hit
}
export function district(x,z){
 if(x>-28.67||x<-140.3||Math.abs(z)>55.5)return inland(x,z)
 if(x>-48.44&&Math.abs(z)<2.13)return '连星桥'
 if(x>-48.44&&x<-33.5&&Math.abs(z-35)<2.1)return '栖潮埠'
 if(x>-48.44)return ''
 if(Math.abs(x-river)<6.44&&!bridges.some(v=>Math.abs(z-v)<span(v)-.35))return ''
 if(Math.abs(x-river)<7.8)return Math.abs(z)<3.36?'回澜桥':'枕河巷'
 if(x<-127)return '海城线'
 if(x<-96)return z<-16?'哲华讲堂':z>16?'深海装备站':'照海楼'
 if(Math.abs(x-shopX(0))<3.18&&Math.abs(z)>=6.18&&Math.abs(z)<14.97)return shops[z<0?0:4].title
 if(x>-55)return z>23?'栖潮埠':'临海步道'
 return Math.abs(z)<15.7?'回澜街':'榆荫里'
}
// Arrival viewpoints and interactive street plan. The tower deck is a separate walkable storey.
export const places=[
 ['回澜街',-53.65,.82,-1.555,.129],
 ['潮生书局',-58.9,-7.84,-1.48,-.24],
 ['因派棋社',-58.9,7.78,Math.PI,-.29],
 ['榆荫里',-66.5,31,.036,.045],
 ['栖潮埠',-51.8,34.94,1.94,.034],
 ['回澜桥',-90,.6,-1.55,.34],
 ['照海楼',-103.3,0,-1.57,.45],
 ['楼上望海',tower+4.4,.14,1.565,-.237,deck],
 ['哲华讲堂',-111,-24,0,.267],
 ['深海装备站',-110,25.2,Math.PI,.159],
 ['连星桥',-42,0,1.57,.2],
 ['海城线',-129,12,-.23,.238]
]

// Each shot interpolates in metres around a story landmark. The walker's state
// is restored on exit, including which floor they were exploring.
const shots=[
 ['栖潮市 · 北坡',[-360,51,-275],[-396,32,-287],[-423,5,-357]],
 ['哲华学校 · 树院',[-421,1.87,-316],[-420.82,2.36,-344],[-422,5,-365]],
 ['黄道仪',[-416,2.3,-359],[-414,1.88,-362],[-411,2.56,-365]],
 ['榆树巷 · 放学路上',[-641,6.2,-114],[-650,2.13,-131],[-650,3.2,-140]],
 ['公寓 · 两间房',[-649.69,1.51,-138.79],[-650.42,1.37,-141.05],[-650,1.14,-145.5]],
 ['德澜思拓 · 南岸',[-263,4.4,314],[-298,9.4,307],[-291,11,351]],
 ['联合阅图室',[-245.74,2.37,389.78],[-241.94,2.28,389.68],[-243,1.52,392.5]],
 ['南岸装备港',[118,28,554],[87,12,479],[37,5,509]],
 ['回澜街',[-51,1.83,.72],[-79,2.28,.27],[-101,6,0]],
 ['连星桥',[-87,29,-17],[-29,11,-8],[-8,5,-1]],
 ['星界馆 · 中庭',[45,1.89,.24],[82,3.45,.39],[103,8,.2]]
]
export const duration=shots.length*5.2
export function flyover(time){
 const i=Math.min(shots.length-1,Math.floor(time/5.2))
 const q=Math.max(0,Math.min(1,(time-i*5.2)/5.2))
 const t=.37*q+.63*q*q*(3-2*q)
 const [title,from,to,[u,v,w]]=shots[i]
 const [x,y,z]=from.map((a,j)=>a+(to[j]-a)*t)
 return {title,x,y,z,yaw:Math.atan2(u-x,z-w),pitch:Math.atan2(v-y,Math.hypot(u-x,w-z)),dark:Math.max(0,1-15*Math.min(q,1-q)),deep:0,lift:0,soundings:i===6?Math.min(1,2.2*t):0}
}

// Shared projection for a small live compass and the travel menu.
export function quayPlan(x,z,yaw,mini=false){
 const rect=(a,b,w,h,col='#728a82')=>'<rect x="'+(a-w/2)+'" y="'+(b-h/2)+'" width="'+w+'" height="'+h+'" rx=".7" fill="'+col+'"/>'
 let buildings=''
 for(let s of [-1,1]){
  for(let j=0;j<4;j++)buildings+=rect(shopX(j),s*10.7,6.21,9,'#bc9b78')
  for(let a of [-61,-76])for(let b of [22,44])buildings+=rect(a,s*b,10.5,7.8)
  for(let i=0;i<4;i++)buildings+=rect(-125,s*(6+i*14),7.5,10.5)
  buildings+=rect(-111+6*s,-39.7,6.72,14.3,'#65acab')
 }
 return `<svg aria-hidden="true" viewBox="${mini?[x-35,z-35,70,70].join(' '):'-146 -60 126 120'}" fill="none">
 <g fill="#305569" stroke="none">
 <path d="M-144-57H-96V57H-144ZM-84-57H-48V57H-84Z"/>
 <circle cx="-24" cy="0" r="6"/><circle cx="0" cy="0" r="16.3"/>
 </g>
 <path d="M-137-57V57M-133-57V57" stroke="#b0cecb" stroke-width=".59" stroke-dasharray="2 1"/>
 <path stroke="#599197" stroke-width="3.6" d="M-129-54V54M-100-54V54M-51-54V54M-83-54V54M-131 0H-5M-133-33H-49M-133 33H-50M-50 35H-33"/>
 <circle cx="-111" cy="0" r="10.51" fill="#916842" stroke="#ebcc90" stroke-width=".7"/>
 <circle cx="-111" cy="0" r="5.4" fill="#b0482c" stroke="#edc788" stroke-width=".5"/>
 <path d="M-111-51V-19M-111 19V49" stroke="#54858f" stroke-width="9"/>
 ${buildings}${rect(-110,43,19,14,'#c08054')}
 <path d="M-126 0H-24" stroke="#f6cf86" stroke-width="1.1" stroke-dasharray="2.1 1.3"/>
 <g transform="translate(${x} ${z}) rotate(${yaw*180/Math.PI})" stroke="#162638" stroke-width=".55" fill="#fcdf8c"><circle r="3" fill="#102334" stroke="#ffde8c"/><path d="M0-5.1L2.2 2.5 0 1.3 -2.2 2.5Z"/></g>
 </svg>`
}
