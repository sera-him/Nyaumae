// Local metric survey, +X east and +Z south. Paths are walking lines, not camera jumps.
export const nodes={
 west:[-140,0],
 north:[-133,-55],
 south:[-133,55],
 station:[-133,0],
 lecture:[-111,-28],
 gear:[-110,29],
 bridge:[-90,0],
 post:[-72,4],
 paper:[-72,-4],
 book:[-59,-7.75],
 chess:[-59,7.75],
 street:[-54,0.75],
 old:[-66,29],
 link:[-42,0],
 atrium:[-10,0],
 port:[11.75,24],
 door:[37,0],
 coffee:[103,11],
 window:[124,3],
 paperwork:[122,0],
 shelf:[130,4],
 bench:[124,5],
 telescope:[23,0],
 light:[-120,0],
 home:[-650,-135],
 yard:[-650,-70],
 piano:[-520,-70],
 garden:[-420,-70],
 canopy:[-270,-70],
 lane:[-650,0],
 store:[-520,0],
 cross:[-420,0],
 westSq:[-270,0],
 flat:[-270,55],
 commons:[-420,-185],
 school:[-420,-310],
 glass:[-420,-354],
 studio:[-390,-373],
 lab:[-450,-384],
 schoolEast:[-360,-356],
 small:[-831,-135],
 play:[-831,-70],
 press:[-831,0],
 impact:[-831,170],
 park:[-650,170],
 square:[-420,170],
 valley:[-270,170],
 clinic:[-537,170],
 regatta:[-270,255],
 delan:[-270,330],
 command:[-292,356],
 data:[-242,388],
 apron:[-195,385],
 load:[-170,548],
 jetty:[30,510],
 city:[-1010,0],
 green:[-1010,-360],
 new:[-810,-360],
 works:[-735,490],
 dining:[-388,-334],
 lot:[-794,155],
 bus:[-400,255],
 sea:[-138,170],
}
export const paths=[
 ['west','station',[[-134.25,-0.5]],'walked'],
 ['north','station',[],'walked'],
 ['south','station',[],'walked'],
 ['station','lecture',[[-129,-12],[-121.75,-14.25]],'walked'],
 ['station','gear',[[-129,12],[-121.75,14.25]],'walked'],
 ['station','light',[],'walked'],
 ['light','bridge',[[-113,5],[-109.25,5.25]],'walked'],
 ['bridge','post',[],'walked'],
 ['post','street',[[-70,3.5]],'walked'],
 ['post','chess',[[-70,3.5],[-61.75,3.25],[-59.25,6]],'walked'],
 ['post','paper',[],'walked'],
 ['bridge','paper',[],'walked'],
 ['paper','book',[[-70,-3.5],[-61.75,-3.25],[-59.25,-6]],'walked'],
 ['book','street',[[-57.75,-3]],'walked'],
 ['chess','street',[[-58,3.25]],'walked'],
 ['old','street',[[-58.5,30.25],[-56.5,30.25],[-55.25,27.75],[-53.25,5],[-53.25,1.5]],'walked'],
 ['street','link',[],'walked'],
 ['link','atrium',[[-24.25,2.25],[-13.75,1.75],[-13.12,.88]],'walked'],
 ['atrium','telescope',[[-2.5,1],[-0.75,2.25],[4.25,2],[6,0.5]],'walked'],
 ['telescope','door',[],'walked'],
 ['atrium','port',[[-13.4,.92],[-11.5,7],[5.25,22.25]],'walked'],
 ['door','coffee',[[86.75,3],[95,11],[96,11.25]],'walked'],
 ['door','paperwork',[],'walked'],
 ['coffee','paperwork',[[113.25,4]],'walked'],
 ['paperwork','window',[],'walked'],
 ['window','shelf',[[128.5,4.25]],'walked'],
 ['window','bench',[],'walked'],
 ['school','dining',[[-420,-321.6],[-405,-321.6]],'proposed'],
 ['impact','lot',[],'proposed'],
 ['city','press',[],'proposed'],
 ['press','lane',[],'proposed'],
 ['lane','store',[],'proposed'],
 ['store','cross',[],'proposed'],
 ['cross','westSq',[],'proposed'],
 ['westSq','west',[],'proposed'],
 ['small','play',[],'proposed'],
 ['play','press',[],'proposed'],
 ['press','impact',[],'proposed'],
 ['impact','park',[],'proposed'],
 ['park','clinic',[],'proposed'],
 ['clinic','square',[],'proposed'],
 ['square','valley',[],'proposed'],
 ['valley','sea',[],'proposed'],
 ['small','home',[[-677,-135],[-669,-130],[-652,-130]],'proposed'],
 ['home','yard',[],'proposed'],
 ['yard','lane',[],'proposed'],
 ['lane','park',[],'proposed'],
 ['school','commons',[],'proposed'],
 ['commons','garden',[],'proposed'],
 ['garden','cross',[],'proposed'],
 ['cross','square',[],'proposed'],
 ['westSq','flat',[],'proposed'],
 ['flat','valley',[],'proposed'],
 ['valley','regatta',[],'proposed'],
 ['regatta','delan',[],'proposed'],
 ['canopy','westSq',[],'proposed'],
 ['flat','south',[],'proposed'],
 ['piano','store',[],'proposed'],
 ['regatta','bus',[],'proposed'],
 ['green','new',[],'proposed'],
 ['city','green',[],'proposed'],
 ['new','small',[],'proposed'],
 ['delan','command',[[-270,341],[-292,341]],'proposed'],
 ['glass','studio',[],'proposed'],
 ['studio','schoolEast',[[-370,-373],[-365,-366]],'proposed'],
 ['school','glass',[],'proposed'],
 ['data','apron',[],'proposed'],
 ['play','yard',[],'covered'],
 ['yard','piano',[],'covered'],
 ['piano','garden',[],'covered'],
 ['garden','canopy',[],'covered'],
 ['canopy','north',[],'covered'],
 ['lab','glass',[[-450,-380],[-425,-380]],'proposed'],
 ['yard','west',[[-521,-41],[-420,-29],[-270,-15]],'proposed'],
 ['delan','data',[[-270,371],[-256,371]],'proposed'],
]
export const parcels={
 school:{"rect":[-480,-410,120,100],"buildings":[["科照真学院",8,8,44,18,4],["观学院",72,29,36,16,3],["合班楼",9,64,34,16,3],["共享工坊",9,35,32,18,2],["会客与食堂",76,68,32,15,2]]},
 office:{"rect":[-330,330,120,90],"buildings":[["总部与调度",18,16,40,20,6],["岸上研发与资料",66,46,40,25,3]]},
 wharf:{"rect":[-170,440,200,140],"buildings":[["水下装备检修",8,8,96,54,1],["装调与备件",114,8,60,42,1]]},
}
// The shore bends west above the service harbour. The 57 m seam coincides with the old quay.
export const seaWall=[[-492,-94],[-410,-94],[-301,-115],[-138,-115],[-70,-113],[-57,-113],[57,-113],[190,-113],[257,-126],[342,-150],[406,-170],[440,-170],[440,30],[580,30],[580,-165],[645,-165]]
export function coastX(z){
 for(let i=1;i<seaWall.length;i++){
  let [a,x]=seaWall[i-1],[b,y]=seaWall[i]
  if(z>=a&&z<b)return x+(y-x)*(z-a)/(b-a)
 }
 return -1500
}
export function inland(x,z){
 // The piled public pier crosses open water. It never meets the service apron.
 if((x>=-172&&x<=17.53&&Math.abs(z-423)<2.46)||
    (x>17.53&&x<27.47&&Math.abs(z-423)<4.95))return '南岸装备港 · 观船堤'
 if(z<=-490||z>=641||x<=-1090||x> -139&&Math.abs(z)<=55.5||x>-128.6&&Math.abs(z)<57.1)return ''
 if(x>coastX(z)-1||z>438.9&&z<581&&x>-171)return ''
 if(z<-410&&x< -120)return '北岸 · 沿河步道'
 if(z<=-308&&x>=-482&&x<=-358){
  if(z< -382&&x< -427)return '哲华 · 科照真学院'
  if(z<-364&&x>-409)return '哲华 · 观学院'
  if(z>-347&&x>-405)return '哲华 · 小食堂'
  return '哲华学校 · 树院'
 }
 if(x>-332&&x<-206&&z>329&&z<423)return x>-268&&z>371?'德澜思拓 · 联合阅图室':'德澜思拓 · 总部'
 if(z>415&&z<437&&x>-205)return '南岸装备港 · 观船堤'
 if(z>283)return '南岸 · 港前路'
 if(x<-878)return '西城换乘站'
 if(x<-740&&z>0)return '因派 · 旧印厂'
 if(x<-535&&z<-90)return '榆树巷 · 公寓'
 if(z<-60&&z>-82)return '北坡 · 连檐长街'
 if(z< -85)return '北坡 · 书院路'
 if(z>106)return '市民广场'
 if(z< -6&&Math.abs(z-(x+140)*.117)<8)return '榆树斜巷'
 return '回澜西街'
}
export const walk=paths.map(([a,b,via,kind])=>{
 const points=[nodes[a],...via,nodes[b]]
 const d=points.slice(1).reduce((s,p,i)=>s+Math.hypot(p[0]-points[i][0],p[1]-points[i][1]),0)
 return {a,b,points,d,kind}
})
export function route(a,b){
 const q=[[0,a,[nodes[a]]]],seen=new Set()
 while(q.length){
  q.sort((a,b)=>b[0]-a[0])
  const [n,u,p]=q.pop()
  if(seen.has(u))continue
  seen.add(u)
  if(u===b)return p
  for(const e of walk){
   if(e.a===u)q.push([n+e.d,e.b,p.concat(e.points.slice(1))])
   if(e.b===u)q.push([n+e.d,e.a,p.concat(e.points.slice(0,-1).reverse())])
  }
 }
 throw new Error('Unconnected path '+a+' -> '+b)
}

// Inspection pier: approach from the west, never across the freight apron.
nodes.lookout=[22.65,423]
nodes.elevator=[-304,344.38]
nodes.relief=[-243,389.42]
nodes.orrery=[-413.45,-361.26]
nodes.living=[-650,-139.71]
for(const [a,b,p] of [
 ['apron','lookout',[[-187,385],[-185,421],[-177,423]]],
 ['command','elevator',[[-304,356]]],['data','relief',[]],
 ['glass','orrery',[]],['home','living',[]]
]){
 const points=[nodes[a],...p,nodes[b]]
 walk.push({a,b,points,kind:'public',d:points.slice(1).reduce((n,[x,z],i)=>n+Math.hypot(x-points[i][0],z-points[i][1]),0)})
}
