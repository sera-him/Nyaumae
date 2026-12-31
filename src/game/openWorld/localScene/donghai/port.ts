import * as THREE from 'three';
import{mountPortA41}from './portA41Runtime';
import { TARGET_PAYLOADS } from './targetFiles.generated';
import type { Street, XYZ } from './types';
import { QICHAO_TRANSFER } from '../../qichaoTravel';

/** Explicit candidate transfer board on the open shore. Existing WG2 target
 * IDs and both non-boardable fishing vessels stay unchanged. */
function transferBoard(root:THREE.Group) {
  const [x,y,z]=QICHAO_TRANSFER.at;
  const group=new THREE.Group();group.name='QichaoCandidateTransferBoard';
  group.position.set(x,0,z-.04);root.add(group);
  const frame=new THREE.MeshStandardMaterial({color:0x6a533a,roughness:.8});
  const iron=new THREE.MeshStandardMaterial({color:0x253e3d,roughness:.72});
  const box=(w:number,h:number,d:number,px:number,py:number,pz:number,mat:THREE.Material)=>{
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
    mesh.position.set(px,py,pz);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
  };
  for(const side of [-1,1]){box(.075,1.315,.075,side*.55,.657,0,iron);box(.23,.06,.28,side*.55,.03,0,frame);}
  box(1.45,.73,.075,0,y,0,frame);box(1.36,.64,.078,0,y,.008,iron);
  const face=new THREE.MeshBasicMaterial({color:0x264b4a,toneMapped:false,side:THREE.FrontSide});
  if(typeof document!=='undefined'){
    const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=480;
    const c=canvas.getContext('2d');
    if(c){
      c.fillStyle='#163738';c.fillRect(0,0,1024,480);
      c.strokeStyle='#d4b47b';c.lineWidth=12;c.strokeRect(22,22,980,436);
      c.textAlign='center';c.fillStyle='#fce2a9';
      c.font='bold 38px sans-serif';c.fillText('交通联络 · 候选线路',512,88);
      c.font='bold 81px sans-serif';c.fillText('栖潮市 · 回澜湾',512,211);
      c.font='40px sans-serif';c.fillText('QICHAO / HUILAN BAY',512,286);
      c.fillStyle='#bcd5ce';c.font='34px sans-serif';c.fillText('靠近 · E 接驳　／　可从客运码头返回',512,385);
      const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
      face.map=tex;face.color.set(0xffffff);face.needsUpdate=true;
    }
  }
  const plaque=new THREE.Mesh(new THREE.PlaneGeometry(1.35,.63),face);
  plaque.position.set(0,y,.055);group.add(plaque);
}


// Physical direction paint on the actual old quay at the source-reviewed
// continuation to the original candidate waiting platform. No menu teleport.
function ferryWalkway(root:THREE.Group){
  const y=.012,positions:number[]=[];
  const tri=(a:number[],b:number[],c:number[])=>positions.push(a[0],y,a[1],b[0],y,b[1],c[0],y,c[1]);
  const strip=(x:number,z0:number,z1:number,w:number)=>{tri([x-w/2,z0],[x+w/2,z1],[x+w/2,z0]);tri([x-w/2,z0],[x-w/2,z1],[x+w/2,z1]);};
  strip(-.39,12.83,13.5,.048);strip(.39,12.83,13.5,.048);strip(0,12.95,13.32,.12);tri([-.23,13.24],[0,13.54],[.23,13.24]);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.computeVertexNormals();
  const path=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:0xc8bc85,roughness:.90,side:THREE.DoubleSide}));path.name='OriginalFerryApproachPaint';root.add(path);
}

const berth: Street = {
  file: 'port.glb',
  spawn: [0,12,0],
  targets:[],targetFile:TARGET_PAYLOADS.port,
  controls:[{id:'local-port-ferry',name:'海堤步道 · 候船平台（候选）',at:[0,.012,13.3],stand:[0,12.45],reach:1.45,action:'沿海堤步行至候船平台'}],
  links:[{id:'local-port-ferry',to:'ferry',arrival:[0,-11.8,Math.PI]}],
  blocks:[],layoutExternal:true,
  mount(root) {
    transferBoard(root);ferryWalkway(root);const a41=mountPortA41(root);
    function get(name: string) {
      const obj = root.getObjectByName(name);
      if (!obj) throw new Error('Missing quay object ' + name);
      return obj;
    }
    const boats = [get('Trawler'), get('Dayboat')];
    const drops=[0,1,2].map(i=>get('PortA_Drip'+i));
    const stone=get('PortA_StoneBench_1144_1344');
    const a2Floats=['PortA2_FloatTimber_0339','PortA2_FloatingScraps_0389'].map(name=>{
      const node=get(name);return {node,origin:node.position.clone()};
    });
    const a2Small: {node:THREE.Object3D; center:THREE.Vector3}[]=[];
    root.updateMatrixWorld(true);
    for(const name of ['PortA2_SalvagePlate_1683','PortA2_SalvagePlate_1733','PortA2_SalvagePlate_1983','PortA2_Castings_0336','PortA2_LooseCastings_0486','PortA2_Twistlock_2285','PortA2_SweptMetal_0584','PortA2_FrayedKnot_0331','PortA2_ReedMat_2186','PortA2_FrayedBurlap_2236']){
      const node=get(name);a2Small.push({node,center:new THREE.Box3().setFromObject(node).getCenter(new THREE.Vector3())});
    }
    const seals = [1283,2083,2233].map(n => get('Seal'+n));
    const corks = [get('LODcut_wg2b_0744'),get('LODcut_wg2b_0894')];
    const flags = [get('Pennant0'),get('Pennant1')];
    const detail = get('Near_Tackle_2434_2484_2534_2734');
    const papers = seals.map((_,i)=>get('Near_FreightPaper'+i));
    const floating = [0,1,2].flatMap(i => [get('Flotsam'+i),get('MoorBuoy'+i)])
      .map(node=>({node,origin:node.position.clone()}));
    const anchors: XYZ[] = [[4.575,.014,3.166],[4.575,.014,1.534],[4.679,.014,.016],
      [4.679,.014,-1.616],[9.338,.377,3.51]];
    const ties = anchors.map((at,i)=>{
      const node=get('Mooring'+i);
      const hull=boats[i===2||i===3?1:0];
      const fixed=node.position.clone();
      const start=new THREE.Vector3(...at).sub(fixed);
      const end=new THREE.Vector3(...at).sub(hull.position);
      return { node,hull,fixed,end,base: node.quaternion.clone(),dir:start.clone().normalize(),
        length:start.length(),scale:node.scale.clone() };
    });
    const axis = new THREE.Vector3();
    const light = new THREE.PointLight(0xffd998,2.4,4.4,1.8);
    light.position.set(-3.411,2.134,4.302);
    root.add(light);
    const bulb = new Set<THREE.MeshStandardMaterial>();
    root.traverse(obj=>{
      if (!(obj instanceof THREE.Mesh)) return;
      for(const mat of Array.isArray(obj.material) ? obj.material : [obj.material]) {
        if (mat instanceof THREE.MeshStandardMaterial && mat.name.includes('Fresnel')) bulb.add(mat);
      }
    });
    const tide = { value:0 }, gust = { value:.6 };
    const inlet=get('Inlet');
    inlet.traverse(obj=>{
      if (!(obj instanceof THREE.Mesh)) return;
      obj.castShadow=false;
      if (!(obj.material instanceof THREE.MeshStandardMaterial)) return;
      // The hull and puddles share the old material. Only the sea receives waves.
      const material=obj.material.clone();
      obj.material=material;
      material.onBeforeCompile=(shader)=>{
        shader.uniforms.uQuayTime=tide;
        shader.uniforms.uQuayGust=gust;
        const header='uniform float uQuayTime;\nuniform float uQuayGust;\nvarying vec2 vQuay;\n';
        shader.vertexShader=header+shader.vertexShader.replace('#include <begin_vertex>',[
          '#include <begin_vertex>',
          'vQuay = position.xz;',
          'float surge = sin(vQuay.x * 2.1 + uQuayTime * 1.2 + sin(vQuay.y * .53)) + .52 * cos(vQuay.y * 2.24 - uQuayTime);',
          'transformed.y += .016 * surge * uQuayGust * (1.0 - smoothstep(11.0,15.0,vQuay.x));',
        ].join('\n'));
        shader.fragmentShader=header+shader.fragmentShader.replace('#include <color_fragment>',[
          '#include <color_fragment>',
          'vec2 uvQ = vQuay * vec2(4.1, 1.63);',
          'float rippleQ = sin(uvQ.x*3.7 + sin(uvQ.y*3.3 + uQuayTime) + uQuayTime*1.23);',
          'float brokenQ = sin(uvQ.y*2.1 - uvQ.x*.91 + uQuayTime*.79);',
          'float frothQ = (1.0-smoothstep(3.03,3.38,vQuay.x)) * (.7 + .3 * brokenQ);',
          'float lightQ = smoothstep(.812,.998,rippleQ) * smoothstep(.73,.99,brokenQ);',
          'diffuseColor.rgb += vec3(.34,.63,.56) * (lightQ * .47 * uQuayGust + frothQ * .57);',
        ].join('\n'));
      };
      material.customProgramCacheKey=()=> 'donghai-inlet-v1';
    });
    return {
      actionView:a41.actionView,
      seatYaw(id) { return ['wg2b-1144','wg2a-0485','wg2a-2733'].includes(id)?0:id==='wg2a-0385'?-Math.PI/2:id==='wg2a-0583'?Math.PI:undefined; }, // both physical benches face the harbour
      floor(x,z) { return x>=2.85 && Math.abs(z-5.236)<.87 ? .029 : 0; },
      sheltered(x,z) { return x>-7.928 && x< -2.659 && Math.abs(z-4.3)<3.566; },
      update({time,hour,night,wind,rain,x,z,low,inspecting,seated,dt}) {
        for(let i=0;i<3;i++){const p=(time*1.12+i/3)%1;drops[i].position.y=.785-.201*p*p;}
        stone.position.y=THREE.MathUtils.lerp(stone.position.y,seated==='wg2b-1144'?-.0017:0,Math.min(1,dt*17));
        tide.value=time;
        for(const {node,center} of a2Small)node.visible=inspecting||(center.x-x)**2+(center.z-z)**2<(low?81:196);
        for(let i=0;i<a2Floats.length;i++){
          const {node,origin}=a2Floats[i],phase=time*1.19+i*.91;
          node.position.set(origin.x+.011*Math.sin(phase*.7),origin.y+.016*Math.sin(phase),origin.z+.017*Math.sin(phase*.55));
          node.rotation.z=.016*Math.sin(phase+.4);node.rotation.y=.017*Math.sin(phase*.61);
        }
        gust.value=.72+wind*.41+rain*.22;
        const nearShop=(x+4.23)**2+(z-4.3)**2;
        detail.visible=inspecting||nearShop<(low?51:143);
        light.intensity=(1.4+2.2*night)*Math.max(0,1-nearShop/86);
        for(const mat of bulb)mat.emissiveIntensity=.092+night*(2.13+.119*Math.sin(time*2.08));
        corks.forEach((cord,i)=>{
          cord.rotation.x=.057*Math.sin(time*1.98+i)*wind;
          cord.rotation.z=.067*Math.cos(time*1.572+i*.74)*wind;
        });
        seals.forEach((node,i)=>{
          node.rotation.z=Math.sin(time*1.62+i*1.11)*(.029+.094*wind);
          node.rotation.x=(.018+.071*wind)*Math.sin(time*2.23+i);
          papers[i].visible=inspecting||(x-node.position.x)**2+(z+7)**2<(low?36:126);
        });
        boats.forEach((hull,i)=>{
          const t=time*1.176+i*.89;
          hull.position.y=-1.1+gust.value*(.044*Math.sin(t)+.013*Math.sin(t*2.22));
          hull.rotation.x=gust.value*.019*Math.sin(t+.16);
          hull.rotation.z=gust.value*.009*Math.cos(t*1.08);
          flags[i].rotation.y=Math.sin(t*3.18)*(.2+wind*.34);
          flags[i].rotation.z=Math.sin(t*2.86)*.111-.13*(1-wind);
        });
        // Rotate and scale the catenary about the fixed bollard. Its moving
        // endpoint stays on the cleat whilst the boat pitches and rolls.
        for(const tie of ties){
          axis.copy(tie.end).applyQuaternion(tie.hull.quaternion).add(tie.hull.position).sub(tie.fixed);
          tie.node.scale.copy(tie.scale).multiplyScalar(axis.length()/tie.length);
          tie.node.quaternion.setFromUnitVectors(tie.dir,axis.normalize()).multiply(tie.base);
        }
        floating.forEach(({node,origin},i)=>{
          const a=time*1.37+1.44*i;
          node.position.y=origin.y+.019*Math.sin(a)*gust.value;
          node.position.x=origin.x+.078*Math.cos(a*.31);
          node.position.z=origin.z+.104*Math.sin(a*.336);
          node.rotation.z=(i % 2 ? .094 : .019)*Math.sin(a+.72);
          node.rotation.y=.2*Math.sin(a*.263);
        });
        a41.update({time,hour,wind});
      },
    };
  },
};

export default berth;

