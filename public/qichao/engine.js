import {walkers} from './residents.js'
import {canReturnToDonghai} from './bridge.js'
import * as T from './three.js'
import {batches,labels,lights} from './world.js'
import {geoV,geoF,postV,postF,bloomF,bgF,bgV,oceanF} from './shaders.js'
export {T}
export const renderer=new T.WebGLRenderer({antialias:false,alpha:false,powerPreference:'high-performance',canvas:document.getElementById('world')})
renderer.debug.onShaderError=(gl,p,v,f)=>{throw new Error(gl.getProgramInfoLog(p)+gl.getShaderInfoLog(v)+gl.getShaderInfoLog(f))}
const W=T.Vector3,M=T.Matrix4,F=T.Float32BufferAttribute,B=T.BufferAttribute
const world=new T.Scene(),cam=new T.PerspectiveCamera(65,1,.046,460),mirrorCam=cam.clone()
const gl=renderer.getContext(), info=gl.getExtension('WEBGL_debug_renderer_info')
const softGPU=!!info&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
const bridgeArrival=canReturnToDonghai()
const compact=softGPU||bridgeArrival||matchMedia('(pointer:coarse)').matches
const shadowSize=Math.min((softGPU||bridgeArrival)?768:compact?1280:3072,renderer.capabilities.maxTextureSize)
const light=new T.OrthographicCamera(-38,38,33,-33,1,148)
light.position.set(.84,.413,-.49).normalize().multiplyScalar(68)
light.lookAt(0,0,0);light.updateMatrixWorld()
function noises(){
 let m=512,arr=new Uint8Array(m*m*4),s=22,rand=()=>((s=Math.imul(s,16807)>>>0)/4294967296)
 for(let j=0;j<m*m;j++){
 arr[j*4+2]=rand()*255
 if(rand()>.994)arr[j*4+3]=rand()*245
 }
 function sample(x,y,k){
 let a=Math.floor(x/k),b=Math.floor(y/k),u=x/k-a,v=y/k-b
 u=u*u*(3-2*u);v=v*v*(3-2*v)
 let get=(a,b)=>arr[4*((a%(m/k))+(b%(m/k))*m)+2]
 return ((1-u)*get(a,b)+u*get(a+1,b))*(1-v)+((1-u)*get(a,b+1)+u*get(a+1,b+1))*v
 }
 for(let y=0;y<m;y++)for(let x=0;x<m;x++){
 let j=(x+y*m)*4;arr[j]=sample(x,y,16)
 arr[j+1]=.385*sample(x,y,64)+.244*sample(x,y,32)+.159*sample(x,y,16)+.104*sample(x,y,8)+.067*sample(x,y,4)+.041*sample(x,y,2)
 }
 let tex=new T.DataTexture(arr,m,m);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.needsUpdate=true;return tex
}
const target=(depth=true,s=2)=>{let a=new T.WebGLRenderTarget(s,s,{depthBuffer:depth,type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType});return a}
const westLight=new T.OrthographicCamera(-92,92,94,-94,1,342)
westLight.position.set(.84,.413,-.49).normalize().multiplyScalar(166).add(new W(-93,7,0))
westLight.lookAt(-93,7,0);westLight.updateMatrixWorld()
const westShadow=new T.WebGLRenderTarget(shadowSize,shadowSize,{depthTexture:new T.DepthTexture(shadowSize,shadowSize)})
const shadow=new T.WebGLRenderTarget(shadowSize,shadowSize,{depthTexture:new T.DepthTexture(shadowSize,shadowSize)})
const capeLight=light.clone()
capeLight.position.add(new W(0,0,89));capeLight.updateMatrixWorld()
const islandSize=compact?768:1536
const islandShadow=new T.WebGLRenderTarget(islandSize,islandSize,{depthTexture:new T.DepthTexture(islandSize,islandSize)})
// Give the distant reading bay its own sun frustum instead of sacrificing the city's texel density.
const libraryLight=new T.OrthographicCamera(-58,58,52,-52,1,238)
libraryLight.position.set(.84,.413,-.49).normalize().multiplyScalar(114).add(new W(82,9,0))
libraryLight.lookAt(82,9,0);libraryLight.updateMatrixWorld()
const pavilionShadow=new T.WebGLRenderTarget(shadowSize,shadowSize,{depthTexture:new T.DepthTexture(shadowSize,shadowSize)})
const main=target(),reflection=target(),ping=target(false),pong=target(false)
main.depthTexture=new T.DepthTexture(2,2)
const neutralShadow=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);neutralShadow.needsUpdate=true
const shadowReady={main:false,west:false,pavilion:false,island:false}
const val=value=>({value})
const U={soundings:val(0),pavilionMatrix:val(new M().multiplyMatrices(libraryLight.projectionMatrix,libraryLight.matrixWorldInverse)),pavilionTex:val(pavilionShadow.depthTexture),portView:val(0),seaMist:val(0),tick:val(0),phase:val(0),depthMix:val(0),pass:val(0),floorH:val(0),pixels:val(new T.Vector2()),noiseTex:val(noises()),lightMatrix:val(new M().multiplyMatrices(light.projectionMatrix,light.matrixWorldInverse)),shadowTex:val(shadow.depthTexture),westMatrix:val(new M().multiplyMatrices(westLight.projectionMatrix,westLight.matrixWorldInverse)),westTex:val(westShadow.depthTexture),mirrorTex:val(null),echo:val(0),dark:val(0),quality:val(1),invPV:val(new M()),eye:val(cam.position)}
function shader(vertexShader,fragmentShader,extra={},opts={}){return new T.ShaderMaterial({uniforms:{...U,...extra},vertexShader,fragmentShader,side:T.DoubleSide,...opts})}
const mtl=shader(geoV,geoF,{glass:val(0),ghost:val(0),swim:val(0)})
const glass=shader(geoV,geoF,{glass:val(1),ghost:val(0),swim:val(0)},{transparent:true,depthWrite:false})
const whale=shader(geoV,geoF,{glass:val(0),ghost:val(0),swim:val(1)})
const occluder=new T.ShaderMaterial({side:T.DoubleSide,colorWrite:false,
 vertexShader:'void main(){vec3 wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}',
 fragmentShader:'void main(){gl_FragColor=vec4(0.);}'})
const depthMat=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false})
const background=new T.Mesh(new T.SphereGeometry(348,48,24),shader(bgV,bgF,{}, {depthWrite:false,side:T.BackSide}))
background.renderOrder=100
const ocean=new T.Mesh(new T.PlaneGeometry(530,530),shader(bgV,oceanF))
ocean.position.y=-3.3;ocean.rotation.x=-Math.PI/2;ocean.renderOrder=67
const flat=new T.OrthographicCamera(-1,1,1,-1,.1,10),plane=new T.PlaneGeometry(2,2)
const blur=new T.Mesh(plane,shader(postV,bloomF,{src:val(null),stepUV:val(new T.Vector2()),first:val(1)}))
const post=new T.Mesh(plane,shader(postV,postF,{src:val(main.texture),depthTex:val(main.depthTexture),bloomTex:val(pong.texture)}))
post.frustumCulled=blur.frustumCulled=false
const terrain=[],moving=[],panes=[],byname={},lettering=[],pendingLabels=[]
function plaque({p,a,width,height,title,small,style}){
 const can=document.createElement('canvas');can.width=style>=12?192:style>=2?704:512;can.height=Math.round(can.width*height/width)
 const ctx=can.getContext('2d',{willReadFrequently:true}),h=can.height
 ctx.scale(can.width/768,1)
 const shop=style>=2,colors=['#0c4a49','#863534','#203652','#a74232','#972d23','#236068','#174532','#663247']
 ctx.fillStyle=shop?colors[(style>=12?style-12:style-2)%8]:'#102534';ctx.fillRect(0,0,768,h)
 ctx.textAlign='center';ctx.fillStyle='#ffe6a5';ctx.strokeStyle='#b18a47';ctx.lineWidth=2;ctx.strokeRect(5,5,758,h-10)
 if(style>=12){
 ctx.strokeStyle='#efb74e';ctx.lineWidth=9;ctx.strokeRect(22,7,724,h-14)
 ctx.scale(768/can.width,1)
 ctx.fillStyle='#ffe6b9';ctx.font='bold '+can.width*.652+'px serif'
 for(let i=0;i<title.length;i++)ctx.fillText(title[i],can.width/2,h*(.409+.391*i))
 }else if(shop){
 ctx.font='bold '+h*.54+'px serif';ctx.fillText(title.split('').join('  '),384,h*.574,633)
 ctx.font=h*.195+'px Georgia';ctx.fillText(small.split('').join(' '),384,h*.851,554)
 for(let x of [47,721]){
 ctx.save();ctx.translate(x,h*.516);ctx.scale(1.5,1);ctx.rotate(.785)
 ctx.fillStyle='#ffd98e';ctx.fillRect(-9,-9,18,18);ctx.restore()
 }
 }else if(style===1){
 ctx.fillStyle='#7df8f6';ctx.font='25px monospace';ctx.fillText('DELENS   /   SIMULATION    M-07',384,48)
 for(let j=0;j<13;j++){
 ctx.strokeStyle=j%2?'#32dacf':'#dd814c';ctx.beginPath()
 for(let x=0;x<690;x+=2)ctx.lineTo(38+x,h*.5+Math.sin(x*.014+j*.11)*114*Math.sin(x*.003+j*.12)+j*6)
 ctx.stroke()
 }
 }else{
 ctx.font='bold '+h*.44+'px serif';ctx.fillText(title,384,h*.54,701)
 ctx.font=h*.21+'px serif';ctx.fillText(small.split('').join(' '),384,h*.843,709)
 }
 // Upload a fixed RGBA texture, independent of the browser's canvas colour space.
 const pixels=ctx.getImageData(0,0,can.width,h).data
 const tex=new T.DataTexture(new Uint8Array(pixels.buffer),can.width,h)
 tex.anisotropy=4;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true
 let m=new T.Mesh(new T.PlaneGeometry(width,height),new T.ShaderMaterial({
  uniforms:{signMap:{value:tex},phase:U.phase},
  vertexShader:`varying vec2 uv0;
  void main(){uv0=vec2(uv.x,1.-uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform sampler2D signMap;uniform float phase;varying vec2 uv0;
  void main(){vec3 rgb=texture2D(signMap,uv0).rgb;
   gl_FragColor=vec4(rgb*rgb*(1.05+.28*phase)+.021*rgb,1.);}`
 }))
 m.position.set(...p);m.rotation.y=a;world.add(m);m.userData.port=title&&p[2]>60&&p[2]<130&&p[0]>-20;lettering.push(m)
}
export async function init(){
 let baked=new Uint8Array(await (await fetch('./lit.bin')).arrayBuffer())
 let ptr=0
 for(let b of batches){
 let g=new T.BufferGeometry(),len=b.p.length/3*4
 g.setAttribute('position',new B(b.p,3));g.setAttribute('normal',new B(b.n,3));g.setAttribute('paint',new B(b.c,4))
 let chunk=baked.subarray(ptr,ptr+len)
 if(chunk.length!==len||b===batches.at(-1)&&ptr+len!==baked.length)throw new Error('光照缓存与模型不匹配，请刷新页面')
 g.setAttribute('light',new B(chunk,4,true));ptr+=len
 g.setIndex(new B(b.i,1))
 const m=new T.Mesh(g,b.mode==='glass'?glass:b.mode.startsWith('whale')?whale:mtl)
 m.name=b.name;byname[m.name]=m
 if(b.mode){let p=new W(...b.pivot);g.translate(-p.x,-p.y,-p.z);m.position.copy(p);m.userData={p,mode:b.mode};moving.push(m)}
 if(b.mode==='glass')panes.push(m)
 if(!b.mode){
  g.computeBoundingSphere()
  const c=g.boundingSphere
  const radius=b.name.startsWith('Huilan /')?(/urban fabric|Zhihua|DEL|houses|street/.test(b.name)?224:148):b.name.includes('skyline')?295:b.name.includes('colonnade')?98:b.name.includes('照海楼')?152:b.name.includes('榆荫')?107:b.name.includes('canopy')?73:110
  terrain.push([m,c.center,c.radius+radius,b.name.includes('Abyss')||b.name.includes('Reef')||b.name.includes('thermal vents'),c.radius])
 }
 world.add(m)
 }
 for(let m of moving)m.visible=!m.userData.mode.startsWith('trawler')&&!m.userData.mode.startsWith('gull')&&m.userData.mode!=='metro'&&!['ferry','wake','glass','whale','whaleSky','ship','bird','school','jelly'].includes(m.userData.mode)
 if(compact){
  // A terminal arrival must not upload the four distant shadow atlases, entire
  // island, and every decorative sign before the visitor can even see them.
  // A neutral depth texture is valid for regions not yet visited.
  U.shadowTex.value=U.westTex.value=U.pavilionTex.value=neutralShadow
  pendingLabels.push(...labels)
 }else{
  world.overrideMaterial=depthMat
  for(const [m] of terrain)m.visible=!m.name.startsWith('Chengwan')
  renderer.setRenderTarget(shadow);renderer.render(world,light)
  renderer.setRenderTarget(westShadow);renderer.render(world,westLight)
  renderer.setRenderTarget(pavilionShadow);renderer.render(world,libraryLight)
  for(const [m] of terrain)m.visible=m.name.startsWith('Chengwan')
  for(const m of moving)m.visible=false
  renderer.setRenderTarget(islandShadow);renderer.render(world,capeLight)
  world.overrideMaterial=null;renderer.setRenderTarget(null)
  shadowReady.main=shadowReady.west=shadowReady.pavilion=shadowReady.island=true
  labels.forEach(plaque)
 }
 world.add(background,ocean,motes.mesh)
}
export const st={x:-53.65,y:1.6,z:.82,yaw:-1.555,pitch:.129,phase:0,deep:0,dark:0,echo:0,quality:compact?0:1,t:0,lift:0,won:false,spin:0,signal:false}
let width,height
export function resize(){
 let w=innerWidth,h=innerHeight
 let scale=Math.min(devicePixelRatio,Math.sqrt((st.quality?2100000:bridgeArrival?280000:softGPU?355000:780000)/(w*h)),st.quality?2:1)
 width=Math.max(2,Math.round(w*scale/2)*2);height=Math.max(2,Math.round(h*scale/2)*2)
 renderer.setSize(width,height,false);U.pixels.value.set(width,height)
 for(let c of [cam,mirrorCam]){c.aspect=w/h;c.fov=st.zoom?23:c.aspect<.9?77:64;c.updateProjectionMatrix()}
 main.setSize(width,height);reflection.setSize(width/2,height/2);for(let a of [ping,pong])a.setSize(Math.ceil(width/4),Math.ceil(height/4))
}
const sat=t=>Math.max(0,Math.min(1,t))
// Stabilize the shadow frustum in 32 m cells. Reuse the original western atlas
// on low-memory devices; a trip to the islands never borrows that depth target.
let shadowKey=compact?'':'quay'
function bakeCompactShadow(target,camera,island,x,z,range){
 const previous=world.children.map(m=>[m,m.visible])
 for(const [m] of previous)m.visible=false
 for(const [m,center,,,radius] of terrain){
  m.visible=m.name.startsWith('Chengwan')===island&&Math.hypot(center.x-x,center.z-z)<radius+range
 }
 world.overrideMaterial=depthMat
 renderer.setRenderTarget(target);renderer.render(world,camera)
 renderer.setRenderTarget(null);world.overrideMaterial=null
 for(const [m,visible] of previous)m.visible=visible
}
function relight(x,z){
 const old=x>-155&&Math.abs(z)<66
 const u=old?-93:32*Math.round(x/32), v=old?0:32*Math.round(z/32)
 const id=old?'quay':u+'/'+v
 if(id===shadowKey)return
 shadowKey=id
 westLight.position.set(.84,.413,-.49).normalize().multiplyScalar(166).add(new W(u,7,v))
 westLight.lookAt(u,7,v);westLight.updateMatrixWorld()
 U.westMatrix.value.multiplyMatrices(westLight.projectionMatrix,westLight.matrixWorldInverse)
 if(compact){bakeCompactShadow(westShadow,westLight,false,u,v,120);shadowReady.west=true;U.westTex.value=westShadow.depthTexture;return}
 const visible=world.children.filter(m=>m.visible)
 for(const m of visible)m.visible=false
 for(const [m] of terrain)m.visible=!m.name.startsWith('Chengwan')
 world.overrideMaterial=depthMat
 renderer.setRenderTarget(westShadow);renderer.render(world,westLight)
 renderer.setRenderTarget(null);world.overrideMaterial=null
 for(const [m] of terrain)m.visible=false
 for(const m of visible)m.visible=true
}
let released=false
export function releaseForTransport(){
 if(released)return;released=true
 const geometries=new Set(),materials=new Set(),textures=new Set()
 const targets=[main,reflection,ping,pong,shadow,westShadow,pavilionShadow,islandShadow]
 const owned=new Set(targets.flatMap(t=>[t.texture,t.depthTexture]).filter(Boolean))
 function collect(object){
  if(object.geometry)geometries.add(object.geometry)
  for(const mat of Array.isArray(object.material)?object.material:object.material?[object.material]:[]){
   materials.add(mat)
   for(const v of Object.values(mat))if(v?.isTexture&&!owned.has(v))textures.add(v)
   for(const u of Object.values(mat.uniforms||{}))if(u?.value?.isTexture&&!owned.has(u.value))textures.add(u.value)
  }
 }
 world.traverse(collect);collect(blur);collect(post)
 for(const u of Object.values(U))if(u?.value?.isTexture&&!owned.has(u.value))textures.add(u.value)
 try{renderer.setRenderTarget(null);renderer.getContext().finish()}catch{}
 for(const item of [...geometries,...materials,...textures,...targets])try{item.dispose()}catch{}
 try{
  renderer.renderLists.dispose();renderer.dispose()
  // Flush GPU deletions, not just the preceding draws; wait on the handoff
  // before the next native renderer allocates its own buffers.
  if(!gl.isContextLost())gl.finish()
 }catch{}
 neutralShadow.dispose();world.clear();terrain.length=moving.length=panes.length=lettering.length=pendingLabels.length=0
 for(const name of Object.keys(byname))delete byname[name]
 // Don't retain the 3.3M-vertex CPU backing arrays in the outgoing document.
 batches.length=0
 return new Promise(resolve=>setTimeout(resolve,450))
}
export function render(){
 if(released)return
 let {x,y,z,pitch,yaw,t,deep,phase}=st
 // Look through the objectives. The walker remains at the same point on the deck.
 if(st.binoculars){x=23.49;y=1.592;z=424.88}
 cam.position.set(x,y,z);cam.rotation.set(pitch,-yaw,0,'YXZ');cam.updateMatrixWorld()
 U.invPV.value.multiplyMatrices(cam.matrixWorld,cam.projectionMatrixInverse)
 U.soundings.value=st.soundings||0;U.tick.value=t;U.phase.value=phase;U.depthMix.value=deep;U.dark.value=st.dark;U.echo.value=st.echo;U.quality.value=st.quality
 const offshore=st.boat>50
 ocean.position.set(x,-3.3,z)
 const quietQuay=bridgeArrival&&!offshore&&x>-20&&x<35&&z>11&&z<50&&st.quality<.5
 if(compact){
  if(offshore){
   if(!shadowReady.island){bakeCompactShadow(islandShadow,capeLight,true,0,89,100);shadowReady.island=true}
  }else{
   if(!shadowReady.main&&Math.abs(x)<65&&Math.abs(z)<105){bakeCompactShadow(shadow,light,false,0,0,100);shadowReady.main=true}
   if(x<-25||Math.abs(z)>85)relight(x,z)
   if(!shadowReady.pavilion&&x>24&&Math.abs(z)<95){bakeCompactShadow(pavilionShadow,libraryLight,false,82,0,115);shadowReady.pavilion=true;U.pavilionTex.value=pavilionShadow.depthTexture}
  }
 }else if(!offshore)relight(x,z)
 const keyLight=offshore?capeLight:light
 U.lightMatrix.value.multiplyMatrices(keyLight.projectionMatrix,keyLight.matrixWorldInverse)
 U.shadowTex.value=(offshore?shadowReady.island:shadowReady.main)?(offshore?islandShadow:shadow).depthTexture:neutralShadow
 U.portView.value=+offshore;U.seaMist.value=st.mist||0
 let h=st.lift
 U.floorH.value=h
 ocean.visible=y>-3.24
 motes.update(t,phase)
 updateResidents(st)
 // These two rooms have three closed walls. Test the actual aperture, including
 // the full horizontal and vertical field of view, before omitting the street.
 const room=Math.abs(x+58.9)<3.07&&Math.abs(z)>6.47&&Math.abs(z)<14.75&&y>.1&&y<3.5
 const door=room&&new T.Box3(new W(-59.68,0,Math.sign(z)*6.2-.15),new W(-58.12,3.54,Math.sign(z)*6.2+.15))
 const interior=room&&!new T.Frustum().setFromProjectionMatrix(new M().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)).intersectsBox(door)
 const wall=z<0?'Qichao / 潮生书局':'Qichao / 因派棋社'
 for(let [m,p,lim,submerged,radius] of terrain){
  if(interior){m.visible=m.name===wall;continue}
  if(m.name.startsWith('Chengwan')!==offshore){m.visible=false;continue}
  // Keep the nearby authentic quay and coastline, but do not upload remote
  // building interiors during a compact candidate-transfer stop.
  const horizon=/skyline|headland|coast|limestone|quay and stone paths/.test(m.name)
  const distance=quietQuay&&!horizon?Math.min(lim,radius+64):lim
  m.visible=submerged?y<1&&x>-34:y>-17&&p.distanceToSquared(cam.position)<distance*distance
  if(m.visible&&m.name.startsWith('Pavilion / ')){
   // Keep the coastline silhouette. Omit the book spines on storeys hidden by a slab.
   const section=m.name.slice(11)
   if(section.startsWith('rooms ')){
    const [,level,side]=section.split(' ').map(Number)
    if(x<18||x>145||Math.abs(y-(level*5.4+2.7))>8.5&&Math.abs(z)>12&&Math.sign(z)===side)m.visible=false
   }else if(x<68&&['five readers','bakery'].includes(section))m.visible=false
  }
  if(!m.visible||st.quality||submerged||y>8)continue
  // Occluded interiors. Leave tower, roofs, the dome and skylines visible.
  if(/Rare books|Window seats|curiosities/.test(m.name)&&Math.hypot(x,z)>32)m.visible=false
  if(m.name.includes('榆荫里')&&Math.abs(p.z-z)>27&&x<-55&&x>-81)m.visible=false
  if(m.name.includes('western edge')&&x>-67)m.visible=false
 }
 if(compact&&!interior){
  for(let i=pendingLabels.length-1;i>=0;i--){
   const label=pendingLabels[i],p=label.p
   if(Math.hypot(p[0]-x,p[1]-y,p[2]-z)<80){plaque(label);pendingLabels.splice(i,1)}
  }
 }
 for(let m of lettering)m.visible=!interior&&m.userData.port===offshore&&!st.mist&&m.position.distanceToSquared(cam.position)<(m.geometry.parameters.width<2?40:70)**2
 for(let m of moving){
 if(interior){m.visible=false;continue}
 let {p,mode}=m.userData
 if(mode!=='ferry'&&mode!=='wake'&&mode.startsWith('trawler')!==offshore){m.visible=false;continue}
 m.visible=true
 if(mode.startsWith('trawler')){
  const a=t*.91+p.z
  m.position.y=p.y+.094*Math.sin(a)
  m.rotation.set(.013*Math.cos(a),.019*Math.sin(a*.6),.046*Math.sin(a))
 }else if(mode==='metro'){
  const track=(t*10.5+429)%1120-470
  m.position.set(-137-Math.min(49,Math.max(0,(track-282)*49/148))-Math.max(0,(track-430)*6/214),10.466,track)
  m.rotation.y=track<282?0:track<430?-.32:-.028
 }else if(mode.startsWith('gull')){
  let i=Number(mode.slice(4)),a=.265*t+i*1.64,k=i%3*4.3
  m.position.set(-45+(18+k)*Math.cos(a),10+i*1.53+1.47*Math.sin(a*2),7+36*Math.sin(a))
  m.rotation.set(.04*Math.cos(a),-a,.31*Math.sin(t*1.25+i))
 }
 if(mode==='ferry'||mode==='wake'){
 let wake=mode==='wake'
 m.visible=!wake||st.wake>0
 m.position.set(16,wake?0:Math.sin(t*1.24)*.057,st.boat??24)
 m.rotation.set(wake?0:.009*Math.cos(t*.86),st.dir===-1?Math.PI:0,wake?0:.009*Math.sin(t*1.24))
 if(wake){m.scale.z=st.wake||.001;m.position.z-=st.dir*(t*3%1)}
 }
 if((mode==='jelly'||mode==='school'||mode==='whale')&&y>=0){m.visible=false;continue}
 if(mode==='lift')m.position.y=st.lift
 if(mode==='towerCar')m.position.y=st.officeLift||0
 if(mode==='globe'){m.rotation.set(0,(st.globe||0)+t*.041,-.38,'ZXY')}
 if(mode==='solarDial'){m.rotation.y=(st.dial||0)+t*.142}
 if(mode==='supply'){m.position.y=p.y+.106*Math.sin(t*.6);m.rotation.z=.009*Math.cos(t*.6)}
 if(mode==='jelly'){m.position.y=p.y+.48*Math.sin(t*.67+p.x);m.position.x=p.x+.68*Math.sin(.37*t+p.z);m.scale.y=1+.121*Math.sin(t*1.673+p.z)}
 if(mode==='whale'||mode==='whaleSky'){
 let sky=mode==='whaleSky'
 m.visible=!sky||(phase>.48&&st.won)
 m.position.set(p.x-(sky?8:5.77)*Math.sin(t*.208),p.y+.88*Math.cos(t*.226),p.z+1.93*Math.cos(t*.208))
 m.rotation.y=.44*Math.sin(t*.208);m.rotation.z=.09*Math.sin(t)
 m.scale.setScalar(sky?1.85:1.21)
 }
 if(mode==='school'){m.position.x=p.x-2.8*Math.sin(t*.43+p.z);m.position.y=p.y+.66*Math.sin(t*.56+p.x);m.position.z=p.z+2*Math.cos(t*.43+p.z);m.rotation.y=t*.43+p.z}
 if(mode==='knot'){m.rotation.y=-.177*t-st.spin;m.position.y=p.y+.11*Math.sin(t)}
 if(mode==='spin')m.rotation.y=t*.115
 if(mode.startsWith('orbit'))m.rotation.y=t*[.15,-.184,.099][+mode.at(-1)]
 if(mode==='ship')m.visible=phase<.5
 if(mode==='trace'){m.visible=phase>=.5;m.rotation.y=t;m.position.y=p.y+.36+Math.sin(t)*.16}
 if(mode==='card'||mode==='trail')m.visible=phase>=.5
 if(mode==='trail2'||mode==='signal')m.visible=st.step>=2
 if(mode==='whale'&&phase>.5)m.visible=false
 if(quietQuay&&m.position.distanceToSquared(cam.position)>110*110&&!['ferry','wake'].includes(mode))m.visible=false
 }
 motes.mesh.visible=false;U.pass.value=1;U.mirrorTex.value=null
 mirrorCam.position.set(x,2*h-y,z);mirrorCam.rotation.set(-pitch,-yaw,0,'YXZ')
 background.position.copy(mirrorCam.position)
 for(let m of panes)m.visible=false
 ocean.visible=false
 if(st.quality&&y<6&&!interior){renderer.setRenderTarget(reflection);renderer.render(world,mirrorCam)}
 motes.mesh.visible=!interior&&!offshore&&!st.mist;U.pass.value=0;U.mirrorTex.value=reflection.texture
 background.position.copy(cam.position);for(let m of panes)m.visible=!offshore&&x>-109
 ocean.visible=!interior&&y>-3.24
 renderer.setRenderTarget(main)
 if(!st.quality&&!offshore&&y>=0&&!quietQuay){
  // Depth is opaque for static exterior geometry only. Never occlude the world with glass.
  const hidden=[...panes,...moving,...lettering,motes.mesh,background,ocean,...world.children.filter(o=>o.isGroup)].filter(m=>m.visible)
  for(const m of hidden)m.visible=false
  world.overrideMaterial=occluder;renderer.render(world,cam);world.overrideMaterial=null
  for(const m of hidden)m.visible=true
  renderer.autoClear=false
 }
 renderer.render(world,cam);renderer.autoClear=true
 const b=blur.material.uniforms
 for(let i=0;i<(st.quality?4:2);i++){
 let radius=i<2?.77:2.63
 b.first.value=i?0:1;b.src.value=!i?main.texture:i%2?ping.texture:pong.texture
 b.stepUV.value.set(i%2?0:radius/ping.width,i%2?radius/ping.height:0)
 renderer.setRenderTarget(i%2?pong:ping);renderer.render(blur,flat)
 }
 renderer.setRenderTarget(null);renderer.render(post,flat)
}

function flecks(){
 let xyz=[],sizes=[],colors=[],classes=[]
 function dot(x,y,z,d,c,k){xyz.push(x,y,z);sizes.push(d);colors.push(...c);classes.push(k)}
 const rn=(a,b)=>a+Math.random()*(b-a)
 for(let j=0;j<556;j++)dot(rn(45,132),rn(.07,11.2),rn(-7.8,7.8),rn(.005,.024),[1.72,1.25,.66],0)
 for(let j=0;j<2184;j++){
 let down=j>1100
 dot(rn(-13,13),down?rn(-36,-4):rn(0,12),down?rn(-54,-18):rn(-13,13),rn(.008,.042),down?[.24,.89,1.14]:[1.69,1.06,.46],down?1:0)
 }
 for(let i=0;i<226;i++)dot(rn(-29,-19),rn(0,6.8),rn(-6,6),rn(.062,.136),[1.22,.48,.61],2)
 for(let [x,y,z,r,g,b,d]of lights)dot(x,y,z,d*.5,[r,g,b],3)
 let g=new T.BufferGeometry()
 for(let [name,arr,n]of[['position',xyz,3],['size',sizes,1],['col',colors,3],['kind',classes,1]])g.setAttribute(name,new F(arr,n))
 let m=new T.ShaderMaterial({uniforms:U,vertexShader:`
 uniform float tick;uniform vec2 pixels;
 attribute vec3 col;attribute float size,kind;
 varying vec3 color;varying float k;
 void main(){
 vec3 p=position;k=kind;
 if(k<2.5){p.x+=.2*sin(p.z+tick*.49);p.z+=.29*cos(p.x+tick*.41);p.y+=.27*sin(p.x+p.y+tick*.65);}
 if(k>1.5&&k<2.5)p.y=mod(p.y-tick*.31,6.7);
 vec4 mv=modelViewMatrix*vec4(p,1.);
 float t=length(mv.xyz);
 color=col*min(1.,size*pixels.y/max(1.,t))*(.74+.26*sin(tick*1.2+p.y*3.))*smoothstep(.18,1.21,t);
 if(k>2.5){mv.xyz-=normalize(mv.xyz)*.264;color=col*.283;}
 gl_Position=projectionMatrix*mv;
 gl_PointSize=clamp(size*pixels.y/max(1.,t),1.,288.);
 }`,fragmentShader:`varying vec3 color;varying float k;
 void main(){
 vec2 d=gl_PointCoord-.5;
 float t=length(d);
 float a=k>2.5?pow(max(0.,1.-t*2.),3.):1.-smoothstep(.0,.48,t);
 if(k==2.)a=1.-smoothstep(.14,.31,length(d*vec2(1.,1.85)));
 gl_FragColor=vec4(color,a);
 }`,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 let mesh=new T.Points(g,m);mesh.frustumCulled=false;mesh.renderOrder=215
 return {mesh,update(){}}
}
const motes=flecks()
const updateResidents=walkers(world,U)

export function nativeGraphicsInfo(){return {memory:{...renderer.info.memory},programs:renderer.info.programs?.length??0,visibleTerrain:terrain.filter(x=>x[0].visible).length,totalTerrain:terrain.length,shadowReady:{...shadowReady},pendingLabels:pendingLabels.length,bridgeArrival,compact,contextLost:gl.isContextLost()}}
export {world,cam}
