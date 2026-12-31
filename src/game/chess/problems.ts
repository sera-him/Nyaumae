import { applyCommand, parseNotation } from './record';
import { setupScene, type Caption, type Frame, type Scene } from './theater';

interface Choice {
  title:Caption;
  commands:string[];
  explanation:Caption;
}

export interface SpecialProblem extends Pick<Scene,'white'|'black'|'title'|'cue'|'finish'> {
  choices:Choice[];
  route:Caption;
  hint:Caption;
}

const net={L12:'K', A3:'R', E8:'R', G8:'R', I2:'R', I4:'R'} as const;
const king={F3:'K',A8:'P'} as const;
const line={ray:['A3','F3'] as [string,string]};

export const specialProblems:SpecialProblem[]=[
  {
    title:['天线开线','Clear the rank'],
    cue:['白方怎样用一手棋让 A3 的车将死黑王？','How can the rook on A3 deliver mate in one turn?'],
    hint:['D3 的火箭挡着车。天线跳跃后，可免费把相邻棋子抛到正对面的空格。','The rocket on D3 blocks the rook. After a jump the antenna can throw a neighbour to the opposite empty square for free.'],
    route:['天线已到 D2。还可以推一次，不会再扣一手。','The antenna has landed on D2. A free throw is still available.'],
    white:{...net,C4:'A',D3:'X'},black:king,finish:line,
    choices:[
      {title:['跳到 D2 后停手','Jump to D2 and stop'],commands:['MOV C4 D2'],
        explanation:['火箭还在 D3。车看不见黑王，黑方可以走 A8 的兵。','The rocket still blocks the rook. Black can advance the pawn on A8.']},
      {title:['跳到 D2，把火箭推到 D1','Jump to D2, throw the rocket to D1'],commands:['MOV C4 D2','THR D2 D3 D1'],
        explanation:['车沿第 3 行将军，另外四辆车封住了黑王的退路。棋谱有两条记录，白方只用了一手。','The rook checks across rank 3 while four other rooks seal every exit. Two entries in the record cost just one turn.']},
      {title:['横跳到 E4','Jump sideways to E4'],commands:['MOV C4 E4'],
        explanation:['火箭在新落点的斜角，天线只能推上下左右相邻的棋子。','The rocket is diagonal to the antenna. Only orthogonal neighbours can be thrown.']},
    ],
  },
  {
    title:['女巫让路','Lift the screen'],
    cue:['车被己方的骷髅兵挡住了。女巫怎样马上打开攻击线？','A friendly skeleton blocks the rook. Which witch skill opens the line immediately?'],
    hint:['C2 和 C3 相邻。献祭可以移除周围八格内的己方骷髅兵。','C2 is next to C3. A witch can sacrifice a friendly skeleton on any of the eight neighbouring squares.'],
    route:['正在结算女巫的技能。','Resolving the witch skill.'],
    white:{...net,C2:'W',C3:'Z'},black:king,finish:line,
    choices:[
      {title:['在 B2 下毒','Poison B2'],commands:['PSN C2 B2'],
        explanation:['毒药只会影响踩上去的棋子，挡路的骷髅仍然在 C3。','Poison affects a piece that lands there. The skeleton still blocks C3.']},
      {title:['让女巫自爆','Detonate the witch'],commands:['BOM C2'],
        explanation:['新骷髅出现在第 2 行，原来挡车的骷髅没有移动。','New skeletons appear on rank 2. The one blocking the rook stays put.']},
      {title:['献祭 C3 的骷髅兵','Sacrifice the skeleton on C3'],commands:['SAC C2 C3'],
        explanation:['女巫留在 C2，C3 空了。白车立刻将军，黑王无处可逃。','The witch stays on C2 and C3 clears. The rook checks and the king has no escape.']},
    ],
  },
  {
    title:['星舰架炮','Deploy a cannon'],
    cue:['黑王困在 A1。星舰部署哪枚棋子才能将死，避免逼和？','The king is trapped on A1. Which deployment gives checkmate instead of stalemate?'],
    hint:['A6 的兵是现成的炮架。炮架和大炮之间不能留空格。','The pawn on A6 can serve as a screen. The cannon must sit directly next to it.'],
    route:['正在部署。','Deployment in progress.'],
    white:{D11:'S',A6:'P',B3:'P',B2:'R',C3:'B'},black:{A1:'K'},finish:{zone:['A6'],ray:['A7','A1']},
    choices:[
      {title:['在 A7 部署大炮','Deploy a cannon on A7'],commands:['DEP D11 A7 C'],
        explanation:['大炮紧贴 A6 的兵，越过它将军。B2 的车封住两侧，还有 C3 的教保护它。','The cannon checks over the adjacent pawn. The rook on B2 covers both exits and is defended by the bishop on C3.']},
      {title:['在 A7 部署老鼠','Deploy a mouse on A7'],commands:['DEP D11 A7 M'],
        explanation:['A6 的兵挡住了老鼠。黑王无棋可走但没有被将军，按逼和处理。','The mouse cannot pass the pawn. The king has no moves but is not in check, so it is a draw.']},
      {title:['在 A8 部署大炮','Deploy a cannon on A8'],commands:['DEP D11 A8 C'],
        explanation:['大炮与 A6 的兵之间隔了 A7，无法借炮架将军。黑方被逼和。','The gap on A7 prevents the cannon from using the pawn as a screen. Stalemate.']},
    ],
  },
];

/** Resolve every choice, including the wrong ones, with the real notation parser. */
export function trySpecial(problem:SpecialProblem, choice?:Choice):Frame[] {
  const frames:Frame[]=[{state:setupScene(problem)}];
  for (const cmd of choice?.commands ?? []) {
    const parsed=parseNotation(cmd);
    if (!parsed.ok) throw new Error('Invalid puzzle notation '+cmd);
    const next=applyCommand(frames.at(-1)!.state,parsed.cmd);
    if (!next.ok) throw new Error('Invalid puzzle action '+cmd);
    frames.push({state:next.state,move:next.state.history.at(-1)!.move});
  }
  return frames;
}
