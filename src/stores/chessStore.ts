// ============================================================
// 复合象棋 — Zustand 状态管理
// ============================================================

import { create } from 'zustand';
import type { Position, Piece, PieceType, CheeseType, GameState, Player, Move, CellContent, EditOp } from '../game/chess/types';
import { createInitialState } from '../game/chess/board';
import { getLegalMoves, executeMove, undoMove, executeAntennaPush, isCheck } from '../game/chess/engine';
import { getPiece, inBounds, isEmpty, pieceKey } from '../game/chess/board';
import { pawnMustPromote, elephantMustPromote, skeletonMustPromote, antiSkeletonMustPromote, canDecrypt, isAntennaJump, getAntennaPushTargets, getWhaleZones, canSynthesizeStarship } from '../game/chess/rules';
import { PAWN_PROMOTIONS, ELEPHANT_PROMOTIONS } from '../game/chess/rules';
import { getPreset } from '../game/chess/clockPresets';
import { applyEditOps } from '../game/chess/editor';
import { parseNotation, extractTokens, applyCommand, replayRecord } from '../game/chess/record';
import type { RecordCommand, RecordError } from '../game/chess/record';


export interface PromoteChoice {
  from: Position;
  to: Position;
  options: PieceType[];
}

interface ChessStoreState {
  gameState: GameState;
  gameStarted: boolean;

  selectedPos: Position | null;
  legalMoves: { to: Position; isCapture: boolean }[];

  promoteChoice: PromoteChoice | null;
  witchSkillMode: 'none' | 'poison' | 'cheese' | 'sacrifice' | 'self_destruct';
  selectedCheeseType: CheeseType;

  antennaPushMode: boolean;
  antennaPushTargets: { from: Position; to: Position; piece: Piece }[];
  antennaPushPlayer: Player | null;

  skillConfirmTarget: Position | null;

  // ── 鸵鸟变回后 ──
  ostrichRevertChoice: { pos: Position; player: Player } | null;

  // ── 星舰部署 ──
  starshipDeployMode: boolean;
  starshipDeployTarget: Position | null;

  // ── 棋盘编辑 ──
  /** 编辑模式：棋钟暂停，点击格子按 editCell 画笔落子 */
  editMode: boolean;
  /** 画笔：要放置的内容；null = 擦除 */
  editCell: CellContent;
  editError: RecordError | null;

  // ── 棋谱 ──
  recordOpen: boolean;
  replayError: (RecordError & { line: number; applied: number }) | null;
  replayApplied: number | null;

  // ── 棋钟 ──
  clockRunning: boolean;
  /** 外壳暂停遮罩状态：暂停期间冻结双方棋钟 */
  sessionPaused: boolean;

  startGame: () => void;
  resetGame: () => void;
  selectCell: (pos: Position) => void;
  confirmMove: (to: Position) => void;
  /** AI 走子：跳过选中/弹窗，直接按完整 Move 执行。 */
  applyAiMove: (move: Move) => void;
  confirmPromotion: (type: PieceType) => void;
  cancelPromotion: () => void;
  undoLastMove: () => void;
  setWitchSkillMode: (mode: 'none' | 'poison' | 'cheese' | 'sacrifice' | 'self_destruct') => void;
  setCheeseType: (type: CheeseType) => void;
  executeWitchSkill: (pos: Position) => void;
  transformQueen: () => void;
  executeAntennaPush: (from: Position) => void;
  executeDecrypt: () => void;
  confirmSkill: () => void;
  cancelSkill: () => void;
  requestSelfDestruct: () => void;
  confirmOstrichRevert: () => void;
  cancelOstrichRevert: () => void;
  synthesizeStarship: () => void;
  setStarshipDeployMode: (mode: boolean) => void;
  confirmStarshipDeploy: (type: PieceType) => void;
  // 棋钟
  tick: () => void;
  setSessionPaused: (paused: boolean) => void;
  setClockConfig: (id: number) => void;
  // ── 回合上限 ──
  setMaxRoundsEnabled: (enabled: boolean) => void;
  setMaxRounds: (rounds: number) => void;
  // ── 棋盘编辑 ──
  setEditMode: (on: boolean) => void;
  setEditCell: (cell: CellContent) => void;
  editCellAt: (pos: Position) => void;
  clearBoardEdit: () => void;
  applyConsoleText: (text: string) => void;
  clearEditError: () => void;
  // ── 棋谱 ──
  setRecordOpen: (open: boolean) => void;
  replayText: (text: string) => void;
  clearReplayError: () => void;
}

/**
 * 走子后处理：加时/扣时/拾取
 * 在 executeMove 返回后调用，newState.clock 已被 executeMove 从 oldState 复制
 */
// Bounty 时间币固定序列：120→60→30→20→15→10→5 秒；取完保持 5s
const BOUNTY_NEXT_REWARD: Record<number, number> = {
  120_000: 60_000,
  60_000: 30_000,
  30_000: 20_000,
  20_000: 15_000,
  15_000: 10_000,
  10_000: 5_000,
};

function applyClockAfterMove(newState: GameState, oldState: GameState): GameState {
  if (newState === oldState || newState.moveCount !== oldState.moveCount + 1) return newState;
  const preset = getPreset(oldState.clockConfigId ?? -1);
  if (!preset) return newState;
  if (oldState.phase !== 'playing') return newState; // 游戏已结束则不处理

  const movedPlayer = oldState.currentPlayer;
  const clock = { ...newState.clock };

  if (preset.isCountUp) {
    // Infinity：不加时，正计时由 tick 处理
  } else if (preset.entropyType === 'erosion') {
    // Erosion：每步扣 5s（先判胜负，所以这里不判负）
    clock[movedPlayer] = Math.max(0, clock[movedPlayer] - 5000);
  } else if (preset.entropyType === 'surge') {
    // Surge：每步加超大量
    clock[movedPlayer] += preset.incrementMs;
  } else if (preset.entropyType === 'pool') {
    // Pool：每步重置 per-move 计时器（给对手的新步限）
    newState.clockPerMoveMs = Math.floor(newState.clockPoolMs / 12) + 5000;
  } else if (preset.entropyType === 'bounty') {
    // Bounty：检查目标格是否有时间币
    const move = newState.history[newState.history.length - 1]?.move;
    if (move) {
      const cellKey = `${move.to.row},${move.to.col}`;
      const bountyCells = { ...newState.clockBountyCells };
      const reward = bountyCells[cellKey];
      if (reward !== undefined && reward > 0) {
        clock[movedPlayer] += reward;
        bountyCells[cellKey] = BOUNTY_NEXT_REWARD[reward] ?? 5_000;
        return { ...newState, clock, clockBountyCells: bountyCells };
      }
    }
  } else if (preset.entropyType === 'accelerando') {
    // Accelerando：每步重置步进（从 1 重新开始扣）
    newState.clockAccelStep = { ...newState.clockAccelStep, [movedPlayer]: 1 };
  } else {
    // 常规：加时
    clock[movedPlayer] += preset.incrementMs;
  }

  // Armageddon：黑方和棋即胜
  if (preset.entropyType === 'armageddon' && newState.phase === 'draw') {
    newState.phase = 'black_wins';
  }

  return { ...newState, clock };
}

/**
 * 应用走子 + 棋钟后处理，统一入口
 */
function executeMoveWithClock(oldState: GameState, move: Move): GameState {
  const newState = executeMove(oldState, move);
  return applyClockAfterMove(newState, oldState);
}

/** 棋盘编辑 / 棋谱相关 UI 状态的默认值（开局、重开、退出编辑时统一复位） */
const EDIT_UI_DEFAULTS = {
  editMode: false,
  editCell: { type: 'P', owner: 'white' } as CellContent,
  editError: null as RecordError | null,
  replayError: null as (RecordError & { line: number; applied: number }) | null,
  replayApplied: null as number | null,
};

export const useChessStore = create<ChessStoreState>((set, get) => ({
  gameState: createInitialState(),
  gameStarted: false,
  selectedPos: null,
  legalMoves: [],
  promoteChoice: null,
  witchSkillMode: 'none',
  selectedCheeseType: 'CY',
  antennaPushMode: false,
  antennaPushTargets: [],
  antennaPushPlayer: null,
  skillConfirmTarget: null,
  ostrichRevertChoice: null,
  starshipDeployMode: false,
  starshipDeployTarget: null,
  recordOpen: false,
  clockRunning: false,
  sessionPaused: false,
  ...EDIT_UI_DEFAULTS,

  startGame: () => {
    const prev = get().gameState;
    const preset = getPreset(prev.clockConfigId ?? 15); // default 正计时
    if (!preset) return;
    const initial = createInitialState();
    const clockMs = preset.isCountUp
      ? { white: 0, black: 0 }
      : { white: preset.initialMs, black: preset.initialMsBlack ?? preset.initialMs };
    let bountyCells: Record<string, number> = {};
    if (preset.entropyType === 'bounty') {
      // Bounty：row 4-7（中间4行）每格初始 120s（120000ms）
      // 序列 120→60→30→20→15→10→5
      bountyCells = {};
      for (let r = 4; r <= 7; r++) {
        for (let c = 0; c < 12; c++) {
          bountyCells[`${r},${c}`] = 120_000;
        }
      }
    }
    let poolMs = 0;
    let perMoveMs = 0;
    if (preset.entropyType === 'pool') {
      poolMs = preset.initialMs;         // 共享 60min
      perMoveMs = Math.floor(preset.initialMs / 12) + 5000; // 公共×1/12+5s
    }
    set({
      gameState: {
        ...initial,
        maxRoundsEnabled: prev.maxRoundsEnabled,
        maxRounds: prev.maxRounds,
        clock: clockMs,
        clockConfigId: preset.id,
        clockAccelStep: { white: 1, black: 1 },
        clockPoolMs: poolMs,
        clockPerMoveMs: perMoveMs,
        clockBountyCells: bountyCells,
      },
      gameStarted: true,
      clockRunning: true,  // 所有模式开局即开始计时
      sessionPaused: false,
      selectedPos: null,
      legalMoves: [],
      promoteChoice: null,
      witchSkillMode: 'none',
      selectedCheeseType: 'CY',
      antennaPushMode: false,
      antennaPushTargets: [],
      antennaPushPlayer: null,
      skillConfirmTarget: null,
      ostrichRevertChoice: null,
      starshipDeployMode: false,
      starshipDeployTarget: null,
      ...EDIT_UI_DEFAULTS,
    });
  },

  resetGame: () => {
    set({
      gameState: createInitialState(),
      gameStarted: false,
      clockRunning: false,
      sessionPaused: false,
      selectedPos: null,
      legalMoves: [],
      promoteChoice: null,
      witchSkillMode: 'none',
      selectedCheeseType: 'CY',
      antennaPushMode: false,
      antennaPushTargets: [],
      antennaPushPlayer: null,
      skillConfirmTarget: null,
      ostrichRevertChoice: null,
      starshipDeployMode: false,
      starshipDeployTarget: null,
      ...EDIT_UI_DEFAULTS,
    });
  },

  setClockConfig: (id: number) => {
    set(state => ({
      gameState: { ...state.gameState, clockConfigId: id },
    }));
  },

  setMaxRoundsEnabled: (enabled: boolean) => {
    set(state => ({
      gameState: { ...state.gameState, maxRoundsEnabled: enabled },
    }));
  },

  setMaxRounds: (rounds: number) => {
    const v = Math.floor(rounds);
    if (!Number.isFinite(v)) return;
    const clamped = Math.min(2000, Math.max(10, v));
    set(state => ({
      gameState: { ...state.gameState, maxRounds: clamped },
    }));
  },

  setSessionPaused: (paused: boolean) => {
    const { gameState, gameStarted } = get();
    set({
      sessionPaused: paused,
      // 暂停时冻结棋钟；恢复时仅在对局进行中重新走表
      clockRunning: paused ? false : (gameStarted && gameState.phase === 'playing'),
    });
  },

  tick: () => {
    const { gameState, sessionPaused } = get();
    if (gameState.phase !== 'playing' || sessionPaused) return;

    const preset = getPreset(gameState.clockConfigId ?? -1);
    if (!preset) return;

    const player = gameState.currentPlayer;
    const clock = { ...gameState.clock };

    if (preset.isCountUp) {
      // Infinity：正计时
      clock[player] += 1000;
      set({ gameState: { ...gameState, clock } });
      return;
    }

    if (preset.entropyType === 'accelerando') {
      // Accelerando：第N秒扣N token
      const step = { ...gameState.clockAccelStep };
      const deduction = step[player];
      clock[player] -= deduction;
      step[player] += 1;
      if (clock[player] <= 0) {
        clock[player] = 0;
        set({
          gameState: { ...gameState, clock, clockAccelStep: step, phase: player === 'white' ? 'black_wins' : 'white_wins' },
          clockRunning: false,
        });
        return;
      }
      set({ gameState: { ...gameState, clock, clockAccelStep: step } });
      return;
    }

    if (preset.entropyType === 'pool') {
      // Pool：共享时间 + 步限同步递减
      const poolMs = gameState.clockPoolMs - 1000;
      const perMoveMs = gameState.clockPerMoveMs - 1000;
      if (perMoveMs <= 0) {
        // 步限耗尽 → 判负
        set({
          gameState: { ...gameState, clock, clockPoolMs: Math.max(0, poolMs), clockPerMoveMs: 0, phase: player === 'white' ? 'black_wins' : 'white_wins' },
          clockRunning: false,
        });
        return;
      }
      if (poolMs <= 0) {
        // 共享时间耗尽 → 和棋
        set({
          gameState: { ...gameState, clock, clockPoolMs: 0, clockPerMoveMs: perMoveMs, phase: 'draw' },
          clockRunning: false,
        });
        return;
      }
      set({ gameState: { ...gameState, clock, clockPoolMs: poolMs, clockPerMoveMs: perMoveMs } });
      return;
    }

    if (preset.entropyType === 'tug_of_war') {
      // 拔河：白方扣时、黑方加时
      const t = clock.white;
      if (player === 'white') {
        clock.white = t - 1000;
      } else {
        clock.white = t + 1000;
      }
      if (clock.white <= -300_000) {
        // 到 -5min → 白方输
        set({
          gameState: { ...gameState, clock, phase: 'black_wins' },
          clockRunning: false,
        });
        return;
      }
      if (clock.white >= 300_000) {
        // 到 +5min → 黑方输
        set({
          gameState: { ...gameState, clock, phase: 'white_wins' },
          clockRunning: false,
        });
        return;
      }
      set({ gameState: { ...gameState, clock } });
      return;
    }

    // 常规：扣时
    clock[player] -= 1000;
    if (clock[player] <= 0) {
      clock[player] = 0;
      set({
        gameState: { ...gameState, clock, phase: player === 'white' ? 'black_wins' : 'white_wins' },
        clockRunning: false,
      });
      return;
    }
    set({ gameState: { ...gameState, clock } });
  },

  selectCell: (pos: Position) => {
    const { gameState, selectedPos, legalMoves, witchSkillMode, selectedCheeseType, antennaPushMode, antennaPushTargets, skillConfirmTarget } = get();
    const { board, currentPlayer } = gameState;

    if (gameState.phase !== 'playing') return;

    // 有待确认技能时，点击棋盘取消确认
    if (skillConfirmTarget) {
      set({ skillConfirmTarget: null });
      return;
    }

    const piece = getPiece(board, pos);

    // 天线推子模式：点击可推的棋子执行推子
    // 星舰部署模式：点击范围内空格触发部署弹窗
    if (get().starshipDeployMode && selectedPos) {
      const selPiece = getPiece(board, selectedPos);
      if (selPiece && selPiece.type === 'S' && selPiece.owner === currentPlayer) {
        const dr = Math.abs(pos.row - selectedPos.row);
        const dc = Math.abs(pos.col - selectedPos.col);
        if (dr <= 4 && dc <= 4 && isEmpty(board, pos) && !getWhaleZones(board).has(`${pos.row},${pos.col}`)) {
          set({ starshipDeployTarget: pos });
          return;
        }
      }
      // 点击范围外取消部署
      set({ starshipDeployMode: false, starshipDeployTarget: null, selectedPos: null, legalMoves: [] });
      return;
    }

    if (antennaPushMode) {
      const target = antennaPushTargets.find(
        t => t.from.row === pos.row && t.from.col === pos.col
      );
      if (target) {
        get().executeAntennaPush(pos);
      } else {
        // 点击其他地方取消推子
        set({ antennaPushMode: false, antennaPushTargets: [], selectedPos: null, legalMoves: [], antennaPushPlayer: null });
      }
      return;
    }

    // 取消选中
    if (selectedPos && selectedPos.row === pos.row && selectedPos.col === pos.col) {
      set({ selectedPos: null, legalMoves: [], witchSkillMode: 'none' });
      return;
    }

    // ---- 女巫技能模式（支持所有技能：下毒/奶酪/献祭/自爆）----
    if (witchSkillMode !== 'none' && selectedPos) {
      const witchPiece = getPiece(board, selectedPos);
      if (witchPiece && (witchPiece.type === 'W' || witchPiece.type === 'IW') && witchPiece.owner === currentPlayer) {
        const dr = pos.row - selectedPos.row;
        const dc = pos.col - selectedPos.col;
        const inRange = Math.abs(dr) <= 1 && Math.abs(dc) <= 1 && (dr !== 0 || dc !== 0);
        if (!inRange) return;

        const doWitchSkill = (moveOverrides: Partial<Move> = {}) => {
          const move: Move = {
            from: selectedPos,
            to: selectedPos,
            isWitchSkill: 'poison',
            witchSkillTarget: pos,
            ...moveOverrides,
          };
          const newState = executeMoveWithClock(gameState, move);
          set({ gameState: newState, selectedPos: null, legalMoves: [], witchSkillMode: 'none', selectedCheeseType: 'CY', skillConfirmTarget: null, antennaPushMode: false, antennaPushTargets: [], clockRunning: true });
        };

        // 献祭：点击己方 Z 或 IZ（女巫/反女巫都适用）
        if (witchSkillMode === 'sacrifice') {
          const targetPiece = getPiece(board, pos);
          if (!targetPiece || targetPiece.owner !== currentPlayer) return;
          if (targetPiece.type !== 'Z' && targetPiece.type !== 'IZ') return;
          doWitchSkill({ isWitchSkill: 'sacrifice' });
          return;
        }

        // 以下技能都需要空格子
        if (!isEmpty(board, pos)) return;

        const whaleZones = getWhaleZones(board);

        // 下毒
        if (witchSkillMode === 'poison') {
          if (whaleZones.has(`${pos.row},${pos.col}`)) return;
          doWitchSkill({ isWitchSkill: 'poison' });
          return;
        }

        // 奶酪
        if (witchSkillMode === 'cheese') {
          if (whaleZones.has(`${pos.row},${pos.col}`)) return;
          if ((selectedCheeseType === 'CO' || selectedCheeseType === 'CK' || selectedCheeseType === 'CM') && (gameState.sacrificeCount?.[currentPlayer] || 0) <= 0) return;
          doWitchSkill({ isWitchSkill: 'make_cheese', cheeseType: selectedCheeseType });
          return;
        }

        // 自爆（不再需要点击目标格，通过确认弹窗处理）
        if (witchSkillMode === 'self_destruct') {
          return; // 自爆由 requestSelfDestruct 触发，不在此处理
        }
      }
      // 异常：选中棋子不是女巫/反女巫
      set({ selectedPos: null, legalMoves: [], witchSkillMode: 'none', selectedCheeseType: 'CY', skillConfirmTarget: null, antennaPushMode: false, antennaPushTargets: [] });
      return;
    }

    // 点击合法目标 → 走子
    if (selectedPos) {
      const isLegal = legalMoves.some(m => m.to.row === pos.row && m.to.col === pos.col);
      if (isLegal) {
        get().confirmMove(pos);
        return;
      }
    }

    // 选中己方棋子
    if (piece && piece.owner === currentPlayer) {
      if (witchSkillMode !== 'none' && (piece.type === 'W' || piece.type === 'IW')) {
        // 再次点击女巫取消技能模式（已在上面处理）
        set({ selectedPos: null, legalMoves: [], witchSkillMode: 'none' });
        return;
      }

      const moves = getLegalMoves(gameState, pos);
      set({ selectedPos: pos, legalMoves: moves, witchSkillMode: 'none' });
      return;
    }

    // 蓝奶酪控制：对手可操作被控制的那只老鼠
    if (piece && piece.type === 'M' && piece.owner !== currentPlayer &&
        gameState.blueCheeseControl === currentPlayer && gameState.blueCheeseMouseKey !== null) {
      const pKey = pieceKey(piece, pos);
      if (gameState.blueCheeseMouseKey === pKey) {
        const moves = getLegalMoves(gameState, pos);
        set({ selectedPos: pos, legalMoves: moves, witchSkillMode: 'none' });
        return;
      }
    }

    set({ selectedPos: null, legalMoves: [], witchSkillMode: 'none' });
  },

  confirmMove: (to: Position) => {
    const { gameState, selectedPos } = get();
    if (!selectedPos) return;

    const piece = getPiece(gameState.board, selectedPos);
    if (!piece) return;

    // 升变检测
    const needsPromo =
      pawnMustPromote(piece, to) ||
      elephantMustPromote(piece, to);

    if (needsPromo) {
      const options = piece.type === 'P' ? [...PAWN_PROMOTIONS] : [...ELEPHANT_PROMOTIONS];
      set({
        promoteChoice: { from: selectedPos, to, options },
        selectedPos: null,
        legalMoves: [],
      });
      return;
    }

    // 骷髅兵/反骷髅兵自动升变
    if (skeletonMustPromote(piece, to) || antiSkeletonMustPromote(piece, to)) {
      const move: Move = { from: selectedPos, to };
      const newState = executeMoveWithClock(gameState, move);
      set({ gameState: newState, selectedPos: null, legalMoves: [], clockRunning: true });
      return;
    }

    const move: Move = { from: selectedPos, to };
    const wasJump = isAntennaJump(selectedPos, to);
    const movedType = piece.type;
    const mover = piece.owner;
    const newState = executeMoveWithClock(gameState, move);

    // 只有「本次跳跃移动的那枚天线」触发丢子；其他棋子走子、天线平移均不触发。
    // 丢子是免费附加行动，不二次消耗回合。
    if (newState.phase === 'playing' && movedType === 'A' && wasJump && getPiece(newState.board, to)?.type === 'A') {
      const pushTargets = getAntennaPushTargets(newState.board, to, newState.poison)
        .filter(target => executeAntennaPush(newState, to, target.from, target.to, 'search'));
      if (pushTargets.length > 0) {
        set({
          gameState: newState,
          selectedPos: to,
          legalMoves: [],
          antennaPushMode: true,
          antennaPushTargets: pushTargets,
          antennaPushPlayer: mover,
          clockRunning: true,
        });
        return;
      }
    }

    // 规则文字只定义了“后可变为鸵鸟”，没有定义“鸵鸟变回皇后”，因此不再提供变回入口。
    set({ gameState: newState, selectedPos: null, legalMoves: [], clockRunning: true, ostrichRevertChoice: null });
  },

  // AI 走子：AI 已经完成升变选择，这里不再弹窗。
  applyAiMove: (move: Move) => {
    const { gameState, sessionPaused, antennaPushMode, editMode, recordOpen } = get();
    if (gameState.phase !== 'playing' || sessionPaused || antennaPushMode || editMode || recordOpen) return;
    const piece = getPiece(gameState.board, move.from);
    if (!piece) return;

    const needsPromotion = pawnMustPromote(piece, move.to) || elephantMustPromote(piece, move.to);
    const nextMove: Move = needsPromotion && !move.promoteTo
      ? { ...move, promoteTo: 'Q' }
      : move;
    const { throwAfterJump, ...primary } = nextMove;
    const checked = applyCommand(gameState, { kind: 'move', move: primary });
    if (!checked.ok) return;
    // 先按跳跃落点结算加时和时间币，再执行免费丢子。两个动作各有一条可撤销的棋谱。
    const timed = applyClockAfterMove(checked.state, gameState);
    const newState = throwAfterJump
      ? executeAntennaPush(timed, primary.to, throwAfterJump.from, throwAfterJump.to)
      : timed;
    if (!newState || (throwAfterJump && isCheck(newState.board, gameState.currentPlayer, newState.poison))) return;
    set({
      gameState: newState,
      selectedPos: null,
      legalMoves: [],
      witchSkillMode: 'none',
      selectedCheeseType: 'CY',
      skillConfirmTarget: null,
      antennaPushMode: false,
      antennaPushTargets: [],
      antennaPushPlayer: null,
      promoteChoice: null,
      ostrichRevertChoice: null,
      clockRunning: true,
    });
  },

  confirmPromotion: (type: PieceType) => {
    const { gameState, promoteChoice } = get();
    if (!promoteChoice) return;

    const move: Move = {
      from: promoteChoice.from,
      to: promoteChoice.to,
      promoteTo: type,
    };
    const newState = executeMoveWithClock(gameState, move);
    set({ gameState: newState, promoteChoice: null, clockRunning: true });
  },

  cancelPromotion: () => {
    set({ promoteChoice: null, selectedPos: null, legalMoves: [] });
  },

  undoLastMove: () => {
    const { gameState } = get();
    const undone = undoMove(gameState);
    if (undone) {
      set({ gameState: undone, selectedPos: null, legalMoves: [], witchSkillMode: 'none', selectedCheeseType: 'CY', skillConfirmTarget: null, antennaPushMode: false, antennaPushTargets: [], antennaPushPlayer: null, editError: null, clockRunning: false });
    }
  },

  setWitchSkillMode: (mode) => {
    const { selectedPos, gameState } = get();
    // 确保当前选中的是己方女巫/反女巫
    if (mode !== 'none' && selectedPos) {
      const piece = getPiece(gameState.board, selectedPos);
      if (!piece || piece.owner !== gameState.currentPlayer) {
        set({ witchSkillMode: 'none', legalMoves: [] });
        return;
      }
      // W 和 IW 都可以使用全部技能
      if (piece.type !== 'W' && piece.type !== 'IW') {
        set({ witchSkillMode: 'none', legalMoves: [] });
        return;
      }
    }
    set({ witchSkillMode: mode, selectedCheeseType: 'CY', skillConfirmTarget: null, legalMoves: [], antennaPushMode: false, antennaPushTargets: [] });
  },

  setCheeseType: (type: CheeseType) => {
    const { selectedPos, gameState } = get();
    if (!selectedPos) return;
    const piece = getPiece(gameState.board, selectedPos);
    if (!piece || (piece.type !== 'W' && piece.type !== 'IW') || piece.owner !== gameState.currentPlayer) return;
    set({ witchSkillMode: 'cheese', selectedCheeseType: type, skillConfirmTarget: null, legalMoves: [], antennaPushMode: false, antennaPushTargets: [] });
  },

  confirmSkill: () => {
    const { gameState, selectedPos } = get();
    if (!selectedPos) return;
    const piece = getPiece(gameState.board, selectedPos);
    if (!piece || (piece.type !== 'W' && piece.type !== 'IW')) { set({ skillConfirmTarget: null }); return; }
    // 自爆固定以女巫位置为基准
    const move: Move = {
      from: selectedPos,
      to: selectedPos,
      isWitchSkill: 'self_destruct',
    };
    const newState = executeMoveWithClock(gameState, move);
    set({
      gameState: newState,
      selectedPos: null,
      legalMoves: [],
      witchSkillMode: 'none',
      selectedCheeseType: 'CY',
      antennaPushMode: false,
      antennaPushTargets: [],
      antennaPushPlayer: null,
      skillConfirmTarget: null,
      clockRunning: true,
    });
  },

  cancelSkill: () => {
    set({ skillConfirmTarget: null });
  },

  requestSelfDestruct: () => {
    const { selectedPos, gameState } = get();
    if (!selectedPos) return;
    const piece = getPiece(gameState.board, selectedPos);
    if (!piece || (piece.type !== 'W' && piece.type !== 'IW') || piece.owner !== gameState.currentPlayer) return;
    const board = gameState.board;
    // 与引擎一致：左右各放一个，有空就放（单侧可爆）。仅当两侧都越界才拒绝。
    const leftPos = { row: selectedPos.row, col: selectedPos.col - 1 };
    const rightPos = { row: selectedPos.row, col: selectedPos.col + 1 };
    const leftIn = inBounds(leftPos);
    const rightIn = inBounds(rightPos);
    if (!leftIn && !rightIn) return;
    const whaleZones = getWhaleZones(board);
    const leftOk = leftIn && isEmpty(board, leftPos) && !whaleZones.has(`${leftPos.row},${leftPos.col}`);
    const rightOk = rightIn && isEmpty(board, rightPos) && !whaleZones.has(`${rightPos.row},${rightPos.col}`);
    // 即使两侧都被堵，变身本身仍生效（引擎会执行 W->Z），允许弹窗确认
    void leftOk;
    void rightOk;
    set({ skillConfirmTarget: selectedPos });
  },

  executeWitchSkill: (pos: Position) => {
    const { gameState, witchSkillMode, selectedPos, selectedCheeseType } = get();
    if (witchSkillMode === 'none' || !selectedPos) return;

    const modeMap: Record<string, Move['isWitchSkill']> = {
      poison: 'poison',
      cheese: 'make_cheese',
      sacrifice: 'sacrifice',
      self_destruct: 'self_destruct',
    };
    const move: Move = {
      from: selectedPos,
      to: selectedPos,
      isWitchSkill: modeMap[witchSkillMode] || 'poison',
      witchSkillTarget: pos,
      cheeseType: witchSkillMode === 'cheese' ? selectedCheeseType : undefined,
    };
    const newState = executeMoveWithClock(gameState, move);
    set({
      gameState: newState,
      witchSkillMode: 'none',
      selectedCheeseType: 'CY',
      selectedPos: null,
      legalMoves: [],
      antennaPushMode: false,
      antennaPushTargets: [],
      skillConfirmTarget: null,
      clockRunning: true,
    });
  },

  transformQueen: () => {
    const { gameState, selectedPos } = get();
    if (!selectedPos) return;
    const piece = getPiece(gameState.board, selectedPos);
    if (!piece || piece.type !== 'Q' || piece.owner !== gameState.currentPlayer) return;

    const move: Move = {
      from: selectedPos,
      to: selectedPos,
      isQueenToOstrich: true,
    };
    const newState = executeMoveWithClock(gameState, move);
    set({ gameState: newState, selectedPos: null, legalMoves: [], witchSkillMode: 'none', skillConfirmTarget: null, antennaPushMode: false, antennaPushTargets: [], antennaPushPlayer: null, clockRunning: true });
  },

  executeAntennaPush: (from: Position) => {
    const { gameState, antennaPushTargets, selectedPos } = get();
    const target = antennaPushTargets.find(
      t => t.from.row === from.row && t.from.col === from.col
    );
    if (!target || !selectedPos) return;
    // 几何校验、带毒搬运、被控老鼠键跟随、吃王判胜与历史记录统一在引擎里完成
    const next = executeAntennaPush(gameState, selectedPos, target.from, target.to);
    if (!next) return;

    set({
      gameState: next,
      antennaPushMode: false,
      antennaPushTargets: [],
      antennaPushPlayer: null,
      skillConfirmTarget: null,
      selectedPos: null,
      legalMoves: [],
      clockRunning: true,
    });
  },

  executeDecrypt: () => {
    const { gameState } = get();
    if (gameState.decryptionActive) return;
    if (!canDecrypt(gameState.board, gameState.currentPlayer, gameState.poison)) return;

    const move: Move = {
      from: { row: -1, col: -1 },
      to: { row: -1, col: -1 },
      isDecryption: true,
    };
    const newState = executeMoveWithClock(gameState, move);
    set({ gameState: newState, selectedPos: null, legalMoves: [], skillConfirmTarget: null, antennaPushMode: false, antennaPushTargets: [], clockRunning: true });
  },

  confirmOstrichRevert: () => {
    const { gameState, ostrichRevertChoice } = get();
    if (!ostrichRevertChoice) return;

    const move: Move = {
      from: ostrichRevertChoice.pos,
      to: ostrichRevertChoice.pos,
      isOstrichToQueen: true,
    };
    const newState = executeMoveWithClock(gameState, move);
    set({ gameState: newState, ostrichRevertChoice: null, clockRunning: true });
  },

  cancelOstrichRevert: () => {
    set({ ostrichRevertChoice: null });
  },

  synthesizeStarship: () => {
    const { gameState, selectedPos } = get();
    if (!selectedPos) return;
    const piece = getPiece(gameState.board, selectedPos);
    if (!piece || piece.type !== 'U' || piece.owner !== gameState.currentPlayer) return;
    if (!canSynthesizeStarship(gameState.board, gameState.currentPlayer)) return;

    const move: Move = {
      from: selectedPos,
      to: selectedPos,
      isSpacemanToStarship: true,
    };
    const newState = executeMoveWithClock(gameState, move);
    set({ gameState: newState, selectedPos: null, legalMoves: [], witchSkillMode: 'none', skillConfirmTarget: null, antennaPushMode: false, antennaPushTargets: [], antennaPushPlayer: null, starshipDeployMode: false, starshipDeployTarget: null, clockRunning: true });
  },

  setStarshipDeployMode: (mode: boolean) => {
    const { selectedPos, gameState } = get();
    if (mode && selectedPos) {
      const piece = getPiece(gameState.board, selectedPos);
      if (piece && piece.type === 'S' && piece.owner === gameState.currentPlayer) {
        set({ starshipDeployMode: true, legalMoves: [], witchSkillMode: 'none', antennaPushMode: false, antennaPushTargets: [], antennaPushPlayer: null, skillConfirmTarget: null });
        return;
      }
    }
    set({ starshipDeployMode: false, starshipDeployTarget: null });
  },

  confirmStarshipDeploy: (type: PieceType) => {
    const { gameState, selectedPos, starshipDeployTarget } = get();
    if (!selectedPos || !starshipDeployTarget) return;
    const piece = getPiece(gameState.board, selectedPos);
    if (!piece || piece.type !== 'S') return;
    // 兔子只能由变形奶酪产生，不能通过星舰直接部署。
    if ((['K', 'G', 'U', 'S', 'X', 'RB'] as PieceType[]).includes(type)) return;
    if (getWhaleZones(gameState.board).has(`${starshipDeployTarget.row},${starshipDeployTarget.col}`)) return;

    const move: Move = {
      from: selectedPos,
      to: starshipDeployTarget,
      isStarshipDeploy: true,
      starshipDeployType: type,
    };
    const newState = executeMoveWithClock(gameState, move);
    set({ gameState: newState, selectedPos: null, legalMoves: [], starshipDeployMode: false, starshipDeployTarget: null, clockRunning: true });
  },

  // ── 棋盘编辑 ──

  setEditMode: (on: boolean) => {
    const { gameStarted, gameState, sessionPaused } = get();
    if (!gameStarted) return;
    // 编辑期间冻结棋钟；退出后仅在对局进行中重新走表
    set({
      editMode: on,
      editError: null,
      selectedPos: null,
      legalMoves: [],
      witchSkillMode: 'none',
      antennaPushMode: false,
      antennaPushTargets: [],
      antennaPushPlayer: null,
      skillConfirmTarget: null,
      starshipDeployMode: false,
      starshipDeployTarget: null,
      promoteChoice: null,
      clockRunning: on ? false : (gameState.phase === 'playing' && !sessionPaused),
    });
  },

  setEditCell: (cell: CellContent) => set({ editCell: cell, editError: null }),

  clearEditError: () => set({ editError: null }),

  /** 画笔落子：画笔为 null = 擦除；有内容 = 先擦后放（占用格记为 DEC + INC） */
  editCellAt: (pos: Position) => {
    const { gameState, editMode, editCell } = get();
    if (!editMode) return;
    const occupied = gameState.board[pos.row][pos.col] !== null;
    const ops: EditOp[] = [];
    if (occupied) ops.push({ op: 'DEC' as const, pos });
    if (editCell !== null) ops.push({ op: 'INC' as const, pos, cell: editCell });
    if (ops.length === 0) return;
    const result = applyEditOps(gameState, ops);
    if (!result.ok) { set({ editError: result.error }); return; }
    set({ gameState: result.state, editError: null });
  },

  clearBoardEdit: () => {
    const { gameState, editMode } = get();
    if (!editMode) return;
    const result = applyEditOps(gameState, [{ op: 'CLR' }]);
    set(result.ok ? { gameState: result.state, editError: null } : { editError: result.error });
  },

  /**
   * 指令台：解析一行/多行【…】指令并执行。连续的编辑指令合并为一批（一条历史），
   * 对局行动逐条执行并走棋钟后处理；任一条出错即停，返回该条错误。
   */
  applyConsoleText: (text: string) => {
    const { gameState } = get();
    const cmds: RecordCommand[] = [];
    for (const line of text.split(/\r?\n/)) {
      for (const token of extractTokens(line)) {
        const parsed = parseNotation(token);
        if (!parsed.ok) { set({ editError: { code: parsed.code, param: parsed.param } }); return; }
        cmds.push(parsed.cmd);
      }
    }
    if (cmds.length === 0) { set({ editError: { code: 'BAD_ARGS' } }); return; }

    let state = gameState;
    let i = 0;
    while (i < cmds.length) {
      if (cmds[i].kind === 'edit') {
        const batch: EditOp[] = [];
        while (i < cmds.length) {
          const c = cmds[i];
          if (c.kind !== 'edit') break;
          batch.push(c.op);
          i++;
        }
        const r = applyEditOps(state, batch);
        if (!r.ok) { set({ editError: r.error }); return; }
        state = r.state;
      } else {
        const r = applyCommand(state, cmds[i]);
        if (!r.ok) { set({ editError: { code: r.code, param: r.param } }); return; }
        state = applyClockAfterMove(r.state, state);
        i++;
      }
    }
    set({
      gameState: state,
      editError: null,
      selectedPos: null,
      legalMoves: [],
      witchSkillMode: 'none',
      antennaPushMode: false,
      antennaPushTargets: [],
      antennaPushPlayer: null,
      skillConfirmTarget: null,
      starshipDeployMode: false,
      starshipDeployTarget: null,
      clockRunning: get().editMode ? false : (state.phase === 'playing' && !get().sessionPaused),
    });
  },

  // ── 棋谱 ──

  setRecordOpen: (open: boolean) => set({ recordOpen: open }),

  clearReplayError: () => set({ replayError: null, replayApplied: null }),

  /** 从初始局面回放整份棋谱；棋钟归零不走表，回合上限与棋钟预设沿用当前设置 */
  replayText: (text: string) => {
    const { gameState, editMode } = get();
    const initial = createInitialState();
    const start: GameState = {
      ...initial,
      maxRoundsEnabled: gameState.maxRoundsEnabled,
      maxRounds: gameState.maxRounds,
      clockConfigId: gameState.clockConfigId,
    };
    const result = replayRecord(start, text.split(/\r?\n/));
    if (!result.ok) {
      set({
        replayError: { code: result.code, param: result.param, line: result.line, applied: result.applied },
        replayApplied: result.applied,
      });
      return;
    }
    set({
      gameState: result.state,
      replayError: null,
      replayApplied: result.applied,
      editError: null,
      selectedPos: null,
      legalMoves: [],
      witchSkillMode: 'none',
      antennaPushMode: false,
      antennaPushTargets: [],
      antennaPushPlayer: null,
      skillConfirmTarget: null,
      starshipDeployMode: false,
      starshipDeployTarget: null,
      gameStarted: true,
      clockRunning: !editMode && result.state.phase === 'playing' && !get().sessionPaused,
    });
  },
}));

// ── 外壳事件订阅（仅复合象棋，按 gameId 过滤，不影响其它游戏）──
// nc-game-session-state：外壳暂停遮罩 → 暂停冻结双方棋钟，恢复继续走表。
// nc-game-restart：外壳「重新开始」→ 复位棋盘 / 时钟 / 历史 / 技能状态。
if (typeof window !== 'undefined') {
  window.addEventListener('nc-game-session-state', (event) => {
    const detail = (event as CustomEvent<{ gameId?: string; paused?: boolean }>).detail;
    if (detail?.gameId !== 'compound-chess') return;
    useChessStore.getState().setSessionPaused(Boolean(detail.paused));
  });
  window.addEventListener('nc-game-restart', (event) => {
    const detail = (event as CustomEvent<{ gameId?: string }>).detail;
    if (detail?.gameId !== 'compound-chess') return;
    useChessStore.getState().resetGame();
  });
}
