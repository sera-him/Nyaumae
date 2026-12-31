import {mountTransitB5Night} from './transitB5Night';
import * as THREE from 'three';
import type { Street, StreetFrame } from './types';
import { coachFloor, inCoach, sheltered } from './transitLayout';
import { TARGET_PAYLOADS } from './targetFiles.generated';
import { authoredGripActions,authoredPlacementActions } from './targetBehaviors';
import { mountTransitB2 } from './transitB2';
import { mountTransitB4Weather } from './transitB4Weather';
import { departure, driverAudio, makeDisplay, ridePhase, service } from './transitService';

const TAU=Math.PI*2;
const ease=(x:number)=>x*x*(3-2*x);
const damp=(from:number,to:number,k:number,dt:number)=>THREE.MathUtils.damp(from,to,k,dt);

function laminate(root:THREE.Group,name:string,normal:number) {
  const obj=root.getObjectByName(name);
  if (!(obj instanceof THREE.Mesh)) throw new Error('Missing timetable sleeve '+name);
  const pos=obj.geometry.getAttribute('position');
  const fixed=Array.from({length:pos.count},(_,i)=>pos.getZ(i));
  let age=1;
  return {
    press(){age=0;},
    update(dt:number) {
      if(age>=1)return;
      age=Math.min(1,age+dt*1.64);
      const pressure=age===1?0:Math.sin(age*5.8)*Math.exp(-age*2.36);
      for(let i=0;i<pos.count;i++){
        const x=pos.getX(i), y=pos.getY(i);
        const weight=Math.exp(-(x*x*60+y*y*121));
        pos.setZ(i,fixed[i]-normal*.013*weight*pressure);
      }
      pos.needsUpdate=true;
      obj.geometry.computeVertexNormals();
    },
  };
}

const transit: Street = {
  file:'transit.glb',
  spawn:[-2.64,11.803,-.208],
  targets:[],targetFile:TARGET_PAYLOADS.transit,
  blocks:[],layoutExternal:true,
  mount(root,targets) {
    const obj=(name:string)=>{
      const node=root.getObjectByName(name);
      if(!node) throw new Error('Missing transit part '+name);
      return node;
    };
    const materials=new Map<string,THREE.MeshStandardMaterial>();
    root.traverse(node=>{
      if (!(node instanceof THREE.Mesh)) return;
      const m=node.material;
      if (!(m instanceof THREE.MeshStandardMaterial)) return;
      materials.set(m.name,m);
      if(m.transparent){
        m.depthWrite=false;
        m.forceSinglePass=true;
        node.castShadow=false;
        if(m.name==='Transit_Glass') node.renderOrder=1;
        if(m.name==='Transit_Condensation') node.renderOrder=2;
      }
    });
    const finish=(name:string)=>{
      const m=materials.get('Transit_'+name);
      if(!m)throw new Error('Missing transit finish '+name);
      return m;
    };
    const opal=finish('Opal'), amber=finish('Amber');
    const print=finish('Poster'),board=finish('Lightbox');
    for(const m of [print,board]){ m.emissiveMap=m.map; m.emissive.setHex(0xffffff); m.needsUpdate=true; }
    opal.emissive.setHex(0xffdc93); amber.emissive.setHex(0xeeb464);
    const wet=finish('Puddle'), paving=finish('Paving'),polished=finish('PavingPolish');
    const now=makeDisplay(root,'Forecast',656,106);
    const last=makeDisplay(root,'LastScreen',768,122);
    const table=makeDisplay(root,'TimeHint',680,64);
    const coach=makeDisplay(root,'Announcer',612,116);
    const validator=makeDisplay(root,'Validator',154,218);
    const voice=driverAudio();
    const sleeves:Record<string,ReturnType<typeof laminate>>={
      'wg2b-1095':laminate(root,'PlasticA',1),'wg2b-1145':laminate(root,'BackMap',-1),
      'wg2b-1295':laminate(root,'PlasticNotice',-1),'wg2b-1445':laminate(root,'PlasticB',1),
      'wg2b-1345':laminate(root,'TransferLegend',1),
    };
    const flap=obj('FlipSlat'), pointer=obj('DirectionTab'),paper=obj('NewsFold');
    const soda=obj('AdSoda'),coast=obj('AdCoast');
    const bag=obj('OverheadCase'),goods=obj('PocketGoods');
    const handles=[0,1,2,3].map(i=>obj('Straps'+i));
    const grips=authoredGripActions(root,targets),placements=authoredPlacementActions(root,targets);
    const accessKey=obj('B_AccessButton'),keyZ=accessKey.position.z;let accessAge=1,cell=-1;
    const bell=obj('RequestBell'),card=obj('TransitCard'),dot=obj('RouteLight');
    const curtain=obj('Pleats'),vent=obj('VentWindow'),crank=obj('WindowCrank');
    const latch=obj('VentLatch'),pin=obj('VentPin'),pinHome=pin.position.x;
    const louvers=[0,1,2,3].map(i=>obj('AirLouver'+i));
    card.visible=coast.visible=false;
    const glow=(x:number,y:number,z:number,color:number,reach:number)=>{
      const l=new THREE.PointLight(color,0,reach,1.8);
      l.position.set(x,y,z);
      root.add(l);
      return l;
    };
    const benchLight=glow(-5.69,2.30,-1.836,0xffd895,4.9);
    const doorLight=glow(-1.88,2.28,-1.82,0xf9dfb3,4.6);
    const roofLight=glow(5.826,2.387,2.604,0xfce7be,6.55);
    let elapsed=0, flipAge=3, pointerDown=false, nextPage=false, paperAge=2;
    let bagHere=true, goodsHere=true, audible=false, muted=true, atStop=-1, entered=false;
    let cardAge=3, cardState='请刷卡', credit=6, bellAge=3, lit=false;
    let ventOpen=false,latchLocked=false,pinEngaged=false,louversOpen=false, curtainClosed=false, crankAge=2, doorTime=0;
    let currentHour=14,enteredAt=0,scrollAge=0;
    const b2=mountTransitB2(root,()=>credit),b4Weather=mountTransitB4Weather(root),b5Night=mountTransitB5Night(root);
    function update({dt,time,hour,night,wind,rain,x,z,low,focus,muted:quiet}:StreetFrame) {
      elapsed+=dt;
      currentHour=hour;b4Weather.update({dt,rain,hour});b5Night.update(night);
      accessAge=Math.min(1,accessAge+dt);accessKey.position.z=keyZ-(accessAge<.32?.006*Math.sin(accessAge/.32*Math.PI):0);
      if(focus!=='wg2b-0704')cell=-1;
      const inBus=inCoach(x,z);
      if((quiet&&!muted)||(!inBus&&entered)){ audible=false; voice.silence(); }
      if(inBus&&!entered){ enteredAt=elapsed; atStop=-1; }
      entered=inBus;
      muted=quiet;
      const late=hour>=22.75||hour<4.8;
      const timetable=departure(hour,Math.floor(time/4.8));
      now.write(timetable.display,'#8ffaaa');
      table.write(timetable.note,'#f9e6b2');
      scrollAge+=dt;
      last.write(timetable.last,'#89fac1',Math.floor(scrollAge*(low?8:20))* (low?6:2));
      const phase=ridePhase(elapsed-enteredAt);b2.update(dt,phase.arrival);
      coach.write(phase.sign,phase.arrival?'#fffefa':'#e3f1e9',0,phase.arrival?'#175749':'#08161c');
      dot.position.z=2.848-.311*phase.here;
      dot.scale.setScalar(phase.arrival?1+.16*Math.sin(time*5):1);
      if(atStop!==phase.here) {
        atStop=phase.here;
        if(entered&&audible&&!muted) {voice.beep(882,.119);voice.announce(phase.voice);}
      }
      print.emissiveIntensity=.036+night*.83;
      board.emissiveIntensity=.039+night*.73+(lit?.42:0);
      opal.emissiveIntensity=.025+night*1.61;
      amber.emissiveIntensity=.02+night*(late?.114:1.21);
      const lightScale=low?.53:1;
      benchLight.intensity=lightScale*night*(late?2.05:2.56);
      doorLight.intensity=lightScale*(night*(late?.35:2.38)+(lit?.68:0));
      roofLight.intensity=lightScale*(.36+night*2.81);
      wet.opacity=.24+rain*.53;
      paving.roughness=.84-.49*rain;polished.roughness=.43-.25*rain;
      for(const sleeve of Object.values(sleeves))sleeve.update(dt);
      flipAge+=dt; paperAge+=dt; cardAge+=dt; bellAge+=dt; crankAge+=dt;
      const flip=flipAge<.43?ease(flipAge/.43):flipAge<.921?1:1-ease(Math.min(1,(flipAge-.921)/.55));
      flap.rotation.x=flip*Math.PI+(flipAge<1.67?.056*Math.sin(flipAge*18)*Math.sin(Math.PI*flip):0);
      pointer.rotation.z=damp(pointer.rotation.z,pointerDown?-.413:.415,14,dt);
      const pageScale=.001+Math.abs(2*ease(Math.min(1,paperAge/.753))-1)*.999;
      const showCoast=paperAge>=.3765?nextPage:!nextPage;
      soda.visible=!showCoast; coast.visible=showCoast;
      soda.scale.y=coast.scale.y=pageScale;
      const gust=Math.max(0,Math.sin(time*1.487+.36)+.35*Math.cos(time*3.541));
      paper.rotation.x=-(late?.04+gust*(.24+wind*.43):.017*gust);
      bag.scale.setScalar(damp(bag.scale.x,bagHere?1:.001,11,dt));
      goods.scale.setScalar(damp(goods.scale.x,goodsHere?1:.001,11,dt));
      bag.visible=bag.scale.x>.014;
      goods.visible=goods.scale.x>.014;
      handles.forEach((o,i)=>{o.rotation.z=(.008+wind*.006)*Math.sin(time*1.65+i*.33);});
      grips.update({dt,time,wind,focus});placements.update(dt);
      bell.position.z=2.25-(bellAge<.293?.021*Math.sin(bellAge/.293*Math.PI):0);
      card.visible=cardAge<.881;
      if(card.visible){
        const t=Math.sin(Math.PI*cardAge/.881);
        card.position.set(2.837,1.106+.124*t,1.614+.182*t);
        card.rotation.x=.22*(1-t);
      }
      validator.write(cardAge<2.3?cardState:'请刷卡',cardAge<2.3?(cardState.startsWith('余额不足')?'#ff8c72':'#bcffbc'):'#dcf8e9');
      vent.rotation.x=damp(vent.rotation.x,ventOpen?-.455:0,10,dt);
      latch.rotation.z=damp(latch.rotation.z,latchLocked?.9:0,13,dt);
      pin.position.x=damp(pin.position.x,pinHome+(pinEngaged?-.036:0),13,dt);
      louvers.forEach(o=>{o.rotation.x=damp(o.rotation.x,louversOpen?.34:0,10,dt);});
      crank.rotation.z=crankAge<.79?ease(crankAge/.79)*TAU:0;
      curtain.scale.x=damp(curtain.scale.x,curtainClosed?1:.132,9,dt);
      doorTime=Math.max(0,doorTime-dt);
    }
    return {
      update, floor:coachFloor, sheltered:(x,z)=>sheltered(x,z)||b5Night.sheltered(x,z),
      label(id) {
        const bLabel=b2.label(id);if(bLabel!==undefined)return bLabel;
        const placementLabel=placements.label(id);if(placementLabel!==undefined)return placementLabel;
        const gripLabel=grips.label(id);if(gripLabel!==undefined)return gripLabel;
        switch(id) {
          case 'wg2b-0002': return lit?'熄灭阅读灯':'点亮时刻表';
          case 'wg2b-0501': return audible?'停止报站':'试听沿海线报站';
          case 'wg2b-1154': return bagHere?'取下随身包':'放回随身包';
          case 'wg2b-1551': return goodsHere?'拿出报纸和水瓶':'放回报纸和水瓶';
          case 'wg2b-1755': return curtainClosed?'拉开窗帘':'拉上窗帘';
          case 'wg2b-0352': return ventOpen?'关上通风窗':latchLocked||pinEngaged?'查看锁定的通风窗':'推开通风窗';
          case 'wg2b-1041':return latchLocked?'解除车窗锁扣':'锁紧车窗锁扣';
          case 'wg2b-1141':return pinEngaged?'拉出限位插销':'推入限位插销';
          case 'wg2b-0552':return louversOpen?'拨回出风口叶片':'拨动出风口叶片';
        }
      },
      act(id) {
        if(id==='wg2b-0858')id='wg2b-0004';
        const bNote=b2.act(id);if(bNote!==undefined)return bNote;
        const placementNote=placements.act(id);if(placementNote!==undefined)return placementNote;
        const gripNote=grips.act(id);if(gripNote!==undefined)return gripNote;
        sleeves[id]?.press();
        if(id==='wg2b-0207'){
          accessAge=0;const line=service.code+'路，'+service.stops.join('，');
          if(!muted&&voice.hasVoice())voice.announce(line);return line;
        }
        if(id==='wg2b-0704'){
          cell=(cell+1)%3;const raised=[[3,4,5,6],[2,4,5],[1,2,4]][cell];
          if(typeof navigator!=='undefined'&&typeof navigator.vibrate==='function')navigator.vibrate(raised.flatMap((d,i)=>i?[35,15+d*8]:[15+d*8]));
          return ['数字号','0','6'][cell]+'，凸点 '+raised.join('、')+'。';
        }
        switch(id) {
          case 'wg2b-1195': flipAge=0;return '首班 05:40，末班 22:40。';
          case 'wg2b-0202':{const phase=ridePhase(elapsed-enteredAt);return '高亮站点：'+service.stops[phase.here]+'。'+phase.sign+'。';}
          case 'wg2b-1129':return currentHour>=22.75||currentHour<4.8?'深夜穿堂风翻动这张候选纸页。':'当前不在深夜；22:45至次日04:48可观察穿堂风翻动纸页。';
          case 'wg2b-1345': pointerDown=!pointerDown;return pointerDown?'往幸福小区方向，请到对面站台。':'本站往东海市港口方向。';
          case 'wg2b-0251': nextPage=!nextPage;paperAge=0;return nextPage?'玻璃后换上了滨海公园的招贴画。':'旧汽水海报的右下角卷了起来。';
          case 'wg2b-0002': lit=!lit;return departure(currentHour,0).display;
          case 'wg2b-1154': bagHere=!bagHere;return bagHere?'帆布包放回顶网。':'取下了包，露出旧绳扣。';
          case 'wg2b-1551': goodsHere=!goodsHere;return goodsHere?'报纸和水瓶放回网兜。':'报纸和水瓶已拿出。';
          case 'wg2b-0501': {
            if(audible){audible=false;voice.silence();return '已停止语音报站。';}
            if(!entered)return '请先从站台一侧上车。';
            if(muted)return '声音已关闭，站序仍在车内屏幕上滚动。';
            if(!voice.hasVoice())return '这台设备没有本地普通话语音，请看车厢前方的报站屏。';
            const state=ridePhase(elapsed-enteredAt);
            if(!voice.announce(state.voice))return '语音正在使用中，稍后再试。';
            audible=true;voice.beep(882,.119);return '下车后停止播报。';
          }
          case 'wg2b-0551':
            bellAge=0;
            if(!muted&&doorTime===0)voice.beep(1050,.245);
            doorTime=.53;
            return '已按下车铃。';
          case 'wg2b-0004':
            if(cardAge<.9)return '请稍候。';
            cardAge=0;
            if(credit<2){ cardState='余额不足';if(!muted)voice.beep(312,.65); }
            else { credit-=2;cardState='余额 '+credit+'.00';if(!muted)voice.beep(943,.156); }
            return '体验卡 · '+cardState;
          case 'wg2b-0352': if(!ventOpen&&(latchLocked||pinEngaged))return '先解除锁扣与限位插销，通风窗保持固定。';ventOpen=!ventOpen;break;
          case 'wg2b-1041':if(ventOpen&&!latchLocked)return '请先关闭通风窗。';latchLocked=!latchLocked;return latchLocked?'锁扣已扣合，通风窗固定。':'锁扣已解除。';
          case 'wg2b-1141':if(ventOpen&&!pinEngaged)return '请先关闭通风窗。';pinEngaged=!pinEngaged;return pinEngaged?'插销已推入，通风窗固定。':'限位插销已拉出。';
          case 'wg2b-0552':louversOpen=!louversOpen;return louversOpen?'叶片轻轻转动，改变出风方向。':'叶片已拨回。';
          case 'wg2b-0902': crankAge=0;break;
          case 'wg2b-1755': curtainClosed=!curtainClosed;break;
        }
      },
      dispose() {
        grips.dispose();placements.dispose();b2.dispose();b4Weather.dispose();b5Night.dispose();accessKey.position.z=keyZ;
        voice.silence();
        for(const screen of [now,last,table,coach,validator])screen.dispose();
        for(const light of [benchLight,doorLight,roofLight]){light.removeFromParent();light.dispose();}
      },
    };
  },
};
export default transit;
