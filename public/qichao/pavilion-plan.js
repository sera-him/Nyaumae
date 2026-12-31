// All construction and navigation coordinates are in metres. +X sea, -Z north.
export const body={west:36,east:122,half:32,storeys:3,rise:5.4,window:12,rotunda:12.45}
export const voids=[{a:52,b:106,r:8},{a:110,b:122,r:12}]
export const stair={run:11,landing:4,steps:32,offset:6.36,half:1.64}
export const flights=[{start:54,dir:1,side:-1},{start:104,dir:-1,side:1}]
export const lens={x:24,z:-2.87}
export const corner={x:128.45,z:6.1,a:Math.PI/4}
export const seats={screen:[-2.08,-1.05],bean:[-.58,.95],model:[-.18,.29],album:[1.95,1],shelf:[2.51,-1.66]}
export function windowPoint([u,v]){
 return [corner.x+Math.SQRT1_2*(u+v),corner.z+Math.SQRT1_2*(v-u)]
}
export const [shipX,shipZ]=windowPoint(seats.model)
export const [volumeX,volumeZ]=windowPoint(seats.shelf)
export const shipH=.617
// Non-overlapping upper slabs: a continuous pair of side galleries, west and east crosswalks.
export const galleries=[
 [body.west,voids[0].a,-body.half,body.half],
 [voids[0].b,voids[1].a,-body.half,body.half],
 ...voids.flatMap(({a,b,r})=>[[a,b,-body.half,-r],[a,b,r,body.half]])
]
export function floorAreas(){
 const {east,west,half,window,rotunda}=body
 const ground=(east-west)*2*half+Math.PI*window**2/2
 const gallery=galleries.reduce((sum,[a,b,c,d])=>sum+(b-a)*(d-c),0)
 // Conservative projection. Do not count exterior links or the stairs themselves.
 const upper=gallery+flights.length*stair.landing*stair.half*2
 return {foyer:Math.PI*rotunda**2,ground,upper,total:Math.PI*rotunda**2+ground+2*upper}
}
const {run,landing,half,offset}=stair
// A stair is a continuous walking surface above its treads. The incoming foot
// height disambiguates passing below the high flight from actually climbing it.
export function floorAt(x,z,foot=0){
 const az=Math.abs(z),level=Math.round(foot/body.rise),floor=level*body.rise
 if(x<29)return Math.abs(foot)<.24?0:null
 if(x<body.west+.32)return az<2.17&&Math.abs(foot)<.24?0:null
 if(az>body.half-.36||Math.hypot(Math.max(0,x-body.east),z)>body.window-.42&&x>body.east-.35)return null
 for(const f of flights){
  const t=(x-f.start)*f.dir,w=z*f.side-offset
  if(t<0||t>2*(run+landing)||Math.abs(w)>half+.38)continue
  const segment=t<run+landing?0:1,d=t-segment*(run+landing)
  if(d<run){
   const rise=(segment+d/run)*body.rise
   if(Math.abs(w)<half-.28&&Math.abs(foot-rise)<.23)return rise
   if(!segment||foot>1)return null
  }else if(foot>1){
   const y=(segment+1)*body.rise
   return Math.abs(foot-y)<.23&&w> -half+.26&&
    (d>run+.27||Math.abs(w)<half-.28)&&
    (d<run+landing-.27||(!segment&&Math.abs(w)<half-.28))?y:null
  }
 }
 if(!level)return Math.abs(foot)<.24?0:null
 if(level<1||level>=body.storeys||Math.abs(floor-foot)>.24||x>body.east-.36)return null
 return voids.some(({a,b,r})=>x>a-.31&&x<b+.31&&az<r+.31)?null:floor
}
export function districtName(x,z,foot){
 if(x<29)return ''
 if(x<body.west)return '星界馆 · 望星桥'
 if(Math.abs(foot/body.rise-Math.round(foot/body.rise))>.04)return '星界馆 · 长阶'
 if(foot>8)return '星界馆 · 三层研读廊'
 if(foot>3)return '星界馆 · 二层藏书廊'
 if(x>109&&Math.abs(z)<12)return '星界馆 · 环形阅读区'
 if(x>=96&&z>8&&z<19)return '星界馆 · 七月咖啡吧'
 if(Math.abs(z)>9)return z>0?'星界馆 · 文学馆':'星界馆 · 科学馆'
 return '星界馆 · 中庭'
}

// True-scale local survey, oriented north. Place labels only set a bearing.
export function campusPlan(x,z,yaw,foot){
 const level=foot>8?2:foot>3?1:0
 const player=x> -35&&x<137&&Math.abs(z)<51?
  '<g transform="translate('+x+' '+z+') rotate('+yaw*180/Math.PI+')"><circle r="3.4" fill="#142731"/><path fill="#fff1b9" d="M0-4.4L2.8 2.8 0 1.5-2.8 2.8Z"/></g>':''
 const stairMarks=flights.map(f=>{
  const u=f.start+(level?stair.run+stair.landing:0)*f.dir
  return '<g transform="translate('+u+' '+stair.offset*f.side+') scale('+f.dir+' 1)"><rect x="0" y="-1.64" width="15" height="3.28" fill="#caa86a"/><path d="M1 0H10L8 -1M10 0L8 1" fill="none" stroke="#213336" stroke-width=".5"/></g>'
 }).join('')
 const court=level?voids.map(v=>'<rect x="'+v.a+'" y="'+(-v.r)+'" width="'+(v.b-v.a)+'" height="'+2*v.r+'" fill="#122630"/>').join(''):''
 return '<svg viewBox="-40 -54 184 105" aria-label="海上学院平面图，北向上" role="img">'+
 '<g fill="#285054" stroke="#9eb1a0" stroke-width=".48"><path d="M-39-2.1H36V2.1H-39ZM-2-28H2V24H-2Z"/>'+
 '<path d="M36-32H122V-12A12 12 0 0 1 122 12V32H36Z"/><circle r="16.4"/><circle r="12.45"/><circle cx="-24" r="6"/><circle cx="24" r="6"/><circle cy="24" r="6"/><circle cy="-28" r="2"/>'+
 '<path d="M0-28V-41" stroke-dasharray="1 1"/><circle cy="-41" r="6"/><circle cx="122" r="12"/>'+
 '<path d="M0 24H12" stroke-width="2"/><path d="M36 0H122" stroke="#efd799" stroke-dasharray="1 2"/></g>'+
 court+stairMarks+'<g fill="#ffe6ac" font-size="4.3" stroke="none"><text x="4" y="41">0</text><text x="23" y="41">20 m</text><text x="133" y="-39">北</text></g>'+
 '<path d="M5 35v-1.65h20V35M135-38v7m-2-3 2-4 2 4" stroke="#ffe6ac" stroke-width=".6" fill="none"/>'+player+'</svg>'
}
