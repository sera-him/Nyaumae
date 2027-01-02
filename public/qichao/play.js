import {contact} from './residents.js'
import {canReturnToDonghai,returnToDonghai} from './bridge.js'
import {inland,nodes} from './bay-plan.js'
import {bayMap,fromHere,advance,targets,distanceLeft,apparatus,operate,motors,officeRide,inOffice,skyOffice} from './promenade.js'
import {human} from './dimensions.js'
import {floorAt,districtName,campusPlan} from './pavilion-plan.js'
import {install,mariner} from './physical.js'
import {focus,table,rabbitTable} from './placements.js'
import {editions,gameTitle} from './editions.js'
import {beach,cape,point,lanternWalk,portAction,portPlan} from './headland.js'
import {places,interaction,district,stairHeight,deck,quayPlan,flyover,duration} from './district.js'
import {deckFree} from './routes.js'
import {seaChart,mountAtlas} from './sea.js'
import {nations,travel} from './nations.js'
import {quay,voyage,disembark} from './ferry.js'
import {st as s,init,resize,render,world,cam,renderer,releaseForTransport} from './engine.js'
import {free,stops,nearest,under} from './routes.js'
const $=x=>document.getElementById(x),panel=$('panel'),read=$('read')
await init()
const hands=install(world,cam,renderer,resize,()=>{keys={};joy=[0,0];drag=null})
let goal,trip,returning=false
const bearing=(name,x,z)=>{trip=null;goal={name,x,z,island:away()};close();updateLocation()}
const mark=([n,x,z])=>bearing(n,x,z)
const pier=()=>bearing(away()?'返航泊位':'轮渡码头',10,away()?76:24)
const waypoint=i=>mark(stops[s.lift&&!under(i)?11:!s.lift&&under(i)?3:i])
function compass(){
 const hint=$('bearing')
 if(!goal){hint.hidden=true;return}
 if(trip?.length){
  const [x,z]=trip[0]
  hint.hidden=false
  $('needle').style.transform='rotate('+(Math.atan2(x-s.x,s.z-z)-s.yaw)+'rad)'
  $('range').textContent=goal.name+'　'+Math.ceil(distanceLeft(s,trip))+' m · 停下'
  return
 }
 const dx=goal.x-s.x,dz=goal.z-s.z,dist=Math.hypot(dx,dz)
 if(dist<1.65&&!(s.y>4&&s.x>35&&goal.x>109&&Math.abs(goal.z)<12)||away()!==goal.island){goal=null;hint.hidden=true;return}
 hint.hidden=false
 $('needle').style.transform='rotate('+(Math.atan2(dx,-dz)-s.yaw)+'rad)'
 $('range').textContent=goal.name+'　'+(s.y>4&&s.x>35&&(goal.x<36||goal.x>109&&Math.abs(goal.z)<12)?'请沿长阶下楼':Math.ceil(dist)+' m')
}
function cancelWalk(){
 if(trip){trip=null;goal=null;compass()}
}
$('bearing').onclick=()=>{goal=null;trip=null;compass()}
let upstairs=false,tour=null,stamp='',keys={},joy=[0,0],drag,phase=0,ride,near=-1,timer,step=0
try{step=Number(localStorage.tidalQuest)||0}catch{}
let disposeAtlas
function clearAtlas(){
 if(disposeAtlas){disposeAtlas();disposeAtlas=null;panel.classList.remove('marine')}
}
panel.onclose=clearAtlas
const close=()=>{clearAtlas();panel.close()}
function toast(str){clearTimeout(timer);$('notice').hidden=false;$('notice').textContent=str;timer=setTimeout(()=>$('notice').hidden=true,3000)}
function safe(t){return t.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')}
function page(title,body=''){
 clearAtlas()
 cancelWalk();keys={};joy=[0,0];read.innerHTML='<small>神经连接　/　潮汐手记</small><h2>'+title+'</h2>'+body+'<div class="actions"></div>';if(!panel.open)panel.showModal();panel.scrollTop=0
}
function btn(name,fn,cls='',parent=read.lastElementChild){let b=document.createElement('button');b.textContent=name;b.className=cls;b.onclick=fn;parent.append(b);return b}
$('dismiss').onclick=close;panel.onclick=e=>{if(e.target===panel)close()}
const key='nc.ferry.skip.v1'
let skip=matchMedia('(prefers-reduced-motion: reduce)').matches, crossing=null
try{if(localStorage.getItem(key)!==null)skip=localStorage.getItem(key)==='1'}catch{}
const away=()=>s.boat>50, dock=()=>!s.lift&&s.x>8.18&&s.x<12.25&&Math.abs(s.z-(away()?76:24))<2
function preference(){
 const label=document.createElement('label')
 label.className='pref'
 label.innerHTML='<input type="checkbox" id="autopass"> 默认跳过乘船动画'
 read.insertBefore(label,read.lastElementChild)
 const input=$('autopass');input.checked=skip
 input.onchange=()=>{skip=input.checked;try{localStorage.setItem(key,skip?'1':'0')}catch{toast('仅在本次游览中生效')}}
}
function port(){
 upstairs=false;
 close();if($('hud').hidden)hide();Object.assign(s,disembark(away()));s.yaw=Math.PI/2;updateLocation()
}
function tickets(){
 const back=away()
 page(back?'澄湾共和国 · 返航':'中国沿海 · 出港','<div class="manifest"><small>海上客运　/　西太平洋</small><h2>'+(back?'澄湾港　至　中国沿海':'中国沿海　至　澄湾港')+'</h2>跨海轮渡 · 航行动画 12 秒</div><p>航行中按空格或点按钮即可跳过。支线进度与感知状态会保留。</p>')
 preference()
 btn('确认登船',()=>{
 const back=away();close();if($('hud').hidden)hide();keys={};drag=null;joy=[0,0];near=-1
 crossing={back,start:performance.now()}
 if(skip)return arrive()
 $('hud').hidden=true;$('notice').hidden=true;$('sailing').hidden=false
 $('line').textContent=back?'澄湾港　至　中国沿海':'中国沿海　至　澄湾港'
 $('path').value=0;$('skip').focus()
 },'primary')
 // The candidate intercity connection is only available from the real
 // passenger quay with a valid same-tab departure, not from a content menu.
 if(!back&&canReturnToDonghai())btn('返回东海市 · 候选接驳',()=>{
  if(returning)return
  if(!returnToDonghai(undefined,undefined,undefined,()=>{returning=true;return releaseForTransport()}))toast('返程记录已失效，请通过原入口返回。')
 },'primary')
 btn('留在码头',close)
}
function arrive(){
 if(tour){
  const time=s.t
  Object.assign(s,tour.saved,{t:time});tour=null
  $('skip').textContent='跳过本次航行';$('sailing').hidden=true;$('hud').hidden=false;updateLocation()
  return
 }
 if(!crossing)return
 const at=!crossing.back
 Object.assign(s,disembark(at))
 crossing=null;keys={};updateLocation();$('sailing').hidden=true;$('hud').hidden=false
 toast(at?'已抵达澄湾港 · 前方是渔市，左转去灯塔':'已返回中国沿海 · 沿栈桥返回南岸')
}
$('skip').onclick=arrive
function islandInfo(){
 page(safe(nations.chengwan.name),'<small>西太平洋诸岛国　/　原作设定</small><div id="customs"></div><small>港区造型与航程为游览设计。</small>')
 for(const text of [nations.chengwan.desc,...travel]){const p=document.createElement('p');p.textContent=text;$('customs').append(p)}
 btn('群岛方位图',region)
 btn('标记返航泊位',pier,'primary');btn('继续漫游',close)
}
function go(i){
 if(ride)return
 upstairs=false;close();if($('hud').hidden)hide();s.boat=24;s.dir=1;let a=stops[i];s.x=a[1];s.z=a[2];s.yaw=a[3];s.pitch=a[4];s.lift=under(i)?-32:0;s.y=s.lift+1.6;s.deep=under(i)?1:0;s.dark=.46;updateLocation()
}
function region(id){
 page('西太平洋诸岛国',seaChart())
 panel.classList.add('marine')
 disposeAtlas=mountAtlas(read,typeof id==='string'?id:'chengwan')
 btn(away()?'返航泊位':'轮渡码头 · 去澄湾',pier,'primary');btn('返回本地地图',map)
}
function visit(i){
 const [,x,z,yaw,pitch,level]=places[i]
 upstairs=level===deck
 close();if($('hud').hidden)hide()
 Object.assign(s,{x,z,yaw,pitch,deep:0,lift:0,y:1.6+(level||stairHeight(x,z)),dark:.22,boat:24,dir:1})
 updateLocation()
}
function flight(){
 close()
 if($('hud').hidden)hide()
 keys={};drag=null;joy=[0,0];tour={start:performance.now(),saved:{...s}}
 $('hud').hidden=true;$('notice').hidden=true;$('sailing').hidden=false
 $('line').textContent='栖潮市 · 临海';$('skip').textContent='结束航拍';$('path').value=0;$('skip').focus()
}
function baySurvey(){
 page('回澜湾','<small>点地名沿街慢跑，移动、拖动画面或点方向条即可停下。金色为建筑，浅绿为檐下步道。</small><div id="streets" class="baymap">'+bayMap(s,false,trip)+'</div>')
 const m=$('streets')
 for(const [name,key,x,z] of targets){
  const button=btn(name,()=>{
   const [gx,gz]=nodes[key]
   if(upstairs||inOffice(s)||s.lift||s.y>3.2){
    bearing(name,gx,gz);toast('先回到地面，再沿街出发');return
   }
   const plan=fromHere(s.x,s.z,key)
   bearing(name,gx,gz)
   if(plan?.length>1){
    trip=plan.slice(1)
    goal={name,x:gx,z:gz,island:false}
    compass()
   }else toast(plan?'已经到了':'请先走到街边，然后再沿街慢跑')
  },'',m)
  button.style.left=(x+935)*100/1220+'%';button.style.top=(z+527)*100/1150+'%'
 }
 btn('沿湾航拍',flight,'primary');btn('老街详图',cityMap);btn('星界馆',academy);btn('继续步行',close)
}
function cityMap(){
 page('栖潮市','<small>中国沿海　/　游览创作　·　选择地图上的地名可指示方向</small><div id="streets">'+quayPlan(s.x,s.z,s.yaw)+'</div>')
 const m=$('streets')
 for(let [i,u,v] of [[0,-68,0],[3,-69,24],[4,-46,37],[6,-111,0],[8,-111,-33],[9,-111,36],[10,-37,0]]){
  let b=btn(places[i][0],()=>mark(places[i]),'',m);b.style.left=(u+146)*100/126+'%';b.style.top=(v+60)*100/120+'%'
 }
 btn('回澜湾全图',baySurvey,'primary');btn('环城航拍',flight);btn('照海楼下',()=>mark(places[6]));btn('海上学院',academy);btn('轮渡码头 · 去澄湾',pier);btn('群岛方位图',region)
 btn('清除指向',()=>{goal=null;close()})
}
function map(){
 if(!away()&&district(s.x,s.z))return baySurvey()
 academy()
}
function ashore(i){
 const [,x,z,yaw,pitch,h]=beach[i]
 upstairs=h?'lamp':false
 close();if($('hud').hidden)hide()
 Object.assign(s,{x,z,y:1.6+(h||0),yaw,pitch,deep:0,lift:0,boat:76,dir:1,dark:.15})
 updateLocation()
}
function portDetail(){
 const action=portAction(s.x,s.z)
 if(action==='登上灯塔')return ashore(4)
 if(action==='查阅群岛海图')return region()
 if(action==='查阅澄湾档案')return islandInfo()
 if(action==='看今日渔获'){
  page('鱼市的黑板','<small>澄湾港　/　游览创作</small><p>潮汐三号带回了鲭鱼和竹荚鱼。今天的第一筐留给学校食堂，第二筐送去冷库。船还没走，沿彩旗往南，在堤上能看见它。</p>')
  btn('标记望汐长堤',()=>mark(beach[1]),'primary')
 }else if(action==='查看冷链货单'){
  page('低温仓库','<small>澄湾港　/　游览创作</small><p>收货地是栖潮市的七月冰室。货单最末一栏写着「附赠一袋冰，替我留给那只从码头一路追来的猫。」</p>')
  btn('标记返航泊位',pier,'primary')
 }else return
 btn('继续走走',close)
}
function academy(){
 if(away()){
 page('澄湾港','<small>双岬内湾　/　选择地图上的地名可指示方向</small><div id="harbour">'+portPlan(s.x,s.z,s.yaw)+'</div><small>沿金色虚线穿过彩旗，在长堤尽头右转去灯塔。</small>')
 const m=$('harbour')
 for(const [i,u,v] of [[5,-11.5,67],[0,17.3,67],[1,16.2,90],[2,-7,96],[3,-4.7,109]]){
  let b=btn(i===0?'返航泊位':beach[i][0],i===0?pier:()=>mark(beach[i]),'',m)
  b.style.left=(u+23)*100/49+'%';b.style.top=(v-54)*100/59+'%'
 }
 btn('标记泊位',pier,'primary');btn('双岬灯塔',()=>mark(beach[2]))
 btn('群岛方位图',region);return
 }
 const y=s.y-human.eye
 const where=y>8?'三层':y>3?'二层':s.lift?'水下观测站':'首层'
 page('海上学院 · '+where,'<small>选择地名指示方向。主馆在穹顶以东，长阶沿中庭两侧布置。</small><div id="chart">'+campusPlan(s.x,s.z,s.yaw,y)+'</div>')
 const chart=$('chart')
 function label(name,x,z,fn){
  let b=btn(name,fn,'',chart)
  b.style.left=(x+40)*100/184+'%'
  b.style.top=(z+54)*100/105+'%'
 }
 for(let [name,x,z,index] of [['北岸潜降梯',-1,-28,3],['数学庭园',-21,9,2],['穹顶前厅',-1,-9,0],['观星台',23,9,5],['南岸码头',0,26,6]]){
  label(name,x,z,()=>waypoint(index))
 }
 const level=y>8?2:y>3?1:0
 for(const [name,x,z] of [[['科学馆','地方文献','个人研读'][level],75,-21],[['文学馆','馆藏书廊','学术阅览'][level],71,21]]){
  label(name,x,z,()=>bearing(name,78,z<0?-18.38:18.38))
 }
 label('环形阅读区',119,0,()=>bearing('环形阅读区 · 首层',122,0))
 if(!level)label('咖啡吧',108,21,()=>bearing('七月咖啡吧',103,11.21))
 btn('回澜湾全图',baySurvey,'primary');btn('轮渡码头',pier);btn('深海观测舱',()=>waypoint(4));btn('群岛方位图',region)

}
function progress(n){
 step=s.step=n;s.won=n===3;try{localStorage.tidalQuest=n}catch{}
 document.querySelectorAll('#quest i').forEach((a,i)=>a.classList.toggle('done',i<n))
 $('next').textContent=['去找米娅的飞船','在心界旋转三叶结','在共享视角读取声呐','去北廊看天上的鲸'][n]
}
progress(step)
function toggle(x=1-phase){phase=x;s.echo=1;$('layer').textContent=x?'心界':'共享';$('perceive').classList.toggle('on',!!x);toast(x?'心界 · 寻找蓝色光点':'共享 · 回到七月午后')}
function guide(){
 page('借走一片海','<p>'+['飞船的驾驶舱里塞着一张借书卡。从穹顶前厅往东，过观星台，沿鲸下的中庭走到底。在环形阅读区右手边的落地窗旁找米娅的豆袋。','切到心界，沿蓝色光点去西边寻找飞船，再转动三叶结。','从北岸乘梯下潜。切回共享视角，走近鲸前的仪表台。','鲸从观测舱游进了另一片海。到北廊，面朝栈桥尽头，切到心界抬头看。'][step]+'</p><small>原创支线　'+step+' / 3</small>')
 if(!away())btn('指示方向',()=>waypoint([1,2,12,10][step]),'primary')
 btn('继续步行',close)
 if(step===3)btn('重玩支线',()=>{progress(0);close()})
}
function cityAction(a){
 if(a.id==='tower')return visit(7)
 if(a.id==='campus'){
  page('哲华临河讲堂 · 门房便条','<p>天台的雨量筒刚换过。值日生请把旧的带去候潮亭，船长说它的刻度比船上的还准。</p>')
 }else if(a.id==='research'){
  page('德澜思拓 · 值班日志','<p>北岸，水下三十二米。换班前听见两声长鸣。按规定记作船笛。今天没有船经过。</p>')
 }else if(a.id==='quay'){
  page('栖潮埠','<p>去澄湾的客轮从海上学院南岸发船。沿岸向北走到连星桥，穿过数学庭园，沿环海长廊南行即可到达。</p>')
  btn('标记轮渡码头',pier,'primary');btn('查看群岛方位图',region)
 }else{
  page('榆荫里 · 留言板','<small>游览创作</small><p>谁家的蓝色自行车又停在书局门口？钥匙没拔，我给收在柜台里了。今晚放学记得来拿。</p><p>还有，下次去照海楼看列车，记得绕到楼的西边。东边只能看见海。</p>')
 }
 btn('继续走走',close)
}
function action(){
 cancelWalk()
 const item=apparatus(s)
 if(item?.[0]==='scope'){
  s.binoculars={yaw:s.yaw,pitch:s.pitch}
  s.yaw=2.732;s.pitch=.090;s.zoom=true;keys={};joy=[0,0];drag=null
  if(!$('hud').hidden)hide()
  else {$('curtain').style.display='block';resize()}
  toast('拖动环视 · 轻点画面或按 E 放下望远镜')
  return
 }
 if(item){
  ride=operate(s,item[0]);keys={};joy=[0,0];updateLocation();return
 }
 const work=focus(editions,s)
 if(work)return hands.take(work)
 if(upstairs==='lamp')return ashore(2)
 if(upstairs)return visit(6)
 const visitor=contact(s)
 if(visitor)return toast(visitor[0]+'　'+visitor[9])
 const a1=interaction(s.x,s.z)
 if(a1)return cityAction(a1)
 if(dock())return tickets()
 if(away())return portDetail()
 if(near<0||ride)return
 let i=near,a=stops[i]
 if(i===3||i===11){ride={from:s.lift,t:0};s.x=0;s.z=-28;s.pitch=.08;s.yaw=i===3?0:Math.PI;return}
 if(i===6)return hands.take(mariner)
 if(i===0){s.t+=5;return toast('行星仪 · 已推进轨道')}
 if(i===5){s.yaw=.285;s.pitch=.31;s.zoom=true;resize();return hide()}
 if(i===13){toggle();return}
 let notes={1:'草莓糖旁边的飞船少了一块舷窗。借书卡上写着「借一片能养鲸的海，暑假结束前还。」',2:'一条线绕过自己三次。它穿过窗边，停在北岸。',4:'声呐收到了两次回波。一次来自窗外，一次来自图书馆上空。',7:'米雅的模拟数据里，两条轨迹相距三十二米。把其中一条上下翻转，形状恰好吻合。',8:'画册里夹着一枚很旧的小猫发夹。合上书，小猫便躲进了纸做的森林。',10:'从这里回头，能透过穹顶看见南岸。',14:'来自海底的信号通过德澜思拓，传回科照真学院。'}
 if(i===1&&!step){if(phase)return toggle(0);progress(1)}
 if(i===2){s.spin+=1.2;if(step===1){if(phase)progress(2);else return toast('切到心界，再转一次三叶结')}}
 if(i===4&&phase)return toast('回波还在。切回共享视角看鲸。')
 if(i===4&&step===2)progress(3)
 page(a[0],'<small>栖潮手记</small><p>'+notes[i]+'</p>')
 if([1,2,4].includes(i))btn('追踪线索',guide,'primary')
 btn('返回',close)
}
function hide(){
 const clean=$('hud').hidden=!$('hud').hidden
 $('curtain').style.display=clean&&s.zoom?'block':'none'
 if(!clean){
  if(s.binoculars){Object.assign(s,s.binoculars);s.binoculars=null;keys={};$('notice').hidden=true}
  s.zoom=false
 }else toast('轻点画面或按 P 恢复操作')
 resize()
}
function options(){
 page('漫游设置','<p>拖动环视，左下摇杆移动，推到底快跑。走近书架看向书封，或在棋社靠近桌沿，轻点操作或按 E。电脑使用 WASD 移动，方向键转头，Shift 加速，Q 切换感知，M 本地地图（点回澜湾地名可沿路慢跑），G 海图，P 隐藏界面。</p><p>从连星桥经数学庭园抵达穹顶前厅。向东过望星桥进星界馆主馆，沿中庭两侧长阶上楼。去码头请从穹顶前厅向南走。点击方向提示可收起。</p>')
 preference();btn(s.quality?'切换到流畅':'切换到高清',()=>{autoQuality=false;s.quality=1-s.quality;resize();close()});btn('纯净画面',()=>{close();hide()})
}
for(let [id,f] of Object.entries({atlas:map,ocean:region,mini:map,options,photo:hide,act:action,perceive:()=>toggle(),quest:guide}))$(id).onclick=()=>{if(!ride)f()}
onkeydown=e=>{
 if(hands.active)return hands.key(e)
 if(s.binoculars){
  if(e.code.startsWith('Arrow'))keys[e.code]=1
  if(!e.repeat&&['KeyE','KeyP','Escape'].includes(e.code))hide()
  return
 }
 if(crossing||tour){e.preventDefault();if(!e.repeat&&["Space","Escape","Enter"].includes(e.code))arrive();return}
 if(panel.open||ride)return
 if(/^(Key[WASD]|Arrow|Escape)/.test(e.code))cancelWalk()
 keys[e.code]=1
 if(!e.repeat)({KeyE:action,KeyQ:()=>toggle(),KeyM:map,KeyG:region,KeyP:hide})[e.code]?.()
}
onkeyup=e=>keys[e.code]=0
onblur=()=>{keys={};joy=[0,0];drag=null}
let canvas=$('world')
canvas.onpointerdown=e=>{if(hands.active||crossing||tour)return;cancelWalk();canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,e.pointerId,0]}
canvas.onpointermove=e=>{if(drag?.[2]!==e.pointerId)return;let x=e.clientX-drag[0],y=e.clientY-drag[1],k=(s.zoom?.001:.0039);s.yaw-=x*k;s.pitch+=y*k;drag=[e.clientX,e.clientY,e.pointerId,drag[3]+Math.hypot(x,y)]}
canvas.onpointerup=e=>{if(drag&&drag[3]<6){if($('hud').hidden)hide();else if(focus(editions,s))action()}drag=null}
let stick=$('stick')
stick.onpointerdown=e=>{cancelWalk();stick.setPointerCapture(e.pointerId);stick.onpointermove(e)}
stick.onpointermove=e=>{if(!stick.hasPointerCapture(e.pointerId))return;let b=stick.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2,d=Math.max(38,Math.hypot(x,y));joy=[x/d,-y/d];$('knob').style.transform='translate('+38*x/d+'px,'+38*y/d+'px)'}
stick.onlostpointercapture=()=>{joy=[0,0];$('knob').style.transform=''}
let prev=performance.now(),age=0,slowFrames=0,autoQuality=true
function tick(now){
 if(returning)return
 if(!hands.active&&!panel.open&&!document.hidden&&autoQuality){
 slowFrames=now-prev>130?slowFrames+1:0
 if(slowFrames>=3){s.quality=0;autoQuality=false;resize()}
 }else slowFrames=0
 let dt=Math.min(.09,(now-prev)/1000);prev=now
 requestAnimationFrame(tick)
 if(panel.open)return
 if(hands.active)return hands.draw(now,s,render)
 hands.update(s)
 age+=dt;s.t+=dt;motors(s,dt);s.echo=Math.max(0,s.echo-dt);s.dark=Math.max(0,s.dark-2.5*dt);s.phase+=(phase-s.phase)*Math.min(1,dt*5)
 if(tour){
  const t=Math.max(0,(now-tour.start)/1000)
  if(t>=duration)arrive()
  else{
   const {title,...view}=flyover(t)
   Object.assign(s,view);$('line').textContent=title;$('path').value=t/duration;render();return
  }
 }
 if(crossing){
 const f=Math.max(0,(now-crossing.start)/12000)
 if(f>=1)arrive()
 else{Object.assign(s,voyage(crossing.back,f));$('path').value=f;render();return}
 }
 let k=c=>keys[c]||0
 let foot=s.x>=29?s.y-human.eye:0
 if(s.binoculars){
  s.yaw=Math.max(1.57,Math.min(4.02,s.yaw+(k('ArrowRight')-k('ArrowLeft'))*dt*.63))
  s.pitch=Math.max(-.24,Math.min(.91,s.pitch+(k('ArrowUp')-k('ArrowDown'))*dt*.47))
 }else if(ride?.office){
  if(officeRide(s,ride,dt)){
   ride=null;s.yaw=Math.PI
   toast(inOffice(s)?'六层中枢 · 走出轿厢后可环看内湾':'一层大堂')
  }
 }else if(ride){
 ride.t+=dt;let f=Math.min(1,ride.t/6)
 s.lift=ride.from+(-32-2*ride.from)*f*f*(3-2*f)
 if(f===1){ride=null;toast(s.lift?'向前走，穿过蓝色长廊':'已抵达北岸')}
 }else if(trip?.length){
  if(!advance(s,trip,dt)){cancelWalk();toast('前方不通，请改为步行')}
  else if(!trip.length){toast('已到达 · '+goal.name);cancelWalk()}
 }else{
 s.yaw+=(k('ArrowRight')-k('ArrowLeft'))*dt*1.67;s.pitch+=(k('ArrowUp')-k('ArrowDown'))*dt
 const stride=k('ShiftLeft')?human.jog:human.walk+(human.jog-human.walk)*Math.min(1,Math.max(0,(Math.hypot(...joy)-.86)/.14))
 let x=k('KeyD')-k('KeyA')+joy[0],z=k('KeyW')-k('KeyS')+joy[1],m=Math.sin(s.yaw),n=Math.cos(s.yaw),speed=dt*stride/Math.max(1,Math.hypot(x,z))
 let dx=(x*n+z*m)*speed/4,dz=(x*m-z*n)*speed/4
 const canWalk=inOffice(s)?skyOffice:upstairs==='lamp'?lanternWalk:upstairs?deckFree:free
 function move(x,z){
  if(!canWalk(x,z,!!s.lift,foot))return
  s.x=x;s.z=z
  foot=x>=29?floorAt(x,z,foot):0
 }
 for(let j=0;j<4;j++){move(s.x+dx,s.z);move(s.x,s.z+dz)}
 }
 s.pitch=Math.max(-1.45,Math.min(1.52,s.pitch));s.y=s.lift+(s.officeLift||0)+human.eye+(upstairs==='lamp'?point.y:upstairs?deck:s.x>=29?foot:stairHeight(s.x,s.z));s.deep=Math.min(1,Math.max(0,(-s.y-2)/5))
 updateLocation()
 $('controls').hidden=age>9
 render()
}
addEventListener('resize',()=>{resize();hands.resize()})
resize()
if(typeof location!=='undefined'){
 const key=location.hash.slice(1)
 const views={street:0,library:1,games:2,lane:3,pier:4,bridge:5,tower:6,deck:7,school:8,lab:9,sea:10,rail:11}
 const starts={courtyard:[-420.65,-323,.02,.133],elm:[-650,-134,.0,.055],harbor:[-265,320,-2.45,.235],survey:[-243,389.29,Math.PI,-.083]}
 if(Object.hasOwn(starts,key)){
  const [x,z,yaw,pitch]=starts[key];Object.assign(s,{x,z,yaw,pitch,boat:24,dir:1})
 }else if(Object.hasOwn(views,key))visit(views[key])
 else if(key==='terminal')port()
 else if(key==='academy')go(0)
 else if(key==='shelter')go(6)
 else if(key==='tour')flight()
 else if(key==='chengwan')ashore(2)
 else if(key==='promenade')ashore(1)
 else if(key==='light')ashore(4)
 else if(key==='islands'||key.startsWith('islands/'))region(key.split('/')[1])
 s.dark=0;updateLocation()
}
hands.update(s)
if(!panel.open)render()
requestAnimationFrame(()=>{$('load').hidden=true;requestAnimationFrame(tick)})

function updateLocation(){
 near=ride?-1:nearest(s.x,s.z,!!s.lift,s.y-human.eye)
 compass()
 const work=focus(editions,s)
 const city=district(s.x,s.z),place=city&&interaction(s.x,s.z)
 const dial=$('mini')
 dial.hidden=!city||!!upstairs
 if(!dial.hidden){
  const tag=Math.round(s.x*3)+','+Math.round(s.z*3)+','+Math.round(s.yaw*24)
  if(stamp!==tag){stamp=tag;dial.innerHTML=inland(s.x,s.z)?bayMap(s,true,trip):quayPlan(s.x,s.z,s.yaw,true)}
 }
 let ferryAction=upstairs==='lamp'?'回到堤岸':upstairs?'返回楼下':place?place.action:dock()?(away()?'乘船返回中国':'乘船去澄湾'):away()?portAction(s.x,s.z):''
 const item=apparatus(s)
 const visitor=contact(s)
 if(visitor&&!upstairs)ferryAction='和'+visitor[0]+'打招呼'
 if(item)ferryAction=item[1]
 if(ride)ferryAction=''
 if(work)ferryAction=work===table?'入座 · '+gameTitle:work===rabbitTable?'入座 · '+rabbitTable.title:'拿起《'+editions[work.id].title+'》'
 $('act').hidden=near<0&&!ferryAction
 let txt=ferryAction?'<kbd>E</kbd>'+safe(ferryAction):near<0?'':'<kbd>E</kbd>'+stops[near][8]
 if($('act').innerHTML!==txt)$('act').innerHTML=txt
 let loc=ride?.office?'观景电梯 · '+Math.round(s.officeLift)+' m':inOffice(s)?'德澜思拓 · 六层中枢':upstairs==='lamp'?'双岬灯塔 · 环廊':upstairs?'照海楼 · 望海台':(place?.title||city||cape(s.x,s.z)||quay(s.x,s.z)||districtName(s.x,s.z,s.y-human.eye))||(ride?'潜降梯 '+Math.round(s.lift)+' m':s.lift?'深海观测舱':Math.hypot(s.x,s.z)<12.4?'星界馆 · 穹顶前厅':s.x<-16?'数学庭园':s.x>16?'观星台':s.z>16?'南岸游艺场':s.z<-16?'北岸栈桥':'环海长廊')
 if($('place').textContent!==loc)$('place').textContent=loc
}
