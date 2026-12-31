// ============================================================
// 概率三子棋 — Zustand 状态管理
// ============================================================

import { create } from 'zustand';
import { createDiceStream } from '@/game/ttt3/probGen';
import { captureFrame, type TTTFrame } from '@/game/ttt3/record';
import { aiDecideAction, type AIAction } from '@/game/ttt3/ai';
import type { TTT3GameState, TTT3Player, Skill, Profession } from '@/game/ttt3/types';
import { Skill as SkillEnum } from '@/game/ttt3/types';
import {
  createInitialState,
  startOfTurn,
  placePiece,
  endTurn,
  applySkill,
  buyProfession,
  forgetProfession,
  matthewShift,
  parseMoveInput,
  handleGridRewriteKey,
  getOverloadRate,
  findStallReason,
} from '@/game/ttt3/engine';

function appendActionLog(state: TTT3GameState, message?: string): TTT3GameState {
  if (!message) return state;
  return { ...state, actionLog: [...state.actionLog.slice(-99), message] };
}

interface TTT3Store {
  // 游戏状态
  gameState: TTT3GameState;
  frames: TTTFrame[];
  phase: 'menu' | 'playing' | 'ended';

  // 设置
  controllerO: number;
  controllerX: number;
  setControllerO: (v: number) => void;
  setControllerX: (v: number) => void;

  // 游戏控制
  startGame: () => void;
  resetGame: () => void;
  restartWithSameSettings: () => void;

  // 落子
  makeMove: (logicalPos: number) => void;
  advanceAi: (expected: TTT3GameState, action?: AIAction) => void;
  paused: boolean;
  delay: number;
  setPaused: (v: boolean) => void;
  setDelay: (v: number) => void;

  // 技能
  activeSkill: Skill | null;
  setActiveSkill: (skill: Skill | null) => void;
  executeSkill: (skill: Skill, params?: Record<string, unknown>) => void;

  // 职业
  showProfShop: boolean;
  setShowProfShop: (v: boolean) => void;
  buyProf: (prof: Profession, snatch?: boolean) => void;
  forgetProf: (index: number) => void;

  // Matthew Shift
  matthewShiftCells: [number, number] | null;
  setMatthewShiftCells: (cells: [number, number] | null) => void;
  executeMatthewShift: () => void;

  // 跳过回合
  skipTurn: () => void;

  // 信息过载视觉效果
  getOverloadRateForPlayer: (player: TTT3Player) => number;

  // 工具
  isHumanTurn: () => boolean;
  getControllerLabel: (player: TTT3Player) => string;

  // 软锁检测：双方均无合法行动时返回可读原因，否则 null
  getStallReason: () => string | null;
}

export const createTTT3Store = (seed?: number) => create<TTT3Store>((commit, get) => {
  const roll = seed === undefined ? <T>(op: () => T) => op() : createDiceStream(seed);
  function set(patch: Partial<TTT3Store>) {
    const next = patch.gameState;
    const before = get();
    if (next && next !== before.gameState) {
      if (patch.phase === 'menu') patch.frames = [];
      else if (!patch.frames) patch.frames = [...before.frames.slice(-499), captureFrame(next, before.gameState)];
    }
    commit(patch);
  }
  return {
    frames: [],
    gameState: createInitialState(0, 0, Array(9).fill(0)),
    phase: 'menu',
    controllerO: 0,
    controllerX: 3,
    paused: false,
    delay: 850,
    setPaused: paused => set({ paused }),
    setDelay: delay => set({ delay }),
    activeSkill: null,
    showProfShop: false,
    matthewShiftCells: null,

    setControllerO: (v) => set({ controllerO: v }),
    setControllerX: (v) => set({ controllerX: v }),

    startGame: () => {
      const { controllerO, controllerX } = get();
      const initial = roll(() => createInitialState(controllerO, controllerX));
      initial.phase = 'playing';

      // 开始第一个回合
      const afterStart = startOfTurn(initial, 0);

      set({
        gameState: afterStart,
        frames: [captureFrame(afterStart)],
        phase: 'playing',
        paused: false,
        activeSkill: null,
        showProfShop: false,
        matthewShiftCells: null,
      });
    },

    resetGame: () => {
      set({
        gameState: createInitialState(0, 0, Array(9).fill(0)),
        phase: 'menu',
        activeSkill: null,
        showProfShop: false,
        matthewShiftCells: null,
      });
    },

    restartWithSameSettings: () => {
      const { controllerO, controllerX } = get();
      const initial = roll(() => createInitialState(controllerO, controllerX));
      initial.phase = 'playing';
      initial.playerOWins = get().gameState.playerOWins;
      initial.playerXWins = get().gameState.playerXWins;
      const afterStart = startOfTurn(initial, 0);
      set({
        gameState: afterStart,
        frames: [captureFrame(afterStart)],
        phase: 'playing',
        paused: false,
        activeSkill: null,
        showProfShop: false,
        matthewShiftCells: null,
      });
    },

    advanceAi: (expected, ready) => {
      const live = get();
      const state = live.gameState;
      if (state !== expected) return;
      const player = state.currentPlayer;
      const level = player === 0 ? state.controllerO : state.controllerX;
      if (live.phase !== 'playing' || state.phase !== 'playing' || level < 1 || level > 5 || findStallReason(state)) return;
      const action = ready ?? roll(() => aiDecideAction(state, player, level));
      if (action.type === 'key' && action.key !== undefined) live.makeMove(action.key);
      else if (action.type === 'move' && action.move !== undefined) live.makeMove(action.move);
      else if (action.type === 'skill' && action.skill !== undefined) live.executeSkill(action.skill, action.params);
      else if (action.type === 'buy_prof' && action.prof !== undefined) live.buyProf(action.prof, action.snatch);
      else if (action.type === 'pass') live.skipTurn();
    },

    makeMove: (logicalPos) => {
      const { gameState } = get();
      if (gameState.phase !== 'playing') return;

      const player = gameState.currentPlayer;

      // Grid Rewrite 封锁期间：logicalPos 是键盘数字索引（0-8）
      if (gameState.gridRewriteActive[player]) {
        const keyIndex = logicalPos;
        if (keyIndex < 0 || keyIndex > 8) return;
        if (gameState.gridRewriteKeysUsed[player][keyIndex]) return;

        const { state: afterKey, canPlace, physicalPos } = handleGridRewriteKey(gameState, player, keyIndex);

        if (!canPlace) {
          // 免费解锁，回合继续
          set({ gameState: afterKey });
          return;
        }

        // 可以落子 → 解锁 + 落子
        const result = roll(() => placePiece(afterKey, player, physicalPos));
        const resultState = appendActionLog(result.state, result.log);
        if (result.gamblerRetry) {
          // 赌徒重试，回合不结束，玩家重新选择位置
          set({ gameState: resultState, activeSkill: null });
          return;
        }
        const afterTurn = roll(() => endTurn(resultState));
        const isEnded = afterTurn.phase !== 'playing';
        set({ gameState: afterTurn, activeSkill: null, phase: isEnded ? 'ended' : 'playing' });
        return;
      }

      // 正常落子
      const physicalPos = parseMoveInput(logicalPos);
      if (physicalPos < 0 || physicalPos > 8) return;
      if (gameState.board[physicalPos] !== 0) return;
      if (gameState.spatialSealPos === physicalPos) return;
      if (gameState.mindMaze[player] > 0) {
        const allowed = gameState.mazeAllowed[player];
        if (allowed && !allowed.includes(physicalPos)) return;
      }

      const result = roll(() => placePiece(gameState, player, physicalPos));
      const resultState = appendActionLog(result.state, result.log);
      if (result.gamblerRetry) {
        // 赌徒重试，回合不结束，玩家重新选择位置
        set({ gameState: resultState, activeSkill: null });
        return;
      }
      // 结束回合（胜负检查在 endTurn 中统一处理）
      const afterTurn = roll(() => endTurn(resultState));
      const isEnded = afterTurn.phase !== 'playing';
      set({ gameState: afterTurn, activeSkill: null, phase: isEnded ? 'ended' : 'playing' });
    },

    setActiveSkill: (skill) => set({ activeSkill: skill }),

    executeSkill: (skill, params) => {
      const { gameState } = get();
      if (gameState.phase !== 'playing') return;

      const player = gameState.currentPlayer;
      const result = roll(() => applySkill(gameState, skill, player, params));
      const resultState = appendActionLog(result.state, result.log);

      if (!result.success) {
        set({ gameState: resultState });
        return;
      }

      // 结束回合的技能
      const turnEndingSkills = [
        SkillEnum.SP_SIPHON,
        SkillEnum.SKIP_PROTOCOL,
        SkillEnum.CAPACITOR,
      ];

      if ((turnEndingSkills as number[]).includes(skill)) {
        const afterTurn = roll(() => endTurn(resultState));
        const isEnded = afterTurn.phase !== 'playing';
        set({ gameState: afterTurn, activeSkill: null, phase: isEnded ? 'ended' : 'playing' });
        return;
      }

      set({ gameState: resultState, activeSkill: null });
    },

    setShowProfShop: (v) => set({ showProfShop: v }),

    buyProf: (prof, snatch = false) => {
      const { gameState } = get();
      const player = gameState.currentPlayer;
      const result = roll(() => buyProfession(gameState, player, prof, snatch));
      if (result.success) {
        set({ gameState: appendActionLog(result.state, result.log), showProfShop: false });
      }
    },

    forgetProf: (index) => {
      const { gameState } = get();
      const player = gameState.currentPlayer;
      const result = forgetProfession(gameState, player, index);
      if (result.success) {
        set({ gameState: appendActionLog(result.state, result.log) });
      }
    },

    setMatthewShiftCells: (cells) => set({ matthewShiftCells: cells }),

    executeMatthewShift: () => {
      const { gameState, matthewShiftCells } = get();
      if (!matthewShiftCells) return;
      const player = gameState.currentPlayer;
      const result = matthewShift(gameState, player, matthewShiftCells[0], matthewShiftCells[1]);
      if (result.success) {
        set({ gameState: appendActionLog(result.state, result.log), matthewShiftCells: null });
      }
    },

    skipTurn: () => {
      const { gameState } = get();
      if (gameState.phase !== 'playing') return;
      const player = gameState.currentPlayer;

      // 如果被惩罚，直接结束回合，不使用 Skip Protocol
      if (gameState.skipPunishTurns[player] > 0) {
        const afterTurn = roll(() => endTurn(gameState));
        set({ gameState: afterTurn });
        return;
      }

      // Skip Protocol 逻辑：如果本回合还没用过 Skip Protocol
      if (gameState.skillUsedTurn[player][SkillEnum.SKIP_PROTOCOL]) {
        // 已用过，只是跳过
        const afterTurn = roll(() => endTurn(gameState));
        set({ gameState: afterTurn });
        return;
      }

      // 尝试使用 Skip Protocol
      const result = applySkill(gameState, SkillEnum.SKIP_PROTOCOL, player);
      const afterTurn = roll(() => endTurn(appendActionLog(result.state, result.log)));
      set({ gameState: afterTurn });
    },

    getOverloadRateForPlayer: (player) => {
      const { gameState } = get();
      const opp = 1 - player as TTT3Player;
      return gameState.infoOverload[player]
        ? getOverloadRate(gameState.infoOverloadUses[opp])
        : 0;
    },

    isHumanTurn: () => {
      const { gameState } = get();
      return (gameState.currentPlayer === 0 ? gameState.controllerO : gameState.controllerX) === 0;
    },

    getControllerLabel: (player) => {
      const { gameState } = get();
      const ctrl = player === 0 ? gameState.controllerO : gameState.controllerX;
      if (ctrl === 0) return '玩家';
      return `AI Lv${ctrl}`;
    },

    getStallReason: () => findStallReason(get().gameState),
  };
});

export const useTTT3Store = createTTT3Store();
