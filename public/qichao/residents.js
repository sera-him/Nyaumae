// Original, stylised residents. One skin per walker with a small rigid joint palette.
// Time outside the visible neighbourhood advances by the same arc-length itinerary.
import * as T from './three.js'
import {residentNames} from './resident-names.js'
import {route} from './bay-plan.js'
import {free} from './routes.js'
import {stairHeight} from './district.js'
import {shared} from './shaders.js'
const {sin:S,cos:C,PI}=Math,TWO=PI*2,both=[-1,1]
const roster=[
 // Each pause is in world seconds. Appearances and the shorter loops are staging choices.
 ['character:mowen',1.77,0x203d48,0x292333,0xdfc499,'short',1.22,21,[['lab',4],['glass',22],['dining',42],['lab',125]],'我那杯茶？大概已经凉了。'],
 ['character:haruka',1.64,0xf0d7a4,0x412833,0xa23837,'tail',1.24,35,[['studio',6],['glass',9],['school',2],['piano',97],['studio',67]],'从小食堂旁边绕过去，就能听到钢琴声。'],
 ['character:miya',1.69,0x207d85,0x1b2132,0xf5b657,'bob',1.32,15,[['command',8],['data',63],['gear',60],['command',167]],'看地形时先打开等深线，颜色最亮的地方未必最陡。'],
 ['character:mia',1.28,0xd95944,0x603e2d,0xfdd695,'tail',1.08,22,[['home',12],['yard',8],['bench',132],['home',86]],'今天想去看那本打开就会立起来的画册。'],
 ['character:miia',1.27,0x319c97,0x2f2331,0xffbb52,'braid',1.08,21,[['home',12],['yard',8],['bench',132],['home',86]],'你看，地上的线一直延伸到那边！'],
 ['character:amiya',1.48,0xf09a30,0x513438,0x447f9a,'bun',1.09,28,[['home',12],['yard',8],['paper',28],['paperwork',101],['home',73]],'想买一张够大的纸，画一整个乐园。'],
 ['检修员',1.79,0xee762f,0x2a3040,0xffedb2,'works',1.31,28,[['lookout',14],['apron',3],['data',47],['lookout',111]],'大件走西门。看船可以沿堤走。'],
 ['装帧师',1.72,0x90654a,0x33292a,0x7fc3ad,'short',1.18,14,[['book',12],['post',16],['press',86],['book',141]],'刚补好一册旧书，明天就能上架。']
]
function itinerary(person){
 const events=person[8],speed=person[6],spans=[]
 let start=0,odometer=0
 for(let i=0;i<events.length;i++){
  const [name,pause]=events[i],end=events[(i+1)%events.length][0]
  const pts=route(name,end)
  // The two readers walk in single file at narrow doors; reserve different places at the rug.
  if(person[0]==='character:mia'||person[0]==='character:miia'){
   const side=person[0]==='character:mia'?1:-1
   const seat={home:[-650+side*.6,-135],yard:[-650+side*.57,-70],bench:[124+side*.44,5.19]}
   if(seat[name])pts.unshift(seat[name])
   if(seat[end])pts.push(seat[end])
  }
  function step(a,b,wait){
   const dx=b[0]-a[0],dz=b[1]-a[1],d=wait?0:Math.hypot(dx,dz)
   if(!wait&&d<1e-6)return
   const duration=wait||d/speed
   spans.push({a,b:wait?a:b,angle:Math.atan2(dx,dz),start,duration,d,odometer})
   start+=duration;odometer+=d
  }
  step(pts[0],pts[1]||pts[0],pause)
  for(let j=1;j<pts.length;j++)step(pts[j-1],pts[j],0)
 }
 return time=>{
  const now=(time+person[7])%start
  const i=spans.findIndex(v=>now<v.start+v.duration),v=spans[i],next=spans[(i+1)%spans.length]
  const a=(now-v.start)/v.duration,blend=Math.max(0,1-(1-a)*v.duration/.33)
  const theta=v.angle+blend*Math.atan2(S(next.angle-v.angle),C(next.angle-v.angle))
  const [x,z]=v.a.map((p,i)=>p+a*(v.b[i]-p))
  return {x,z,theta,d:v.odometer+a*v.d,moving:v.d>0}
 }
}
// Resolve a shared identity only after choosing a hand-authored body and itinerary.
// Unbuilt additions stay in the audit. A withdrawn character no longer spawns.
export function stageResidents(names){
 return roster.flatMap(person=>{
  const id=person[0],name=id.startsWith('character:')?names[id]:id
  if(!name)return []
  return [{id,meta:[name,...person.slice(1)],at:itinerary(person)}]
 })
}
export const residents=stageResidents(residentNames)
export const contact=s=>{
 if(s.lift||s.boat>50||s.y>3.3)return
 let best=3.12,person
 for(const {at,meta} of residents){
  const {x,z}=at(s.t),dx=x-s.x,dz=z-s.z,d=Math.hypot(dx,dz)
  if(d>=best||dx*S(s.yaw)-dz*C(s.yaw)<.48*d)continue
  let same=true
  for(let j=1;j<12;j++)if(!free(s.x+dx*j/12,s.z+dz*j/12)){same=false;break}
  if(same){person=meta;best=d}
 }
 return person
}
const vertexShader='attribute float joint;attribute vec3 dye;uniform mat4 bones[11];varying vec3 colour,nor,wp;void main(){mat4 m=modelMatrix*bones[int(joint+.1)];wp=(m*vec4(position,1.)).xyz;nor=mat3(m)*normal;colour=dye;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}'
const fragmentShader=shared+'varying vec3 colour,nor,wp;void main(){vec3 b=normalize(nor);vec3 d=wp-cameraPosition;float t=length(d);d/=t;float ct=max(0.,dot(b,sun));vec3 light=vec3(.57,.62,.74)*(.88+.25*b.y)+softShadow(wp+b*.016,ct)*ct*vec3(1.91,1.27,.86);vec3 c=colour*colour*light*(1.-phase*.51)+vec3(.082,.062,.041)*pow(1.-abs(dot(b,d)),3.);gl_FragColor=vec4(haze(c,d,t),1.);}'
function character(id,meta,U){
 const [name,height,coat,hair,trim,style]=meta,child=height<1.54
 const pos=[],normal=[],col=[],ids=[],idx=[]
 const skin=0xf1b790,ink=0x212338,pants=style==='works'?0x2f404d:0x263950,ivory=0xffeac6
 function rings(j,c,rr,sides=14){
  const off=pos.length/3
  for(let i=0;i<rr.length;i++){
   const [y,w,d,x=0,z=0]=rr[i]
   const a=rr[Math.max(0,i-1)],b=rr[Math.min(i+1,rr.length-1)]
   for(let n=0;n<sides;n++){
    const t=n/sides*TWO
    pos.push(x+S(t)*w,y,z+C(t)*d)
    normal.push(S(t),((a[1]-b[1])+(a[2]-b[2]))*.5/(b[0]-a[0]||1),C(t))
    ids.push(j);col.push((c>>16)/255,(c>>8&255)/255,(c&255)/255)
    if(!i)continue
    const u=off+i*sides+n,v=off+i*sides+(n+1)%sides
    idx.push(u-sides,v-sides,v,u-sides,v,u)
   }
  }
 }
 function oval(j,c,x,y,z,w,h,d,n=10){
  rings(j,c,Array.from({length:8},(_,i)=>{const t=PI*i/7;return [y-h*C(t),w*S(t),d*S(t),x,z]}),n)
 }
 const long=style==='tail'||style==='braid'||style==='bun'
 rings(0,coat,[[-.105,.191,.122],[-.073,.2,.145],[.09,.154,.098],[.309,.174,.114],[.425,.205,.108],[.481,.144,.078],[.491,.072,.064]])
 rings(0,trim,[[-.082,.202,.146],[-.059,.202,.146]])
 oval(0,skin,0,.504,0,.071,.104,.071)
 rings(0,ivory,[[.429,.048,.036,0,.1],[.473,.153,.107],[.498,.089,.079]])
 for(let j=0;j<4;j++)oval(0,trim,0,.371-.085*j,.117,.012,.012,.008,6)
 if(child){
  oval(0,trim,0,.21,-.146,.186,.228,.102)
  oval(0,coat,0,.124,-.211,.152,.089,.063)
  for(let s of both)oval(0,trim,s*.124,.321,.075,.021,.154,.031)
 }
 if(long&&!child)rings(0,pants,[[-.245,.263,.192],[-.2,.255,.183],[.066,.168,.119],[.1,.163,.109]])
 // Hair cap with a cut fringe, roots, ears and small reflected lights in the irises.
 oval(1,skin,0,.017,.014,.148,.179,.149,18)
 oval(1,hair,0,.064,-.034,.176,.202,.168,18)
 oval(1,hair,0,.14,.049,.161,.115,.122,16)
 for(let s of both){
  oval(1,skin,s*.145,.007,.007,.022,.044,.027)
  oval(1,hair,s*.134,.063,.067,.034,.101,.046)
  oval(1,ink,s*.056,.012,.153,.018,.026,.011)
  oval(1,ivory,s*.053,.023,.164,.006,.008,.004)
  oval(1,hair,s*.06,.055,.149,.031,.006,.006)
  if(long||style==='bob')oval(1,hair,s*.154,-.036,-.05,.044,.151,.105)
  if(style==='braid')for(let j=0;j<5;j++){
   const u=s*(.172+.015*S(j*2))
   oval(1,hair,u,-.145-.059*j,-.061,.041-j*.004,.055,.046)
  }
 }
 oval(1,0x9f4b46,0,-.064,.15,.023,.005,.005)
 oval(1,skin,0,-.024,.162,.013,.018,.011)
 if(id==='character:mowen'){
  for(const a of both){
   for(let j=0;j<12;j++)oval(1,ink,.056*a+.039*S(j*PI/6),.015+.033*C(j*PI/6),.169,.011,.005,.003,5)
   oval(1,0x68524a,a*.144,.04,-.051,.032,.083,.051)
  }
  oval(1,ink,0,.018,.166,.025,.003,.004)
  oval(0,ivory,-.089,.314,.109,.035,.052,.005)
 }
 if(id==='character:miya')for(let a of both)oval(1,trim,a*.163,-.033,.014,.011,.022,.011)
 if(id==='character:haruka'){
  for(let a of both){oval(0,trim,a*.047,.444,.127,.052,.036,.029);oval(1,trim,a*.133,.086,.101,.023,.031,.017)}
  oval(0,0x824930,0,.233,-.153,.164,.191,.066)
  oval(1,hair,0,.002,-.137,.146,.187,.073)
 }
 if(style==='works'){oval(1,trim,0,.165,0,.203,.148,.187);oval(1,trim,0,.129,.038,.224,.029,.24)}
 if(style==='bun')oval(1,hair,0,.217,-.095,.122,.119,.135)
 if(style==='tail'){oval(1,hair,0,-.034,-.196,.101,.294,.094);oval(1,trim,0,.103,-.197,.112,.023,.093)}
 if(style==='braid'){
  oval(1,ivory,.158,.032,.108,.043,.034,.022)
  for(let s of both)oval(1,ivory,.158+s*.027,.061,.109,.014,.022,.01)
 }
 for(let i=0;i<2;i++){
  let j=2+i*2
  rings(j,pants,[[-.446,.076,.067],[-.348,.092,.093],[-.09,.104,.115],[.052,.09,.096]])
  rings(j+1,pants,[[-.398,.055,.063],[-.213,.066,.078],[-.033,.078,.072],[.051,.066,.068]])
  oval(j+1,ink,0,-.401,.049,.082,.078,.147)
  oval(j+1,child?ivory:0x151b24,0,-.448,.053,.084,.034,.151)
  j=6+i*2
  oval(j,coat,0,-.126,0,.072,.202,.079)
  rings(j+1,child?skin:coat,[[-.275,.042,.044],[-.112,.059,.058],[.015,.064,.069]])
  rings(j+1,trim,[[-.265,.05,.05],[-.236,.053,.054]])
  oval(j+1,skin,0,-.307,.018,.043,.077,.05)
 }
 // Last joint holds a tapered oval of contact shade under both shoes.
 oval(10,0x8c7764,0,0,0,.225,.001,.141)
 const g=new T.BufferGeometry()
 for(const [n,a,d] of [['position',pos,3],['normal',normal,3],['dye',col,3],['joint',ids,1]])g.setAttribute(n,new T.Float32BufferAttribute(a,d))
 g.setIndex(idx)
 const bones=Array.from({length:11},()=>new T.Matrix4())
 const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:{...U,bones:{value:bones}},vertexShader,fragmentShader,side:T.DoubleSide}))
 m.name=name;m.frustumCulled=false
 const scale=height/1.816
 m.scale.setScalar(scale)
 function pose(t,state){
  const v=state.moving?1:0,p=state.d/(1.26*scale)*TWO
  const hip=.879-.023*C(p*2)*v+.004*S(2.1*t)
  bones[0].makeRotationY(.107*v*C(p)).setPosition(0,hip,0)
  bones[1].makeRotationY(.16*S(t*1.4)+.06*v*C(p)).setPosition(0,hip+.674,0)
  for(let i=0;i<2;i++){
   const a=p+i*PI,j=2+i*2,s=both[i]
   // The stance foot travels backwards at ground speed; the other heel lifts and the knee flexes.
   const f=(a/TWO)%1,q=Math.max(0,2*f-1)
   const lift=.149*S(q*PI)*v
   const stride=v*(f<.5?.315-1.26*f:-.315+.63*q*q*(3-2*q))
   const drop=hip-.091-lift
   const knee=Math.acos(Math.min(1,Math.hypot(drop,stride)/.86))
   const theta=-Math.atan2(stride,drop)-knee
   bones[j].makeRotationX(theta).setPosition(.098*s,hip,0)
   bones[j+1].makeRotationX(theta+2*knee).setPosition(.098*s,hip-.43*C(theta),-.43*S(theta))
   const alpha=.462*C(a)*v+.034*S(t*2),arm=j+4
   bones[arm].makeRotationX(alpha).setPosition(.205*s,hip+.412,0)
   bones[arm+1].makeRotationX(alpha-.25-.2*v).setPosition(.21*s,hip+.412-.285*C(alpha),-.285*S(alpha))
  }
  bones[10].makeTranslation(0,.038/scale,0)
 }
 return {m,pose}
}
export function walkers(world,U){
 const all=residents.map(({id,meta,at})=>{
  const {m,pose}=character(id,meta,U)
  m.visible=false;world.add(m)
  return {m,at,pose}
 })
 return s=>{
  for(const {m,at,pose} of all){
   const v=at(s.t),d=(s.x-v.x)**2+(s.z-v.z)**2
   m.visible=s.y>=0&&s.boat!==76&&!(s.boat>50)&&d<74**2&&d>.46**2
   if(!m.visible)continue
   m.position.set(v.x,stairHeight(v.x,v.z)+.022,v.z);m.rotation.y=v.theta
   if(!v.moving)m.rotation.y+=.13*S(s.t*.85)
   pose(s.t,v)
  }
 }
}
