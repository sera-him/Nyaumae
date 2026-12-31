import { useEffect, useMemo, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { clubBoards, clubOpening, moveText } from '@/game/openWorld/clubPositions';
import { executeMove, getLegalMoves } from '@/game/chess/engine';
import { coordName, getPiece, posEq } from '@/game/chess/board';
import { requestChessMove } from '@/game/chess/requestMove';
import type { Move, Position } from '@/game/chess/types';
import type { Frame } from '@/game/chess/theater';
import { ChessDiagram } from '@/sections/ChessDiagram';
import { shortNames } from '@/game/chess/glyphs';

type Props = { tier:number; en:boolean; onResult:(won:boolean)=>void };
const cells = Array.from({length:144},(_,i)=>({row:Math.floor(i/12),col:i%12}));

export default function ClubChess({tier,en,onResult}:Props) {
  const [frames, setFrames] = useState<Frame[]>(()=>[{state:clubOpening(tier)}]);
  const [selected,select] = useState<Position>();
  const [hint,showHint] = useState<Move>();
  const [thinking,ask] = useState(false);
  const [away,setAway] = useState(()=>document.hidden);
  const [noReply,setNoReply] = useState(false);
  const reduce = useReducedMotion();
  const spec = clubBoards[tier-1];
  const frame = frames[frames.length-1];
  const { state } = frame;
  const played = Math.ceil(state.moveCount/2);
  const won = state.phase==='white_wins';
  const finished = state.phase!=='playing' || played>=spec.moves || noReply;
  const player = state.currentPlayer==='white';
  const moves = useMemo(()=>selected ? getLegalMoves(state,selected) : [], [selected,state]);
  const prompt = en ? 1:0;

  useEffect(()=>{
    const read = () => setAway(document.hidden);
    document.addEventListener('visibilitychange',read);
    return ()=>document.removeEventListener('visibilitychange',read);
  },[]);
  // Hints and the opponent both run the real engine. Closing the panel cancels them.
  useEffect(()=>{
    if (away || finished || (player && !thinking)) return;
    return requestChessMove(state,player ? 4 : spec.level,result=>{
      if (player) {
        ask(false);
        showHint(result?.move);
        if (result) select(result.move.from);
      } else if (result) {
        const next=executeMove(state,result.move);
        if (next.moveCount!==state.moveCount+1) {setNoReply(true);return;}
        setFrames(history=>history.at(-1)===frame ? [...history,{state:next,move:result.move}] : history);
      } else setNoReply(true);
    },player?0:650);
  },[frame,state,spec,player,finished,thinking,away]);

  const tap = (pos:Position) => {
    if (!player || finished || thinking) return;
    if (selected && moves.some(m=>posEq(m.to,pos))) {
      const move={from:selected,to:pos};
      const next=executeMove(state,move);
      if (next.moveCount===state.moveCount+1) setFrames([...frames,{state:next,move}]);
      select(undefined);
      showHint(undefined);
    } else if (getPiece(state.board,pos)?.owner==='white') {
      showHint(undefined);
      select(selected && posEq(pos,selected) ? undefined : pos);
    }
  };
  return <section className="ow-club-chess" aria-label={spec.title[prompt]}>
    <div className="ow-club-board">
      <ChessDiagram frame={frame} previous={frames.at(-2)} preview={hint}
        en={en} animate={!reduce} duration={370}/>
      <div className="ow-club-cells">
        {cells.map(pos=>{
          const piece=getPiece(state.board,pos);
          const canMove=moves.some(m=>posEq(m.to,pos));
          const canSelect=piece?.owner==='white';
          if (!canSelect && !canMove) return null;
          const name=coordName(pos);
          return <button type="button" key={name} data-square={name}
            style={{gridColumn:pos.col+1,gridRow:pos.row+1}} data-legal={canMove}
            disabled={!player || finished || thinking}
            aria-pressed={!!selected && posEq(pos,selected)}
            aria-label={name+(piece?' '+(en?piece.type:shortNames[piece.type]):'')} onClick={()=>tap(pos)} />;
        })}
      </div>
    </div>
    <div className="ow-club-brief">
      <h4>{spec.title[prompt]}</h4>
      <p>{en ? 'Play White. Win in '+spec.moves+' moves.' : '你执白，限 '+spec.moves+' 手内取胜。'}</p>
      <p className="ow-club-status" role="status">
        {won ? (en?'You won.':'白方获胜。') : finished ? (en?'The position held.':'本次未能破局。') :
          thinking ? (en?'Looking for a move…':'正在寻找走法…') :
          !player ? (en?'Your opponent is thinking…':'对手正在思考…') :
          hint ? (en?'Try ':'试试 ')+moveText(hint) :
          selected ? (en?'Pick a marked square.':'点击带圆点的落点。') :
          (en?'Pick a mint piece.':'先选一枚薄荷色的棋子。')}
      </p>
      <p>{spec.clue[prompt]}</p>
      <ol aria-label={en?'Moves':'着法'}>
        {frames.slice(1).map(({move},i)=><li key={i}>{i%2 ? (en?'Black':'黑方'):(en?'White':'白方')}&emsp;{moveText(move!)}</li>)}
      </ol>
      {finished ? <button className="ow-club-button" type="button" onClick={()=>onResult(won)}>
        {en?'Record result':'确认赛果'}
      </button> :
        <button className="ow-club-button" type="button" disabled={!player || thinking} onClick={()=>ask(true)}>
          {en?'Suggest a move':'请对手示范一手'}
        </button>}
    </div>
  </section>;
}
