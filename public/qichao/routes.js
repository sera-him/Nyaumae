import {floorAt,lens,windowPoint,seats,body} from './pavilion-plan.js'
import {cape} from './headland.js'
import {district,tower} from './district.js'
import {quay} from './ferry.js'
import {blocks,baseZ,cageZ,PI,S,C,H,A} from './world.js'
const clips=blocks.map(([x,z,a,b,ang,y])=>[x,z,a,b,S(ang),C(ang),y<-10,x>=body.west?y:0])
// Index the walkable floor in 4 m cells. A nearby range query never scans distant houses.
const cells=new Map(), key=(x,z)=>Math.floor(x/4)+1024*Math.floor(z/4)
for(const c of clips){
 const [x,z,w,h,si,co]=c
 const u=(h?w*Math.abs(co)+h*Math.abs(si):w)+.4,v=(h?w*Math.abs(si)+h*Math.abs(co):w)+.4
 for(let i=Math.floor((x-u)/4);i<=Math.floor((x+u)/4);i++)for(let j=Math.floor((z-v)/4);j<=Math.floor((z+v)/4);j++){
  let id=key(i*4,j*4)
  if(!cells.has(id))cells.set(id,[])
  cells.get(id).push(c)
 }
}
export function deckFree(x,z){
 const r=H(x-tower,z)
 if(r>4.824||r<2.59)return false
 for(let j=0;j<8;j++){
  let a=j*PI/4
  if(H(x-tower+1.381*C(a)-3.35*S(a),z-3.35*C(a)-1.381*S(a))<.379)return false
 }
 return true
}
export function free(x,z,under=false,foot=0){
 const floor=under?0:floorAt(x,z,foot)
 if(floor===null)return false
 let inCar=H(x,z-cageZ)<2.127
 if(under){
  if(!inCar&&!(A(x)<1.36&&z<-28&&z>-35.97)&&H(x,z-baseZ)>7.27)return false
 }else if(x<29&&!quay(x,z)&&!district(x,z)&&!cape(x,z)){
 let d=H(x,z),az=A(z),ax=A(x)
 if(d<12.826&&d>11.254&&Math.min(ax,az)>1.002)return false
 if(d>15.693&&!inCar&&!(ax<1.774&&z<-14&&z>=-27.49)&&!(az<2.188&&ax<20.76)&&!(ax<2.188&&z>0&&z<20.76)&&H(ax-24,z)>5.634&&H(x,z-24)>5.634)return false
 if(d>15&&d<16.54&&!(Math.min(ax,az)<(z<-14?1.774:2.188))&&d>15.69)return false
 if((inCar||z<-25.28)&&ax>1.11&&z>-26.63)return false
 }
 for(let [X,Z,a,b,s,c,l,base] of cells.get(key(x,z))||[]){
 if(l!==under||Math.abs(floor-base)>1.5)continue
 let dx=x-X,dz=z-Z
 if(A(dx)>a+b+.4||A(dz)>a+b+.4)continue
 if(!b){if(dx*dx+dz*dz<(a+.254)**2)return false;continue}
 let u=Math.max(0,A(dx*c-dz*s)-a),v=Math.max(0,A(dx*s+dz*c)-b)
 if(u*u+v*v<.06)return false
 }
 return true
}
// name, destination coordinates, yaw, elevation angle, catalogue, focus coordinates, action, proximity
function beside(name,local,target,text,radius){
 const [x,z]=windowPoint(local),[tx,tz]=windowPoint(target)
 return [name,x,z,Math.atan2(tx-x,z-tz),-.61,0,tx,tz,text,radius]
}
export const stops=[
 ['穹顶前厅',-9.97,.12,PI/2,.153,0,0,0,'转动行星仪',3.77],
 beside('米娅的飞船',[-.47,-.83],seats.model,'查看飞船',1.67),
 ['数学庭园',-18.93,0,-PI/2,.143,5,-24,0,'旋转三叶结',5.81],
 ['北岸潜降梯',0,-24.45,0,.098,2,0,-28,'潜入观测站',4.16],
 ['深海观测舱',0,-38.1,0,.14,7,0,-46.49,'读取声呐',4.49],
 ['观星台',lens.x-.72,lens.z+1.92,.33,.072,8,lens.x,lens.z,'使用望远镜',2.45],
 ['候潮亭',0,23.99,PI,-.28,6,0,26,'翻一对航海牌',2.55],
 beside('米雅的书桌',[-3.51,-.18],seats.screen,'查看模拟记录',1.85),
 beside('立体画册',[1.23,-.11],seats.album,'看小猫发夹',1.77),
 beside('故事阅览席',[2.57,-.48],seats.shelf,'读一页书',1.77),
 ['北廊回望',0,-22.62,PI,.269,2,0,-18.7,'查阅世界档案',2.97],
 ['升降舱',0,-28,PI,.067,2,0,-28,'返回海面',4.33],
 ['潜望窗',0,-43.81,0,.122,7,0,-46.45,'读取声呐',4.49],
 ['心界终端',-3.772,-40.97,-PI/2,-.21,7,-5.42,-41,'连接心界',2.929],
 ['回声终端',3.772,-40.97,PI/2,-.21,2,5.42,-41,'读取海洋档案',2.929]
]
export const under=i=>i===4||i>=11
export function nearest(x,z,deep,foot=0){
 if(!deep&&foot>.4)return -1
 let best=-1,range=1.00001
 for(let i=0;i<stops.length;i++){
 let a=stops[i]
 if(under(i)!==deep||i===12||i===9)continue
 let d=H(x-a[6],z-a[7])/a[9]
 if(d<range){range=d;best=i}
 }
 return best
}
