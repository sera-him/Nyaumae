import {pairs} from './tide-pairs.js'
export const mariner=Symbol('mariner')
import * as T from './three.js'
import {bind,readBook} from './bindery.js'
import {editions} from './editions.js'
import {table,volumes,rabbitTable} from './placements.js'
import {rabbitBoard} from './rabbit-board.js'
import {chessroom,light} from './chessroom.js'
export function install(world,cam,renderer,restore,cancelWalk){
 const root=document.getElementById('hands'),hud=document.getElementById('hud')
 const shelf=new Map()
 let active=null,pickup=null,controller
 light(world)
 for(const a of volumes){
  if(!editions[a.id])continue
  const item=bind(a,editions[a.id].title)
  world.add(item.group);shelf.set(a,item)
 }
 const room=chessroom(world,renderer,restore),stall=pairs(world,renderer,restore),rabbit=rabbitBoard(world,renderer,restore)
 const playing=()=>active===table?room:active===mariner?stall:active===rabbitTable?rabbit:null
 function putBack(){
  if(!active)return
  controller.abort()
  if(playing())playing().exit()
  else{
   const {group,hinge,position,rotation}=pickup
   group.position.copy(position);group.quaternion.copy(rotation);group.visible=true;hinge.rotation.y=0
  }
  cancelWalk();root.hidden=true;root.replaceChildren();root.className='';hud.hidden=false;active=pickup=null
 }
 return {
  get active(){return !!active},
  update(s){
   for(const [a,{group}] of shelf)group.visible=Math.abs(s.x-a.x)<15&&Math.abs(s.z-a.z)<15&&s.y<5&&s.y>0
   stall.base.visible=Math.hypot(s.x,s.z-26)<18&&!s.lift
   room.tableTop.visible=Math.abs(s.x-table.x)<17&&Math.abs(s.z-table.z)<17&&s.y<5&&s.y>0
   rabbit.base.visible=Math.abs(s.x-rabbitTable.x)<15&&Math.abs(s.z-rabbitTable.z)<15&&s.y<5&&s.y>0&&!s.lift
  },
  take(a){
   if(active)return
   cancelWalk();active=a;hud.hidden=true;controller=new AbortController()
   if(playing()){root.hidden=false;playing().enter(root,putBack);return}
   const {group,hinge}=shelf.get(a)
   const start=matchMedia('(prefers-reduced-motion: reduce)').matches?-1e4:performance.now()
   pickup={group,hinge,start,position:group.position.clone(),rotation:group.quaternion.clone(),ready:false}
  },
  key(e){
   // Let the native chapter select handle its own keyboard navigation.
   if(e.target?.matches?.('select,input,textarea'))return
   if(e.code==='Escape'){e.preventDefault();putBack();return}
   if(!playing()&&['ArrowRight','ArrowLeft'].includes(e.code)){e.preventDefault();root.querySelector(e.code==='ArrowRight'?'#forward':'#back')?.click()}
  },
  resize(){playing()?.resize()},
  draw(now,s,render){
   if(playing())return playing().draw(now)
   if(pickup.ready)return
   const {start,group,hinge,position,rotation}=pickup
   const u=Math.max(0,Math.min(1,(now-start)/590)),t=Math.min(1,u*1.42),w=t*t*(3-2*t)
   const end=new T.Vector3(0,-.015,-.605).applyQuaternion(cam.quaternion).add(cam.position)
   group.position.lerpVectors(position,end,w);group.position.y+=.145*Math.sin(Math.PI*w)
   group.quaternion.slerpQuaternions(rotation,cam.quaternion,w)
   hinge.rotation.y=-2.61*Math.max(0,(u-.71)/.29)
   render()
   if(u===1){
    pickup.ready=true;root.hidden=false
    readBook(root,editions[active.id],active,putBack,controller.signal)
   }
  }
 }
}
