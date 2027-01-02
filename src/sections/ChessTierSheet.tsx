import { useState, type CSSProperties } from 'react';
import { valueCatalog as pieces } from '@/game/chess/catalog';
import { exchangeValue } from '@/game/chess/evaluation';
import { CRITICAL_PIECES, POISON_IMMUNE, type PieceType } from '@/game/chess/types';
import { materialTier, palette, poisonColor, poisonColors, tierName, VALUE_LADDER, type TierColor } from '@/game/chess/tier';
import { isPoisonedRemoved, ELEPHANT_PROMOTIONS, PAWN_PROMOTIONS } from '@/game/chess/rules';
import { chessPieces } from '@/data/chess';
import { chessPiecesEn } from '@/data/chess.en';
import { doseEffect } from './chessRulesModel';
import { ChessPieceIcon } from './ChessPieceIcon';
import './chessTierSheet.css';

const phases = [64,26,4];
const threshold = (type: PieceType) => poisonColors.findIndex((_,i)=>isPoisonedRemoved({type},i+1))+1;
const families = Object.keys(palette) as TierColor[];
const style = (family:TierColor) => ({'--tint':palette[family].bright}) as CSSProperties;
export function PoisonBadge({level,en=false}:{level:number;en?:boolean}) {
  const {bg,fg} = poisonColor(level);
  const title = en?'Poison level '+level:'中毒 '+level+' 层';
  return <span className="chess-dose" data-dose={level} title={title} aria-label={title} style={{background:bg,color:fg}}>{level}</span>;
}

export function ChessColorKey({en=false}:{en?:boolean}) {
  return <div className="cv-key">
    <div>{families.map(f=><span key={f} style={style(f)}><i/>{en?palette[f].en:f}</span>)}</div>
    <div>{en?'Poison':'毒层'}{poisonColors.map((_,i)=><PoisonBadge key={i} level={i+1} en={en}/>)}</div>
  </div>;
}

export function ChessTierSheet({en=false}:{en?:boolean}) {
  const [count,setCount] = useState(26);
  const [dose,setDose] = useState(-1);
  const [focus,setFocus] = useState<PieceType|''>('');
  const [side,setSide] = useState<'white'|'black'>('white');
  const t = (zh:string,english:string)=>en?english:zh;
  const phaseName = (i:number) => t(['开局','中盘','残局'][i],['Opening','Middle','Ending'][i]);
  const limit = focus ? Math.max(0,threshold(focus)-1) : poisonColors.length;
  const info = (en?chessPiecesEn:chessPieces).find(p=>p.letter===focus);
  const promotions = focus==='E' ? ELEPHANT_PROMOTIONS : focus==='P' ? PAWN_PROMOTIONS : null;
  const rows = pieces.filter(p=>!focus || p.type===focus).flatMap(p=>{
    const critical = CRITICAL_PIECES.includes(p.type);
    const immune = POISON_IMMUNE.includes(p.type);
    const levels = dose<0 ? Array.from({length:threshold(p.type)||1},(_,i)=>i) : [immune?0:dose];
    return levels.map(level=>{
      const gone = isPoisonedRemoved({type:p.type},level);
      const value = exchangeValue(p.type,level,count);
      return {...p,critical,immune,gone,value,level,rank:materialTier(p.type,exchangeValue(p.type,level,26))};
    });
  }).sort((a,b)=>Number(b.critical)-Number(a.critical) ||
    (a.critical ? a.level-b.level : b.value-a.value || a.level-b.level));
  const lost = pieces.filter(p=>!focus || focus===p.type)
    .map(p=>({...p,level:threshold(p.type)}))
    .filter(p=>p.level && (focus || dose<0 || dose>=p.level));
  function filter(type:PieceType|'') {
    setFocus(type);
    setDose(-1);
  }
  return <section className="cv-sheet" data-focus={focus} data-population={count} data-poison={dose} aria-label={t('棋子价值表','Piece values')}>
    <header>
      <div>
        <div className="cv-overline">NYAUMÆ{'\u3000/\u3000'}{t('复合象棋','COMPOUND CHESS')}</div>
        <h3>{t('棋子价值表','Piece values')}</h3>
        <p>{t('健康兵 = 100。开局到残局只调价值，等级色按当前毒层的中盘价值固定。角标数字表示毒层。','Healthy pawn = 100. Phase changes the number. Color uses the midgame value at the current poison level. Badges show doses.')}</p>
      </div>
      <div className="cv-settings">
        <div role="group" aria-label={t('棋局阶段','Phase')}>{phases.map((n,i)=><button type="button" key={n}
          aria-pressed={count===n} onClick={()=>setCount(n)}>
          {phaseName(i)} · {n}
        </button>)}</div>
        <div role="group" aria-label={t('阵营预览','Side')}>
          <button type="button" aria-pressed={side==='white'} onClick={()=>setSide('white')}>{t('白方','White')}</button>
          <button type="button" aria-pressed={side==='black'} onClick={()=>setSide('black')}>{t('黑方','Black')}</button>
        </div>
      </div>
    </header>
    <div className="cv-dose-controls">
      <select aria-label={t('筛选棋子','Filter pieces')} value={focus} onChange={e=>filter(e.target.value as PieceType|'')}>
        <option value="">{t('全部棋子','All pieces')}</option>
        {pieces.map(p=><option key={p.type} value={p.type}>{en?p.english:p.name} · {p.type}</option>)}
      </select>
      {limit>0 && <div role="group" aria-label={t('选择中毒层数','Select poison level')}>
        <button type="button" aria-pressed={dose===-1} onClick={()=>setDose(-1)}>{t('所有状态','All states')}</button>
        <button type="button" aria-pressed={!dose} onClick={()=>setDose(0)}>{t('无毒','Healthy')}</button>
        {poisonColors.slice(0,limit).map(({name},i)=><button key={i} type="button" onClick={()=>setDose(i+1)} aria-pressed={dose===i+1}
          aria-label={en?'Poison level '+(i+1):'中毒 '+(i+1)+' 层'} title={en?'Level '+(i+1):(i+1)+' 层 · '+name}>
          <PoisonBadge level={i+1} en={en}/>
        </button>)}
      </div>}
      {focus || dose>=0 ? <button className="cv-reset" type="button" onClick={()=>filter('')}>{t('看全部','Show all')} ×</button> :
        <span>{t('点一枚棋子，单独看它的变化','Pick a piece to compare its states')}</span>}
    </div>
    {info && <div className="cv-info">
      <strong>{info.name} · {info.letter}</strong>
      <span>{info.move}{info.move!==info.eat && info.eat!=='—' && ' · '+info.eat}</span>
      {promotions && <span>{t('到底线可选 ','Promotion choices · ')}{promotions.length}{t(' 种','')}</span>}
      {promotions && <span>{t('白方第 10 行、黑方第 3 行，象和兵都能前进两格，象还能横移两格。白方第 9 行、黑方第 4 行，只有兵能前进两格。途中和落点都要畅通。','From rank 10 for White or 3 for Black, both pieces can move two squares forward. The Elephant can also move two sideways. From rank 9 for White or 4 for Black, only the Pawn can move two forward. Both squares must be clear.')}</span>}
      {focus==='G' && <span>{t('1–3 层保留猫能力，4–6 层只能像王走，第 7 层立即判负。','Levels 1–3 retain Cat abilities. Levels 4–6 allow King moves only. Level 7 loses immediately.')}</span>}
      {(focus==='M'||focus==='RB'||focus==='G') && <span>{t('吃掉带 1–6 层毒的老鼠或兔子会继承其毒层。到第 7 层，鼠兔不再传毒。','Capturing a Mouse or Rabbit with 1–6 poison levels transfers those levels to the captor. At level 7 they stop passing on poison.')}</span>}
    </div>}
    <div className="cv-rows" aria-live="polite">
      {families.map(family=>{
        const list=rows.filter(r=>!r.gone && r.rank.color===family);
        if (!list.length) return null;
        return <div className="cv-family" key={family} style={style(family)} data-family={family}>
          <div className="cv-band">
            <strong>{en?palette[family].en:family}</strong>
            <small>{family==='钻'?t('关键子','Critical'):count!==26?t('中盘分档','Midgame band'):family==='辉金'?'≥ 1000':(
              VALUE_LADDER.filter(r=>r.color===family).at(-1)?.min+' – '+
              (VALUE_LADDER[VALUE_LADDER.findIndex(r=>r.color===family)-1].min-1)
            )}</small>
          </div>
          <div className="cv-pieces">
            {list.map(p=>{
              const label=(en?p.english:p.name)+(p.level ? (en?' · Poison ':' · 中毒 ')+p.level+t(' 层','') :
                p.immune?t(' · 免疫',' · Immune'):t(' · 无毒',' · Healthy'));
              const detail=tierName(p.rank,en)+(p.critical?'':' · '+p.value);
              const effect = p.level ? doseEffect(p.type,p.level,en) : p.immune?t('永久免疫','Immune to poison'):t('无毒，能力完整','Healthy, full abilities');
              return <button type="button" key={p.type+'-'+p.level} className="cv-piece"
                data-piece={p.type} data-level={p.level} data-value={p.critical?undefined:p.value}
                onClick={()=>focus ? (limit>0 ? setDose(dose<0?p.level:-1) : filter('')) : filter(p.type)}
                aria-label={label+' · '+detail+(focus?' · '+effect:'')} title={label+' · '+detail+' · '+t('每方开局 ','Starting count ')+p.count+(p.star?t(' · 受英语禁区影响',' · Subject to English zones'):'')}>
                <span className="cv-emblem"><ChessPieceIcon type={p.type} size={38} side={side} value={exchangeValue(p.type,p.level,26)}/>
                  {p.level>0 && <PoisonBadge level={p.level} en={en}/>}</span>
                <span className="cv-id"><span>{en?p.english:p.name}{p.star && <sup>*</sup>}</span>
                  <span>{!p.critical && <strong>{p.value}</strong>}
                    <small>{p.critical ? p.type : p.rank.roman}{dose>0 && p.immune && t('免',' ✦')}</small></span></span>
                {focus && <>
                  <span className="cv-effect">{effect}</span>
                  {!p.critical && <span className="cv-by-phase">{phases.map((n,i)=>
                    <span key={n} data-active={n===count}>{phaseName(i)}<b>{exchangeValue(p.type,p.level,n)}</b></span>
                  )}</span>}
                </>}
              </button>;
            })}
          </div>
        </div>;
      })}
    </div>
    {lost.length>0 && <div className="cv-removed"><b>{focus==='G'?t('立即判负','Immediate loss'):t('移除阈值','Removed at')}</b>
      <div>{Array.from(new Set(lost.map(p=>p.level))).sort((a,b)=>a-b).map(n=>
        <span key={n}><PoisonBadge level={n} en={en}/>{lost.filter(p=>p.level===n).map(p=>(en?p.english:p.name)+(p.type==='G' && !focus?t('（判负）',' (loss)'):'')).join(en?', ':'、')}</span>)}</div></div>}
    <footer>
      {focus ? <>
        {promotions && <span>{t('可升变为','Promote to ')}{promotions.map(code=>{
          const piece=pieces.find(p=>p.type===code)!;
          return en?piece.english:piece.name;
        }).join(en?', ':'、')}</span>}
        {focus==='E' && <span>{t('象能横移绕开封锁。健康象暂取 125，健康兵为 100。','An elephant can sidestep a blockade. Its provisional value is 125, compared with 100 for a pawn.')}</span>}
        {focus==='G' && <span>{t('猫娘是关键子，始终显示钻色。己方鸵鸟消失时，她会变回王。','The Catgirl is critical and keeps her Diamond color. She reverts to a King when the last friendly Ostrich disappears.')}</span>}
        {focus!=='G' && focus!=='E' && info?.notes && <span>{info.notes}</span>}
        {pieces.find(p=>p.type===focus)?.star && <span>{t('* 进入敌方英语的十字禁区会被移除。','* Removed when entering an enemy English exclusion zone.')}</span>}
      </> : <>
      <span>{t('钻为关键子，不参与换子估值。星号 * 表示进入敌方英语十字禁区会被消灭。永久免疫棋子只列一次。猫娘达到 7 层，己方立即判负。','Critical pieces have no exchange value. * marks pieces removed in enemy English zones. Immune pieces appear once. A seventh dose on a Catgirl loses the game.')}</span>
      <span>{t('价值随在场子数和毒层变化。猫能捉老鼠，缅因猫能捉兔子并使老鼠恐惧，实战需看位置和对方阵容。','Values depend on population and poison. Cats catch mice. Maine Coons catch rabbits and frighten mice. Consider position and opposing pieces.')}</span>
      <span>{t('象的参考价值沿用 125，横移能绕开封锁。鼠兔价值是估计值，差距仍有不确定性。','The elephant keeps its provisional value of 125 for its ability to sidestep. The estimated gap between mice and rabbits remains uncertain.')}</span>
      </>}
    </footer>
  </section>;
}
