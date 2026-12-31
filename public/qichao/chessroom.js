import {chess} from './dimensions.js'
import * as T from './three.js'
import {match,canDecrypt,canSynthesizeStarship,ALL_PIECE_TYPES} from './chess-logic.js'
import {frame,figures,describe,coordName} from './carving.js'
import {table} from './placements.js'
import {gameTitle} from './editions.js'

export function light(scene){
 scene.add(new T.HemisphereLight(0xfff7e2,0x846252,1.43))
 const key=new T.DirectionalLight(0xffebcc,2.13),rim=new T.DirectionalLight(0xc5ecff,1.36)
 key.position.set(-6,10,3);rim.position.set(5,4,-7);scene.add(key,rim)
}
const toName=t=>describe({type:t})?.name||t
const done={black_wins:'墨方胜',white_wins:'白方胜',draw:'和棋'}
export function chessroom(world,renderer,restore){
 const tableTop=new T.Group(),board=new T.Group(),pieces=new T.Group(),flight=new T.Group()
 tableTop.position.set(table.x,table.y+chess.thicknessCells*chess.cell,table.z);tableTop.scale.setScalar(chess.cell);tableTop.rotation.y=table.face
 tableTop.add(board);world.add(tableTop);frame(board);board.add(pieces,flight)
 const room=new T.Scene(),cam=new T.OrthographicCamera(-7,7,7,-7,.05,100)
 room.background=new T.Color(0x0b2327);light(room)
 const ray=new T.Raycaster(),surface=new T.Plane(new T.Vector3(0,1,0),-.12)
 const get=()=>match.getState()
 if(!get().gameStarted)get().startGame()
 let flat=false,flip=false,root,leave,dirty=true,move=null,inspecting,start=0,reset=false
 const $=id=>root.querySelector('#'+id)
 const carve=()=>{figures(pieces,get(),move,flight,flat,flip);flight.position.set(0,.086,0);dirty=true}
 carve()
 function resize(){
  const w=innerWidth,h=innerHeight,k=Math.min(devicePixelRatio,2,Math.sqrt(2450000/(w*h)))
  renderer.setSize(Math.round(w*k),Math.round(h*k),false)
  const b=$('cloth').getBoundingClientRect(),size=Math.min(b.width/14,b.height/(flat?14:13.1))
  const px=Math.max(.1,size),midX=b.left+b.width/2,midY=b.top+b.height/2
  cam.left=-midX/px;cam.right=(w-midX)/px;cam.top=midY/px;cam.bottom=(midY-h)/px
  cam.position.set(0,22,(flat?.001:9.4)*(flip?-1:1))
  cam.up.set(0,0,flip?1:-1);cam.lookAt(0,.18,0);cam.updateProjectionMatrix();cam.updateMatrixWorld()
  dirty=true
 }
 function apply(fn){
  if(move)return
  const count=get().gameState.history.length
  fn()
  const {history}=get().gameState,m=history.at(-1)?.move
  if(history.length>count&&m?.from.row>=0&&m.to.row>=0&&(m.from.row!==m.to.row||m.from.col!==m.to.col)&&!flat&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   move=m;start=performance.now()
  }
  reset=false;inspecting=null;carve();controls()
 }
 function controls(){
  const s=get(),g=s.gameState,p=s.selectedPos,sel=p&&g.board[p.row][p.col],extra=$('skill'),label=$('guide')
  const me=g.currentPlayer
  $('turnName').textContent=(done[g.phase]||((me==='white'?'白方':'墨方')+'行棋'))+'　·　'+g.history.length+' 手'
  $('undo').disabled=!g.history.length
  $('stylePiece').textContent=flat?'立体棋子':'俯视字棋'
  $('again').textContent=reset?'确认重开':'新局'
  const info=describe(inspecting?.piece||sel)
  label.textContent=info?info.name+'　'+coordName(inspecting?.pos||p)+'　走 '+info.move+'，吃 '+info.eat:
   g.history.length?('上一步　'+notation(g.history.at(-1).move)):'本地双人　·　先点己方棋子，再点亮起的格子'
  function notation(m){return m.from.row<0?'特殊行动':coordName(m.from)+' → '+coordName(m.to)}
  extra.replaceChildren()
  const add=(t,fn)=>{const b=document.createElement('button');b.textContent=t;b.onclick=()=>apply(fn);extra.append(b)}
  if(reset){label.textContent='重新摆棋会结束这盘棋。';add('继续本局',()=>{});resize();return}
  if(s.promoteChoice){
   label.textContent='升变为哪种棋子'
   for(const t of s.promoteChoice.options)add(toName(t),()=>s.confirmPromotion(t))
   add('取消',s.cancelPromotion)
  }else if(s.skillConfirmTarget){
   label.textContent='确认在此使用技能'
   add('确认',s.confirmSkill);add('取消',s.cancelSkill)
  }else if(s.ostrichRevertChoice){
   add('恢复为后',s.confirmOstrichRevert);add('保持鸵鸟',s.cancelOstrichRevert)
  }else if(s.antennaPushMode)label.textContent='点亮起的棋子执行推子，点空格放弃'
  else if(s.starshipDeployMode){
   label.textContent=s.starshipDeployTarget?'选择投放的棋子':'在四格内选择空地'
   if(s.starshipDeployTarget)for(const t of ALL_PIECE_TYPES)if(!['K','G','U','S','X','RB'].includes(t))add(toName(t),()=>s.confirmStarshipDeploy(t))
   add('取消',()=>s.setStarshipDeployMode(false))
  }else if(g.phase==='playing'){
   if(['W','IW'].includes(sel?.type)){
    if(s.witchSkillMode==='none'){
     add('下毒',()=>s.setWitchSkillMode('poison'));add('奶酪',()=>s.setWitchSkillMode('cheese'));add('献祭',()=>s.setWitchSkillMode('sacrifice'));add('自爆',s.requestSelfDestruct)
    }else{
     label.textContent=({cheese:s.selectedCheeseType+' 奶酪',poison:'下毒',sacrifice:'献祭'})[s.witchSkillMode]+'　·　点选目标格'
     if(s.witchSkillMode==='cheese')for(const c of ['CY','CO','CB','CP','CK','CM'])add(c,()=>s.setCheeseType(c))
     add('取消',()=>s.selectCell(p))
    }
   }
   if(sel?.type==='Q')add('化为鸵鸟',s.transformQueen)
   if(sel?.type==='S')add('投放',()=>s.setStarshipDeployMode(true))
   if(canSynthesizeStarship(g.board,me))add('合成星舰',s.synthesizeStarship)
   if(!g.decryptionActive&&canDecrypt(g.board,me,g.poison))add('破译',s.executeDecrypt)
  }
  resize()
 }
 function pick(e){
  if(move||get().promoteChoice||get().starshipDeployTarget||get().ostrichRevertChoice||get().skillConfirmTarget)return
  ray.setFromCamera(new T.Vector2(e.clientX*2/innerWidth-1,1-2*e.clientY/innerHeight),cam)
  const q=ray.ray.intersectPlane(surface,new T.Vector3());if(!q)return
  const col=Math.floor(q.x+6),row=Math.floor(q.z+6)
  if(col<0||row<0||col>11||row>11)return
  const pos={row,col},piece=get().gameState.board[row][col]
  apply(()=>get().selectCell(pos))
  if(!move&&!get().selectedPos&&piece&&get().gameState.board[row][col]===piece){inspecting={pos,piece};controls()}
 }
 return {
  tableTop,
  enter(container,exit){
   root=container;leave=exit;room.add(board)
   root.className='seated'
   root.innerHTML='<div class="rail"><strong id="boardName"></strong><span id="turnName"></span><button id="rise">离座</button></div><div id="cloth" aria-label="十二乘十二棋盘"></div><div class="lower"><div id="guide" aria-live="polite"></div><div id="skill"></div><div class="rest"><button id="undo">悔棋</button><button id="flip">换边</button><button id="stylePiece"></button><button id="again">新局</button></div></div>'
   $('boardName').textContent=gameTitle
   $('rise').onclick=leave;$('cloth').onclick=pick
   $('undo').onclick=()=>apply(get().undoLastMove)
   $('again').onclick=()=>{if(!reset){reset=true;controls()}else apply(()=>{get().resetGame();get().startGame()})}
   $('stylePiece').onclick=()=>apply(()=>{flat=!flat})
   $('flip').onclick=()=>apply(()=>{flip=!flip})
   controls()
  },
  exit(){move=null;flat=false;flip=false;reset=false;inspecting=null;carve();tableTop.add(board);restore()},
  resize,
  draw(now){
   if(move){
    const u=Math.min(1,Math.max(0,(now-start)/405)),f=(1-u)**2*(1+2*u)
    flight.position.set((move.from.col-move.to.col)*f,.086+3.2*u*(1-u),(move.from.row-move.to.row)*f)
    dirty=true
    if(u===1){move=null;carve()}
   }
   if(!dirty)return
   renderer.setRenderTarget(null);renderer.render(room,cam);dirty=false
  }
 }
}
