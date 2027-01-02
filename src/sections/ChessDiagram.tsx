import { useContext, useId, type CSSProperties } from 'react';
import { ChessDisplay } from './chessDisplay';
import { materialTier, palette, poisonColor, tierName } from '@/game/chess/tier';
import { exchangeValue } from '@/game/chess/evaluation';
import { ChessPieceIcon } from './ChessPieceIcon';
import { shortNames } from '@/game/chess/glyphs';
import { chessPieces } from '@/data/chess';
import { coordName, getPiece, parseCoord, pieceKey, posEq } from '@/game/chess/board';
import { BOARD_SIZE, POISON_IMMUNE, type CellContent, type Move } from '@/game/chess/types';
import type { Frame, Scene } from '@/game/chess/theater';

const size = 40;
const span = size * BOARD_SIZE;
const indices = Array.from({ length: BOARD_SIZE }, (_, i) => i);
const center = (n: number) => n * size + size / 2;

function Token({ cell, en, dose=0 }: { cell: CellContent; en: boolean; dose?: number }) {
  const mode = useContext(ChessDisplay);
  if (!cell) return null;
  const value = typeof cell==='string'?0:exchangeValue(cell.type,dose);
  if (mode === 'icons' && typeof cell !== 'string') {
    return <ChessPieceIcon type={cell.type} side={cell.owner} size={38} center value={value}/>;
  }
  const item = typeof cell === 'string';
  const light = !item && cell.owner === 'white';
  const paint = palette[item?'白':materialTier(cell.type,value).color];
  const color = item ? cell === 'poison' ? '#f2abf8' : '#f9d584' : light ? paint.rim : paint.bright;
  const fill = item ? '#4b3343' : light ? paint.face : '#14192c';
  const text = item ? color : light ? paint.ink : paint.bright;
  const symbol = item ? cell === 'poison' ? (en ? 'D' : '毒') : (en ? 'CM' : '酪')
    : mode === 'letters' ? (light ? cell.type : cell.type.toLowerCase()) : (shortNames[cell.type] ?? cell.type);
  return <g pointerEvents="none">
    <circle r={17.1} cy={2.1} fill="#080f1b" opacity=".7" />
    <circle r={17} fill={fill} stroke={color} strokeWidth="1.5" strokeDasharray={item ? '4 2' : undefined} />
    <circle r={14.4} fill="none" stroke={text} opacity=".32" strokeWidth=".9" />
    <text y="1" fill={text} fontSize={symbol.length > 1 ? 16 : 20} fontWeight="800"
      dominantBaseline="central" textAnchor="middle">{symbol}</text>
  </g>;
}

function Arrow({ from, to, color, id, dashed }: Move & { color: string; id: string; dashed?: boolean }) {
  const angle = Math.atan2(to.row - from.row, to.col - from.col);
  if (posEq(from, to)) return null;
  return <line x1={center(from.col) + 18 * Math.cos(angle)} y1={center(from.row) + 18 * Math.sin(angle)}
    x2={center(to.col) - 18 * Math.cos(angle)} y2={center(to.row) - 18 * Math.sin(angle)}
    stroke={color} opacity=".93" strokeWidth="3.8" strokeDasharray={dashed ? '7 6' : undefined}
    markerEnd={'url(#' + id + ')'} strokeLinecap="round" />;
}

interface Props {
  frame: Frame;
  previous?: Frame;
  preview?: Move;
  guide?: Scene['finish'];
  en: boolean;
  animate: boolean;
  duration: number;
}

export function ChessDiagram({ frame, previous, preview, guide, en, animate, duration }: Props) {
  const id = useId().replace(/:/g, '');
  const { board, poison } = frame.state;
  const action = preview ?? frame.move;
  const path = action?.witchSkillTarget ? { ...action, to: action.witchSkillTarget } : action;
  const extra = frame.move?.throwAfterJump;
  const [first, end] = (guide?.zone ?? []).map(s => parseCoord(s)!);
  const last = end ?? first;
  const ray = guide?.ray?.map(s => parseCoord(s)!);
  const pieces = [];
  const ghosts = [];
  const description: string[] = [];
  for (const row of indices) {
    for (const col of indices) {
      const pos = { row, col };
      const cell = board[row][col];
      const before = previous?.state.board[row][col];
      const name = coordName(pos);
      const motion = extra && (posEq(pos, extra.to) || posEq(pos, extra.from)) ? extra : frame.move;
      const moving = motion && posEq(pos, motion.to) && !posEq(pos, motion.from);
      const origin = motion && posEq(pos, motion.from);
      const transform = 'translate(' + center(col) + ' ' + center(row) + ')';
      if (before && !origin && animate && (moving || !cell)) {
        ghosts.push(<g key={name} transform={transform}>
          <g className="chess-depart"><Token cell={before} dose={typeof before==='string'?0:previous?.state.poison[pieceKey(before,pos)]} en={en} /></g>
        </g>);
      }
      if (!cell) continue;
      const piece = getPiece(board, pos);
      const dose = piece && !POISON_IMMUNE.includes(piece.type) ? poison[pieceKey(piece,pos)] ?? 0 : 0;
      const tint = poisonColor(dose);
      const label = typeof cell === 'string' ? cell === 'poison' ? (en ? 'Poison' : '毒') : (en ? 'Cheese' : '奶酪')
        : (cell.owner === 'white' ? (en ? 'White ' : '白') : (en ? 'Black ' : '黑')) +
          (en ? cell.type : chessPieces.find(p => p.letter === cell.type)?.name ?? cell.type);
      const detail=piece?' · '+tierName(materialTier(piece.type,exchangeValue(piece.type,dose)),en)
        +(dose?(en?' · Poison ':' · 中毒 ')+dose:''):'';
      description.push(name + ' ' + label + detail);
      const slide = moving && animate && motion;
      const old = slide && previous && getPiece(previous.state.board, slide.from);
      const changes = !frame.move?.isStarshipDeploy && old && piece && old.type !== piece.type;
      const token = <g key={name} transform={transform}>
        <title>{name + ' · ' + label + detail}</title>
        <g className={slide ? 'chess-glide' : undefined} style={slide ? {
          '--slide-x': (slide.from.col - col) * size + 'px',
          '--slide-y': (slide.from.row - row) * size + 'px',
        } as CSSProperties : undefined}>
          {changes && <g className="chess-depart"><Token cell={old} dose={slide?previous?.state.poison[pieceKey(old,slide.from)]:0} en={en} /></g>}
          <g className={changes ? 'chess-arrive' : undefined}><Token cell={cell} dose={dose} en={en} /></g>
          {!!dose && <g transform="translate(13 -13)" data-dose={dose}>
            <rect x={-8} y={-8} rx={4} width={16} height={16} fill={tint.bg} stroke="#0a1125" strokeWidth={1.2}/>
            <text y={4} fontSize={12} textAnchor="middle" fontWeight={800} fill={tint.fg}>{dose}</text>
          </g>}
        </g>
      </g>;
      if (moving) pieces.push(token);
      else pieces.unshift(token);
    }
  }
  return (
    <svg viewBox="-28 -27 520 519" role="img" className="chess-diagram" style={{ '--move-time': duration + 'ms' } as CSSProperties}
      aria-label={(en ? 'Board. ' : '棋局。') + description.join(' · ')}>
      <defs>
        <pattern id={id + 'Squares'} width={80} height={80} patternUnits="userSpaceOnUse">
          <rect width={80} height={80} fill="#25394b" />
          <path d="M0 0h40v40H0z M40 40h40v40H40z" fill="#1b2b3e" />
          <path d="M0 40H80M40 0V80M0 0H80V80" fill="none" stroke="#7097ab" strokeOpacity=".12" />
        </pattern>
        {['#72eddb', '#ff9c88'].map((fill, i) => (
          <marker key={fill} id={id + i} orient="auto" markerUnits="userSpaceOnUse" markerWidth={13} markerHeight={14} refX={11} refY={7}>
            <path d="M0 0 13 7 0 14 3 7Z" fill={fill} />
          </marker>
        ))}
      </defs>
      <rect width={span} height={span} rx={7} fill={'url(#' + id + 'Squares)'} stroke="#59758a" strokeWidth={1.5} />
      <g fill="#a5becd" fontSize={14} fontFamily="monospace" textAnchor="middle">
        {indices.map(i => <g key={i}>
          <text x={center(i)} y={-9}>{String.fromCharCode(65 + i)}</text>
          <text x={-15} y={center(i) + 5}>{i + 1}</text>
        </g>)}
      </g>
      {first && <rect x={first.col * size + 2} y={first.row * size + 2}
        width={(last.col - first.col + 1) * size - 4} height={(last.row - first.row + 1) * size - 4}
        fill="#f6cb71" fillOpacity=".14" stroke="#f6cb71" strokeWidth={2} strokeDasharray="6 3" rx={5} />}
      {ray && <Arrow from={ray[0]} to={ray[1]} color="#ff9c88" id={id + 1} dashed />}
      {path && <>
        <rect x={path.from.col * size + 1} y={path.from.row * size + 1} width={38} height={38}
          fill="#72eddb" fillOpacity=".16" rx={5} stroke="#81ebd9" strokeOpacity=".58" strokeWidth={2} />
        <rect x={path.to.col * size + 1} y={path.to.row * size + 1} width={38} height={38}
          fill="#72eddb" fillOpacity=".2" rx={5} stroke="#7affdf" strokeWidth={2.5} />
        <Arrow {...path} color="#72eddb" id={id + 0} dashed={!!preview} />
      </>}
      {extra && <Arrow {...extra} color="#72eddb" id={id + 0} dashed />}
      <g key={frame.state.moveCount + '-' + frame.state.history.length}>{ghosts}{pieces}</g>
    </svg>
  );
}
