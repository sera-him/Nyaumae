import { BriefcaseBusiness, LockKeyhole, Sparkles } from 'lucide-react';
import { AMOUNTS, OFFER_NODES, STAGES, contestant, publicView, remainingAmounts, stageOf,
  type BoxMatch } from '@/game/boxDuel/engine';
import { boxForecast } from '@/game/boxDuel/forecast';
import type { Seats } from '@/game/boxDuel/record';

import { fmt, seatName } from '@/game/boxDuel/format';

export function Scoreboard({game:s,seats,en}:{game:BoxMatch;seats:Seats;en:boolean}) {
  const con=contestant(s);
  return <div className="bd-scores">
    {([0,1] as const).map(i=><div key={i} className={i===con?'is-con':''}>
      <div><strong>{seatName(seats,i,en)}</strong>{seats[i]!==0 && <small>Lv.{seats[i]}</small>}</div>
      <span>{i===con?(en?'Contestant':'参赛者'):(en?'Banker':'资本家')}</span>
      <b>{fmt(s.scores[i])}</b>
    </div>)}
  </div>;
}

export function NextGoal({game:s,en}:{game:BoxMatch;en:boolean}) {
  const count=s.opened;
  const target=OFFER_NODES.find(n=>n>count) ?? 25;
  const stage=stageOf(target);
  return <span>{s.phase==='select'?(en?'Reserve your case':'请选择幸运箱'):
    s.phase==='opening'?(en?'Open '+(target-count)+' more':'再开 '+(target-count)+' 箱')+
    (stage<0?(en?' to reveal':'后揭晓'):(en?' to stage ':'进入阶段 ')+STAGES[stage]):
    s.phase==='offer'?(en?'Set the offer':'请资本家出价'):
    s.phase==='decide'?(en?'Sell or keep opening?':'接受、拒绝还是议价？'):
    s.phase==='capDecide'?(en?'Take the counteroffer?':'接受议价吗？'):
    (en?'Round settled':'本轮结算')}</span>;
}

export function Pool({game:s,en}:{game:BoxMatch;en:boolean}) {
  const pool=remainingAmounts(s);
  const mean=pool.reduce((a,b)=>a+b,0)/pool.length;
  const settled=s.phase==='end';
  const actual=settled?s.history.at(-1)?.actual:undefined;
  return <section className="bd-pool">
    <header><span><BriefcaseBusiness size={16}/>{en?'In play':'候选金额'} · {pool.length}</span>
      <b>{en?'Mean ':'均值 '}{fmt(mean)}</b></header>
    <div>{AMOUNTS.map(v=><span key={v} className={v===actual?'is-actual':pool.includes(v)?'':'out'}>{fmt(v)}</span>)}</div>
    <footer>
      <span>{en?'Opened ':'已开 '}{s.opened} / 25</span>
      <span><Sparkles size={14}/>{en?'Energy ':'精神力 '}{s.energy} / 1</span>
    </footer>
  </section>;
}

export function PriceCheck({game:s,price,en}:{game:BoxMatch;price:number;en:boolean}) {
  const v=publicView(s);
  const hold=boxForecast(v.amounts,v);
  const sell=boxForecast(v.amounts,v,price);
  const last=v.remainingRounds===0;
  const text=(zh:string,english:string)=>en?english:zh;
  return <div className="bd-check">
    <h4>{text('参赛者视角','Contestant view')} · {text('当前分差 ','Current lead ')}{fmt(v.lead)}</h4>
    {([hold,sell]).map((q,i)=>
      <div className="bd-compare" key={i}>
        <span>{i?text('成交 ','Sell at ')+fmt(price):text('一直留箱','Keep to reveal')}</span>
        <strong>{last? q.wins+'/'+q.outcomes+text(' 胜',' wins')+
          (q.draws?' · '+q.draws+text(' 平',' drawn'):''):(100*q.score).toFixed(1)+'%'}</strong>
        <div><i style={{width:100*q.score+'%'}} /></div>
      </div>)}
    <p>{last?text('每个剩余金额等可能。条形按胜 1 分、平 ½ 分计算。','Each amount is equally likely. Bars award 1 for a win and ½ for a draw.'):
      text('假定后续轮次全都留箱，按胜 1 分、平 ½ 分计算。','Assumes all future cases are kept. Wins score 1, draws ½.')+
      (v.remainingRounds>3?text('后续箱序抽样估计。',' Sampled future cases.'):'')}</p>
  </div>;
}

export function RoundEnd({game:s,en}:{game:BoxMatch;en:boolean}) {
  const h=s.history.at(-1)!;
  return <div className="bd-settled">
    <LockKeyhole size={20}/>
    <div><small>#{h.lucky} · {en?'Lucky case':'幸运箱揭晓'}</small>
      <strong>{fmt(h.actual)}</strong></div>
    <div><small>{en?'Contestant':'参赛者'}</small><strong>{fmt(h.gains[h.con])}</strong></div>
    <div><small>{en?'Banker':'资本家'}</small><strong>{fmt(h.gains[h.con?0:1])}</strong></div>
  </div>;
}
