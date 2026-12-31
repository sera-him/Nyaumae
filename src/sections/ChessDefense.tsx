import { useMemo, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { ArrowRight, Check, ChevronLeft, ChevronRight, Eye, Lightbulb, RotateCcw, Shield, Swords } from 'lucide-react';
import { getLocale } from '@/lib/i18n';
import { chessPieces } from '@/data/chess';
import { coordName, getPiece, parseCoord } from '@/game/chess/board';
import { criticalThreat, defenseContinuation, defenseOptions, defenseStart, tryDefense, type Defense } from '@/game/chess/defense';
import { isCheck } from '@/game/chess/engine';
import { entryToNotation } from '@/game/chess/record';
import type { Move, PieceType } from '@/game/chess/types';
import { defenseDeck as rows } from '@/game/chess/defenseDeck';
import { ChessDiagram } from './ChessDiagram';
import './chessDefense.css';

const key = (r: Defense) => r.id + '-' + r.side;
const storage = 'nyaumae.chess.defense.v1';
const name = (type: PieceType, en: boolean) => en ? type : chessPieces.find(p => p.letter === type)?.name ?? type;
const indexLabel = (i: number) => String(i + 1).padStart(2, '0');

function progress() {
  try {
    const data = JSON.parse(localStorage.getItem(storage) ?? '[]');
    return Array.isArray(data) ? rows.map(key).filter(id => data.includes(id)) : [];
  } catch { return []; }
}

export function ChessDefense({ onPlay }: { onPlay: () => void }) {
  const en = getLocale() === 'en';
  const [won, setWon] = useState(progress);
  const [index, select] = useState(0);
  const row = rows[index];
  const moveBy = (n: number) => select((index + n + rows.length) % rows.length);
  function solved() {
    if (won.includes(key(row))) return;
    const updated = [...won, key(row)];
    setWon(updated);
    try { localStorage.setItem(storage, JSON.stringify(updated)); } catch { /* The current session still works. */ }
  }
  return <div className="chess-problems chess-defense">
    <nav aria-label={en ? 'Defense drills' : '防守练习'} className="chess-puzzle-nav">
      <button type="button" onClick={() => moveBy(-1)} aria-label={en ? 'Previous position' : '上一局'}><ChevronLeft size={17}/></button>
      <select aria-label={en ? 'Select a position' : '选择防守局面'} value={index} onChange={e => select(Number(e.target.value))}>
        {rows.map((r,i) => <option key={key(r)} value={i}>
          {won.includes(key(r)) ? '✓ ' : ''}{indexLabel(i)} · {r.side === 'white' ? (en ? 'White' : '白方') : (en ? 'Black' : '黑方')}
        </option>)}
      </select>
      <button type="button" onClick={() => moveBy(1)} aria-label={en ? 'Next position' : '下一局'}><ChevronRight size={17}/></button>
      <strong>{en ? 'Defended ' : '已守住 '}{won.length} / {rows.length}</strong>
    </nav>
    <Position key={key(row)} row={row} index={index} en={en} solved={solved} onNext={() => moveBy(1)} onPlay={onPlay}/>
  </div>;
}

type Source = 'you' | 'match' | 'sample';
interface Props {
  row: Defense & { hint: Move };
  index: number;
  en: boolean;
  solved: () => void;
  onNext: () => void;
  onPlay: () => void;
}

function Position({ row, index, en, solved, onNext, onPlay }: Props) {
  const t = (zh: string, english: string) => en ? english : zh;
  const side = row.side === 'white' ? t('白方', 'White') : t('黑方','Black');
  const reduced = useReducedMotion();
  const initial = useMemo(() => defenseStart(row), [row]);
  const moves = useMemo(() => defenseOptions(initial), [initial]);
  const origins = [...new Set(moves.map(m => coordName(m.from)))];
  const [from, pick] = useState('');
  const [to, target] = useState('');
  const [step, seek] = useState(0);
  const [showHint, reveal] = useState(false);
  const [review, show] = useState<{ source: Source; line: ReturnType<typeof tryDefense> }>();
  const follow = useMemo(() => review?.line.survived
    ? defenseContinuation(initial, review.line.frames[1].state, row.mate) : undefined, [initial, review, row]);
  const frames = [...(review?.line.frames ?? [{state:initial}]), ...(follow?.frames ?? [])];
  const frame = frames[step];
  const check = frame.state.phase === 'playing' && isCheck(frame.state.board, frame.state.currentPlayer, frame.state.poison);
  const choices = moves.filter(m => coordName(m.from) === from);
  const destinations = [...new Set(choices.map(m => coordName(m.to)))];
  const active = choices.filter(m => coordName(m.to) === to);
  const pieceAt = (cell: string) => name(getPiece(initial.board,parseCoord(cell)!)!.type, en);
  const title = (cell: string) => cell + ' · ' + pieceAt(cell);
  const status = !review ? side + t('先行',' to move') : step === 0 ? t('初始局面','Start') :
    step === 3 ? t('一种应对','Possible answer') : step === 2 ? review.line.survived ? t('再试原招','Original threat') :
    t('对方制胜','Opponent wins') : review.line.survived ? t('守住了','Safe') : t('留下了杀招','Threat remains');

  function label(m: Move) {
    const square = coordName(m.to);
    if (m.throwAfterJump) return square + t(' 并推 ',' + throw ') + coordName(m.throwAfterJump.from) + ' → ' + coordName(m.throwAfterJump.to);
    if (m.promoteTo) return square + t(' 升变为',' → ') + name(m.promoteTo, en);
    if (m.isWitchSkill === 'self_destruct') return t('自爆','Detonate');
    if (m.isWitchSkill) {
      const spell = m.isWitchSkill === 'sacrifice' ? t('献祭','Sacrifice') :
        m.isWitchSkill === 'poison' ? t('下毒','Poison') : t('制作奶酪','Cheese') + ' ' + m.cheeseType;
      return spell + ' · ' + coordName(m.witchSkillTarget!);
    }
    if (m.isStarshipDeploy) return t('部署','Deploy ') + name(m.starshipDeployType!,en) + ' · ' + square;
    if (m.isQueenToOstrich) return t('变为鸵鸟','Become an ostrich');
    if (m.isSpacemanToStarship) return t('合成星舰','Build starship');
    const victim = getPiece(initial.board, m.to);
    return square + (victim ? t(' 吃',' × ') + name(victim.type,en) : '');
  }
  function choose(cell: string) { pick(cell); target(''); }
  function reset() {
    show(undefined);
    choose('');
    seek(0);
    reveal(false);
  }
  function tryMove(m: Move, source: Source = 'you') {
    const line = tryDefense(initial, m, source === 'match' ? row.mate : undefined);
    show({ source, line });
    seek(line.frames.length-1);
    if (source === 'you' && line.survived) solved();
  }
  function aim(cell: string) {
    const options = choices.filter(m => coordName(m.to) === cell);
    if (!options.length) choose(cell === from ? '' : cell);
    else if (options.length === 1) tryMove(options[0]);
    else target(cell);
  }
  const reply = review?.line.frames[2];
  const threat = reply && criticalThreat(reply.state, row.side);
  const originalName = pieceAt(coordName(row.mate.from));
  const original = originalName + ' ' + coordName(row.mate.from) + ' → ' + coordName(row.mate.to);
  const actions = (i: number) => frames[i].state.history.slice(frames[i-1].state.history.length).map(entryToNotation).join(' ');
  const hintCell = coordName(row.hint.from);
  const cells = [...new Set([...origins, ...destinations])];
  return <div className="chess-viewer" data-drill={index+1}>
    <div className="chess-stage">
      <div className="chess-stage-head">
        <span className="chess-indicator"><i data-side={row.side}/>{status}</span>
        {check && <span className="chess-check">{t('将军','Check')}</span>}
        <span className="chess-counter">{t('第 ','Move ')}{row.moveCount+1}{t(' 手','')}</span>
      </div>
      <div className="defense-board">
        <ChessDiagram en={en} frame={frame} previous={frames[step-1]} animate={step>0 && !reduced} duration={480}/>
        {!review && <div className="defense-grid">
          {cells.map(cell => {
            const p = parseCoord(cell)!;
            const end = destinations.includes(cell);
            const caption = end ? (cell === from ? t('原地技能','Skill') : t('落点','Target')) + ' ' + cell : title(cell);
            return <button key={cell} type="button" data-cell={cell} aria-label={caption} title={caption}
              aria-pressed={from===cell} className={'defense-cell' + (end ? ' is-target' : '') +
                (showHint && hintCell === cell ? ' is-hint' : '')}
              style={{gridColumn:p.col+1, gridRow:p.row+1}} onClick={() => aim(cell)}/>;
          })}
        </div>}
      </div>
      {review ? <div className="chess-chapters">
        {frames.map((_,i) => <button key={i} type="button" aria-pressed={step===i} onClick={() => seek(i)}>
          {!i ? t('初始局面','Start') : actions(i)}
        </button>)}
      </div> : <div className="defense-picker">
        <select aria-label={t('选择棋子','Choose a piece')} value={from} onChange={e=>choose(e.target.value)}>
          <option value="">{t('选择棋子','Piece')}</option>
          {origins.map(cell => <option key={cell} value={cell}>{title(cell)}</option>)}
        </select>
        <select aria-label={t('选择落点或技能','Choose destination or skill')} disabled={!from} value=""
          onChange={e=>{ if (e.target.value !== '') tryMove(choices[Number(e.target.value)]); }}>
          <option value="">{t('落点或技能','Move or skill')}</option>
          {choices.map((m,i)=><option key={i} value={i}>{label(m)}</option>)}
        </select>
      </div>}
      {!review && active.length>1 && <div className="defense-actions">
        {active.map((m,i) => <button key={i} type="button" onClick={()=>tryMove(m)}>{label(m)}</button>)}
      </div>}
    </div>
    <div className="chess-commentary">
      <div className="chess-copy">
        <div className="chess-overline">{t('实战防守','DEFENSE')} · {indexLabel(index)} / {rows.length}</div>
        <h3>{review ? review.source==='sample' ? t('一种解法','One defense') : review.source==='match' ?
          t('原局的最后两手','The last two moves') : review.line.survived ? t('挡住了这一手','You held the line') :
          t('对手还有杀招','A winning reply') : t('别让对方一步赢棋','Survive the next move')}</h3>
        <p>{!review ? t('你执'+side+'。点一枚棋子，再点金色标记的落点。也可以用棋盘下的菜单选招。原地技能可再点一次棋子。',
          'Play as '+side+'. Select a piece, then a gold target. Select it again for a skill, or use the menus below the board.') :
          review.source==='sample' ? t('这是能守住的一种走法。示范不计入答题，换一招也可能成功。',
            'This is one possible defense. Demonstrations do not count toward your score.') :
          review.source==='match' ? t('这两手来自实际对局。试着替换第一手，让对方的杀招失效。',
            'These moves came from a real match. Replace the first one and prevent an immediate loss.') :
          review.line.survived ? t('对手在本题检查的应手中没有一步制胜的走法。下一回合还要继续防守。',
            'The opponent has no immediate win among the replies checked. Stay alert next turn.') :
          t('点棋盘下的棋谱，前后对照这两手。','Step between the moves below the board to see why the line fails.')}</p>
        <div className="chess-note" role="status">
          {review ? <>
            <div className="chess-move-name">{actions(1)}</div>
            {reply ? <p>{t('对手应手','Reply')} {actions(2)}</p> :
              <p className="defense-safe"><Check size={15}/>{t('守住这一回合','Safe for this turn')}</p>}
          </> : showHint ? <p>{t('试试先动','Start with ')} <b>{title(coordName(row.hint.from))}</b> {t('。金色边框已标出它的位置。','— look for its gold outline.')}</p> :
            <p>{from ? title(from) + t(' 已选中。可用走法有 ',' selected. Available moves ') + choices.length :
              t('留心空格。对手可能不吃子就能将死你的王。','Watch the empty squares. A quiet move can deliver mate.')}</p>}
        </div>
        {review && <div className="defense-reason">
          {threat ? t(coordName(threat.pos) + ' 的' + name(threat.piece.type, false) + ' 正在将军，' +
            coordName(threat.target) + ' 的关键子已无解围办法。',
            name(threat.piece.type,true) + ' on ' + coordName(threat.pos) + ' attacks ' + coordName(threat.target) + '. There is no legal escape.') :
            reply ? t('对方清除了你的最后一枚关键子。','Your last critical piece was removed.') :
            follow?.kind === 'gone' ? t('原局发起进攻的' + originalName + ' 已经不在 ' + coordName(row.mate.from) + '。', 'The attacker has left ' + coordName(row.mate.from) + '.') :
            follow?.kind === 'blocked' ? t('原局的杀招已经不能走了。','This move is no longer legal.') + ' ' + original :
            follow?.kind === 'draw' ? t('对方再走原招只会和棋。','The original move now leads to a draw.') :
            follow?.kind === 'ended' ? t('这手已经让对局结束。','Your move ended the game.') :
            t('如果对方仍走 ', 'If they still play ') + original + t('，',' / ') +
              (follow?.kind === 'take' ? t('你可以直接吃回去。','you can capture it.') :
              follow?.kind === 'escape' ? t('你仍能应将。','you can answer the check.') :
              t('这手已无法将军。','the move no longer gives check.'))}
          {follow?.frames?.length === 2 && <button type="button" onClick={() => seek(step === 2 ? 3 : 2)}>
            {step === 2 ? t('看解围','See the answer') : t('再试原招','Replay the threat')}<ArrowRight size={14}/>
          </button>}
        </div>}
        <div className="defense-tools">
          {review && <button type="button" onClick={reset}><RotateCcw size={15}/>{t('重新试招','Try again')}</button>}
          {!review && <button type="button" onClick={()=>reveal(!showHint)} aria-pressed={showHint}>
            <Lightbulb size={16}/>{t('提示','Hint')}</button>}
          <button type="button" onClick={()=>tryMove(row.failed,'match')}><Eye size={16}/>{t('看原局','Original game')}</button>
          <button type="button" onClick={()=>tryMove(row.hint,'sample')}><Shield size={16}/>{t('防守示范','Show defense')}</button>
        </div>
        <p className="defense-limit">{t('逐一检查专家 AI 会考虑的下一手，包括推子和技能。守住一手不代表整盘获胜。',
          'Checks every immediate expert AI candidate, including throws and spells. Surviving one turn does not guarantee a win.')}</p>
      </div>
      <div className="chess-footer">
        <button type="button" onClick={onNext}>{t('下一题','Next drill')}<ArrowRight size={15}/></button>
        <button type="button" onClick={onPlay}><Swords size={15}/>{t('返回对弈','Back to play')}</button>
      </div>
    </div>
  </div>;
}
