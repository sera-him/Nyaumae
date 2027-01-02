// Hand-tooled plates. Each book uses its own line engraving in a shared binding.
import * as T from './three.js'
export function pigment(canvas){
 const {width:w,height:h}=canvas
 const a=canvas.getContext('2d').getImageData(0,0,w,h).data
 const b=new Uint8Array(a.length)
 for(let j=0;j<h;j++)b.set(a.subarray(j*w*4,(j+1)*w*4),(h-1-j)*w*4)
 const t=new T.DataTexture(b,w,h)
 t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true
 t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;t.anisotropy=4
 return t
}
function plate(a,title){
 const c=document.createElement('canvas'),slip=a.binding==='slip',dossier=a.binding==='dossier',schoolbook=a.binding==='schoolbook';
 c.width=slip?360:dossier?432:schoolbook?384:576;c.height=slip?500:dossier?600:schoolbook?533:800
 const g=c.getContext('2d'),gold='#fbd48b',ivory='#fff2cf'
 if(slip||dossier||schoolbook)g.scale(c.width/576,c.height/800)
 g.fillStyle=a.dye;g.fillRect(0,0,576,800)
 for(let i=0;i<576;i+=3){g.fillStyle=i%2?'#00000010':'#ffffff0a';g.fillRect(i,0,1,800)}
 g.strokeStyle=gold;g.fillStyle=gold;g.lineWidth=3;g.textAlign='center'
 g.strokeRect(44,27,508,746);g.lineWidth=1.5;g.strokeRect(52,35,492,730)
 g.font='21px Georgia';g.fillText('Q I C H A O    •    F O L I O',298,96)
 g.save();g.translate(298,375)
 const pi=Math.PI,ring=(x,y,r,h=r,a=0)=>{g.beginPath();g.ellipse(x,y,r,h,a,0,pi*2);g.stroke()}
 const line=(...v)=>{g.beginPath();for(let i=0;i<v.length;i+=2)g.lineTo(v[i],v[i+1]);g.stroke()}
 const star=(x,y,r)=>{g.beginPath();for(let i=0;i<8;i++){let t=i*pi/4,l=i%2?r*.17:r;g.lineTo(x+l*Math.cos(t),y+l*Math.sin(t))}g.fill()}
 ring(0,0,194);ring(0,0,187);g.lineWidth=2.7
 for(let i=0;i<48;i++){g.rotate(pi/24);line(0,194,0,i%4?200:208)}
 g.save();g.beginPath();g.arc(0,0,186,0,2*pi);g.clip()
 if(a.motif==='dispatch'){
  // Restrained engraved sea contours, not a new corporate logo or fictional record.
  for(let j=0;j<7;j++){
   g.beginPath();for(let i=-145;i<=145;i+=5)g.lineTo(i,(-100+j*31)+13*Math.sin(i/42+j*.65)+7*Math.sin(i/18));g.stroke()
  }
  line(-128,-123,-128,122,128,122);ring(18,-32,31);ring(18,-32,23)
 }else if(a.motif==='academy'){
  // An individual school dossier cover with a balanced open-book line engraving.
  line(-130,-102,-16,-72,0,-59,16,-72,130,-102,130,91,16,124,0,133,-16,124,-130,91,-130,-102)
  line(0,-59,0,133)
  for(let j=0;j<5;j++){line(-107,-57+j*33,-18,-31+j*33);line(18,-31+j*33,107,-57+j*33)}
  ring(0,-132,19);line(-22,-132,22,-132);line(0,-154,0,-110)
 }else if(a.motif==='fieldnote'){
  // An original slim mathematical field-note cover, contrasting with the ruled memoir.
  for(let i=0;i<7;i++)line(-126,-102+i*33,126,-102+i*33)
  for(let x of [-95,-31,31,95])line(x,-133,x,133)
  line(-135,90,-77,12,-21,53,25,-44,77,-12,135,-91)
  for(const [x,y] of [[-135,90],[-77,12],[-21,53],[25,-44],[77,-12],[135,-91]])ring(x,y,6)
 }else if(a.motif==='notebook'){
  // A restrained hand-tooled ruled manuscript, distinct from the story edition.
  g.strokeRect(-126,-143,252,286)
  for(let k=0;k<9;k++)line(-101,-106+k*26,101,-106+k*26)
  line(-72,-135,-72,135)
  ring(0,0,119,39,-.6);ring(0,0,119,39,.6)
 }else if(a.motif==='orbit'){
  for(let i=0;i<4;i++)ring(0,0,158,47,i*.75)
  ring(0,0,29);star(0,0,23);star(142,-14,22);star(-114,104,17)
 }else if(a.motif==='stars'){
  line(-185,119,-123,42,-35,64,-19,-49,91,-104,181,-52);line(-19,-49,-110,-144)
  for(const [x,y,r] of [[-123,42,17],[-35,64,17],[-19,-49,54],[91,-104,21],[-110,-144,15]])star(x,y,r)
  for(let i=0;i<56;i++)star(Math.sin(i*71)*180,Math.cos(i*5.77)*145,2+i%5)
 }else if(a.motif==='foam'){
  for(let j=0;j<8;j++)ring(0,35,160-j*8,145-j*8)
  g.fillStyle=a.dye;g.fillRect(-200,0,400,210)
  for(let j=0;j<7;j++){g.beginPath();for(let i=-190;i<192;i+=4)g.lineTo(i,34+j*17+Math.sin(i/37+j*.3)*12);g.stroke()}
  for(const [x,y,r] of [[-84,3,17],[-44,-38,29],[31,-13,39],[78,-61,12],[105,-23,9]])ring(x,y,r)
 }else if(a.motif==='stride'){
  for(let i=0;i<24;i++){g.strokeRect(-170+i*13,145-i*12,13,200);if(!(i%5))line(-160,145-i*12,-145+i*3,145-i*12)}
  star(38,-115,32)
 }else if(a.motif==='kiln'){
  for(let i=0;i<10;i++)line(-190,144-i*7,-101,16-i*8,-40,44-i*6,74,-37-i*6,195,156-i*11)
  ring(-52,-74,41);for(let i=0;i<5;i++)ring(-52,-74,6+i*6)
 }else if(a.motif==='lattice'){
  for(let i=0;i<11;i++){g.rotate(pi/11);g.strokeRect(-110,-110,220,220)}
  for(let i=0;i<4;i++){g.rotate(pi/4);g.strokeRect(-47,-47,94,94)}
 }else{
  ring(0,-136,18);line(-116,92,-90,-42,-50,-108,50,-108,90,-42,116,92,-116,92)
  ring(0,-7,54);ring(0,-7,46);star(0,-7,28)
  for(let i=-1;i<=1;i++)ring(i*58,120,13)
 }
 g.restore();g.restore()
 g.font='bold 53px "Songti SC","Noto Serif CJK SC",serif';g.fillStyle=ivory;g.fillText(title,298,676,449)
 g.fillStyle=gold;g.font='19px serif';g.fillText(slip?'星界馆 · 薄札':dossier?'德澜思拓 · 资料':schoolbook?'哲华学校 · 资料':a.motif==='notebook'?'星界馆 · 手记':'潮　生　书　局',298,730)
 return pigment(c)
}
const cube=new T.BoxGeometry(),paper=new T.MeshStandardMaterial({color:0xffebc0}),metal=new T.MeshStandardMaterial({color:0xe5a646,metalness:.26,roughness:.32})
export function bind(a,title){
 const group=new T.Group(),dye=new T.MeshStandardMaterial({color:a.dye}),hinge=new T.Group()
 function rect(parent,mat,x,y,z,w,h,d){
  const m=new T.Mesh(cube,mat);m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m)
 }
 rect(group,paper,0,0,0,.345,.484,.053)
 rect(group,dye,0,0,-.031,.37,.51,.011)
 rect(group,dye,-.173,0,0,.027,.51,.067)
 if(!['slip','dossier','schoolbook'].includes(a.binding)){
  for(const y of [-.226,-.186,.186,.226])rect(group,metal,-.177,y,0,.026,.012,.074)
  rect(group,metal,.117,-.245,.009,.022,.105,.003)
 }
 group.add(hinge);hinge.position.set(-.185,0,.031)
 rect(hinge,dye,.185,0,0,.37,.51,.011)
 const face=new T.Mesh(new T.PlaneGeometry(.366,.505),new T.MeshBasicMaterial({map:plate(a,title)}))
 face.position.set(.185,0,.0062);hinge.add(face)
 if(a.binding==='slip'){
  // A pocket folio rather than a duplicate large volume. Scale remains through native pickup.
  group.scale.set(.62,.62,.38)
  group.position.set(a.x,a.y+.255*.62*Math.sin(a.lean)+.036*.38,a.z)
 }else if(a.binding==='dossier'||a.binding==='schoolbook'){
  const [scale,depth]=a.binding==='dossier'?[.90,.55]:[.72,.45]
  group.scale.set(scale,scale,depth)
  group.position.set(a.x,a.y+.255*scale*Math.sin(a.lean)+.036*depth,a.z)
 }else group.position.set(a.x,a.y+.255*Math.sin(a.lean)+.036,a.z)
 group.rotation.set(a.lean-Math.PI/2,a.face,0,'YXZ')
 return {group,hinge}
}

// Offset in Unicode code points is stable across font sizes and screens.
export function segments(text,size){
 const chars=Array.from(text),pages=[]
 let i=0
 while(i<chars.length){
  let n=Math.min(chars.length,i+size)
  if(n<chars.length){
   let k=n
   while(k>i+.65*size&&!/[。！？…\n.!?\s]/.test(chars[k-1]))k--
   if(k>i+.65*size)n=k
  }
  pages.push({offset:i,text:chars.slice(i,n).join('')});i=n
 }
 return pages
}
export async function readBook(root,book,a,leave,signal){
 const $=id=>root.querySelector('#'+id)
 root.className='reading'
 root.innerHTML='<div class="folio"><div class="folioBar"><span id="work"></span><button id="put">放回原处</button></div><div id="folioContents" hidden><label for="folioDirectory">章节目录 / Contents</label><select id="folioDirectory" aria-label="章节目录 / Contents"></select><small id="folioLanguage" hidden></small></div><article id="paperLeaf"><small id="part"></small><h2 id="chapter"></h2><div id="textBlock">翻开扉页…</div><div id="countLeaf"></div></article><div class="folioBar" id="turn"><button id="before">上一章</button><button id="back">上一页</button><button id="translate">EN</button><button id="forward">下一页</button><button id="after">下一章</button></div></div>'
 root.style.setProperty('--cloth',a.dye)
 $('put').onclick=leave;$('work').textContent=book.title;$('turn').hidden=true
 let data
 try{
  const response=await fetch('./'+book.file,{signal})
  if(!response.ok)throw Error()
  data=await response.json()
 }catch{if(!signal.aborted)$('textBlock').textContent='这一册暂时无法读取，请稍后重试。';return}
 if(signal.aborted)return
 const id='qichao.book.'+a.id
 let saved={}
 try{saved=JSON.parse(localStorage.getItem(id)||'{}')||{}}catch{}
 let lang=saved.lang==='en'&&data.en?'en':'zh',ch,leaf,parts
 // Directory uses the exact authored part/chapter arrays, never an inferred translation.
 function directory(){
  const select=$('folioDirectory');select.replaceChildren()
  let group,previous
  for(const [index,item] of data[lang].entries()){
   const label=item.part||(lang==='en'?'Chapters':'章节')
   if(!group||previous!==label){group=document.createElement('optgroup');group.label=label;select.append(group);previous=label}
   const option=document.createElement('option');option.value=String(index);option.textContent=item.title;group.append(option)
  }
  const note=$('folioLanguage'),partial=Array.isArray(data.en)&&data.en.length!==data.zh.length
  note.hidden=!partial
  if(partial)note.textContent=lang==='en'
   ?`English source: ${data.en.length} entries; Chinese original: ${data.zh.length}. Switch to Chinese for entries without a translation. Each language saves its own position.`
   :`中文原文共 ${data.zh.length} 章条，英文原件 ${data.en.length} 章条。缺译内容请读中文；两种语言分别续读。`
  $('folioContents').hidden=false
 }
 $('folioDirectory').onchange=e=>{open(Number(e.target.value));paint()}
 directory()
 function open(i=0,offset=0){
  ch=Math.max(0,Math.min(i,data[lang].length-1))
  if(!Number.isInteger(ch))ch=0
  const item=data[lang][ch]
  parts=segments(item.content,lang==='zh'?360:810)
  leaf=Math.max(0,parts.findLastIndex(p=>p.offset<=offset))
 }
 function paint(dir=0){
  const item=data[lang][ch],page=parts[leaf],en=lang==='en'
  $('work').textContent=en?book.en:book.title
  $('chapter').textContent=item.title;$('folioDirectory').value=String(ch)
  $('part').textContent=(item.part||'潮 生 书 局')+'   /   '+(ch+1)+' · '+data[lang].length
  $('textBlock').textContent=page.text;$('paperLeaf').lang=lang
  $('countLeaf').textContent='—   '+(leaf+1)+'   /   '+parts.length+'   —'
  $('before').disabled=!ch;$('after').disabled=ch+1===data[lang].length
  $('back').disabled=!ch&&!leaf;$('forward').disabled=$('after').disabled&&leaf===parts.length-1
  $('translate').hidden=!data.en;$('translate').textContent=en?'中文':'EN'
  $('turn').hidden=false
  const el=$('paperLeaf');el.scrollTop=0
  if(dir&&!matchMedia('(prefers-reduced-motion: reduce)').matches)el.animate([{transform:'perspective(1100px) rotateY('+(-dir*44)+'deg)',filter:'brightness(.74)'},{transform:'perspective(1100px) rotateY(0deg)',filter:'brightness(1)'}],{duration:310,easing:'ease-out'})
  saved[lang]={ch,offset:page.offset};saved.lang=lang
  try{localStorage.setItem(id,JSON.stringify(saved))}catch{}
 }
 function turn(d){
  if($(d<0?'back':'forward').disabled)return
  if(parts[leaf+d])leaf+=d
  else open(ch+d,d<0?Infinity:0)
  paint(d)
 }
 const resume=()=>{open(saved[lang]?.ch,saved[lang]?.offset);paint()}
 $('before').onclick=()=>{open(ch-1);paint(-1)}
 $('after').onclick=()=>{open(ch+1);paint(1)}
 $('back').onclick=()=>turn(-1);$('forward').onclick=()=>turn(1)
 $('translate').onclick=()=>{lang=lang==='zh'?'en':'zh';directory();resume()}
 let start
 $('paperLeaf').onpointerdown=e=>start=[e.clientX,e.clientY]
 $('paperLeaf').onpointerup=e=>{
  if(!start)return
  const dx=e.clientX-start[0],dy=e.clientY-start[1]
  if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*2)turn(dx<0?1:-1)
  start=null
 }
 resume()
}
