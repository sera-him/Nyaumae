import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BriefcaseBusiness, Check, ChevronRight, CirclePlay, Pause, Play, RotateCcw, Star } from 'lucide-react';
import { getLocale } from '@/lib/i18n';
import { AiDifficultyPicker } from '@/components/AiDifficultyPicker';
import { actingSeat, stageOf, STAGES, validPrice, type BoxMove } from '@/game/boxDuel/engine';
import { advanceBox, beginBox, recordMatch, EXHIBITION, type BoxFrame, type BoxSettings, type Seats } from '@/game/boxDuel/record';
import { compact, fmt, frameText, seatName } from '@/game/boxDuel/format';
import { NextGoal, Pool, PriceCheck, RoundEnd, Scoreboard } from './BoxTable';
import './boxDuel.css';

type Mode='live'|'example'|'learn';
type Options=BoxSettings & {mode:Mode};

function Rules({en}:{en:boolean}) {
  return <details className="bd-rules">
    <summary>{en?'How to play':'完整规则'}</summary>
    {en?<ol>
      <li>Each round shuffles 26 amounts. Reserve one case, then open the others.</li>
      <li>The banker offers to buy the reserved case after 6, 11, 15, 18, 20, 21, 22, 23 and 24 openings.</li>
      <li>Accept, refuse or spend your one energy point to ask for at least the offer. A refusal sends you back to opening.</li>
      <li>On a sale, you get the price. The banker earns the hidden value minus that price and can lose money. Keep your case to the end and you get its full value. The banker gets zero.</li>
      <li>Swap roles every round. The higher net total wins. K means thousand and M means million.</li>
    </ol>:<ol>
      <li>每轮把 26 种金额随机装进箱子。参赛者先留一只幸运箱，再逐个打开其他箱子。</li>
      <li>打开 6、11、15、18、20、21、22、23、24 个箱子时，资本家出价购买幸运箱。</li>
      <li>参赛者可接受、拒绝，或花 1 点精神力议价，议价不能低于出价。每轮只有 1 点，议价被拒也会消耗。任一方拒绝都要继续开箱。</li>
      <li>成交后，参赛者拿成交价，资本家拿箱内金额减成交价，可能亏损。开完其余 25 箱仍未成交，参赛者拿走箱内全额，资本家得 0。</li>
      <li>每轮交换角色，最后比较累计净收益。箱面 k 表示千，M 表示百万。</li>
    </ol>}
  </details>;
}

export default function BoxDuel() {
  const en=getLocale()==='en';
  const t=(zh:string,english:string)=>en?english:zh;
  const [seats,setSeats]=useState<Seats>([0,3]);
  const [rounds,setRounds]=useState(4);
  const [options,play]=useState<Options|null>(null);
  function begin(mode:Mode) {
    if (mode==='live') play({seed:Math.floor(Math.random()*4294967296),rounds,seats,mode});
    else play({...EXHIBITION,mode});
  }
  return <section id="box-duel" className="bd">
    <header className="bd-title"><BriefcaseBusiness/><h2>{t('箱子对决','Box Duel')}</h2></header>
    {options?<Table key={options.mode} options={options} en={en} exit={()=>play(null)} example={()=>begin('example')}/>:
      <div className="bd-setup">
        <p>{t('一只幸运箱，九次报价。你愿意多少钱出手？','One lucky case, nine offers. What is your price?')}</p>
        <div className="bd-picks">
          <button onClick={()=>begin('learn')}><Star/><span>{t('规则演练','Learn by playing')}<small>{t('3 道实战题','3 decisions')}</small></span><ChevronRight/></button>
          <button onClick={()=>begin('example')}><CirclePlay/><span>{t('AI 对局示例','Watch a match')}<small>{t('普通对专家 · 两轮','Normal vs Expert · 2 rounds')}</small></span><ChevronRight/></button>
        </div>
        <div className="bd-card">
          {([0,1] as const).map(i=>{
            const change=(level:Seats[0])=>setSeats(p=>i===0?[level,p[1]]:[p[0],level]);
            return <div className="bd-row" data-seat={i} key={i}>
              <div><strong>{t('玩家 ','Player ')}{i+1}</strong>
                <small>{i===0?t('首轮参赛者','Contestant first'):t('首轮资本家','Banker first')}</small>
                <div className="bd-choices">
                  <button aria-pressed={!seats[i]} onClick={()=>change(0)}>{t('人类','Human')}</button>
                  <button aria-pressed={!!seats[i]} onClick={()=>change(seats[i]||3)}>AI</button>
                </div>
              </div>
              {seats[i]!==0 && <AiDifficultyPicker value={seats[i]||3} onChange={change} en={en}
                label={t('AI 难度','AI level')} showLabel={false} showDescription={false} />}
            </div>;
          })}
          <div className="bd-rounds"><strong>{t('总轮数','Rounds')}</strong>
            <div className="bd-choices">{[2,4,6,8].map(n=>
              <button key={n} aria-pressed={n===rounds} onClick={()=>setRounds(n)}>{n}</button>)}</div>
          </div>
          <button className="bd-primary bd-start" onClick={()=>begin('live')}>
            {seats.includes(0)?t('开始游戏','Start match'):t('开始观战','Watch AI duel')}<ArrowRight size={18}/>
          </button>
        </div>
        <Rules en={en}/>
      </div>}
  </section>;
}

const lessons=[
  { at:21, after:23, correct:1, name:['议价机会','One counter'],
    question:['出价 $129,588.12。还剩 1 点精神力，能提交哪一笔议价？','The offer is $129,588.12. Which counter is legal?'],
    choices:[['$120,000','$167,811.95'],['$120,000','$167,811.95']],
    why:['议价不得低于出价。资本家拒绝了这次议价，参赛者也用掉了本轮唯一的精神力。','You cannot ask for less. The banker refused, but the only energy point is spent.'] },
  { at:34, after:35, correct:0, name:['成交分账','Split the proceeds'],
    question:['如果幸运箱里是 $400,000，以 $289,864.02 成交，资本家能拿多少？','If the case holds $400,000, what does the banker net on a $289,864.02 sale?'],
    choices:[['$110,135.98','$400,000'],['$110,135.98','$400,000']],
    why:['资本家需要支付成交价。箱子实际就是 $400,000，扣除后剩 $110,135.98。接下来双方交换角色。','The banker pays the sale price. The case does hold $400,000, leaving $110,135.98. The players swap roles.'] },
  { at:44, after:45, correct:0, name:['末轮逆转','Final round'],
    question:['参赛者落后 $179,728.04。哪种选择能赢下更多种箱内金额？','The contestant trails by $179,728.04. Which option wins for more possible case values?'],
    choices:[['接受 $98,000','留箱到底'],['Accept $98,000','Keep to the end']],
    why:['留箱需要箱内超过 $179,728.04，只有 4 种能赢。成交时对方要付钱，低于 $16,271.96 的 12 种金额都能赢。','Holding needs more than $179,728.04, just 4 wins. A sale also costs the banker money. All 12 amounts below $16,271.96 win.'] },
];

interface TableProps { options:Options; en:boolean; exit:()=>void; example:()=>void }
function Table({options,en,exit,example}:TableProps) {
  const {seats,mode}=options;
  const t=(zh:string,english:string)=>en?english:zh;
  const study=mode==='learn', demo=mode==='example', spectator=!seats.includes(0);
  const [tape,setTape]=useState<BoxFrame[]>(()=>spectator?recordMatch(options):[beginBox(options)]);
  const [review,setReview]=useState(false);
  const [at,seek]=useState(study?lessons[0].at:0);
  const [playing,run]=useState(!study && !demo);
  const [speed,pace]=useState(1);
  const [hidden,hide]=useState(()=>document.hidden);
  const [outerPaused,suspend]=useState(false);
  const [leave,confirmLeave]=useState(false);
  const [lesson,setLesson]=useState(0);
  const [choice,answer]=useState<number>();
  const [draft,setDraft]=useState<{price:number;inputHint:string}|null>(null);
  const [input,setInput]=useState('');
  const [problem,error]=useState('');
  const blockRef=useRef(false);
  const lang=en?1:0;
  const drill=lessons[lesson];
  const correct=choice===drill.correct;
  const playback=spectator || review;
  const position=playback?at:tape.length-1;
  const last=tape.length-1;
  const frame=tape[position];
  const s=frame.state;
  const actor=actingSeat(s);
  const human=!playback && actor!==null && seats[actor]===0;
  const done=s.phase==='result', settled=s.phase==='end';
  const stage=stageOf(s.opened);
  const active=playing && !hidden && !outerPaused && !leave && !study && !done && !human;
  const price=s.phase==='capDecide'?s.counter:s.offer;
  const dealing=s.phase==='decide'||s.phase==='capDecide';
  const manualPrice=human && (s.phase==='offer'||draft!==null);
  const o=s.offer;

  useEffect(()=>{
    const visibility=()=>hide(document.hidden);
    const session=(e:Event)=>{
      const v=(e as CustomEvent).detail;
      if(v?.gameId==='box-battle') suspend(!!v.paused);
    };
    document.addEventListener('visibilitychange',visibility);
    window.addEventListener('nc-game-session-state',session);
    return ()=>{
      document.removeEventListener('visibilitychange',visibility);
      window.removeEventListener('nc-game-session-state',session);
    };
  },[]);

  useEffect(()=>{
    blockRef.current=false;
    if (!active) return;
    const delay=settled?3200:dealing||s.phase==='offer'?1700:s.phase==='select'?850:480;
    const timer=window.setTimeout(()=>{
      if (document.hidden) return;
      if (playback) {
        seek(i=>i===position?Math.min(i+1,last):i);
      } else {
        setTape(prev=>{
          if (prev.at(-1)!==frame) return prev;
          const next=advanceBox(options,frame);
          return next===frame?prev:[...prev,next];
        });
      }
    },delay/speed);
    return ()=>window.clearTimeout(timer);
  },[active,frame,options,speed,playback,position,settled,dealing,s.phase,last]);

  function commit(move:BoxMove) {
    if (!human || blockRef.current || leave || outerPaused) return;
    const next=advanceBox(options,frame,move);
    if (next===frame) return;
    blockRef.current=true;
    setTape(prev=>prev.at(-1)===frame?[...prev,next]:prev);
    setDraft(null); setInput(''); error('');
  }

  function continueOpening() {
    blockRef.current = false;
    commit({type:s.phase==='capDecide'?'decline':'reject'});
  }
  function resolveDeal() {
    commit({type:s.phase==='capDecide'?'agree':'accept'});
  }
  function showNegotiate(baseOffer: number) {
    if (!s.energy || s.phase!=='decide' || baseOffer!==s.offer) return;
    const zh={ inputHint: `当前出价: ${fmt(baseOffer)}` };
    setDraft({price:baseOffer,inputHint:en?'Current offer '+fmt(baseOffer):zh.inputHint});
    setInput(''); error('');
  }
  function proceedToDecision(baseOffer:number) {
    if (s.phase==='decide' && baseOffer===s.offer) {
      setDraft(null); setInput(''); error('');
    }
  }
  function submitNegotiate(baseOffer: number) {
    const val=Number(input);
    if (val < baseOffer) return;
    commit({type:'negotiate',price:val});
  }
  function submitPrice() {
    if (!/^\d+(\.\d{1,2})?$/.test(input.trim()) || !validPrice(Number(input))) {
      error(t('请输入非负金额，最多两位小数。','Enter a non-negative amount with up to two decimals.')); return;
    }
    if (draft) {
      if (Number(input)<draft.price) {
        error(t('议价不能低于当前出价。','Your counter cannot be below the current offer.'));return;
      }
      submitNegotiate(draft.price);
    } else commit({type:'offer',price:Number(input)});
  }

  function go(i:number) {
    run(false);
    seek(Math.max(0,Math.min(i,last)));
  }
  function startLesson(i:number) {
    setLesson(i); answer(undefined); go(lessons[i].at);
  }
  function replay() {
    setReview(true);seek(0);run(false);
  }
  const counterChoice={ name:s.energy?t('议价','Counter'):t('议价已用','Counter spent'),action: () => showNegotiate(o) };
  const winner=s.scores[0]===s.scores[1]?null:(s.scores[0]>s.scores[1]?0:1);
  const stepName=review?t('本局回放','Replay'):demo?t('AI 对局示例','Sample match'):spectator?t('观战','Spectate'):t('对决','Play');
  const jump=tape.findIndex((f,i)=>i>at && ['decide','capDecide','end'].includes(f.state.phase));
  const showPause=playback && !study;
  const lastMove=frame.move;
  const offered=dealing && !manualPrice;
  const peek=manualPrice && input.trim()!=='' && validPrice(Number(input))?Number(input):offered?price:undefined;

  return <div className="bd-table" data-phase={s.phase} data-position={position} data-energy={s.energy}>
    <div className="bd-top">
      <button onClick={()=>study||demo||done||review?exit():confirmLeave(true)}><ArrowLeft size={14}/>{t('返回设置','Settings')}</button>
      <b>{study?t('规则演练','Practice'):stepName}</b>
      <span>{t('第 ','Round ')}{s.round} / {s.rounds}{t(' 轮','')}</span>
    </div>
    {leave && <div className="bd-bar" role="alert">
      <span>{t('退出会清除当前对局。','Leave and lose this match?')}</span>
      <button onClick={()=>confirmLeave(false)}>{t('继续本局','Stay')}</button>
      <button onClick={exit}>{t('确认退出','Leave')}</button>
    </div>}
    {study && <div className="bd-card bd-drill">
      <nav>{lessons.map((d,i)=><button key={i} aria-pressed={lesson===i} onClick={()=>startLesson(i)}>
        0{i+1} · {d.name[lang]}</button>)}</nav>
      <h3>{drill.question[lang]}</h3>
      <div className="bd-choices">{drill.choices[lang].map((label,i)=>
        <button key={i} disabled={correct} aria-pressed={choice===i} onClick={()=>{
          answer(i);
          if (i===drill.correct) go(drill.after);
        }}>{label}</button>)}</div>
      {choice!==undefined && <p role="status">{correct?<><Check size={15}/>{drill.why[lang]}</>:t('再试一下。可以对照下方的金额和比分。','Try again. Check the amounts and totals below.')}</p>}
      {correct && <button className="bd-primary" onClick={()=>lesson<2?startLesson(lesson+1):example()}>
        {lesson<2?t('下一题','Next question'):t('看完整对局','See the full match')}<ArrowRight size={15}/></button>}
    </div>}
    {showPause && <div className="bd-play">
      <div>
        <button onClick={()=>go(at-1)} disabled={at===0} aria-label={t('上一步','Previous')}><ArrowLeft size={16}/></button>
        <button className="bd-primary" onClick={()=>{
          if (done) {seek(0); run(true);} else run(p=>!p);
        }}>{done?<RotateCcw size={15}/>:playing?<Pause size={15}/>:<Play size={15}/>}
          {done?t('重播','Replay'):playing?t('暂停','Pause'):t('播放','Play')}</button>
        <button onClick={()=>go(at+1)} disabled={done} aria-label={t('下一步','Next')}><ArrowRight size={16}/></button>
        <button onClick={()=>go(jump)} disabled={jump<0}>{t('下一决策','Next decision')}</button>
        <select aria-label={t('播放速度','Speed')} value={speed} onChange={e=>pace(Number(e.target.value))}>
          {[.5,1,2,4,8].map(v=><option value={v} key={v}>{v}×</option>)}
        </select>
      </div>
      <div><input aria-label={t('对局进度','Progress')} type="range" min="0" max={last} value={at}
        onChange={e=>go(Number(e.target.value))}/><span>{at} / {last}</span></div>
    </div>}
    {!playback && !done && <div className="bd-controls">
      <button onClick={()=>pace(speed===1?4:1)}>{speed===1?t('加速开箱','Faster reveals'):t('恢复原速','Normal speed')}</button>
    </div>}
    <Scoreboard game={s} seats={seats} en={en}/>
    {done?<div className="bd-result bd-card">
      <h3>{winner===null?t('平局','Draw'):seatName(seats,winner,en)+t(' 获胜',' wins')}</h3>
      <table><thead><tr>
        <th>{t('轮次','Round')}</th><th>{t('箱内金额','Value')}</th>
        {([0,1] as const).map(i=><th key={i}>{seatName(seats,i,en)}</th>)}
      </tr></thead><tbody>
        {s.history.map(h=><tr key={h.round}>
          <td>{h.round} · {h.type==='agree'?t('议价','Counter'):h.type==='keep'?t('留箱','Kept'):t('接受','Sold')}</td>
          <td>{fmt(h.actual)}</td><td>{fmt(h.gains[0])}</td><td>{fmt(h.gains[1])}</td>
        </tr>)}
      </tbody></table>
      <div className="bd-choices"><button onClick={replay}>{t('本局回放','View replay')}</button>
        <button className="bd-primary" onClick={exit}>{t('再来一局','New match')}</button></div>
    </div>:<>
      <section className="bd-action" aria-label={t('当前行动','Current action')}>
        <header><span>{stage>=0&&!settled && <b>{STAGES[stage]} · </b>}{actor!==null&&seatName(seats,actor,en)}</span>
          <NextGoal game={s} en={en}/></header>
        <p aria-live={playback?'off':'polite'} key={position}>{frameText(frame,en)}</p>
        {settled && <RoundEnd game={s} en={en}/>}
        {manualPrice && <form onSubmit={e=>{e.preventDefault(); submitPrice();}}>
          <label htmlFor="box-duel-offer-input">{draft?draft.inputHint:t('输入出价金额','Make an offer')}</label>
          <div><input id="box-duel-offer-input" type="text" inputMode="decimal" autoComplete="off"
            value={input} aria-invalid={!!problem} placeholder="0.00" aria-label={draft?t('输入议价金额','Counter amount'):t('输入出价金额','Offer amount')}
            onChange={e=>{setInput(e.target.value); error('');}}/>
            <button type="submit" className="bd-primary">{draft?t('提交议价','Counter'):t('确认出价','Submit offer')}</button>
            {draft && <button type="button" onClick={()=>{
              const baseOffer=draft.price;
              proceedToDecision(baseOffer);
            }}>{t('取消','Cancel')}</button>}</div>
          {problem && <span role="alert">{problem}</span>}
        </form>}
        {human && offered && <div className="bd-choices">
          <button className="bd-primary" onClick={resolveDeal}>{s.phase==='capDecide'?t('接受议价','Take counter'):t('接受','Accept')}</button>
          <button onClick={continueOpening}>{s.phase==='capDecide'?t('拒绝议价','Decline counter'):t('拒绝','Reject')}</button>
          {s.phase==='decide' && <button className="bd-counter" onClick={counterChoice.action} disabled={!s.energy}>{counterChoice.name}</button>}
        </div>}
        {peek!==undefined && (!study || correct) && <details key={s.phase+s.round}>
          <summary>{t('比较成交与留箱','Compare sale and hold')}</summary>
          <PriceCheck game={s} price={peek} en={en}/>
        </details>}
        {study && lesson===2 && correct && <PriceCheck game={tape[drill.at].state} price={tape[drill.at].state.offer} en={en}/>}
      </section>
      <div className="bd-grid grid sm:grid-cols-[repeat(13,minmax(0,1fr))]">
        {s.cases.map(c=>{
          const allowed=human && !leave && !c.opened && !c.isPlayer && (s.phase==='select'||s.phase==='opening');
          const shown=c.opened || settled;
          const recent=lastMove?.type==='open' && lastMove.id===c.id;
          const label=(en?'Case ':'箱子 ')+c.id;
          const aria=shown?label+' · '+fmt(c.amount):c.isPlayer?label+t('，幸运箱',' reserved'):
            (s.phase==='select'?t('选择','Reserve '):t('打开','Open '))+label;
          return <button className={'box-duel-case'+(c.isPlayer?' is-player':'')+(c.opened?' is-opened':'')+(recent?' latest':'')}
            disabled={!allowed} key={c.id} aria-label={aria} title={aria} onClick={()=>commit({type:s.phase==='select'?'select':'open',id:c.id})}>
            {shown?<><small>#{c.id}</small><b>{compact(c.amount)}</b></>:
              <>{c.isPlayer?<Star size={15}/>:<BriefcaseBusiness size={15}/>}<b>{c.id}</b></>}
          </button>;
        })}
      </div>
      <Pool game={s} en={en}/>
    </>}
    <details className="bd-log">
      <summary>{t('对局记录','Match log')} · {position}</summary>
      <ol>{tape.slice(0,position+1).map((f,i)=>
        <li key={i}>{playback?<button onClick={()=>go(i)}>{frameText(f,en)}</button>:frameText(f,en)}</li>)}</ol>
    </details>
    <Rules en={en}/>
  </div>;
}
