import {terrain} from './topography.js'
import {bounds,land} from './coast.js'
import {relief} from './relief.js'

// A compass bearing is not a position. The two diagrams have different frames and
// mutually exclusive drawing layers. Neither nation IDs nor voyage paths use lon/lat.
const encode=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export const islands=terrain.map(a=>[a.name,a.x,a.y,a.desc])
const W=640,H=526
function edge(rings){return rings.map(r=>'M'+r.map(p=>p.join(' ')).join('L')+'Z').join('')}
function soundings(){
 const contours=[]
 for(const [x,y,w,h,a] of [[286,-28,247,102,.4],[647,356,82,293,.4],[24,336,69,211,-.35],[350,266,41,74,.5]]){
  for(let k=0;k<9;k++){
   const pts=[]
   for(let j=0;j<180;j++){
    let t=j*Math.PI/90,u=w*Math.cos(t),v=h*Math.sin(t)
    let r=(1+k*.104)*(1+.1*Math.sin(t*3+k*.08)+.055*Math.sin(t*7)+.016*Math.cos(t*11+k*.17))
    pts.push([Math.round(x+(u*Math.cos(a)+v*Math.sin(a))*r),Math.round(y+(v*Math.cos(a)-u*Math.sin(a))*r)])
   }
   contours.push('<path d="'+edge([pts])+'"/>')
  }
 }
 return contours.join('')
}
const svgHead=`<defs>
 <pattern id="graticule" width="64" height="64" patternUnits="userSpaceOnUse">
 <path d="M0 0V64H64" stroke="#a3e3db" stroke-opacity=".14" stroke-width="1.4" fill="none"/>
 <path d="M0 5V0H5M59 0H64V5M64 59V64H59M0 59V64H5" stroke="#ace2dc" stroke-opacity=".34" fill="none"/></pattern>
 <radialGradient id="shelf"><stop stop-color="#42baaa" stop-opacity=".6"/><stop offset="1" stop-color="#1e737c" stop-opacity="0"/></radialGradient>
 </defs><rect width="100%" height="100%" fill="url(#graticule)"/>`
const compass=`<g transform="translate(570 63)" fill="none" stroke="#eac98c" stroke-width="1">
 <circle r="27"/><circle r="33" stroke-dasharray="1 5.48" stroke-width="4"/>
 <path d="M-40 0H40M0-40V40M-23 23L23 -23M-23 -23L23 23" opacity=".5"/>
 <path d="M0-32L7 0 0 28 -7 0Z" fill="#153448"/><path d="M0-32V0H-7ZM0 28V0H7Z" fill="#ffdf9e"/>
 <text y="-41" fill="#ffdf9e" font-size="17" stroke="none" text-anchor="middle">N</text></g>`
function chart(){
 const marks=terrain.filter(l=>l.x).map(a=>`<g id="mark-${a.id}" transform="translate(${a.x} ${a.y})">
 <circle r="47" fill="url(#shelf)"/>
 <g class="locator" fill="none" stroke="#ffd68d"><circle r="27" stroke-dasharray="2 6.48"/>
 <circle r="22" stroke-width="2"/><path d="M0-34V-18M-33 0H-18M33 0H18"/></g>
 <g transform="scale(.157)" stroke-linejoin="round"><path d="${edge(a.rings)}" fill="#4db4aa" stroke="#55cfbd55" stroke-width="32"/>
 <path d="${edge(a.rings)}" fill="#a7d395" stroke="#ffe6ac" stroke-width="6"/></g></g>`).join('')
 return `<div class="oceanGrid">
 <svg viewBox="0 0 640 526" aria-label="游戏方位图，北向济州岛，西向栖潮，东向九州"><title>西太平洋 · 架空海域</title>${svgHead}
 <g fill="none" stroke="#68beaf" stroke-width="1" stroke-opacity=".16">${soundings()}</g>
 <g fill="#bfdbdc" font-size="19" letter-spacing="3" text-anchor="middle">
 <text x="313" y="29">北望济州岛</text><text x="577" y="219">九州方向</text>
 <text x="51" y="123" fill="#ffdb93">往栖潮</text></g>${compass}
 <path d="M0 138Q48 133 89 168" stroke="#ffd487" stroke-width="2.3" stroke-dasharray="7 7" fill="none"/>
 <path d="M15 132L4 138 16 144" stroke="#ffd487" stroke-width="2" fill="none"/>
 <g fill="none" opacity=".45" stroke="#c4e9df" stroke-width="1.4"><path d="M5 6H635V520H5Z" stroke-dasharray="1 8"/></g>
 ${marks}</svg>
 ${terrain.filter(l=>l.x).map(a=>`<button data-atoll="${a.id}" aria-label="${encode(a.name)}" style="left:${100*a.x/W}%;top:${100*a.y/H}%"><span>${encode(a.name.slice(0,2))}</span></button>`).join('')}
 <button class="offshore" data-atoll="yuanxi" aria-label="远汐联邦"><i>远汐</i><i>外洋</i></button>
 </div>`
}
function real(){
 const [west,south,east,north]=bounds
 return `<div id="geo" hidden>
 <svg viewBox="0 0 550 472" role="img" aria-label="济州岛和九州西岸的现实岸线">
 <g fill="none" stroke="#b9f5f52b" stroke-width="1">
 <path d="M100 0V472M200 0V472M300 0V472M400 0V472M500 0V472M0 118H550M0 236H550M0 354H550"/></g>
 <g stroke="#c7dec7" stroke-width="1" fill="#5d9c90"><path d="${land.KOR}"/><path d="${land.JPN}"/></g>
 <g font-size="19" font-weight="500" fill="#e0f1da" text-anchor="middle">
 <text x="154" y="118">韩国 · 济州岛</text><text x="427" y="67">日本 · 九州</text><text x="430" y="171">五岛列岛</text>
 <text x="224" y="291" opacity=".67" font-size="24" letter-spacing="16">东海</text></g>
 <g fill="#ffdf9e" font-family="Georgia" font-size="17">
 <text x="14" y="27">${north}° N</text><text x="14" y="458">${south}° N</text>
 <text x="19" y="426">${west}° E</text><text x="458" y="458">${east}° E</text></g>
 </svg><small>Natural Earth 1:10m · v5.1.1　仅示陆地</small></div>`
}
export function seaChart(){
 return `<div class="folio">
 <div class="chartPage">
 <div class="chartTabs"><button id="fiction" aria-pressed="true">群岛方位</button><button id="reference" aria-pressed="false">现实参照</button></div>
 ${chart()}${real()}<div class="legend" id="scope">架空海域 · 非等比例　<span>栖潮至澄湾</span></div></div>
 <div class="specimen">
 <div class="modelView"><canvas id="relief" tabindex="0" aria-label="三维地形，拖动旋转，方向键调整。"></canvas>
 <div class="viewBtns"><button id="birdsEye">俯视</button><button id="resetView">复位</button></div>
 <div class="lens"><button id="enlarge" aria-label="放大">＋</button><button id="shrink" aria-label="缩小">−</button></div>
 <span class="dragHint">拖动旋转</span></div>
 <div class="record" aria-live="polite">
 <div class="nation"><h3 id="fullName"></h3><span id="habitat"></span></div>
 <p id="countryText"></p><p id="detail"></p></div>
 <div class="leaf"><button id="prevIsland" aria-label="上一岛">‹</button><small id="number"></small><button id="nextIsland" aria-label="下一岛">›</button>
 </div>
 </div></div>`
}
export function mountAtlas(el,start='chengwan'){
 const $=sel=>el.querySelector(sel),buttons=[...el.querySelectorAll('[data-atoll]')]
 let active=0,view
 function switchPage(isReal){
  $('#fiction').setAttribute('aria-pressed',!isReal)
  $('#reference').setAttribute('aria-pressed',isReal)
  $('#geo').hidden=!isReal;$('.oceanGrid').hidden=isReal
  $('#scope').innerHTML=isReal?'东经 125°–130.5°　北纬 30°–34°<br>群岛使用独立的虚构空间，不映射现实海域。':'架空海域 · 非等比例　<span>栖潮至澄湾</span>'
 }
 $('#fiction').onclick=()=>switchPage(false)
 $('#reference').onclick=()=>switchPage(true)
 const surface=$('#relief')
 try{view=relief(surface)}catch{
  $('.modelView').innerHTML='<p>三维视图暂不可用，仍可查阅海图。</p>'
 }
 function select(i){
  active=(i+terrain.length)%terrain.length
  const land=terrain[active]
  buttons.forEach(b=>{
   const yes=b.dataset.atoll===land.id
   b.setAttribute('aria-pressed',yes)
   $('#mark-'+b.dataset.atoll)?.classList.toggle('selected',yes)
  })
  $('#number').textContent=String(active+1).padStart(2,'0')+' / '+terrain.length
  $('#fullName').textContent=land.name;$('#habitat').textContent=land.terrain
  $('#countryText').textContent=land.desc
  $('#detail').textContent='造型手记　'+land.feature
  surface.setAttribute('aria-label',land.name+'三维地形，拖动旋转，方向键调整。')
  view?.select(land)
 }
 if(view){
  $('#birdsEye').onclick=()=>view.angle(true);$('#resetView').onclick=()=>view.angle()
  $('#enlarge').onclick=()=>view.magnify(1);$('#shrink').onclick=()=>view.magnify(-1)
 }
 buttons.forEach((b,i)=>b.onclick=()=>select(i))
 $('#prevIsland').onclick=()=>select(active-1);$('#nextIsland').onclick=()=>select(active+1)
 select(Math.max(0,terrain.findIndex(a=>a.id===start)))
 return ()=>view?.dispose()
}
