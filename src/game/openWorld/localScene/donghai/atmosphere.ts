import * as THREE from 'three';
import type { Place, Weather } from './travel';
import type { StreetFrame } from './types';
import { createCoastalRidge, type CoastalRidge } from './coastalRidge.js';

const zenith=new THREE.Color(0x3589c4), dark=new THREE.Color(0x08132e);
const gold=new THREE.Color(0xffb16b), haze=new THREE.Color(0xffe7bf);
const rainColor=new THREE.Color(0x8198a7), twilight=new THREE.Color(0x384669);
const cloud=new THREE.Color(0xc6dbe1);
const sunColor=new THREE.Color(0xffefcb), moon=new THREE.Color(0x8daaff);
const bounce=new THREE.Color(0xc69577), earth=new THREE.Color(0x4e5979);

const skyFrag=`
uniform vec3 top, edge, sun;
uniform float cloudiness, clockTime, night;
varying vec3 direction;
float hash(vec2 p){
  vec3 p3 = fract(vec3(p.xyx)*vec3(.1031,.1013,.0973));
  p3 += dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
  vec2 a=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);
}
void main(){
  vec3 n=normalize(direction);
  float h=max(.0,n.y);
  vec3 col=mix(edge,top,pow(h,.52));
  vec2 uv=n.xz/(.16+h)*2.+vec2(clockTime*.005,clockTime*.002);
  float mass=.5*noise(uv)+.27*noise(uv*2.14)+.15*noise(uv*4.2)+.08*noise(uv*8.04);
  float clouds=smoothstep(.47,.69,mass+.16*cloudiness)*smoothstep(.01,.16,h);
  float solar=max(.0,dot(n,sun));
  col+=vec3(1.,.67,.29)*(pow(solar,18.)*.32+pow(solar,620.)*.76+smoothstep(.99969,.99977,solar)*4.)*(1.-night)*(1.-cloudiness);
  vec2 starUv=n.xz/(.4+h)*217.;
  col+=vec3(.78,.86,1.)*night*step(.992,hash(floor(starUv)))*(1.-smoothstep(.04,.22,length(fract(starUv)-.5)))*smoothstep(.04,.38,h);
  col+=night*vec3(.74,.82,1.)*smoothstep(.99946,.99962,solar);
  col=mix(col,mix(edge,vec3(1.44,1.47,1.42),(.35+.6*mass)*(1.-night)*(1.-cloudiness*.64)),clouds*.82);
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

function backdrop(scene:THREE.Scene,place:Place){
  const coast=place==='port'||place==='ferry';
  const fallbackRidges=new THREE.Group();
  fallbackRidges.name='Donghai_Procedural_Horizon';
  scene.add(fallbackRidges);
  const rand=(()=>{let n=47873;return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};})();
  // Broken coastal ridges, with irregular benches and saddles. Keep open water due east.
  for(let row=0;row<3;row++){
    const pos:number[]=[],cols:number[]=[],idx:number[]=[];
    const base=new THREE.Color([0x487768,0x598581,0x79919a][row]);
    for(let i=0;i<=138;i++){
      const a=i/138*Math.PI*2, c=Math.cos(a),s=Math.sin(a);
      const shore=coast?1-THREE.MathUtils.smoothstep(c,.05,.55):1;
      const h=shore*(12+row*4+4*Math.sin(a*8+row)+5*Math.sin(a*3.0+row)+2.5*rand());
      for(let j=0;j<7;j++){
        const d=(42+21*row+j*5+rand()*3);
        const elevation=h*(j/6)**1.4-1.9+shore*rand()*1.51;
        pos.push(d*c,elevation,d*s);
        const f=.68+rand()*.25+j*.043;
        cols.push(f*base.r,f*base.g,f*base.b);
        if(i&&j) {const k=i*7+j;idx.push(k-8,k-7,k,k-8,k,k-1);}
      }
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));
    g.setIndex(idx); g.computeVertexNormals();
    fallbackRidges.add(new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide})));
  }
  const street=new THREE.Mesh(new THREE.PlaneGeometry(150,140),new THREE.MeshStandardMaterial({color:0x8e9686,roughness:.92}));
  street.rotation.x=-Math.PI/2;
  street.position.set(coast?-72:0,-.035,0);
  street.receiveShadow=true;
  scene.add(street);
  if(coast){
    const sea=new THREE.Mesh(new THREE.PlaneGeometry(185,230),new THREE.MeshStandardMaterial({color:0x287783,roughness:.34,metalness:.15}));
    sea.rotation.x=-Math.PI/2;sea.position.set(95.5,place==='ferry'?-1.18:-1.11,0);
    scene.add(sea);
  }
  return fallbackRidges;
}

// Local scene metres, facing the port's existing landward western horizon.
// Rotating local -Z to world -X preserves the existing open eastern sea.
export const portRidgePlacement={position:[-31,0,0] as [number,number,number],yaw:Math.PI/2,scale:.44,enterDistance:22,exitDistance:30};

export function atmosphere(scene:THREE.Scene,place:Place,low:boolean,signal?:AbortSignal) {
  const sky=new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,
    uniforms:{top:{value:zenith.clone()},edge:{value:haze.clone()},sun:{value:new THREE.Vector3()},night:{value:0},clockTime:{value:0},cloudiness:{value:0}},
    vertexShader:'varying vec3 direction; void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:skyFrag,
  });
  const vault=new THREE.Mesh(new THREE.SphereGeometry(178,28,14),sky);
  vault.renderOrder=-20;
  scene.add(vault);
  const fallback=backdrop(scene,place);
  const ridgeAbort=new AbortController();
  let ridge:CoastalRidge|undefined, ridgeStatus=place==='port'?'loading':'not-requested';
  let ridgeError:string|null=null, appliedQuality:'low'|'auto'|null=null;
  const eyeProxy=new THREE.Object3D();
  const cancel=()=>ridgeAbort.abort();
  signal?.addEventListener('abort',cancel,{once:true});
  if(signal?.aborted)cancel();
  if(place==='port'&&!ridgeAbort.signal.aborted){
    void createCoastalRidge(scene,{
      ...portRidgePlacement,
      low:'/local-scene/donghai/ridge-study/ridge-low.glb',
      high:'/local-scene/donghai/ridge-study/ridge-high.glb',
      signal:ridgeAbort.signal,
      onError(error,level){ridgeError=String(error);if(level==='low')ridgeStatus='fallback';},
    }).then(handle=>{
      if(ridgeAbort.signal.aborted){handle.dispose();return;}
      ridge=handle;
      // Never draw the old circular hills through the candidate. Keep the old
      // geometry as the fallback until the low GLB actually loads successfully.
      fallback.visible=false;
      ridgeStatus='loaded';
    }).catch(error=>{
      if(ridgeAbort.signal.aborted)return;
      fallback.visible=true;
      ridgeStatus='fallback';ridgeError=String(error);
      console.warn('Donghai ridge fallback',error);
    });
  }
  const fog=new THREE.FogExp2(0xe8d1b5,.018);
  scene.fog=fog;
  const fill=new THREE.HemisphereLight(0xf0f7ff,0xbd9b70,1.87);
  const key=new THREE.DirectionalLight(0xffe4b1,2.22);
  key.castShadow=!low;
  // Keep the same shadow footprint while reducing render-target memory by 44%.
  key.shadow.mapSize.setScalar(low?768:1536);
  Object.assign(key.shadow.camera,{left:-15,right:15,top:15,bottom:-15,near:1,far:86});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.bias=-.00027;
  key.shadow.normalBias=.018;
  key.shadow.radius=2;
  scene.add(key,key.target,fill);
  const drops=new Float32Array(6*740);
  const seeds=new Float32Array(740*3);
  for(let k=0;k<seeds.length;k++)seeds[k]=Math.random();
  const geo=new THREE.BufferGeometry();
  const coords=new THREE.BufferAttribute(drops,3).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position',coords);
  const rain=new THREE.LineSegments(geo,new THREE.LineBasicMaterial({color:0xbddcef,transparent:true,opacity:.32,depthWrite:false}));
  rain.frustumCulled=false;
  scene.add(rain);
  const horizon=sky.uniforms.edge.value as THREE.Color;
  const top=sky.uniforms.top.value as THREE.Color;
  const sun=sky.uniforms.sun.value as THREE.Vector3;
  const ground=fill.groundColor;
  let damp=0,overcast=0;
  function advance(f:StreetFrame,weather:Weather,eye:THREE.Vector3,sheltered?:(x:number,z:number)=>boolean) {
    if(ridge){
      const desired=f.low?'low':'auto';
      eyeProxy.position.copy(eye);
      if(appliedQuality!==desired){
        appliedQuality=desired;
        void ridge.setQuality(desired).catch(error=>{ridgeError=String(error);});
      }
      ridge.update(eyeProxy);
    }
    const angle=(f.hour-6)*Math.PI/12;
    const lift=Math.sin(angle);
    const eve=Math.max(0,1-Math.abs(lift)*2.13);
    damp+=(f.rain-damp)*Math.min(1,f.dt*2.8);
    overcast+=((weather==='mist'?1:damp*.73)-overcast)*Math.min(1,f.dt*2);
    sun.set(-Math.cos(angle),Math.max(.105,Math.abs(lift)),.485).normalize();
    vault.position.copy(eye);
    top.copy(zenith).lerp(twilight,eve*.4).lerp(rainColor,overcast*.94).lerp(dark,f.night);
    horizon.copy(haze).lerp(gold,eve*.87).lerp(cloud,overcast).lerp(twilight,f.night);
    sky.uniforms.clockTime.value=f.time;
    sky.uniforms.cloudiness.value=overcast;
    sky.uniforms.night.value=f.night;
    fog.color.copy(horizon);
    fog.density=.014+overcast*overcast*.069;
    key.position.copy(sun).multiplyScalar(41);
    key.color.copy(sunColor).lerp(gold,eve*.76).lerp(moon,f.night);
    key.intensity=(2.14+.69*Math.max(0,lift))*(1-.82*f.night)*(1-.86*overcast);
    key.castShadow=!f.low;
    fill.color.copy(cloud).lerp(rainColor,overcast*.45).lerp(moon,f.night*.83);
    ground.copy(bounce).lerp(earth,f.night);
    fill.intensity=(1.94-.99*f.night)*(1-.17*overcast);
    rain.visible=damp>.024;
    if(!rain.visible)return;
    rain.material.opacity=.33*damp;
    const n=f.low?270:740;
    geo.setDrawRange(0,2*n);
    const now=f.time;
    for(let i=0;i<n;i++) {
      const x=Math.floor(eye.x/4)*4+(seeds[i*3]*15+now*(.8+f.wind*1.5))%15-6;
      const z=Math.floor(eye.z/4)*4+(seeds[3*i+2]*15+now*.41)%15-6;
      const y=8-(seeds[3*i+1]*8+now*(7.3+seeds[3*i]*2))%8;
      if(sheltered?.(x,z)) {
        coords.setXYZ(i*2,0,-4,0);coords.setXYZ(i*2+1,0,-4,0);
      }else{
        coords.setXYZ(i*2,x,y,z);coords.setXYZ(i*2+1,x+.033+f.wind*.044,y-.174,z+.008);
      }
    }
    coords.needsUpdate=true;
  }
  return Object.assign(advance,{
    ridgeInfo(){return {status:ridgeStatus,fallbackVisible:fallback.visible,loadError:ridgeError,state:ridge?.getState()??null};},
    dispose(){
      signal?.removeEventListener('abort',cancel);
      ridgeAbort.abort();
      ridge?.dispose();ridge=undefined;
    },
  });
}
