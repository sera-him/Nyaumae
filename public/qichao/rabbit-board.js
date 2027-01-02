import * as T from './three.js'
import {light} from './chessroom.js'
import {rabbitTable} from './placements.js'
import {createRabbitSession,NATIVE_DIFFICULTY,hasAdjacentRabbit} from './rabbit-logic.js'

// This is one physically scaled, four-by-four tabletop puzzle, not the site UI.
// A detached close view renders the SAME 3D tray with the existing world renderer.
const colors=[0x47827a,0xa9a35b,0x8d5762,0x7291ba]
const material=(color,roughness=.82,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness})
const box=(g,geo,mat,x,y,z,rotation=0)=>{
 const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.y=rotation;g.add(m);return m
}
const coord=p=>{
 const x=Math.floor(p.x+2),z=Math.floor(p.z+2)
 return x>=0&&x<4&&z>=0&&z<4?[z,x]:null
}
export const rabbitCellAt=coord
export function makeRabbitTray(){
 const tray=new T.Group(),cells=[]
 const wood=material(0x7d4e31),brass=material(0xbca172,.45,.47),dark=material(0x263b33),
  pearl=material(0xeae0bd,.53),hole=material(0x302e27,.9),ink=material(0x37474a,.7),lock=material(0xcda955,.45,.2),
  region=colors.map(c=>material(c,.83))
 const slab=new T.BoxGeometry(4.72,.16,4.72),rail=new T.BoxGeometry(4.6,.075,.13),tileGeo=new T.BoxGeometry(.94,.075,.94)
 const pinGeo=new T.CylinderGeometry(.045,.045,.026,8),markGeo=new T.CylinderGeometry(.24,.25,.043,16)
 const jewelGeo=new T.CylinderGeometry(.117,.135,.075,12),earGeo=new T.SphereGeometry(.088,8,6)
 const crossGeo=new T.BoxGeometry(.45,.055,.068),frameGeo=new T.BoxGeometry(.84,.045,.045)
 const cursorMat=material(0xffe7ae,.45,.2),line=new T.Group()
 box(tray,slab,wood,0,.08,0)
 for(const p of [-2.23,2.23]){box(tray,rail,brass,0,.19,p);box(tray,rail,brass,p,.19,0,Math.PI/2)}
 for(let i=0;i<16;i++){
  const g=new T.Group();g.position.set(i%4-1.5,0,Math.floor(i/4)-1.5);tray.add(g)
  const tile=box(g,tileGeo,region[0],0,.196,0)
  const pips=[]
  for(let j=0;j<4;j++)pips.push(box(g,pinGeo,dark,-.32+(j%2)*.12,.246,-.32+Math.floor(j/2)*.12))
  const excluded=new T.Group()
  box(excluded,crossGeo,ink,0,.272,0,Math.PI/4);box(excluded,crossGeo,ink,0,.272,0,-Math.PI/4);g.add(excluded)
  const rabbit=new T.Group()
  box(rabbit,markGeo,hole,0,.26,0)
  box(rabbit,jewelGeo,pearl,0,.32,.035)
  for(const x of [-.061,.061]){
   const tip=box(rabbit,earGeo,pearl,x,.426,-.018);tip.scale.set(.56,1.25,.66)
  }
  g.add(rabbit)
  const given=box(g,pinGeo,lock,.32,.26,.32);given.scale.set(2.1,1.9,2.1)
  cells.push({g,tile,pips,excluded,rabbit,given})
 }
 for(const p of [-.408,.408]){
  box(line,frameGeo,cursorMat,0,.279,p)
  box(line,frameGeo,cursorMat,p,.279,0,Math.PI/2)
 }
 tray.add(line);line.visible=false
 function sync(s,selected=null){
  if(s.n!==4||s.k!==1)throw Error('Native starter board size mismatch')
  for(let i=0;i<16;i++){
   const r=Math.floor(i/4),c=i%4,cell=cells[i],mark=s.marks[r][c],area=s.regions[r][c]
   cell.tile.material=region[area]
   for(let j=0;j<4;j++)cell.pips[j].visible=j<=area
   cell.excluded.visible=mark===1;cell.rabbit.visible=mark===2;cell.given.visible=s.givens[r][c]
  }
  line.visible=!!selected
  if(selected)line.position.set(selected[1]-1.5,0,selected[0]-1.5)
 }
 return {tray,cells,line,sync}
}
const safeStorage=()=>{try{return globalThis.localStorage}catch{return undefined}}
export function rabbitBoard(world,renderer,restore,storage=safeStorage()){
 const base=new T.Group(),room=new T.Scene(),cam=new T.OrthographicCamera(-3,3,3,-3,.1,90)
 const {tray,sync}=makeRabbitTray(),session=createRabbitSession(storage)
 base.position.set(rabbitTable.x,rabbitTable.y,rabbitTable.z)
 base.rotation.y=rabbitTable.face;base.scale.setScalar(.095);base.add(tray);world.add(base)
 room.background=new T.Color(0x182b2c);light(room)
 const ray=new T.Raycaster(),surface=new T.Plane(new T.Vector3(0,1,0),-.236)
 let root,paint=2,selected=null,dirty=true,confirmReset=false
 const $=id=>root.querySelector('#'+id)
 function resize(){
  if(!root)return
  const w=innerWidth,h=innerHeight,b=$('cloth').getBoundingClientRect()
  const k=Math.max(.1,Math.min(b.width/5.35,b.height/5.10)),x=b.left+b.width*.5,y=b.top+b.height*.5
  cam.left=-x/k;cam.right=(w-x)/k;cam.top=y/k;cam.bottom=(y-h)/k
  cam.position.set(0,8,1.15);cam.lookAt(0,0,0);cam.updateProjectionMatrix();cam.updateMatrixWorld()
  const px=Math.min(devicePixelRatio,2,Math.sqrt(1350000/(w*h)))
  renderer.setSize(Math.round(w*px),Math.round(h*px),false);dirty=true
 }
 function status(){
  const s=session.state,count=s.marks.flat().filter(v=>v===2).length
  const nearby=s.marks.reduce((sum,row,r)=>sum+row.filter((_,c)=>hasAdjacentRabbit(s.marks,r,c)).length,0)
  $('turnName').textContent='4×4 · '+count+' / 4'
  $('guide').textContent=session.corrupt?'原存档不匹配认证题库。确认新局前不覆盖。 / Invalid save; choose a new round.':
   s.won?'四个兔洞都正确！ / Solved.':
   nearby?'有 '+nearby+' 个相邻兔洞，请调整。 / Adjacent holes conflict.':
   '每行、列、区各1洞，八邻域不相邻。 / One hole per row, column and region; no touching, including diagonals.'
  if(session.unavailable)$('guide').textContent+='　存档暂不可用 / Save unavailable.'
  $('hole').setAttribute('aria-pressed',String(paint===2))
  $('exclude').setAttribute('aria-pressed',String(paint===1))
  $('again').textContent=confirmReset?'确认新局 / Confirm':'新局 / New'
  $('continue').hidden=!confirmReset
  if(selected){
   const [r,c]=selected,mark=s.marks[r][c]
   $('cloth').setAttribute('aria-label','行 '+(r+1)+' 列 '+(c+1)+'，区域 '+(s.regions[r][c]+1)+'，'+['未标记 / empty','排除 / excluded','兔洞 / hole'][mark])
  }
  sync(s,selected);dirty=true;resize()
 }
 function choose(r,c){
  selected=[r,c];confirmReset=false;session.mark(r,c,paint);status()
 }
 function pick(e){
  ray.setFromCamera(new T.Vector2(e.clientX*2/innerWidth-1,1-e.clientY*2/innerHeight),cam)
  const hit=ray.ray.intersectPlane(surface,new T.Vector3());if(!hit)return
  const p=coord(hit);if(p)choose(...p)
 }
 function key(e){
  const p=selected??[0,0],dirs={ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1]}
  if(dirs[e.key]){
   e.preventDefault();e.stopPropagation()
   selected=p.map((v,i)=>Math.min(3,Math.max(0,v+dirs[e.key][i])));status()
  }else if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();choose(...p)}
 }
 sync(session.state)
 return {base,resize,
  enter(el,exit){
   root=el;room.add(tray);root.className='seated';selected=null;paint=2;confirmReset=false
   root.innerHTML='<div class="rail"><strong id="boardName">狡兔三窟 · Logic board</strong><span id="turnName"></span><button id="rise">离座 / Leave</button></div><div id="cloth" tabindex="0" aria-label="狡兔三窟，四乘四实体逻辑板"></div><div class="lower"><div id="guide" role="status"></div><div id="skill"><button id="hole">兔洞 / Hole</button><button id="exclude">排除 / Exclude</button></div><div class="rest"><button id="again"></button><button id="continue" hidden>继续本局 / Keep</button></div></div>'
   $('cloth').onclick=pick;$('cloth').onkeydown=key;$('rise').onclick=exit
   $('hole').onclick=()=>{paint=2;confirmReset=false;status()}
   $('exclude').onclick=()=>{paint=1;confirmReset=false;status()}
   $('again').onclick=()=>{if(confirmReset){session.reset();selected=null;paint=2;confirmReset=false}else confirmReset=true;status()}
   $('continue').onclick=()=>{confirmReset=false;status()}
   status()
  },
  exit(){
   session.save();confirmReset=false;selected=null;sync(session.state);base.add(tray);root=null;restore()
  },
  draw(){if(dirty){renderer.setRenderTarget(null);renderer.render(room,cam);dirty=false}}
 }
}
