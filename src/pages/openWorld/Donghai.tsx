import { useEffect, useRef, type PointerEvent } from 'react';
import { ArrowLeft, ChevronRight, CloudFog, CloudRain, Eye, Footprints, MapPinned, Moon, Pause, Play, Settings2, Sun, Volume2, VolumeX, X } from 'lucide-react';
import type { OpenWorldGame } from '@/game/openWorld/game';
import {QICHAO_TRANSFER_ID} from '@/game/openWorld/qichaoTravel';
import { districts, type Place, type TripState } from '@/game/openWorld/localScene/donghai/travel';
import './Donghai.css';

interface Props {game:OpenWorldGame; trip:TripState; en:boolean; onExit?:()=>void}
const two=(n:number)=>String(Math.floor(n)).padStart(2,'0');
export default function Donghai({game,trip:t,en,onExit}:Props) {
  const walk=game.district;
  const view=useRef<{id:number;x:number;y:number}|null>(null);
  const stick=useRef<number|null>(null);
  const title=(p:Place)=>districts[p][en?1:0];
  const hh=two(t.hour)+':'+two(t.hour*60%60);
  const current=t.current;
  const label=current?t.names[current.id]:null;
  const inspect=t.inspecting?(en?'Step back':'退回原处'):(en?'Look closer':'近看');
  const action=en?(current?.id===QICHAO_TRANSFER_ID?'Travel to Qichao (candidate)':current?.id==='local-market-shops'?'Walk to the shop lane':current?.id==='local-shops-market'?'Return to the market':t.seated?'Stand up':current?.seat?'Sit down':'Use'):t.action;
  const ready=!t.failed&&!t.loading;
  const close=onExit ?? (()=>game.leaveDonghai());
  const exitLabel=onExit?(en?'Back to the site':'返回网站'):(en?'Return':'返回');
  useEffect(()=>{
    const escape=(e:KeyboardEvent)=>{
      if(t.help&&(e.code==='Escape'||e.code==='KeyM')){
        e.preventDefault();e.stopPropagation();walk?.help(false);
      }
    };
    window.addEventListener('keydown',escape,true);
    return ()=>window.removeEventListener('keydown',escape,true);
  },[walk,t.help]);
  const axis=(e:PointerEvent<HTMLDivElement>)=>{
    if(stick.current!==e.pointerId)return;
    const b=e.currentTarget.getBoundingClientRect();
    const x=2*(e.clientX-b.left)/b.width-1,y=2*(e.clientY-b.top)/b.height-1;
    const r=Math.max(1,Math.hypot(x,y));
    e.currentTarget.style.setProperty('--dx',x*31/r+'px');
    e.currentTarget.style.setProperty('--dy',y*31/r+'px');
    walk?.move(x/r,-y/r);
  };
  function release(e:PointerEvent<HTMLDivElement>){
    if(stick.current!==e.pointerId)return;
    e.currentTarget.style.removeProperty('--dx');
    e.currentTarget.style.removeProperty('--dy');
    walk?.move(0,0);stick.current=null;
  }
  return (
    <section className="dh" data-district={t.place} aria-label={title(t.place)}>
      <div className="dh-drag" onContextMenu={e=>e.preventDefault()}
        onPointerDown={e=>{if(view.current)return;e.currentTarget.setPointerCapture(e.pointerId);view.current={id:e.pointerId,x:e.clientX,y:e.clientY};}}
        onPointerMove={e=>{
          const p=view.current;if(!p||p.id!==e.pointerId)return;
          walk?.turn(e.clientX-p.x,e.clientY-p.y);p.x=e.clientX;p.y=e.clientY;
        }}
        onLostPointerCapture={()=>{view.current=null;}} />
      {ready&&<>
        <div className="dh-panel dh-place">
          <button onClick={close} data-dh-exit aria-label={exitLabel}><ArrowLeft/></button>
          <button className="dh-name" onClick={()=>walk?.help(true)} data-dh-menu>
            <span><small>{en?'DONGHAI  /  DISTRICT':'东海市  /  区域实景'}</small><strong>{title(t.place)}</strong></span>
            <ChevronRight/>
          </button>
        </div>
        <div className="dh-panel dh-weather">
          <button data-time onClick={()=>walk?.setTime(t.hour,t.auto===false)} aria-label={en?'Pause or continue time':'暂停或继续时间'}>{t.auto?<Pause/>:<Play/>}{hh}</button>
          <input type="range" min="0" max="23.99" step=".02" value={t.hour} onChange={e=>walk?.setTime(Number(e.target.value))} aria-label={en?'Time of day':'时刻'}/>
          <button data-weather="clear" aria-pressed={t.weather==='clear'} onClick={()=>walk?.changeWeather('clear')} aria-label={en?'Clear':'晴朗'}>{t.hour<6||t.hour>18?<Moon/>:<Sun/>}</button>
          <button data-weather="rain" aria-pressed={t.weather==='rain'} onClick={()=>walk?.changeWeather('rain')} aria-label={en?'Rain':'阵雨'}><CloudRain/></button>
          <button data-weather="mist" aria-pressed={t.weather==='mist'} onClick={()=>walk?.changeWeather('mist')} aria-label={en?'Fog':'海雾'}><CloudFog/></button>
        </div>
        {!t.inspecting&&!t.seated&&<i className="dh-reticle" />}
        <div className="dh-stick" onPointerDown={e=>{stick.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);axis(e);}}
          onPointerMove={axis} onLostPointerCapture={release} onPointerUp={release} onPointerCancel={release}><i/></div>
        <div className="dh-panel dh-choices">
          <button data-dh-route onClick={()=>walk?.help(true)}><MapPinned/>{en?'Explore':'街区导览'}<kbd>M</kbd></button>
          <button onClick={()=>game.toggleMute()} aria-label={en?'Sound':'声音'}>{t.muted?<VolumeX/>:<Volume2/>}</button>
          <button onClick={()=>game.setQuality(t.low?'high':'low')} aria-label={en?'Quality':'切换画质'}><Settings2/>{t.low?(en?'Low':'流畅'):(en?'High':'精细')}</button>
        </div>
        {current&&!t.help?<div className="dh-panel dh-focus">
          <strong>{label}</strong>
          <div>
          {!t.seated&&<button data-dh-inspect onClick={()=>walk?.inspect()}>{t.inspecting?<Footprints/>:<Eye/>}{inspect}<kbd>{t.action?'F':'E'}</kbd></button>}
          {t.action&&<button data-dh-act className="dh-act" onClick={()=>walk?.act()}>{action}<kbd>E</kbd></button>}
            {t.alternateAction&&<button data-dh-alternate onClick={()=>walk?.alternateAct()}>{en?(current?.id.startsWith('campus-reading-seat-')?(current.id==='campus-reading-seat-3'?'Turn sample page':'Toggle desk lamp'):'Fountain'):t.alternateAction}<kbd>Q</kbd></button>}
          </div>
        </div>:<div className="dh-tip">{en?'WASD to move · Drag to look · E to interact':'WASD 行走 · 拖动看向四周 · E 互动'}</div>}
        {t.note&&<span className="dh-note" role="status">{t.note}</span>}
      </>}
      {(t.loading||t.failed)&&<div className="dh-wait">
        <small>{en?'DONGHAI  /  DISTRICT':'东海市  /  区域实景'}</small>
        <strong>{title(t.place)}</strong>
        {t.failed?<><p>{en?'This location could not be loaded.':'这个街区暂时无法载入。'}</p><button onClick={()=>walk?.visit(t.place)}>{en?'Retry':'重新载入'}</button></>:<i/>}
        <button onClick={close}><ArrowLeft/>{exitLabel}</button>
      </div>}
      {ready&&t.help&&<div className="dh-shade" onClick={()=>walk?.help(false)}>
        <aside className="dh-guide" role="dialog" aria-label={en?'Districts':'街区导览'} onClick={e=>e.stopPropagation()}>
          <header><div><small>{'NYAUMÆ\u3000/\u3000DONGHAI'}</small><h2>{en?'Around Donghai':'漫步东海市'}</h2></div>
          <button data-dh-close aria-label={en?'Close':'关闭'} onClick={()=>walk?.help(false)}><X/></button></header>
          <p>{en?'Visit a scene or step closer to an object. Exploration progress stays unchanged.':'选择一处街区，或走近一件物品。这里的场景构想不会改变探索进度。'}</p>
          <nav>{(Object.keys(districts) as Place[]).filter(place=>place!=='ferry'&&place!=='street').map(place=><button key={place} data-place={place} aria-pressed={place===t.place} onClick={()=>place===t.place?walk?.help(false):void walk?.visit(place)}>{title(place)}</button>)}</nav>
          <section><strong>{title(t.place)}</strong><small>{en?'LOOK CLOSER':'驻足细看'}</small></section>
          <div className="dh-list">{t.targets.map(item=><button key={item.id} data-guide={item.id} onClick={()=>walk?.guide(item.id)}>
            {item.action||item.seat?<Footprints/>:<Eye/>}<span>{t.names[item.id]}</span><ChevronRight/>
          </button>)}</div>
        </aside>
      </div>}
    </section>
  );
}
