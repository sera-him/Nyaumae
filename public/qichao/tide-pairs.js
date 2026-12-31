import * as T from './three.js'
import {light} from './chessroom.js'
import {pigment} from './bindery.js'
// The sailors' game stays on the same table between visits.
const glyphs=['M0 -77V41 M-12 -55L-65 18H-12Z M13 -30L54 18H13Z M-65 35H65L40 64H-43Z',
'M-40 76H40L24 -26H-24Z M-40 -37H40V-48L0 -79L-40 -48Z M0 -25V7 M-29 29H29 M-43 -12L-74 2 M43 -12L74 2',
'M-78 42Q-20 55 10 -14Q35 -73 76 -16Q44 -40 36 6Q27 75 -78 63M-77 14Q-26 23 -5 -18Q28 -95 67 -47',
'M0 -82L16 -21L66 -59L29 -7L81 14L19 21L36 74L0 35L-36 74L-19 21L-81 14L-29 -7L-66 -59L-16 -21Z',
'M0 52Q-100 19 -61 -46Q-16 -87 0 -44Q16 -87 61 -46Q100 19 0 52L22 70H-22Z M0 35L-44 -22 M0 35L44 -22 M0 24V-26',
'M0 -57A15 15 0 1 0 .1 -57 M0 -27V75 M-41 -8H41 M-67 25Q0 118 67 25 M-44 25H-69V53 M44 25H69V53']
function ink(i){
 const c=document.createElement('canvas');c.width=240;c.height=288
 const g=c.getContext('2d')
 g.fillStyle=i<0?'#164852':['#0d625d','#b5482b','#11668a','#353766','#984851','#85502b'][i];g.fillRect(0,0,240,288)
 g.strokeStyle='#fadd9c';g.lineWidth=3;g.strokeRect(12,12,216,264);g.strokeRect(18,18,204,252)
 g.translate(120,144);g.lineJoin='round';g.lineCap='round'
 if(i<0){
  for(let k=0;k<13;k++){g.rotate(Math.PI/13);g.beginPath();g.ellipse(0,0,75,26,0,0,Math.PI*2);g.stroke()}
 }else{
  g.lineWidth=6;g.strokeStyle='#ffedc1';g.stroke(new Path2D(glyphs[i]))
 }
 return new T.MeshBasicMaterial({map:pigment(c)})
}
export function pairs(world,renderer,restore){
 const base=new T.Group(),tray=new T.Group(),scene=new T.Scene(),cam=new T.OrthographicCamera(-3,3,3,-3,.1,90)
 base.position.set(0,.894,26);base.rotation.y=Math.PI;base.scale.setScalar(.452);world.add(base);base.add(tray)
 scene.background=new T.Color(0x102931);light(scene)
 const wood=new T.MeshStandardMaterial({color:0xb88749}),back=ink(-1),faces=glyphs.map((_,i)=>ink(i))
 const cube=new T.BoxGeometry(.96,.093,1.147),plate=new T.PlaneGeometry(.944,1.128),tiles=[]
 const border=new T.Mesh(new T.BoxGeometry(5.18,.07,3.967),new T.MeshStandardMaterial({color:0x56352b}))
 border.position.y=-.01;tray.add(border)
 for(let i=0;i<12;i++){
  const t=new T.Group(),a=new T.Mesh(plate,back),b=new T.Mesh(plate,back)
  a.rotation.x=-Math.PI/2;b.rotation.x=Math.PI/2;a.position.y=.048;b.position.y=-.048
  t.position.set((i%4-1.5)*1.21,.085,(Math.floor(i/4)-1)*1.286);t.add(new T.Mesh(cube,wood),a,b);tray.add(t)
  tiles.push({t,b,up:false,progress:0})
 }
 const selected=[]
 let count=0,moves=0,due=0,dirty=true,prev,root
 const $=s=>root.querySelector(s)
 function shuffle(){
  let pool=[0,1,2,3,4,5,0,1,2,3,4,5]
  for(const a of tiles){a.i=pool.splice(Math.floor(Math.random()*pool.length),1)[0];a.b.material=faces[a.i];a.up=false}
  selected.length=count=moves=due=0;dirty=true
 }
 shuffle()
 function resize(){
  const w=innerWidth,h=innerHeight,b=$('#cloth').getBoundingClientRect(),k=Math.max(.1,Math.min(b.width/5.51,b.height/4.18))
  const x=b.left+b.width*.5,y=b.top+b.height*.5
  cam.left=-x/k;cam.right=(w-x)/k;cam.top=y/k;cam.bottom=(y-h)/k;cam.position.set(0,8,1.4);cam.lookAt(0,0,0);cam.updateProjectionMatrix();cam.updateMatrixWorld()
  const px=Math.min(devicePixelRatio,2,Math.sqrt(1700000/(w*h)))
  renderer.setSize(Math.round(w*px),Math.round(h*px),false);dirty=true
 }
 function status(){
  $('#turnName').textContent=count+' / 6　·　'+moves+' 回'
  $('#guide').textContent=count===6?'六对船纹都找齐了。下一班船快到了。':'每次翻两张，留下纹样相同的一对。'
  $('#again').hidden=count!==6;resize()
 }
 function pick(e){
  if(due)return
  const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight),cam)
  const hit=ray.intersectObjects(tray.children,true).find(v=>v.object.parent!==tray)
  const a=tiles.find(q=>q.t===hit?.object.parent)
  if(!a||a.up)return
  selected.push(a);a.up=dirty=true
  if(selected.length===2){
   moves++
   if(selected[0].i===a.i){count++;selected.length=0}
   else due=performance.now()+1120
  }
  status()
 }
 return {base,resize,
  enter(el,exit){
   root=el;scene.add(tray);root.className='seated';prev=performance.now()
   root.innerHTML='<div class="rail"><strong id="boardName">候潮亭 · 航海牌</strong><span id="turnName"></span><button id="rise">起身</button></div><div id="cloth" aria-label="十二张航海牌"></div><div class="lower"><span id="guide"></span><button id="again" hidden>洗牌</button></div>'
   $('#cloth').onclick=pick;$('#rise').onclick=exit;$('#again').onclick=()=>{shuffle();status()};status()
  },
  exit(){
   if(due){for(const tile of selected)tile.up=false;selected.length=due=0}
   for(const a of tiles){a.progress=Number(a.up);a.t.rotation.z=Math.PI*a.progress;a.t.position.y=.085}
   base.add(tray);restore()
  },
  draw(now){
   const dt=matchMedia('(prefers-reduced-motion: reduce)').matches?1:Math.min(1,Math.max(0,(now-prev)/330));prev=now
   if(due&&now>=due){for(const a of selected)a.up=false;selected.length=due=0;dirty=true}
   for(const a of tiles){
    const v=Number(a.up)
    if(v===a.progress)continue
    a.progress+=Math.sign(v-a.progress)*Math.min(dt,Math.abs(v-a.progress))
    a.t.rotation.z=Math.PI*a.progress;a.t.position.y=.085+.55*Math.sin(Math.PI*a.progress);dirty=true
   }
   if(dirty){renderer.setRenderTarget(null);renderer.render(scene,cam);dirty=false}
  }
 }
}
