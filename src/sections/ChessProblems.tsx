import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Bot, Check, Lightbulb, RotateCcw, Swords } from 'lucide-react';
import { useReducedMotion } from 'framer-motion';
import { getLocale } from '@/lib/i18n';
import { executeMove } from '@/game/chess/engine';
import { entryToNotation } from '@/game/chess/record';
import { requestChessMove } from '@/game/chess/requestMove';
import { specialProblems, trySpecial } from '@/game/chess/problems';
import { ChessDiagram } from './ChessDiagram';

export function ChessProblems({ onPlay }:{onPlay:()=>void}) {
  const en=getLocale()==='en';
  const [current,select]=useState(0);
  const [solved,complete]=useState<number[]>([]);
  return <div className="chess-problems">
    <nav className="chess-puzzle-nav" aria-label={en?'Mate problems':'将杀演练'}>
      {specialProblems.map((p,i)=><button key={i} type="button" aria-pressed={i===current} onClick={()=>select(i)}>
        {solved.includes(i)?<Check size={16}/>:<span>0{i+1}</span>}{p.title[en?1:0]}</button>)}
      <strong>{en?'Solved ':'已解 '}{solved.length} / {specialProblems.length}</strong>
    </nav>
    <Puzzle key={current} current={current} onPlay={onPlay}
      onSolve={()=>complete(a=>a.includes(current)?a:[...a,current])}
      onNext={()=>select((current+1)%specialProblems.length)}/>
  </div>;
}

interface Props { current:number; onNext:()=>void; onPlay:()=>void; onSolve:()=>void }
function Puzzle({current,onNext,onPlay,onSolve}:Props) {
  const lang=getLocale()==='en'?1:0;
  const t=(zh:string,en:string)=>lang?en:zh;
  const p=specialProblems[current];
  const reduced=useReducedMotion();
  const [choice,pick]=useState<number>();
  const [hint,reveal]=useState(false);
  const [step,seek]=useState(0);
  const [bot,ask]=useState<'off'|'thinking'|'shown'|'failed'>('off');
  const [paused,pause]=useState(false);
  const [hidden,hide]=useState(()=>document.hidden);
  const [running,run]=useState(false);
  const option=choice===undefined?undefined:p.choices[choice];
  const frames=useMemo(()=>trySpecial(p,option),[p,option]);
  const frame=frames[step];
  const final=step===frames.length-1;
  const won=frame.state.phase==='white_wins';
  const draw=frame.state.phase==='draw';
  const fromAI=bot==='shown';
  const solved=final && won && !fromAI;
  useEffect(()=>{
    const visibility=()=>hide(document.hidden);
    const session=(event:Event)=>{
      const v=(event as CustomEvent).detail;
      if(v?.gameId==='compound-chess') pause(!!v.paused);
    };
    document.addEventListener('visibilitychange',visibility);
    window.addEventListener('nc-game-session-state',session);
    return ()=>{
      window.removeEventListener('nc-game-session-state',session);
      document.removeEventListener('visibilitychange',visibility);
    };
  },[]);
  useEffect(()=>{
    if (!running||final||paused||hidden) return;
    const timer=window.setTimeout(()=>seek(step+1),1250);
    return ()=>window.clearTimeout(timer);
  },[final,step,hidden,paused,running]);
  useEffect(()=>{
    if (bot!=='thinking'||paused||hidden) return;
    const state=frames[0].state;
    return requestChessMove(state,4,result=>{
      if (!result) {ask('failed');return;}
      const next=executeMove(state,result.move);
      const record=next.history.map(entryToNotation).join(' ');
      const idx=p.choices.findIndex(c=>c.commands.map(s=>'【'+s+'】').join(' ')===record);
      if (idx<0 || next.phase!=='white_wins') {ask('failed');return;}
      pick(idx); seek(1); run(true); ask('shown');
    },350);
  },[bot,frames,p,paused,hidden]);

  function choose(i?:number) {
    ask('off');
    run(i!==undefined);
    pick(i);
    seek(i===undefined?0:1);
    if(i!==undefined && trySpecial(p,p.choices[i]).at(-1)!.state.phase==='white_wins') onSolve();
  }
  function jump(i:number) {
    run(false);seek(i);
  }
  const status=won?t('白方将死黑王','Checkmate'):draw?t('逼和','Stalemate'):
    step===0?t('白方先行','White to move'):!final?t('免费推子','Free throw'):t('黑方仍可走子','Black can move');
  return <div className="chess-viewer">
    <div className="chess-stage">
      <div className="chess-stage-head" aria-live="polite">
        <span className="chess-indicator"><i data-side={step&&final&&!won?'black':'white'} />{status}</span>
        <span className="chess-counter">{t('白方已走','Turns spent')} · {frame.state.moveCount}{t(' 手','')}</span>
      </div>
      <ChessDiagram frame={frame} previous={frames[step-1]} guide={won?p.finish:undefined}
        en={!!lang} animate={step>0&&!reduced} duration={630}/>
      <div className="chess-chapters">
        {frames.map((f,i)=><button key={i} type="button" aria-pressed={i===step} onClick={()=>jump(i)}>
          {i===0?t('初始局面','Start'):entryToNotation(f.state.history.at(-1)!)}</button>)}
      </div>
    </div>
    <div className="chess-commentary">
      <div className="chess-copy">
        <div className="chess-overline">{t('一手将杀','MATE IN ONE')} · 0{current+1}</div>
        <h3>{p.title[lang]}</h3>
        <p>{p.cue[lang]}</p>
        <div className="chess-puzzle-options">
          {p.choices.map((c,i)=><button key={i} type="button" onClick={()=>choose(i)} aria-pressed={choice===i}>
            <span>{'ABC'[i]}</span>{c.title[lang]}</button>)}
        </div>
        <div className="chess-note" role="status">
          {bot==='thinking'?t('困难 AI 正在计算…','Hard AI is thinking…'):
            bot==='failed'?t('未能算出这条演示路线，可继续试招。','No matching demonstration found. Try another move.'):
            step>0 && option ? <>
              <div className="chess-move-name">{fromAI?t('困难 AI 示范','Hard AI'):solved?t('解开了','Solved'):
                final?t('再试一招','Try again'):t('跳跃完成','Jump complete')}</div>
              <p>{(final?option.explanation:p.route)[lang]}</p>
            </>:
            <p>{hint?p.hint[lang]:t('选一种走法，观察棋盘的变化。可以反复试招。','Choose a line and watch the board. Try as many as you like.')}</p>}
        </div>
      </div>
      <div className="chess-footer">
        {step>0?<button type="button" onClick={()=>choose()}><RotateCcw size={15}/>{t('再试一次','Reset')}</button>:
          <button type="button" aria-pressed={hint} onClick={()=>reveal(v=>!v)}><Lightbulb size={16}/>{t('提示','Hint')}</button>}
        <button type="button" onClick={()=>{choose();ask('thinking');}} disabled={bot==='thinking'}>
          <Bot size={17}/>{t('看 AI 解题','Ask AI')}</button>
        {current<specialProblems.length-1?<button type="button" onClick={onNext}>{t('下一题','Next')}<ArrowRight size={15}/></button>:
          <button type="button" onClick={onPlay}><Swords size={15}/>{t('返回对弈','Back to play')}</button>}
      </div>
    </div>
  </div>;
}
