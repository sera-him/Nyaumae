/** Donghai's old shopping lane. Market activity follows the street clock.
 * The shop, street and culture props and their attached details
 * stay inspectable without becoming inventory, purchases or save events.
 */
import * as THREE from 'three';
import { TARGET_PAYLOADS } from './targetFiles.generated';
import type { Street, StreetController, StreetFrame, XYZ } from './types';

const A = (n: number) => 'wg2a-' + String(n).padStart(4, '0');
const B = (n: number) => 'wg2b-' + String(n).padStart(4, '0');

const shopMessages=['麻烦明天留一袋米。','谢谢昨晚帮忙挡雨。','下次顺路来取。','雨停了再来，不着急。'];
const messages = [
  '多谢帮忙缝好衣袖', '明天来取蓝雨伞', '请留两斤新鲜青菜', '麻烦代收小包裹',
  '小猫找到啦，谢谢大家', '明早取衣，别忘带票', '有空过来喝茶呀', '借把雨伞，明天归还',
];

function insideMarket(x: number, z: number) {
  return (Math.abs(Math.abs(x) - 1.811) < 0.76 && z > -2.57 && z < 0.85)
    || (Math.abs(x - 1.963) < 0.9 && Math.abs(z - 2.523) < 0.84);
}

/** Stop times deliberately refer to this candidate market, not to a canonical schedule. */
export function marketHours(hour: number) {
  const day = hour >= 5.5 && hour < 18.75;
  const supper = hour >= 16.75 && hour < 23;
  return { day, supper, closed: hour >= 23 || hour < 5.5 };
}

function setUp(root: THREE.Group): StreetController {
  const parts = new Map<string, THREE.Object3D>();
  const materials = new Map<string, THREE.MeshStandardMaterial>();
  root.traverse(o => {
    parts.set(o.name, o);
    if (!(o instanceof THREE.Mesh)) return;
    const list = Array.isArray(o.material) ? o.material : [o.material];
    for (const material of list) {
      if (!(material instanceof THREE.MeshStandardMaterial)) continue;
      materials.set(material.name.replace(/^Market_/, ''), material);
      if (material.map) material.map.anisotropy = 4;
    }
  });
  const plate=materials.get('Corner_street'),rills=parts.get('C_RainRills');
  const part = (name: string) => {
    const node = parts.get(name);
    if (!node) throw new Error('Market model is missing ' + name);
    return node;
  };
  const paint = (name: string) => {
    const m = materials.get(name);
    if (!m) throw new Error('Market model is missing surface ' + name);
    return m;
  };
  const light = (color: number, distance: number, ...position: XYZ) => {
    const l = new THREE.PointLight(color, 0, distance, 2);
    l.position.set(...position);
    root.add(l);
    return l;
  };
  const street = light(0xffc275, 6.8, -1.95, 3.47, 8.273);
  const cart = light(0xffad55, 3.7, 1.355, 1.835, 2.516);
  const sign = light(0xff7850, 3.65, 3.18, 2.8, 4.35);
  const glow = (name: string, color: number, strength: number) => {
    const m = paint(name);
    m.emissive.setHex(color);
    m.emissiveIntensity = strength;
  };
  const seller = part('Vendor'), buyer = part('Buyer'), cook = part('Cook');
  const beam = part('Steelyard'), slider = part('ScaleWeight'), pan = part('ScalePan');
  const leaves = [1, 2, 3].map(i => part('PlaneLeaves' + i));
  const puddles = Array.from({ length: 6 }, (_, i) => part('Puddle' + i));
  const drops = [part('GutterDrips'), part('RustDrips')].map(o => ({ o, y: o.position.y }));
  const flag = part('LaundryFlag'), spiral = part('BarberSpiral'), basketDrip = part('FishingDrops');
  const boarding = part('NightCanvas'), spindle = part('NightRoll');
  // The original AI's full market-check source had these real pivots, but the
  // runtime was still an older export. Keep each authored mesh and use it.
  const blind=part('BlindSlats'),reel=part('BlindReel'),cord=part('BlindCord'),sieve=part('MovingSieve');
  const reelHome=reel.position.clone(),sieveHome=sieve.position.clone(),sieveTurn=sieve.rotation.z;
  let blindRaised=false,blindImpulse=0,sieveImpulse=0,shopNote=0;
  let overrides: boolean | null = null;
  let lit = false, phase = '', notes = 0, scaleAction = 0, lampDay = true;
  let wet = 0, lastTime = 0, vendorOn = true, cookerOn = true;
  // The pole rotates underneath a still housing. The weighted beam and the
  // bottom of the pan counter-rotate so that the loaded tray stays level.
  function customers(t: number, day: boolean, supper: boolean, dt: number) {
    scaleAction = Math.max(0, scaleAction - dt);
    vendorOn = day || scaleAction > 0;
    cookerOn = supper;
    seller.visible = buyer.visible = vendorOn;
    cook.visible = cookerOn;
    if (vendorOn) {
      const k = (scaleAction > 0 ? 5.3 - scaleAction : t) * 1.19;
      const pick = (1 - Math.cos(k)) / 2;
      const raise = 0.5 + 0.5 * Math.sin(k + 0.8);
      const forearm = 0.225 * raise;
      const yaw = pick * 0.105;
      part('VendorFace').rotation.set(0.045 * Math.cos(k), 0.17 * Math.sin(k), -0.22 + 0.17 * Math.sin(k * 2));
      part('VendorLeft').rotation.z = forearm;
      part('VendorRight').rotation.set(-0.19 * Math.sin(k), 0.42 * pick, 0.15 + 0.54 * pick);
      beam.position.x = 0.112 + 0.211 * Math.cos(forearm) - 0.25 * Math.sin(forearm);
      beam.position.y = 1.184 + 0.211 * Math.sin(forearm) + 0.25 * Math.cos(forearm);
      beam.rotation.x = 0.083 * Math.sin(k - 0.37);
      slider.position.z = -0.245 - 0.111 * pick;
      slider.rotation.x = -beam.rotation.x;
      pan.rotation.x = -beam.rotation.x + 0.026 * Math.cos(k * 2);
      part('BuyerFace').rotation.set(0.034, -yaw, 0.15 + 0.11 * Math.cos(k));
      part('BuyerLeft').rotation.z = -0.75 * pick;
      part('BuyerRight').rotation.z = -0.16 * raise;
    }
    if (cookerOn) {
      part('CookFace').rotation.z = 0.19 + 0.091 * Math.cos(t * 1.51);
      part('CookLeft').rotation.set(0.19 * Math.sin(t * 2), 0.12 * Math.cos(t * 2), -0.31 * Math.sin(t * 2));
      part('CookRight').rotation.z = -0.16 * Math.cos(t * 1.7);
    }
  }
  function update(frame: StreetFrame) {
    const { time: t, dt, hour, night, rain, wind, low } = frame;
    if(rills){rills.visible=rain>.09;rills.position.z=.005*Math.sin(t*3.1)*rain;}
    if(plate){plate.roughness=.81-.54*night;plate.metalness=.04+.28*night;}
    const { day, supper, closed } = marketHours(hour);
    const schedule = closed ? 'shut' : supper ? 'supper' : 'day';
    if (phase !== schedule) { overrides = null; phase = schedule; }
    lampDay = day;
    lit = !closed && (overrides ?? supper);
    const flicker = Math.pow(Math.max(0, Math.cos(1.21 * t)), 12) * Math.max(0, Math.sin(8.4 * t));
    const afterDark = closed ? 0 : night;
    glow('C2_bunsglow',0xffc0a2,night*.36);
    glow('C2_houseglow',0xffd1a0,night*2.3);
    glow('C2_streetglow',0xffd3a2,night*2.6);
    paint('C2_woodwet').color.setScalar(1-.25*rain);

    glow('Tube', 0xff542c, afterDark * 2.8);
    glow('FaultyTube', 0xffdfaf, afterDark * (2.4 - 1.7 * flicker));
    glow('Bulb', 0xffbf64, lit ? 2.35 : 0);
    glow('Lamp', 0xffca7c, night * 1.43);
    glow('Shop', 0xffc478, afterDark * 0.91);
    glow('Windows', 0xffbc75, (closed ? 0.028 : 0.175) * night);
    street.intensity = night * 11;
    sign.intensity = low ? 0 : afterDark * 2.74;
    cart.intensity = lit ? 3.32 : 0;
    // Reassign existing lights only where the original fixtures are out of range.
    if(frame.x>8&&frame.z>6){street.position.set(10.22,7.49,9.63);street.distance=14.5;street.intensity=night*(low?44:65);}
    else if(frame.x<-9&&frame.z>6){street.position.set(-11.15,1.99,9.60);street.distance=3.15;street.intensity=night*(low?1.1:2.1);}
    else{street.position.set(-1.95,3.47,8.273);street.distance=6.8;}
    if(frame.x>2&&frame.z<-8){sign.position.set(3.50,2.35,-10.37);sign.distance=1.75;sign.intensity=night*2.4;}
    else{sign.position.set(3.18,2.8,4.35);sign.distance=3.65;}
    const breeze = 0.28 + 0.72 * wind;
    blindImpulse=Math.max(0,blindImpulse-dt);
    const motion=blindImpulse?Math.sin((2.4-blindImpulse)*5.8)*blindImpulse/2.4:0;
    blind.rotation.z=motion*.29+breeze*.012*Math.sin(t*1.6);
    blind.scale.y+=((blindRaised?.065:1)-blind.scale.y)*Math.min(1,dt*5.8);
    reel.position.y=reelHome.y+.99*(1-blind.scale.y);
    reel.rotation.z=blind.rotation.z;
    reel.scale.x=reel.scale.y=1+.57*(1-blind.scale.y);
    cord.scale.y=1+.13*(1-blind.scale.y);
    sieveImpulse=Math.max(0,sieveImpulse-dt);
    const held=sieveImpulse?Math.sin(Math.PI*sieveImpulse/2.3):0;
    sieve.position.copy(sieveHome);sieve.position.x-=.18*held;sieve.position.y+=.16*held;
    sieve.rotation.z=sieveTurn+.17*held;
    spiral.rotation.y = -t * 0.44;
    flag.rotation.z = breeze * (0.12 * Math.sin(1.91 * t) + 0.044 * Math.sin(3.74 * t));
    flag.rotation.x = 0.078 * Math.cos(1.48 * t) * breeze;
    leaves.forEach((o, i) => {
      o.rotation.z = Math.sin(0.92 * t + i * 0.88) * 0.019 * breeze;
      o.rotation.x = Math.sin(1.13 * t + i * 1.61) * 0.012 * breeze;
    });
    // The stall rolls up late at night. The cords and light fitting stay put.
    const rolled = closed ? 0.045 : 1;
    boarding.scale.y += (rolled - boarding.scale.y) * (lastTime ? 1 - Math.exp(-dt * 4) : 1);
    spindle.position.y = 2.394 - 1.293 * boarding.scale.y;
    spindle.scale.x = spindle.scale.y = 1 + (1 - boarding.scale.y) * 0.7;
    part('Supper').visible = !closed;
    wet = Math.max(rain, wet - dt / 18);
    puddles.forEach((o, i) => {
      o.visible = wet > 0.035;
      const factor = Math.min(1, 0.19 + wet * (0.82 + 0.02 * i));
      o.scale.set(factor, 1, factor);
    });
    const road = paint('Road'), paving = paint('Cobble');
    road.roughness = 0.91 - wet * 0.62;
    paving.roughness = 0.84 - wet * 0.48;
    road.color.setScalar(1 - 0.29 * wet);
    paving.color.setScalar(1 - 0.22 * wet);
    paint('Damp').color.setScalar(1 - wet * 0.25);
    drops.forEach(({ o, y }, i) => {
      o.visible = wet > 0.12 && (rain > 0.04 || Math.cos(t * 2.5) > 0.38);
      o.position.y = y - ((t * (1.46 + i * 0.28)) % 1) ** 2 * 0.45;
    });
    basketDrip.position.y = 0.828 - ((t * 1.21) % 1) ** 2 * 0.219;
    customers(t, day, supper, dt);
    lastTime = t;
  }
  return {
    update,
    act(id) {
      if(id===A(21))return '候选店名：阿芳包子铺。';
      if(id===A(23))return '候选价格（元）：奶黄包2，豆沙包2，鲜肉包3。';
      if(id===A(76))return '候选招牌：早点，今日热卖，现蒸包子。';
      if(id===A(74))return '候选店名：杂货·竹器。';
      if(id===A(62))return '候选位置：幸福巷 08，并非正式门牌。';
      if(id===A(4)) return '候选街名：滨海路；此牌不确立正式地名。';
      if (id === A(2078) || id === A(2028)) {
        if (phase === 'shut') return '夜市已经收摊，电源也断了。';
        overrides = !lit;
        lit = overrides;
        return lit ? '摊灯亮了，靠边的一颗还暗着。' : '灯串熄了。';
      }
      if (id === B(324)) return messages[notes++ % messages.length];
      if(id===B(243)){if(blindRaised)blindRaised=false;blindImpulse=2.4;return '竹条轻轻摆动，随后自行回落。';}
      if(id===B(1491)){blindRaised=!blindRaised;return blindRaised?'绳头提起旧竹帘。':'放下拉绳，竹帘回落。';}
      if(id===B(1495)){sieveImpulse=2.3;return '轻提竹筛看底，稍后放回原位。';}
      if(id===B(172))return '候选顾客留言：'+shopMessages[shopNote++%shopMessages.length];
      if (id === B(47)) {
        if (!lampDay) return '日市已散，明早再来看看吧。';
        scaleAction = 5.3;
        return '摊主提起秤绳，沿着刻度拨动秤砣。';
      }
    },
    label(id) {
      if (id === A(2078) || id === A(2028)) return phase === 'shut' ? '查看摊灯' : lit ? '关闭摊灯' : '点亮摊灯';
      if (id === B(324)) return notes ? '读下一张' : '读一张留言';
      if(id===B(1491))return blindRaised?'放下竹帘':'提拉竹帘';
      if(id===B(172))return shopNote?'读下一张顾客留言':'读一张顾客留言';
      if (id === B(47)) return lampDay ? '看摊主称菜' : '看看收摊后的菜档';
    },
    blocked(x, z, radius) {
      return (vendorOn && Math.hypot(x + 0.792, z - 0.143) < radius + 0.232)
        || (vendorOn && Math.hypot(x + 2.462, z) < radius + 0.218)
        || (cookerOn && Math.hypot(x - 2.471, z - 2.503) < radius + 0.208);
    },
    floor(x, z) {
      if (z >= 9.88) return 0;
      const row = Math.abs(z - (x < 0 ? 7.697 : 5.703)) < 0.62
        || Math.abs(z - (x < 0 ? -0.703 : -2.697)) < 0.62;
      if (row && Math.abs(x) > 3.8) return Math.abs(x) > 4.03 ? 0.376 : 0.247;
      return 0.115;
    },
    sheltered(x, z) {
      return (Math.abs(x+11.15)<1.05&&z>8.96&&z<10.07)||(Math.abs(z+4.47)<.54&&x>3.28&&x<4.30)||insideMarket(x, z) || (x > 2.99 && Math.abs(z - 6.7) < 1.92);
    },
    dispose() {
      for (const l of [street, sign, cart]) { l.removeFromParent(); l.dispose(); }
      parts.clear();
      materials.clear();
    },
  };
}

const market: Street = {
  file: 'market.glb',
  spawn: [0, 12, 0],
  targets:[],targetFile:TARGET_PAYLOADS.market,
  // Candidate road threshold on the real southern market approach; no new original design ID.
  controls:[{id:'local-market-shops',name:'老街南口 · 便利店方向',at:[0,.035,13.05],stand:[0,12.45],reach:1.45,action:'沿街进入便利店（候选）'}],
  links:[{id:'local-market-shops',to:'shops',arrival:[0,5.12,0]}],
  // Reuse the original sculpted OldPaver in market_details.py / market.glb.
  // Its cuts are genuinely recessed, unlike a second loose slab on the road.
  blocks:[],layoutExternal:true,
  mount: setUp,
};

export default market;

