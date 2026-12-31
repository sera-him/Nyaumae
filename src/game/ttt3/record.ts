import { checkWinner, computeDisplayProb, hasProf } from './engine';
import { roundTo5 } from './probGen';
import { Profession, type TTT3GameState } from './types';

export interface TTTFrame {
  board: number[];
  cells: string[];
  sp: number[];
  turn: number;
  player: number;
  actor: number;
  text: string;
  focus: number[];
  line: number[];
}

// Only keep what was visible. Replaying a frame never rerolls a cell or an action.
export function captureFrame(s: TTT3GameState, prev?: TTT3GameState): TTTFrame {
  const p = s.currentPlayer;
  const actor = prev?.currentPlayer ?? p;
  const exact = hasProf(s,p,Profession.MATHEMATICIAN);
  const cells = s.board.map((cell,i) => {
    if (cell) return cell === 1 ? 'O' : 'X';
    if (s.spatialSealPos === i) return '封印';
    if (s.infoOverload[p] || s.wheelHidden[i] || (s.gridRewriteActive[p] && !s.gridRewriteUnlocked[p][i])) return '?';
    if (s.mindMaze[p] && s.mazeAllowed[p] && !s.mazeAllowed[p].includes(i)) return '禁选';
    const prob = computeDisplayProb(s,p,i);
    return (exact ? prob.toFixed(2) : roundTo5(prob)) + '%';
  });
  const focus: number[] = [];
  if (prev) {
    for (let i=0;i<9;i++) {
      if (s.board[i] !== prev.board[i] || (s.spatialSealPos === i && prev.spatialSealPos !== i) ||
          (s.gridRewriteUnlocked[actor][i] && !prev.gridRewriteUnlocked[actor][i])) focus.push(i);
    }
  }
  // Some engine events have their own rolling log; find overlap even after pruning.
  let prior = prev?.actionLog.length ?? 0;
  while (prior && !prev!.actionLog.slice(-prior).every((item,i) => item === s.actionLog[i])) prior--;
  const text = !prev ? '先手 O，后手 X。空格上的数字是当前一方看到的成功率。'
    : (s.actionLog.slice(prior).join(' · ') || (prev.turnCount !== s.turnCount ? '结束回合' : '翻开数字键'));
  return {board:[...s.board], cells, sp:[...s.sp], player:p, actor, turn:s.turnCount,
    text, focus, line:checkWinner(s.board).pattern ?? []};
}
