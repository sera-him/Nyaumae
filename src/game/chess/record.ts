// ============================================================
// 复合象棋 — 棋谱记法（【OP …】）
// ============================================================
//
// 坐标：列 A–L（从左到右）+ 行 1–12（从上到下）。A1 = 黑方左上角，L12 = 白方右下角。
// 棋子码：白方大写、黑方小写（与棋盘显示一致）；毒药 D；奶酪 CY/CO/CB/CP/CK/CM。
//
//   编辑棋盘（任意时刻可用，不消耗回合）
//     【INC L11 R】        在空格 L11 放置白方车
//     【DEC C4 C】         移除 C4 上的白方大炮（棋子码可省略）
//     【CLR】              清空棋盘
//     【STK L11 2】        L11 棋子的中毒层数设为 2（0 = 清除）
//     【SWP L11 C4】       交换两格
//     【TURN W】           轮到白方走子（B = 黑方）
//   对局行动（自动记入棋谱；回放时按顺序执行）
//     【MOV E2 E4】        走子（升变时追加目标码，如 【MOV E7 E12 Q】）
//     【CAP E2 E4】        吃子
//     【TRF D1 O】         后变鸵鸟；【TRF D1 Q】 鸵鸟变回后；【TRF D1 S】 太空人合成星舰
//     【PSN D1 E2】        女巫 D1 在 E2 下毒
//     【CHS D1 E2 CY】     女巫 D1 在 E2 制作奶酪
//     【SAC D1 E2】        女巫 D1 献祭 E2 的己方 Z/IZ
//     【BOM D1】           女巫 D1 自爆
//     【THR D5 D4 D6】     天线 D5 把相邻 D4 的棋子丢到正对面 D6
//     【DEP D1 E2 R】      星舰 D1 在 E2 部署白方车
//     【CRY W】            白方发动破译

import type {
  Board, Position, Player, Piece, PieceType, CheeseType, CellContent,
  Move, GameState, HistoryEntry, EditOp,
} from './types';
import { ALL_PIECE_TYPES, CHEESE_TYPES } from './types';
import { getPiece, cellCode, coordName, parseCoord } from './board';
import { executeMove, getLegalMoves, executeAntennaPush } from './engine';
import { canDecrypt, canSynthesizeStarship, pawnMustPromote, elephantMustPromote } from './rules';
import { applyEditOps } from './editor';

/** 奶酪代码表（types.ts 单一来源） */
export const CHEESE_CODES = CHEESE_TYPES;

export type RecordErrorCode =
  | 'BAD_COORD' | 'BAD_CELL' | 'BAD_OPCODE' | 'BAD_ARGS' | 'BAD_NUMBER' | 'BAD_PLAYER'
  | 'NOT_EMPTY' | 'EMPTY_CELL' | 'MISMATCH' | 'NO_PIECE' | 'SAME_CELL'
  | 'NO_PIECE_AT' | 'NOT_YOUR_PIECE' | 'ILLEGAL_MOVE' | 'NEED_PROMO'
  | 'NOT_WITCH' | 'SKILL_FAILED' | 'CANNOT_DECRYPT' | 'NO_ANTENNA' | 'WRONG_PIECE' | 'NOT_PLAYING';

export type RecordError = { code: RecordErrorCode; param?: string };

export type RecordCommand =
  | { kind: 'edit'; op: EditOp }
  | { kind: 'move'; move: Move }
  | { kind: 'push'; antenna: Position; from: Position; to: Position }
  | { kind: 'decrypt'; player: Player };

export type ParseResult = { ok: true; cmd: RecordCommand } | ({ ok: false } & RecordError);
export type ApplyResult = { ok: true; state: GameState } | ({ ok: false } & RecordError);

// ============================================================
// 代码 ↔ 格子内容
// ============================================================

/** 记法代码 → 格子内容。大写=白方、小写=黑方；D=毒药；CY/CO/CB/CP/CK/CM=奶酪 */
export function parseCellCode(code: string): Piece | 'poison' | CheeseType | null {
  const up = code.toUpperCase();
  if (up === 'D') return 'poison';
  if ((CHEESE_CODES as string[]).includes(up)) return up as CheeseType;
  if (!/^[A-Za-z]{1,2}$/.test(code)) return null;
  const type = up as PieceType;
  if (!ALL_PIECE_TYPES.includes(type)) return null;
  return { type, owner: code === up ? 'white' : 'black' };
}

const codeOf = (cell: CellContent) => cellCode(cell) ?? '';

function parsePlayerCode(text: string): Player | null {
  const up = text.toUpperCase();
  if (up === 'W' || up === 'WHITE') return 'white';
  if (up === 'B' || up === 'BLACK') return 'black';
  return null;
}

// ============================================================
// 解析
// ============================================================

/** 把一条指令（不含括号）解析为命令。 */
export function parseNotation(token: string): ParseResult {
  const parts = token.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { ok: false, code: 'BAD_ARGS' };
  const [rawOp, ...args] = parts;
  const op = rawOp.toUpperCase();
  const badArgs = (): ParseResult => ({ ok: false, code: 'BAD_ARGS', param: token });
  const coord = (text: string): Position | null => parseCoord(text);
  const coords = (list: string[]): Position[] | null => {
    const out: Position[] = [];
    for (const text of list) {
      const c = coord(text);
      if (!c) return null;
      out.push(c);
    }
    return out;
  };

  switch (op) {
    case 'INC': {
      if (args.length !== 2) return badArgs();
      const pos = coord(args[0]);
      if (!pos) return { ok: false, code: 'BAD_COORD', param: args[0] };
      const cell = parseCellCode(args[1]);
      if (!cell) return { ok: false, code: 'BAD_CELL', param: args[1] };
      return { ok: true, cmd: { kind: 'edit', op: { op: 'INC', pos, cell } } };
    }
    case 'DEC': {
      if (args.length !== 1 && args.length !== 2) return badArgs();
      const pos = coord(args[0]);
      if (!pos) return { ok: false, code: 'BAD_COORD', param: args[0] };
      if (args.length === 2 && !parseCellCode(args[1])) return { ok: false, code: 'BAD_CELL', param: args[1] };
      return { ok: true, cmd: { kind: 'edit', op: { op: 'DEC', pos, expect: args[1] } } };
    }
    case 'CLR':
      return args.length === 0
        ? { ok: true, cmd: { kind: 'edit', op: { op: 'CLR' } } }
        : badArgs();
    case 'STK': {
      if (args.length !== 2) return badArgs();
      const pos = coord(args[0]);
      if (!pos) return { ok: false, code: 'BAD_COORD', param: args[0] };
      if (!/^[0-8]$/.test(args[1])) return { ok: false, code: 'BAD_NUMBER', param: args[1] };
      return { ok: true, cmd: { kind: 'edit', op: { op: 'STK', pos, count: Number(args[1]) } } };
    }
    case 'SWP': {
      if (args.length !== 2) return badArgs();
      const ps = coords(args);
      if (!ps) return { ok: false, code: 'BAD_COORD', param: args.find(a => !coord(a)) };
      return { ok: true, cmd: { kind: 'edit', op: { op: 'SWP', a: ps[0], b: ps[1] } } };
    }
    case 'TURN': {
      if (args.length !== 1) return badArgs();
      const player = parsePlayerCode(args[0]);
      if (!player) return { ok: false, code: 'BAD_PLAYER', param: args[0] };
      return { ok: true, cmd: { kind: 'edit', op: { op: 'TURN', player } } };
    }
    case 'CRY': {
      if (args.length !== 1) return badArgs();
      const player = parsePlayerCode(args[0]);
      if (!player) return { ok: false, code: 'BAD_PLAYER', param: args[0] };
      return { ok: true, cmd: { kind: 'decrypt', player } };
    }
    case 'MOV':
    case 'CAP': {
      if (args.length !== 2 && args.length !== 3) return badArgs();
      const ps = coords(args.slice(0, 2));
      if (!ps) return { ok: false, code: 'BAD_COORD', param: args.find(a => !coord(a)) };
      const move: Move = { from: ps[0], to: ps[1] };
      if (args.length === 3) {
        const promo = parseCellCode(args[2]);
        if (!promo || typeof promo === 'string') return { ok: false, code: 'BAD_CELL', param: args[2] };
        move.promoteTo = promo.type;
      }
      return { ok: true, cmd: { kind: 'move', move } };
    }
    case 'TRF': {
      if (args.length !== 2) return badArgs();
      const pos = coord(args[0]);
      if (!pos) return { ok: false, code: 'BAD_COORD', param: args[0] };
      const up = args[1].toUpperCase();
      const move: Move = { from: pos, to: pos };
      if (up === 'O') move.isQueenToOstrich = true;
      else if (up === 'Q') move.isOstrichToQueen = true;
      else if (up === 'S') move.isSpacemanToStarship = true;
      else return { ok: false, code: 'BAD_CELL', param: args[1] };
      return { ok: true, cmd: { kind: 'move', move } };
    }
    case 'PSN':
    case 'SAC': {
      if (args.length !== 2) return badArgs();
      const ps = coords(args);
      if (!ps) return { ok: false, code: 'BAD_COORD', param: args.find(a => !coord(a)) };
      return {
        ok: true,
        cmd: { kind: 'move', move: { from: ps[0], to: ps[0], isWitchSkill: op === 'PSN' ? 'poison' : 'sacrifice', witchSkillTarget: ps[1] } },
      };
    }
    case 'CHS': {
      if (args.length !== 3) return badArgs();
      const ps = coords(args.slice(0, 2));
      if (!ps) return { ok: false, code: 'BAD_COORD', param: args.find(a => !coord(a)) };
      const cheese = args[2].toUpperCase();
      if (!(CHEESE_CODES as string[]).includes(cheese)) return { ok: false, code: 'BAD_CELL', param: args[2] };
      return { ok: true, cmd: { kind: 'move', move: { from: ps[0], to: ps[0], isWitchSkill: 'make_cheese', witchSkillTarget: ps[1], cheeseType: cheese as CheeseType } } };
    }
    case 'BOM': {
      if (args.length !== 1) return badArgs();
      const pos = coord(args[0]);
      if (!pos) return { ok: false, code: 'BAD_COORD', param: args[0] };
      return { ok: true, cmd: { kind: 'move', move: { from: pos, to: pos, isWitchSkill: 'self_destruct' } } };
    }
    case 'THR': {
      if (args.length !== 3) return badArgs();
      const ps = coords(args);
      if (!ps) return { ok: false, code: 'BAD_COORD', param: args.find(a => !coord(a)) };
      return { ok: true, cmd: { kind: 'push', antenna: ps[0], from: ps[1], to: ps[2] } };
    }
    case 'DEP': {
      if (args.length !== 3) return badArgs();
      const ps = coords(args.slice(0, 2));
      if (!ps) return { ok: false, code: 'BAD_COORD', param: args.find(a => !coord(a)) };
      const piece = parseCellCode(args[2]);
      if (!piece || typeof piece === 'string') return { ok: false, code: 'BAD_CELL', param: args[2] };
      return { ok: true, cmd: { kind: 'move', move: { from: ps[0], to: ps[1], isStarshipDeploy: true, starshipDeployType: piece.type } } };
    }
    default:
      return { ok: false, code: 'BAD_OPCODE', param: rawOp };
  }
}

/** 从一行棋谱里提取指令：去掉序号，收集所有 【…】 / […]；没有括号时按 ; 切分。 */
export function extractTokens(line: string): string[] {
  const stripped = line.replace(/^\s*#.*$/, '').replace(/^\s*\d+\s*[.、:)]?\s*(?=【|\[|[A-Za-z]{3}\b)/, '').trim();
  if (!stripped) return [];
  if (/[【[]/.test(stripped)) {
    const out: string[] = [];
    // 【…】 与 […] 两种括号都接受
    const re = /[【[]([^【】[\]]*)[】\]]/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(stripped))) {
      if (m[1].trim()) out.push(m[1]);
    }
    return out;
  }
  return stripped.split(/[;；]/).map(s => s.trim()).filter(Boolean);
}

// ============================================================
// 渲染（历史 → 棋谱）
// ============================================================

function editOpToNotation(op: EditOp, boardBefore: Board): string {
  switch (op.op) {
    case 'INC': return `【INC ${coordName(op.pos)} ${codeOf(op.cell)}】`;
    case 'DEC': {
      const code = cellCode(boardBefore[op.pos.row]?.[op.pos.col] ?? null);
      return code ? `【DEC ${coordName(op.pos)} ${code}】` : `【DEC ${coordName(op.pos)}】`;
    }
    case 'CLR': return '【CLR】';
    case 'STK': return `【STK ${coordName(op.pos)} ${op.count}】`;
    case 'SWP': return `【SWP ${coordName(op.a)} ${coordName(op.b)}】`;
    case 'TURN': return `【TURN ${op.player === 'white' ? 'W' : 'B'}】`;
  }
}

const playerCode = (player: Player | undefined) => (player === 'black' ? 'B' : 'W');

/** 一条历史记录 → 棋谱记法（编辑批次合并为一行多段） */
export function entryToNotation(entry: HistoryEntry): string {
  const m = entry.move;
  const owner = entry.playerBefore ?? 'white';
  if (m.isEdit && m.editOps) {
    return m.editOps.map(op => editOpToNotation(op, entry.boardBefore)).join('');
  }
  if (m.isDecryption) return `【CRY ${playerCode(owner)}】`;
  if (m.isAntennaPush && m.antennaPos) {
    return `【THR ${coordName(m.antennaPos)} ${coordName(m.from)} ${coordName(m.to)}】`;
  }
  if (m.isQueenToOstrich) return `【TRF ${coordName(m.from)} O】`;
  if (m.isOstrichToQueen) return `【TRF ${coordName(m.from)} Q】`;
  if (m.isSpacemanToStarship) return `【TRF ${coordName(m.from)} S】`;
  if (m.isWitchSkill) {
    const from = coordName(m.from);
    const target = m.witchSkillTarget ? coordName(m.witchSkillTarget) : '';
    switch (m.isWitchSkill) {
      case 'poison': return `【PSN ${from} ${target}】`;
      case 'make_cheese': return `【CHS ${from} ${target} ${m.cheeseType ?? 'CY'}】`;
      case 'sacrifice': return `【SAC ${from} ${target}】`;
      case 'self_destruct': return `【BOM ${from}】`;
    }
  }
  if (m.isStarshipDeploy && m.starshipDeployType) {
    return `【DEP ${coordName(m.from)} ${coordName(m.to)} ${codeOf({ type: m.starshipDeployType, owner })}】`;
  }
  const target = entry.boardBefore[m.to.row]?.[m.to.col];
  const isCapture = target !== null && target !== undefined && typeof target === 'object';
  const promo = m.promoteTo ? ` ${codeOf({ type: m.promoteTo, owner })}` : '';
  return `【${isCapture ? 'CAP' : 'MOV'} ${coordName(m.from)} ${coordName(m.to)}${promo}】`;
}

/** 完整棋谱文本：每行「序号. 记法」 */
export function recordToText(history: HistoryEntry[]): string {
  return history.map((entry, i) => `${i + 1}. ${entryToNotation(entry)}`).join('\n');
}

/** 棋谱行（带序号），供面板逐行渲染 */
export function recordLines(history: HistoryEntry[]): { index: number; text: string; isEdit: boolean }[] {
  return history.map((entry, i) => ({
    index: i + 1,
    text: entryToNotation(entry),
    isEdit: Boolean(entry.move.isEdit),
  }));
}

// ============================================================
// 执行（回放）
// ============================================================

function execMove(state: GameState, move: Move, failCode: RecordErrorCode): ApplyResult {
  const next = executeMove(state, move);
  return next === state ? { ok: false, code: failCode } : { ok: true, state: next };
}

/** 在给定状态上执行一条已解析的命令；不合法时返回错误码且不改变原状态。 */
export function applyCommand(state: GameState, cmd: RecordCommand): ApplyResult {
  if (cmd.kind === 'edit') {
    const r = applyEditOps(state, [cmd.op]);
    return r.ok ? { ok: true, state: r.state } : { ok: false, code: r.error.code, param: r.error.param };
  }
  if (state.phase !== 'playing') return { ok: false, code: 'NOT_PLAYING' };

  if (cmd.kind === 'decrypt') {
    if (state.decryptionActive || cmd.player !== state.currentPlayer || !canDecrypt(state.board, state.currentPlayer, state.poison)) {
      return { ok: false, code: 'CANNOT_DECRYPT' };
    }
    return execMove(state, { from: { row: -1, col: -1 }, to: { row: -1, col: -1 }, isDecryption: true }, 'CANNOT_DECRYPT');
  }

  if (cmd.kind === 'push') {
    const next = executeAntennaPush(state, cmd.antenna, cmd.from, cmd.to);
    return next ? { ok: true, state: next } : { ok: false, code: 'NO_ANTENNA' };
  }

  const m = cmd.move;
  const piece = getPiece(state.board, m.from);
  if (!piece) return { ok: false, code: 'NO_PIECE_AT', param: coordName(m.from) };

  if (m.isQueenToOstrich || m.isOstrichToQueen || m.isSpacemanToStarship) {
    if (piece.owner !== state.currentPlayer) return { ok: false, code: 'NOT_YOUR_PIECE', param: coordName(m.from) };
    const expected = m.isQueenToOstrich ? 'Q' : m.isOstrichToQueen ? 'O' : 'U';
    if (piece.type !== expected) return { ok: false, code: 'WRONG_PIECE', param: coordName(m.from) };
    if (m.isSpacemanToStarship && !canSynthesizeStarship(state.board, state.currentPlayer)) return { ok: false, code: 'SKILL_FAILED' };
    return execMove(state, m, 'SKILL_FAILED');
  }
  if (m.isWitchSkill) {
    if (piece.owner !== state.currentPlayer) return { ok: false, code: 'NOT_YOUR_PIECE', param: coordName(m.from) };
    if (piece.type !== 'W' && piece.type !== 'IW') return { ok: false, code: 'NOT_WITCH', param: coordName(m.from) };
    return execMove(state, m, 'SKILL_FAILED');
  }
  if (m.isStarshipDeploy) {
    if (piece.owner !== state.currentPlayer) return { ok: false, code: 'NOT_YOUR_PIECE', param: coordName(m.from) };
    if (piece.type !== 'S') return { ok: false, code: 'WRONG_PIECE', param: coordName(m.from) };
    return execMove(state, m, 'SKILL_FAILED');
  }

  // 普通走子：按引擎合法走法校验（含蓝奶酪被控老鼠、自将军、鸵鸟禁区等）
  const legal = getLegalMoves(state, m.from);
  if (!legal.some(t => t.to.row === m.to.row && t.to.col === m.to.col)) {
    return { ok: false, code: 'ILLEGAL_MOVE', param: `${coordName(m.from)} ${coordName(m.to)}` };
  }
  if ((pawnMustPromote(piece, m.to) || elephantMustPromote(piece, m.to)) && !m.promoteTo) {
    return { ok: false, code: 'NEED_PROMO', param: coordName(m.to) };
  }
  return execMove(state, m, 'ILLEGAL_MOVE');
}

export type ReplayResult =
  | { ok: true; state: GameState; applied: number }
  | ({ ok: false; applied: number } & RecordError & { line: number });

/** 从初始局面按顺序回放棋谱；遇到非法指令时停在那一行并返回错误。 */
export function replayRecord(start: GameState, lines: string[]): ReplayResult {
  let state = start;
  let applied = 0;
  for (let i = 0; i < lines.length; i++) {
    for (const token of extractTokens(lines[i])) {
      const parsed = parseNotation(token);
      if (!parsed.ok) return { ok: false, applied, line: i + 1, code: parsed.code, param: parsed.param };
      const result = applyCommand(state, parsed.cmd);
      if (!result.ok) return { ok: false, applied, line: i + 1, code: result.code, param: result.param };
      state = result.state;
      applied++;
    }
  }
  return { ok: true, state, applied };
}

/** 棋谱指令说明（面板展示；文案经 L() 翻译） */
export const NOTATION_HELP: { code: string; zh: string }[] = [
  { code: 'INC 坐标 棋子', zh: '在空格放置棋子 / 毒药 D / 奶酪（大写白方，小写黑方）' },
  { code: 'DEC 坐标 [棋子]', zh: '移除该格内容' },
  { code: 'CLR', zh: '清空棋盘' },
  { code: 'STK 坐标 层数', zh: '设置中毒层数（0 = 清除）' },
  { code: 'SWP 坐标 坐标', zh: '交换两格' },
  { code: 'TURN W / B', zh: '设定轮到哪一方走子' },
  { code: 'MOV 起点 终点 [升变]', zh: '走子' },
  { code: 'CAP 起点 终点 [升变]', zh: '吃子' },
  { code: 'TRF 坐标 O / Q / S', zh: '后变鸵鸟 / 鸵鸟变回后 / 太空人合成星舰' },
  { code: 'PSN 女巫 目标', zh: '女巫下毒' },
  { code: 'CHS 女巫 目标 奶酪', zh: '女巫制作奶酪' },
  { code: 'SAC 女巫 目标', zh: '女巫献祭己方 Z/IZ' },
  { code: 'BOM 女巫', zh: '女巫自爆' },
  { code: 'THR 天线 起点 终点', zh: '天线推子（抛）' },
  { code: 'DEP 星舰 目标 棋子', zh: '星舰部署' },
  { code: 'CRY W / B', zh: '发动破译' },
];
