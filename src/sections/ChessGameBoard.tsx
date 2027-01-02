import { useCallback, useContext, useEffect, useState } from 'react';
import './chessGameBoard.css';
import { chessPieces } from '@/data/chess';
import { ChessPieceIcon } from './ChessPieceIcon';
import { ChessDisplay, displayModes, saveDisplay, type DisplayMode } from './chessDisplay';
import { shortNames } from '@/game/chess/glyphs';
import { getLocale } from '@/lib/i18n';
import { L } from '@/lib/translations/manual';

import { AnimatePresence, motion } from 'framer-motion';
import { Play, RotateCcw, Undo2, Pencil, ScrollText } from 'lucide-react';
import { pieceTierColorMap } from '@/lib/highlightUtils';
import { confirmAction } from '@/lib/confirmAction';
import { useChessStore } from '@/stores/chessStore';
import type { CheeseType, PieceType, Player } from '@/game/chess/types';
import { BOARD_SIZE, POISON_IMMUNE, CRITICAL_PIECES } from '@/game/chess/types';
import { boardPopulation, exchangeValue } from '@/game/chess/evaluation';
import { getPiece, coordName, pieceKey } from '@/game/chess/board';
import { canDecrypt, getNonCriticalVariety, inheritedPoisonAt, isPoisonedRemoved } from '@/game/chess/rules';
import { materialTier, palette, tierName } from '@/game/chess/tier';
import { ChessColorKey, PoisonBadge } from './ChessTierSheet';
import { CATEGORY_ORDER, CLOCK_PRESETS } from '@/game/chess/clockPresets';
import { formatClock, formatDuration, formatSignedClock, doseEffect } from './chessRulesModel';
import { ChessEditPanel, ChessRecordPanel } from './ChessRecordPanels';
import { AiDifficultyPicker } from '@/components/AiDifficultyPicker';
import { requestChessMove } from '@/game/chess/requestMove';
import { entryToNotation } from '@/game/chess/record';
import { isCheck } from '@/game/chess/engine';
import { DEFAULT_AI_DIFFICULTY, normalizeAiDifficulty, type AiDifficultyLevel } from '@/game/ai/difficulty';

export function ChessGameBoard({ active = true, onDisplay }: {
  active?: boolean;
  onDisplay: (mode: DisplayMode) => void;
}) {
  const {
    gameState, gameStarted, selectedPos, legalMoves,
    promoteChoice, witchSkillMode, selectedCheeseType, startGame, resetGame,
    selectCell, confirmPromotion, undoLastMove,
    setWitchSkillMode, setCheeseType, transformQueen, executeDecrypt,
    skillConfirmTarget, confirmSkill, cancelSkill, requestSelfDestruct,
    antennaPushMode, antennaPushTargets, antennaPushPlayer,
    ostrichRevertChoice, confirmOstrichRevert, cancelOstrichRevert,
    starshipDeployMode, starshipDeployTarget, setStarshipDeployMode, confirmStarshipDeploy, synthesizeStarship,
    sessionPaused, clockRunning, tick, setClockConfig, setMaxRoundsEnabled, setMaxRounds,
    editMode, recordOpen, setEditMode, setRecordOpen, editCellAt,
  } = useChessStore();

  const { board, currentPlayer, phase, moveCount, poison, clock, maxRoundsEnabled, maxRounds } = gameState;

  const en = getLocale() === 'en';
  const display = useContext(ChessDisplay);
  const showChinese = display === 'chinese';
  const icons = display === 'icons';
  const displayLabels = en ? ['Icons', 'Chinese pieces', 'Letters'] : ['图标棋子', '中文棋子', '字母棋子'];
  const [opponentMode, setOpponentMode] = useState<'ai' | 'human'>('ai');
  const [aiLevel, setAiLevel] = useState<AiDifficultyLevel>(DEFAULT_AI_DIFFICULTY);
  const aiEnabled = opponentMode === 'ai';
  const aiColor: Player = 'black';
  const isAiTurn = active && !sessionPaused && !editMode && !recordOpen && !antennaPushMode &&
    aiEnabled && gameStarted && phase === 'playing' && currentPlayer === aiColor;
  const lastEntry = gameState.history.at(-1);
  const previousMove = lastEntry && !lastEntry.move.isEdit && !lastEntry.move.isDecryption ? lastEntry.move : null;

  // 棋钟的 tick 会更新 state，但不会更换 board。仅在局面改变时重新开始计算。
  useEffect(() => {
    if (!isAiTurn) return;
    const position = useChessStore.getState().gameState;
    return requestChessMove(position, aiLevel, result => {
      const live = useChessStore.getState();
      if (!result || !live.gameStarted || live.sessionPaused || live.editMode || live.recordOpen || live.antennaPushMode ||
        live.gameState.board !== position.board || live.gameState.phase !== 'playing' ||
        live.gameState.currentPlayer !== aiColor) return;
      live.applyAiMove(result.move);
    });
  }, [isAiTurn, aiColor, aiLevel, board, moveCount]);

  const undoTurn = () => {
    undoLastMove();
    if (!aiEnabled || editMode || recordOpen || lastEntry?.move.isEdit) return;
    // 连走与天线推子不一定正好两手，撤回到上一次可以由玩家决策的局面。
    let live = useChessStore.getState();
    while (live.gameState.currentPlayer === aiColor && live.gameState.history.length &&
      !live.gameState.history.at(-1)?.move.isEdit) {
      live.undoLastMove();
      live = useChessStore.getState();
    }
  };

  const preset = gameState.clockConfigId ? (CLOCK_PRESETS.find(p => p.id === gameState.clockConfigId) ?? null) : null;
  const currentRound = Math.floor(moveCount / 2) + 1;

  // 棋钟 tick —— 每秒一次
  useEffect(() => {
    if (!active || !clockRunning || phase !== 'playing') return;
    const interval = setInterval(() => { tick(); }, 1000);
    return () => clearInterval(interval);
  }, [active, clockRunning, phase, tick]);

  // Pool 模式宽限重置 per-move
  useEffect(() => {
    if (preset?.entropyType === 'pool' && phase === 'playing') {
      // 切换回合时重置 perMoveMs
      // 这个由 tick 处理，此处预留
    }
  }, [currentPlayer, preset, phase]);

  const handleCellClick = useCallback((row: number, col: number) => {
    if (sessionPaused) return;
    if (editMode) {
      editCellAt({ row, col });
      return;
    }
    // AI 回合时锁住棋盘，避免玩家替 AI 走子。
    if (aiEnabled && !antennaPushMode && currentPlayer === aiColor && phase === 'playing') return;
    selectCell({ row, col });
  }, [selectCell, editMode, editCellAt, aiEnabled, sessionPaused, antennaPushMode, currentPlayer, aiColor, phase]);

  // 编辑模式 / 棋谱打开时在格子角落显示坐标，方便对照记法
  const showCoords = gameStarted && (editMode || recordOpen);

  if (!active) return null;

  const legalSet = new Set(legalMoves.map(m => `${m.to.row},${m.to.col}`));
  const captureSet = new Set(legalMoves.filter(m => m.isCapture).map(m => `${m.to.row},${m.to.col}`));
  // 推子目标：推子来源位置（玩家点棋子本身即可推）
  const pushFromSet = new Set(antennaPushTargets.map(t => `${t.from.row},${t.from.col}`));
  const pushToSet = new Set(antennaPushTargets.map(t => `${t.to.row},${t.to.col}`));

  // Color is tied to health, never to the number of pieces remaining.
  const population = boardPopulation(gameState);

  const getPieceLabel = (piece: ReturnType<typeof getPiece>): string => {
    if (!piece || typeof piece !== 'object' || !('type' in piece)) return '';
    const p = piece as { type: string; owner: Player };
    return p.owner === 'white' ? p.type : p.type.toLowerCase();
  };

  const boardStatusLabel = !gameStarted
    ? '尚未开始'
    : phase === 'playing'
      ? `轮到${currentPlayer === 'white' ? '白方' : '黑方'}走子`
      : phase === 'white_wins'
        ? '白方获胜'
        : phase === 'black_wins'
          ? '黑方获胜'
          : '和棋';

  const cellSize = 'min(calc((100cqw - 22px) / 12), 44px)';
  const clockChoice = CLOCK_PRESETS.find(p => p.id === (gameState.clockConfigId ?? 15))!;
  const selectedPiece = selectedPos && getPiece(board, selectedPos);
  const selectedDose = selectedPiece && selectedPos && !POISON_IMMUNE.includes(selectedPiece.type)
    ? poison[pieceKey(selectedPiece,selectedPos)] || 0 : 0;
  const rank = selectedPiece && materialTier(selectedPiece.type,exchangeValue(selectedPiece.type,selectedDose));
  const selectedInfo = selectedPiece && chessPieces.find(p => p.letter === selectedPiece.type);
  const fatalSquares = new Set<string>();
  if (selectedPiece?.type === 'G' && selectedDose && phase === 'playing' && !editMode) {
    for (const { to } of legalMoves) {
      const extra = board[to.row][to.col] === 'poison'
        ? 1 : inheritedPoisonAt(getPiece(board,to),to,poison);
      if (isPoisonedRemoved(selectedPiece, selectedDose + extra)) fatalSquares.add(coordName(to));
    }
  }
  const poisonWarning = en ? 'Catgirl reaches 7 poison levels. You lose immediately.' : '猫娘中毒达到 7 层，立即判负。';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="chess-play-area space-y-4"
    >
      {/* 对手设置（开局前） */}
      {!gameStarted && (
        <div className="rounded-xl border border-nc-violet/15 bg-nc-bg-secondary/60 p-3 space-y-3">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="text-xs text-nc-text-secondary font-medium">{L("对手")}</div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setOpponentMode('ai')}
                aria-pressed={opponentMode === 'ai'}
                className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-all ${
                  opponentMode === 'ai'
                    ? 'bg-nc-violet/25 text-nc-violet border-nc-violet/45'
                    : 'bg-nc-bg-tertiary text-nc-text-secondary border-transparent hover:border-nc-violet/20'
                }`}
              >
                {L("人机对战")}{opponentMode === 'ai' ? ` · AI ${normalizeAiDifficulty(aiLevel)}档` : ''}
              </button>
              <button
                type="button"
                onClick={() => setOpponentMode('human')}
                aria-pressed={opponentMode === 'human'}
                className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-all ${
                  opponentMode === 'human'
                    ? 'bg-nc-cyan/20 text-nc-cyan border-nc-cyan/40'
                    : 'bg-nc-bg-tertiary text-nc-text-secondary border-transparent hover:border-nc-cyan/20'
                }`}
              >
                {L("双人同屏")}
              </button>
            </div>
          </div>
          {opponentMode === 'ai' && (
            <>
              <AiDifficultyPicker value={aiLevel} onChange={setAiLevel} label="AI 棋力" showDescription compact />
              <p className="text-[10px] text-nc-text-muted leading-relaxed">
                {L("你执白先行，AI 执黑。AI 只使用与你相同的合法走法与规则，不会作弊读取未公开信息。")}
              </p>
            </>
          )}
        </div>
      )}

      {/* 棋钟预设选择器（游戏未开始时显示） */}
      {!gameStarted && (<>
        <details className="chess-clock-settings">
          <summary>
            <span>{en ? 'Clock' : '棋钟'} · {L(clockChoice.label)}</span>
            <small>{L(clockChoice.description)}</small>
          </summary>
          <div className="chess-clock-groups">
            {CATEGORY_ORDER.map(cat => {
              const catPresets = CLOCK_PRESETS.filter(p => p.category === cat);
              return (
                <div key={cat} className="chess-clock-group">
                  <span className="text-[10px] text-nc-text-secondary px-1 select-none">{cat}</span>
                  {catPresets.map(p => {
                    const active = (gameState.clockConfigId ?? 15) === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        aria-pressed={active}
                        title={L(p.description)}
                        onClick={() => setClockConfig(p.id)}
                        className={`px-1.5 py-0.5 rounded text-[11px] font-medium transition-all ${
                          active
                            ? 'bg-nc-violet/30 text-nc-violet border border-nc-violet/40'
                            : 'bg-nc-bg-tertiary text-nc-text-secondary border border-transparent hover:border-nc-violet/20'
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </details>
        {/* 回合上限（走满自动和棋，默认开启 325 回合=650手） */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setMaxRoundsEnabled(!maxRoundsEnabled)}
            className={`px-2 py-0.5 rounded text-[11px] font-medium transition-all border ${
              maxRoundsEnabled
                ? 'bg-nc-violet/30 text-nc-violet border-nc-violet/40'
                : 'bg-nc-bg-tertiary text-nc-text-secondary border-transparent hover:border-nc-violet/20'
            }`}
          >
            {maxRoundsEnabled ? '✓' : '○'} {L("回合上限和棋")}
          </button>
          <input
            type="number"
            min={10}
            max={2000}
            value={maxRounds}
            disabled={!maxRoundsEnabled}
            onChange={(e) => setMaxRounds(Number(e.target.value))}
            className="w-16 px-1.5 py-0.5 rounded text-[11px] bg-nc-bg-tertiary text-nc-text border border-nc-violet/10 disabled:opacity-40"
            aria-label="回合上限"
          />
          <span className="text-[10px] text-nc-text-muted select-none">{L("回合（白+黑=1回合，走满自动和棋）")}</span>
        </div>
      </>)}

      {/* Controls Bar */}
      <div className="flex items-center justify-between flex-wrap gap-3 chess-play-controls">
        <div className="flex items-center gap-2 flex-wrap">
          {!gameStarted ? (
            <button
              onClick={startGame}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-nc-violet/20 text-nc-violet border border-nc-violet/30 hover:bg-nc-violet/30 text-sm font-medium transition-all"
            >
              <Play className="w-4 h-4" />
              {L("开始对弈\n            ")}</button>
          ) : (
            <>
              {/* Turn Indicator（终局后只保留胜方/和棋徽标，不再显示走子方） */}
              {phase === 'playing' && (
              <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-sm font-medium ${
                antennaPushMode
                  ? antennaPushPlayer === 'white'
                    ? 'bg-nc-gold/10 border-nc-gold/30 text-nc-gold'
                    : 'bg-nc-gold/10 border-nc-gold/30 text-nc-gold'
                  : currentPlayer === 'white'
                    ? 'bg-nc-cyan/10 border-nc-cyan/30 text-nc-cyan'
                    : 'bg-nc-rose/10 border-nc-rose/30 text-nc-rose'
              }`}>
                <span className={`w-3 h-3 rounded-full ${
                  antennaPushMode
                    ? 'bg-nc-gold'
                    : currentPlayer === 'white' ? 'bg-nc-cyan' : 'bg-nc-rose'
                }`} />
                {antennaPushMode
                  ? `${antennaPushPlayer === 'white' ? '白方' : '黑方'}推子`
                  : currentPlayer === 'white' ? '白方走子' : '黑方走子'
                }
              </div>
              )}

              {isAiTurn && (
                <div className="px-3 py-1.5 rounded-lg bg-nc-violet/10 border border-nc-violet/30 text-nc-violet text-xs font-medium">
                  {L("AI 思考中")} · {L("AI 棋力")} {normalizeAiDifficulty(aiLevel)}
                </div>
              )}

              {/* Blue Cheese Indicator */}
              {gameState.blueCheeseControl && (
                <div className="px-3 py-1.5 rounded-lg bg-[#6366F1]/10 border border-[#6366F1]/30 text-[var(--aurora-brand-indigo)] text-xs font-medium">
                  {L("🧀 蓝奶酪：")}{gameState.blueCheeseControl === 'white' ? '白方可控对方老鼠' : '黑方可控对方老鼠'}
                </div>
              )}

              {phase !== 'playing' && (
                <div className="px-3 py-1.5 rounded-lg bg-nc-gold/10 border border-nc-gold/30 text-nc-gold text-sm font-bold">
                  <span role="status">{phase === 'white_wins' ? L('白方胜！') : phase === 'black_wins' ? L('黑方胜！') : L('和棋')}</span>
                  {lastEntry?.catgirlPoisonLoss && phase!=='draw' && (
                    <span className="ml-2 text-xs text-red-300" data-loss="catgirl-poison">
                      {en ? (lastEntry.catgirlPoisonLoss==='white'?'White':'Black')+' loses because the Catgirl reached 7 poison levels.'
                        : (lastEntry.catgirlPoisonLoss==='white'?'白方':'黑方')+'猫娘中毒达到 7 层，立即判负。'}
                    </span>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        <div className="chess-display" role="group" aria-label={en ? 'Piece style' : '棋子样式'}>
          {displayModes.map((mode, i) => (
            <button key={mode} type="button" className="chess-glyph-mode" aria-pressed={mode === display}
              onClick={() => { onDisplay(mode); saveDisplay(mode); }}>
              {mode === 'icons' && <ChessPieceIcon type="T" side="white" size={19} />}
              {displayLabels[i]}
            </button>
          ))}
        </div>
        {gameStarted && (
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setEditMode(!editMode)}
              aria-pressed={editMode}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${
                editMode
                  ? 'bg-nc-gold/20 text-nc-gold border-nc-gold/40'
                  : 'bg-nc-bg-tertiary text-nc-text-secondary hover:text-nc-text border-nc-violet/10 hover:border-nc-gold/40'
              }`}
            >
              <Pencil className="w-3.5 h-3.5" />
              {editMode ? L("退出编辑") : L("编辑棋盘")}
            </button>
            <button
              onClick={() => setRecordOpen(!recordOpen)}
              aria-pressed={recordOpen}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${
                recordOpen
                  ? 'bg-nc-cyan/20 text-nc-cyan border-nc-cyan/40'
                  : 'bg-nc-bg-tertiary text-nc-text-secondary hover:text-nc-text border-nc-violet/10 hover:border-nc-cyan/40'
              }`}
            >
              <ScrollText className="w-3.5 h-3.5" />
              {L("棋谱")}
            </button>
            <button
              onClick={undoTurn}
              disabled={gameState.history.length === 0 || (phase !== 'playing' && !gameState.history[gameState.history.length - 1]?.move.isEdit)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all bg-nc-bg-tertiary text-nc-text-secondary hover:text-nc-text border border-nc-violet/10 hover:border-nc-violet/20 disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <Undo2 className="w-3.5 h-3.5" />
              {L("撤销\n            ")}</button>
            <button
              onClick={() => {
                if (confirmAction({ title: '重新开始组合棋对局？', consequence: '当前棋盘、计时、历史步骤和技能状态都会清空。' })) resetGame();
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all bg-nc-bg-tertiary text-nc-text-secondary hover:text-rose-400 border border-nc-violet/10 hover:border-rose-400/20"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {L("重新开始\n            ")}</button>
          </div>
        )}
      </div>

      {/* Board Edit Panel */}
      {gameStarted && editMode && <ChessEditPanel />}

      {/* Record (棋谱) Panel */}
      {gameStarted && recordOpen && <ChessRecordPanel />}

      {/* Witch Skill Bar */}
      {/* Witch / Anti-Witch Skill Bar */}
      {gameStarted && selectedPos && phase === 'playing' && (() => {
        const selPiece = getPiece(board, selectedPos);
        if (!selPiece || selPiece.owner !== currentPlayer) return null;

        // W / IW 全部技能
        if (selPiece.type === 'W' || selPiece.type === 'IW') {
          const isWitch = selPiece.type === 'W';
          const sc = gameState.sacrificeCount?.[currentPlayer] || 0;
          const cheeseTypes: { type: CheeseType; label: string; color: string; activeColor: string; needsSacrifice?: boolean }[] = [
            { type: 'CY', label: '黄奶酪', color: 'text-yellow-400', activeColor: 'bg-yellow-500/20 border-yellow-500/40' },
            { type: 'CO', label: '橙奶酪', color: 'text-orange-400', activeColor: 'bg-orange-500/20 border-orange-500/40', needsSacrifice: true },
            { type: 'CB', label: '蓝奶酪', color: 'text-indigo-400', activeColor: 'bg-indigo-500/20 border-indigo-500/40' },
            { type: 'CP', label: '紫奶酪', color: 'text-red-400', activeColor: 'bg-red-500/20 border-red-500/40' },
            { type: 'CK', label: '黑奶酪', color: 'text-gray-400', activeColor: 'bg-gray-500/20 border-gray-500/40', needsSacrifice: true },
            { type: 'CM', label: '变形奶酪', color: 'text-pink-400', activeColor: 'bg-pink-500/20 border-pink-500/40', needsSacrifice: true },
          ];

          return (
            <div className="space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs text-nc-text-muted">{isWitch ? '女巫' : '反女巫'}{L("技能：")}</span>
                <span className="text-xs text-nc-text-muted">{L("献祭次数：")}{sc}</span>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {/* 下毒 */}
                <button
                  onClick={() => setWitchSkillMode(witchSkillMode === 'poison' ? 'none' : 'poison')}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-all border ${
                    witchSkillMode === 'poison'
                      ? 'bg-red-500/20 text-red-400 border-red-500/40'
                      : 'bg-nc-bg-tertiary text-nc-text-secondary border-nc-violet/10 hover:border-red-500/30'
                  }`}
                >
                  {L("☠️ 下毒\n                ")}</button>
                {/* 6种奶酪；变形奶酪消耗一次献祭 */}
                {cheeseTypes.map(({ type, label, color, activeColor, needsSacrifice }) => {
                  const isActive = witchSkillMode === 'cheese' && selectedCheeseType === type;
                  const disabled = needsSacrifice && sc <= 0;
                  return (
                    <button
                      key={type}
                      onClick={() => !disabled &&
                        (isActive ? setWitchSkillMode('none') : setCheeseType(type))
                      }
                      disabled={disabled}
                      className={`px-3 py-1 rounded-lg text-xs font-medium transition-all border ${
                        disabled
                          ? 'bg-nc-bg-tertiary/50 text-nc-text-muted/40 border-nc-violet/5 cursor-not-allowed'
                          : isActive
                            ? `${activeColor} ${color}`
                            : `bg-nc-bg-tertiary text-nc-text-secondary border-nc-violet/10 hover:${activeColor}`
                      }`}
                    >
                      🧀 {label} {type} {needsSacrifice && sc <= 0 ? '(需献祭)' : ''}
                    </button>
                  );
                })}
                {/* 献祭 */}
                <button
                  onClick={() => setWitchSkillMode(witchSkillMode === 'sacrifice' ? 'none' : 'sacrifice')}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-all border ${
                    witchSkillMode === 'sacrifice'
                      ? 'bg-purple-500/20 text-purple-400 border-purple-500/40'
                      : 'bg-nc-bg-tertiary text-nc-text-secondary border-nc-violet/10 hover:border-purple-500/30'
                  }`}
                >
                  {L("🙏 献祭 ")}Z / IZ
                </button>
                {/* 自爆 */}
                <button
                  onClick={requestSelfDestruct}
                  className="px-3 py-1 rounded-lg text-xs font-medium transition-all border bg-nc-bg-tertiary text-nc-text-secondary border-nc-violet/10 hover:border-orange-500/30"
                >
                  {L("💥 自爆\n                ")}</button>
              </div>
              {witchSkillMode === 'cheese' && selectedCheeseType === 'CM' && (
                <p className="text-xs text-pink-400">
                  点击相邻空格制作变形奶酪：消耗 1 次献祭。老鼠↔兔子并保留中毒层数，其他棋子踩坏奶酪。
                </p>
              )}
            </div>
          );
        }
        return null;
      })()}

      {/* Starship Deploy Bar */}
      {gameStarted && selectedPos && phase === 'playing' && (() => {
        const selPiece = getPiece(board, selectedPos);
        if (selPiece && selPiece.type === 'S' && selPiece.owner === currentPlayer) {
          return (
            <div className="flex items-center gap-2">
              <button
                onClick={() => setStarshipDeployMode(!starshipDeployMode)}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition-all border ${
                  starshipDeployMode
                    ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                    : 'bg-nc-bg-tertiary text-nc-text-secondary border-nc-violet/10 hover:border-emerald-500/30'
                }`}
              >
                🚀 {starshipDeployMode ? '取消部署' : '部署棋子'}
              </button>
              {starshipDeployMode && (
                <span className="text-xs text-emerald-400">{L("点击 9×9 范围内空格")}</span>
              )}
            </div>
          );
        }
        return null;
      })()}

      {/* Spaceman Info + Synthesize */}
      {gameStarted && selectedPos && phase === 'playing' && (() => {
        const selPiece = getPiece(board, selectedPos);
        if (selPiece && selPiece.type === 'U' && selPiece.owner === currentPlayer) {
          const variety = getNonCriticalVariety(board, currentPlayer);
          const canSynth = variety.current >= variety.total;
          return (
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-xs text-nc-text-muted">
                {L("👨‍🚀 太空人（")}{variety.current}/{variety.total}）
              </span>
              {canSynth && (
                <button
                  onClick={synthesizeStarship}
                  className="px-3 py-1 rounded-lg text-xs font-bold transition-all border bg-nc-gold/20 text-nc-gold border-nc-gold/40 hover:bg-nc-gold/30"
                >
                  {L("✨ 合成星舰\n                ")}</button>
              )}
            </div>
          );
        }
        return null;
      })()}

      {/* Queen→Ostrich Button */}
      {gameStarted && selectedPos && phase === 'playing' && (() => {
        const selPiece = getPiece(board, selectedPos);
        if (selPiece && selPiece.type === 'Q' && selPiece.owner === currentPlayer) {
          return (
            <div className="flex items-center gap-2">
              <button
                onClick={transformQueen}
                className="px-3 py-1 rounded-lg text-xs font-medium transition-all border bg-green-500/10 text-green-400 border-green-500/20 hover:bg-green-500/20"
              >
                {L("🦢 变为鸵鸟 O\n              ")}</button>
            </div>
          );
        }
        return null;
      })()}

      {/* Decryption Button */}
      {gameStarted && !editMode && !sessionPaused && !antennaPushMode && !(aiEnabled && currentPlayer === aiColor) && phase === 'playing' && !gameState.decryptionActive && canDecrypt(board, currentPlayer, poison) && (
        <div className="flex items-center gap-2">
          <button
            onClick={executeDecrypt}
            className="px-3 py-1 rounded-lg text-xs font-medium transition-all border bg-purple-500/10 text-purple-400 border-purple-500/20 hover:bg-purple-500/20"
          >
            {L("🔓 发动破译\n          ")}</button>
        </div>
      )}

      {gameStarted && phase === 'playing' && (
        <div className="chess-turn-info flex gap-3 items-center flex-wrap text-xs text-nc-text-secondary" role="status">
          {selectedPiece && selectedInfo && selectedPos && (
            <span className="chess-selection-info">
              <strong>{coordName(selectedPos)} · {L(selectedInfo.name)} {getPieceLabel(selectedPiece)}</strong>
              {rank && <span style={{color:palette[rank.color].bright}}>{tierName(rank,en)}</span>}
              <span className="text-nc-cyan">
                {CRITICAL_PIECES.includes(selectedPiece.type)
                  ? (en ? 'Critical piece' : '关键子')
                  : (en ? 'Value · ' : '价值 · ') + exchangeValue(selectedPiece.type,selectedDose,population)}
              </span>
              {selectedDose>0 && <span><PoisonBadge level={selectedDose} en={en}/> {doseEffect(selectedPiece.type,selectedDose,en)}</span>}
              {fatalSquares.size>0 && <span className="chess-fatal-warning">
                {Array.from(fatalSquares).join(en?', ':'、')} · {poisonWarning}
              </span>}
              {!en && !editMode && !antennaPushMode && !selectedDose && <span>{selectedInfo.move}{selectedInfo.eat !== selectedInfo.move && selectedInfo.eat !== '—' ? ' · ' + selectedInfo.eat : ''}</span>}
            </span>
          )}
          {!selectedPiece && previousMove && lastEntry && (
            <span>{L('上一步')} <strong className="font-mono text-nc-cyan">{entryToNotation(lastEntry)}</strong></span>
          )}
          {isCheck(board, currentPlayer, poison) && <strong className="text-nc-rose">{L('将军')}</strong>}
          {antennaPushMode && <button type="button" className="rounded-lg px-3 py-2 bg-nc-gold/15 text-nc-gold"
            onClick={() => selectedPos && selectCell(selectedPos)}>{L('跳过推子')}</button>}
        </div>
      )}

      {/* Board + 棋钟侧栏 */}
      <div className="chess-table-area grid grid-cols-1 md:grid-cols-[1fr_auto] gap-4">
        {/* 棋盘 */}
        <div className="bg-nc-bg-secondary border border-nc-violet/10 rounded-xl p-3 sm:p-4 overflow-x-auto flex-shrink-0">
          <div className="flex justify-center" style={{ containerType: 'inline-size' }}>
            <div
              role="grid"
              aria-label={L(`复合象棋棋盘，${boardStatusLabel}`)}
              data-display={display}
              aria-rowcount={BOARD_SIZE}
              aria-colcount={BOARD_SIZE}
              className="grid gap-0.5 bg-nc-violet/10 rounded-lg overflow-hidden"
              style={{
                gridTemplateColumns: `repeat(${BOARD_SIZE}, ${cellSize})`,
                gridTemplateRows: `repeat(${BOARD_SIZE}, ${cellSize})`,
              }}
            >
            {Array.from({ length: BOARD_SIZE * BOARD_SIZE }, (_, i) => {
              const row = Math.floor(i / BOARD_SIZE);
              const col = i % BOARD_SIZE;
              const isDark = row % 2 === 0 ? col % 2 === 0 : col % 2 === 1;
              const piece = getPiece(board, { row, col });
              const isSelected = selectedPos?.row === row && selectedPos?.col === col;
              const wasFrom = previousMove?.from.row === row && previousMove.from.col === col;
              const wasTo = previousMove?.to.row === row && previousMove.to.col === col;
              const isLegal = legalSet.has(`${row},${col}`);
              const isFatal = isLegal && fatalSquares.size>0 && fatalSquares.has(coordName({row,col}));
              const isCapture = captureSet.has(`${row},${col}`);
              const isPushFrom = pushFromSet.has(`${row},${col}`);
              const isPushTo = pushToSet.has(`${row},${col}`);
              // 星舰部署模式：高亮 9×9 范围内的空格
              const isDeployTarget = starshipDeployMode && selectedPos && !piece && (
                Math.abs(row - selectedPos.row) <= 4 && Math.abs(col - selectedPos.col) <= 4
              );
              const key = `${row},${col}`;
              
              // Check for extra content (poison, cheese)
              const cell = gameStarted ? board[row][col] : null;
              const isPoison = cell === 'poison';
              const isCheese = typeof cell === 'string' && cell !== 'poison' && cell !== null;

              // 中毒次数
              const pKey = piece ? `${piece.owner}_${piece.type}_${row}_${col}` : '';
              const poisonCount = piece && gameStarted ? (poison[pKey] || 0) : 0;
              const isPermImmune = piece ? POISON_IMMUNE.includes(piece.type) : false;
              const effectiveDose = isPermImmune ? 0 : poisonCount;
              const reference = piece ? exchangeValue(piece.type,effectiveDose) : 0;
              const band = piece ? materialTier(piece.type,reference) : null;
              const paint = band && palette[band.color];
              const detail = piece && band ? [
                tierName(band,en),
                !CRITICAL_PIECES.includes(piece.type) && (en?'Value ':'价值 ')+exchangeValue(piece.type,effectiveDose,population),
                effectiveDose>0 && ((en?'Poison '+effectiveDose:'中毒 '+effectiveDose+' 层')+' · '+doseEffect(piece.type,effectiveDose,en)),
              ].filter(Boolean).join(' · ') : '';

              // 格子阵营：0-3行=黑方，4-7行=中立，8-11行=白方
              // 角标颜色：根据该格棋子的归属方
              const pieceOwner = piece?.owner;
              const triangleColor = pieceOwner === 'white' ? '#ffffff' : pieceOwner === 'black' ? (showChinese ? '#ff9a85' : '#111') : null;
              const cellLabel = [
                `${coordName({ row, col })}，第 ${row + 1} 行，第 ${col + 1} 列`,
                piece ? `${piece.owner === 'white' ? '白方' : '黑方'} ${getPieceLabel(piece)} 棋子 ${L(chessPieces.find(p => p.letter === piece.type)?.name ?? piece.type)}` : null,
                detail,
                isPoison ? '毒药' : null,
                isCheese ? `奶酪 ${cell as string}` : null,
                wasTo ? '上一步终点' : wasFrom ? '上一步起点' : null,
                isSelected ? '已选中' : null,
                isCapture ? '可吃子' : isLegal ? '可移动' : null,
                isFatal ? poisonWarning : null,
                isPushFrom ? '可推子' : null,
                isPushTo ? '推子目标' : null,
                isDeployTarget ? '可部署' : null,
              ].filter(Boolean).join('，');

              return (
                <div
                  key={key}
                  onClick={() => gameStarted && handleCellClick(row, col)}
                  onKeyDown={(event) => {
                    if (!gameStarted || event.repeat) return;
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      handleCellClick(row, col);
                    }
                  }}
                  role="gridcell"
                  tabIndex={gameStarted ? 0 : -1}
                  aria-label={cellLabel}
                  data-poison-loss={isFatal || undefined}
                  title={isFatal ? cellLabel : piece ? coordName({ row, col }) + ' · ' + L(chessPieces.find(p => p.letter === piece.type)?.name ?? piece.type) + ' ' + getPieceLabel(piece) + ' · ' + detail : undefined}
                  aria-rowindex={row + 1}
                  aria-colindex={col + 1}
                  aria-selected={isSelected}
                  aria-disabled={!gameStarted || phase !== 'playing'}
                  className={`aspect-square flex items-center justify-center font-mono font-bold cursor-pointer transition-all relative select-none ${
                    isDark ? 'bg-[var(--aurora-brand-bg-raised)]' : 'bg-[var(--aurora-brand-bg-lilac)]'
                  } ${
                    isSelected
                      ? 'ring-2 ring-nc-cyan scale-[1.1] z-10 rounded-sm shadow-lg shadow-nc-cyan/20'
                      : isLegal
                      ? isCapture
                        ? 'ring-2 ring-nc-rose/60 rounded-sm cursor-crosshair'
                        : 'ring-1 ring-nc-violet/40 bg-nc-violet/15 rounded-sm'
                      : isPushFrom
                      ? 'ring-2 ring-nc-gold rounded-sm cursor-pointer animate-pulse'
                      : isPushTo
                      ? 'ring-1 ring-nc-gold/40 bg-nc-gold/10 rounded-sm'
                      : isDeployTarget
                      ? 'ring-1 ring-emerald-400/50 bg-emerald-400/10 rounded-sm cursor-pointer'
                      : wasTo ? 'ring-2 ring-inset ring-nc-cyan/80'
                      : wasFrom ? 'ring-1 ring-inset ring-nc-cyan/45' : ''
                  }`}
                  style={{ fontSize: `calc(${cellSize} * 0.55)` }}
                >
                  {/* 右上角棋子归属三角 */}
                  {!icons && triangleColor !== null && (gameStarted || showChinese) && (
                    <span className="absolute top-0 right-0" style={{
                      width: 0, height: 0,
                      borderStyle: 'solid',
                      borderWidth: '0 7px 7px 0',
                      borderColor: `transparent ${triangleColor} transparent transparent`,
                    }} />
                  )}

                  {/* 左下角棋谱坐标（编辑 / 棋谱模式） */}
                  {showCoords && (
                    <span className="chess-coordinate absolute bottom-0 left-0 text-[8px] leading-none text-nc-text-muted/70 px-0.5 pointer-events-none select-none font-mono">
                      {coordName({ row, col })}
                    </span>
                  )}

                  {effectiveDose>0 && <PoisonBadge level={effectiveDose} en={en}/>}

                  {isLegal && !isCapture && !piece && !cell && <span aria-hidden="true" className="chess-destination-dot" />}
                  {piece && icons && <ChessPieceIcon type={piece.type} side={piece.owner} value={reference}/>}
                  {piece && !icons && paint && (
                    <span className={showChinese ? 'chess-board-glyph' : 'chess-letter-piece'}
                      data-side={piece.owner} data-tier={band?.label} style={showChinese ? {
                        color:piece.owner==='white'?paint.ink:paint.bright,
                        background:piece.owner==='white'?paint.face:'#12192b',
                        borderColor:piece.owner==='white'?paint.rim:paint.bright,
                      }:{color:paint.bright}}>
                      {showChinese ? shortNames[piece.type] : getPieceLabel(piece)}
                    </span>
                  )}
                  {!piece && isPoison && gameStarted && (
                    <span className="text-red-400/60 text-[60%]">D</span>
                  )}
                  {!piece && isCheese && gameStarted && (
                    <span className={`${cell === 'CM' ? 'text-pink-400/80' : 'text-yellow-400/60'} text-[60%]`}>{cell as string}</span>
                  )}

                  {/* Bounty 格子右下角时间币 */}
                  {gameStarted && preset?.entropyType === 'bounty' && (() => {
                    const reward = gameState.clockBountyCells[`${row},${col}`];
                    if (reward === undefined || reward <= 0) return null;
                    return (
                      <span className="absolute bottom-0 right-0 text-[8px] font-bold text-amber-400/80 leading-none px-0.5 z-20">
                        +{Math.ceil(reward / 1000)}
                      </span>
                    );
                  })()}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 棋钟侧栏 */}
      {gameStarted && preset && (() => {
        const isTug = preset.entropyType === 'tug_of_war';
        const isAccel = preset.entropyType === 'accelerando';
        const isPool = preset.entropyType === 'pool';
        const wMs = clock.white;
        const bMs = clock.black;
        const wActive = currentPlayer === 'white' && !antennaPushMode;
        const bActive = currentPlayer === 'black' && !antennaPushMode;

        if (isTug) {
          // 拔河：显示单一时间值 + 方向标
          const t = wMs;
          const txt = formatSignedClock(t);
          const nearWhiteLoss = t <= -240_000; // 4min 警告
          const nearBlackLoss = t >= 240_000;
          return (
            <div className="chess-time-panel flex flex-col gap-3 w-36 flex-shrink-0">
              <div className={`rounded-xl p-3 border transition-all bg-nc-bg-secondary border-nc-violet/10`}>
                <div className="text-[10px] font-medium mb-1 opacity-60">{L("拔河")}</div>
                <div className={`font-mono text-2xl font-bold tabular-nums leading-tight ${
                  t < 0 ? 'text-nc-cyan' : t > 0 ? 'text-nc-rose' : ''
                }`}>
                  <span className="text-sm opacity-60">{t < 0 ? '◀' : t > 0 ? '▶' : ''}</span>
                  {' '}{txt}
                  {(nearWhiteLoss || nearBlackLoss) && <span className="text-sm ml-1 text-red-400">⚠</span>}
                </div>
                <div className="flex justify-between text-[10px] text-nc-text-muted mt-2 pt-2 border-t border-nc-violet/10">
                  <span className={wActive ? 'text-nc-cyan font-medium' : ''}>{L("白方 -5min 输")}</span>
                  <span className={bActive ? 'text-nc-rose font-medium' : ''}>{L("黑方 +5min 输")}</span>
                </div>
              </div>
              <div className="text-[10px] text-nc-text-muted text-center">{preset.category} · {preset.label}</div>
            </div>
          );
        }

        if (isPool) {
          // Pool：共享池（动态） + 白方步限框 + 黑方步限框
          const poolStr = formatClock(gameState.clockPoolMs);
          const moveStr = formatClock(gameState.clockPerMoveMs);
          const poolEmpty = gameState.clockPoolMs <= 0;
          const moveEmpty = gameState.clockPerMoveMs <= 0;
          const wActivePool = currentPlayer === 'white';
          const bActivePool = currentPlayer === 'black';
          return (
            <div className="chess-time-panel flex flex-col gap-3 w-36 flex-shrink-0">
              {/* 共享池时间 */}
              <div className={`rounded-xl p-3 border transition-all bg-nc-bg-secondary ${
                poolEmpty ? 'border-red-500/50' : 'border-nc-violet/10'
              }`}>
                <div className="text-[10px] font-medium mb-1 opacity-60">{L("池 · 共享")}</div>
                <div className={`font-mono text-2xl font-bold tabular-nums leading-tight ${
                  poolEmpty ? 'text-red-400 animate-pulse' : 'text-nc-cyan'
                }`}>
                  {poolStr}{poolEmpty && <span className="text-sm ml-1">⚠</span>}
                </div>
              </div>
              {/* 白方步限 */}
              <div className={`rounded-xl p-3 border transition-all ${
                wActivePool
                  ? 'bg-nc-cyan/10 border-nc-cyan/30'
                  : 'hidden'
              }`}>
                <div className="text-[10px] font-medium mb-1 opacity-60">{L("白方 · 步限")}</div>
                <div className={`font-mono text-xl font-bold tabular-nums leading-tight ${
                  moveEmpty ? 'text-red-400 animate-pulse' : wActivePool ? 'text-nc-cyan' : ''
                }`}>
                  {moveStr}{moveEmpty && <span className="text-sm ml-1">⚠</span>}
                </div>
              </div>
              {/* 黑方步限 */}
              <div className={`rounded-xl p-3 border transition-all ${
                bActivePool
                  ? 'bg-nc-rose/10 border-nc-rose/30'
                  : 'hidden'
              }`}>
                <div className="text-[10px] font-medium mb-1 opacity-60">{L("黑方 · 步限")}</div>
                <div className={`font-mono text-xl font-bold tabular-nums leading-tight ${
                  moveEmpty ? 'text-red-400 animate-pulse' : bActivePool ? 'text-nc-rose' : ''
                }`}>
                  {moveStr}{moveEmpty && <span className="text-sm ml-1">⚠</span>}
                </div>
              </div>
              <div className="text-[10px] text-nc-text-muted text-center">{preset.category} · {preset.label}</div>
            </div>
          );
        }

        const wTxt = isAccel ? wMs.toLocaleString() : formatClock(wMs);
        const bTxt = isAccel ? bMs.toLocaleString() : formatClock(bMs);
        const wLow = !preset.isCountUp && !isAccel && wMs < 30000 && wMs > 0;
        const bLow = !preset.isCountUp && !isAccel && bMs < 30000 && bMs > 0;
        const wCrit = !preset.isCountUp && !isAccel && wMs > 0 && wMs < 10000;
        const bCrit = !preset.isCountUp && !isAccel && bMs > 0 && bMs < 10000;
        return (
          <div className="chess-time-panel flex flex-col gap-3 w-36 flex-shrink-0">
            {/* 白方时钟 */}
            <div className={`rounded-xl p-3 border transition-all ${
              wActive
                ? 'bg-nc-cyan/10 border-nc-cyan/30'
                : 'bg-nc-bg-secondary border-nc-violet/10'
            }`}>
              <div className="text-[10px] font-medium mb-1 opacity-60">{L("白方")}</div>
              <div className={`font-mono text-2xl font-bold tabular-nums leading-tight ${
                wActive ? 'text-nc-cyan' : wCrit ? 'text-red-400 animate-pulse' : wLow ? 'text-amber-400' : ''
              }`}>
                {wTxt}{wCrit && <span className="text-sm ml-1">⚠</span>}
              </div>
              {isAccel && <div className="text-[10px] text-nc-text-muted mt-1">Token<br/><span className="font-tva text-xs font-bold tracking-wider text-green-400">{formatDuration(wMs)}</span></div>}
            </div>
            {/* 黑方时钟 */}
            <div className={`rounded-xl p-3 border transition-all ${
              bActive
                ? 'bg-nc-rose/10 border-nc-rose/30'
                : 'bg-nc-bg-secondary border-nc-violet/10'
            }`}>
              <div className="text-[10px] font-medium mb-1 opacity-60">{L("黑方")}</div>
              <div className={`font-mono text-2xl font-bold tabular-nums leading-tight ${
                bActive ? 'text-nc-rose' : bCrit ? 'text-red-400 animate-pulse' : bLow ? 'text-amber-400' : ''
              }`}>
                {bTxt}{bCrit && <span className="text-sm ml-1">⚠</span>}
              </div>
              {isAccel && <div className="text-[10px] text-nc-text-muted mt-1">Token<br/><span className="font-tva text-xs font-bold tracking-wider text-green-400">{formatDuration(bMs)}</span></div>}
            </div>
            {/* 预设名称 */}
            <div className="text-[10px] text-nc-text-muted text-center">{preset.category} · {preset.label}</div>
          </div>
        );
      })()}
    </div>

      <div className="chess-read-key">
        <ChessColorKey en={en}/>
        <div className="flex flex-wrap gap-3 text-xs text-nc-text-secondary">
          <span>{display==='letters' ? (en?'Uppercase · White   /   Lowercase · Black':'大写字母为白方 · 小写字母为黑方') :
            (en?'Light face · White   /   Dark face · Black':'浅底为白方 · 深底为黑方')}</span>
          <span>{en?'Color uses midgame value at this poison level. Dots show I–III.':'等级色按当前毒层的中盘价值固定，底部圆点代表 I 至 III 级。'}</span>
        {gameStarted && (
          <span className="text-nc-text-muted">{L("第 ")}{moveCount} {L("手")}{maxRoundsEnabled ? ` · 第${currentRound}/${maxRounds}回合` : ''}</span>
        )}
      </div>

      </div>

      {/* Promotion Dialog */}
      <AnimatePresence>
        {promoteChoice && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          >
            <div className="bg-nc-bg-secondary border border-nc-violet/20 rounded-xl p-6 max-w-md w-full mx-4 shadow-2xl">
              <h3 className="text-lg font-bold text-nc-text mb-2">{L("选择升变棋子")}</h3>
              <p className="text-sm text-nc-text-secondary mb-4">
                {L("兵/象已到达对方底线，请选择升变目标\n              ")}</p>
              <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
                {promoteChoice.options.map(opt => (
                  <button
                    key={opt}
                    onClick={() => confirmPromotion(opt)}
                    className={`px-3 py-2 rounded-lg font-mono font-bold text-sm transition-all border hover:scale-105 cursor-pointer active:scale-95 ${
                      pieceTierColorMap[opt] || 'text-nc-text'
                    } bg-nc-bg border-nc-violet/10 hover:border-nc-violet/30`}
                    style={{ pointerEvents: 'auto' }}
                  >
                    {icons && <ChessPieceIcon type={opt as PieceType} side={currentPlayer} size={24} />}
                    {opt}
                  </button>
                ))}
              </div>
              <p className="mt-3 text-xs text-nc-text-muted text-center">{L("象可选 E 保留为象；横移仍在底线可再次升变")}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Self-Destruct Confirmation Dialog */}
      <AnimatePresence>
        {skillConfirmTarget && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          >
            <div className="bg-nc-bg-secondary border border-orange-500/30 rounded-xl p-6 max-w-sm w-full mx-4 shadow-2xl">
              <h3 className="text-lg font-bold text-orange-400 mb-2">{L("💥 确认自爆")}</h3>
              <p className="text-sm text-nc-text-secondary mb-1">
                {(getPiece(board, skillConfirmTarget)?.type === 'W')
                  ? '女巫将变成骷髅兵，并在左右各召唤 1 个骷髅兵。'
                  : '反女巫将变成反骷髅兵，并在左右各召唤 1 个反骷髅兵。'}
              </p>
              <div className="flex gap-3">
                <button
                  onClick={confirmSkill}
                  className="flex-1 py-2.5 rounded-lg text-sm font-bold text-white bg-orange-600 hover:bg-orange-500 border border-orange-500 transition-all"
                >
                  {L("确认自爆\n                ")}</button>
                <button
                  onClick={cancelSkill}
                  className="flex-1 py-2.5 rounded-lg text-sm text-nc-text-secondary hover:text-nc-text border border-nc-violet/20 hover:border-nc-violet/30 transition-all"
                >
                  {L("取消\n                ")}</button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Starship Deploy Dialog */}
      <AnimatePresence>
        {starshipDeployTarget && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          >
            <div className="bg-nc-bg-secondary border border-emerald-500/30 rounded-xl p-6 max-w-md w-full mx-4 shadow-2xl">
              <h3 className="text-lg font-bold text-emerald-400 mb-2">{L("🚀 星舰部署")}</h3>
              <p className="text-sm text-nc-text-secondary mb-4">
                {L("选择要部署的非关键棋子\n              ")}</p>
              <div className="grid grid-cols-6 gap-2 max-h-60 overflow-y-auto">
                {['Q','R','B','N','P','T','Y','M','E','L','A','C','W','IW','Z','IZ','J','H','O'].map(opt => (
                  <button
                    key={opt}
                    onClick={() => confirmStarshipDeploy(opt as PieceType)}
                    className={`px-2 py-2 rounded-lg font-mono font-bold text-sm transition-all border hover:scale-105 ${
                      pieceTierColorMap[opt] || 'text-nc-text'
                    } bg-nc-bg border-nc-violet/10 hover:border-emerald-500/40`}
                  >
                    {icons && <ChessPieceIcon type={opt as PieceType} side={currentPlayer} size={24} />}
                    {opt}
                  </button>
                ))}
              </div>
              <button
                onClick={() => setStarshipDeployMode(false)}
                className="mt-4 w-full py-2 rounded-lg text-sm text-nc-text-muted hover:text-nc-text border border-nc-violet/10 hover:border-nc-violet/20 transition-all"
              >
                {L("取消部署\n              ")}</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Ostrich → Queen Revert Dialog */}
      <AnimatePresence>
        {ostrichRevertChoice && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
          >
            <div className="bg-nc-bg-secondary border border-nc-cyan/30 rounded-xl p-6 max-w-sm w-full mx-4 shadow-2xl">
              <h3 className="text-lg font-bold text-nc-cyan mb-2">{L("🦢 鸵鸟变回皇后")}</h3>
              <p className="text-sm text-nc-text-secondary mb-4">
                {L("鸵鸟已移动，是否变回皇后？变回后猫娘将同步变回王。\n              ")}</p>
              <div className="flex gap-3">
                <button
                  onClick={confirmOstrichRevert}
                  className="flex-1 py-2.5 rounded-lg text-sm font-bold text-white bg-nc-cyan hover:bg-cyan-400 border border-nc-cyan transition-all"
                >
                  {L("变回皇后\n                ")}</button>
                <button
                  onClick={cancelOstrichRevert}
                  className="flex-1 py-2.5 rounded-lg text-sm text-nc-text-secondary hover:text-nc-text border border-nc-violet/20 hover:border-nc-violet/30 transition-all"
                >
                  {L("保持鸵鸟\n                ")}</button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
