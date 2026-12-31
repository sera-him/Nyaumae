import * as THREE from 'three';

export const service = {
  code:'06',
  stops:['幸福小区','滨海公园','东海市港口'],
  first:5*60+40, last:22*60+40, period:20,
} as const;

const clock = (m:number) => String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');

/** One timetable for the shelter, the information mast and the destination blind. */
export function departure(hour:number, sequence:number) {
  const m=Math.floor(hour*60+1e-6);
  const { first,last,period,code }=service;
  const tail=clock(last);
  const closed=m>last;
  const before=m<first;
  const firstDue=before?first:first+Math.ceil((m-first)/period)*period;
  const following=!closed&&m>=first&&firstDue+period<=last&&sequence%2===1;
  const due=following?firstDue+period:firstDue;
  const label=before?'首班':following?'随后':due===m?'到站':'下一班';
  return {
    display:closed?code+'   已收班':code+'   '+label+'   '+clock(due),
    note:closed?'已收班    次日首班 '+clock(first):'首班 '+clock(first)+'    每 20 分钟    末班 '+tail,
    last:closed?'本日已收班   •   首班 '+clock(first):'06 路  •  往东海市港口   '+tail+' 末班',
  };
}

export function ridePhase(elapsed:number) {
  // The sign demonstrates the candidate service in a parked vehicle.
  const series=[0,1,2,1] as const;
  const index=Math.floor(elapsed/14)%4;
  const phase=elapsed%14;
  const here=series[index];
  const next=series[(index+1)%4];
  const arrival=phase<4.5;
  const a=service.stops[here], b=service.stops[next];
  return {
    here, next, arrival,
    sign:arrival?'本站   '+a:phase<10?'下一站   '+b:here===1?'换乘请过人行横道':'06 路   沿海线',
    voice:'本站，'+a+'。下一站，'+b+'。',
  };
}

/** An emissive glass LED strip with a tiny canvas updated only on content changes.
 * The artwork is part of a shared atlas. Keep its UVs and replace the sampler
 * transform for this screen alone, so we can restore the atlas on disposal. */
export function makeDisplay(root:THREE.Group,name:string,width:number,height:number) {
  const obj=root.getObjectByName(name);
  if (!(obj instanceof THREE.Mesh) || !(obj.material instanceof THREE.MeshStandardMaterial)) {
    throw new Error('Missing transit screen '+name);
  }
  const material=obj.material;
  const original=material.map;
  if (!original) throw new Error('Missing physical screen art '+name);
  if (typeof document==='undefined') return { write() {}, dispose() {} };
  const canvas=document.createElement('canvas');
  canvas.width=width;
  canvas.height=height;
  const ctx=canvas.getContext('2d');
  if (!ctx) return { write() {}, dispose() {} };
  const uv=obj.geometry.getAttribute('uv');
  const ext=new THREE.Box2();
  const tmp=new THREE.Vector2();
  for (let i=0;i<uv.count;i++) ext.expandByPoint(tmp.set(uv.getX(i),uv.getY(i)));
  const tex=new THREE.CanvasTexture(canvas);
  tex.flipY=false;
  tex.colorSpace=THREE.SRGBColorSpace;
  tex.minFilter=THREE.LinearFilter;
  tex.generateMipmaps=false;
  tex.repeat.set(1/(ext.max.x-ext.min.x),1/(ext.max.y-ext.min.y));
  tex.offset.set(-ext.min.x*tex.repeat.x,-ext.min.y*tex.repeat.y);
  material.map=material.emissiveMap=tex;
  material.emissive.setHex(0xffffff);
  material.emissiveIntensity=.7;
  material.needsUpdate=true;
  let lastStamp='';
  return {
    write(text:string,tint:string,offset=0,back='#07181c') {
      const stamp=[text,tint,offset,back].join('|');
      if (stamp===lastStamp) return;
      lastStamp=stamp;
      ctx.fillStyle=back;
      ctx.fillRect(0,0,width,height);
      const fontSize=Math.floor(Math.min(height*.62,width/Math.max(1,text.length*.67)));
      ctx.font='700 '+(offset||name==='LastScreen'?Math.ceil(height*.565):fontSize)+'px "Microsoft YaHei", sans-serif';
      ctx.textBaseline='middle';
      ctx.textAlign='center';
      ctx.fillStyle=tint;
      ctx.shadowColor=tint;
      ctx.shadowBlur=2;
      if (name==='LastScreen') {
        const pitch=ctx.measureText(text).width+90;
        const x=(offset%Math.round(pitch));
        for (let j=-1;j<=2;j++) ctx.fillText(text,width*.5-x+j*pitch,height*.505);
      } else ctx.fillText(text,width*.5,height*.505,width*.94);
      ctx.shadowBlur=0;
      ctx.fillStyle='rgba(0, 0, 0, 0.16)';
      for (let i=0;i<height;i+=4) ctx.fillRect(0,i,width,1);
      tex.needsUpdate=true;
    },
    dispose() {
      material.map=original;
      material.emissiveMap=null;
      tex.dispose();
    },
  };
}

/** No network speech. Opt in from the coach, respect game mute and never
 * cancel another page's speech synthesis queue. No music or stored recording. */
export function driverAudio() {
  let audio:AudioContext|undefined;
  let last:SpeechSynthesisUtterance|undefined;
  const synth=typeof window !== 'undefined' ? window.speechSynthesis : undefined;
  function localVoice() {
    return synth?.getVoices().find(v=>v.localService && /^zh[-_](?:CN|Hans)/i.test(v.lang));
  }
  localVoice();
  function silence() {
    if (last) last.volume=0;
    last=undefined;
    if (audio) {
      void audio.close().catch(()=>{});
      audio=undefined;
    }
  }
  function beep(pitch:number,seconds:number) {
    if (typeof AudioContext==='undefined') return;
    try {
      audio??=new AudioContext();
      if (audio.state==='suspended') void audio.resume().catch(()=>{});
      const osc=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime;
      osc.frequency.value=pitch;
      osc.type='sine';
      gain.gain.setValueAtTime(.0001,now);
      gain.gain.exponentialRampToValueAtTime(.042,now+.006);
      gain.gain.exponentialRampToValueAtTime(.0001,now+seconds);
      osc.connect(gain).connect(audio.destination);
      osc.onended=()=>{ osc.disconnect(); gain.disconnect(); };
      osc.start(now); osc.stop(now+seconds+.01);
    } catch { /* The in-world display also gives all essential feedback. */ }
  }
  return {
    beep, silence, hasVoice:()=>!!localVoice(),
    announce(text:string) {
      const voice=localVoice();
      if (!synth||!voice||synth.speaking||synth.pending||typeof SpeechSynthesisUtterance==='undefined') return false;
      const utterance=new SpeechSynthesisUtterance(text);
      utterance.lang=voice.lang;
      utterance.voice=voice;
      utterance.rate=.92;
      utterance.volume=.58;
      utterance.onend=utterance.onerror=()=>{if(last===utterance)last=undefined;};
      last=utterance;
      try { synth.speak(utterance); return true; }
      catch { last=undefined; return false; }
    },
  };
}
