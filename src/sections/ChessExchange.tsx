import { useState } from 'react';
import { chessPieces } from '@/data/chess';
import { exchangeValue } from '@/game/chess/evaluation';
import { CRITICAL_PIECES, POISON_IMMUNE, type PieceType } from '@/game/chess/types';
import { isPoisonedRemoved } from '@/game/chess/rules';
import { L } from '@/lib/translations/manual';
import { ChessPieceIcon } from './ChessPieceIcon';
import { PoisonBadge } from './ChessTierSheet';
import { materialTier, palette, tierName } from '@/game/chess/tier';
import './chessExchange.css';

const pieces = chessPieces.filter(piece => !CRITICAL_PIECES.includes(piece.letter as PieceType));
const pieceName = (type: PieceType) => L(pieces.find(piece => piece.letter === type)?.name ?? type);
const cap = (type: PieceType) => {
  if (POISON_IMMUNE.includes(type)) return 0;
  for (let n = 1; n <= 8; n++) if (isPoisonedRemoved({ type }, n)) return n;
  return 8;
};

export function ChessExchange({ en }: { en: boolean }) {
  const [population, setPopulation] = useState(26);
  const [pair, setPair] = useState<{ type: PieceType; dose: number }[]>([
    { type: 'M', dose: 0 }, { type: 'RB', dose: 0 },
  ]);
  const scores = pair.map(p => exchangeValue(p.type, p.dose, population));
  const delta = Math.abs(scores[0] - scores[1]);
  const top = scores[0] > scores[1] ? 0 : 1;
  const richer = pair[0].type === pair[1].type
    ? (en ? ['The first piece', 'The second piece'] : ['上方棋子', '下方棋子'])[top] : pieceName(pair[top].type);
  const update = (i: number, type: PieceType, dose: number) =>
    setPair(old => old.map((p, j) => i === j ? { type, dose } : p));

  return <section className="chess-exchange" aria-label={en ? 'Compare exchanges' : '换子参考'}>
    <div className="chess-exchange-intro">
      <h3>{en ? 'Compare exchanges' : '换子参考'}</h3>
      <p>{en ? 'One healthy pawn is worth 100. Compare pieces as the board clears or poison builds up.'
        : '一枚健康的兵价值为 100。换一枚棋子、加一层毒，或试试棋盘逐渐变空时，交换价值会怎样变化。'}</p>
      <label>
        <span>{en ? 'Pieces on board' : '场上棋子'} <b>{population}</b></span>
        <input type="range" min={4} max={64} value={population}
          aria-label={en ? 'Pieces on board' : '场上棋子数'} onChange={e => setPopulation(+e.currentTarget.value)} />
      </label>
      <div className="chess-phase-choices">
        {[[4, en ? 'Endgame' : '残局'], [26, en ? 'Midgame' : '中盘'], [64, en ? 'Opening' : '开局']].map(([n, text]) =>
          <button key={n} type="button" onClick={() => setPopulation(Number(n))} aria-pressed={population === n}>
            {text} · {n}
          </button>)}
      </div>
    </div>
    <div className="chess-comparison">
      {pair.map(({ type, dose }, i) => {
        const limit = cap(type);
        const side = i ? 'black' : 'white';
        const label = (en ? 'Piece ' : '棋子 ') + (i + 1);
        return <div className="chess-compare-line" key={i} data-side={side}>
          <span className="chess-exchange-token" title={scores[i] ? tierName(materialTier(type,exchangeValue(type,dose)),en) : (en?'Removed':'已移除')}>
            {scores[i] ? <ChessPieceIcon type={type} side={side} size={40} value={exchangeValue(type,dose)}/> :
              <span aria-label={en?'Removed':'已移除'}>×</span>}
            {dose>0 && <PoisonBadge level={dose} en={en}/>}
          </span>
          <select aria-label={label} value={type} onChange={e => update(i, e.currentTarget.value as PieceType, 0)}>
            {pieces.map(p => <option key={p.letter} value={p.letter}>{L(p.name)} · {p.letter}</option>)}
          </select>
          <select disabled={!limit} aria-label={label + (en ? ' poison' : ' 毒层')}
            value={dose} onChange={e => update(i, type, +e.currentTarget.value)}>
            {Array.from({ length: limit + 1 }, (_, n) => <option key={n} value={n}>
              {!limit ? (en ? 'Immune' : '免疫') : n === 0 ? (en ? 'Healthy' : '无毒')
                : (en ? 'Poison ' + n : n + ' 层毒') + (n === limit ? (en ? ' · out' : ' · 移除') : '')}
            </option>)}
          </select>
          <b style={{color:palette[materialTier(type,exchangeValue(type,dose)).color].bright}}>{scores[i]}</b>
          <div className="chess-exchange-track" aria-hidden="true"><div style={{
            width: (scores[i] / Math.max(100, ...scores)) * 100 + '%',
          }} /></div>
        </div>;
      })}
      <p className="chess-exchange-result" role="status">
        {delta === 0 ? (en ? 'Equal estimated value' : '两枚棋子的参考值相同')
          : en ? richer + ' is ahead by ' + delta + ' in value' : richer + '的价值高 ' + delta}
      </p>
    </div>
    <p className="chess-exchange-note">{en
      ? 'These AI estimates come from self-play. Critical pieces are excluded. Position, threats and special abilities can change the best trade.'
      : '这是用 AI 自对弈校准的交换估值。关键子不参与比较。实战还要考虑落点、反吃、升变和技能配合。'}</p>
  </section>;
}

