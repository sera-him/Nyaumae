// Detailed survey maquettes. No imported models, height maps or textures.
// Negative distance means water. Interior relief tapers to the same rings used by the chart.
import * as T from './three.js'
const {abs,sin,cos,hypot,sqrt,max,min,exp,PI}=Math
const clamp=t=>max(0,min(1,t)), smooth=t=>clamp(t)**2*(3-2*clamp(t))
const tau=2*PI
function noise(x,z){
 const a=Math.floor(x),b=Math.floor(z),u=smooth(x-a),v=smooth(z-b)
 function h(i,j){let k=(Math.imul(i,374761393)+Math.imul(j,668265263))|0
  k=Math.imul(k^(k>>>13),1274126177);return ((k^(k>>>16))>>>0)/2147483648-1}
 return (h(a,b)*(1-u)+h(a+1,b)*u)*(1-v)+(h(a,b+1)*(1-u)+h(a+1,b+1)*u)*v
}
export function survey({id,rings,peaks,rough}){
 const edges=rings.map(ring=>ring.map(([x,z],i)=>{
  const [u,v]=ring[(i+1)%ring.length],dx=u-x,dz=v-z
  return {x,z,dx,dz,inv:1/(dx*dx+dz*dz),v}
 }))
 function section(x,z){
  let best=-1e6
  for(let ring of edges){
   let inside=false,d=1e6
   for(let p of ring){
    let a=x-p.x,b=z-p.z,t=clamp((a*p.dx+b*p.dz)*p.inv)
    if((p.z>z)!==(p.v>z)&&a<b*p.dx/p.dz)inside=!inside
    d=min(d,(a-t*p.dx)**2+(b-t*p.dz)**2)
   }
   best=max(best,(inside?1:-1)*sqrt(d))
  }
  return best
 }
 return (x,z)=>{
  let d=section(x,z)
  if(d< -7)return [d,-4]
  let n=noise(x*.12,z*.12),m=noise(x*.33,z*.33),v=noise(x*.055,z*.055)
  d+=rough*(n*2.35+m*.97+v*1.65)
  if(d<0)return [d,max(-4,d*.72)]
  let peak=0
  for(let [a,b,h,w] of peaks)peak+=h*exp(-((x-a)**2+(z-b)**2)/(w*w))
  let y=(2.4+peak*(1+.26*v+.15*n+.071*m)+.62*n+.28*m)*smooth(d/6)+min(d,2)*.49
  if(id==='xingpu'&&z>-9&&x>-32)y=min(1.7,d*2.8)
  if(id==='xijia'){
   const r=hypot(x+12,z+8)+n*2.1
   y=y*(.42+.58*smooth((r-5)/6)) + 3*n*smooth(d/16)
  }
  if(id==='yuanchui')y=min(d*3.6,24+v*1.8)
  if(id==='xuanjiao')y=min(d*1.8,5.5+6*abs(v)+peak*.31)
  if(id==='qingyu'&&y>2)y=2+Math.floor((y-2)/1.45)*1.45
  if(id==='fuguang')y*=.54
  return [d,y]
 }
}
const size=208,half=size/2
export function model(land){
 const {id,paint}=land,group=new T.Group(),sample=survey(land)
 let seed=39
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const pos=[],colors=[],indices=[],depth=new Uint8Array((size+1)**2)
 const color=new T.Color()
 const get=(x,z)=>sample(x,z)[1]
 const soil=new T.BufferGeometry()
 for(let j=0;j<=size;j++)for(let i=0;i<=size;i++){
  let x=i-half,z=j-half,k=j*(size+1)+i,[d,y]=sample(x,z)
  pos.push(x,y,z)
  depth[k]=Math.round(255*clamp((d+38)/48))
  if(i&&j)indices.push(k-size-2,k-1,k,k,k-size-1,k-size-2)
  let f=noise(x/7,z/7)
  let c=y<1.25?0xffe1a0:y<3?0x98c457:y<10?0x5c9b50:y<21?0x31785a:0x345d53
  if(id==='qingyu'&&y>2)c=[0x7caa3b,0xf1c75e,0xb4d044,0x639347,0xf7de79][Math.floor(y/1.45)%5]
  if(id==='xijia'&&y>12)c=y>27?0x9c6550:0x625c56
  if(id==='xuanjiao'||id==='yuanchui')c=y>21?0x83a547:y<.5?0x395455:0x485365
  if(id==='xingpu'&&z>-9&&x>-32)c=0x97a397
  if(id==='fuguang'&&y<1.85)c=0xffe9b4
  if(id==='baichao'&&d<4)c=0xffedca
  if((id==='yuanxi'||id==='yujian')&&y>29+f*6)c=y>41?0xe7f3f5:0x8d9291
  color.set(c).multiplyScalar(.92+.22*f+rand()*.1);colors.push(color.r,color.g,color.b)
 }
 soil.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 soil.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 soil.setIndex(indices)
 const material=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1})
 const mountain=new T.Mesh(soil,material)
 mountain.receiveShadow=mountain.castShadow=true;group.add(mountain)
 // Cast surf lines as a function of signed coastal distance. The offshore colour
 // continues beyond the mesh edges so orbiting never reveals a rectangular tile.
 const map=new T.DataTexture(depth,size+1,size+1,T.RedFormat)
 map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true
 const water=new T.Mesh(new T.PlaneGeometry(1800,1800),new T.ShaderMaterial({
  uniforms:{bed:{value:map},shallows:{value:id==='fuguang'?1.65:1}},
  vertexShader:`varying vec3 wp;
   void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
  fragmentShader:`uniform sampler2D bed;uniform float shallows;varying vec3 wp;
   float H(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
   float N(vec2 p){vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
    return mix(mix(H(a),H(a+vec2(1,0)),b.x),mix(H(a+vec2(0,1)),H(a+1.),b.x),b.y);}
   void main(){
    vec2 p=wp.xz;
    float d=max(0.,38.-48.*texture2D(bed,clamp(p/209.+.5,0.,1.)).r)+max(0.,max(abs(p.x),abs(p.y))-104.);
    float cloud=.6*N(p*.07)+.25*N(p*.15)+.15*N(p*.4);
    float ripple=N(p*vec2(.48,2.1)+.53*cloud)+.27*N(p*vec2(.37,1.12)+.21);
    vec3 c=mix(vec3(.027,.149,.243),vec3(.035,.349,.474),.78*exp(-d*.022));
    c=mix(c,vec3(.052,.68,.715),smoothstep(.0,1.,1.-d/(shallows*(16.+cloud*17.))));
    c=mix(c,vec3(.49,.928,.804),.83*exp(-d*.225));
    c+=.083*(cloud-.5)+.055*(ripple-.55);
    float foam=1.-smoothstep(.18,.90,d-.64*ripple);
    foam+=.43*(1.-smoothstep(.05,.53,abs(d-3.-cloud*1.42-ripple*.7)));
    foam+=.15*(1.-smoothstep(.16,.62,abs(d-7.-cloud*2.8-ripple*.8)));
    c=mix(c,vec3(.91,1.,.99),foam*min(1.,.4+ripple));
    c+=smoothstep(1.03,1.19,ripple)*(.27+.32*cloud);
    gl_FragColor=vec4(c,1.);
   }`
 }))
 water.rotation.x=-PI/2;water.position.y=.025;group.add(water)
 // Batch the villages, navigation lights and individual trees by geometry.
 const shapes=new Map(),temp=new T.Object3D()
 function add(type,x,y,z,w,h,l,col,a=0,p=0,r=0){
  const key=type
  if(!shapes.has(key))shapes.set(key,[])
  temp.position.set(x,y,z);temp.scale.set(w,h,l);temp.rotation.set(p,a,r,'YXZ');temp.updateMatrix()
  shapes.get(key).push([temp.matrix.clone(),new T.Color(col)])
 }
 const box=(...a)=>add('box',...a),round=(...a)=>add('round',...a),tip=(...a)=>add('tip',...a)
 const red=0xdf542f,white=0xfff2ca,slate=0x254257,ochre=0xffc14a,blue=0x3c93a7
 const clear=[]
 function reserve(x,z,r){clear.push([x,z,r])}
 function lighthouse(x,z){
  let y=max(0,get(x,z))
  reserve(x,z,4)
  round(x,y-1,z,4,4,4,slate)
  for(let i=0;i<4;i++)round(x,y+1.3+2.48*i,z,2.39-i*.25,2.5,2.39-i*.25,i%2?red:white)
  round(x,y+10,z,3,.58,3,slate);round(x,y+11,z,1.7,1.9,1.7,ochre)
  tip(x,y+12.8,z,3,1.85,3,red)
 }
 function sail(x,z,a=0,c=white){
  box(x,.35,z,1.64,.82,5.17,slate,a)
  box(x,3.14,z,.14,6,.15,ochre,a)
  tip(x+.44*cos(a),3.31,z-.44*sin(a),2.75,5.22,.45,c,a,0,.21)
  tip(x-.79*cos(a),2.83,z+.79*sin(a),1.98,4.66,.38,white,a,0,-.24)
 }
 function city(x,z,n,extent,tall=0){
  reserve(x,z,extent)
  const taken=[]
  for(let j=0;j<n*5&&taken.length<n;j++){
   const a=x+(rand()-.5)*2*extent,b=z+(rand()-.5)*2*extent
   const [d,y]=sample(a,b)
   if(d<2.3||y>16||taken.some(([u,v])=>(u-a)**2+(v-b)**2<12.4))continue
   taken.push([a,b])
   let w=2+rand()*1.81,l=2.55+rand(),h=1.5+rand()*2+tall*rand()**2
   let roof=rand()<.32?red:paint
   box(a,y+h/2-1.3,b,w,h+2.6,l,tall?0x93c6ca:white)
   if(tall){
    for(let q=1;q<h;q+=2.1)box(a,y+q,b,w+.12,.5,l+.12,blue)
    box(a,y+h,b,w+.35,.64,l+.35,white)
   }else tip(a,y+h+.54,b,w*1.65,1.85,l*1.65,roof,PI*.25)
  }
 }
 function wharf(x,z,l,a=0){box(x,.81,z,2.32,1.79,l,0xc5975c,a)
  for(let i=-l/2;i<=l/2;i+=3.4)for(let s of [-1,1])
   box(x+sin(a)*i+s*cos(a),1.12,z+cos(a)*i-s*sin(a),.3,2.49,.3,slate)}
 function dome(x,z,r){
  let y=get(x,z);reserve(x,z,r+2)
  round(x,y,z,r*2,6,r*2,white);round(x,y+3,z,r*2.2,.6,r*2.2,ochre)
  add('dome',x,y+3,z,r*1.93,r*1.64,r*1.93,blue)
  round(x,y+r*.94+3,z,.48,4,.48,ochre)
 }
 switch(id){
 case 'chengwan':
  city(-9,-22,34,16);city(4,32,32,13);city(38,-32,23,12)
  lighthouse(5,6);lighthouse(54,-24)
  for(let i=0;i<4;i++)wharf(14+i*6,-12,12)
  wharf(30,15,15);wharf(42,9,24,1.36)
  for(let i=0;i<6;i++)sail(17+i*5,-3+(i%3)*3,.33,i%2?ochre:white)
  break
 case 'qingyu':
  for(let [x,z] of [[-40,-24],[-54,-24],[7,-44],[-11,12],[35,34],[43,-11]]){
   const h=get(x,z)
   round(x,h+4,z,.84,10,.84,white)
   for(let j=0;j<3;j++){let a=tau*j/3+rand()*.3
    box(x+sin(a)*3,h+9+cos(a)*3,z+.64,.61,6,.24,white,0,0,-a)}
   round(x,h+9,z+.63,1,1,1,red)
  }
  city(-18,17,8,9);wharf(7,16,21,1.39);break
 case 'baichao':
  city(-41,7,26,23);city(33,-23,17,12)
  for(let x=-23;x<=-3;x+=5){
   const y=get(x,-5)
   box(x,y+1,-5,5,8,6,white)
   for(let s of [-1,1]){round(x,y+4,-5+s*3,2.9,9.5,2.9,white);tip(x,y+11,-5+s*3,4,6,4,paint)}
  }
  for(let j=0;j<10;j++)sail(-24+j%5*9,32+11*Math.floor(j/5)-j%5*2,.2)
  break
 case 'lanxi':
  city(-29,17,41,17,11);city(42,10,34,17,17)
  for(let j=0;j<3;j++){
   const x=11+j*12,y=21+6*j,z=27-7*j
   add('hull',x,y,z,4.9,2.85,18,0x182233,.42);box(x,y+.9,z,2.13,2,7,slate,.42)
   box(x,y,z,10,.6,2,slate,.42);box(x,y+1.28,z,1.9,.4,4,0x68fcff,.42)
  }
  break
 case 'jinghai':
  city(-47,4,21,12,21);city(44,9,17,13,14);dome(9,3,5);dome(-20,-36,6)
  sail(-10,9,-.75);break
 case 'yujian':city(1,42,11,10);sail(42,35,-.72,ochre);break
 case 'xingpu':
  for(let x of [-26,-19,-12,6,13,20,40,47])for(let j=0;j<(x<0?6:4);j++)
   box(x,2.75+rand(),10+j*6,5.6,2.35+rand()*3,4.22,[red,blue,ochre,white][Math.floor(4*rand())])
  for(let x of [-29,-13,11,24,40,54]){
   let z=x<0?50:x<32?38:32
   box(x,8,z,1.41,15,1.42,ochre);box(x,15,z+3,1.3,1.29,12,ochre,-.16)
   box(x-1.3,12,z+8,.19,6,.19,slate)
  }
  city(-42,-23,22,16);break
 case 'haiting':
  dome(-31,-9,10);city(28,-4,23,14)
  for(let j=-30;j<=26;j++)box(j,8.4-4.4*(j/30)**2,-3,1.1,.84,3.56,white)
  for(let j=-18;j<=18;j+=6)box(j,4,-3,.61,7.9-4.4*(j/30)**2,1.97,ochre)
  sail(0,29,.8);break
 case 'xuanjiao':
  for(let j=0;j<610;j++){
   let x=Math.floor(rand()*47-23)*3,z=Math.floor(rand()*37-18)*3,h=get(x,z)
   if(h>1.6)round(x,h,z,3.1,1+rand()*8,3.1,rand()<.5?slate:0x606f78)
  }
  lighthouse(48,42);wharf(-24,16,17);break
 case 'fuguang':
  city(-16,1,11,10);dome(32,13,5);wharf(5,6,46,1.31)
  for(let j=0;j<7;j++){box(-8+j*4,2,10+j*.91,3,3,3,white);tip(-8+j*4,4.36,10+j*.91,5,2.9,5,paint,.785)}
  for(let j=0;j<6;j++)sail(-27+j*11,-18+6*sin(j),1,paint)
  break
 case 'xijia':
  city(26,-10,23,15);lighthouse(47,-5);wharf(25,5,15)
  for(let j=0;j<18;j++){
   const angle=j*2.39,drift=j*.85,dy=j*1.3
   add('dome',-13-drift+cos(angle)*(.6+.32*j),29+dy,-8+sin(angle)*(.5+.28*j),2.7+j*.44,4+j*.28,3+j*.44,j%2?0xcbd9d7:0xe9e3dc)
  }
  break
 case 'yuanchui':
  // Keep the cut open towards the camera. The three ledges share vertical lift shafts.
  for(let j=0;j<3;j++){
   const y=3+j*10
   box(3,y,15,39,2,24,slate)
   box(3,y+.28,27.2,40,.67,.69,[red,0x6cebff,ochre][j])
   for(let k=0;k<8;k++)for(let b=0;b<3;b++){
    let h=j===2?.82:1.3+rand()*5.2
    const x=-13+k*4.54,z=7+b*7
    if(j===2){
     for(let row=-1;row<=1;row++)box(x+row*1.32,y+1+h/2,z,1,h,6.3,k%2?0xc8d95d:0x60af62)
    }else{
     box(x,y+1+h/2,z,3.64,h,5.12,j===1?0x91b7c4:0x87594a)
     for(let q=1.9;q<h+.75;q+=1.37)box(x,y+q,z+2.61,3.26,.44,.18,j===1?0x2f6473:0xff8938)
    }
   }
  }
  for(let x of [-16,22])for(let z of [6,26]){box(x,14,z,2,28,2,0xc2bd9b);box(x,16,z+1,1,28,.27,ochre)}
  for(let j=-4;j<=4;j++)for(let k=-1;k<=1;k++){
   const x=j*7.5+k*2.1
   box(x,25,-21,1.72,1.67,28,j%2?0xc3cf68:0x70b14c)
  }
  for(let s of [-1,1]){
   for(let j=0;j<4;j++){
    box(38*s,25,-26+j*6,9,1.71,4.91,0x1d4c67,0,.25)
    for(let i=-2;i<=2;i++)box(38*s+i*1.69,25.86,-26+j*6,.15,.18,4.89,white,0,.25)
   }
   for(let j=0;j<4;j++){let z=-30+6*j;round(47*s,27,z,5,8,5,white);tip(47*s,31,z,5,3,5,blue)}
   for(let j=0;j<3;j++){
    let x=s*31+j*4.6
    round(x,5,31,3,12,3,slate);round(x,11,31,3.26,2,3.26,red)
   }
   box(3+20*s,9.4,29,2.46,19,2.82,slate)
   for(let k=0;k<5;k++)box(3+20*s,4+4*k,30.54,2.48,.51,.31,ochre)
  }
  for(let z of [-32,-18,-6]){box(0,29,z,65,.63,.86,white);for(let x of [-32,32])box(x,27,z,.86,5,.86,slate)}
  for(let x=-7;x<18;x+=7)box(x,28,-6,1.3,2,1.66,ochre)
  wharf(4,35,16);wharf(4,45,39,PI/2)
  sail(17,51,-1.2,red)
  break
 case 'yuanxi':city(-56,-8,9,11);city(42,45,7,8);sail(-10,62,-.74);break
 }
 if(!['xuanjiao','yuanchui','qingyu'].includes(id)){
  for(let i=0;i<2900;i++){
   let x=rand()*152-76,z=rand()*128-64
   if(id==='xingpu'&&z>-8)continue
   const y=get(x,z)
   if(y<1.69||y>(id==='xijia'?11:32)||clear.some(([a,b,r])=>(x-a)**2+(z-b)**2<r*r))continue
   let h=1.5+rand()*3.42
   tip(x,y+.31*h,z,2.34,h,2.34,[0x195442,0x216956,0x40834e,0x80a838][Math.floor(rand()*4)],rand()*2)
  }
 }
 // Two fine gull strokes, high above the strait
 for(let j=0;j<5;j++)for(let s of [-1,1])
  box(-53+j*6+s*.95,14+sin(j)*3,53+j,2.13,.24,.45,white,.52,0,.29*s)
 const library={
  box:()=>new T.BoxGeometry(),round:()=>new T.CylinderGeometry(.5,.5,1,10),
  tip:()=>new T.ConeGeometry(.5,1,4),dome:()=>new T.SphereGeometry(.5,12,8),hull:()=>new T.OctahedronGeometry(.5)
 }
 const mat=new T.MeshStandardMaterial({flatShading:true,roughness:.94})
 for(const [type,items] of shapes){
  const m=new T.InstancedMesh(library[type](),mat,items.length)
  items.forEach(([transform,c],i)=>{m.setMatrixAt(i,transform);m.setColorAt(i,c)})
  m.receiveShadow=m.castShadow=true;group.add(m)
 }
 group.userData.clean=()=>{
  map.dispose()
  group.children.forEach(m=>{m.geometry.dispose();if(m.isInstancedMesh)m.dispose()})
  for(const a of [material,mat,water.material])a.dispose()
 }
 return group
}
// Re-draw only when the survey changes, when dragging, or after resizing.
export function relief(el){
 const renderer=new T.WebGLRenderer({canvas:el,antialias:true,alpha:false})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 renderer.shadowMap.autoUpdate=false
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-100,100,100,-100,1,900)
 const sun=new T.DirectionalLight(0xffefce,2.45)
 sun.position.set(-95,116,63);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-103,right:103,top:99,bottom:-99,near:5,far:380})
 sun.shadow.mapSize.set(1024,1024)
 sun.shadow.normalBias=.38;sun.shadow.bias=-.00026
 scene.add(new T.HemisphereLight(0xfffdfa,0xabddff,1.9),sun)
 let yaw,pitch,zoom,current,raf,drag,selected
 function draw(){
  raf=0
  if(!current||!el.isConnected||!el.clientWidth||!el.clientHeight)return
  const aspect=el.clientWidth/el.clientHeight,scale=Math.min(2,devicePixelRatio||1,1050/el.clientWidth)
  const w=Math.round(el.clientWidth*scale),h=Math.round(el.clientHeight*scale)
  if(el.width!==w||el.height!==h)renderer.setSize(w,h,false)
  const halfW=Math.max(92,aspect*(pitch>1.2?74:60))/zoom
  Object.assign(cam,{left:-halfW,right:halfW,top:halfW/aspect,bottom:-halfW/aspect})
  cam.updateProjectionMatrix()
  const focus=selected.id==='yuanchui'?13:selected.id==='yujian'?10:5
  cam.position.set(300*sin(yaw)*cos(pitch),focus+300*sin(pitch),300*cos(yaw)*cos(pitch))
  cam.lookAt(0,focus,0)
  renderer.render(scene,cam)
 }
 function queue(){if(!raf)raf=requestAnimationFrame(draw)}
 const observer=new ResizeObserver(queue);observer.observe(el)
 el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,yaw,pitch,e.pointerId]}
 el.onpointermove=e=>{
  if(!drag||drag[4]!==e.pointerId)return
  yaw=drag[2]-(e.clientX-drag[0])*.014;pitch=max(.31,min(1.569,drag[3]+(e.clientY-drag[1])*.008));queue()
 }
 el.onlostpointercapture=()=>drag=null
 function angle(top=false){
  yaw=top?0:selected.id==='yuanchui'?.18:selected.id==='chengwan'?.72:.36
  pitch=top?1.569:selected.id==='yuanchui'?.408:.7
  zoom=!top&&selected.id==='yuanchui'?1.10:1;queue()
 }
 function turn(step){yaw+=step*PI/6;queue()}
 function magnify(step){zoom=max(.84,min(2.15,zoom+step*.22));queue()}
 el.onkeydown=e=>{
  const handle={ArrowLeft:()=>turn(-1),ArrowRight:()=>turn(1),ArrowUp:()=>magnify(1),ArrowDown:()=>magnify(-1),Home:()=>angle()}[e.key]
  if(handle){e.preventDefault();handle()}
 }
 function clear(){if(current){scene.remove(current);current.userData.clean();current=null}}
 return {turn,angle,magnify,select(land){
  if(selected===land)return
  clear();selected=land;current=model(land);scene.add(current)
  renderer.shadowMap.needsUpdate=true;angle()
 },dispose(){
  cancelAnimationFrame(raf);observer.disconnect();clear();sun.shadow.dispose()
  renderer.dispose();renderer.forceContextLoss()
 }}
}
